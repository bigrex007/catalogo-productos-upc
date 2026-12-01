# 13 – Read-only categories endpoints

## Prompts (verbatim)

> *(after pulling auth-jwt)* when running tests ... Cannot find module '@nestjs/jwt' from 'auth/guards/jwt-auth.guard.spec.ts' ... Tests: 3 failed, 5 passed

> I got this when trying to log in ... `curl -s -H "X-Jwt-Secret: my-secret" "http://localhost:3000/auth/login?username=admin@prueba.local&password=Admin123!"` → `dquote>`

> I merged it, create products-api from main

> go ahead and comit

## What the AI did

- **Failing tests on the user's Mac.**
  - The AI cloned `auth-jwt` fresh and ran `npm ci && npm test`: 67/67 passed.
  - Diagnosis: the local `node_modules` predated the new `@nestjs/jwt` dependency. Only the 3 suites importing it failed. Fix: `npm ci` after pulling dependency changes. This will be noted in the README.
- **`dquote>` in curl.**
  - zsh expands `!` inside double quotes, so `Admin123!` left the command open.
  - Fix: use single quotes, or encode `!` as `%21`. The README examples will use single quotes.
- **Unit 15.** Created `products-api` from `main` (after PR #6).
  - `CategoriesModule` with `GET /categories` and `GET /categories/:categoryCode/subcategories`.
  - Read-only, ordered by code, open to admin and manager.
  - 404 "Category X does not exist" for an unknown category.
  - First real use of `JwtAuthGuard` + `RolesGuard`.

## Verification

- 3 new service tests (70 tests in total).
- curl against the loaded database:
  - The manager token gets 200 with the 5 categories and the 3 LAC subcategories.
  - Unknown category → 404.
  - 401 for: no token, an invalid token, a token signed with another secret, and a missing `X-Jwt-Secret`.
