import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import type { App } from 'supertest/types';
import { User } from '../users/entities/user.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtSecretValidator } from './jwt-secret';

/** GET /auth/login over HTTP (HU-03, HU-E1 "login"), with an in-memory user store. */
describe('GET /auth/login', () => {
  const secret = 'x'.repeat(32);
  const users: User[] = [
    {
      id: 1,
      username: 'admin@prueba.local',
      password: 'Admin123!',
      role: 'admin',
    },
    {
      id: 2,
      username: 'manager@prueba.local',
      password: 'Manager123!',
      role: 'manager',
    },
  ];
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({})],
      controllers: [AuthController],
      providers: [
        AuthService,
        JwtSecretValidator,
        { provide: ConfigService, useValue: { getOrThrow: () => secret } },
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: ({ where }: { where: { username: string } }) =>
              Promise.resolve(
                users.find((u) => u.username === where.username) ?? null,
              ),
          },
        },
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
  });

  afterAll(() => app.close());

  const login = (
    query: Record<string, string | string[]>,
    header: string | null = secret,
  ) => {
    const req = request(app.getHttpServer()).get('/auth/login').query(query);
    return header === null ? req : req.set('X-Jwt-Secret', header);
  };

  it.each([
    ['admin@prueba.local', 'Admin123!', 'admin'],
    ['manager@prueba.local', 'Manager123!', 'manager'],
  ])(
    '%s gets an HS256 token carrying role %s',
    async (username, password, role) => {
      const res = await login({ username, password }).expect(200);
      const token = (res.body as { accessToken: string }).accessToken;
      const payload = new JwtService().verify<{
        username: string;
        role: string;
      }>(token, {
        secret,
        algorithms: ['HS256'],
      });
      expect(payload).toMatchObject({ username, role });
    },
  );

  it('401 "User does not exist" for an unknown user (HU-03 #2)', () =>
    login({ username: 'nobody@prueba.local', password: 'x' })
      .expect(401)
      .expect((res) =>
        expect((res.body as { message: string }).message).toBe(
          'User does not exist',
        ),
      ));

  it('401 "Incorrect password" for a wrong password (HU-03 #2)', () =>
    login({ username: 'admin@prueba.local', password: 'wrong' })
      .expect(401)
      .expect((res) =>
        expect((res.body as { message: string }).message).toBe(
          'Incorrect password',
        ),
      ));

  it('400 naming each missing parameter, once', () =>
    login({})
      .expect(400)
      .expect((res) =>
        expect((res.body as { message: string[] }).message).toEqual([
          'username is required',
          'password is required',
        ]),
      ));

  it('400 when a parameter is repeated', () =>
    login({ username: ['a', 'b'], password: 'x' })
      .expect(400)
      .expect((res) =>
        expect((res.body as { message: string[] }).message).toEqual([
          'username must be a single text value',
        ]),
      ));

  it('401 without X-Jwt-Secret, before checking credentials', () =>
    login({ username: 'admin@prueba.local', password: 'Admin123!' }, null)
      .expect(401)
      .expect((res) =>
        expect((res.body as { message: string }).message).toBe(
          'Missing X-Jwt-Secret header',
        ),
      ));

  it('401 with a different X-Jwt-Secret (R1 fix)', () =>
    login(
      { username: 'admin@prueba.local', password: 'Admin123!' },
      'attacker-chosen',
    )
      .expect(401)
      .expect((res) =>
        expect((res.body as { message: string }).message).toBe(
          'Invalid X-Jwt-Secret header',
        ),
      ));

  it('ignores extra query parameters such as a requested role', async () => {
    const res = await login({
      username: 'manager@prueba.local',
      password: 'Manager123!',
      role: 'admin',
    }).expect(200);
    const token = (res.body as { accessToken: string }).accessToken;
    expect(new JwtService().decode<{ role: string }>(token).role).toBe(
      'manager',
    );
  });
});
