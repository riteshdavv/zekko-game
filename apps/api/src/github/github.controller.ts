import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { GithubService } from './github.service';

@Controller('github')
export class GithubController {
  constructor(private readonly githubService: GithubService) {}

  @UseGuards(JwtAuthGuard)
  @Post('import')
  importRepoFiles(
    @Body() body: { repo: string; paths: string[]; ref?: string; githubToken?: string },
  ) {
    return this.githubService.importFiles(body.repo, body.paths, body.ref, body.githubToken);
  }

  @UseGuards(JwtAuthGuard)
  @Get('patch/:submissionId')
  getPatch(@Param('submissionId') submissionId: string) {
    return this.githubService.generatePatch(submissionId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('create-pr')
  createPr(
    @Body()
    body: {
      submissionId: string;
      repo: string;
      githubToken: string;
      baseBranch?: string;
    },
  ) {
    return this.githubService.createPullRequest(
      body.submissionId,
      body.repo,
      body.githubToken,
      body.baseBranch,
    );
  }
}
