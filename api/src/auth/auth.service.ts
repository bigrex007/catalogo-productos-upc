import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from '../users/entities/user.entity';
import { JWT_ALGORITHM } from './jwt-secret';

export interface JwtPayload {
  sub: number;
  username: string;
  role: UserRole;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly jwt: JwtService,
  ) {}

  /**
   * Validates the credentials and returns a JWT HS256 signed with the secret sent by
   * the Front. The token has no expiration, as the brief requires. The 401 messages
   * say whether the user or the password is wrong, also as the brief requires.
   */
  async login(
    username: string,
    password: string,
    secret: string,
  ): Promise<{ accessToken: string }> {
    const user = await this.users.findOne({ where: { username } });
    if (!user) {
      throw new UnauthorizedException('User does not exist');
    }
    // Plain-text comparison: passwords are stored readable on purpose (see User entity).
    if (user.password !== password) {
      throw new UnauthorizedException('Incorrect password');
    }

    const payload: JwtPayload = {
      sub: user.id,
      username: user.username,
      role: user.role,
    };
    const accessToken = await this.jwt.signAsync(payload, {
      secret,
      algorithm: JWT_ALGORITHM,
    });
    return { accessToken };
  }
}
