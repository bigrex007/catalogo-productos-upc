# 25 – Product detail page

## Prompts (verbatim)

> commit them

> go ahead with unit 25, but first give me the instructions to access as both admin and regular user

> commit it

## What the AI did

- **Access instructions** (answered in the conversation, and to go in the README):
  - start the database, API and front (`docker compose up -d`, `npm run start:dev` in `api/`, `npm run dev` in `web/`, and `npm run load` once if the database is empty);
  - open `http://localhost:3001` and log in as `admin@prueba.local` / `Admin123!` (full CRUD) or `manager@prueba.local` / `Manager123!` (read-only);
  - switch users with **Log out**, or use a private window for the second user, since `localStorage` is per browser profile.
- **`/products/[id]`** (checked `useParams` in the bundled Next.js docs first):
  - every field of the product (HU-02 #2, HU-04 #2): description, UPC, category, subcategory, date added / added by, last modified / modified by, id, and the CSV source id;
  - **Edit** only for admin; a back link to the list.
- **"Not found":** an unknown id shows the API's 404 message ("Product 99999 does not exist", HU-02 #3). A malformed id (`/products/abc`) is caught in the browser with a clear message, without calling the API.
- New: `hooks/use-product.ts`, `components/product-details.tsx`, `lib/product-id.ts`.
- `next build` marks `/products/[id]` as partially prerendered (◐): the shell is static and the data is loaded in the browser.

## Verification

- lint, `tsc --noEmit` and `next build` are clean.
- Playwright against the real API: **11/11**.
  - View from the table opens the detail, with description, UPC, category, subcategory and the four audit fields matching the CSV for Id 2.
  - `010433218194` is intact; 404 and invalid-id messages are shown; the back link works.
  - Manager sees the full detail without Edit; without a session the page redirects to `/login`.
- The first run reported 10/11. The screenshot showed the Edit button present; the test's selector was wrong. It now uses an exact `getByRole('link', { name: 'Edit' })`, also for the manager check.
