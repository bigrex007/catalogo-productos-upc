# 03 – CLAUDE.md and API scaffold

## Prompt (verbatim, abridged quote of the brief)

> Now I created project-api-scaffolding for the next parts, remember to follow the rules
> 1. Stack obligatorio y no negociable (NestJS, Next.js, PostgreSQL con el docker-compose.yml entregado, repositorio público)
> 2. Carpeta ia/ en la raíz del repositorio (herramientas, prompts, planes, qué aceptaste/modificaste/descartaste)
> 3. Historial de commits incremental (Conventional Commits, mensajes claros)
>
> if possible create a CLAUDE.md file that specifies this to make sure it gets followed every time. We can now move to
> 3. `chore(api): scaffold NestJS application`

## What the AI did

- Wrote `CLAUDE.md` at the root, covering:
  - the mandatory stack;
  - the `ia/` folder contents, and that it is kept up to date with each prompt;
  - commit message rules, with examples;
  - the review workflow (no commit without approval; the user opens PRs and merges);
  - the decisions already taken.
- Generated the API with the latest NestJS CLI (v12), then inspected the result before going further. It found an ESM-only project that uses Vitest, while HU-E1 asks for "Pruebas con Jest".

## Question asked by the AI and my answer

| Question | Options | Answer |
|---|---|---|
| Nest v12 generates ESM + Vitest; HU-E1 asks for Jest. Which version? | NestJS 11 + Jest (recommended; 11.2.12 released 2026-11-25) / NestJS 12 + Vitest / NestJS 12 + Jest on ESM | **NestJS 11 + Jest** |

## Result

- `api/` regenerated with `@nestjs/cli@11.0.24` (`@nestjs/core` 11.2.12).
- Sample `AppController`/`AppService` and their tests removed.
- `strict` TypeScript turned on. `strictPropertyInitialization` is off for decorator-based DTOs and entities.
- CORS set to `*`, as the brief requires.
- `npm test` passes with no tests yet (`--passWithNoTests`).
- Verified: `npm run build`, `npm run lint`, `npm test`, and the server starting on port 3000 with `Access-Control-Allow-Origin: *`.
