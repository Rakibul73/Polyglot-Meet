import { Module } from '@nestjs/common';
import { ConfigAppModule } from './config/config.module';
import { PrismaModule } from './database/prisma/prisma.module';
import { RedisModule } from './database/redis/redis.module';
import { RabbitMqModule } from './queue/rabbitmq/rabbitmq.module';
import { MinioModule } from './storage/minio/minio.module';
import { ObservabilityModule } from './observability/observability.module';
import { AuthModule } from './auth/auth.module';
import { MeetingModule } from './meeting/meeting.module';
import { WebRtcModule } from './webrtc/webrtc.module';
import { ChatModule } from './chat/chat.module';
import { RecordingModule } from './recording/recording.module';
import { TranscriptModule } from './transcript/transcript.module';
import { UserModule } from './user/user.module';
import { AppService } from './app.service';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { AllExceptionsFilter } from './common/infrastructure/filters/all-exceptions.filter';
import { LoggingInterceptor } from './common/infrastructure/interceptors/logging.interceptor';
import { TransformInterceptor } from './common/infrastructure/interceptors/transform.interceptor';

@Module({
  imports: [
    ConfigAppModule,
    PrismaModule,
    RedisModule,
    RabbitMqModule,
    MinioModule,
    ObservabilityModule,
    AuthModule,
    MeetingModule,
    WebRtcModule,
    ChatModule,
    RecordingModule,
    TranscriptModule,
    UserModule,
  ],
  providers: [
    AppService,
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
  ],
})
export class AppModule {}
