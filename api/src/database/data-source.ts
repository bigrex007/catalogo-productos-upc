import 'reflect-metadata';
import { existsSync } from 'fs';
import { join } from 'path';
import { DataSource } from 'typeorm';
import { buildTypeOrmOptions } from './typeorm.options';

// DataSource used by the TypeORM CLI (npm run migration:*). It reads the same
// root .env as docker-compose and the app.
const envFile = join(__dirname, '..', '..', '..', '.env');
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

export default new DataSource(buildTypeOrmOptions(process.env));
