# 24 – Products table with role-based actions

## Prompts (verbatim)

> commit it so I can test it, then I'll do a PR before continuing

> I merged it, create web-frontend-products from main

> commit them

## What the AI did

- Created `web-frontend-products` from `main` (after PR #9).
- **`hooks/use-products.ts`:** loads the whole catalog (HU-02 #1) with loading, error and ready states, plus `reload()` for after changes. `setState` only runs in the promise callbacks, so the React rule against setting state synchronously inside an effect is respected.
- **`components/products-table.tsx`:**
  - The columns of HU-02 #1 / HU-04 #1: UpcDescription, UpcCode, Category, SubCategory, date added and last modified.
  - Dates are shown exactly as the API returns them (UTC ISO 8601, DoD of HU-02); UPCs are monospace, so `010433218194` keeps its zero.
  - An empty description shows "—".
  - Client-side search by description, UPC, category or subcategory, with an "x of y" count and an empty state.
- **Role-based actions:** admin sees "New product" and an "Edit" link on each row; manager sees neither (HU-04 #3); both see "View". The API still returns 403 to a manager anyway.
- **`components/error-message.tsx`:** shows the API's messages (validation lists included).
- The View, Edit and New links point to the pages built in units 25 and 26.

## Verification

- lint, `tsc --noEmit` and `next build` are clean.
- Playwright against the real API: **15/15**.
  - The 6 required columns; admin sees 106 rows and the "106 products" label.
  - Dates match the ISO UTC pattern; `010433218194` is shown intact; the empty description shows a dash.
  - Admin sees "New product" and 106 Edit links.
  - Search filters ("x of 106"), and shows a no-match message.
  - Manager sees 106 rows and View, with no "New product" and no Edit.
  - A token with a tampered signature gets 401 from the API, and the user is logged out to `/login`. This proves the auto-logout from unit 22.
