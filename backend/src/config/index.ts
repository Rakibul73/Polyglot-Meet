import { Injectable, Logger } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';
import { z } from 'zod';

const toBool = (val: unknown): boolean => {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') return val.toLowerCase() === 'true';
  return Boolean(val);
};

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().url(),
  DATABASE_USE_SSL: z.coerce.boolean().default(false),
  REDIS_URL: z.string(),
  REDIS_USE_SSL: z.preprocess(toBool, z.boolean().default(false)),
  RABBITMQ_URL: z.string(),
  RABBITMQ_USE_SSL: z.preprocess(toBool, z.boolean().default(false)),
  MINIO_ENDPOINT: z.string().default('localhost'),
  MINIO_PORT: z.coerce.number().default(9000),
  MINIO_ACCESS_KEY: z.string(),
  MINIO_SECRET_KEY: z.string(),
  MINIO_USE_SSL: z.preprocess(toBool, z.boolean().default(false)),
  JWT_SECRET: z.string().min(10),
  JWT_REFRESH_SECRET: z.string().min(10),
  JWT_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  AI_SERVICE_URL: z.string().url().default('http://localhost:8000'),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),
});

export type EnvConfig = z.infer<typeof envSchema>;

@Injectable()
export class AppConfig {
  private readonly config: EnvConfig;
  private readonly logger = new Logger(AppConfig.name);

  constructor(private readonly nestConfig: NestConfigService) {
    const raw = {
      NODE_ENV: nestConfig.get<string>('NODE_ENV', 'development'),
      PORT: nestConfig.get<number>('PORT', 4000),
      DATABASE_URL: nestConfig.get<string>('DATABASE_URL', ''),
      DATABASE_USE_SSL: nestConfig.get<string>('DATABASE_USE_SSL', 'false'),
      REDIS_URL: nestConfig.get<string>('REDIS_URL', ''),
      REDIS_USE_SSL: nestConfig.get<string>('REDIS_USE_SSL', 'false'),
      RABBITMQ_URL: nestConfig.get<string>('RABBITMQ_URL', ''),
      RABBITMQ_USE_SSL: nestConfig.get<string>('RABBITMQ_USE_SSL', 'false'),
      MINIO_ENDPOINT: nestConfig.get<string>('MINIO_ENDPOINT', 'localhost'),
      MINIO_PORT: nestConfig.get<number>('MINIO_PORT', 9000),
      MINIO_ACCESS_KEY: nestConfig.get<string>('MINIO_ACCESS_KEY', ''),
      MINIO_SECRET_KEY: nestConfig.get<string>('MINIO_SECRET_KEY', ''),
      MINIO_USE_SSL: nestConfig.get<string>('MINIO_USE_SSL', 'false'),
      JWT_SECRET: nestConfig.get<string>('JWT_SECRET', ''),
      JWT_REFRESH_SECRET: nestConfig.get<string>('JWT_REFRESH_SECRET', ''),
      JWT_EXPIRES_IN: nestConfig.get<string>('JWT_EXPIRES_IN', '15m'),
      JWT_REFRESH_EXPIRES_IN: nestConfig.get<string>('JWT_REFRESH_EXPIRES_IN', '7d'),
      AI_SERVICE_URL: nestConfig.get<string>('AI_SERVICE_URL', 'http://localhost:8000'),
      FRONTEND_URL: nestConfig.get<string>('FRONTEND_URL', 'http://localhost:3000'),
    };

    const result = envSchema.safeParse(raw);
    if (result.success) {
      this.config = result.data;
    } else {
      this.logger.error(`Environment validation failed: ${result.error.message}`);
      this.config = {
        NODE_ENV: 'development',
        PORT: 4000,
        DATABASE_URL: raw.DATABASE_URL,
        DATABASE_USE_SSL: false,
        REDIS_URL: raw.REDIS_URL,
        REDIS_USE_SSL: false,
        RABBITMQ_URL: raw.RABBITMQ_URL,
        RABBITMQ_USE_SSL: false,
        MINIO_ENDPOINT: 'localhost',
        MINIO_PORT: 9000,
        MINIO_ACCESS_KEY: raw.MINIO_ACCESS_KEY,
        MINIO_SECRET_KEY: raw.MINIO_SECRET_KEY,
        MINIO_USE_SSL: false,
        JWT_SECRET: raw.JWT_SECRET,
        JWT_REFRESH_SECRET: raw.JWT_REFRESH_SECRET,
        JWT_EXPIRES_IN: '15m',
        JWT_REFRESH_EXPIRES_IN: '7d',
        AI_SERVICE_URL: 'http://localhost:8000',
        FRONTEND_URL: 'http://localhost:3000',
      };
    }
  }

  get nodeEnv(): string { return this.config.NODE_ENV; }
  get port(): number { return this.config.PORT; }
  get databaseUrl(): string { return this.config.DATABASE_URL; }
  get databaseUseSsl(): boolean { return this.config.DATABASE_USE_SSL; }
  get redisUrl(): string { return this.config.REDIS_URL; }
  get redisUseSsl(): boolean { return this.config.REDIS_USE_SSL; }
  get rabbitMqUrl(): string { return this.config.RABBITMQ_URL; }
  get rabbitMqUseSsl(): boolean { return this.config.RABBITMQ_USE_SSL; }
  get minioEndpoint(): string { return this.config.MINIO_ENDPOINT; }
  get minioPort(): number { return this.config.MINIO_PORT; }
  get minioAccessKey(): string { return this.config.MINIO_ACCESS_KEY; }
  get minioSecretKey(): string { return this.config.MINIO_SECRET_KEY; }
  get minioUseSsl(): boolean { return this.config.MINIO_USE_SSL; }
  get jwtSecret(): string { return this.config.JWT_SECRET; }
  get jwtRefreshSecret(): string { return this.config.JWT_REFRESH_SECRET; }
  get jwtExpiresIn(): string { return this.config.JWT_EXPIRES_IN; }
  get jwtRefreshExpiresIn(): string { return this.config.JWT_REFRESH_EXPIRES_IN; }
  get aiServiceUrl(): string { return this.config.AI_SERVICE_URL; }
  get frontendUrl(): string { return this.config.FRONTEND_URL; }
}
