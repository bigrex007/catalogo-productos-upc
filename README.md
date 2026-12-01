# Catálogo de Productos UPC

A full-stack app to manage a catalog of products identified by a UPC code. It loads `data/productos.csv` into PostgreSQL, exposes a JWT-protected **NestJS** API, and provides a **Next.js** front end for two roles:
- **admin:** full CRUD;
- **manager:** read-only.

| Part | Stack | Port |
|---|---|---|
| Database | PostgreSQL 16 (the provided `docker-compose.yml`) | 5432 |
| API (`api/`) | Node.js, NestJS 11, TypeORM, Jest | 3000 |
| Front (`web/`) | React 19, Next.js 16 (App Router), Tailwind | 3001 |

## Contents

- [Requirements](#requirements)
- [Quick start](#quick-start)
- [Test users and login example](#test-users-and-login-example)
- [Initial load](#initial-load)
- [Environment variables](#environment-variables)
- [API endpoints](#api-endpoints)
- [Tests](#tests)
- [Health check and Docker](#health-check-and-docker)
- [Project structure](#project-structure)
- [Assumptions and decisions](#assumptions-and-decisions)
- [Known risks](#known-risks)
- [Troubleshooting](#troubleshooting)
- [Use of AI](#use-of-ai)

## Requirements

- **Node.js 20.19+ or 22.13+**, with npm. TypeORM 1.x and Next.js 16 need these minimums.
- **Docker** with Compose v2.
- **Free ports:** 5432, 3000, 3001, and 8080 if you use Adminer.

## Quick start

Everything is configured: the `.env` files are committed on purpose, as the brief requires, so there is nothing to set up. Run each block from the repository root, in its own terminal where noted.

**1. Database**

```bash
docker compose up -d
docker compose ps          # "db" must show (healthy)
```

**2. API.** Install, load the CSV (this also creates the users), then start:

```bash
cd api
npm ci
npm run load
npm run start:dev          # http://localhost:3000
```

**3. Front**, in a second terminal:

```bash
cd web
npm ci
npm run dev                # http://localhost:3001
```

**4.** Open **http://localhost:3001** and log in with one of the [test users](#test-users-and-login-example).

> The API applies pending migrations automatically when it starts, and `npm run load` does too. There is no separate migration step. To run migrations by hand anyway: `npm run migration:run` (also `migration:show` and `migration:revert`).

**Production build** (optional):

```bash
cd api && npm run build && npm run start:prod
cd web && npm run build && npm run start
```

**Reset everything:**

```bash
docker compose down -v     # removes the container and the data
```

Then repeat steps 1–2.

**Optional, Adminer** (a web client for the database):

```bash
docker compose --profile tools up -d
```

Open http://localhost:8080 and choose the system *PostgreSQL*, server `db`, user `prueba`, password `prueba123`, database `productos_upc`.

## Test users and login example

The initial load creates two users:

| User | Password | Role | Permissions |
|---|---|---|---|
| `admin@prueba.local` | `Admin123!` | admin | View, create, edit, delete |
| `manager@prueba.local` | `Manager123!` | manager | View only (GET). Create/edit/delete are hidden in the Front, and the API answers **403** |

**To switch user** in the browser, use **Log out** at the top right. To have both sessions open at once, use a normal window and a private window; the token is kept in each window's `localStorage`.

**Login example.** The brief's contract is `GET /auth/login?username=…&password=…`, with the JWT secret in the `X-Jwt-Secret` header.

Through the Front's server-side proxy, which adds the secret for you:

```bash
curl -s 'http://localhost:3001/api/auth/login?username=admin@prueba.local&password=Admin123!'
```

Directly against the API, sending the secret from `.env` yourself:

```bash
JWT_SECRET=$(grep ^JWT_SECRET= .env | cut -d= -f2)
curl -s -H "X-Jwt-Secret: $JWT_SECRET" 'http://localhost:3000/auth/login?username=admin@prueba.local&password=Admin123!'
```

Both return:

```json
{ "accessToken": "eyJhbGciOiJIUzI1NiIs…" }
```

Use the token on later requests: `Authorization: Bearer <token>` on GET, and a `token` field in the JSON body on POST/PUT/PATCH. For example:

```bash
TOKEN=$(curl -s -H "X-Jwt-Secret: $JWT_SECRET" 'http://localhost:3000/auth/login?username=admin@prueba.local&password=Admin123!' | node -pe 'JSON.parse(require("fs").readFileSync(0)).accessToken')
curl -s -H "X-Jwt-Secret: $JWT_SECRET" -H "Authorization: Bearer $TOKEN" http://localhost:3000/products/1
```

> Keep URLs that contain `!` in **single quotes**. In zsh (the macOS default) the `!` inside double quotes triggers history expansion, and the shell waits at `dquote>`. Alternatively, write `!` as `%21`.

## Initial load

```bash
cd api && npm run load
```

You can also call `POST http://localhost:3000/load`, which needs no token, as the brief allows. Both run the same service.

The load runs in **one transaction**:
1. Every CSV line is stored verbatim in `csv_raw_rows`, with its outcome: `loaded`, `duplicate` or `rejected`, plus the reasons.
2. Categories, subcategories and products are created from the valid rows.
3. The two test users are ensured.

It ends with a **summary** of rows read, products inserted or already present, duplicates and rejections, each with the line number and reason, and the catalog totals.

**Result with `data/productos.csv`:** 120 rows. **106 products** loaded, in **5 categories** and **17 subcategories**. **1 duplicate** (line 17, an exact copy of line 3). **13 rejected**, for example UPC `4.24E+11`, `32871O122691`, 11 digits, an impossible date `2026-02-30`, a subcategory of another category, or an unquoted comma in a description.

**Idempotent:** running it again inserts nothing (`0 new products, 106 already present`, `Raw rows stored: 0`). Products already in the catalog are never overwritten, so edits made in the app survive a reload.

To see the rejected rows and their reasons:

```bash
docker exec -it prueba-upc-db psql -U prueba -d productos_upc -c "select line_number, rejection_reasons from csv_raw_rows where status <> 'loaded' order by line_number"
```

To load another file, set `CSV_FILE_PATH` (relative to the repository root), for example `CSV_FILE_PATH=data/other.csv npm run load`.

## Environment variables

| File | Variable | Used by | Purpose |
|---|---|---|---|
| `.env` | `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT` | docker-compose, API | Database |
| `.env` | `DB_HOST` | API | Database host (`localhost`) |
| `.env` | `PORT` | API | API port (`3000`) |
| `.env` | `JWT_SECRET` | API | Signs and verifies tokens. The API rejects requests whose `X-Jwt-Secret` differs from it. Required, at least 32 characters |
| `.env` | `CSV_FILE_PATH` *(optional)* | API | CSV to load; defaults to `data/productos.csv` |
| `web/.env` | `API_URL` | Front (server only) | Where the Front's server reaches the API |
| `web/.env` | `JWT_SECRET` | Front (server only) | Added as `X-Jwt-Secret` by the Front's server. **Must equal `JWT_SECRET` in `.env`** |

`.env.example` is identical to `.env`, so the brief's `cp .env.example .env` step works too. Neither `web/.env` variable has the `NEXT_PUBLIC_` prefix, so Next.js never sends them to the browser.

## API endpoints

Every request needs the `X-Jwt-Secret` header, except `POST /load` and `GET /health`. The Front's `/api/*` proxy adds the header automatically.

| Method | Route | Token | Roles | Notes |
|---|---|---|---|---|
| GET | `/auth/login?username=&password=` | – | – | Returns `{ accessToken }` (HS256, role included, no expiration). 401 says whether the user does not exist or the password is wrong |
| GET | `/products` | Bearer | admin, manager | Every product |
| GET | `/products/:id` | Bearer | admin, manager | 404 if it does not exist |
| POST | `/products` | body `token` | admin | 400 for missing or invalid fields, 409 for a duplicate UPC |
| PUT / PATCH | `/products/:id` | body `token` | admin | Same rules as create; both verbs validate the whole product |
| GET | `/products/:id/delete` | Bearer | admin | Deletes and returns the deleted product; 404 if it does not exist |
| GET | `/categories` | Bearer | admin, manager | Read-only |
| GET | `/categories/:categoryCode/subcategories` | Bearer | admin, manager | Read-only; 404 for an unknown category |
| POST | `/load` | – | – | Initial load (idempotent) |
| GET | `/health` | – | – | API and database status: 200 `ok` or 503 `error` (HU-E2) |

**Product shape**, the same in requests and responses:

```json
{
  "id": 2, "upcDescription": "Leche Entera 1L", "upcCode": "778100434956",
  "categoryCode": "LAC", "subCategoryCode": "LAC-LEC",
  "dateAdded": "2026-01-19T13:52:50Z", "updatedDate": "2026-01-31T14:36:50Z",
  "addedBy": "mrivera", "modifiedBy": "kmartinez", "sourceId": 2
}
```

**Dates** are always UTC ISO 8601, `YYYY-MM-DDTHH:mm:ssZ`, in both directions. **`upcCode`** is always a 12-character string, so leading zeros are kept.

**Errors** always look like this:

```json
{ "statusCode": 404, "error": "Not Found", "message": "Product 999 does not exist", "path": "/products/999", "timestamp": "…" }
```

Validation errors list every field in `message`. Unexpected errors (500) also include a `detail` object with the full technical information (HU-02 #10).

## Tests

```bash
cd api
npm test            # 150 Jest unit + HTTP integration tests (18 suites, no database needed)
npm run test:cov    # same, with a coverage report in api/coverage/
npm run test:e2e    # 6 tests that boot the real app against PostgreSQL (needs `docker compose up -d`)
npm run lint
```

```bash
cd web
npm run lint
npm run build       # type-check + production build
```

**HU-E1 coverage.** The brief asks for at least required fields, unique UPC, login and role permissions:

| Criterion | Where it is tested | Examples |
|---|---|---|
| **Required fields** | `products/products.create.spec.ts`, `products/products.update.spec.ts`, `load/csv/row-validator.spec.ts`, `test/app.e2e-spec.ts` | A 400 names every missing field (`upcCode`, `categoryCode`, `subCategoryCode`); UPC must be exactly 12 digits (not 11, not `4.24E+11`, not a JSON number); ISO dates only; each dirty CSV row rejected with its reason |
| **Unique UPC** | `products/products.create.spec.ts`, `products/products.update.spec.ts`, `load/load-planner.spec.ts`, `common/filters/all-exceptions.filter.spec.ts`, `common/transformers/upc.transformer.spec.ts` | 409 before saving; 409 when a concurrent write hits the DB constraint; editing to another product's UPC → 409, keeping its own is fine; in-file conflict (row 101 vs. Id 9); leading zeros kept |
| **Login** | `auth/auth.service.spec.ts`, `auth/auth.controller.spec.ts`, `test/app.e2e-spec.ts` | HS256 token with role and no expiration; "User does not exist" / "Incorrect password"; 400 per missing parameter; 401 without or with a wrong `X-Jwt-Secret`; an injected `role` query parameter is ignored |
| **Role permissions** | `auth/guards/roles.guard.spec.ts`, `auth/guards/guards.integration.spec.ts`, `auth/guards/jwt-auth.guard.spec.ts`, `products/products.controller.spec.ts`, `test/app.e2e-spec.ts` | Manager → 403 on create/edit/delete, admin allowed; 401 always before 403; every product route declares the right roles; forged and `alg: none` tokens rejected |

Also covered:
- the CSV reader (quoted commas, CRLF, BOM) and the load planner (106/1/13 on the real file);
- categories, product queries and the `:id` validation;
- the error filter (shape, 500 detail, database error mapping, no query string echoed);
- the environment validation.

During development, each Front screen was also verified with Playwright against the real API: 77 browser checks. The scripts are not part of the repository; the results are logged in `ia/prompts/`.

The e2e suite (`api/test/app.e2e-spec.ts`) starts the real `AppModule`, with config, TypeORM, migrations and every module, set up exactly like `main.ts`. It checks `/health`, the catalog, 401/403/400 and the R1 fix against the real database, so a module that fails to start is caught even when every unit test passes.

## Health check and Docker

`GET /health` (HU-E2) reports the API and its database connection. It needs no token or secret, so Docker and monitors can call it, and it exposes only up/down information:

```bash
curl -s http://localhost:3000/health
```

```json
{ "status": "ok", "info": { "api": { "status": "up", "uptimeSeconds": 42 }, "database": { "status": "up" } }, "error": {}, "details": { … } }
```

When the database is unreachable it answers **503**, with `"status": "error"` and `"database": { "status": "down" }`. It recovers on its own when the database is back.

**API in Docker, with `/health` as its healthcheck.** `docker-compose.yml` has an optional `api` service under the `app` profile, so the default `docker compose up -d` still starts only the database:

```bash
docker compose --profile app up -d --build
docker compose --profile app ps          # prueba-upc-api ... (healthy)
```

The container reads the same `.env`, reaches the database as `db` inside the compose network, mounts `data/` read-only for `POST /load`, and is marked **unhealthy** when `/health` fails. Stop it before running the API locally on port 3000:

```bash
docker compose --profile app stop api
```

## Project structure

```
api/                    NestJS API
  src/auth/             login, JWT secret check, JwtAuthGuard, RolesGuard, @Roles
  src/categories/       read-only categories and subcategories
  src/products/         CRUD, DTO validation, business rules
  src/load/             CSV reader, strict validator, idempotent load (CLI + POST /load)
  src/database/         TypeORM config and migrations
  src/common/           error filter, UPC transformer, date utils
  src/health/           GET /health (API + database)
  test/                 e2e test that boots the real app
  Dockerfile            API image for the optional compose service
web/                    Next.js front end
  src/app/api/[...path] server-side proxy that adds X-Jwt-Secret
  src/app/login         login page
  src/app/(protected)/  products list, detail, new, edit (session required)
  src/lib/              API client, auth (localStorage), types
data/productos.csv      source data
docs/KNOWN_RISKS.md     risks of following the brief literally, with severity and status
ia/                     how AI was used (required by the brief)
```

**Data model.** Category 1-N SubCategory 1-N Product. A product stores only its subcategory, and its category is reached through it, so the two can never disagree. The UPC is stored as `BIGINT` (numeric, as the brief asks) and returned zero-padded to 12 digits.

## Assumptions and decisions

The brief was followed **literally**, including requirements that would be unsafe in production. Every such risk is documented in [`docs/KNOWN_RISKS.md`](docs/KNOWN_RISKS.md). The two Critical ones were then fixed in a way that keeps the brief's contract (see [Known risks](#known-risks)).

**Initial load**
- **Strict rejection.** Values are never trimmed, uppercased or guessed. Any deviation from the brief's format rejects the row, keeps it in `csv_raw_rows`, and lists every reason. Nothing from the official source is lost, and the data is never silently changed.
- **A1.** A subcategory belongs to the category its code starts with (`LAC-LEC` → `LAC`). The CSV has no subcategory master, and all 100 clean rows follow this convention. It is only used by the load; the API checks membership against the database.
- **A2.** Category and subcategory names are their codes, because the CSV has no names and none were invented.
- **A3.** Within the file, the first occurrence wins. An identical line is a `duplicate`, and a different row reusing an earlier UPC is `rejected` (row 101 vs. Id 9). A repeated source `Id` with a different UPC is accepted (the second Id 50), because the source Id is not a key.
- **A4.** A reload never overwrites existing products, so edits survive. Consequence: a deleted product that comes from the CSV reappears on the next load.
- **A5.** Every load resets the two documented users to their documented password and role, so the credentials above always work after a load.
- **Description not required.** UpcDescription is not one of the brief's required fields, so the row with an empty description (Id 111) loads.

**API**
- **Token placement.** The token goes in `Authorization: Bearer` on every GET, including `GET /products/:id/delete`, because a browser GET cannot carry a body. It goes in the body as `token` on POST/PUT/PATCH, as the brief says. The body `token` is stripped by validation after the guard reads it, so it never reaches the database.
- **PUT and PATCH.** Both validate the whole product, because the brief requires UpcCode, CategoryCode and SubCategoryCode when editing.
- **A6.** Audit fields (`dateAdded`, `updatedDate`, `addedBy`, `modifiedBy`) are stored as the client sends them (HU-02 #7). If they are omitted: on create, they default to now and the token user; on edit, `dateAdded`/`addedBy` are kept and `updatedDate`/`modifiedBy` are set to now and the token user.
- **A7.** Product ids can have gaps (PostgreSQL sequences advance even for rows a reload skips). This is cosmetic; the business key is `upcCode`.
- **UPC uniqueness** is enforced twice: by the service, before writing, and by a database unique constraint, so concurrent writes still get 409.

**Front**
- **Duplicate UPC check.** The form fetches the full list before sending, as HU-02 #5 describes, and still handles the API's 409.
- **HU-E3** (dependent category → subcategory, reset on change) is part of the form, because HU-02 #6 already requires it.
- **Session and roles in the UI.** The role is read from the token only to hide actions. The API enforces every rule on its own.

The full reasoning, alternatives and each decision's history are in [`ia/planes/01-implementation-plan.md`](ia/planes/01-implementation-plan.md) (Assumptions table) and [`ia/README.md`](ia/README.md) (decision log).

## Known risks

[`docs/KNOWN_RISKS.md`](docs/KNOWN_RISKS.md) lists 14 risks that come from following the brief literally. For each one it covers the cause (quoting the brief), the location in the code, an exploit scenario, the severity, and what production would do instead.

| Severity | Risks |
|---|---|
| Critical, **fixed** | **R1:** the API trusted any secret sent by the client, so anyone could forge an admin token. Now the API only accepts its own `JWT_SECRET`. **R2:** the secret was meant to live in the browser bundle (`NEXT_PUBLIC_`). Now a server-side proxy adds it, and it appears 0 times in the bundle |
| High, accepted | Plain-text passwords (support must read them); tokens that never expire |
| Medium, accepted | Token in `localStorage`; `POST /load` without a token; technical detail in 500 responses; login reveals which users exist; credentials in the URL; no login rate limit |
| Low, accepted | Audit fields trusted from the client; delete via GET; CORS `*`; committed `.env` |

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `dquote>` prompt when using curl | zsh treats `!` (in `Admin123!`) as history expansion inside double quotes. Put the URL in single quotes or write `%21` |
| `Cannot find module '@nestjs/jwt'` (or another package) in tests | `node_modules` predates a dependency change. Run `npm ci` in that folder after pulling |
| Every request returns 401 `Invalid X-Jwt-Secret header` | `JWT_SECRET` differs between `.env` and `web/.env`, or a curl sent another value. Make them equal and restart the API and the Front |
| The API exits with `Missing required environment variables: JWT_SECRET` | `.env` is missing or incomplete. Restore it from `.env.example` |
| The Front shows `API unreachable at http://localhost:3000` (502) | The API is not running, or `API_URL` in `web/.env` is wrong |
| `port is already allocated` / `EADDRINUSE` | Something else is using 5432, 3000 or 3001. Stop it, or change `POSTGRES_PORT`/`PORT` and `API_URL` |
| `docker compose up` fails with `429 Too Many Requests` | Docker Hub's anonymous pull limit. Wait, or run `docker login` |
| A product you deleted is back | It comes from the CSV, and `npm run load` was run again (A4) |

## Use of AI

This project was built with Claude Code, under a plan → human review → commit workflow: nothing was committed without the author's review, and the author made every merge. The [`ia/`](ia/) folder documents it, as the brief requires:
- [`ia/README.md`](ia/README.md): tools, workflow, and the log of what was accepted, modified or discarded, and why;
- [`ia/prompts/`](ia/prompts/): every prompt, verbatim, with what the AI did and how it was verified;
- [`ia/planes/`](ia/planes/): the implementation plan, including the assumptions table.
