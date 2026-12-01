# 08 – Load entry points: npm run load and POST /load

## Prompts (verbatim)

> dont keep A2, go ahead and commit units 9 and 9b and expolain A4

> keep A4, go ahead with unit 10

## What the AI did

- Explained A4 with two concrete scenarios: an edit survives a reload, and a deleted product comes back. It compared three options: insert only (A4), the CSV wins, and soft delete. The user kept A4.
- Implemented two entry points that share the same `LoadService`:
  - `npm run load` (`src/load/load.cli.ts`, run with ts-node, no build needed): prints a readable summary, including every duplicate and rejected line with its reasons, and exits with code 1 on error.
  - `POST /load` (`LoadController`): no token, as the brief requires for installation. It returns the JSON summary with HTTP 200.
- The CSV path defaults to `data/productos.csv` at the repository root. The optional `CSV_FILE_PATH` overrides it; relative paths are resolved from the repository root.
- The container reset again during verification. The AI wrote a scratch helper outside the repository to restart Docker and PostgreSQL.

## Verification

- `npm run load` on an empty catalog: 120 rows read, 106 new products, 1 duplicate, 13 rejected (each listed with its reason). The catalog then had 5 categories, 17 subcategories and 106 products.
- `POST /load` right after: HTTP 200, 0 inserted, 106 already present, 0 raw lines stored, same totals.
- `CSV_FILE_PATH=data/nope.csv npm run load`: exit code 1, with an `ENOENT ... data/nope.csv` error.
