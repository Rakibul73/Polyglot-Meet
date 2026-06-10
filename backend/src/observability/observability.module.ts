import { Global, Module } from '@nestjs/common';
import { LoggerService } from './logger.service';
import { OtelService } from './otel.service';

@Global()
@Module({
  providers: [LoggerService, OtelService],
  exports: [LoggerService, OtelService],
})
export class ObservabilityModule {}
