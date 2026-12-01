export interface LoadSummary {
  loadRunId: number;
  fileName: string;
  fileHash: string;
  /** Data rows in the file (header excluded). */
  rowsRead: number;
  rows: { loaded: number; duplicate: number; rejected: number };
  /** Products created by this run vs. already in the catalog from a previous run. */
  products: { inserted: number; alreadyPresent: number };
  /** Raw CSV lines stored by this run (0 when re-running the same file). */
  rawRowsStored: number;
  /** Users guaranteed to exist after the load (passwords are not echoed back). */
  users: Array<{ username: string; role: string }>;
  rejected: Array<{ line: number; id: string; reasons: string[] }>;
  duplicates: Array<{ line: number; id: string; reasons: string[] }>;
  /** What the catalog holds after the run. */
  totals: {
    categories: number;
    subcategories: number;
    products: number;
    users: number;
  };
}
