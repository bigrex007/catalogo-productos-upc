import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { resolveCsvPath } from './load.config';
import { LoadService } from './load.service';
import { LoadSummary } from './load-summary';

/** `npm run load`: runs the initial load from the command line and prints the summary. */
async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
    const csvPath = resolveCsvPath(process.env.CSV_FILE_PATH);
    const summary = await app.get(LoadService).loadFile(csvPath);
    printSummary(csvPath, summary);
  } finally {
    await app.close();
  }
}

function printSummary(csvPath: string, summary: LoadSummary): void {
  const lines = [
    `Initial load #${summary.loadRunId} from ${csvPath}`,
    `  Rows read:       ${summary.rowsRead}`,
    `  Loaded:          ${summary.rows.loaded} (${summary.products.inserted} new products, ${summary.products.alreadyPresent} already present)`,
    `  Duplicates:      ${summary.rows.duplicate}`,
    `  Rejected:        ${summary.rows.rejected}`,
    `  Raw rows stored: ${summary.rawRowsStored}`,
    `  Catalog totals:  ${summary.totals.categories} categories, ${summary.totals.subcategories} subcategories, ${summary.totals.products} products`,
    `  Users ready:     ${summary.users.map((user) => `${user.username} (${user.role})`).join(', ')}`,
  ];
  for (const [title, rows] of [
    ['Duplicate rows', summary.duplicates],
    ['Rejected rows', summary.rejected],
  ] as const) {
    if (rows.length === 0) continue;
    lines.push('', `${title}:`);
    for (const row of rows) {
      lines.push(
        `  line ${row.line} (Id ${row.id}): ${row.reasons.join('; ')}`,
      );
    }
  }
  console.log(lines.join('\n'));
}

main().catch((error: unknown) => {
  new Logger('InitialLoad').error(
    error instanceof Error ? (error.stack ?? error.message) : String(error),
  );
  process.exit(1);
});
