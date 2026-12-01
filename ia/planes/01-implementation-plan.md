# Plan – Catálogo de Productos UPC (NestJS + Next.js + PostgreSQL)

## Context
Timed technical assessment (deadline 10:00 p.m. El Salvador; later commits are ignored). We are building a full-stack app that:
- loads `data/productos.csv` into PostgreSQL,
- exposes a JWT-protected NestJS API for products,
- provides a Next.js front for authenticated users.

Mandatory: HU-01 to HU-04. Extras: HU-E1 tests, HU-E2 /health, HU-E3 dependent selects. Scoring weights: functionality 30, commit history 15, `ia/` docs 15, code quality 15, validation/errors 10, README 5, extras 10. A defense session with a live code change follows, so the code has to be modular and easy to explain.

Repo state: `bigrex007/catalogo-productos-upc` has only an initial commit (README + .gitattributes). Work branch: `bigrex/upbeat-tesla-lvtwyq`. Toolchain present: Node 22, npm, pnpm, docker, psql.

## Decisions (confirmed with user)
| Topic | Decision |
|---|---|
| Spec security traps | **Literal compliance**: plaintext-readable passwords, API signs and verifies with the `X-Jwt-Secret` it receives, no token expiry, credentials in the GET query, delete via GET, login errors that say whether the user exists or the password is wrong, full technical error detail in responses, CORS `*`. Every risk is documented in `docs/KNOWN_RISKS.md` (R1–R14, with severity), linked from the README, and discussed in the defense. Two things are not deviations, just correctness, and we still do them: restrict `algorithms: ['HS256']` on verify (blocks `alg:none`), and use parameterized queries. |
| Dirty CSV | **Strict reject**: every row is kept verbatim in a raw table, so nothing is lost. Only fully valid rows enter the catalog. Every anomaly is rejected with a stored reason. |
| ORM | **TypeORM** with explicit migrations (`synchronize: false`). |
| Language | **All English** (commits, README, ia/, code, UI). |
| Repo layout | Two independent apps, `api/` and `web/`, each with its own package.json; compose and data at the root. No workspace tooling, to keep risk low. |
| Package manager | npm. |
| Critical risks R1/R2 | **Fixed, keeping the header contract** (decided after the risk register): the API validates `X-Jwt-Secret` against its own `JWT_SECRET` (R1), and the Front sends the header from a server-side proxy, so the secret never reaches the browser (R2). See `docs/KNOWN_RISKS.md`. |
| NestJS version | **NestJS 11** (CommonJS, Jest). The v12 CLI generates ESM + Vitest, and HU-E1 asks for Jest. |

## CSV analysis (expected outcome under strict reject)
There are 120 data rows: ids 1–100, a duplicate id 2, a second id 50, and ids 101–118.

