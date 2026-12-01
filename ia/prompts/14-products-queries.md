# 14 – Product queries: GET /products and GET /products/:id

## Prompts (verbatim)

> go ahead and comit

> go ahead with unit 16

> go ahead and commit both so I can test them

## What the AI did

- `ProductsModule`, guarded like categories (open to admin and manager):
  - `GET /products` returns every product, ordered by id, with its category (resolved through the subcategory).
  - `GET /products/:id` returns the detail.
- `toProductView` maps an entity to the API shape:
  - field names from the brief (`upcDescription`, `upcCode`, …);
  - the UPC keeps its 12 digits (`010433218194`);
  - dates use `YYYY-MM-DDTHH:mm:ssZ` (UTC, no milliseconds).
- `ProductIdPipe` validates `:id` as a positive integer that fits the PostgreSQL `integer` column. Otherwise an id like `99999999999` would reach the database and fail with a 500 instead of a 400.
- **Found during verification.** The first 400 message echoed `got null` for `/products/abc`. The global `ValidationPipe` (`transform: true`) converts `:id` to a number before route pipes run, so `abc` arrives as `NaN`. The pipe now accepts both forms, and the message no longer echoes the converted value.
- Unknown id → 404 "Product X does not exist" (HU-02 #3).

## Verification

- 14 product tests (84 in total):
  - the mapper output;
  - listing order and relations;
  - detail and 404;
  - the id pipe accepting `'42'` and `42`, and rejecting `0`, `-1`, `abc`, `1.5`, `99999999999`, empty, and `NaN`.
- curl with the manager token:
  - `GET /products` → 200 with 106 products. Every date matches the ISO regex and every UPC has 12 characters; the product from row 102 keeps `010433218194`; the product from row 111 has an empty description.
  - `/products/1` and `/products/106` → 200.
  - `/products/107` and `/products/99999` → 404.
  - `abc`, `1.5`, `0`, `99999999999` → 400.
  - No token → 401.
