import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import * as winston from 'winston';
import { v4 as uuidv4 } from 'uuid';
import { AsyncLocalStorage } from 'async_hooks';

const asyncLocalStorage = new AsyncLocalStorage<{ correlationId: string }>();

export function getCorrelationId(): string {
  const store = asyncLocalStorage.getStore();
  return store?.correlationId ?? 'no-correlation-id';
}

export function runWithCorrelationId<T>(correlationId: string, fn: () => T): T {
  return asyncLocalStorage.run({ correlationId }, fn);
}

@Injectable()
export class LoggerService implements NestLoggerService {
  private readonly logger: winston.Logger;

  constructor() {
    this.logger = winston.createLogger({
      level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json(),
      ),
      defaultMeta: { service: 'polyglot-meet-backend' },
      transports: [
        new winston.transports.Console({
          format: process.env.NODE_ENV !== 'production'
            ? winston.format.combine(
                winston.format.colorize(),
                winston.format.printf(({ timestamp, level, message, correlationId, context, ...meta }) => {
                  const cid = correlationId || getCorrelationId();
                  const ctx = context ? `[${context}]` : '';
                  return `${timestamp} ${level} ${ctx} ${cid}: ${message} ${Object.keys(meta).length ? JSON.stringify(meta) : ''}`;
                }),
              )
            : winston.format.json(),
        }),
      ],
    });
  }

  log(message: string, context?: string): void {
    this.logger.info(message, { context, correlationId: getCorrelationId() });
  }

  error(message: string, trace?: string, context?: string): void {
    this.logger.error(message, { trace, context, correlationId: getCorrelationId() });
  }

  warn(message: string, context?: string): void {
    this.logger.warn(message, { context, correlationId: getCorrelationId() });
  }

  debug(message: string, context?: string): void {
    this.logger.debug(message, { context, correlationId: getCorrelationId() });
  }

  verbose(message: string, context?: string): void {
    this.logger.verbose(message, { context, correlationId: getCorrelationId() });
  }
}
