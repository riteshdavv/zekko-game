import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OrbitService } from './orbit.service';

@Controller('orbit')
export class OrbitController {
  constructor(private readonly orbitService: OrbitService) {}

  @UseGuards(JwtAuthGuard)
  @Post('hint')
  requestHint(
    @Body()
    body: {
      challengeId: string;
      level: 1 | 2 | 3 | 4;
      contextMode?: 'PRACTICE' | 'CLASSIC_DUEL' | 'COPILOT_DUEL';
      codeContext?: string;
      problemDescription?: string;
    },
  ) {
    return this.orbitService.getHint({
      challengeId: body.challengeId,
      level: body.level ?? 1,
      contextMode: body.contextMode ?? 'PRACTICE',
      codeContext: body.codeContext,
      problemDescription: body.problemDescription,
    });
  }
}
