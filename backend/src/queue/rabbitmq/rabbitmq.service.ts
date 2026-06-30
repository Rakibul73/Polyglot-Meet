import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import * as amqp from 'amqplib';
import { AppConfig } from '../../config';

@Injectable()
export class RabbitMqService implements OnModuleInit, OnModuleDestroy {
  private connection: any;
  private channel: any;
  private connected = false;
  private readonly logger = new Logger(RabbitMqService.name);

  constructor(private readonly config: AppConfig) {}

  async onModuleInit(): Promise<void> {
    let url = this.config.rabbitMqUrl;
    if (this.config.rabbitMqUseSsl) {
      url = url.replace('amqp://', 'amqps://');
    }
    try {
      this.connection = await amqp.connect(url);
      this.channel = await this.connection.createChannel();
      this.connected = true;
      this.logger.log('RabbitMQ connected successfully');
    } catch (err: any) {
      // Log but do not throw — a missing RabbitMQ should not crash the app
      this.logger.error(`RabbitMQ connection failed: ${err.message}`);
    }
  }

  isConnected(): boolean {
    return this.connected;
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();
  }

  async assertQueue(queue: string, options?: Record<string, unknown>): Promise<Record<string, unknown>> {
    return this.channel.assertQueue(queue, { durable: true, ...options });
  }

  async assertExchange(exchange: string, type: string, options?: Record<string, unknown>): Promise<Record<string, unknown>> {
    return this.channel.assertExchange(exchange, type, { durable: true, ...options });
  }

  async bindQueue(queue: string, exchange: string, routingKey: string): Promise<Record<string, unknown>> {
    return this.channel.bindQueue(queue, exchange, routingKey);
  }

  async publish(exchange: string, routingKey: string, content: unknown): Promise<boolean> {
    return this.channel.publish(exchange, routingKey, Buffer.from(JSON.stringify(content)), {
      persistent: true,
      contentType: 'application/json',
    });
  }

  async consume(queue: string, handler: (msg: any) => Promise<void>): Promise<void> {
    await this.channel.consume(queue, async (msg: any) => {
      if (msg) {
        try {
          await handler(msg);
          this.channel.ack(msg);
        } catch {
          this.channel.nack(msg, false, true);
        }
      }
    });
  }

  async sendToQueue(queue: string, content: unknown): Promise<boolean> {
    return this.channel.sendToQueue(queue, Buffer.from(JSON.stringify(content)), {
      persistent: true,
      contentType: 'application/json',
    });
  }

  getChannel(): any {
    return this.channel;
  }
}
