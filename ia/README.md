# AI usage

This folder documents how AI was used during the assessment, as the brief requires:
- the tools used;
- the prompts, plans and relevant excerpts of the conversation;
- what was accepted, modified or discarded from the AI's output, and why.

## Summary

The whole project was built with **Claude Code** (Anthropic), working as a pair: the AI proposed, implemented and verified, and **I decided, reviewed every change before it was committed, and made every merge**.

| | |
|---|---|
| Commits on `main` before this wrap-up | 75, in Conventional Commits (23 `feat`, 7 `fix`, 4 `test`, 4 `chore`, 36 `docs`, plus the initial commit) |
| Pull requests | 13, one branch per phase or user story, each reviewed and merged by me |
| Prompt logs | 31 files in `prompts/` |
| Logged decisions | 35: **22 accepted**, **7 modified**, **6 discarded** |
| Automated tests | 150 Jest unit/integration tests and 6 e2e tests against PostgreSQL. During development, also 77 Playwright browser checks of the Front, not committed (see `prompts/23`–`28`) |

## Tools

| Tool | Use |
|---|---|
| Claude Code (Anthropic) | Requirement analysis, CSV data audit, implementation plan, code generation per commit, verification (tests, curl, Playwright), documentation |
| Playwright (driven by the AI) | Browser checks of every Front screen against the real API |
| Bundled Next.js 16 docs (`web/node_modules/next/dist/docs`) | Read by the AI before writing Next.js code, as `web/AGENTS.md` requires, because Next.js 16 differs from its training data |

## Workflow

1. **Plan before code.** The AI read the brief and the data, audited the CSV row by row, and asked the four questions that change the design (security stance, dirty data, ORM, language). I answered them, and only then was the plan approved (`planes/01-implementation-plan.md`).
2. **Rules for every session.** `CLAUDE.md` at the root of the repository holds the mandatory stack, the `ia/` requirements, the commit-message rules and the review workflow.
3. **One unit at a time.** For each planned commit the AI:
   - changes the working tree only;
   - verifies the change (lint, build, unit tests, curl against the real API, Playwright for the Front);
   - presents the files, the reasoning, the evidence and the proposed commit message;
   - stops.
4. **Human review before every commit.** I approve, ask for changes, or ask for explanations. The AI commits only after explicit approval, and never rewrites pushed history without it.
5. **Branch per phase, PR per branch.** I create or name each branch, open the PR and merge into `main`. The AI never merges.
6. **Logged as we go.** Every prompt that drove work is recorded verbatim in `prompts/`, and every decision gets a row in the table below.

## Where my review changed the result

The AI's first proposal was not always the one that shipped. These are the main changes my reviews made:

