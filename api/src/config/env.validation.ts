/**
 * Validates the environment at startup so a misconfigured .env fails fast
 * with a clear message instead of a connection error later.
 */
export interface EnvironmentVariables {
  PORT: number;
  DB_HOST: string;
  POSTGRES_PORT: number;
  POSTGRES_DB: string;
  POSTGRES_USER: string;
  POSTGRES_PASSWORD: string;
}

const REQUIRED = ['POSTGRES_DB', 'POSTGRES_USER', 'POSTGRES_PASSWORD'] as const;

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

export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const missing = REQUIRED.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}`,
    );
  }

  return {
    ...config,
    PORT: toPort('PORT', config.PORT, 3000),
    DB_HOST: (config.DB_HOST as string) || 'localhost',
    POSTGRES_PORT: toPort('POSTGRES_PORT', config.POSTGRES_PORT, 5432),
    POSTGRES_DB: config.POSTGRES_DB as string,
    POSTGRES_USER: config.POSTGRES_USER as string,
    POSTGRES_PASSWORD: config.POSTGRES_PASSWORD as string,
  };
}
