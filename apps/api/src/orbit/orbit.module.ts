import { Module } from '@nestjs/common';
import { OrbitController } from './orbit.controller';
import { OrbitService } from './orbit.service';

@Module({
  controllers: [OrbitController],
  providers: [OrbitService],
})
export class OrbitModule {}
