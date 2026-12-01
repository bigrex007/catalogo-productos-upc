import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { resolveCsvPath } from './load.config';
import { LoadService } from './load.service';
import { LoadSummary } from './load-summary';

/**
 * POST /load runs the initial load. It needs no token, as the brief requires,
 * so the catalog can be loaded during installation. It is idempotent.
 */
@Controller('load')
export class LoadController {
  constructor(
    private readonly loadService: LoadService,
    private readonly config: ConfigService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  run(): Promise<LoadSummary> {
    return this.loadService.loadFile(
      resolveCsvPath(this.config.get<string>('CSV_FILE_PATH')),
    );
  }
}
