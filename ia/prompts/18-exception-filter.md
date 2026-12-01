# 18 – Global exception filter

## Prompts (verbatim)

> go ahead and commit both to test it locally

> go ahead with unit 20

> go ahead and commit both, also, where is the risk section

## What the AI did

- `AllExceptionsFilter` (`@Catch()`, registered in `main.ts`) gives every error one shape: `{ statusCode, error, message, path, timestamp, detail? }`.
  - **Known errors** (`HttpException`: 400/401/403/404/409) keep their status and message, including the list of validation messages. They have no `detail`.
  - **Unexpected errors** return 500 with the full technical message and a `detail` object (HU-02 #10): error name, stack trace and system code. For database errors it adds the PostgreSQL code, detail, constraint, table, column and query. They are also logged on the server.
  - **Database errors caused by the client** are mapped instead of returning 500: unique violation (23505) → 409; foreign key (23503) and check (23514) violations → 400. This is a safety net; the services already check these rules first.
- `timestamp` reuses `toIsoUtc`, so it follows the same `YYYY-MM-DDTHH:mm:ssZ` format as the product dates.
- Risk, following the brief literally: 500 responses expose internals (stack, SQL). This will be documented in the README.

## Verification

- 10 filter tests (128 in total):
  - status and message kept for 401/404/409, and the list of validation messages for 400;
  - a 500 with name, stack and message for a `TypeError`;
  - code and query for a database error;
  - the 23505/23503/23514 mappings;
  - `ECONNREFUSED` reported in the detail.
- curl against the real API:
  - the 404, 401 and 400 bodies (validation list), a malformed JSON body, and an unknown route all share the new shape;
  - **a real 500**: with the database container stopped, `GET /products` → 500 with `"message": "connect ECONNREFUSED 127.0.0.1:5432"`, `detail.code: "ECONNREFUSED"` and the stack. It was also logged as `ERROR [ExceptionsFilter] GET /products -> 500`;
  - after restarting the database, the same request → 200 with no API restart.
