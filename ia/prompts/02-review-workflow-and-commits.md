# 02 – Review workflow, commit messages and branches

Prompts given after the plan was approved, while the first commits were being made.

## Prompts (verbatim)

> I want to be the one that makes the merges as I want to make code reviews prior to any commits

> Soft reset them so I can review first

> you can commit both units

> for the commits, please use logical wording, like the example in then document
> (quoted the brief: "Cada commit con un mensaje claro… feat(products): crear endpoint POST /products con validación de campos obligatorios…")

> the first commit doesnt follow that ruling

> both commits

> ok I created branch initialize-project, can you make the commits there?

> I'll make the PR, what should I add for description

## What the AI did

- Changed its workflow: it now prepares each unit in the working tree, stops, and presents files, rationale, verification and the proposed message. It commits only after approval.
- Soft-reset the two unreviewed commits, keeping the files staged for review, then recommitted them once approved.
- Rewrote the commit plan so each message says concretely what it does, for example `feat(auth): add GET /auth/login returning a JWT HS256 signed with X-Jwt-Secret`.
- Reworded the two pushed commits. It recreated them with identical file trees (checked), then force-pushed with lease after the user approved.
- Moved the reviewed commits onto `initialize-project`. The user opened PR #1 with a description drafted by the AI and merged it.