- **Security stance.** The AI recommended non-breaking mitigations; I chose literal compliance with the brief (#1). After the AI wrote the risk register (#27) at my request, I decided the two Critical risks were not acceptable and had them fixed in a way that still keeps the brief's contract (#28). I then asked for a regression check before approving (#29).
- **Data handling.** I chose strict rejection of dirty CSV rows over the AI's "normalize and reject" (#2). I discarded invented category names (#17), and I required assumption A1 to be documented wherever it could cause a discrepancy (#16).
- **Process.** I required review before any commit, after the AI committed the first two units directly (#9). I required concrete commit messages, so pushed commits were reworded (#10). I chose one branch per phase (#11) and the `CLAUDE.md` rules (#13).
- **Explanations before deciding.** I asked for detailed explanations of the table merge (#15) and assumptions A4, A5, A6 and A7 (#19, #20, #25, #26) before accepting them. For A7 I declined the AI's optional fix.
- **My own changes reviewed by the AI.** My `tsconfig.json` commit broke the build on the project's TypeScript version. The AI found it and proposed a fix that works on TypeScript 5.9 and 6 (#22).
- **Next.js issue reported by me.** I sent a screenshot of a Next.js dev-overlay warning. Investigating it led to a real build failure the old layout had been hiding (#33).

## What verification caught

The AI verified every unit before proposing it. These are real defects found that way, all fixed before commit:

| Found by | Defect |
|---|---|
| Unit tests | CRLF line endings left a `\r` in stored raw CSV lines |
| Unit tests | `@nestjs/jwt` and `@nestjs/typeorm` 12 are ESM-only, which Jest cannot load (#21) |
| Lint | React rule: `setState` inside an effect for the session; rewritten with `useSyncExternalStore` (#30) |
| curl | Duplicate validation messages (class-validator runs decorators bottom-up) |
| curl | `/products/abc` answered "got null" (a global pipe converted the id first) |
| curl | `PATCH /products/:id` was not registered (two verbs on one Nest method); a route-wiring test was added |
| curl | Error responses echoed the login URL, including the password (#29) |
| Running the app | The API would not start after `JWT_SECRET` became required, and no test noticed. An e2e boot test was added later (#35) |
| Build check | Every second `nest build` left `dist/` empty (build info outside `dist/` after `rootDir` was added) |
| Playwright | Next.js 16 kept hidden pages mounted, so "New product" reopened with the old draft (#31) |
| Build after a fix | `useParams()` outside `<Suspense>` broke `next build` once pages were rendered on the server (#33) |
| Verified exploit | A forged admin token created a product (R1), and an anonymous `POST /load` reset the admin password (R6). R1 was fixed (#28) |

The AI's own test mistakes are logged too: wrong Playwright selectors, a test that read a stale alert, and a probe that ran on the unfixed file. Each was diagnosed before any conclusion was drawn (`prompts/23`, `25`, `26`).

## Limits of what was verified

- **Adminer** (the optional DB client) could not run in the AI's sandbox, where IPv6 is disabled. It comes unchanged from the brief's `docker-compose.yml`.
- **The API Docker image** could only be built in the sandbox with a scratch copy of the Dockerfile that trusts the sandbox's proxy certificate. The committed Dockerfile is unchanged and builds normally elsewhere.
- **Docker Hub rate limits** in the sandbox were worked around with Google's mirror of the official images. No project file depends on this.
- **The Playwright scripts** were working files and are not part of the repository; their results are logged per unit.

## Accepted / modified / discarded

| # | AI proposal | Outcome | Reason |
|---|---|---|---|
| 1 | Handle the spec's insecure requirements (plaintext-readable passwords, secret sent from the browser, non-expiring tokens, etc.) with non-breaking mitigations: API checks the received secret against its own, passwords encrypted with pgcrypto, error detail behind a flag | **Discarded** | I chose literal compliance with the acceptance criteria. The risks are documented instead (later collected in `docs/KNOWN_RISKS.md`, see #27) and discussed in the defense. Partly revisited in #28. |
| 2 | CSV strategy "raw + normalize + reject" (trim, uppercase, infer category from subcategory) | **Modified** | I chose **strict reject**: every row is kept verbatim in a raw table, but only fully valid rows enter the catalog, each rejection with a stored reason. No guessing of business data. |
| 3 | Prisma as ORM | **Discarded** | I chose TypeORM (decorator style idiomatic in NestJS, explicit migrations). |
| 4 | Spanish docs/commits | **Discarded** | Everything in English. |
| 5 | CSV audit: 120 rows, 18 anomalies identified row by row; expected result 106 products / 5 categories / 17 subcategories / 13 rejected / 1 duplicate | **Accepted** | Verified against the file; used as the acceptance target for the load. |
| 6 | Store UPC as BIGINT and zero-pad to 12 digits on output (keeps `010433218194` correct) | **Accepted** | Meets the "numeric field" note without losing leading zeros. |
| 7 | Delete is `GET /products/:id/delete`; since a browser GET can't carry a body, its token is read from `Authorization: Bearer` | **Accepted** | Resolves a contradiction in the brief; documented as an assumption. |
| 8 | Commit plan of ~33 Conventional Commits, mandatory stories first, extras last | **Accepted** | |
| 9 | AI committed the first two units directly | **Modified** | I required code review before any commit; the commits were soft-reset, reviewed and recommitted. |
| 10 | First commit messages were short and generic (`chore: add docker-compose, env files and source CSV`) | **Modified** | I asked for messages that say concretely what was done, like the brief's examples. The two pushed commits were reworded (content unchanged) and every planned message was rewritten. |
| 11 | Commit directly on the AI's own working branch | **Modified** | I create one branch per phase (`initialize-project`, `project-api-scaffolding`, …), open the PRs and merge into `main` myself. |
| 12 | Scaffold with the latest NestJS CLI (v12: ESM-only, Vitest) | **Discarded** | The AI flagged that HU-E1 asks for Jest and that Jest on ESM is experimental. I chose NestJS 11 (still maintained, CommonJS, Jest by default). |
| 13 | `CLAUDE.md` at the repository root with the assessment rules (stack, `ia/`, commits, review workflow) | **Accepted** | I asked for it so every AI session follows the same rules. |
| 14 | One branch per user story (`database-schema`, `initial-load`, `auth-jwt`, …), each created from the previous one | **Accepted** | Keeps every PR focused on one story and reviewable. |
| 15 | Merge the planned `load_rejections` table into `csv_raw_rows` (`status` + `rejection_reasons` columns) | **Accepted** | I asked for a detailed explanation first. A rejection is always one raw row, so a separate table only adds a join, and `status` also records duplicates, which the 3-table design lost. |
| 16 | Assumption A1: a subcategory belongs to the category its code starts with (`LAC-LEC` → `LAC`), used to reject row 112 | **Accepted, with documentation required** | I asked that it be documented in case of discrepancies. It is marked `ASSUMPTION A1` in the validator, described in the plan's "Assumptions" table (why, where, and what happens if it is wrong), and in the project README. |
| 17 | A2: invented display names for categories and subcategories (`BEB` → Beverages, `LAC-QUE` → Cheese, …) | **Discarded** | The CSV has no names, so the code is used as the name. Nothing is invented. |
| 18 | A3: duplicates in the file are resolved by "first occurrence wins" (row 101 rejected in favor of Id 9) | **Accepted** | |
| 19 | A4: a reload never overwrites products already in the catalog | **Accepted** | Kept as is; I asked for a detailed explanation. |
| 20 | A5: every load resets the two documented users' password and role, so the README credentials always work | **Accepted** | I asked for a detailed explanation first (scenarios: manual password change, role change, reinstall). Products keep A4 (never overwritten), while the two users are fixed setup data. |
| 21 | Use the latest `@nestjs/jwt` / `@nestjs/typeorm` (v12) | **Discarded** (by the AI, after tests failed) | Both are ESM-only and Jest (CommonJS) cannot load them. Switched to the Nest 11 versions, consistent with decision #12 (NestJS 11 + Jest). |
| 22 | My tsconfig commit added `"ignoreDeprecations": "6.0"` | **Modified** | I approved the AI's follow-up fix. The project's TypeScript is 5.9.3, where that value breaks the build and the tests. Proposed instead: remove the unused `baseUrl`, add `"types": ["node", "jest"]` and keep `rootDir`. Works on TypeScript 5.9 and 6. |
| 23 | Strip `token` from product bodies with the global `ValidationPipe` (`whitelist`) instead of declaring it in the DTOs, as the plan said | **Accepted** (change from the plan) | The guard reads it first. The DTOs only describe product fields. I asked for the change to be documented: it is in the plan (auth flow, marked "Revised in unit 13"), in comments in `main.ts` and `jwt-auth.guard.ts`, and in `ia/prompts/11-jwt-guard.md`. |
| 24 | Test both guards over HTTP with a test-only controller wired like the products controller (supertest) | **Accepted** | It lets the auth rules (401 before 403, roles, token stripping) be tested now, before the products endpoints exist. |
| 25 | A6: on create, store the audit fields exactly as the client sends them (HU-02 #7), defaulting missing ones to now and the token user | **Accepted** | I asked for a detailed explanation (normal use, minimal API call, a client misreporting). It follows the brief literally; the audit-trust risk goes in the README. |
| 26 | A7: accept gaps in product ids (reloads consume sequence values). The AI also offered a small `fix(load)` that only inserts missing UPCs, so reloads stop consuming ids. | **Accepted as is; the fix was discarded** | Ids stay unique and the business key is `upcCode`. Documented as cosmetic. |
| 27 | Collect the scattered risk notes into a "Known risks" table in the plan | **Modified** | I asked for a dedicated file with detailed explanations (why each risk happens, severity). It became `docs/KNOWN_RISKS.md` with 14 risks. The two most serious ones were verified against the running API first. |
| 28 | Fix R1+R2 by keeping the `X-Jwt-Secret` header but hiding the secret: the API validates it against its own `JWT_SECRET`, and a Next.js server-side proxy adds it | **Accepted** (this reverses part of decision #1) | After reading the risk register, I decided the two Critical risks were not acceptable. The AI showed they must be fixed together. This option keeps the brief's header contract, while dropping the header would break HU-03 #1. |
| 29 | Strip the query string from error `path` so a failed login never echoes the password | **Accepted** | Found while verifying the R1 fix. Before committing, I asked for a thorough regression check (42/42 end-to-end checks; baseline 40/42, differing only in the two intended R1 changes). |
| 30 | Read `localStorage` in `useEffect` + `setState` for the session | **Modified** (the AI, after a lint failure) | The React lint rule flags this as cascading renders. It was rewritten with `useSyncExternalStore`, which also handles the not-yet-hydrated state and tab sync. |
| 31 | Keep Next.js 16's default `cacheComponents`, and key the new/edit forms on `useRouter().bfcacheId` | **Accepted** | With `cacheComponents`, Next keeps up to 3 visited pages mounted but hidden (React `<Activity>`). The AI proved a real bug: re-opening "New product" showed the previous draft. Keying on `bfcacheId` (per the bundled docs) gives a fresh form on each navigation, while back/forward still restores it. Alternative: turn `cacheComponents` off. |
| 32 | Deliver HU-E3 (dependent category → subcategory with selection reset) inside unit 26 instead of a separate commit | **Accepted** | HU-02 #6 already needs it. A separate E3 commit would mean first building something worse on purpose. |
| 33 | Fix the Next.js "instant navigation" insight by always rendering the protected layout's children (not by `export const instant = false`) | **Accepted** | The layout was dropping every protected page from the server shell. Rendering them also exposed a real `next build` failure (`useParams` outside `<Suspense>`), now fixed. |
| 34 | Put the containerized API under a compose **profile** (`app`) instead of always starting it | **Accepted** (approved with the commit) | Keeps the README's `docker compose up -d` (database only) and the local `npm run start:dev` workflow unchanged, with no port clash on 3000. |
| 35 | Add an e2e test that boots the real `AppModule`, sharing setup with `main.ts` (`configureApp`) | **Accepted** (approved with the commit) | Closes the gap from the R1 fix (a startup failure no test caught) and makes `npm run test:e2e` meaningful. |

## Prompt index

| File | Topic |
|---|---|
| [`01-planning.md`](prompts/01-planning.md) | Brief analysis, CSV audit, 4 design questions, implementation plan |
| [`02-review-workflow-and-commits.md`](prompts/02-review-workflow-and-commits.md) | Review before commit, commit-message rules, branch per phase |
| [`03-claude-md-and-api-scaffold.md`](prompts/03-claude-md-and-api-scaffold.md) | `CLAUDE.md`, NestJS 11 vs 12 (Jest), API scaffold |
| [`05-database-schema.md`](prompts/05-database-schema.md) | Entities and migrations; 2-table vs 3-table load audit |
| [`06-initial-load-validation.md`](prompts/06-initial-load-validation.md) | CSV reader, strict validator, assumption A1 |
| [`07-load-service.md`](prompts/07-load-service.md) | Idempotent load service; A2 discarded, A3/A4 |
| [`08-load-entry-points.md`](prompts/08-load-entry-points.md) | `npm run load` and `POST /load`; A4 explained |
| [`09-initial-users.md`](prompts/09-initial-users.md) | Test users; A5 explained |
| [`10-auth-login.md`](prompts/10-auth-login.md) | `GET /auth/login`; Nest 11 packages for Jest |
| [`11-jwt-guard.md`](prompts/11-jwt-guard.md) | JWT guard; the user's tsconfig commit and its follow-up |
| [`12-roles-guard.md`](prompts/12-roles-guard.md) | Roles guard; build-info bug; how to test locally |
| [`13-categories-endpoints.md`](prompts/13-categories-endpoints.md) | Categories endpoints; `npm ci` and zsh `!` troubleshooting |
| [`14-products-queries.md`](prompts/14-products-queries.md) | Product list/detail; `:id` validation |
| [`15-products-create.md`](prompts/15-products-create.md) | `POST /products`; A6 and A7 explained |
| [`16-products-update.md`](prompts/16-products-update.md) | PUT/PATCH; PATCH routing bug |
| [`17-products-delete.md`](prompts/17-products-delete.md) | `GET /products/:id/delete` |
| [`18-exception-filter.md`](prompts/18-exception-filter.md) | Global error filter (HU-02 #10) |
| [`19-known-risks.md`](prompts/19-known-risks.md) | `docs/KNOWN_RISKS.md`: 14 risks, two verified exploits |
| [`20-fix-critical-jwt-risks.md`](prompts/20-fix-critical-jwt-risks.md) | Fixing R1/R2; regression check (42/42) |
| [`21-web-scaffold.md`](prompts/21-web-scaffold.md) | Next.js 16 scaffold |
| [`22-web-api-proxy-and-auth.md`](prompts/22-web-api-proxy-and-auth.md) | Server-side proxy (R2 fix), API client, auth context |
| [`23-web-login-logout.md`](prompts/23-web-login-logout.md) | Login and logout |
| [`24-web-products-table.md`](prompts/24-web-products-table.md) | Products table by role |
| [`25-web-product-detail.md`](prompts/25-web-product-detail.md) | Product detail; access instructions |
| [`26-web-product-form.md`](prompts/26-web-product-form.md) | Create/edit form; Next.js page preservation bug; HU-E3 |
| [`27-instant-navigation-fix.md`](prompts/27-instant-navigation-fix.md) | Next.js instant-navigation insight; Suspense build error |
| [`28-web-delete-confirmation.md`](prompts/28-web-delete-confirmation.md) | Delete with confirmation |
| [`29-readme.md`](prompts/29-readme.md) | Project README, verified from a fresh clone |
| [`30-health-and-docker.md`](prompts/30-health-and-docker.md) | HU-E2: `/health`, e2e boot test, API container |
| [`31-hu-e1-tests.md`](prompts/31-hu-e1-tests.md) | HU-E1: coverage analysis and added tests |
| [`32-ia-wrap-up.md`](prompts/32-ia-wrap-up.md) | This summary |

## Structure

```
ia/
  README.md     # this summary
  prompts/      # prompts used, verbatim, with what the AI did and how it was verified
  planes/       # the implementation plan (with the assumptions table)
```
