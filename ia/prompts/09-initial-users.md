# 09 – Initial users

## Prompts (verbatim)

> go ahead and commit units 10 and 10b

> go ahead with unit 11

> Explain this a bit more  *(about A5)*

> keep A5, go ahead and commit units 11 and 11b

## What the AI did

- Added `INITIAL_USERS` (`admin@prueba.local` / `Admin123!` / admin, `manager@prueba.local` / `Manager123!` / manager), stored in plain text as the brief requires so support can read them from the database.
- The load now ensures these users inside the same transaction. It inserts them, or on a username conflict resets their password and role (`ON CONFLICT (username) DO UPDATE`), so the documented credentials always work after a load. This was recorded as assumption **A5**.
- The summary now lists the users that are ready (without passwords) and the user total. The CLI prints them.

## Verification

- Empty database, first load: users 1 and 2 were created with the documented passwords and roles. 106 products.
- Tampering test: the admin's password was set to `changed` and its role to `manager` directly in the database. The next load restored `Admin123!` / `admin`, inserted 0 products, and kept a total of 2 users.
- `load_runs.summary.totals` = `{"users": 2, "products": 106, "categories": 5, "subcategories": 17}`.

## Decision

The AI explained A5 with scenarios (a password changed by hand, a role changed by hand, a reinstall), compared it with "insert only", and explained why users and products follow different rules. The user **kept A5**.
