import {
  Controller,
  Get,
  Res,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckResult,
  HealthCheckService,
  HealthIndicatorService,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import type { Response } from 'express';

/**
 * GET /health (HU-E2): state of the API and of its database connection.
 * 200 { status: "ok", ... } when both are up; 503 { status: "error", ... } otherwise.
 *
 * Public on purpose, like POST /load: Docker's healthcheck (and any monitor) must be
 * able to call it without a token or the JWT secret. It exposes no data, only up/down
 * and response timing.
 */
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly database: TypeOrmHealthIndicator,
    private readonly indicators: HealthIndicatorService,
  ) {}

  @Get()
  @HealthCheck()
  async check(
    @Res({ passthrough: true }) response: Response,
  ): Promise<HealthCheckResult> {
    try {
      return await this.health.check([
        () =>
          this.indicators
            .check('api')
            .up({ uptimeSeconds: Math.round(process.uptime()) }),
        () => this.database.pingCheck('database', { timeout: 1500 }),
      ]);
    } catch (error) {
      // Terminus reports a failed check as 503 with the full result as body. Return it
      // as-is (instead of the generic error shape) so monitors see which part is down.
      if (error instanceof ServiceUnavailableException) {
        response.status(503);
        return error.getResponse() as HealthCheckResult;
      }
      throw error;
    }
  }
}
