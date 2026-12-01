# 17 – GET /products/:id/delete

## Prompts (verbatim)

> go ahead and commit both

> go ahead with unit 19

> go ahead and commit both to test it locally

## What the AI did

- `ProductsService.remove(id)` returns 404 if the product does not exist, deleting nothing. Otherwise it deletes the product and returns it with 200, so the caller knows what was removed.
- `GET /products/:id/delete` is admin only (`@Roles('admin')`), and the token goes in `Authorization: Bearer`, like every GET. A browser GET cannot carry a body; this was decided and documented in unit 13 (plan, auth flow).
- No `DELETE` verb was added, because the brief defines deletion only as `GET /products/:id/delete`.
- The route wiring test now also covers `GET :id/delete` with the admin role.
- Known consequence of A4 (accepted earlier): a deleted product that comes from the CSV reappears on the next `npm run load`.

## Verification

- 3 new tests (118 in total).
- curl on a temporary product created for the test (id 532, as predicted by A7), so the CSV data was not touched:
  - manager → 403; no token → 401;
  - admin → 200 with the deleted product;
  - deleting again → 404; the detail afterwards → 404;
  - `abc` → 400;
  - `DELETE /products/532` → 404 "Cannot DELETE" (not part of the brief).
- The product count was 106 before and after.
