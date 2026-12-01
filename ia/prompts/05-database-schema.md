# 05 – Database schema

## Prompts (verbatim)

> recommend one  *(which branch to use for the schema units)*

> lets go with database-schema

> I dont understand completely this, can you explain further  *(about merging `load_rejections` into `csv_raw_rows`)*

> Lets go with plan B

## What the AI did

- Recommended one branch per user story (`database-schema`, `initial-load`, `auth-jwt`, `products-api`, `web-frontend`, `docs-readme`, `extras`), each created from the previous one. The user accepted `database-schema` for units 5–6.
- Wrote the entities and hand-written SQL migrations.
  - Every constraint has a readable name (`pk_`, `fk_`, `uq_`, `ck_`, `ix_`), set both in the entity decorators and in the migration.
  - `typeorm migration:generate --dryrun` then reports "No changes in database schema were found". This proves the entities and the migrations describe the same schema.
- Design choices:
  - A product references only its subcategory. Its category is reached through the subcategory, so the two can never disagree.
  - The UPC is stored as `BIGINT` with a 0..999999999999 check. A transformer pads it back to 12 characters, so `010433218194` keeps its leading zero.
  - `ck_products_dates` enforces `updated_date >= date_added` in the database as well as in the API.
  - `users.password` is plain text, as the brief requires. This is commented in the entity and will be documented as a risk.
  - Load traceability uses `load_runs` and `csv_raw_rows`. Each raw line has a status (`loaded`, `duplicate` or `rejected`) and its rejection reasons. The approved plan had a third `load_rejections` table; the AI proposed merging it into `csv_raw_rows`, because it would only hold one-to-one data.
- Verification:
  - Both migrations ran, were reverted and ran again.
  - Each constraint was triggered on purpose: unique UPC, UPC range, dates, foreign keys, role, and raw-row status/uniqueness.
  - A product read through TypeORM returned `upcCode: "010433218194"` and resolved Product → SubCategory → Category.
  - Test data was removed afterwards.

## Decision

The AI explained both designs with example rows and queries. Plan A had 3 tables, with the reasons in `load_rejections`. Plan B has 2 tables, with `status` and `rejection_reasons` on `csv_raw_rows`. The user chose **plan B**.
