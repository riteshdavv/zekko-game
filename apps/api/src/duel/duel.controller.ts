import { Controller, Get, Param } from '@nestjs/common';
import { DuelService } from './duel.service';

@Controller('duel')
export class DuelController {
  constructor(private readonly duelService: DuelService) {}

  @Get(':matchId/replay')
  getReplay(@Param('matchId') matchId: string) {
    return this.duelService.getReplay(matchId);
  }
}
