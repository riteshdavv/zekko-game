import { Module } from '@nestjs/common';
import { DuelController } from './duel.controller';
import { DuelGateway } from './duel.gateway';
import { DuelService } from './duel.service';

@Module({
  controllers: [DuelController],
  providers: [DuelService, DuelGateway],
})
export class DuelModule {}
