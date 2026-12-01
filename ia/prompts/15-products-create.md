# 15 – POST /products

## Prompts (verbatim)

> go ahead and commit both so I can test them

> go ahead with unit 17, data is fetching correctly

> can you explain A6 and A7 more in depth

> keep them both and make the commits for unit 17

## What the AI did

- **`CreateProductDto`:**
  - `upcCode`, `categoryCode` and `subCategoryCode` are required, and the 400 lists each missing field (HU-02 #4).
  - `upcCode` must be a string of exactly 12 digits. A JSON number is rejected because leading zeros would be lost.
  - `upcDescription` is optional, up to 255 characters.
  - The audit fields are optional. Dates are validated with a new `@IsIsoUtcDate()` decorator that reuses the strict parser from the CSV load (`YYYY-MM-DDTHH:mm:ssZ`, real calendar dates only).
- **`CategoriesService.assertClassification`:** returns 400 if the category or subcategory does not exist, or if the subcategory belongs to another category (HU-02 #6). It checks against the `subcategories` table, not the code prefix (A1 applies only to the CSV load).
- **`ProductsService.create`:**
  - Checks the classification, then UPC uniqueness: 409 "upcCode X already exists" (HU-02 #5).
  - Stores the audit fields as sent; missing ones default to now and the token user (assumption **A6**).
  - Checks `updatedDate >= dateAdded`.
  - If two requests race on the same UPC, the database unique constraint fails on the second insert, which still gets a 409.
- **`POST /products`:** `@Roles('admin')`. The token goes in the body; unknown fields (`id`, `sourceId`, `token`) are stripped.
- **Noticed during verification:** the first product created got id 531. Each reload uses `ON CONFLICT DO NOTHING`, and PostgreSQL consumes sequence values even for skipped rows. Recorded as **A7** (cosmetic; the business key is `upcCode`).

## Verification

- 20 new tests (104 in total):
  - DTO: required fields, UPC format including numeric input, and dates;
  - the service: audit fields stored as sent, defaults, 409 before saving, 409 on the database race, date order, a classification error stops the save;
  - the classification checks.
- curl against the real API:
  - Admin create → 201. `id`/`sourceId` in the body are ignored, and the dates come back in ISO format.
  - The same UPC, or the UPC of a CSV product → 409.
  - Missing fields → 400 listing all three.
  - BEB + LAC-LEC → 400; unknown category → 400.
  - `4.24E+11` with `2026-02-30` → 400 with both messages; updated before added → 400.
  - Manager → 403.
  - No token, or the token only in the Authorization header → 401 "send it in the request body".
  - The test product was deleted afterwards.

## Decisions

The AI explained A6 with three examples (normal use, a minimal API call, a client misreporting values) and three options. It explained A7 by tracing the sequence counter through the reloads, and offered a small fix that would stop reloads from consuming ids. The user **kept A6 and A7 as they are** and declined the fix.
