# 31 – HU-E1: automated tests

## Prompt (verbatim)

> I merged it, create extras-tests from main

## What the AI did

- Created `extras-tests` from `main` (after PR #12).
- **Measured before adding anything.** `jest --coverage` gave 56% statements overall. The uncovered code was mostly wiring, the database layer and the CLI, which the e2e test exercises against a real database.
- **Mapped HU-E1's four criteria** (required fields, unique UPC, login, role permissions) to the existing tests. Required fields and role permissions were already fully covered. There were two real gaps:
  - **Login endpoint** (`src/auth` 61%, `src/auth/dto` 0%): `AuthService` was tested, but not `GET /auth/login` itself, nor its query validation or the `X-Jwt-Secret` checks at login.
  - **UPC transformer** (50%): the BIGINT ⇄ 12-digit conversion that keeps leading zeros had no direct test.
- **Added `src/auth/auth.controller.spec.ts`** (10 tests). It runs the controller over HTTP with the real `AuthService`, `JwtSecretValidator` and `ValidationPipe`, and an in-memory user store. It covers:
  - admin and manager tokens (verified HS256, with the role);
  - "User does not exist" and "Incorrect password";
  - a 400 per missing parameter, and a 400 for a repeated parameter;
  - 401 without, or with a wrong, `X-Jwt-Secret`;
  - an injected `role=admin` query parameter is ignored.
- **Added `src/common/transformers/upc.transformer.spec.ts`** (4 tests): padding on read, unchanged 12-digit values, `null` passed through, and the write path.
- **README "Tests" section:** the three commands (`npm test`, `npm run test:cov`, `npm run test:e2e`) and an **HU-E1 coverage table**, with each criterion mapped to its spec files and concrete examples. Every file named there was checked to exist.
- No coverage threshold or exclusions were added to inflate the percentage. The README states what is covered by unit tests and what by the e2e suite.

## Verification

- `npm test`: **150/150**, 18 suites. Lint is clean.
- Coverage after the change: `src/auth` 80%, `src/auth/dto` 100%, `src/common/transformers` 100%; 58% overall.
- `npm run test:cov` writes `api/coverage/`, which is git-ignored.
- `npm run test:e2e`: 6/6 against the real database.

> Commit it to test it
