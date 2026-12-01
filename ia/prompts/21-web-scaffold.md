# 21 – Next.js scaffold

## Prompt (verbatim)

> I merged it, create web-frontend from main

## What the AI did

- Created `web-frontend` from `main` (after PR #8).
- Checked versions first: Next.js 16.4.6 is the latest (released 2026-11-09). It requires Node ≥ 20.9, which matches the brief's Node 20/22.
- Generated `web/` with `create-next-app@16.4.6`: TypeScript, App Router, `src/`, Tailwind, ESLint, npm. It used `--no-agent-feedback` and `NEXT_TELEMETRY_DISABLED=1`, so nothing was sent out.
- Trimmed the scaffold:
  - `dev` and `start` run on **port 3001** (brief §2);
  - removed the boilerplate page and SVGs;
  - title "UPC Product Catalog";
  - **removed the Google Fonts (Geist)**: `next/font/google` downloads fonts at build time, which would make `npm run build` depend on network access. A system font stack is used instead;
  - a short `web/README.md` pointing to the root README.
- `web/AGENTS.md` was created by `next dev` despite `--no-agents-md`. Its own text says `next dev` re-creates it, so it is committed to keep the tree clean. It tells agents to read the bundled Next.js 16 docs (`node_modules/next/dist/docs/`) before writing code. The AI will follow that for the route handlers in unit 22.
- Kept the generator's defaults `cacheComponents` and `partialPrefetching` for now. They will be checked against the bundled docs when dynamic route handlers are added.

## Verification

- `npm run lint` is clean.
- `npm run build` statically prerenders `/`.
- `npm run dev` serves `http://localhost:3001` with the title "UPC Product Catalog".

> go ahead and commit both
