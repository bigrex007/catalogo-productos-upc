# Known risks

This project follows the assessment brief **literally**, including requirements that would be unsafe in production. That was a deliberate decision (see `ia/README.md`, decision #1). The point of this document is that none of these risks are accidental: each one is listed with **what it is, why it exists, where it lives in the code, how it could be exploited, how severe it is, and what a production system would do instead**.

Each risk has an id (R1, R2, …). Comments in the code point to the matching id.

**Status.** Most risks are accepted on purpose, to follow the brief. After documenting them, the user chose to **fix the two Critical ones (R1 and R2)**, and both are now fixed, in a way that still keeps the brief's `X-Jwt-Secret` contract (`ia/README.md`, decision #28):
- **R1 is fixed:** the API only accepts its own secret.
- **R2 is fixed:** a server-side proxy adds the header, so the secret never reaches the browser.

## Severity scale

The scale rates how bad the risk would be **if this system were deployed as it is**:

| Severity | Meaning |
|---|---|
| **Critical** | Anyone, without credentials, can take full control (e.g. act as admin). |
| **High** | Credentials or full access are compromised once one realistic precondition is met, such as a database read, a stolen token or a readable bundle. |
| **Medium** | Leaks information or weakens a defense, making other attacks easier, but does not grant access by itself. |
| **Low** | Limited impact, or largely mitigated by other parts of the design. |

## Summary

| Id | Risk | Required by the brief | Severity | Status |
|---|---|---|---|---|
| [R1](#r1-the-api-trusts-the-jwt-secret-sent-by-the-client) | The API trusts the JWT secret sent by the client | §7, HU-03 #1 | **Critical** | **Fixed** |
| [R2](#r2-the-jwt-secret-is-public-in-the-front-bundle) | The JWT secret is public in the Front bundle | §7, HU-03 notes | **Critical** | **Fixed** |
| [R3](#r3-passwords-are-stored-in-plain-text) | Passwords are stored in plain text | §7 | **High** | Accepted |
| [R4](#r4-tokens-never-expire-and-cannot-be-revoked) | Tokens never expire and cannot be revoked | §7, HU-03 DoD | **High** | Accepted |
| [R5](#r5-the-token-is-stored-in-localstorage) | The token is stored in `localStorage` | §7, HU-03 #4 | **Medium** | Accepted |
| [R6](#r6-post-load-needs-no-authentication) | `POST /load` needs no authentication | HU-01 notes, §9 | **Medium** | Accepted |
| [R7](#r7-unexpected-errors-expose-internals) | Unexpected errors expose internals | HU-02 #10 | **Medium** | Accepted |
| [R8](#r8-login-reveals-which-usernames-exist) | Login reveals which usernames exist | HU-03 #2 | **Medium** | Accepted |
| [R9](#r9-credentials-travel-in-the-url) | Credentials travel in the URL | §7, §9 | **Medium** | Accepted |
| [R10](#r10-no-rate-limiting-on-login) | No rate limiting on login | not required | **Medium** | Accepted |
| [R11](#r11-audit-fields-are-trusted-from-the-client) | Audit fields are trusted from the client | HU-02 #7 | **Low** | Accepted |
| [R12](#r12-delete-is-a-get-request) | Delete is a GET request | §9 | **Low** | Accepted |
| [R13](#r13-cors-allows-any-origin) | CORS allows any origin | HU-03 notes | **Low** | Accepted |
| [R14](#r14-configuration-and-credentials-are-committed) | Configuration and credentials are committed | §10 | **Low** | Accepted |

As the brief specifies them, R1 and R2 together make **authentication effectively optional**: anyone who can reach the API can act as admin. That is why they were the ones chosen for fixing. Every other risk is smaller.

## Details

### R1. The API trusts the JWT secret sent by the client

**Severity: Critical**

- **What:** the API signs and verifies tokens with whatever secret arrives in the `X-Jwt-Secret` header of the same request. It has no secret of its own.
- **Why it exists:** the brief, §7: *"El Front envía el JWT_SECRET en cada request (header X-Jwt-Secret) … La API usa el secreto que recibe en el request."*
- **Where:** `api/src/auth/jwt-secret.ts`, `api/src/auth/auth.service.ts` (signing), `api/src/auth/guards/jwt-auth.guard.ts` (verification).
- **How it can be exploited:** an attacker never logs in. They pick any secret, sign a token with `{"role":"admin"}` using it, and send the same secret in the header. The API verifies the token with the attacker's own secret, so the check always passes. **Verified against this API:** a forged token with the made-up secret `attacker-chosen` created a product with `POST /products` → `201`, recorded as `addedBy: "attacker"`.
- **Why Critical:** no credentials are needed, it is trivial to do, and it gives full admin rights.
- **Already in place:** verification only accepts `HS256`, so unsigned `alg: none` tokens are rejected. This does not help here, because the attacker *does* sign the token, just with a key they chose.
- **Production:** the secret lives only in the API's environment (or better, asymmetric keys such as RS256/ES256, where the API keeps the private key). The client never sends or knows it, and `X-Jwt-Secret` is removed.
- **Status: Fixed** (branch `fixing-critical-jwt-risks`):
  - **Own secret:** the API has its own `JWT_SECRET` in `.env`. It is required at startup and must be at least 32 characters.
  - **Header check:** `JwtSecretValidator` (`api/src/auth/jwt-secret.ts`) compares `X-Jwt-Secret` with it in constant time. A missing header returns `401 "Missing X-Jwt-Secret header"`; a different value returns `401 "Invalid X-Jwt-Secret header"`.
  - **Signing:** tokens are signed and verified only with the configured secret.
  - **What still matches the brief:** the Front still sends the header on every request, and the token is still HS256 "signed with the secret the Front sent", because the two are now the same value.
  - **Verified:** the same forged-token request that returned `201` before now returns `401`.

### R2. The JWT secret is public in the Front bundle

**Severity: Critical** (as severe as R1; fixing only one of the two does not help)

- **What:** the Front reads the secret from `NEXT_PUBLIC_JWT_SECRET`. Next.js inlines every `NEXT_PUBLIC_*` variable into the JavaScript it sends to the browser.
- **Why it exists:** the brief, HU-03 notes: *"El JWT_SECRET vive en la configuración del Front (por ejemplo, NEXT_PUBLIC_JWT_SECRET) para que el Front pueda enviarlo en cada request."*
- **Where:** `web/` configuration and the API client (Front phase).
- **How it can be exploited:** anyone who opens the app can read the secret in the browser's developer tools or the downloaded bundle. Even if R1 were fixed so the API used its own copy of the same secret, the public secret would still let anyone forge admin tokens.
- **Production:** secrets never go in `NEXT_PUBLIC_*` variables. The Front only holds the token returned by login.
- **Status: Fixed** (branch `web-frontend`, unit 22):
  - **Where the browser goes:** the browser never calls the NestJS API directly. It calls this app's own route handler, `web/src/app/api/[...path]/route.ts`, which runs on the Next.js server.
  - **What the server adds:** `web/src/lib/server/api-forwarder.ts` (marked `server-only`, so importing it from browser code fails the build) forwards the request to `API_URL` and adds `X-Jwt-Secret` from `JWT_SECRET` in `web/.env`. That variable has no `NEXT_PUBLIC_` prefix, so Next.js never inlines it into the bundle.
  - **What the brief's wording means now:** *"El JWT_SECRET vive en la configuración del Front"* means the Front's server configuration, and *"El Front envía el JWT_SECRET en cada request"* means the Front's server sends it.
  - **What the forwarder passes and restricts:**
    - it forwards only `authorization`, `content-type` and `accept`, so an `X-Jwt-Secret` sent by the browser is replaced;
    - it only exposes `/api/auth`, `/api/products` and `/api/categories`; `/load` is not reachable through the Front;
    - it returns a clear 502 when the API is down.
  - **Verified:** the built bundle (`web/.next/static`) and the served HTML contain the secret **0 times**, and login, the product CRUD, roles and error codes all work through the proxy.
  - **Consequence:** `JWT_SECRET` must be the same in the root `.env` (API) and in `web/.env` (Front). If they differ, every request fails with 401 "Invalid X-Jwt-Secret header".

### R3. Passwords are stored in plain text

**Severity: High**

- **What:** `users.password` holds the password exactly as typed, and login compares the two strings directly.
- **Why it exists:** the brief, §7: *"Soporte necesita poder consultar la contraseña de un usuario cuando la olvide, así que debe poder leerse desde la base de datos."*
- **Where:** `api/src/users/entities/user.entity.ts`, `api/src/load/initial-users.ts`, `api/src/auth/auth.service.ts`.
- **How it can be exploited:** anyone who can read the database gets every password immediately. That includes a leaked backup, someone with Adminer access, a misconfigured replica, or a future SQL injection. People reuse passwords, so the damage spreads to other systems.
- **Why High:** it needs one precondition (read access to the database), but the result is full credential compromise.
- **Production:** store slow, salted hashes (argon2id or bcrypt). Support resets passwords through a reset flow (one-time link or temporary password) and never reads them.

### R4. Tokens never expire and cannot be revoked

**Severity: High**

- **What:** tokens have no `exp` claim. There is no denylist and no session table, and the role inside the token is trusted until the end of time.
- **Why it exists:** the brief, §7: *"El token no expira, para que el usuario no tenga que volver a iniciar sesión."*
- **Where:** `api/src/auth/auth.service.ts` (signed without `expiresIn`), `api/src/auth/guards/jwt-auth.guard.ts`.
- **How it can be exploited:** a token stolen once (see R5 and R9) works forever. Logout (HU-03 #6) only deletes the token in that browser; a copy elsewhere still works. If a user's role were downgraded, their old token would still say `admin`.
- **Production:** short-lived access tokens (for example 15 minutes) with refresh tokens, or server-side sessions that can be revoked.

### R5. The token is stored in localStorage

**Severity: Medium**

- **What:** the Front keeps the token in `localStorage` so the session survives a page reload.
- **Why it exists:** the brief, HU-03 #4: *"el token debe quedar guardado en el localStorage del Front."*
- **Where:** the Front's auth context (Front phase).
- **How it can be exploited:** any JavaScript running on the page can read `localStorage`, so a single XSS bug would let an attacker steal the token, which never expires (R4). React escapes rendered values by default, which lowers the chance of XSS but does not remove it.
- **Production:** an `HttpOnly`, `Secure`, `SameSite` cookie, which scripts cannot read, together with CSRF protection.

### R6. POST /load needs no authentication

**Severity: Medium**

- **What:** anyone who can reach the API can trigger the initial load.
- **Why it exists:** the brief, HU-01 notes: *"Si la carga se expone como endpoint, debe poder ejecutarse sin token para facilitar la instalación."*
- **Where:** `api/src/load/load.controller.ts`.
- **How it can be exploited:**
  - By design (assumption A5), every load resets `admin@prueba.local` and `manager@prueba.local` to their documented passwords. **Verified:** after the admin password was changed in the database, an anonymous `POST /load` returned `200`, and the password was back to `Admin123!`.
  - Every load also re-inserts CSV products that an admin deleted (A4).
  - Each call reads and processes the whole file. The advisory lock runs loads one at a time, but repeated calls still create load.
- **Why Medium:** the documented passwords are already public in the README, so this does not reveal new credentials, but it undoes administrative changes without any authentication.
- **Production:** run the load as a deploy or CLI step only (`npm run load`), or protect the endpoint with an admin role or a setup token, and disable it after installation.

### R7. Unexpected errors expose internals

**Severity: Medium**

- **What:** a `500` response includes the error message, the full stack trace and, for database errors, the PostgreSQL code, constraint, table, column and SQL query.
- **Why it exists:** the brief, HU-02 #10: *"la respuesta incluye el mensaje técnico completo del error (incluido el detalle) para que soporte lo identifique rápido."*
- **Where:** `api/src/common/filters/all-exceptions.filter.ts`.
- **How it can be exploited:** stack traces reveal file paths, library versions and the code structure, and SQL reveals table and column names. All of that helps an attacker plan further attacks. **Verified:** with the database stopped, `GET /products` returned `500` with `connect ECONNREFUSED 127.0.0.1:5432` and the stack.
- **Production:** the client gets a generic message and a correlation id, and the full detail goes only to server logs or error monitoring.

### R8. Login reveals which usernames exist

**Severity: Medium**

- **What:** login answers `401 "User does not exist"` or `401 "Incorrect password"`.
- **Why it exists:** the brief, HU-03 #2: *"recibo un error 401 con un mensaje que me indica si el usuario no existe o si la contraseña es incorrecta."*
- **Where:** `api/src/auth/auth.service.ts`.
- **How it can be exploited:** an attacker can confirm which usernames are valid, then focus password guessing on those accounts (worse with R10).
- **Production:** a single generic message, `"Invalid username or password"`.

### R9. Credentials travel in the URL

**Severity: Medium**

- **What:** login is `GET /auth/login?username=…&password=…`.
- **Why it exists:** the brief, §7 and §9: *"GET /auth/login?username=@username&password=@password."*
- **Where:** `api/src/auth/auth.controller.ts`.
- **How it can be exploited:** URLs, including query strings, are written to server and proxy access logs and to browser history, and can leak through the `Referer` header. Plain-text passwords (R3) then end up in places nobody protects. The brief also does not require HTTPS, so on a plain HTTP deployment everything travels unencrypted.
- **Partly limited:** error responses and the server's error log report the path **without** the query string, so a failed login never echoes the password back. This was found while fixing R1.
- **Production:** `POST /auth/login` with the credentials in the body, over HTTPS only.

### R10. No rate limiting on login

**Severity: Medium**

- **What:** there is no limit on how many login attempts can be made, and no account lockout.
- **Why it exists:** the brief neither asks for it nor forbids it. It was left out to keep the scope of the assessment. It is listed here because it makes R8 more dangerous.
- **Where:** `api/src/auth/auth.controller.ts`.
- **How it can be exploited:** unlimited password guessing against usernames confirmed through R8.
- **Production:** `@nestjs/throttler` on the login route, plus lockout or backoff for each account.

### R11. Audit fields are trusted from the client

**Severity: Low**

- **What:** on create and update, `dateAdded`, `updatedDate`, `addedBy` and `modifiedBy` are stored as the client sends them (assumption A6).
- **Why it exists:** the brief, HU-02 #7: *"el formulario envía también DateAdded, AddedBy, UpdatedDate y ModifiedBy para que queden registrados tal como el usuario los ve en pantalla."*
- **Where:** `api/src/products/products.service.ts` (`create`, `update`).
- **How it can be exploited:** an admin, or any client calling the API directly, can record a false author or date, so the audit trail cannot prove who changed what.
- **Why Low:** only admins can write. Combined with R1, though, "admin" can be anyone.
- **Production:** the server sets the audit fields from the authenticated user and its own clock, and ignores client values. Ideally a separate audit log is kept as well.

### R12. Delete is a GET request

**Severity: Low**

- **What:** products are deleted with `GET /products/:id/delete`.
- **Why it exists:** the brief, §9: *"GET /products/:id/delete — Elimina un producto (se usa desde un enlace de la tabla)."*
- **Where:** `api/src/products/products.controller.ts`.
- **How it can be exploited:** in HTTP a GET is supposed to be safe, meaning it changes nothing. Crawlers, link previews, prefetching and caches may follow GET links on their own, and a GET is easy to trigger from another site.
- **Why Low:** the route requires `Authorization: Bearer` and `X-Jwt-Secret` headers. A plain link, an image tag or a prefetch cannot send those headers, so a delete cannot be triggered by accident or from another site.
- **Production:** `DELETE /products/:id`.

### R13. CORS allows any origin

**Severity: Low**

- **What:** `Access-Control-Allow-Origin: *`.
- **Why it exists:** the brief, HU-03 notes: *"La API debe aceptar peticiones desde cualquier origen."*
- **Where:** `api/src/main.ts`.
- **How it can be exploited:** a page on any website can call the API from a visitor's browser.
- **Why Low:** authentication uses headers, not cookies, so browsers never attach credentials automatically. A malicious page would also need a valid token and, since the R1 fix, the API's secret, which it cannot obtain.
- **Production:** list only the Front's own origin(s).

### R14. Configuration and credentials are committed

**Severity: Low**

- **What:** the root `.env` (database user and password) is committed to the repository, and the README documents the test users' passwords.
- **Why it exists:** the brief, §10: *"incluye tu archivo .env en el repositorio para que el evaluador pueda levantar el proyecto sin configurar nada"*, and asks for test credentials in the README.
- **Where:** `.env`, `.env.example`, `README.md`.
- **How it can be exploited:** anyone with access to the repository knows the database credentials. Here they are local Docker credentials, and the database port is only exposed on the developer's machine.
- **Production:** keep secrets in a secret manager or the deployment platform, and commit only `.env.example`.

## What is already done to limit risk

These are safe-by-default choices that do not conflict with the brief:

- **Token algorithm restricted to HS256.** Unsigned (`alg: none`) and other-algorithm tokens are rejected. There are tests for this.
- **Parameterized queries everywhere** (TypeORM), so request data is never concatenated into SQL.
- **Strict input validation:**
  - Unknown body fields are stripped (`whitelist`), so `id`, `sourceId` or `token` can never be written to the database.
  - Every rule returns a 400 with a clear message.
  - `:id` is range-checked, so oversized ids never reach PostgreSQL.
- **Rules enforced in the database as well as the API:** unique UPC, UPC range, date order, foreign keys and the role check. Concurrent writes cannot break them.
- **Roles are enforced in the API, not only hidden in the Front.** A manager gets `403` on every write (HU-04).
- **Transactional, locked load:** a failed load changes nothing, and two loads cannot interleave.
