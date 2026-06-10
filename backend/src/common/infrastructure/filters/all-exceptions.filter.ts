import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { FastifyReply } from 'fastify';
import { LoggerService } from '../../../observability/logger.service';
import { DomainError } from '../../domain/errors';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: LoggerService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const reply = ctx.getResponse<FastifyReply>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let code = 'INTERNAL_ERROR';
    let errors: unknown = undefined;

    if (exception instanceof DomainError) {
      statusCode = exception.statusCode;
      message = exception.message;
      code = exception.code;
    } else if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const res = exception.getResponse();
      message = typeof res === 'string' ? res : (res as Record<string, unknown>).message as string;
      code = 'HTTP_ERROR';
      errors = typeof res === 'object' ? (res as Record<string, unknown>).errors : undefined;
    } else if (exception instanceof Error) {
      message = exception.message;
    }

    this.logger.error(
      `${exception instanceof Error ? exception.stack : message}`,
      undefined,
      'ExceptionFilter',
    );

    reply.status(statusCode).send({
      success: false,
      statusCode,
      message,
      code,
      errors,
      timestamp: new Date().toISOString(),
    });
  }
}
