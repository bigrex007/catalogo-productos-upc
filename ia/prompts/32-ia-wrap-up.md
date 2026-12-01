# 32 – Final `ia/` wrap-up

## Prompt (verbatim)

> I merged it, create extras-ia from main

## What the AI did

- Created `extras-ia` from `main` (after PR #13).
- **Gathered the facts from the repository instead of from memory:**
  - 75 commits on `main` (23 feat / 7 fix / 4 test / 4 chore / 36 docs, plus the initial commit) and 13 merged PRs;
  - 31 prompt logs;
  - the 35 decision rows, tallied as 22 accepted, 7 modified, 6 discarded;
  - 150 Jest tests and 6 e2e tests.
- **Rewrote `ia/README.md` as the final summary**, with these sections:
  - the numbers;
  - the tools;
  - the final workflow;
  - **where the human review changed the result**, linked to decision numbers;
  - **what verification caught**: real defects, each with how it was found;
  - the limits of what the AI could verify in its sandbox;
  - the complete decision log;
  - an index of every prompt log.
- **Updated two decision rows** whose text had gone stale: #1 pointed to "the project README" for the risks, and #16 said A1 "will go into" the README. Both now point to where the information actually is.
- **Checked each claim against the logs before keeping it.** The summary said the AI's own test mistakes were logged. One of them (in unit 26, a probe that accidentally ran on the unfixed file) had not been recorded, so it was added to `prompts/26` rather than claimed without a record.

> commit it
