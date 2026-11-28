# mongol-bichig

The single source of truth for traditional Mongolian script across the gege
tools: the knowledge base (`skills/mongol-bichig/references/`, source-cited),
the installable agent skills (`skills/`), and the npm package
`@gege-mn/mongol-bichig` — the suffix registry, Classical romanization and
Unicode character classes. gege-linter and gege-converter read their shared
facts from here. **A fact that belongs to the script belongs here**, not in a
consumer.

## Commands

`pnpm run build` · `pnpm run typecheck` · `pnpm run test` · `pnpm run lint`.
`pnpm run build:review` regenerates the review page, `pnpm run gen:fvs` the FVS
table, `pnpm run gen:shaping` the Hudum shaping data for `/search` and
`pnpm run gen:shaping:scripts` (needs `uv`) that of the other writing systems, `pnpm run font:check`
checks a font against the rubric, and `pnpm run build && node scripts/search-oracle.mjs --words DIR`
(Hudum) or `scripts/search-oracle-scripts.mjs` checks the search shaping against HarfBuzz and Noto.

## Rules that hold in every session

- **Never publish.** The registry needs an OTP an agent cannot supply. Bump the
  version, write the CHANGELOG, run build, typecheck and test, confirm
  `pnpm pack --dry-run`, then report it ready. Consumers only see a change once
  it is published (no workspace link), so report that state precisely.
- **Zero runtime dependencies**, permanently.
- **Never type invisible characters as literals** (MVS, NNBSP, FVS1–4,
  ZWJ/ZWNJ, nirugu, BOM): `\uXXXX` in code, `U+XXXX` or `[MVS]` in the
  reference documents. `test/no-invisible-literals.test.ts` checks both.
- Classical forms in data are **romanization**, never bichig literals;
  `src/romanize.ts` is the only place that turns them into script.
- `skills/bichig-review/assets/review.html` is generated from `review/`: edit
  there, rebuild, commit both.
- **When the reference documents and the package disagree, the documents win**
  and the package is the bug. `sources.md` pins every claim's provenance.
- Encodings and converters may be named as technical artifacts; company names,
  service domains and anything reading as credit never appear.

## Docs

Read on demand, not by default.

- `docs/conventions.md` — releasing, code and data conventions, the review page, the NNBSP→MVS and FVS-validation facts
- `sources.md` — the provenance of a claim, or the list of open items
- `research/cyrillic-conversion-landscape.md` — the build-vs-adopt survey; converter landscape

The knowledge base, under `skills/mongol-bichig/references/`:

| File | Read it when |
|---|---|
| `README.md` | you want the index of the knowledge base itself |
| `encoding-model.md` | anything about MVS, NNBSP, connectors, or how the model works |
| `suffixes.md` | the normative source for the suffix registry; a suffix correction starts here |
| `variation-sequences.md` | FVS validity, the Hudum valid-FVS table, `fvs-unregistered` |
| `orthography.md` | spelling rules, vowel harmony, o/ö, Tier-3 rule ideas |
| `national-rule.md`, `national-rule-suffixes.md` | the 2026 national orthography rule and what it says about suffixes |
| `legacy-encodings.md` | PUA, Menksoft, input methods — where broken text comes from |
| `fonts-and-rendering.md` | shaping, or "why does it look wrong"; has hb-shape measurements |
| `font-conformance.md` | whether a font passes: the rubric, `pnpm run font:check`, the fonts measured and their licences |
| `encoding-history.md` | why a decision was made the way it was (1987 → Unicode 18) |
| `script-styles.md` | Todo, Sibe, Manchu, Ali Gali, and the `wrong-block` rule |
| `search.md` | search keys, letters drawn alike, database recipes; the `/search` subpath |
