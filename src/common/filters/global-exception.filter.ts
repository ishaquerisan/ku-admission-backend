import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { RequestWithContext } from '../decorators/current-user.decorator';

interface ExceptionResponseBody {
  message?: string | string[];
  errors?: string[];
  error?: string;
  code?: string;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithContext>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'An unexpected error occurred. Please try again later.';
    let code = 'INTERNAL_SERVER_ERROR';
    let details: unknown = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();

      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const body = res as ExceptionResponseBody;
        if (Array.isArray(body.message)) {
          message = 'Validation failed';
          details = body.message;
          code = 'VALIDATION_ERROR';
        } else if (typeof body.message === 'string') {
          message = body.message;
        }
        if (Array.isArray(body.errors) && body.errors.length > 0) {
          details = body.errors;
        }
        if (body.code) {
          code = body.code;
        } else if (code === 'INTERNAL_SERVER_ERROR') {
          code = this.mapStatusToCode(status);
        }
      }
    } else {
      this.logger.error(
        `Unhandled exception on ${request.method} ${request.url} [requestId=${request.requestId || 'n/a'}]: ${
          exception instanceof Error ? exception.message : 'Unknown error'
        }`,
      );
    }

    response.status(status).json({
      success: false,
      message,
      error: {
        code,
        ...(details !== undefined ? { details } : {}),
      },
    });
  }

  private mapStatusToCode(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return 'BAD_REQUEST';
      case HttpStatus.UNAUTHORIZED:
        return 'UNAUTHORIZED';
      case HttpStatus.FORBIDDEN:
        return 'FORBIDDEN';
      case HttpStatus.NOT_FOUND:
        return 'NOT_FOUND';
      case HttpStatus.CONFLICT:
        return 'CONFLICT';
      case HttpStatus.TOO_MANY_REQUESTS:
        return 'TOO_MANY_REQUESTS';
      case HttpStatus.UNPROCESSABLE_ENTITY:
        return 'UNPROCESSABLE_ENTITY';
      default:
        return 'HTTP_ERROR';
    }
  }
}
