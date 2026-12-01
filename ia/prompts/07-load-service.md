# 07 – Idempotent load service

## Prompt (verbatim)

> go ahead with unit 9

> dont keep A2, go ahead and commit units 9 and 9b and expolain A4

## What the AI did

- Split the work into a pure function and a service, so the decision logic is unit-testable without a database:
  - `load-planner.ts` decides the outcome of every line.
  - `load.service.ts` persists the result.
- The service runs in **one transaction**, with a PostgreSQL advisory lock so two loads cannot run at the same time (for example the CLI and `POST /load`).
  1. Upserts categories and subcategories.
  2. Inserts products with `ON CONFLICT DO NOTHING`.
  3. Stores every raw line with its status and reasons.
  4. Records the run and its summary in `load_runs`.
- The returned summary covers:
  - rows read, and how many were loaded, duplicate or rejected (each rejected and duplicate line with its reasons)
  - products inserted vs. already present
  - raw lines stored
  - catalog totals
- Assumptions A2 (display names), A3 (first occurrence wins) and A4 (a reload never overwrites) were proposed and added to the plan's "Assumptions" table, following the user's earlier request to document assumptions.
- During verification the container was reset (the Docker daemon and `/tmp` were lost). The AI restarted the database, and the data volume was intact.

## Verification

- Run 1 against the real file:
  - 120 rows read: 106 loaded, 1 duplicate (line 17, "Exact duplicate of line 3"), 13 rejected, each with its reason.
  - 106 products inserted. The catalog then had 5 categories, 17 subcategories and 106 products.
- Run 2: 0 products inserted, 106 already present, 0 raw lines stored, same totals. The load is idempotent.
- Database checks:
  - `csv_raw_rows`: 106 loaded, 1 duplicate, 13 rejected.
  - Two finished `load_runs`.
  - Id 111 is stored with an empty description; Id 50 "Té Helado" was loaded.
- 6 new Jest tests for the planner, including a full classification of `productos.csv`. 42 tests in total.

## Decisions

- **A2 discarded by the user.** The invented display names (`BEB` → Beverages, …) were removed together with `catalog-names.ts`. The name of each category and subcategory is now its code.
- **A3 kept.**
- **A4 kept.** The user asked for an explanation; see the next prompt log.
