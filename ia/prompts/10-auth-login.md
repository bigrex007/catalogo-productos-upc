# 10 – Authentication: GET /auth/login

## Prompts (verbatim)

> how do I check it inserts 0, i see it reinserted everthing when running npm run load twice

> *(pasted the output of two `npm ci && npm run load` runs on the user's Mac)*

> It's working, lets move into the next phase with branch auth-jwt

## What the AI did

- **Re-insert question.**
  - The AI ran the load a third time on an already-loaded database: the counts before and after were identical.
  - It explained that every run re-classifies the whole file, so the summary lines look the same. The fields that show database changes are "0 new products", "Raw rows stored: 0" and the unchanged totals.
  - The user's own output confirmed this. Run #2 reported 0 new products and 0 raw rows.
  - The AI offered to make the CLI output clearer. The user did not take it up.
- **Unit 12.** Created `auth-jwt` from `main` (after PR #5).
  - `AuthModule` with `GET /auth/login?username&password`.
  - The `X-Jwt-Secret` header is required: without it the API returns 401.
  - The token is HS256, signed with the received secret, with payload `{ sub, username, role }` and no `exp`.
  - Distinct 401 messages: "User does not exist" and "Incorrect password".
  - A global `ValidationPipe` (`whitelist`, `transform`, `stopAtFirstError`) returns 400s listing each invalid field once.
- **Problem found by the tests.**
  - `@nestjs/jwt` 12 and `@nestjs/typeorm` 12 are ESM-only. Node 22 loads them at runtime, but Jest (CommonJS) cannot. Any test of a service that uses `@InjectRepository` would fail.
  - Both were switched to their Nest 11 versions (`@nestjs/jwt` 11.0.2, `@nestjs/typeorm` 11.0.3, which still supports TypeORM 1.x). This is consistent with the earlier NestJS 11 + Jest decision.
  - The `@nestjs/typeorm` change fixes a dependency added in an earlier branch, so it gets its own `fix(api)` commit.
- **Validation refined during testing.** A missing password first produced the same message twice. The AI found that class-validator runs decorators bottom-up, reordered them, and enabled `stopAtFirstError`.

## Verification

- 4 Jest tests for `AuthService` (46 tests in total):
  - The token header is `HS256`, and the role is in the payload, with no `exp`.
  - The token does not verify with another secret.
  - Both 401 messages are covered.
- curl against the real database:
  - admin login → 200 with a token; manager login → 200.
  - Unknown user → 401 "User does not exist"; wrong password → 401 "Incorrect password".
  - Missing password → 400 `["password is required"]`; no query parameters → 400 with both messages; a repeated parameter → 400.
  - No `X-Jwt-Secret` → 401 "Missing X-Jwt-Secret header".
  - An extra `role=admin` query parameter is ignored.
  - CORS preflight allows `x-jwt-secret` with `Access-Control-Allow-Origin: *`.
- `npm run load` still works on `@nestjs/typeorm` 11.
