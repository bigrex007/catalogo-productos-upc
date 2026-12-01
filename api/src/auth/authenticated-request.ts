import type { Request } from 'express';
import type { JwtPayload } from './auth.service';

/** Request after JwtAuthGuard: carries the verified token payload. */
export interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}
