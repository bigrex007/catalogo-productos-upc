# 06 – Initial load: CSV reader and strict validator

## Prompts (verbatim)

> I forgot to merge the previous branch first, from where did you branch database-schema?

> can you remove commit 6fe16cfc003aa937dee74a31aaace14ab7c5e0fe

> can you repush the branch, I accidentally deleted it from origin

> leave it out  *(not re-adding the removed unit-4 prompt log)*

> I merged it, create initial-load from main

> go ahead and commit units 7, 8 and 8b but make sure that assumption gets documented appropriately in case of any discrepancies

## What the AI did

- Explained the branch ancestry: `database-schema` was created from `configure-typeORM`. It removed the requested commit (an ia/ log file only) by rebasing, force-pushed with lease, and later re-pushed the branch after it was deleted on GitHub.
- Created `initial-load` from the updated `main`.
- **Unit 7:**
  - `csv-reader.ts` (csv-parse): it keeps each record's line number and raw line, never trims values, and keeps rows with a wrong column count, so the validator can reject them with a reason instead of the parser hiding them.
  - `row-validator.ts`: strict, per-row rules, and every problem in a row is reported at once.
  - `date.util.ts`: a strict `YYYY-MM-DDTHH:mm:ssZ` parser that rejects impossible dates. Plain JavaScript would silently turn 2026-02-30 into March 2.
- **Unit 8:** 36 Jest tests covering each dirty row of the real file, quoted commas and escaped quotes, CRLF and BOM, and a full pass over `productos.csv`.
- A test caught a real bug: with CRLF line endings, csv-parse leaves a trailing `\r` in the raw line. It was fixed in the reader.

## Assumption to review

A subcategory belongs to the category its code starts with (`LAC-LEC` → `LAC`). All 100 clean rows follow this convention, and it is how row 112 (`BEB` + `LAC-LEC`) is detected.

## Result against the real file

120 rows. 108 pass the per-row rules. 12 are rejected: rows 103, 104, 105, 107, 108, 112, 113, 114, 115, 116, 117 and 118. The remaining two exclusions need other rows to detect (row 101 reuses the UPC of id 9; the second id 2 line is an exact duplicate), so they are handled by the load service, which gives the planned 106 products.

## Decision

The user approved the assumption, provided it is documented in case of discrepancies. It is now recorded as **A1** in three places:
- A comment marked `ASSUMPTION A1` in `row-validator.ts`, at the only check that depends on it.
- The "Assumptions" table in `ia/planes/01-implementation-plan.md`: why it was made, where it applies, and what happens and what to change if it turns out wrong.
- The decision log in `ia/README.md` (#16). It will also be copied into the project README's "Assumptions & decisions" section.
