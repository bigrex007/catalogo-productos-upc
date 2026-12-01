import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Traceability for the initial load: each run, and every raw CSV line with its
 * outcome (loaded, duplicate or rejected with reasons).
 */
export class CreateLoadAuditTables1796146926342 implements MigrationInterface {
  name = 'CreateLoadAuditTables1796146926342';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "load_runs" (
        "id" SERIAL NOT NULL,
        "file_name" varchar(255) NOT NULL,
        "file_hash" char(64) NOT NULL,
        "started_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "finished_at" TIMESTAMP WITH TIME ZONE,
        "summary" jsonb,
        CONSTRAINT "pk_load_runs" PRIMARY KEY ("id")
      )`);

    await queryRunner.query(`
      CREATE TABLE "csv_raw_rows" (
        "id" SERIAL NOT NULL,
        "line_number" integer NOT NULL,
        "raw_line" text NOT NULL,
        "content_hash" char(64) NOT NULL,
        "status" varchar(20) NOT NULL,
        "rejection_reasons" text array,
        "load_run_id" integer NOT NULL,
        CONSTRAINT "pk_csv_raw_rows" PRIMARY KEY ("id"),
        CONSTRAINT "uq_csv_raw_rows_line_hash" UNIQUE ("line_number", "content_hash"),
        CONSTRAINT "ck_csv_raw_rows_status" CHECK ("status" IN ('loaded', 'duplicate', 'rejected')),
        CONSTRAINT "fk_csv_raw_rows_load_run" FOREIGN KEY ("load_run_id")
          REFERENCES "load_runs" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )`);
    await queryRunner.query(
      `CREATE INDEX "ix_csv_raw_rows_status" ON "csv_raw_rows" ("status")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "csv_raw_rows"`);
    await queryRunner.query(`DROP TABLE "load_runs"`);
  }
}
