# To do

Parked work and pending releases, newest first. A line here is not approval to start it.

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
