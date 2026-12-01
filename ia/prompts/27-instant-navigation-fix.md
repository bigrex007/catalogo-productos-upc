# 27 – Next.js "instant navigation" insight

## Prompt (verbatim)

> keep both recommendations and commit it, also check this error in next
> *(screenshot of the Next.js 16 dev overlay: "Next.js could not validate that a segment in your UI has instant navigation. This segment was dropped from rendering." for `/products`, with `page.tsx ← dropped from rendering`, and the options "Render the dropped segment" / "export const instant = false")*

## What the AI did

- **Committed unit 26 first**, with both recommendations accepted (`ia/README.md` #31, #32).
- **Read the bundled guide** (`instant-navigation.md`). In dev, Next.js 16 with Cache Components validates that each page can navigate instantly, by rendering its static shell on the server. This is an *Insight* (a dev-only warning), not a build or runtime error.
- **Reproduced it with Playwright** by reading the dev overlay: all **four** protected pages were affected (`/products`, `/products/2`, `/products/new`, `/products/2/edit`), and the dev server log printed the same message.
- **Root cause.** The `(protected)` layout returned `<Loading/>` instead of `children` while the session was unknown, and on the server it is never known. So every protected page was dropped from the server-rendered shell, which also meant the shell sent to the browser was only "Loading…".
- **Fix:** the overlay's "Render the dropped segment" option, not the "ignore" one.
  - The layout always renders the header and `children`. The pages already show their own loading state until the session is known, and they cannot fetch without a token.
  - `AdminOnly` now waits for the session (`ready`), so an admin never sees a flash of "Not allowed".
- **This exposed a real build failure.** Once the pages were rendered on the server, `next build` failed: `useParams()` was used in a Client Component outside `<Suspense>` on `/products/[id]` (and the same pattern on `/edit`). The old layout had been hiding it. The detail and edit pages now read the URL params in a child component wrapped in `<Suspense>`, as the bundled docs require.

## Verification

- lint, `tsc --noEmit` and `next build` are clean.
- Dev mode: all four protected pages show no insight in the overlay, and the dev log has 0 "could not validate" or "outside of `<Suspense>`" messages.
- Production build, all browser suites re-run: login 15/15, table 15/15, detail 11/11, form 23/23 (**64/64**). This includes redirects without a session and "Not allowed" for a manager.

> Commit it and start with the next unit
