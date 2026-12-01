# 20 – Fixing the critical JWT risks (R1, R2)

## Prompts (verbatim)

> go ahead and commit both

> I merged it, I would like to fix
> R1	The API trusts the JWT secret sent by the client	§7, HU-03 #1	Critical
> R2	The JWT secret is public in the Front bundle	§7, HU-03 notes	Critical

> can you do it in a. new branch called fixing-critical-jwt-riks
> scan you do it in a. new branch called fixing-critical-jwt-risks

## Question asked by the AI and my answer

The AI pointed out two things. First, HU-03 #1 requires the very behavior that causes R1 and R2. Second, the two risks only make sense fixed together: fixing only R1 leaves the secret readable in the bundle, and fixing only R2 leaves the API accepting any caller-chosen secret.

| Options | Answer |
|---|---|
| **Keep the header, hide the secret** (recommended): the API validates `X-Jwt-Secret` against its own `JWT_SECRET` (R1), and Next.js route handlers add the header server-side (R2) / Only validate the header (R1 only; the secret stays public) / Drop the header entirely (cleanest, but breaks HU-03 #1) | **Keep the header, hide the secret** |

## What the AI did

- Created the branch from `main` (after PR #7), then renamed it twice to the name the user gave.
- **R1 (API):**
  - `JWT_SECRET` is now in `.env` and `.env.example`: 64 random hex characters, required at startup and at least 32 characters long. `.env.example` is identical to `.env`, because the brief's original README tells evaluators to run `cp .env.example .env`; a placeholder there would break startup.
  - New `JwtSecretValidator` compares the header with the configured secret in constant time: 401 "Missing X-Jwt-Secret header" or "Invalid X-Jwt-Secret header".
  - Login and `JwtAuthGuard` sign and verify only with the configured secret.
- **Bug found while verifying:** the API would not start. The TypeORM options builder (used by `DatabaseModule` and the migrations CLI) ran the full env validation, which now required `JWT_SECRET`, but it was only given the database variables.
  - Fix: separate `validateDatabaseEnv` and `validateEnv`, so the database layer does not depend on the JWT secret.
  - The unit tests did not catch this because none of them boots the real `AppModule`. This is a gap to cover (for example with `/health` in HU-E2).
- **Found while verifying:** error responses echoed the full URL, so a failed login returned `...&password=...` in `path`. The filter now reports the path without the query string, in a separate `fix(api)` commit.
- **R2:** designed for the Front phase. The browser calls Next.js route handlers that add `X-Jwt-Secret` from a server-only `JWT_SECRET`. The plan's front layout and unit 22 were updated.
- `docs/KNOWN_RISKS.md` now has a Status column (R1 Fixed, R2 Fix designed, the rest Accepted) and the fix details. R9 and R13 were updated.

## Verification

- 137 tests:
  - the guard rejects a mismatched header, and a token forged with a caller-chosen secret even when the header matches it;
  - the HTTP integration test replays the R1 attack → 401;
  - env validation;
  - error paths never contain the query string.
- curl against the real API:
  - the exact R1 attack that returned **201** before → **401** "Invalid X-Jwt-Secret header", and no product was created;
  - login with the old `my-secret` → 401; without the header → 401; with the configured secret → token;
  - `GET /products` → 200; a valid token with a wrong header → 401;
  - `POST /load` is still public (R6); migrations and `npm run load` still work;
  - a failed login's error `path` is `/auth/login`.
- The app refuses to start without `JWT_SECRET` ("Missing required environment variables: JWT_SECRET").

## Regression check (requested)

> can you do a thorough check that this didn't break anything critical for API functionality

The AI ran a clean-room check before committing:
1. **Diff review.** Only the intended source changed: the secret check at the two places that read the header, the new provider, and database-only env validation. Everything else is tests and docs.
2. **Fresh install.** A copy of the working tree with `npm ci` from the lockfile: lint clean, build OK, 16 suites / 137 tests pass.
3. **Empty PostgreSQL 16 on a separate port:**
   - `migration:show`, `run`, `revert`, `run` all work, and the migration CLI no longer depends on `JWT_SECRET`.
   - `npm run load` twice: 106/1/13, then 0 new.
   - With the schema dropped again, starting the API created all 7 tables by itself (`migrationsRun`).
4. **A 42-check automated end-to-end matrix** over HTTP: the load and its idempotency; login success and every error; the token content; categories; product list, detail, create, PUT, PATCH and delete with every 400/401/403/404/409; the R1 attack; the error shape; the CORS preflight. Result: **42/42 passed**.
5. **Baseline control.** The same 42 checks against `main` before the change: **40/42**. The only failures were the two intended changes: a wrong `X-Jwt-Secret` was accepted (200), and the forged admin token created a product (201). Nothing else changed behavior.

> go ahead and commit the four commits
