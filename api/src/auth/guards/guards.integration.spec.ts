import {
  Body,
  Controller,
  Get,
  INestApplication,
  Post,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { IsString } from 'class-validator';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { JwtPayload } from '../auth.service';
import { CurrentUser } from '../decorators/current-user.decorator';
import { Roles } from '../decorators/roles.decorator';
import { JwtSecretValidator } from '../jwt-secret';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

class CreateThingDto {
  @IsString()
  name: string;
}

/** Test-only controller wired exactly like the products controller will be. */
@Controller('things')
@UseGuards(JwtAuthGuard, RolesGuard)
class ThingsController {
  @Get()
  list(@CurrentUser() user: JwtPayload) {
    return { viewer: user.username };
  }

  @Post()
  @Roles('admin')
  create(@Body() body: CreateThingDto) {
    return { received: body };
  }
}

describe('JwtAuthGuard + RolesGuard over HTTP', () => {
  const secret = 'front-secret';
  let app: INestApplication<App>;
  let adminToken: string;
  let managerToken: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({})],
      controllers: [ThingsController],
      providers: [
        JwtAuthGuard,
        RolesGuard,
        JwtSecretValidator,
        { provide: ConfigService, useValue: { getOrThrow: () => secret } },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        stopAtFirstError: true,
      }),
    );
    await app.init();

    const jwt = moduleRef.get(JwtService);
    const sign = (username: string, role: string) =>
      jwt.sign({ sub: 1, username, role }, { secret, algorithm: 'HS256' });
    adminToken = sign('admin@prueba.local', 'admin');
    managerToken = sign('manager@prueba.local', 'manager');
  });

  afterAll(() => app.close());

  const server = () => app.getHttpServer();

  it('GET without token: 401', () =>
    request(server()).get('/things').set('X-Jwt-Secret', secret).expect(401));

  it('GET without X-Jwt-Secret: 401', () =>
    request(server())
      .get('/things')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(401, {
        message: 'Missing X-Jwt-Secret header',
        error: 'Unauthorized',
        statusCode: 401,
      }));

  it('GET with a token signed with another secret: 401', () =>
    request(server())
      .get('/things')
      .set('X-Jwt-Secret', 'other-secret')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(401));

  it('POST with an admin token forged with a caller-chosen secret: 401 (R1 attack)', () => {
    const forged = new JwtService().sign(
      { sub: 999, username: 'attacker', role: 'admin' },
      { secret: 'attacker-chosen', algorithm: 'HS256' },
    );
    return request(server())
      .post('/things')
      .set('X-Jwt-Secret', 'attacker-chosen')
      .send({ name: 'x', token: forged })
      .expect(401);
  });

  it('GET as manager: 200 (queries are open to both roles)', () =>
    request(server())
      .get('/things')
      .set('X-Jwt-Secret', secret)
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(200, { viewer: 'manager@prueba.local' }));

  it('POST as manager: 403', () =>
    request(server())
      .post('/things')
      .set('X-Jwt-Secret', secret)
      .send({ name: 'x', token: managerToken })
      .expect(403, {
        message: 'Role manager is not allowed to perform this action',
        error: 'Forbidden',
        statusCode: 403,
      }));

  it('POST without token: 401 before any 403', () =>
    request(server())
      .post('/things')
      .set('X-Jwt-Secret', secret)
      .send({ name: 'x' })
      .expect(401));

  it('POST as admin: 201, and the body token is stripped before the handler', () =>
    request(server())
      .post('/things')
      .set('X-Jwt-Secret', secret)
      .send({ name: 'x', token: adminToken })
      .expect(201, { received: { name: 'x' } }));
});
