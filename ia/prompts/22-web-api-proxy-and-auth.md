# 22 – Server-side API proxy (R2 fix), API client and auth context

## Prompts (verbatim)

> go ahead and commit both

> go ahead with unit 22

> commit it so I can test it

## What the AI did

- **Read the Next.js 16 docs bundled in `node_modules` first**, as `web/AGENTS.md` asks. What was confirmed:
  - non-`NEXT_PUBLIC_` variables are server-only, and `NEXT_PUBLIC_*` ones are inlined into the bundle;
  - `.env` is loaded from `web/`, not `src/`;
  - route handlers are not cached, and with `cacheComponents` a handler that reads the request runs per request;
  - catch-all `params` is a Promise of an array, typed with `RouteContext`;
  - `import "server-only"` makes a build fail if the module ends up on the client;
  - in Next 16 a file named `proxy.ts` is the renamed middleware, so the forwarder lives in `lib/server/` to avoid confusion.
- **R2 fix.**
  - `src/app/api/[...path]/route.ts` passes GET/POST/PUT/PATCH to `src/lib/server/api-forwarder.ts`.
  - The forwarder adds `X-Jwt-Secret` from the server-only `JWT_SECRET`.
  - It passes only `authorization`, `content-type` and `accept`, exposes only `auth`, `products` and `categories` (`/load` is not reachable through the Front), and returns 502 if the API is down and 500 if `web/.env` is incomplete.
- **`web/.env`** is committed as the brief requires: `API_URL` and `JWT_SECRET` (the same value as the root `.env`). `web/.gitignore` was narrowed from `.env*` to `.env*.local`.
- **`src/lib/api-client.ts`:**
  - Bearer on GET and `token` in the body on POST/PUT/PATCH, as the brief says;
  - `ApiError` carries the API's messages (validation lists included) and the technical detail;
  - a 401 on an authenticated request triggers a logout handler.
- **`src/lib/catalog-api.ts`:** one function per endpoint in brief §9. **`src/lib/types.ts`:** the API shapes.
- **`src/lib/auth.tsx`:**
  - The token is kept in `localStorage` (HU-03 #4), and the username and role are decoded only for display. The API still enforces the roles.
  - Exposes `ready`, `login`, `logout` and `isAdmin`.
  - **Changed during review:** the first version read `localStorage` in `useEffect` and called `setState`, which the React lint rule `set-state-in-effect` rejected. It was rewritten with `useSyncExternalStore`, the idiomatic way to read an external store. This also gives a clean "not hydrated yet" state on the server and keeps tabs in sync through the `storage` event.
- `docs/KNOWN_RISKS.md`: R2 is now **Fixed**, with details. It also notes that `JWT_SECRET` must match in both `.env` files.

## Verification

- `npm run lint` is clean, `next build` succeeds (`/api/[...path]` is dynamic), and `tsc --noEmit` is clean.
- With the real API on :3000 and `next start` on :3001, through the proxy:
  - login with no secret sent by the client → token; wrong password → 401;
  - manager `GET /api/products` → 106; subcategories → 200;
  - manager POST → 403; admin POST → 201, PUT → 200, delete → 200;
  - a client-supplied `X-Jwt-Secret` is ignored → 200;
  - `POST /api/load` and `/api/users` → 404;
  - API stopped → 502 "API unreachable".
- **Secret exposure check:** the secret appears in **0** files under `.next/static` and **0** times in the served HTML.
