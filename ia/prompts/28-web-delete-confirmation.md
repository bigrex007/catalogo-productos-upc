# 28 – Delete with confirmation

## Prompt (verbatim)

> Commit it and start with the next unit

## What the AI did

- **Committed the instant-navigation fix** (`ia/README.md` #33 accepted).
- **Checked the bundled "Preserving UI state" guide first.** Because Next.js keeps hidden pages mounted, a transient dialog should be reset when its page is hidden. The guide's pattern is a `useLayoutEffect` cleanup.
- **`components/confirm-delete-dialog.tsx`:**
  - a native `<dialog>` opened with `showModal()`: focus stays inside, Escape cancels, and the page behind is inert;
  - it names the product (description and UPC) and states that the deletion is permanent;
  - Cancel has the focus by default, the Delete button shows "Deleting…" while the request runs, and API errors are shown inside the dialog.
- **Table:** a red **Delete** action on every row, admin only (HU-04 #3).
- **Products page:**
  - owns the dialog state and closes it in a `useLayoutEffect` cleanup when the page is hidden;
  - after a delete it reloads the list and shows "Product X deleted successfully" (HU-02 #8).
  - The confirmation banner now handles `created`, `updated` and `deleted`.
- The request is `GET /products/:id/delete` with `Authorization: Bearer`, as the brief defines (unit 13 assumption).
- Reminder of A4: a product that comes from the CSV reappears after the next `npm run load`.

## Verification

- lint, `tsc --noEmit` and `next build` are clean.
- New Playwright suite against the real API, on two temporary products created through the API: **13/13**.
  - Admin sees Delete on every row; Delete opens a dialog naming the product, and nothing is deleted yet.
  - Cancel and Escape both close it and keep the product.
  - Confirming shows "deleted successfully", closes the dialog, and the product leaves the refreshed list (107 → back to the original count).
  - The request was `GET /api/products/:id/delete` with the Bearer token, and the API then returns 404 for it.
  - A product deleted elsewhere in the meantime shows the API's "Product X does not exist" inside the dialog.
  - Manager sees no Delete.
- The other suites were re-run after the table change: login 15/15, table 15/15, detail 11/11, form 23/23. **77/77** browser checks in total.
- The test data was removed afterwards (106 products).

> commit it so I can test it
