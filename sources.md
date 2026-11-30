# Sources

Every primary source the knowledge base rests on, pinned to the version it was
verified against. This is the **re-verification checklist**: when a new Unicode
version, UTN revision, GB/T revision or font release lands, this file says what
to re-read and which documents to update.

Last full verification: **2026-07-25**. Compiled here 2026-07-26. Unicode
18.0 checked on 2026-11-05: the rows that mention it.

## Normative — the encoding model

| Source | Version pinned | Verified | What rests on it |
|---|---|---|---|
| Unicode core specification, ch. 13.5 "Mongolian" | **16.0** (2024-09-10), re-checked through **18.0** (2026-09-16) | 2026-11-05 | The whole MVS-as-suffix-connector model. The single most load-bearing citation in this repo. 18.0 adds one sentence: the MVS "only applies to Hudum and Hudum Ali Gali". It still carries the stale warning that the FVS list is out of date (action item 188-A69). |
| Unicode Character Database | **18.0** | 2026-11-05 | Format-control properties (gc, Default_Ignorable), normalization behaviour. No Mongolian character changed from 17.0 to 18.0 (UnicodeData diffed for U+1800–18FF and U+11660–1167F). |
| **UTN #57**, "Encoding and Shaping of the Mongolian Script" (Kushim Jiang) | **v4**, `utn57-mong-4.pdf`, 2024-08-14 | 2026-07-25 | Shaping registry, particle inventory, variant registrations |
| **GB/T 25914—2023** (China) | published 2023-11-27, in force 2024-06-01 | 2026-07-25 | The model UTN #57 implements; how MVS reached Unicode |

⚠ **Unicode 16.0 changed zero UCD properties.** The entire NNBSP → MVS shift
lives in core-spec prose and font GSUB tables, and it is absent from the 16.0
release notes. There is no property, no derived file and no algorithm that
encodes it — which is precisely why a text-level tool is the only enforcement
layer that can exist.

## Machine-readable data

