import { validateDatabaseEnv, validateEnv } from './env.validation';

describe('validateEnv', () => {
  const base = {
    POSTGRES_DB: 'productos_upc',
    POSTGRES_USER: 'prueba',
    POSTGRES_PASSWORD: 'prueba123',
    JWT_SECRET: 'x'.repeat(32),
  };

  it('accepts a complete configuration and applies defaults', () => {
    expect(validateEnv(base)).toMatchObject({
      PORT: 3000,
      DB_HOST: 'localhost',
      POSTGRES_PORT: 5432,
      JWT_SECRET: 'x'.repeat(32),
    });
  });

  it('requires JWT_SECRET', () => {
    const withoutSecret: Record<string, unknown> = { ...base };
    delete withoutSecret.JWT_SECRET;
    expect(() => validateEnv(withoutSecret)).toThrow(
      'Missing required environment variables: JWT_SECRET',
    );
  });

  it('rejects a JWT_SECRET shorter than 32 characters', () => {
    expect(() => validateEnv({ ...base, JWT_SECRET: 'short' })).toThrow(
      'JWT_SECRET must be at least 32 characters long',
    );
  });

  it('rejects an invalid port', () => {
    expect(() => validateEnv({ ...base, PORT: 'abc' })).toThrow(
      'PORT must be a valid port number',
    );
  });

  it('validates the database settings without needing JWT_SECRET (migrations CLI)', () => {
    const databaseOnly: Record<string, unknown> = { ...base };
    delete databaseOnly.JWT_SECRET;
    expect(validateDatabaseEnv(databaseOnly)).toEqual({
      DB_HOST: 'localhost',
      POSTGRES_PORT: 5432,
      POSTGRES_DB: 'productos_upc',
      POSTGRES_USER: 'prueba',
      POSTGRES_PASSWORD: 'prueba123',
    });
  });
});
