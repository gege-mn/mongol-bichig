# To do

Parked work and pending releases, newest first. A line here is not approval to start it.

- **2026-12-01 — gege-converter's range.** It is on `^0.4.0`, and no caret range reaches a new 0.x
  minor; raise it to `^0.5.0` with its next release. 0.5.0 and gege-linter 0.15.0 are published.
- **2026-12-01 — gege-linter 0.15.0 here.** The skill files and documents follow 0.14.0;
  `package.json` is still on `^0.13.0`, as 0.15.0 is under pnpm's minimum release age and `pnpm add`
  gets round that by writing a `minimumReleaseAgeExclude` into `pnpm-workspace.yaml`. From
  2026-12-03: `pnpm add -D @gege-mn/gege-linter@^0.15.0` (no exclusion should appear), then
  `pnpm run build:review` (the review page bundles the linter), the checks, and commit all three.
- **2026-11-28 — `/search` is in 0.5.0, published 2026-12-01.** The
  owner was asked to review its rules on 2026-12-01 and did not know what it is, so nothing waits for
  that: ask again only when something uses it, and show what a search finds, not the rules. For
  whoever checks it: `git diff f357624..0087722 -- src/search.ts src/shape.ts` and
  `skills/mongol-bichig/references/search.md`. Still open: gege-pub, whose `docs/todo.md` item
  "Search by shape" is the brief for the agent that adds the `shape` column; that line is
  uncommitted on gege-pub's `feat/groups-g2`.
