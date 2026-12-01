# 16 – PUT and PATCH /products/:id

## Prompts (verbatim)

> can you explain A6 and A7 more in depth

> keep them both and make the commits for unit 17

> go ahead with unit 18

> go ahead and commit both

## What the AI did

- `UpdateProductDto` reuses the create rules. The business rules require UpcCode, CategoryCode and SubCategoryCode "al crear y al editar", so PATCH is not a partial update. Both verbs are accepted because the brief lists "PUT / PATCH".
- **`ProductsService.update`:**
  - 404 first, before any other check.
  - Then the classification check (400), then UPC uniqueness against the *other* products (`id <> :id`, 409). Keeping its own UPC is fine.
  - Date order (400).
  - The database unique constraint gives a 409 if two writes race.
- **Audit fields on update** (extension of A6, written into the plan's A6 row):
  - Values that are sent are stored as sent.
  - Missing fields keep the stored `dateAdded` and `addedBy`, and set `updatedDate` to now and `modifiedBy` to the token user.
  - The default `updatedDate` is never earlier than `dateAdded`, because some CSV dates are later than today.
- The create path's conflict helper became `withUpcConflict(upc, write)`, shared by create and update.
- **Bug found by curl, not by the unit tests:** `@Put` and `@Patch` on the same method left only one verb registered, so `PATCH /products/2` returned "Cannot PATCH". The fix uses two handlers that call the same service method. The AI also added `products.controller.spec.ts`, which checks each route's verb, path and roles. It would have caught this bug.

## Verification

- 11 new tests (115 in total):
  - the update service: fields as sent, defaults, 404 before other checks, 409 for another product's UPC, 409 on a race, date order;
  - route wiring for the 5 product routes.
- curl:
  - PUT as admin with its own UPC → 200.
  - PATCH as admin without audit fields → 200: `dateAdded`/`addedBy` kept, `updatedDate` set to now, `modifiedBy` = admin.
  - Another product's UPC → 409.
  - PATCH with only a description → 400 listing the 3 required fields.
  - BEB + LAC-LEC → 400.
  - Unknown id → 404; `abc` → 400.
  - Manager → 403; no token → 401.
- Product 2 was restored and checked with a diff against its original row.
