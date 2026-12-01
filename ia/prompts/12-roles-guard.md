# 12 – Roles guard and local testing

## Prompts (verbatim)

> go ahead and commit the three commits but make sur the change from the plan is documented respectively

> go ahead with unit 14 and also inform me how I can test these new features locally

> go ahead and commit the three commits

## What the AI did

- **Documented the approved plan change.** `token` is not declared in the DTOs; the `ValidationPipe` strips it. This is recorded in the plan (marked "Revised in unit 13"), in comments in `main.ts` and `jwt-auth.guard.ts`, and in `ia/README.md` #23.
- **Unit 14:**
  - `@Roles(...)` decorator.
  - `RolesGuard`: returns 403 "Role manager is not allowed to perform this action". Routes without `@Roles` stay open to both roles (queries). It runs after `JwtAuthGuard`, so 401 always comes before 403.
- **Testing the guards before any product endpoint exists.** The AI added an HTTP integration test (`guards.integration.spec.ts`). It uses a test-only controller wired exactly like the products controller will be (`@UseGuards(JwtAuthGuard, RolesGuard)`, `@Roles('admin')` on POST) and drives it with supertest:
  - 401 without a token, without `X-Jwt-Secret`, or with a token signed with another secret, and 401 before 403;
  - 200 for a manager GET;
  - 403 for a manager POST;
  - 201 for an admin POST, where the handler receives the body without `token`.
- **Bug found while verifying.** A build check showed no `dist/` folder. Cause: since `rootDir` was added (user's commit `6f85d7b`), TypeScript writes its incremental build info outside `dist/`. `nest build` deletes `dist/`, then sees nothing changed and emits nothing. Every second `npm run build` left an empty `dist/`.
  - Fix: `tsBuildInfoFile` now points inside `dist/` (`tsconfig.build.json`), so deleting `dist/` also resets the cache.
  - Verified: three consecutive builds, and `npm run start:dev` compiling with "Found 0 errors" and serving login.

## Verification

- 67 Jest tests in total: 5 new for `RolesGuard` and 7 HTTP integration tests.
- Lint and build pass, the build is repeatable, and `start:dev` works.
