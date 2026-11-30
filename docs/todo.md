# To do

Parked work and pending releases, newest first. A line here is not approval to start it.

- **2026-12-01 — Publish the registry without `ner` (0.6.0).** Committed with 0.6.0's entry at the
  top of `CHANGELOG.md`; `package.json` is still 0.5.0, which waits below. After 0.5.0: bump, check,
  publish, then raise the range in gege-linter and gege-converter (both on `^0.4.0` as of
  this date, and no caret range reaches a new 0.x minor). Or fold it into 0.5.0 before publishing
  that, and say so in its entry, which now says nothing that exists changes.
- **2026-11-30 — gege-linter 0.14.0 here.** The skill files and documents follow it; `package.json`
  is still on `^0.13.0`. 0.14.0 is on npm, but was under pnpm's minimum release age, and
  `pnpm add` gets round that by writing a `minimumReleaseAgeExclude` into `pnpm-workspace.yaml`.
  From 2026-12-02: `pnpm add -D @gege-mn/gege-linter@^0.14.0` (no exclusion should appear), then
  `pnpm run build:review` (the review page bundles the linter), the checks, and commit all three.
- **2026-11-28 — Review and publish 0.5.0 (`/search`).** Built, audited and pushed to `main`
  (commits `c1907e9`, `72ec34b`, `0087722`); waits for the owner's review and OTP.
  1. Review: `git diff f357624..0087722 -- src/search.ts src/shape.ts` and
     `skills/mongol-bichig/references/search.md` (what the key merges, what it ignores, recipes).
  2. Optional re-checks: `pnpm run build && pnpm run test`;
     `node scripts/search-oracle.mjs --words ../gege-toli/data/words` (expects 100% / 99.78%);
     `node scripts/search-oracle-scripts.mjs` (Todo, Sibe, Manchu, Ali Gali).
  3. `pnpm pack --dry-run`: `dist/search.*`, `dist/shape.*`, `dist/data/hudum.*`,
     `dist/data/scripts.*` are in it.
  4. `pnpm publish` with the OTP (`prepublishOnly` runs build, typecheck and test).
  5. Then gege-pub: its `docs/todo.md` item "Search by shape" is the brief for the agent that
     adds the `shape` column. That line is uncommitted on gege-pub's `feat/groups-g2`.
