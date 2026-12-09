import crypto from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { getChallengeById, listPublicChallenges, toPublicChallenge } from '@zekko/challenges';
import {
  getPropulsionFromProgress,
  getRankFromRating,
  type ChallengeFile,
  type DuelMatchState,
  type DuelPlayerState,
  type DuelQueueMode,
  type ExecutionResult,
  type ImpactEffectType,
  type MatchReplayData,
  type RankTier,
  type ReplayEvent,
} from '@zekko/shared';
import type { Redis } from 'ioredis';
import { ExecutionService } from '../execution/execution.service';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS_CLIENT } from '../redis/redis.module';

function computeElo(ratingA: number, ratingB: number, scoreA: number): { newA: number; newB: number } {
  const k = 32;
  const expectedA = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
  const expectedB = 1 - expectedA;
  const newA = Math.round(ratingA + k * (scoreA - expectedA));
  const newB = Math.round(ratingB + k * (1 - scoreA - expectedB));
  return { newA, newB };
}

@Injectable()
export class DuelService {
  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly prisma: PrismaService,
    private readonly execution: ExecutionService,
  ) {}

  private queueKey(mode: DuelQueueMode) {
    return `zekko:duel:queue:${mode}`;
  }

  private matchKey(matchId: string) {
    return `zekko:duel:match:${matchId}`;
  }

  private replayKey(matchId: string) {
    return `zekko:duel:replay:${matchId}`;
  }

  private inviteKey(code: string) {
    return `zekko:duel:invite:${code}`;
  }

  async joinQueue(
    userId: string,
    socketId: string,
    queueMode: DuelQueueMode = 'CLASSIC_DUEL',
  ): Promise<{ matched: false } | { matched: true; match: DuelMatchState; socketIds: [string, string] }> {
    const key = this.queueKey(queueMode);
    const existingRaw = await this.redis.lrange(key, 0, -1);

    // Prevent self-matching or duplicate entries
    const filtered = existingRaw.filter((entry) => {
      const parsed = JSON.parse(entry) as { userId: string };
      return parsed.userId !== userId;
    });

    if (filtered.length === 0) {
      await this.redis.del(key);
      await this.redis.rpush(key, JSON.stringify({ userId, socketId, joinedAt: Date.now() }));
      return { matched: false };
    }

    const opponentRaw = filtered[0];
    const opponent = JSON.parse(opponentRaw) as { userId: string; socketId: string };

    // Remove matched opponent from queue
    await this.redis.lrem(key, 1, opponentRaw);

    const match = await this.createMatch(opponent.userId, userId, queueMode);
    return {
      matched: true,
      match,
      socketIds: [opponent.socketId, socketId],
    };
  }

  async leaveQueue(userId: string) {
    for (const mode of ['CLASSIC_DUEL', 'COPILOT_DUEL', 'BUG_HUNT'] as DuelQueueMode[]) {
      const key = this.queueKey(mode);
      const entries = await this.redis.lrange(key, 0, -1);
      for (const entry of entries) {
        const parsed = JSON.parse(entry) as { userId: string };
        if (parsed.userId === userId) {
          await this.redis.lrem(key, 1, entry);
        }
      }
    }
  }

  async createInvite(userId: string, socketId: string, queueMode: DuelQueueMode = 'CLASSIC_DUEL') {
    const code = crypto.randomBytes(3).toString('hex').toUpperCase();
    await this.redis.set(
      this.inviteKey(code),
      JSON.stringify({ userId, socketId, queueMode }),
      'EX',
      600,
    );
    return code;
  }

  async acceptInvite(code: string, userId: string, socketId: string) {
    const raw = await this.redis.get(this.inviteKey(code.toUpperCase()));
    if (!raw) {
      throw new Error('Invite code expired or not found.');
    }
    const host = JSON.parse(raw) as { userId: string; socketId: string; queueMode: DuelQueueMode };
    if (host.userId === userId) {
      throw new Error('Cannot accept your own invite.');
    }
    await this.redis.del(this.inviteKey(code.toUpperCase()));
    const match = await this.createMatch(host.userId, userId, host.queueMode);
    return {
      match,
      socketIds: [host.socketId, socketId] as [string, string],
    };
  }

  private async createMatch(
    p1Id: string,
    p2Id: string,
    queueMode: DuelQueueMode,
  ): Promise<DuelMatchState> {
    const [u1, u2] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: p1Id } }),
      this.prisma.user.findUniqueOrThrow({ where: { id: p2Id } }),
    ]);

    const allChallenges = listPublicChallenges();
    const picked = allChallenges[Math.floor(Math.random() * allChallenges.length)];
    const fullChallenge = getChallengeById(picked.id)!;
    const publicChallenge = toPublicChallenge(fullChallenge);
    if (queueMode === 'BUG_HUNT') {
      publicChallenge.description = `### BUG HUNT — INVESTIGATION MODE\nThe defect location and root cause are hidden.\n\n### Objective\nInspect the source file(s), run the test suite to observe the failing behavior, trace the root cause, and submit the first fully validated fix.`;
    }

    const now = Date.now();
    const endsAt = now + publicChallenge.timeLimitSeconds * 1000;

    const dbMatch = await this.prisma.match.create({
      data: {
        challengeId: publicChallenge.id,
        queueMode,
        status: 'ACTIVE',
        player1Id: u1.id,
        player2Id: u2.id,
        p1RatingOld: u1.rating,
        p2RatingOld: u2.rating,
      },
    });

    const toDuelPlayer = (u: typeof u1): DuelPlayerState => ({
      userId: u.id,
      username: u.username,
      rating: u.rating,
      rank: u.rank as RankTier,
      level: u.level,
      shipModel: u.shipModel,
      propulsion: 'IGNITION',
      publicPassed: 0,
      publicTotal: 0,
      compiled: false,
      finished: false,
      isWinner: false,
    });

    const matchState: DuelMatchState = {
      matchId: dbMatch.id,
      challenge: publicChallenge,
      queueMode,
      status: 'ACTIVE',
      startedAt: now,
      endsAt,
      players: [toDuelPlayer(u1), toDuelPlayer(u2)],
      winnerId: null,
    };

    await this.redis.set(
      this.matchKey(dbMatch.id),
      JSON.stringify(matchState),
      'EX',
      publicChallenge.timeLimitSeconds + 300,
    );

    const startEvent: ReplayEvent = {
      id: crypto.randomUUID(),
      timestamp: now,
      offsetMs: 0,
      userId: 'system',
      username: 'ZEKKO',
      type: 'MATCH_START',
      publicPassed: 0,
      publicTotal: 0,
      allPassed: false,
      summary: `Match started on "${publicChallenge.title}"`,
    };
    await this.redis.set(
      this.replayKey(dbMatch.id),
      JSON.stringify([startEvent]),
      'EX',
      publicChallenge.timeLimitSeconds + 600,
    );

    return matchState;
  }

  async getMatchState(matchId: string): Promise<DuelMatchState | null> {
    const raw = await this.redis.get(this.matchKey(matchId));
    return raw ? (JSON.parse(raw) as DuelMatchState) : null;
  }

  async runOrSubmit(
    matchId: string,
    userId: string,
    files: ChallengeFile[],
    submit: boolean,
  ): Promise<{
    match: DuelMatchState;
    result: ExecutionResult;
    impact?: { fromUserId: string; toUserId: string; effect: ImpactEffectType };
    newlyCompleted: boolean;
  }> {
    const match = await this.getMatchState(matchId);
    if (!match) {
      throw new Error('Match not found or expired.');
    }
    if (match.status !== 'ACTIVE') {
      throw new Error('Match has already ended.');
    }
    if (Date.now() > match.endsAt) {
      match.status = 'EXPIRED';
      await this.redis.set(this.matchKey(matchId), JSON.stringify(match), 'EX', 300);
      throw new Error('Match time expired.');
    }

    const challenge = getChallengeById(match.challenge.id)!;
    const result = await this.execution.runAndAwait({
      jobId: `duel-${matchId}-${userId}-${crypto.randomUUID()}`,
      userId,
      challengeId: challenge.id,
      matchId,
      language: challenge.language,
      mode: submit ? 'DUEL_SUBMIT' : 'DUEL_RUN',
      files,
      publicTestFile: challenge.publicTests,
      hiddenTestFile: submit ? challenge.hiddenTests : undefined,
      submittedAt: Date.now(),
    });

    // Re-read latest state after async execution
    const latest = (await this.getMatchState(matchId)) ?? match;
    const player = latest.players.find((p) => p.userId === userId);
    const opponent = latest.players.find((p) => p.userId !== userId);
    if (!player || !opponent) {
      throw new Error('Player is not part of this match.');
    }

    player.compiled = result.compiled;
    player.publicPassed = result.publicPassed;
    player.publicTotal = result.publicTotal;

    let effect: ImpactEffectType | undefined;
    if (submit && result.allPassed) {
      effect = 'WARP_BURST';
    } else if (result.compiled && result.publicTotal > 0 && result.publicPassed === result.publicTotal) {
      effect = 'ENERGY_PROJECTILE';
    } else if (result.publicTotal > 0 && result.publicPassed >= Math.ceil(result.publicTotal / 2)) {
      effect = 'ASTEROID_WAVE';
    } else if (result.publicPassed > 0) {
      effect = 'SMALL_ASTEROID';
    } else if (result.compiled) {
      effect = 'CLUSTER';
    }

    player.lastImpact = effect;
    player.propulsion = getPropulsionFromProgress(
      result.compiled,
      result.publicPassed,
      result.publicTotal,
      Boolean(submit && result.allPassed),
    );

    let newlyCompleted = false;

    // Record milestone replay event
    const replayRaw = await this.redis.get(this.replayKey(matchId));
    const replayEvents: ReplayEvent[] = replayRaw ? (JSON.parse(replayRaw) as ReplayEvent[]) : [];
    const nowTs = Date.now();
    replayEvents.push({
      id: crypto.randomUUID(),
      timestamp: nowTs,
      offsetMs: nowTs - latest.startedAt,
      userId: player.userId,
      username: player.username,
      type: submit ? 'SUBMIT' : 'RUN_TESTS',
      publicPassed: result.publicPassed,
      publicTotal: result.publicTotal,
      allPassed: result.allPassed,
      codeSnapshot: files[0]?.content?.slice(0, 6000),
      summary: submit
        ? result.allPassed
          ? `${player.username} submitted a fully validated fix!`
          : `${player.username} submitted (${result.publicPassed}/${result.publicTotal} public)`
        : `${player.username} ran tests (${result.publicPassed}/${result.publicTotal} public)`,
    });
    await this.redis.set(this.replayKey(matchId), JSON.stringify(replayEvents), 'EX', 1200);

    if (submit && result.allPassed && latest.status === 'ACTIVE') {
      // Idempotent winner lock
      const lockAcquired = await this.redis.set(
        `zekko:duel:winner-lock:${matchId}`,
        userId,
        'EX',
        600,
        'NX',
      );

      if (lockAcquired === 'OK') {
        newlyCompleted = true;
        latest.status = 'COMPLETED';
        latest.winnerId = userId;
        player.finished = true;
        player.isWinner = true;

        const p1 = latest.players[0];
        const p2 = latest.players[1];
        const p1Won = p1.userId === userId ? 1 : 0;
        const { newA, newB } = computeElo(p1.rating, p2.rating, p1Won);

        latest.ratingChanges = {
          [p1.userId]: { before: p1.rating, after: newA, delta: newA - p1.rating },
          [p2.userId]: { before: p2.rating, after: newB, delta: newB - p2.rating },
        };

        p1.rating = newA;
        p1.rank = getRankFromRating(newA);
        p2.rating = newB;
        p2.rank = getRankFromRating(newB);

        const durationMs = Date.now() - latest.startedAt;
        await Promise.all([
          this.prisma.user.update({
            where: { id: p1.userId },
            data: {
              rating: newA,
              rank: p1.rank,
              wins: { increment: p1Won ? 1 : 0 },
              losses: { increment: p1Won ? 0 : 1 },
              xp: { increment: p1Won ? 200 : 50 },
            },
          }),
          this.prisma.user.update({
            where: { id: p2.userId },
            data: {
              rating: newB,
              rank: p2.rank,
              wins: { increment: p1Won ? 0 : 1 },
              losses: { increment: p1Won ? 1 : 0 },
              xp: { increment: p1Won ? 50 : 200 },
            },
          }),
          this.prisma.match.update({
            where: { id: matchId },
            data: {
              status: 'COMPLETED',
              winnerId: userId,
              p1RatingNew: newA,
              p2RatingNew: newB,
              durationMs,
              replayJson: JSON.stringify(replayEvents),
              endedAt: new Date(),
            },
          }),
        ]);
      }
    }

    await this.redis.set(this.matchKey(matchId), JSON.stringify(latest), 'EX', 600);

    return {
      match: latest,
      result,
      impact: effect ? { fromUserId: userId, toUserId: opponent.userId, effect } : undefined,
      newlyCompleted,
    };
  }

  async getReplay(matchId: string): Promise<MatchReplayData> {
    const dbMatch = await this.prisma.match.findUnique({ where: { id: matchId } });
    if (!dbMatch) {
      throw new Error('Match not found.');
    }
    const ch = getChallengeById(dbMatch.challengeId);
    let events: ReplayEvent[] = [];
    if (dbMatch.replayJson) {
      events = JSON.parse(dbMatch.replayJson) as ReplayEvent[];
    } else {
      const raw = await this.redis.get(this.replayKey(matchId));
      if (raw) events = JSON.parse(raw) as ReplayEvent[];
    }

    return {
      matchId: dbMatch.id,
      challengeTitle: ch?.title ?? dbMatch.challengeId,
      winnerId: dbMatch.winnerId,
      durationMs: dbMatch.durationMs,
      events,
    };
  }
}
