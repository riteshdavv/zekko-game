import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { BossModule } from './boss/boss.module';
import { ChallengesModule } from './challenges/challenges.module';
import { CommunityModule } from './community/community.module';
import { CoopModule } from './coop/coop.module';
import { DuelModule } from './duel/duel.module';
import { ExecutionModule } from './execution/execution.module';
import { GithubModule } from './github/github.module';
import { LeaderboardModule } from './leaderboard/leaderboard.module';
import { OrbitModule } from './orbit/orbit.module';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { SurvivalModule } from './survival/survival.module';
import { TournamentsModule } from './tournaments/tournaments.module';

@Module({
  imports: [
    PrismaModule,
    RedisModule,
    ExecutionModule,
    AuthModule,
    BossModule,
    ChallengesModule,
    CommunityModule,
    CoopModule,
    DuelModule,
    GithubModule,
    OrbitModule,
    LeaderboardModule,
    SurvivalModule,
    TournamentsModule,
  ],
})
export class AppModule {}
