import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { AppConfig } from '../../config';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private config: AppConfig;

  constructor(config: AppConfig) {
    if (config.databaseUseSsl) {
      let url = config.databaseUrl;
      const separator = url.includes('?') ? '&' : '?';
      url = `${url}${separator}sslmode=require`;
      super({ datasourceUrl: url });
    } else {
      super();
    }
    this.config = config;
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
