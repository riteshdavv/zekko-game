import { Body, Controller, Param, Post, Req, UseGuards } from '@nestjs/common';
import type { ChallengeFile } from '@zekko/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SurvivalService } from './survival.service';

@Controller('survival')
export class SurvivalController {
  constructor(private readonly survivalService: SurvivalService) {}

  @UseGuards(JwtAuthGuard)
  @Post('start')
  start(@Req() req: { user: { userId: string } }) {
    return this.survivalService.startSession(req.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':sessionId/submit')
  submit(
    @Param('sessionId') sessionId: string,
    @Req() req: { user: { userId: string } },
    @Body() body: { files: ChallengeFile[]; idempotencyKey?: string },
  ) {
    return this.survivalService.submitRound(
      sessionId,
      req.user.userId,
      body.files,
      body.idempotencyKey,
    );
  }
}
