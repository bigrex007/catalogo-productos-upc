import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { JwtSecretValidator } from '../jwt-secret';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  const secret = 'front-secret';
  const jwt = new JwtService();
  const validator = new JwtSecretValidator({
    getOrThrow: () => secret,
  } as unknown as ConfigService);
  const guard = new JwtAuthGuard(jwt, validator);
  const sign = (payload: object, key = secret) =>
    jwt.sign(payload, { secret: key, algorithm: 'HS256' });
  const adminToken = sign({
    sub: 1,
    username: 'admin@prueba.local',
    role: 'admin',
  });

  interface FakeRequest {
    method: string;
    headers: Record<string, string>;
    body?: Record<string, unknown>;
    user?: unknown;
  }

  const contextFor = (request: FakeRequest) =>
    ({
      switchToHttp: () => ({ getRequest: () => request }),
    }) as unknown as ExecutionContext;

  const get = (headers: Record<string, string>): FakeRequest => ({
    method: 'GET',
    headers: { 'x-jwt-secret': secret, ...headers },
  });

  const expect401 = async (request: FakeRequest, message: string) => {
    await expect(guard.canActivate(contextFor(request))).rejects.toEqual(
      new UnauthorizedException(message),
    );
  };

  it('accepts a GET with a valid Bearer token and exposes the payload', async () => {
    const request = get({ authorization: `Bearer ${adminToken}` });
    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request.user).toMatchObject({
      sub: 1,
      username: 'admin@prueba.local',
      role: 'admin',
    });
  });

  it('accepts a POST with the token in the body', async () => {
    const request: FakeRequest = {
      method: 'POST',
      headers: { 'x-jwt-secret': secret },
      body: { upcCode: '778100434956', token: adminToken },
    };
    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
  });

  it('rejects a GET without token', async () => {
    await expect401(
      get({}),
      'Missing token: send it as "Authorization: Bearer <token>"',
    );
  });

  it('rejects a PUT whose token is only in the Authorization header', async () => {
    await expect401(
      {
        method: 'PUT',
        headers: {
          'x-jwt-secret': secret,
          authorization: `Bearer ${adminToken}`,
        },
        body: {},
      },
      'Missing token: send it in the request body as "token"',
    );
  });

  it('rejects a request without X-Jwt-Secret', async () => {
    await expect401(
      { method: 'GET', headers: { authorization: `Bearer ${adminToken}` } },
      'Missing X-Jwt-Secret header',
    );
  });

  it.each([
    [
      'signed with another secret',
      sign({ sub: 1, username: 'a', role: 'admin' }, 'other'),
    ],
    ['malformed', 'not-a-jwt'],
    ['with an unknown role', sign({ sub: 1, username: 'a', role: 'root' })],
    [
      'unsigned (alg: none)',
      `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from('{"sub":1,"username":"a","role":"admin"}').toString('base64url')}.`,
    ],
  ])('rejects a token %s', async (_label, token) => {
    await expect401(get({ authorization: `Bearer ${token}` }), 'Invalid token');
  });

  describe('X-Jwt-Secret must match the API secret (fix for R1)', () => {
    it('rejects a valid token when the header carries another secret', async () => {
      await expect401(
        {
          method: 'GET',
          headers: {
            'x-jwt-secret': 'attacker-chosen',
            authorization: `Bearer ${adminToken}`,
          },
        },
        'Invalid X-Jwt-Secret header',
      );
    });

    it('rejects a token forged with a secret chosen by the caller, even if the header matches it', async () => {
      const forged = sign(
        { sub: 999, username: 'attacker', role: 'admin' },
        'attacker-chosen',
      );
      await expect401(
        {
          method: 'GET',
          headers: {
            'x-jwt-secret': 'attacker-chosen',
            authorization: `Bearer ${forged}`,
          },
        },
        'Invalid X-Jwt-Secret header',
      );
    });
  });
});
