import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { AppModule } from './app.module';
import { AppConfig } from './config';
import { LoggerService } from './observability/logger.service';
import { OtelService } from './observability/otel.service';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: false }),
  );

  const config = app.get(AppConfig);
  const logger = app.get(LoggerService);

  app.enableCors({
    origin: config.frontendUrl,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  const helmet = await import('@fastify/helmet');
  await app.register(helmet.default, {
    contentSecurityPolicy: false,
  });

  const rateLimit = await import('@fastify/rate-limit');
  await app.register(rateLimit.default, {
    max: 100,
    timeWindow: '1 minute',
  });

  app.setGlobalPrefix('api/v1');

  app.enableShutdownHooks();

  const otelService = app.get(OtelService);
  await otelService.onModuleInit();

  await app.listen(config.port, '0.0.0.0');
  logger.log(`Server running on http://localhost:${config.port}/api/v1`);
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
