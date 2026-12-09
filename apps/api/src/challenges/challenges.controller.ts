import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import type { ChallengeFile } from '@zekko/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ChallengesService } from './challenges.service';

@Controller('challenges')
export class ChallengesController {
  constructor(private readonly challengesService: ChallengesService) {}

  @Get()
  list() {
    return this.challengesService.listAll();
  }

  @UseGuards(JwtAuthGuard)
  @Get('campaign/me')
  listForPilot(@Req() req: { user: { userId: string } }) {
    return this.challengesService.listWithProgress(req.user.userId);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.challengesService.getOnePublic(id);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/debrief')
  getDebrief(
    @Param('id') id: string,
    @Req() req: { user: { userId: string } },
  ) {
    return this.challengesService.getDebrief(req.user.userId, id);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/run')
  runTests(
    @Param('id') id: string,
    @Req() req: { user: { userId: string } },
    @Body() body: { files: ChallengeFile[]; submit?: boolean },
  ) {
    return this.challengesService.runCampaign(
      req.user.userId,
      id,
      body.files,
      Boolean(body.submit),
    );
  }
}
