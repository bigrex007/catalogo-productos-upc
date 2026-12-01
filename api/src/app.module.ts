import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { join } from 'path';
import { validateEnv } from './config/env.validation';
import { DatabaseModule } from './database/database.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // The root .env is shared with docker-compose (api/src or api/dist -> repo root).
      envFilePath: join(__dirname, '..', '..', '.env'),
      validate: validateEnv,
    }),
    DatabaseModule,
  ],
})
export class AppModule {}
