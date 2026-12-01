# 29 – Project README

## Prompt (verbatim)

> I merged it, create docs-readme from main

## What the AI did

- Created `docs-readme` from `main` (after PR #10).
- Wrote `README.md` covering everything in brief §10:
  - steps to start the database, API and Front;
  - how to run the initial load (and what it produces);
  - environment variables (the committed `.env` files, and why `JWT_SECRET` must match);
  - test credentials and a login example, both through the Front proxy and directly against the API with the header;
  - a section of assumptions and decisions.
- Added what an evaluator is likely to need:
  - requirements, including the Node minimums that come from TypeORM 1.x and Next.js 16;
  - the endpoint table, with token placement and roles;
  - the product and error shapes;
  - test commands and coverage;
  - the project structure and data model;
  - a summary of the risks, with a link to `docs/KNOWN_RISKS.md`;
  - a troubleshooting table taken from problems actually hit during development (zsh `!`, a stale `node_modules`, the JWT_SECRET mismatch, the 502 when the API is down, ports, the Docker Hub rate limit, a deleted product returning after a reload);
  - the use of AI and links into `ia/`.
- Assumptions A1–A7 and the other decisions are written as accepted by the user, with links to the plan and the decision log for the full reasoning.

## Verification: the README was followed literally from a fresh clone

The database was wiped first (`docker compose down -v`), then the steps were run from a clone of `main` with the new README:

- `docker compose up -d` → `db` (healthy).
- In `api/`: `npm ci`, then `npm run load` → 120 read / 106 loaded / 1 duplicate / 13 rejected, 5 categories, 17 subcategories, both users. Again → 0 new, 0 raw rows.
- `npm run start:dev` starts. In `web/`: `npm ci`, then `npm run dev` → `/login` 200.
- Every curl example in the README works as written: login through the proxy, login against the API with `JWT_SECRET` from `.env`, the Bearer request.
- `/products/2` matches the documented product shape; `/products/999` matches the documented error shape.
- The rejected-rows `psql` query returns 14 rows (13 rejected and 1 duplicate). `POST /load` without a token → 200. `.env.example` is identical to `.env`.
- Tests: 137/137, and lint is clean. In `web/`, lint is clean and `next build` succeeds.
- Production: `npm run build` + `start:prod` (API) and `npm run build` + `npm run start` (Front) work; login through the proxy returns a token.
- **Not verifiable here: Adminer.** The container exits in this sandbox because IPv6 is disabled (`Failed to listen on :::8080`). This is an environment limitation; the service comes unchanged from the brief's `docker-compose.yml`, and the README section is taken from the brief's own README.

> commit it so I can read it
