# 23 – Login page and logout

## Prompts (verbatim)

> commit it so I can test it

> go ahead with unit 23

> commit it so I can test it, then I'll do a PR before continuing

## What the AI did

- Checked the bundled Next.js 16 docs for route groups and `useRouter` (`next/navigation`) before using them.
- **`/login`:**
  - a username/password form;
  - client-side "required" messages;
  - a disabled button while the request is in flight;
  - the API's messages shown as they come ("User does not exist" / "Incorrect password", HU-03 #2);
  - an already logged-in user is redirected to `/products`.
- **`(protected)` route group layout:** without a token it redirects to `/login`, and shows a loading state until `localStorage` has been read, so there is no flash or false redirect on reload. It renders `AppHeader`, which shows the username, a role badge and **Log out**. Log out discards the token and returns to `/login` (HU-03 #6).
- **`/`** sends the user to `/products` or `/login`.
- **`/products`** is a placeholder, inside the protected group, until the table in unit 24.
- Only the UI is driven by the session. The API still rejects any request without a valid token.

## Verification

- `npm run lint`, `tsc --noEmit` and `next build` are clean (`/`, `/login`, `/products` static; `/api/[...path]` dynamic).
- A Playwright browser test against the real API and the built front: **15/15 checks passed**.
  - Redirects without a session (`/`, `/products`).
  - Login errors: required messages, unknown user, wrong password.
  - Admin login stores the token in `localStorage` and the header shows the user and role.
  - The session survives a reload; `/login` while logged in goes to `/products`.
  - Logout clears the token, after which `/products` is not reachable.
  - Manager login shows the manager role; an unreadable stored token is treated as no session.
  - **No request from the browser carries `X-Jwt-Secret`, and no response contains the secret.**
- The first run reported 14/15. The failing check was a timing issue in the test (it read the previous alert while the request was in flight), not the app. The test now waits for the message.
