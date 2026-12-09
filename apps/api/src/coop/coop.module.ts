import { Module } from '@nestjs/common';
import { CoopGateway } from './coop.gateway';
import { CoopService } from './coop.service';

@Module({
  providers: [CoopService, CoopGateway],
})
export class CoopModule {}
