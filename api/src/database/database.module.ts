import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { buildTypeOrmOptions } from './typeorm.options';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        ...buildTypeOrmOptions({
          DB_HOST: config.get('DB_HOST'),
          POSTGRES_PORT: config.get('POSTGRES_PORT'),
          POSTGRES_DB: config.get('POSTGRES_DB'),
          POSTGRES_USER: config.get('POSTGRES_USER'),
          POSTGRES_PASSWORD: config.get('POSTGRES_PASSWORD'),
        }),
        // Pending migrations are applied on startup so a fresh clone works without extra steps.
        migrationsRun: true,
      }),
    }),
  ],
})
export class DatabaseModule {}
