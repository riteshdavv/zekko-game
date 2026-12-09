import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { ChallengeFile, CommunityFileItem } from '@zekko/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { CommunityService, type CreateCommunityIssueDto } from './community.service';

@Controller('community')
export class CommunityController {
  constructor(private readonly communityService: CommunityService) {}

  @Post('scan')
  scan(@Body() body: { files: CommunityFileItem[] }) {
    return this.communityService.scanFiles(body.files ?? []);
  }

  @Get('issues')
  listPublic() {
    return this.communityService.listPublicIssues();
  }

  @UseGuards(JwtAuthGuard)
  @Get('issues/mine')
  listMine(@Req() req: { user: { userId: string } }) {
    return this.communityService.listMyMissions(req.user.userId);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get('issues/invite/:code')
  getByInvite(
    @Param('code') code: string,
    @Req() req: { user?: { userId: string } },
  ) {
    return this.communityService.lookupByInvite(code, req.user?.userId);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get('issues/:id')
  getOne(
    @Param('id') id: string,
    @Query('invite') invite?: string,
    @Req() req?: { user?: { userId: string } },
  ) {
    return this.communityService.getIssueDetail(id, req?.user?.userId, invite);
  }

  @UseGuards(JwtAuthGuard)
  @Post('issues')
  create(
    @Req() req: { user: { userId: string } },
    @Body() body: CreateCommunityIssueDto,
  ) {
    return this.communityService.createIssue(req.user.userId, body);
  }

  @UseGuards(JwtAuthGuard)
  @Post('issues/:id/solve')
  solve(
    @Param('id') id: string,
    @Req() req: { user: { userId: string } },
    @Body() body: { files: ChallengeFile[]; submit?: boolean; inviteCode?: string },
  ) {
    return this.communityService.solveIssue(
      id,
      req.user.userId,
      body.files,
      Boolean(body.submit),
      body.inviteCode,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Post('submissions/:subId/review')
  review(
    @Param('subId') subId: string,
    @Req() req: { user: { userId: string } },
    @Body() body: { decision: 'ACCEPTED' | 'CHANGES_REQUESTED'; authorNote?: string },
  ) {
    return this.communityService.reviewSubmission(
      subId,
      req.user.userId,
      body.decision,
      body.authorNote,
    );
  }
}
