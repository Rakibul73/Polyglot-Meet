import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis, { RedisOptions } from 'ioredis';
import { AppConfig } from '../../config';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly client: Redis;
  private readonly pubClient: Redis;
  private readonly subClient: Redis;
  private readonly logger = new Logger(RedisService.name);

  constructor(private readonly config: AppConfig) {
    // Parse the URL manually and pass explicit options to avoid ioredis
    // activating TLS internally based on URL string parsing.
    const parsed = new URL(config.redisUrl);
    const baseOptions: RedisOptions = {
      host: parsed.hostname,
      port: parsed.port ? parseInt(parsed.port, 10) : 6379,
      ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
      ...(parsed.username ? { username: decodeURIComponent(parsed.username) } : {}),
      // Only enable TLS when explicitly configured
      ...(config.redisUseSsl ? { tls: {} } : {}),
      // Prevent unhandled errors from crashing the process during retry loops
      lazyConnect: false,
      enableReadyCheck: true,
      maxRetriesPerRequest: 3,
      retryStrategy: (times: number) => Math.min(times * 200, 2000),
    };

    this.client = new Redis(baseOptions);
    this.pubClient = new Redis(baseOptions);
    this.subClient = new Redis(baseOptions);

    // Handle errors gracefully so they don't surface as unhandled rejections
    const handleError = (name: string) => (err: Error) => {
      this.logger.error(`Redis ${name} error: ${err.message}`);
    };
    this.client.on('error', handleError('client'));
    this.pubClient.on('error', handleError('pubClient'));
    this.subClient.on('error', handleError('subClient'));
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<'OK'> {
    if (ttlSeconds) {
      return this.client.set(key, value, 'EX', ttlSeconds);
    }
    return this.client.set(key, value);
  }

  async del(key: string): Promise<number> {
    return this.client.del(key);
  }

  async publish(channel: string, message: string): Promise<number> {
    return this.pubClient.publish(channel, message);
  }

  async subscribe(channel: string, callback: (message: string) => void): Promise<void> {
    await this.subClient.subscribe(channel);
    this.subClient.on('message', (ch: string, msg: string) => {
      if (ch === channel) {
        callback(msg);
      }
    });
  }

  async unsubscribe(channel: string): Promise<void> {
    await this.subClient.unsubscribe(channel);
  }

  onModuleDestroy(): void {
    this.client.disconnect();
    this.pubClient.disconnect();
    this.subClient.disconnect();
  }
}
