import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import type { ChallengeFile } from '@zekko/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BossService } from './boss.service';

@Controller('boss')
export class BossController {
  constructor(private readonly bossService: BossService) {}

  @Get()
  list() {
    return this.bossService.list();
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/run')
  run(
    @Param('id') id: string,
    @Req() req: { user: { userId: string } },
    @Body() body: { files: ChallengeFile[]; submit?: boolean },
  ) {
    return this.bossService.runBoss(id, req.user.userId, body.files, Boolean(body.submit));
  }
}
