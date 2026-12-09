import crypto from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { BOSS_FIGHTS, toPublicBossFight } from '@zekko/challenges';
import { getLevelFromXp, type ChallengeFile } from '@zekko/shared';
import { ExecutionService } from '../execution/execution.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BossService {
  constructor(
    private readonly execution: ExecutionService,
    private readonly prisma: PrismaService,
  ) {}

  list() {
    return BOSS_FIGHTS.map(toPublicBossFight);
  }

  async runBoss(id: string, userId: string, files: ChallengeFile[], submit: boolean) {
    const boss = BOSS_FIGHTS.find((b) => b.id === id);
    if (!boss) {
      throw new NotFoundException(`Boss fight ${id} not found`);
    }

    const phaseResults = await Promise.all(
      boss.phaseSpecs.map(async (phase) => {
        const res = await this.execution.runAndAwait({
          jobId: `boss-${boss.id}-${phase.id}-${userId}-${crypto.randomUUID()}`,
          userId,
          challengeId: boss.id,
          mode: 'CAMPAIGN',
          files,
          publicTestFile: phase.testFile,
          submittedAt: Date.now(),
        });
        return {
          phaseId: phase.id,
          title: phase.title,
          subsystem: phase.subsystem,
          critical: phase.critical,
          passed: res.allPassed,
          publicPassed: res.publicPassed,
          publicTotal: res.publicTotal,
          compileError: res.compileError,
          testCases: res.testCases,
        };
      }),
    );

    const defeated = phaseResults.every((p) => !p.critical || p.passed);
    let xpEarned = 0;

    if (submit && defeated) {
      xpEarned = boss.xpReward;
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (user) {
        const newXp = user.xp + xpEarned;
        await this.prisma.user.update({
          where: { id: userId },
          data: { xp: newXp, level: getLevelFromXp(newXp) },
        });
      }
    }

    return {
      defeated,
      xpEarned,
      phases: phaseResults,
    };
  }
}
