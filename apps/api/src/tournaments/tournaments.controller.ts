import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import type { Difficulty, SupportedLanguage } from '@zekko/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { TournamentsService } from './tournaments.service';

@Controller('tournaments')
export class TournamentsController {
  constructor(private readonly tournamentsService: TournamentsService) {}

  @UseGuards(OptionalJwtAuthGuard)
  @Get()
  list(@Req() req: { user?: { userId: string } }) {
    return this.tournamentsService.listTournaments(req.user?.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(
    @Req() req: { user: { userId: string } },
    @Body()
    body: {
      title: string;
      difficulty?: Difficulty;
      language?: SupportedLanguage;
      maxPlayers?: number;
    },
  ) {
    return this.tournamentsService.createTournament(req.user.userId, body);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/join')
  join(@Param('id') id: string, @Req() req: { user: { userId: string } }) {
    return this.tournamentsService.joinTournament(id, req.user.userId);
  }
}
