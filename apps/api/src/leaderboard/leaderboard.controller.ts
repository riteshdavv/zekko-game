import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('leaderboard')
export class LeaderboardController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async getLeaderboards() {
    const [globalRank, campaignLegends, communityHeroes] = await Promise.all([
      this.prisma.user.findMany({
        orderBy: [{ rating: 'desc' }, { wins: 'desc' }],
        take: 25,
        select: {
          id: true,
          username: true,
          rating: true,
          rank: true,
          level: true,
          wins: true,
          losses: true,
          shipModel: true,
        },
      }),
      this.prisma.user.findMany({
        orderBy: [{ xp: 'desc' }, { level: 'desc' }],
        take: 25,
        select: {
          id: true,
          username: true,
          xp: true,
          level: true,
          rank: true,
        },
      }),
      this.prisma.user.findMany({
        orderBy: [{ reputation: 'desc' }, { xp: 'desc' }],
        take: 25,
        select: {
          id: true,
          username: true,
          reputation: true,
          rank: true,
          level: true,
          _count: {
            select: {
              communitySubmissions: {
                where: { status: 'ACCEPTED' },
              },
            },
          },
        },
      }),
    ]);

    return {
      globalRank,
      campaignLegends,
      communityHeroes: communityHeroes.map((u) => ({
        id: u.id,
        username: u.username,
        reputation: u.reputation,
        rank: u.rank,
        level: u.level,
        acceptedFixes: u._count.communitySubmissions,
      })),
    };
  }
}
