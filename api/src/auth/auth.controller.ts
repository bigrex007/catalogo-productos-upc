import { Controller, Get, Headers, Query } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginQueryDto } from './dto/login-query.dto';
import { JWT_SECRET_HEADER, requireJwtSecret } from './jwt-secret';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /** GET /auth/login?username=@username&password=@password with the X-Jwt-Secret header. */
  @Get('login')
  login(
    @Query() query: LoginQueryDto,
    @Headers(JWT_SECRET_HEADER) secretHeader: string | undefined,
  ): Promise<{ accessToken: string }> {
    const secret = requireJwtSecret(secretHeader);
    return this.authService.login(query.username, query.password, secret);
  }
}
