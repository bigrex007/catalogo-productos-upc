import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // The brief requires the API to accept requests from any origin.
  app.enableCors({ origin: '*' });
  await app.listen(app.get(ConfigService).getOrThrow<number>('PORT'));
}
void bootstrap();
