import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { LoadRun } from './load-run.entity';

export const RAW_ROW_STATUSES = ['loaded', 'duplicate', 'rejected'] as const;
export type RawRowStatus = (typeof RAW_ROW_STATUSES)[number];

/**
 * Every line of the CSV, stored exactly as it came, so no record of the official
 * source is ever lost, even when it cannot enter the catalog.
 * (line_number, content_hash) makes re-running the load idempotent.
 */
@Entity({ name: 'csv_raw_rows' })
@Unique('uq_csv_raw_rows_line_hash', ['lineNumber', 'contentHash'])
@Index('ix_csv_raw_rows_status', ['status'])
@Check(
  'ck_csv_raw_rows_status',
  `"status" IN ('loaded', 'duplicate', 'rejected')`,
)
export class CsvRawRow {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'pk_csv_raw_rows' })
  id: number;

  /** Line number in the file (the header is line 1). */
  @Column({ name: 'line_number', type: 'integer' })
  lineNumber: number;

  @Column({ name: 'raw_line', type: 'text' })
  rawLine: string;

  @Column({ name: 'content_hash', type: 'char', length: 64 })
  contentHash: string;

  @Column({ type: 'varchar', length: 20 })
  status: RawRowStatus;

  /** Why the row did not enter the catalog; null when it was loaded. */
  @Column({
    name: 'rejection_reasons',
    type: 'text',
    array: true,
    nullable: true,
  })
  rejectionReasons: string[] | null;

  /** The run that first stored this row. */
  @ManyToOne(() => LoadRun, (run) => run.rows, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'load_run_id',
    foreignKeyConstraintName: 'fk_csv_raw_rows_load_run',
  })
  loadRun: LoadRun;

  @Column({ name: 'load_run_id', type: 'integer' })
  loadRunId: number;
}
