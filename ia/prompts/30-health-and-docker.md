# 30 – HU-E2: /health, e2e boot test and API container

## Prompts (verbatim)

> commit it so I can read it

> Lets continue with the extras, lets do the HU-E2 first

> commit it so I can test

## What the AI did

- Created `extras-health` from `main` (after PR #11). The user had not named the branch.
- **`GET /health`** (`@nestjs/terminus` 11.1.1, the Nest-11 line, CommonJS, runtime audit clean):
  - Returns `api` (up, uptime) and `database` (TypeORM ping, 1.5 s timeout).
  - **200** `{ status: "ok" }`, or **503** `{ status: "error", error: { database: { status: "down" } } }`. The 503 body is returned as Terminus builds it, not reshaped by the global error filter, so monitors can see which part is down.
  - Public, like `POST /load`: Docker's healthcheck must call it without a token or secret, and it exposes only up/down.
- **e2e test that boots the real app** (`api/test/app.e2e-spec.ts`). This closes the gap found during the R1 fix, when the API failed to start and no test noticed.
  - App-wide setup (CORS, `ValidationPipe`, error filter) moved to `src/app.setup.ts` (`configureApp`), used by both `main.ts` and the e2e test, so they cannot drift apart.
  - 6 tests against the docker-compose PostgreSQL: `/health`, the catalog, 401 with the error shape, the R1 header check, manager 403, required-field 400.
  - `npm run test:e2e` previously failed with "no tests found"; it now works.
- **API container** (`api/Dockerfile`, multi-stage `node:22-alpine`, runs as the `node` user) and an `api` service in `docker-compose.yml`:
  - under the **`app` profile**, so the README's `docker compose up -d` still starts only the database;
  - reads `.env`, uses `DB_HOST=db` inside the network, mounts `data/` read-only for `POST /load`;
  - **healthcheck** = `node -e "fetch('http://localhost:3000/health')…"`, so no curl or wget is needed in the image;
  - `depends_on` waits for `db` to be healthy.
- README: `/health` in the endpoint table, a "Health check and Docker" section, `npm run test:e2e`, and the new folders.

## Verification

- `npm test` 137/137, lint and build clean. `npm run test:e2e` **6/6** against the real database.
- **The e2e catches a boot failure:** with `JWT_SECRET` blanked out, it fails with "Missing required environment variables: JWT_SECRET".
- Local API: `/health` → 200; database stopped → 503 (`database: down`); database started again → 200 with no API restart. `main.ts` still applies CORS after the refactor.
- **Compose:**
  - The container became **healthy** (healthcheck exit 0), `/health` returned 200, and `POST /load` read the mounted CSV (120 → 106/1/13).
  - Stopping `db` made the container **unhealthy** and `/health` return 503; restarting `db` brought it back to **healthy**.
- **Sandbox note:** in this environment `docker build` cannot reach npm through the agent proxy (`npm ci` failed inside the build). To verify, the AI built a scratch copy of the Dockerfile with 3 extra lines that trust the proxy CA, using `--network host`. **The committed Dockerfile is unchanged**; on a normal machine `docker compose --profile app up -d --build` builds it directly.
