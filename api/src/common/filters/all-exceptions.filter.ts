import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';
import { toIsoUtc } from '../utils/date.util';

/** PostgreSQL error codes that are the client's fault, not a server failure. */
const PG_CLIENT_ERRORS: Record<string, { status: HttpStatus; error: string }> =
  {
    '23505': { status: HttpStatus.CONFLICT, error: 'Conflict' }, // unique_violation
    '23503': { status: HttpStatus.BAD_REQUEST, error: 'Bad Request' }, // foreign_key_violation
    '23514': { status: HttpStatus.BAD_REQUEST, error: 'Bad Request' }, // check_violation
  };

interface ErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
  detail?: Record<string, unknown>;
}

/**
 * One response shape for every error:
 *   { statusCode, error, message, path, timestamp, detail? }
 * HttpExceptions (400/401/403/404/409 raised by the app) keep their status and message.
 * Any other error is unexpected: the response includes the full technical message
 * and detail (error name, stack and, for database errors, the PostgreSQL code,
 * detail, constraint and query), as HU-02 #10 requires so support can identify it.
 * Exposing internals is risk R7 in docs/KNOWN_RISKS.md.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionsFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const body = this.toBody(exception, request);

    if (body.statusCode >= 500) {
      this.logger.error(
        `${request.method} ${body.path} -> ${body.statusCode}: ${String(body.message)}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }
    response.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown, request: Request): ErrorBody {
    const base = {
      // Path only, without the query string: GET /auth/login carries the password
      // in the URL (risk R9), and it must not be echoed back or logged.
      path: request.originalUrl.split('?')[0],
      timestamp: toIsoUtc(new Date()),
    };

    if (exception instanceof HttpException) {
      const payload = exception.getResponse();
      const { message, error } =
        typeof payload === 'string'
          ? { message: payload, error: exception.name }
          : (payload as { message?: string | string[]; error?: string });
      return {
        statusCode: exception.getStatus(),
        error: error ?? exception.name,
        message: message ?? exception.message,
        ...base,
      };
    }

    const detail = technicalDetail(exception);
    const pgCode =
      exception instanceof QueryFailedError
        ? (detail.code as string | undefined)
        : undefined;
    const mapped = pgCode ? PG_CLIENT_ERRORS[pgCode] : undefined;

    return {
      statusCode: mapped?.status ?? HttpStatus.INTERNAL_SERVER_ERROR,
      error: mapped?.error ?? 'Internal Server Error',
      message:
        exception instanceof Error ? exception.message : String(exception),
      ...base,
      detail,
    };
  }
}

/** Everything useful to diagnose an unexpected error. */
function technicalDetail(exception: unknown): Record<string, unknown> {
  if (!(exception instanceof Error)) {
    return { value: exception };
  }
  const detail: Record<string, unknown> = {
    name: exception.name,
    stack: exception.stack?.split('\n').map((line) => line.trim()),
  };
  if (exception instanceof QueryFailedError) {
    const driverError = exception.driverError as Record<string, unknown>;
    Object.assign(detail, {
      query: exception.query,
      code: driverError.code,
      detail: driverError.detail,
      constraint: driverError.constraint,
      table: driverError.table,
      column: driverError.column,
    });
  }
  // System errors (e.g. ECONNREFUSED when the database is down) carry a code too.
  const systemCode = (exception as { code?: unknown }).code;
  if (systemCode !== undefined && detail.code === undefined) {
    detail.code = systemCode;
  }
  return detail;
}
