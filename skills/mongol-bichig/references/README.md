# The knowledge base

Curated, source-cited reference documents on traditional Mongolian script.
Researched from primary sources (Unicode core spec + UCD, the L2 register,
UTN #57, mongfontbuilder data, W3C, Poppe's grammar) on 2026-07-23/25;
provenance and the re-verification checklist live in [`sources.md`](../../../sources.md).

These files are canonical — there is no other copy. House rule applies
everywhere: invisible characters appear only as `U+XXXX` notation, never as
literals.

| Doc | What it covers | Feeds |
|---|---|---|
| [encoding-model.md](encoding-model.md) | The current (Unicode 16–18) model: block inventory, MVS's two roles, format-control properties, normalization, ZWJ/ZWNJ/nirugu, UTN #57 summary, version history | everything; linter `mvs-context`, `nnbsp-legacy`, `zwj-zwnj` |
| [encoding-history.md](encoding-history.md) | 1987→2026: why the 1999 model failed, the suffix-connector saga, how MVS won via GB/T 25914—2023 | narrative; provenance |
| [variation-sequences.md](variation-sequences.md) | FVS semantics, how UCD 18.0 and mongfontbuilder relate, the Hudum valid-FVS table, vendoring traps | linter `fvs-placement` and `fvs-unregistered`; the package's `fvsStatus` |
| [script-styles.md](script-styles.md) | Hudum/Todo/Sibe/Manchu/Ali Gali: ranges vs letter profiles, look-alikes, locale metadata, severity calibration | linter `wrong-block` |
| [suffixes.md](suffixes.md) | **Normative.** The curated Hudum suffix dictionary (залгах нөхцөл) with code points, conditions, provenance and errata | `@gege-mn/mongol-bichig`'s registry (cross-checked by test); linter `unknown-suffix`, `space-before-suffix`, `mvs-context`; converter stage 3 |
| [legacy-encodings.md](legacy-encodings.md) | Menksoft/Saiyin/Boljoo PUA, CMs ASCII fonts, the IME landscape, PUA detection heuristics, converters | linter `no-pua`; corpus triage |
| [fonts-and-rendering.md](fonts-and-rendering.md) | Noto v3 vs Baiti, shaping engines, platform matrix, hb-shape recipes, how misuse renders | test verification; issue messages |
| [font-conformance.md](font-conformance.md) | The rubric for "this font passes", the checker behind it, every font measured so far, and what each one's licence allows | choosing a font to ship; `pnpm font:check` |
| [orthography.md](orthography.md) | Vowel harmony, chachlag, closed vowel-sequence inventory, ranked linguistic rule candidates with FP risk | linter `non-initial-o`; converter harmony resolution |
| [national-rule.md](national-rule.md) | What Mongolia's national orthography rule (2026) teaches, in our own words: principles, harmony, attached versus written following, abbreviations, names, foreign words, punctuation, and the owner's rulings where it differs from this knowledge base | converter spelling decisions; anyone writing text for readers in Mongolia |
| [search.md](search.md) | Searching bichig: why code-point search fails, the letters Hudum draws alike, the shape key, ranked columns, recipes for SQLite/D1, any SQL, PostgreSQL and MySQL | `@gege-mn/mongol-bichig/search` |
| [national-rule-suffixes.md](national-rule-suffixes.md) | The same rule's lessons on suffixes and endings: what is attached, which form a suffix takes, numerals, consistency within a text | the registry; converter stage 3 |

Reading order for newcomers: encoding-model → suffixes → variation-sequences,
then the rest as needed. encoding-history is the "why does any of this exist"
backstory.

`suffixes.md` is special: it is not just documentation but the **normative
source** for the machine-readable registry shipped in `@gege-mn/mongol-bichig`.
A test parses its tables and fails the build if the two disagree, so editing it
carelessly breaks CI — which is the point.
