import {
  ArgumentsHost,
  BadRequestException,
  ConflictException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();

  const run = (exception: unknown, originalUrl = '/products/1') => {
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', originalUrl }),
        getResponse: () => response,
      }),
    } as unknown as ArgumentsHost;
    filter.catch(exception, host);
    const [status] = response.status.mock.calls[0] as [number];
    const [body] = response.json.mock.calls[0] as [Record<string, unknown>];
    return { status, body };
  };

  // Unexpected errors are logged; keep the test output clean.
  beforeAll(() =>
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined),
  );

  it.each([
    [new UnauthorizedException('Invalid token'), 401, 'Unauthorized'],
    [new NotFoundException('Product 1 does not exist'), 404, 'Not Found'],
    [new ConflictException('upcCode 1 already exists'), 409, 'Conflict'],
  ])('keeps the status and message of %p', (exception, status, error) => {
    const result = run(exception);
    expect(result.status).toBe(status);
    expect(result.body).toMatchObject({
      statusCode: status,
      error,
      message: (exception as Error).message,
      path: '/products/1',
    });
    expect(result.body.detail).toBeUndefined();
    expect(result.body.timestamp).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
  });

  it('keeps the list of validation messages', () => {
    const { status, body } = run(
      new BadRequestException(['a is required', 'b is required']),
    );
    expect(status).toBe(400);
    expect(body.message).toEqual(['a is required', 'b is required']);
  });

  it('returns 500 with the full technical detail for an unexpected error (HU-02 #10)', () => {
    const { status, body } = run(
      new TypeError("Cannot read properties of undefined (reading 'id')"),
    );
    expect(status).toBe(500);
    expect(body).toMatchObject({
      statusCode: 500,
      error: 'Internal Server Error',
      message: "Cannot read properties of undefined (reading 'id')",
      detail: { name: 'TypeError' },
    });
    expect((body.detail as { stack: string[] }).stack[0]).toContain(
      'TypeError',
    );
  });

  it('includes the database code, detail and query for a database error', () => {
    const dbError = new QueryFailedError('SELECT * FROM "products"', [], {
      code: '42P01',
      message: 'relation "products" does not exist',
    } as unknown as Error);
    const { status, body } = run(dbError);
    expect(status).toBe(500);
    expect(body.detail).toMatchObject({
      name: 'QueryFailedError',
      code: '42P01',
      query: 'SELECT * FROM "products"',
    });
  });

  it.each([
    ['23505', 409],
    ['23503', 400],
    ['23514', 400],
  ])('maps PostgreSQL error %s to %d', (code, expected) => {
    const dbError = new QueryFailedError('INSERT', [], {
      code,
    } as unknown as Error);
    expect(run(dbError).status).toBe(expected);
  });

  it('includes the system code when the database is unreachable', () => {
    const error = Object.assign(
      new Error('connect ECONNREFUSED 127.0.0.1:5432'),
      {
        code: 'ECONNREFUSED',
      },
    );
    expect(run(error).body.detail).toMatchObject({ code: 'ECONNREFUSED' });
  });

  it('never echoes the query string (login credentials travel in the URL)', () => {
    const { body } = run(
      new UnauthorizedException('Incorrect password'),
      '/auth/login?username=admin@prueba.local&password=Admin123!',
    );
    expect(body.path).toBe('/auth/login');
    expect(JSON.stringify(body)).not.toContain('Admin123');
  });
});
