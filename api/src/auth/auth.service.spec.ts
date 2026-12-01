import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { AuthService } from './auth.service';

describe('AuthService.login', () => {
  const admin: User = {
    id: 1,
    username: 'admin@prueba.local',
    password: 'Admin123!',
    role: 'admin',
  };
  const jwt = new JwtService();
  const users = {
    findOne: jest.fn(({ where }: { where: { username: string } }) =>
      Promise.resolve(where.username === admin.username ? admin : null),
    ),
  } as unknown as Repository<User>;
  const service = new AuthService(users, jwt);
  const secret = 'front-secret';

  it('returns a non-expiring HS256 token with the role, signed with the received secret', async () => {
    const { accessToken } = await service.login(
      'admin@prueba.local',
      'Admin123!',
      secret,
    );

    const [header] = accessToken.split('.');
    expect(JSON.parse(Buffer.from(header, 'base64url').toString())).toEqual({
      alg: 'HS256',
      typ: 'JWT',
    });

    const payload = jwt.verify<Record<string, unknown>>(accessToken, {
      secret,
      algorithms: ['HS256'],
    });
    expect(payload).toMatchObject({
      sub: 1,
      username: 'admin@prueba.local',
      role: 'admin',
    });
    expect(payload.exp).toBeUndefined();
  });

  it('does not verify with a different secret', async () => {
    const { accessToken } = await service.login(
      'admin@prueba.local',
      'Admin123!',
      secret,
    );
    expect(() => {
      jwt.verify(accessToken, { secret: 'other' });
    }).toThrow();
  });

  it('rejects an unknown user with 401 "User does not exist"', async () => {
    await expect(
      service.login('nobody@prueba.local', 'x', secret),
    ).rejects.toEqual(new UnauthorizedException('User does not exist'));
  });

  it('rejects a wrong password with 401 "Incorrect password"', async () => {
    await expect(
      service.login('admin@prueba.local', 'wrong', secret),
    ).rejects.toEqual(new UnauthorizedException('Incorrect password'));
  });
});