| Source | Pinned at | Verified | Notes |
|---|---|---|---|
| [`Kushim-Jiang/mongolian`](https://github.com/Kushim-Jiang/mongolian) (MIT; formerly `mongfontbuilder`) | **v0.15.3**, commit `f068e35284d0` — vendored in `vendor/mongfontbuilder/` | 2026-11-05 | 49 Hudum particle entries (47 when first read on 2026-07-25). From v0.13.0 only `locales.json` changed: each locale gained a `name`. The suites moved upstream to `testSuites/core-hudum.tsv` and `eac-hudum.tsv`, unchanged. The six other suites (Todo, Todo Ali Gali, Sibe, Manchu, Manchu Ali Gali, Hudum Ali Gali) were vendored from the 0.15.3 wheel's `testSuites/` on 2026-11-28; `scripts/gen-script-shaping.py` runs that wheel's composer and checks its data against the vendored files. |
| — `particles.json` | | | A *shaping* registry, not a dictionary: it lists only particles where some letter takes a particle-specific form. It can **confirm** an entry but never **refute** one. `references/suffixes.md` is the dictionary. |
| — `variants.json` | | | FVS registrations. Key `"0"` means context-only, **not** FVS0. |
| — `writtenUnits.json` | | | |
| UCD `StandardizedVariants.txt` | **18.0.0** (2026-07-29) — vendored in `vendor/unicode/` | 2026-11-05 | Brought into line with the Chinese standards in 18.0 (188-C33, L2/26-203): mongfontbuilder now contains all of it, apart from two position-less Ali Gali rows. ⚠ **It has no writing-system field**, so it cannot validate Hudum alone: use mongfontbuilder's MNG locale and use this file to explain a rejection. See `references/variation-sequences.md`. |

UTN #57's maintenance moved to auto-generated mongfontbuilder data in 2025
(site: mongfontbuilder.pages.dev); the unicode.org PDF is frozen at v4. **Vendor
the JSON — never parse the PDF.**

The JSON is vendored, unmodified, in `vendor/mongfontbuilder/` at the pin in
the table above (first done 2026-10-02). Since 0.3.1 `scripts/gen-fvs.mjs`
compiles `variants.json` and the vendored UCD files into `src/data/fvs.ts`,
which the package exports as `hudumFvs` and `fvsStatus`. That is the data
gege-linter's `fvs-unregistered` rule was waiting for.

## The suffix registry's own sources

`references/suffixes.md` — and therefore `src/data/suffixes.ts` — is compiled
from:

- Mongolian school grammar tables (тийн ялгалын хүснэгт, ерөнхийлөн
  хамаатуулах charts), collected 2026-07-25
- UTN #57 v4 particle registry
- `suffixes.csv`, hand-compiled — **seven errata found and corrected**, logged
  in the document itself
- Corpus-linting of gege.mn's own bichig, 2026-07-25, which surfaced the three
  possessive clitics and two real encoding bugs

## Standards history (why the model changed)

Full narrative in `references/encoding-history.md`. The load-bearing documents:

| Document | Year | Why it matters |
|---|---|---|
| L2/98-268R (Whistler) | 1998 | Invents NNBSP; the UTC generalises it beyond Mongolian |
| L2/15-212 (West) | 2015 | Tables the NNBSP problem; names U+180F as a candidate connector |
| **L2/17-036** (Eck, West, Badral Sanlig et al.) | 2017 | Proposes U+180F MONGOLIAN SUFFIX CONNECTOR. **UTC #150 "took no action"** — it died by inaction and was *never formally rejected*, a nuance most summaries get wrong |
| L2/17-052 (Liang Hai) | 2017 | The objection to that proposal |
| L2/18-293, L2/18-294 | 2018 | NNBSP→SPACE corruption in the wild; the rejected KE/GE proposal |
| L2/20-057 | 2020 | Proposes FVS4 at U+180F — the would-be connector's code point is consumed instead (Unicode 14.0) |
| L2/24-180 (Liang Hai) | 2024 | "We need to catch up in this year's 16.0" |
| **UTC #180 consensus 180-C31** | 2024 | Core spec will reference UTN #57 for GB/T compatibility → Unicode 16.0 |
| L2/26-091 | 2026-04-02 | Proposes deprecating the UCD Mongolian standardized variants. Refused: stability policy forbids removing them |
| L2/26-163, **L2/26-203** | 2026-05/07 | Bring the UCD's Mongolian variants into line with the Chinese standards. Approved as **188-C33** for Unicode 18.0 |
| L2/26-207 | 2026-07-26 | Asks how one font should serve Hudum, Todo, Sibe, Manchu and the Ali Gali sets at once. Not answered as of 2026-11-05 |

## Layout and typography — cite for layout only, never encoding

| Source | Version | Verified | Caveat |
|---|---|---|---|
| W3C **MLREQ** (Mongolian Layout Requirements) | republished **2025-07-10** | 2026-07-25 | ⚠ Re-published *ten months after* Unicode 16.0 and still documents the **NNBSP** model. Its own editor's notes (June 2026) say MVS. Cite it for layout; never for encoding. |
| r12a orthography notes | 2026-06 | 2026-07-25 | Teaches MVS |

## Search (measured, not assumed)

| What | Measured | Verified how |
|---|---|---|
| SQLite FTS5 `unicode61` splits bichig at FVS1–3, MVS, NNBSP, ZWJ and nirugu, not at FVS4 | 2026-09-29 | SQLite 3.46.1 in-memory tables with `fts5vocab` |
| `/search` shaping against the standard's Hudum suites: 3,684 of 3,689 | 2026-11-28 | `test/search.test.ts`, the five others listed in `KNOWN` with Noto's answer |
| `/search` shaping against HarfBuzz and Noto Sans Mongolian 3.100: 53,643 dictionary headwords 100%, a perturbed copy 99.78%, 11,241 constructed cases with every mismatch an unregistered FVS or another script | 2026-11-28 | `scripts/search-oracle.mjs` over a dictionary's headwords; the constructed cases in a session scratch script |
| `/search` shaping of Todo, Sibe, Manchu and the Ali Gali sets against their six suites: every case (917) | 2026-11-28 | `test/search-scripts.test.ts`; `KNOWN` there is empty |
| The same against HarfBuzz 14.4 and Noto Sans Mongolian 3.103 under each language system (`mn`, `xwo`, `sjo`, `mnc`): suite words 100%, every letter in every position with each FVS 99.29–100%, 3,000 random strings per locale 99.67–100% | 2026-11-28 | `scripts/search-oracle-scripts.mjs`; the tag-to-language-system mapping by a marker lookup added to one language system of a copy of the font |
| Hudum `/search` output unchanged by the other writing systems: keys, presentations, written units, query words and FTS5 expressions of 53,643 headwords and both Hudum suites byte-identical | 2026-11-28 | before/after dump in a session scratch script |
| Index size and keying time: +48% FTS5 index, about 25 µs a word | 2026-11-28 | SQLite FTS5 (Node 26 `node:sqlite`), 2,000 documents of 400 random headwords |

## Fonts (measured, not assumed)

| Font | Version | Verified how |
|---|---|---|
| **Noto Sans Mongolian** | **v3.100** (2026-10-01) | hb-shape, locally, 2026-10-02. NNBSP- and MVS-joined suffixes shape **byte-identically**; misuse (bare MVS, lone NNBSP, unregistered/doubled FVS) renders as visible marker glyphs by design. Generated by mongfontbuilder 0.13.0. gege.mn self-hosted it from 2026-10-02 (v3.002 before — same Hudum forms, different spacing and glyph names) and moved to v3.103 on 2026-10-15, which `font-check.mjs` now uses as its benchmark. |
| 165 further faces in eight families | — | `scripts/font-check.mjs` against Noto v3.103, 2026-10-19 (first run 2026-10-12, against v3.100: same verdicts). Verdicts, counts and licences in `references/font-conformance.md`. Passing: Gege Pixel 0.700, Menk StdEx 2.002 (28), GLT 1.001 (83 of 94); Mongolian Baiti 5.01, 5.10 and 5.54 among the failing. Only Noto and Gege Pixel may be shipped. |
| Mongolian Baiti (Windows 11) | **v5.54** (© 2026, built 2026-06-11) | `scripts/font-check.mjs`, 2026-10-19: fails on 11 of 1,772 deciding cases, every MVS suffix and chachlag case agreeing. Delivered by the Windows 11 cumulative updates of August 2026 (KB5120996 for 26H1, 2026-08-27; gradual rollout), whose notes say only "improves character shaping and rendering". 5.01 and 5.10 measured too (pre-model); 5.53 (© 2018, Windows 10 and un-updated 11) from Microsoft's Windows 11 font list, not measured. |
| Noto Sans Mongolian (Android) | **v1.04 (2016)** | Binary-verified in AOSP main. No v3 uptake statement anywhere. |
| macOS ≥ 15.1 | Noto v3.002 in `/System` | Verified locally. Apple's support pages still claim v1.04 download-only — wrong. |

Chromium additionally breaks connectors via font fallback; fix was in review as
of 2026-07.

## Linguistics

- Poppe, *Grammar of Written Mongolian* — vowel harmony, classical morphology
- Name-dictionary digitization (in progress, 2026-10): field evidence for
  "Personal names: one script spelling, several Cyrillic spellings" in
  `orthography.md`. One printed dictionary plus the repository owner's account
  of 2026-10-08; 113 same-spelling pairs found, 30 checked by the owner.
- Compound proper names joined with FVS (2026-10-11): the repository owner's
  account of Inner Mongolian practice, plus two Menksoft-encoded words read
  through the `mongol_code` glyph tables (`bayan2ü2ndür`, `čolmon2o1do`), whose
  Unicode rendering the owner checked against the Menksoft drawing. See
  "Compound proper names" in `orthography.md`.
- *Монгол бичгийн зөв бичих дүрэм* (Institute of Language and Literature,
  Mongolian Academy of Sciences, Ulaanbaatar 2025; annex to resolution No. 02
  of the National Council for Language Policy, 2026-02-11). The orthography
  rule in force in Mongolia. Read in full on 2026-10-11; what it teaches is
  recorded in our own words in `national-rule.md` and
  `national-rule-suffixes.md`. The book is not reproduced or redistributed
  here. Its rule text and Cyrillic are authoritative for Mongolia; its PDF
  text layer is typed by glyph shape and is not evidence for code points.
- Mongolian school grammar tables, as above
- SHA before I written with FVS2 (2026-11-07): the repository owner's
  ruling, with жишээ and жишиг as the cases. The dictionary spellings
  (bare U+1831 U+1822) were read from a ~139k-headword explanatory
  dictionary of Mongolian; the dotless default is mongfontbuilder's
  `dotless` condition in `variants.json` and `locales.json`, and the shapes
  were measured with hb-shape on Noto Sans Mongolian 3.103. See "SHA before
  I" in `references/variation-sequences.md`.
- Abbreviations closed by nirugu, never ZWJ (2026-11-24): the repository
  owner's ruling, with ХХК (`qi_ qa_ kho_`) and ЗГ (`za_ γa_`) as the cases,
  after ZWJ showed as a box in fonts made to the Chinese standard. See
  "Abbreviations and numbers" in `references/national-rule.md` and "ZWJ / ZWNJ
  / nirugu" in `references/encoding-model.md`.
- MVS before a known suffix is never an error, and a plain space before one
  after a Latin word, a number, or a closed bracket or quotation mark is only a
  hint (2026-11-30): the repository owner's ruling. That MVS may appear between
  non-Mongolian characters and a suffix is the core spec's (§13.5); how far
  that goes is the house's. The shapes were measured with hb-shape on Noto
  Sans Mongolian 3.103. See "What may precede a suffix's MVS" in
  `references/encoding-model.md`.
- The plural нар has no feminine form (2026-12-01): the repository owner's
  ruling. UTN #57 v4 and mongfontbuilder's `particles` name neither `nar` nor
  `ner`; *Монгол толь* has only `nar` (НАР II); the 2026 national rule names only
  нар. Against it: the Unicode working group's 2015 list of suffixes joined with
  NNBSP has both, ⚠ seen in a search extract only, the document not opened. See
  "Plural" in `references/suffixes.md`.

## Downstream research

- **CoPiT** (arXiv 2607.05849, July 2026) — 14,125 Cyrillic ↔ traditional
  pairs, **CC BY 4.0** (MIT-compatible). Target replacement for
  gege-converter's unverified seed lexicon. Repository link was still
  anonymised at time of research; chasing it down is an open item.
- Wiktionary via kaikki.org — ~2,900 further pairs, CC BY-SA.

## Standing facts worth not re-deriving

- No mainstream keyboard or IME is confirmed to emit MVS for suffixes as of
  2026-07. Real-world text stays NNBSP-joined, and will for years.
- No off-the-shelf Mongolian encoding linter existed as of 2026-07.
- U+1879 ALTERNATE UE is in pipeline limbo — accepted 2025, reverted 2026.
  Treat as unassigned; it may return.
- U+1878 (CHA WITH TWO DOTS, Unicode 11.0) is chart-classified a Buryat
  letter and belongs to the Hudum sphere — do not flag it as wrong-block.
