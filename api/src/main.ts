import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // The brief requires the API to accept requests from any origin.
  app.enableCors({ origin: '*' });
  // DTO validation for every endpoint: unknown fields are stripped and bad input gets
  // a 400 listing every invalid field (one message per field).
  // Stripping is also what removes the `token` sent in create/edit bodies: JwtAuthGuard
  // reads it first, and the DTOs deliberately do not declare it (plan change, unit 13).
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      stopAtFirstError: true,
    }),
  );
  // Same error shape everywhere; unexpected errors include the technical detail (HU-02 #10).
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.listen(app.get(ConfigService).getOrThrow<number>('PORT'));
}
void bootstrap();
