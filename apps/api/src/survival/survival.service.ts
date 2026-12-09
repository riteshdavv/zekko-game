import crypto from 'node:crypto';
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { getChallengeById, listPublicChallenges } from '@zekko/challenges';
import {
  getLevelFromXp,
  type ChallengeFile,
  type SurvivalSessionState,
} from '@zekko/shared';
import type { Redis } from 'ioredis';
import { ExecutionService } from '../execution/execution.service';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS_CLIENT } from '../redis/redis.module';

@Injectable()
export class SurvivalService {
  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly prisma: PrismaService,
    private readonly execution: ExecutionService,
  ) {}

  private key(sessionId: string) {
    return `zekko:survival:${sessionId}`;
  }

  async startSession(userId: string): Promise<SurvivalSessionState> {
    const all = listPublicChallenges();
    const shuffled = [...all].sort(() => Math.random() - 0.5).slice(0, 5);
    const sessionId = `surv-${crypto.randomUUID()}`;

    const state: SurvivalSessionState = {
      sessionId,
      userId,
      livesRemaining: 3,
      maxLives: 3,
      round: 1,
      clearedChallengeIds: [],
      currentChallenge: shuffled[0],
      status: 'ACTIVE',
      score: 0,
    };

    await this.redis.set(
      this.key(sessionId),
      JSON.stringify({ state, queueIds: shuffled.map((c) => c.id) }),
      'EX',
      3600,
    );

    return state;
  }

  async submitRound(
    sessionId: string,
    userId: string,
    files: ChallengeFile[],
    idempotencyKey?: string,
  ) {
    const raw = await this.redis.get(this.key(sessionId));
    if (!raw) {
      throw new NotFoundException('Survival session expired or not found.');
    }

    const stored = JSON.parse(raw) as { state: SurvivalSessionState; queueIds: string[] };
    const { state, queueIds } = stored;

    if (state.userId !== userId) {
      throw new BadRequestException('Session does not belong to this pilot.');
    }
    if (state.status !== 'ACTIVE') {
      throw new BadRequestException(`Survival run already ended (${state.status}).`);
    }

    // Idempotency guard so retried clicks never deduct multiple lives
    const dedupeKey = `zekko:survival:dedupe:${sessionId}:${idempotencyKey ?? crypto.randomUUID()}`;
    const lock = await this.redis.set(dedupeKey, '1', 'EX', 60, 'NX');
    if (lock !== 'OK') {
      throw new BadRequestException('Duplicate submission ignored.');
    }

    const challenge = getChallengeById(state.currentChallenge.id)!;
    const result = await this.execution.runAndAwait({
      jobId: `surv-${sessionId}-r${state.round}-${crypto.randomUUID()}`,
      userId,
      challengeId: challenge.id,
      language: challenge.language,
      mode: 'CAMPAIGN',
      files,
      publicTestFile: challenge.publicTests,
      hiddenTestFile: challenge.hiddenTests,
      submittedAt: Date.now(),
    });

    if (result.allPassed) {
      state.clearedChallengeIds.push(challenge.id);
      state.score += 100 + state.livesRemaining * 25;

      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (user) {
        const newXp = user.xp + 75;
        await this.prisma.user.update({
          where: { id: userId },
          data: { xp: newXp, level: getLevelFromXp(newXp) },
        });
      }

      if (state.round >= queueIds.length) {
        state.status = 'VICTORY';
      } else {
        state.round += 1;
        const nextId = queueIds[state.round - 1];
        const nextChallenge = listPublicChallenges().find((c) => c.id === nextId)!;
        state.currentChallenge = nextChallenge;
      }
    } else {
      // Authoritative failed validation deducts 1 life
      state.livesRemaining = Math.max(0, state.livesRemaining - 1);
      if (state.livesRemaining === 0) {
        state.status = 'ELIMINATED';
      }
    }

    await this.redis.set(
      this.key(sessionId),
      JSON.stringify({ state, queueIds }),
      'EX',
      3600,
    );

    return { state, result };
  }
}
