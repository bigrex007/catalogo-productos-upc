# 19 – Known risks document

## Prompts (verbatim)

> go ahead and commit both, also, where is the risk section

> Lets add it on this branch, but put it on its own file with detailed exp[lanations on the risk, why it happens and severity

> go ahead and commit both

## What the AI did

- **Admitted a gap.** Several code comments and docs said a risk was "documented in the README", but the README is unit 28, so the section did not exist yet. The risks were scattered across one line of the plan, four code comments and assumptions A4–A7.
- **Verified the two most serious risks before writing about them:**
  - **R1:** a token forged with a made-up secret (`attacker-chosen`), by someone who never logged in, created a product through `POST /products` → `201`, recorded as `addedBy: "attacker"`.
  - **R6:** after the admin password was changed in the database, an anonymous `POST /load` → `200` reset it to `Admin123!`.
  - The test product was deleted afterwards.
- **Wrote `docs/KNOWN_RISKS.md`:**
  - A severity scale (Critical / High / Medium / Low) and a summary table.
  - 14 risks. Each states what it is, why it exists (quoting the brief), where it lives in the code, how it could be exploited, the reason for its severity, and what production would do instead.
  - A closing section listing what is already done to limit risk.
- **Risks the original list did not have:**
  - R6 (`POST /load` without authentication undoes admin changes, through A4/A5);
  - R10 (no rate limiting on login, which makes R8 worse);
  - R14 (committed `.env`).
- **Placement.** The file goes in `docs/` rather than `ia/planes/` because it documents the project, not an AI plan. The README will link to it.
- The four code comments that said "README" now point to the matching risk id, and the plan's decision row now points to the file.
