import { join } from 'path';
import { DataSourceOptions } from 'typeorm';
import { validateDatabaseEnv } from '../config/env.validation';

// Running from src/ (ts-node: CLI, tests) loads .ts files; running from dist/ loads .js.
// Matching on the extension avoids picking up the compiled .d.ts files.
const ext = __filename.endsWith('.ts') ? 'ts' : 'js';

/**
 * Single source of TypeORM options, shared by the Nest app and the migrations CLI.
 * synchronize is off: the schema only changes through migrations.
 */
export function buildTypeOrmOptions(
  env: Record<string, unknown>,
): DataSourceOptions {
  const config = validateDatabaseEnv(env);
  return {
    type: 'postgres',
    host: config.DB_HOST,
    port: config.POSTGRES_PORT,
    database: config.POSTGRES_DB,
    username: config.POSTGRES_USER,
    password: config.POSTGRES_PASSWORD,
    entities: [join(__dirname, '..', '**', `*.entity.${ext}`)],
    migrations: [join(__dirname, 'migrations', `*.${ext}`)],
    synchronize: false,
  };
}
