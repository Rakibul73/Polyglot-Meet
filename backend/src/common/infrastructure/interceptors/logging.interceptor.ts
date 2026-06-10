import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { v4 as uuidv4 } from 'uuid';
import { FastifyRequest } from 'fastify';
import { LoggerService, runWithCorrelationId } from '../../../observability/logger.service';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: LoggerService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const correlationId = uuidv4();
    const { method, url } = request;
    const now = Date.now();

    return runWithCorrelationId(correlationId, () => {
      this.logger.log(`➡️  ${method} ${url}`, context.getClass().name);

      return next.handle().pipe(
        tap(() => {
          const duration = Date.now() - now;
          this.logger.log(`⬅️  ${method} ${url} ${duration}ms`, context.getClass().name);
        }),
      );
    });
  }
}
