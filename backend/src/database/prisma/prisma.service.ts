import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { AppConfig } from '../../config';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private config: AppConfig;

  constructor(config: AppConfig) {
    let url = config.databaseUrl;
    if (config.databaseUseSsl) {
      // Ensure sslmode=require is appended if not already present
      if (!url.includes('sslmode=')) {
        const separator = url.includes('?') ? '&' : '?';
        url = `${url}${separator}sslmode=require`;
      }
    } else {
      // Ensure SSL is explicitly disabled regardless of what the URL says
      url = url.replace(/[?&]sslmode=[^&]*/g, '');
      const separator = url.includes('?') ? '&' : '?';
      url = `${url}${separator}sslmode=disable`;
    }
    // Always pass datasourceUrl explicitly so Prisma uses AppConfig's URL,
    // not its own .env resolution (which may differ from NestJS's ConfigModule)
    super({ datasourceUrl: url });
    this.config = config;
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
    } catch (err: any) {
      // Log but do not throw — a missing database should not crash the app at boot
      console.error(`Prisma connection failed: ${err.message}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
