# 26 – Product create/edit form

## Prompts (verbatim)

> commit it

> go ahead with unit 26

> keep both recommendations and commit it, also check this error in next  *(screenshot of the Next.js dev overlay: "Next.js could not validate that a segment in your UI has instant navigation" for /products, page.tsx "dropped from rendering")*

## What the AI did

- **`components/product-form.tsx`**, shared by `/products/new` and `/products/[id]/edit`:
  - **Required fields** (HU-02 #4): UpcCode (exactly 12 digits), Category and SubCategory, each with its own message. Nothing is sent while the form is invalid; the API validates again (400).
  - **Duplicate UPC** (HU-02 #5): before submitting, the form fetches the full list and checks whether another product already has the code, as the brief describes. A 409 from the API (a race, or anything the pre-check misses) is shown on the UPC field too.
  - **Category → SubCategory** (HU-02 #6, and extra HU-E3): selects filled from the API. The subcategory list is reloaded for the chosen category, it is disabled until a category is chosen, and changing the category clears the selected subcategory.
  - **Audit fields** (HU-02 #7): computed when the form opens and shown read-only.
    - Create: now and the current user for all four.
    - Edit: the stored `dateAdded`/`addedBy`, plus now and the current user for `updatedDate`/`modifiedBy`. `updatedDate` is never earlier than `dateAdded`.
    - They are sent exactly as shown.
  - **Confirmation** (HU-02 #7): after saving, the user goes to `/products?saved=…&action=created|updated`. A banner, read with `useSearchParams` inside `<Suspense>` as the bundled docs recommend, confirms the save above the refreshed list.
- **`components/admin-only.tsx`:** a manager who types `/products/new` or `/edit` sees "Not allowed" instead of a form. The API would return 403 anyway.
- **Problem found by the browser tests: Next.js 16 page preservation.**
  - With `cacheComponents` (the `create-next-app` default), Next keeps up to 3 visited pages mounted but hidden (React `<Activity>`, bundled guide "Preserving UI state").
  - The AI proved a real bug with a probe: without a fix, re-opening "New product" showed the previous draft (`"055555555555"`).
  - Following the bundled `useRouter` docs, the new form is keyed on `bfcacheId`, and the edit page on `bfcacheId` + id. Each normal navigation gets a fresh form and a fresh product load, while browser back/forward still restores the draft. With the fix, the probe shows `""`.
- **HU-E3** (planned as unit 32) is delivered here, because HU-02 #6 needs the same behavior. Noted in the plan.

## Verification

- lint, `tsc --noEmit` and `next build` are clean.
- Playwright against the real API: **23/23**.
  - Subcategory disabled until a category is chosen; audit values shown on create.
  - Empty submit names the 3 required fields, and nothing is sent; a short UPC is rejected.
  - LAC lists only the 3 LAC subcategories; changing category clears the selection; BEB lists only its 4.
  - An existing UPC is caught before sending; a forced API 409 (pre-check bypassed) is still shown.
  - The POST body carries the audit fields exactly as shown, plus the token.
  - Create confirmation and refreshed list (107 products); no visible loading placeholder; **re-opening New gives an empty form**.
  - Edit is prefilled, keeps `dateAdded`/`addedBy` and stamps `modifiedBy`; another product's UPC is rejected; PUT is sent; the edit confirmation shows; the list shows the edited values.
  - Manager on `/new` and `/edit` sees "Not allowed".
- The test product was deleted afterwards (106 products).
- **Probe mishap (added in the final `ia/` review):** the first "with the fix" run of the stale-form probe ran against the unfixed file. The script had changed directory, so the copy that restored the fixed file failed, and the probe printed the old draft again. The AI noticed the failed copy, restored the file by absolute path, rebuilt, and only then reported `""` with the fix.
- **Test fixes along the way:** two runs failed on test selectors (an ambiguous `role=status`, and hidden preserved pages matching). They were scoped to visible elements. Investigating them is what revealed the preservation bug above.
