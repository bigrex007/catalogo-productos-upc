import { IsNotEmpty, IsString } from 'class-validator';

/**
 * GET /auth/login?username=...&password=... (credentials in the URL, as the brief requires).
 * class-validator runs decorators bottom-up, so "required" is checked first and, with
 * stopAtFirstError, it is the only message for a missing value.
 */
export class LoginQueryDto {
  @IsString({ message: 'username must be a single text value' })
  @IsNotEmpty({ message: 'username is required' })
  username: string;

  @IsString({ message: 'password must be a single text value' })
  @IsNotEmpty({ message: 'password is required' })
  password: string;
}
