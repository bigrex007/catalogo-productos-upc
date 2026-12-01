# AI usage

This folder documents how AI was used during the assessment, as required by the brief.

## Tools

| Tool | Use |
|---|---|
| Claude Code (Anthropic) | Requirement analysis, CSV data audit, implementation plan, code generation per commit, review |

## Workflow

1. **Plan before code.** The brief, CSV, docker-compose and README were given to Claude Code, which was asked for a plan only (no code). It produced a requirements/data analysis and asked about the decisions that change the design. See `prompts/01-planning.md` and `planes/01-implementation-plan.md`.
2. **Human decisions.** I answered each open decision myself (see the log below). The plan was approved only after that.
3. **Implement commit by commit.** Each commit in the plan is implemented, built and verified before the next one.
4. **Human code review before every commit.** The AI only changes the working tree. I review each unit, approve it or ask for changes, and only then does the AI commit with the agreed message. I do all merges into `main` myself.
5. **Verification.** Generated code is tested (unit tests, curl, manual front checks) before it is proposed for review.

## Accepted / modified / discarded

| # | AI proposal | Outcome | Reason |
|---|---|---|---|
| 1 | Handle the spec's insecure requirements (plaintext-readable passwords, secret sent from the browser, non-expiring tokens, etc.) with non-breaking mitigations: API checks the received secret against its own, passwords encrypted with pgcrypto, error detail behind a flag | **Discarded** | I chose literal compliance with the acceptance criteria. The risks are documented in the project README instead, and will be discussed in the defense. |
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
| 16 | Assumption A1: a subcategory belongs to the category its code starts with (`LAC-LEC` → `LAC`), used to reject row 112 | **Accepted, with documentation required** | I asked that it be documented in case of discrepancies. It is marked `ASSUMPTION A1` in the validator, described in the plan's "Assumptions" table (why, where, and what happens if it is wrong), and will go into the project README. |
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

## Structure

```
ia/
  README.md     # this summary
  prompts/      # prompts used, with relevant excerpts of the answers
  planes/       # plans and designs generated
```
