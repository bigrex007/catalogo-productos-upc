# 11 – JWT guard (and tsconfig follow-up)

## Prompts (verbatim)

> does commit 1 affect in any way the previous initial load  *(the `@nestjs/typeorm` 11 downgrade)*

> go ahead and commit the three commits

> go ahead with unit 13, I added a small commit to fix tsconfig.json

> go ahead and commit the three commits but make sur the change from the plan is documented respectively

## What the AI did

- **Commit 1 question.**
  - The AI explained that `@nestjs/typeorm` is only the Nest integration layer. The load, the migrations and the CLI use `typeorm` 1.1.3, which did not change.
  - To prove it, the AI emptied the tables and loaded twice on v11: same numbers (106 / 1 / 13, then 0 new), and both migrations applied.
- **The user's tsconfig commit** (`6f85d7b`: `rootDir` plus `"ignoreDeprecations": "6.0"`).
  - The AI checked it before building on top. The project's TypeScript is 5.9.3, where `"6.0"` is invalid (`TS5103`), so `nest build` failed and Jest ran 0 tests.
  - The likely cause: the editor uses TypeScript 6, which deprecates `baseUrl` and no longer loads `@types/*` automatically.
  - Proposed fix:
    - remove the unused `baseUrl` (there are no `paths` aliases; every import is relative) and `ignoreDeprecations`;
    - add `"types": ["node", "jest"]`;
    - keep the user's `rootDir`.
  - Verified with both TypeScript 5.9.3 and TypeScript 6.0.3 (`tsc --noEmit`), plus build, lint, tests, load, and a login through the running app.
- **Unit 13: `JwtAuthGuard`.**
  - The token is read from `Authorization: Bearer` on GET, including `GET /products/:id/delete`, and from `body.token` on POST/PUT/PATCH/DELETE.
  - It is verified with the request's `X-Jwt-Secret`, `HS256` only.
  - The payload must carry a username and a known role. The verified payload is attached to `request.user`, and a `@CurrentUser()` decorator reads it.
  - Every failure is a 401 with a clear message (missing secret, missing token and where to send it, invalid token).
  - `AuthModule` exports the guard for the products and categories modules.
- **Design change from the plan (approved; documented in the plan, in code comments and in `ia/README.md` #23).** The plan said product DTOs would declare `token`. Instead, the global `ValidationPipe` (`whitelist: true`) already strips any undeclared field after the guard has read it, so `token` never reaches the service or the database. The DTOs stay limited to product fields.

## Verification

- 9 new guard tests (55 tests in total):
  - a valid Bearer token on GET;
  - a token in the body on POST;
  - a missing token on GET;
  - a PUT whose token is only in the header;
  - a missing secret;
  - a token signed with another secret, a malformed token, an unknown role, and an unsigned `alg: none` token.
- The guard is applied to real routes in unit 15 (categories), where it will be checked end-to-end with curl.
