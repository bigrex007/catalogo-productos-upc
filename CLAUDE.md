# CLAUDE.md

Rules for any AI assistant working in this repository. This is a timed technical assessment (Catálogo de Productos UPC); the full brief is summarized in `ia/planes/01-implementation-plan.md`. These rules are mandatory.

## 1. Mandatory stack (non-negotiable)

- **Backend:** Node.js with **NestJS** (`api/`).
- **Frontend:** ReactJS with **Next.js** (`web/`).
- **Database:** **PostgreSQL**, using the provided `docker-compose.yml`. Extend it; never replace it.
- ORM: TypeORM with explicit migrations (`synchronize: false`). Language: TypeScript.
- Never introduce another framework, runtime or database. A solution outside this stack is not evaluated.
- The repository must be public, and all code and results must be pushed to it.

## 2. `ia/` folder (mandatory, at the repository root)

```
ia/
  README.md   # tools used, workflow, accepted / modified / discarded log with reasons
  prompts/    # prompts used, verbatim, with relevant excerpts of the answers
  planes/     # plans and designs generated
```

Keep it current as part of the work, not at the end:
- Every new user prompt that drives work gets recorded in `ia/prompts/NN-topic.md`: the prompt verbatim, what the AI did, the questions the AI asked and the user's answers.
- Every AI proposal the user accepts, modifies or discards gets a row in the log table in `ia/README.md`, with the reason.
- Every new plan or design goes in `ia/planes/`.
- What is evaluated is the user's judgment: how they planned, reviewed and decided. Record that faithfully, and never invent decisions or prompts.

## 3. Incremental commit history

- Never make a single commit with all the code. Commit one logical unit at a time, following the commit plan in `ia/planes/01-implementation-plan.md`.
- Use Conventional Commits, in English, with a scope and a message that says concretely what was done and the key detail:
  - `feat(auth): add GET /auth/login returning a JWT HS256 signed with X-Jwt-Secret`
  - `feat(products): add POST /products with required field validation and unique UPC (409)`
  - `fix(web): show an error when the UpcCode already exists`
- Avoid vague messages such as `chore: add files` or `update code`.
- Each commit must build and run on its own. A later correction is a new `fix(...)` commit.

## 4. Review workflow (the user's rule)

1. The AI makes changes **in the working tree only** and stops. It then presents the changed files, what changed and why, how it was verified, and the proposed commit message.
2. The user reviews the changes.
3. The AI commits **only after explicit approval**, using the agreed message, on the branch the user names.
4. The AI pushes only to that branch. **The user makes all PRs and merges into `main`.** The AI never merges, and never opens a PR unless asked.
5. The AI never rewrites history that has been pushed (amend, rebase, force-push) without the user's explicit approval.

## 5. Project conventions

- English everywhere: code, commits, README, `ia/`, UI.
- Layout: `api/` (NestJS, port 3000) and `web/` (Next.js, port 3001) are independent npm projects. `docker-compose.yml`, `.env` and `data/` are at the root.
- The root `.env` is committed on purpose, because the brief requires it.
- Decisions already taken (do not revisit without the user):
  - Literal compliance with the brief's security requirements, with the risks documented in the README.
  - Strict rejection of invalid CSV rows. Every row is kept in a raw table, and each rejection has a reason.
