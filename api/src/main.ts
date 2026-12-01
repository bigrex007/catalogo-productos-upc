import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // The brief requires the API to accept requests from any origin.
  app.enableCors({ origin: '*' });
  // DTO validation for every endpoint: unknown fields are stripped and bad input gets
  // a 400 listing every invalid field (one message per field).
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      stopAtFirstError: true,
    }),
  );
  await app.listen(app.get(ConfigService).getOrThrow<number>('PORT'));
}
void bootstrap();
