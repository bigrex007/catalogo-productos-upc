import { isAbsolute, join, resolve } from 'path';

/** Repository root, from api/src/load or api/dist/load. */
const REPO_ROOT = join(__dirname, '..', '..', '..');

/**
 * CSV used by the initial load: CSV_FILE_PATH if set (relative paths are resolved
 * from the repository root), otherwise the provided data/productos.csv.
 */
export function resolveCsvPath(csvFilePath?: string): string {
  if (!csvFilePath) return join(REPO_ROOT, 'data', 'productos.csv');
  return isAbsolute(csvFilePath)
    ? csvFilePath
    : resolve(REPO_ROOT, csvFilePath);
}
