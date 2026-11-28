# Vendored: mongfontbuilder data

Upstream data files, copied **byte for byte** — do not edit, reformat or lint
them. They are the living form of UTN #57 and the data Noto Sans Mongolian
3.100 is generated from.

| | |
|---|---|
| Source | [`Kushim-Jiang/mongolian`](https://github.com/Kushim-Jiang/mongolian) (formerly `mongfontbuilder`), `mongfontbuilder/data/` in the wheel |
| Pinned at | **v0.15.3**, commit `f068e35284d0`, taken from the PyPI wheel `mongfontbuilder==0.15.3` |
| Vendored | 2026-10-02 at v0.13.0; bumped 2026-11-05 (only `locales.json` changed: each locale gained a `name`) |
| License | MIT — see `LICENSE` |

Not part of the published package: `package.json` `files` ships `dist` and
`data` only. They are here so that FVS validation and the `/search` shaping
are derived from a pinned file rather than from a table retyped out of a PDF. `scripts/gen-fvs.mjs`
compiles `variants.json` into `src/data/fvs.ts`; re-run it (`pnpm run gen:fvs`)
after an update. Schema traps (key `"0"` is *not* FVS0) are in
`skills/mongol-bichig/references/variation-sequences.md`.

`suites/` holds the standard's shaping suites. The two Hudum ones,
`core-hud.tsv` and `eac-hud.tsv`, were taken from the repository at 0.13.0,
before the wheel shipped them; upstream they were then renamed
`core-hudum.tsv` and `eac-hudum.tsv` and moved to
`mongfontbuilder/testSuites/`, byte-identical at 0.15.3, and keep their old
names here because `scripts/font-check.mjs` and the docs cite them. The six
others were copied on 2026-11-28 from the 0.15.3 wheel's `testSuites/` under
their upstream names: `core-todo.tsv`, `core-todo-ali-gali.tsv`,
`core-sibe.tsv`, `core-manchu.tsv`, `core-manchu-ali-gali.tsv` and
`core-hudum-ali-gali.tsv`. A row is an id, the case in the aliases of
`aliases.json` (read in the namespace of the suite's writing system, Todo
Ali Gali in Todo's), and the written units the standard expects; `#`
comments a case out. `scripts/font-check.mjs` reads the first two columns of
the Hudum ones; `test/search.test.ts` and `test/search-scripts.test.ts` check
`/search` against all eight.

`scripts/gen-script-shaping.py` runs the 0.15.3 wheel itself (through `uv`),
and stops unless the wheel's data files are byte-identical to the ones here.

To update: replace the files from a newer release, change the pin above and in
`sources.md`, then re-derive the counts quoted in `variation-sequences.md` and
re-run `pnpm font:check` on the fonts listed in `font-conformance.md`.
