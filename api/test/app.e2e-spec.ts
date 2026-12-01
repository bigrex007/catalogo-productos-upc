import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';

/**
 * Boots the real AppModule (config, TypeORM + migrations, every module) against the
 * PostgreSQL from docker-compose, configured exactly like main.ts.
 * Catches what unit tests cannot: a module that fails to start, a missing provider,
 * broken env validation or migrations.
 * Requires the database: `docker compose up -d` (see README).
 */
describe('API (e2e, real database)', () => {
  let app: INestApplication<App>;
  let secret: string;
  let adminToken: string;
  let managerToken: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = configureApp(
      moduleRef.createNestApplication(),
    ) as INestApplication<App>;
    await app.init();
    secret = app.get(ConfigService).getOrThrow<string>('JWT_SECRET');

    // Idempotent: guarantees the catalog and the two users exist.
    await request(app.getHttpServer()).post('/load').expect(200);

    const login = (username: string, password: string) =>
      request(app.getHttpServer())
        .get('/auth/login')
        .query({ username, password })
        .set('X-Jwt-Secret', secret)
        .expect(200)
        .then((res) => (res.body as { accessToken: string }).accessToken);
    adminToken = await login('admin@prueba.local', 'Admin123!');
    managerToken = await login('manager@prueba.local', 'Manager123!');
  });

  afterAll(() => app.close());

  const server = () => app.getHttpServer();

  it('GET /health reports the API and the database as up (HU-E2)', async () => {
    const res = await request(server()).get('/health').expect(200);
    expect(res.body).toMatchObject({
      status: 'ok',
      info: { api: { status: 'up' }, database: { status: 'up' } },
    });
  });

  it('GET /products returns the loaded catalog with ISO UTC dates', async () => {
    const res = await request(server())
      .get('/products')
      .set('X-Jwt-Secret', secret)
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(200);
    const products = res.body as Array<{ upcCode: string; dateAdded: string }>;
    expect(products.length).toBeGreaterThanOrEqual(106);
    expect(products[0].upcCode).toMatch(/^\d{12}$/);
    expect(products[0].dateAdded).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
  });

  it('rejects a request without token with the common error shape', async () => {
    const res = await request(server())
      .get('/products')
      .set('X-Jwt-Secret', secret)
      .expect(401);
    expect(res.body).toMatchObject({
      statusCode: 401,
      error: 'Unauthorized',
      path: '/products',
    });
  });

  it('rejects a wrong X-Jwt-Secret (R1 fix)', () =>
    request(server())
      .get('/products')
      .set('X-Jwt-Secret', 'attacker-chosen')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(401));

  it('returns 403 when a manager tries to create (HU-04)', () =>
    request(server())
      .post('/products')
      .set('X-Jwt-Secret', secret)
      .send({
        upcCode: '012345678905',
        categoryCode: 'LAC',
        subCategoryCode: 'LAC-LEC',
        token: managerToken,
      })
      .expect(403));

  it('validates required fields through the global pipe (HU-02 #4)', async () => {
    const res = await request(server())
      .post('/products')
      .set('X-Jwt-Secret', secret)
      .send({ token: adminToken })
      .expect(400);
    expect(res.body).toMatchObject({
      message: [
        'upcCode is required',
        'categoryCode is required',
        'subCategoryCode is required',
      ],
    });
  });
});
