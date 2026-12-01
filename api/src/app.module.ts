import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { join } from 'path';
import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { validateEnv } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { LoadModule } from './load/load.module';
import { ProductsModule } from './products/products.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // The root .env is shared with docker-compose (api/src or api/dist -> repo root).
      envFilePath: join(__dirname, '..', '..', '.env'),
      validate: validateEnv,
    }),
    DatabaseModule,
    LoadModule,
    AuthModule,
    CategoriesModule,
    ProductsModule,
    HealthModule,
  ],
})
export class AppModule {}