| Row | Issue | Result |
|---|---|---|
| id 2 (2nd) | exact duplicate line | skipped as in-file duplicate |
| id 50 "Té Helado" | duplicate *source* Id, unique UPC, valid | **loaded** (source Id is not a key) |
| 101 | UPC already used by id 9 | rejected: UPC conflict |
| 102 `010433218194` | valid, leading zero | **loaded** (BIGINT + zero-pad on output) |
| 103 `10433218194` | 11 digits | rejected: not 12 digits (this also avoids the numeric collision with 102) |
| 104 `4.24E+11` | Excel-corrupted | rejected: non-numeric |
| 105 `32871O122691` | letter O | rejected: non-numeric |
| 106, 109 (quoted commas), 110 (escaped quotes) | valid | **loaded** |
| 107 | spaces around UPC | rejected (strict) |
| 108 | lowercase codes | rejected (strict) |
| 111 | empty description | **loaded** (description isn't a required field per the rules) |
| 112 | BEB + LAC-LEC | rejected: subcategory not in category |
| 113 / 114 | empty category / subcategory | rejected: required |
| 115 `2026-02-30` | invalid date | rejected |
| 116 `15/03/2026 10:00` | not ISO 8601 | rejected |
| 117 | UpdatedDate < DateAdded | rejected |
| 118 | unquoted comma → 10 columns | rejected: malformed row |

Expected: **106 products, 5 categories, 17 subcategories, 13 rejected, 1 duplicate, 120 raw rows**. On a rerun, 0 new rows are inserted.

Open point to watch: the strict rule rejects 107 and 108 only for whitespace and case. That is defensible ("we don't guess"), but trimming would be a one-line change if the user prefers it.

## Data model (TypeORM migrations)
- `categories(code PK varchar, name)`. The name is the code itself, because the CSV has none (A2).
- `subcategories(code PK, category_code FK → categories, name)`
- `products(id serial PK, source_id int NULL, upc_code BIGINT UNIQUE NOT NULL CHECK 0..999999999999, upc_description varchar NOT NULL default '', sub_category_code FK NOT NULL, date_added timestamptz, updated_date timestamptz, added_by, modified_by)`, with an index on `sub_category_code`. The category is reached through the subcategory (normalized). The API still receives and validates `categoryCode`.
- `users(id, username UNIQUE, password text, role CHECK in ('admin','manager'))`
- `load_runs(id, started_at, finished_at, file_hash, summary jsonb)`
- `csv_raw_rows(id, line_number, raw_line, content_hash, status loaded|duplicate|rejected, rejection_reasons text[], load_run_id FK, UNIQUE(line_number, content_hash))`. Revised during implementation: the originally planned `load_rejections` table was merged into this one (see `ia/README.md` #15).

UPC: a TypeORM transformer maps BIGINT ↔ a 12-char zero-padded string. The API always exposes `upcCode` as a string.

Dates: `timestamptz`, serialized as `YYYY-MM-DDTHH:mm:ssZ`. The helper strips milliseconds. Input must match a strict regex and be a real date.

## API module layout (`api/src`)
```
main.ts                     CORS *, global ValidationPipe, exception filter, port 3000
config/                     env validation (DB_*, PORT)
database/                   data-source.ts (CLI), migrations/
common/                     all-exceptions.filter.ts (status, message, detail, stack; maps PG 23505→409, 23503→400),
                            date.util.ts, upc.transformer.ts
auth/                       auth.controller (GET /auth/login), auth.service, user.entity,
                            guards/jwt-auth.guard.ts, guards/roles.guard.ts, decorators/roles.decorator.ts
categories/                 entities, GET /categories, GET /categories/:code/subcategories
products/                   entity, dto (create/update incl. `token`), service, controller
load/                       csv-reader.ts (csv-parse, relax_column_count), row-validator.ts (pure),
                            load.service.ts (transaction, idempotent), load.controller (POST /load, no token),
                            load.cli.ts (`npm run load`, Nest standalone context)
health/                     (extra) GET /health with terminus TypeORM check
```

Auth flow details:
- `X-Jwt-Secret` is required on every request except POST /load. If missing → 401.
- Login returns `{ accessToken }`. The payload is `{ sub, username, role }`, signed HS256 with no `exp`. The 401 messages are "User does not exist" or "Incorrect password".
- Token extraction in the guard:
  - POST/PUT/PATCH: from `body.token`.
  - GET (including `/products/:id/delete`): from `Authorization: Bearer`.
  - Reason: a GET can't carry a body from the browser. This goes in Assumptions.
- ~~`token` is whitelisted in the DTOs and stripped before persisting.~~ **Revised in unit 13** (approved by the user, `ia/README.md` #23): the DTOs do **not** declare `token`. `JwtAuthGuard` reads `body.token` first, then the global `ValidationPipe` (`whitelist: true`) strips every undeclared field, `token` included, before the body reaches the controller. The token therefore never reaches the service or the database, and the DTOs only describe product fields.
- Order is 401 → 403 (`@Roles('admin')` on create/update/delete) → 400 validation → 404 / 409.

Products rules:
- Required: `upcCode` (`^\d{12}$`), `categoryCode`, `subCategoryCode`.
- Category and subcategory must exist, and the subcategory must belong to the category → 400.
- UPC must be unique → 409, enforced by both a service check and the DB constraint.
- Audit fields come from the body, as the spec says, and are validated as ISO dates with `updatedDate >= dateAdded`.
- PUT and PATCH share the full-validation logic (two controller handlers, because a Nest method can carry only one HTTP verb). PATCH is therefore not a partial update: the business rules require UpcCode, CategoryCode and SubCategoryCode on edit.

Load:
- One shared `LoadService`, used by both the CLI and the endpoint, inside a single transaction.
- Raw rows are inserted with `ON CONFLICT DO NOTHING`.
- Valid rows: upsert categories and subcategories, then `INSERT … ON CONFLICT (upc_code) DO NOTHING` for products. This never clobbers live edits. Known caveat: a product deleted through the API reappears on reload. Documented.
- Users are upserted by username.
- Returns a summary: rows read, products inserted / already present, duplicates, rejected with reasons, plus DB totals.
- Migrations run automatically (`migrationsRun: true`), so a fresh clone works without extra steps.

## Front layout (`web/`, Next.js App Router, client components because auth state lives in localStorage)
```
src/lib/api.ts              fetch wrapper calling the Next.js proxy (/api/...): Bearer for GET, body.token for mutations, error normalization
src/app/api/[...path]/route.ts  server-side proxy to the NestJS API that adds X-Jwt-Secret from the server-only JWT_SECRET (R2 fix: the secret never reaches the browser)
src/lib/auth.tsx            AuthContext: token in localStorage, decode role/username, logout
src/app/login/page.tsx
src/app/products/page.tsx   table (desc, UPC, category, subcategory, dateAdded, updatedDate); admin-only actions
src/app/products/new, [id], [id]/edit
src/components/ProductForm.tsx  required-field validation, duplicate UPC check against full list + 409 handling,
                                category/subcategory selects, audit fields shown (now/current user)
src/components/ConfirmDelete.tsx
```
- Route guard redirects to /login when no token is present.
- The manager role sees no create/edit/delete controls. The API enforces the same rules independently.
- Port 3001.

## Commit plan (Conventional Commits, English)
Revised after review: each message says concretely what was done, like the brief's examples. Each phase goes on its own branch, created by the user, who opens the PR and merges. Nothing is committed without the user's review (see `CLAUDE.md`).

**Phase 0 – Setup** (branch `initialize-project`, merged)
1. `chore(db): add PostgreSQL docker-compose, .env configuration and productos.csv source data`
2. `docs(ia): document planning prompt, AI decision log and implementation plan`

**Phase 1 – API foundation** (branch `project-api-scaffolding`)
- `docs: add CLAUDE.md with mandatory stack, ia/ folder and commit rules for AI agents`
- `docs(ia): log review workflow, commit message rules and NestJS 11 decision`
3. `chore(api): scaffold NestJS 11 project with strict TypeScript, Jest and CORS on port 3000`
4. `feat(api): configure TypeORM PostgreSQL connection from environment variables`
5. `feat(db): create migration for categories, subcategories, products and users tables`
6. `feat(db): create migration for load runs and raw CSV rows with rejection reasons`

**Phase 2 – HU-01 initial load**

7. `feat(load): add CSV reader and strict row validator with rejection reasons`
8. `test(load): cover row validator with the dirty rows from productos.csv`
9. `feat(load): add idempotent load service that returns a summary of loaded records`
10. `feat(load): expose initial load as npm run load and POST /load without token`
11. `feat(load): create admin and manager users during the initial load`

**Phase 3 – HU-03 authentication**

12. `feat(auth): add GET /auth/login returning a JWT HS256 signed with X-Jwt-Secret`
13. `feat(auth): add JWT guard reading the Bearer token on GET and body token on mutations`
14. `feat(auth): add roles guard returning 403 when manager creates, edits or deletes`

**Phase 4 – HU-02/04 API**

15. `feat(categories): add read-only GET /categories and GET /categories/:categoryCode/subcategories`
16. `feat(products): add GET /products and GET /products/:id with ISO 8601 UTC dates`
17. `feat(products): add POST /products with required field validation and unique UPC (409)`
18. `feat(products): add PUT and PATCH /products/:id with subcategory-category validation`
19. `feat(products): add GET /products/:id/delete returning 404 for unknown ids`
20. `feat(api): add global exception filter returning full technical error detail`

**Phase 5 – Front**

21. `chore(web): scaffold Next.js app on port 3001`
22. `feat(web): add server-side API proxy adding X-Jwt-Secret and a client storing the token in localStorage`
23. `feat(web): add login page and logout that discards the token`
24. `feat(web): add products table hiding create, edit and delete for manager`
25. `feat(web): add product detail page`
26. `feat(web): add product form with required fields and duplicate UPC check`
27. `feat(web): ask for confirmation before deleting a product`

**Phase 6 – Docs (safe submission point: all mandatory work done)**

28. `docs: document setup, initial load, test credentials and decisions in README`

**Phase 7 – Extras (only if time allows)**

29. `test(api): add Jest tests for required fields, unique UPC, login and roles` (HU-E1). Most tests were written with their units; this unit fills the measured gaps (login endpoint, UPC transformer) and maps each HU-E1 criterion to its tests in the README.
30. `feat(health): add GET /health reporting API and database status` (HU-E2)
    - `test(api): boot the full app against PostgreSQL in an e2e test` (added: covers the startup gap found in the R1 fix)
31. `chore(docker): add API image and compose service using /health as healthcheck` (HU-E2, `app` profile)
32. ~~`feat(web): reload subcategories and clear selection when category changes` (HU-E3)~~ **Delivered in unit 26**: HU-02 #6 already requires the subcategory list to match the chosen category, so the form loads `/categories/:code/subcategories` on every category change and clears the previous selection (verified by browser tests).
33. `docs(ia): summarize the AI-assisted process, decisions and verification` (delivered: final `ia/README.md` with the numbers, the review impact, the defects caught by verification, the decision log and a prompt index)

A later correction gets its own `fix(...)` commit.

## ia/ folder (15% of score)
- `ia/README.md`: tools used (Claude Code), the workflow (plan → review → implement per commit), and an accepted/modified/discarded log. Example entry: I recommended security mitigations, the user chose literal compliance, and the README explains why. Other entries: the strict-reject choice, TypeORM over Prisma, and the delete-token extraction decision.
- `ia/prompts/NN-topic.md`: user prompts verbatim, plus key excerpts of AI answers.
- `ia/planes/`: this plan and any later design notes.

## Assumptions (to be copied into the README "Assumptions & decisions")

| Id | Assumption | Why | Where it is applied | If it turns out wrong |
|---|---|---|---|---|
| A1 | A subcategory belongs to the category its code starts with (`LAC-LEC` → `LAC`). | The CSV has no subcategory master, and all 100 clean rows follow the convention. It is the only objective way to detect row 112 (`BEB` + `LAC-LEC`) without guessing which row is "right". | Only in the CSV load: `api/src/load/csv/row-validator.ts`, marked `ASSUMPTION A1`. After the load, the API validates membership against the `subcategories` table, not the prefix. | Rows using codes that break the convention would be rejected with the reason "SubCategoryCode X does not belong to CategoryCode Y", stored in `csv_raw_rows`, so they are visible and nothing is lost. Change that single check and re-run the load (it is idempotent). |
| A2 | Category and subcategory names are the codes themselves (`BEB`, `LAC-QUE`). | The CSV only carries codes. The AI first proposed invented display names (Beverages, Cheese, …); the user discarded that, so no data is invented. | `upsertCatalog` in `api/src/load/load.service.ts`. | If real names become available, update the `name` columns; every rule uses the codes, so nothing else changes. |
| A3 | Duplicates in the file are resolved by "first occurrence wins": an identical line is marked `duplicate`, and a different valid row reusing an earlier UPC is `rejected` (e.g. Id 101 reuses the UPC of Id 9). Repeated source `Id`s with different UPCs are fine (the second Id 50). | UpcCode must be unique, and the file order is the only neutral tie-breaker. The source `Id` is not unique in the file, so it is not a key. | `api/src/load/load-planner.ts`. | The rejected row stays in `csv_raw_rows` with the line it conflicts with, so support can decide which product is correct and fix the file. |
| A4 | Re-running the load never overwrites products already in the catalog (matched by UPC). | Edits made through the API must survive a reload, and the brief only asks that a reload doesn't duplicate data. | `insertProducts` in `api/src/load/load.service.ts` (`ON CONFLICT DO NOTHING`). | A product deleted through the API reappears on the next load, because the CSV is the official source. |
| A5 | Every load guarantees the two documented users: it creates them, or resets their password and role if they already exist. | HU-01 #6 requires them to be ready to log in after the load. User administration is out of scope, so nobody legitimately changes them. | `ensureInitialUsers` in `api/src/load/load.service.ts`; the credentials are in `api/src/load/initial-users.ts`. | A password changed directly in the database is reset by the next load. Other users are never touched. |
| A6 | On create, the audit fields (`dateAdded`, `updatedDate`, `addedBy`, `modifiedBy`) are stored exactly as the client sends them (HU-02 #7). If a client omits them, the API fills them with the current time and the token's username. | The brief has the Front send them "as the user sees them". Defaults keep the API usable by other clients without inventing data. | On **update** (unit 18), missing fields keep the stored `dateAdded`/`addedBy` and set `updatedDate` to now (never earlier than `dateAdded`) and `modifiedBy` to the token user. `ProductsService.create`/`update` in `api/src/products/products.service.ts`. Dates are validated as `YYYY-MM-DDTHH:mm:ssZ`, and `updatedDate >= dateAdded`. | A client can record audit values that differ from the token user. This is what the brief asks for, and it is documented as a risk. |
| A7 | Product ids can have gaps (e.g. the first product created after several reloads got id 531). | Each load uses `INSERT … ON CONFLICT DO NOTHING`, and PostgreSQL consumes sequence values even for skipped rows. | `products.id` (SERIAL). | Cosmetic only: ids are unique, never reused, and not shown as a business number. The business key is `upcCode`. |

## Verification
1. `docker compose up -d` → db healthy.
2. In `api/`: `npm i && npm run load` → summary shows 106/5/17/13 rejected/1 dup. Run it again → 0 inserted, same totals. Check in psql: `select count(*) from products`, the rejections with their reasons, and `select username,password from users`.
3. `npm run start:dev`, then curl:
   - login as admin and as manager (200)
   - login with a bad user and with a bad password (401, with distinct messages)
   - GET /products without a token or with a bad token (401)
   - manager POST (403)
   - missing fields (400 naming the fields)
   - duplicate UPC (409)
   - subcategory not in category (400)
   - unknown id (404)
   - delete via GET (200, then 404)
   - dates match `^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$`
4. `npm test` (validator + rules + auth + roles).
5. In `web/`: `npm run dev` (port 3001), then the manual flows: login persists across reloads, manager sees read-only views, admin create/edit/delete with confirmation, logout. Optionally a Playwright smoke run that takes screenshots.
6. Fresh-clone check: follow the README from scratch.

## Delivery notes
- The evaluator sees the default branch of a **public** repo. At the end, the user needs to merge the work branch into `main` (via PR) and make the repo public before the deadline.
- Push after every phase so the work isn't lost and the commit timestamps fall before the deadline.
