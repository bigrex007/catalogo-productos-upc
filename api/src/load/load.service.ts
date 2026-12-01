import { Injectable, Logger } from '@nestjs/common';
import { readFile } from 'fs/promises';
import { basename } from 'path';
import { DataSource, EntityManager } from 'typeorm';
import { Category } from '../categories/entities/category.entity';
import { SubCategory } from '../categories/entities/subcategory.entity';
import { Product } from '../products/entities/product.entity';
import { User } from '../users/entities/user.entity';
import { readCsv } from './csv/csv-reader';
import { assertCsvHeader, ValidProductRow } from './csv/row-validator';
import { CsvRawRow } from './entities/csv-raw-row.entity';
import { LoadRun } from './entities/load-run.entity';
import { INITIAL_USERS } from './initial-users';
import { PlannedRow, planLoad, sha256 } from './load-planner';
import { LoadSummary } from './load-summary';

/** Serializes concurrent loads (e.g. the CLI and POST /load at the same time). */
const LOAD_LOCK_KEY = 74_201_501;

@Injectable()
export class LoadService {
  private readonly logger = new Logger(LoadService.name);

  constructor(private readonly dataSource: DataSource) {}

  async loadFile(filePath: string): Promise<LoadSummary> {
    const content = await readFile(filePath, 'utf8');
    return this.loadContent(content, basename(filePath));
  }

  /**
   * Loads the CSV in a single transaction. Idempotent: running it again with the same
   * file inserts nothing new (raw lines are keyed by line number + content hash,
   * catalog rows by their codes / UPC), so information is never duplicated.
   * Products already in the catalog are never overwritten, so edits made through the
   * API survive a reload.
   */
  async loadContent(content: string, fileName: string): Promise<LoadSummary> {
    const file = readCsv(content);
    assertCsvHeader(file.header);
    const plan = planLoad(file.records);

    const summary = await this.dataSource.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock($1)', [LOAD_LOCK_KEY]);

      const run = await manager.save(
        manager.create(LoadRun, { fileName, fileHash: sha256(content) }),
      );

      const products = plan
        .map((row) => row.product)
        .filter((product): product is ValidProductRow => product !== null);

      await this.upsertCatalog(manager, products);
      const inserted = await this.insertProducts(manager, products);
      const rawRowsStored = await this.storeRawRows(manager, plan, run.id);
      await this.ensureInitialUsers(manager);

      const result: LoadSummary = {
        loadRunId: run.id,
        fileName,
        fileHash: run.fileHash,
        rowsRead: plan.length,
        rows: {
          loaded: products.length,
          duplicate: plan.filter((row) => row.status === 'duplicate').length,
          rejected: plan.filter((row) => row.status === 'rejected').length,
        },
        products: { inserted, alreadyPresent: products.length - inserted },
        rawRowsStored,
        users: INITIAL_USERS.map(({ username, role }) => ({ username, role })),
        rejected: this.describe(plan, 'rejected'),
        duplicates: this.describe(plan, 'duplicate'),
        totals: {
          categories: await manager.count(Category),
          subcategories: await manager.count(SubCategory),
          products: await manager.count(Product),
          users: await manager.count(User),
        },
      };

      run.finishedAt = new Date();
      run.summary = { ...result };
      await manager.save(run);
      return result;
    });

    this.logger.log(
      `Load #${summary.loadRunId}: ${summary.rowsRead} rows read, ` +
        `${summary.products.inserted} products inserted, ` +
        `${summary.rows.rejected} rejected, ${summary.rows.duplicate} duplicate`,
    );
    return summary;
  }

  private async upsertCatalog(
    manager: EntityManager,
    products: ValidProductRow[],
  ): Promise<void> {
    const categories = new Map<string, Partial<Category>>();
    const subCategories = new Map<string, Partial<SubCategory>>();
    // The CSV only carries codes, so the code is also used as the name
    // (no invented display names; see decision A2 in the plan).
    for (const { categoryCode, subCategoryCode } of products) {
      categories.set(categoryCode, { code: categoryCode, name: categoryCode });
      subCategories.set(subCategoryCode, {
        code: subCategoryCode,
        categoryCode,
        name: subCategoryCode,
      });
    }

    if (categories.size > 0) {
      await manager
        .createQueryBuilder()
        .insert()
        .into(Category)
        .values([...categories.values()])
        .orIgnore()
        .execute();
    }
    if (subCategories.size > 0) {
      await manager
        .createQueryBuilder()
        .insert()
        .into(SubCategory)
        .values([...subCategories.values()])
        .orIgnore()
        .execute();
    }
  }

  /**
   * Creates the admin and manager users, or resets their password and role if they
   * already exist, so the documented credentials always work after a load.
   */
  private async ensureInitialUsers(manager: EntityManager): Promise<void> {
    await manager
      .createQueryBuilder()
      .insert()
      .into(User)
      .values([...INITIAL_USERS])
      .orUpdate(['password', 'role'], ['username'])
      .execute();
  }

  /** Inserts new products; an existing UPC is left untouched. Returns how many were inserted. */
  private async insertProducts(
    manager: EntityManager,
    products: ValidProductRow[],
  ): Promise<number> {
    if (products.length === 0) return 0;
    const result = await manager
      .createQueryBuilder()
      .insert()
      .into(Product)
      .values(
        products.map((product) => ({
          sourceId: product.sourceId,
          upcCode: product.upcCode,
          upcDescription: product.upcDescription,
          subCategoryCode: product.subCategoryCode,
          dateAdded: product.dateAdded,
          updatedDate: product.updatedDate,
          addedBy: product.addedBy,
          modifiedBy: product.modifiedBy,
        })),
      )
      .orIgnore()
      .returning(['id'])
      .execute();
    return (result.raw as unknown[]).length;
  }

  /** Stores every CSV line with its outcome; lines already stored by a previous run are skipped. */
  private async storeRawRows(
    manager: EntityManager,
    plan: PlannedRow[],
    loadRunId: number,
  ): Promise<number> {
    if (plan.length === 0) return 0;
    const result = await manager
      .createQueryBuilder()
      .insert()
      .into(CsvRawRow)
      .values(
        plan.map((row) => ({
          lineNumber: row.lineNumber,
          rawLine: row.rawLine,
          contentHash: row.contentHash,
          status: row.status,
          rejectionReasons: row.reasons,
          loadRunId,
        })),
      )
      .orIgnore()
      .returning(['id'])
      .execute();
    return (result.raw as unknown[]).length;
  }

  private describe(plan: PlannedRow[], status: 'rejected' | 'duplicate') {
    return plan
      .filter((row) => row.status === status)
      .map((row) => ({
        line: row.lineNumber,
        id: row.sourceId,
        reasons: row.reasons ?? [],
      }));
  }
}
