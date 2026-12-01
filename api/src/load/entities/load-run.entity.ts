import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CsvRawRow } from './csv-raw-row.entity';

/** One execution of the initial load, with the summary it returned. */
@Entity({ name: 'load_runs' })
export class LoadRun {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'pk_load_runs' })
  id: number;

  @Column({ name: 'file_name', type: 'varchar', length: 255 })
  fileName: string;

  /** SHA-256 of the file content, to tell which version of the CSV was loaded. */
  @Column({ name: 'file_hash', type: 'char', length: 64 })
  fileHash: string;

  @CreateDateColumn({ name: 'started_at', type: 'timestamptz' })
  startedAt: Date;

  @Column({ name: 'finished_at', type: 'timestamptz', nullable: true })
  finishedAt: Date | null;

  @Column({ type: 'jsonb', nullable: true })
  summary: Record<string, unknown> | null;

  @OneToMany(() => CsvRawRow, (row) => row.loadRun)
  rows: CsvRawRow[];
}
