/**
 * Validates the environment at startup so a misconfigured .env fails fast
 * with a clear message instead of a connection error later.
 */
export interface DatabaseEnvironment {
  DB_HOST: string;
  POSTGRES_PORT: number;
  POSTGRES_DB: string;
  POSTGRES_USER: string;
  POSTGRES_PASSWORD: string;
}

export interface EnvironmentVariables extends DatabaseEnvironment {
  PORT: number;
  JWT_SECRET: string;
}

const REQUIRED_DATABASE = [
  'POSTGRES_DB',
  'POSTGRES_USER',
  'POSTGRES_PASSWORD',
] as const;

/** HS256 keys shorter than the hash output (32 bytes) are weak. */
const MIN_JWT_SECRET_LENGTH = 32;

function toPort(name: string, value: unknown, fallback: number): number {
  if (value === undefined || value === '') return fallback;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(
      `${name} must be a valid port number, got ${JSON.stringify(value)}`,
    );
  }
  return port;
}

function assertPresent(
  config: Record<string, unknown>,
  keys: readonly string[],
): void {
  const missing = keys.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}`,
    );
  }
}

/**
 * Only what the database connection needs. Used by TypeORM (app and migrations CLI),
 * which must not depend on unrelated settings such as JWT_SECRET.
 */
export function validateDatabaseEnv(
  config: Record<string, unknown>,
): DatabaseEnvironment {
  assertPresent(config, REQUIRED_DATABASE);
  return {
    DB_HOST: (config.DB_HOST as string) || 'localhost',
    POSTGRES_PORT: toPort('POSTGRES_PORT', config.POSTGRES_PORT, 5432),
    POSTGRES_DB: config.POSTGRES_DB as string,
    POSTGRES_USER: config.POSTGRES_USER as string,
    POSTGRES_PASSWORD: config.POSTGRES_PASSWORD as string,
  };
}

/** Everything the API needs to start (ConfigModule validation). */
export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  assertPresent(config, [...REQUIRED_DATABASE, 'JWT_SECRET']);

  const jwtSecret = config.JWT_SECRET as string;
  if (jwtSecret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters long`,
    );
  }

  return {
    ...config,
    ...validateDatabaseEnv(config),
    PORT: toPort('PORT', config.PORT, 3000),
    JWT_SECRET: jwtSecret,
  };
}
