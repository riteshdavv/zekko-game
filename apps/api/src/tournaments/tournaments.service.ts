import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Difficulty, SupportedLanguage } from '@zekko/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TournamentsService {
  constructor(private readonly prisma: PrismaService) {}

  async getCurrentSeason() {
    let season = await this.prisma.season.findFirst({
      where: { active: true },
      orderBy: { number: 'desc' },
    });

    if (!season) {
      const endsAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
      season = await this.prisma.season.create({
        data: {
          name: 'Season 1: Nebula Awakening',
          number: 1,
          active: true,
          endsAt,
        },
      });
    }

    return {
      id: season.id,
      name: season.name,
      number: season.number,
      active: season.active,
      startsAt: season.startsAt.toISOString(),
      endsAt: season.endsAt.toISOString(),
    };
  }

  async listTournaments(viewerId?: string) {
    const [season, rows] = await Promise.all([
      this.getCurrentSeason(),
      this.prisma.tournament.findMany({
        orderBy: { startsAt: 'asc' },
        include: { participants: { select: { userId: true } } },
      }),
    ]);

    return {
      season,
      tournaments: rows.map((t) => ({
        id: t.id,
        title: t.title,
        difficulty: t.difficulty as Difficulty,
        language: t.language as SupportedLanguage,
        maxPlayers: t.maxPlayers,
        status: t.status as 'OPEN' | 'IN_PROGRESS' | 'COMPLETED',
        participantCount: t.participants.length,
        joined: Boolean(viewerId && t.participants.some((p) => p.userId === viewerId)),
        startsAt: t.startsAt.toISOString(),
      })),
    };
  }

  async createTournament(
    userId: string,
    dto: { title: string; difficulty?: Difficulty; language?: SupportedLanguage; maxPlayers?: number },
  ) {
    if (!dto.title?.trim()) {
      throw new BadRequestException('Tournament title is required.');
    }

    const created = await this.prisma.tournament.create({
      data: {
        title: dto.title.trim(),
        difficulty: dto.difficulty ?? 'INTERMEDIATE',
        language: dto.language ?? 'typescript',
        maxPlayers: Math.min(64, Math.max(4, dto.maxPlayers ?? 16)),
        status: 'OPEN',
        startsAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        participants: {
          create: { userId },
        },
      },
      include: { participants: { select: { userId: true } } },
    });

    return {
      id: created.id,
      title: created.title,
      difficulty: created.difficulty,
      language: created.language,
      maxPlayers: created.maxPlayers,
      status: created.status,
      participantCount: created.participants.length,
      joined: true,
      startsAt: created.startsAt.toISOString(),
    };
  }

  async joinTournament(id: string, userId: string) {
    const t = await this.prisma.tournament.findUnique({
      where: { id },
      include: { participants: true },
    });
    if (!t) throw new NotFoundException('Tournament not found.');
    if (t.status !== 'OPEN') throw new BadRequestException('Tournament is not open for registration.');
    if (t.participants.some((p) => p.userId === userId)) {
      return { joined: true };
    }
    if (t.participants.length >= t.maxPlayers) {
      throw new BadRequestException('Tournament bracket is full.');
    }

    await this.prisma.tournamentParticipant.create({
      data: { tournamentId: id, userId },
    });
    return { joined: true };
  }
}
