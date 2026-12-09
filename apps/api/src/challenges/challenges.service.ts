import crypto from 'node:crypto';
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { getChallengeById, getChallengeDebrief, listPublicChallenges } from '@zekko/challenges';
import { getLevelFromXp, type ChallengeFile } from '@zekko/shared';
import { ExecutionService } from '../execution/execution.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ChallengesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly execution: ExecutionService,
  ) {}

  listAll() {
    return listPublicChallenges();
  }

  async listWithProgress(userId: string) {
    const challenges = listPublicChallenges();
    const progress = await this.prisma.campaignProgress.findMany({
      where: { userId },
    });
    const byId = new Map(progress.map((p) => [p.challengeId, p]));
    return challenges.map((ch) => ({
      ...ch,
      progress: byId.get(ch.id) ?? {
        completed: false,
        bestTimeMs: null,
        attempts: 0,
      },
    }));
  }

  getOnePublic(id: string) {
    const found = listPublicChallenges().find((c) => c.id === id || c.slug === id);
    if (!found) {
      throw new NotFoundException(`Challenge ${id} not found`);
    }
    return found;
  }

  async runCampaign(userId: string, challengeId: string, files: ChallengeFile[], submit: boolean) {
    const challenge = getChallengeById(challengeId);
    if (!challenge) {
      throw new NotFoundException(`Challenge ${challengeId} not found`);
    }

    const result = await this.execution.runAndAwait({
      jobId: `camp-${userId}-${crypto.randomUUID()}`,
      userId,
      challengeId: challenge.id,
      language: challenge.language,
      mode: 'CAMPAIGN',
      files,
      publicTestFile: challenge.publicTests,
      hiddenTestFile: submit ? challenge.hiddenTests : undefined,
      submittedAt: Date.now(),
    });

    let xpEarned = 0;
    let firstCompletion = false;

    if (submit) {
      const existing = await this.prisma.campaignProgress.findUnique({
        where: { userId_challengeId: { userId, challengeId: challenge.id } },
      });

      const passedAll = result.allPassed;
      if (passedAll && !existing?.completed) {
        firstCompletion = true;
        xpEarned = challenge.xpReward;
      }

      await this.prisma.campaignProgress.upsert({
        where: { userId_challengeId: { userId, challengeId: challenge.id } },
        create: {
          userId,
          challengeId: challenge.id,
          completed: passedAll,
          bestTimeMs: passedAll ? result.durationMs : null,
          attempts: 1,
          completedAt: passedAll ? new Date() : null,
        },
        update: {
          attempts: { increment: 1 },
          completed: existing?.completed || passedAll,
          bestTimeMs:
            passedAll && (!existing?.bestTimeMs || result.durationMs < existing.bestTimeMs)
              ? result.durationMs
              : existing?.bestTimeMs ?? null,
          completedAt: existing?.completedAt ?? (passedAll ? new Date() : null),
        },
      });

      if (xpEarned > 0) {
        const user = await this.prisma.user.findUnique({ where: { id: userId } });
        if (user) {
          const newXp = user.xp + xpEarned;
          await this.prisma.user.update({
            where: { id: userId },
            data: {
              xp: newXp,
              level: getLevelFromXp(newXp),
            },
          });
        }
      }
    }

    return {
      result,
      xpEarned,
      firstCompletion,
      debrief: submit && result.allPassed ? challenge.debrief : undefined,
    };
  }

  async getDebrief(userId: string, challengeId: string) {
    const challenge = getChallengeById(challengeId);
    if (!challenge) {
      throw new NotFoundException(`Challenge ${challengeId} not found`);
    }

    const [progress, completedMatch] = await Promise.all([
      this.prisma.campaignProgress.findUnique({
        where: { userId_challengeId: { userId, challengeId: challenge.id } },
      }),
      this.prisma.match.findFirst({
        where: {
          challengeId: challenge.id,
          status: 'COMPLETED',
          OR: [{ player1Id: userId }, { player2Id: userId }],
        },
      }),
    ]);

    if (!progress?.completed && !completedMatch) {
      throw new ForbiddenException('Complete this mission or duel to unlock the Post-Mission Debrief.');
    }

    return getChallengeDebrief(challenge.id);
  }
}
