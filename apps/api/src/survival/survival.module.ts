import { Module } from '@nestjs/common';
import { SurvivalController } from './survival.controller';
import { SurvivalService } from './survival.service';

@Module({
  controllers: [SurvivalController],
  providers: [SurvivalService],
})
export class SurvivalModule {}
