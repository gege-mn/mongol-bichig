---
name: gege-linter
description: Lint and fix traditional Mongolian script (Mongol bichig) text with the @gege-mn/gege-linter library and CLI — flags legacy NNBSP suffix connectors, broken MVS/FVS placement, PUA leftovers, wrong-block look-alike letters, stray ZWJ/ZWNJ, unknown suffixes, suffixes after a plain space, and compatibility/vertical presentation-form punctuation, with mechanical fixes. Use when validating or fixing Mongol bichig (U+1800–18AF) text in files, string constants, or CI; when integrating Mongolian text validation into an app; or when a user reports "invisible" Mongolian encoding bugs.
license: MIT
---

# gege-linter — lint Mongol bichig text

Mongol bichig text can look perfect and be encoded wrong: the script's
grammar lives partly in invisible characters. gege-linter mechanizes the
Unicode 16+/UTN #57 rules. Zero runtime dependencies; pure TypeScript.

For *why* the rules exist (the encoding model, FVS, normalization), use the
companion **mongol-bichig** skill in this repo.

## CLI

```sh
pnpx @gege-mn/gege-linter file.txt              # lint
gege-linter --fix file.txt                      # apply mechanical fixes in place
gege-linter --json file.txt                     # machine-readable (best for agents)
cat file.txt | gege-linter -                    # stdin
cat file.txt | gege-linter --fix - > fixed.txt  # fixed text on stdout, report on stderr
gege-linter --lang mn file.txt                  # findings in en, mn, zh-Hans or fr (0.8.0+)
gege-linter --list-rules
```

From a repo checkout: `pnpm build && node dist/cli.js <file>`.

Exit codes: **0** clean or warnings only · **1** error-severity findings ·
**2** usage or I/O failure. In CI, treat exit 1 as a hard failure; decide
per-project whether warnings (legacy NNBSP is a warning) should also fail.

`--json` emits `{ files: [{ path, diagnostics }], summary }` where each
diagnostic has `rule`, `code`, `severity`, `message`, `messageId`, `data`,
code-point `start`/`end`, 1-based `line`/`col`, and `fix` when mechanical.
`message` follows `--lang`; pin `--lang en` if a script reads it.

**Codes** (0.8.0+): every finding has a language-neutral `code` — `GL`, two
digits for the rule, two for the variant (`GL0101` NNBSP as a suffix
connector, `GL0102` NNBSP before a particle). Match on `code` or `messageId`,
never on message text: a published code is never renumbered or reused, and
the human output prints it before the rule name.

## Library

```ts
import { applyFixes, lint, nnbspLegacy, rules, suffixes } from '@gege-mn/gege-linter';

const diagnostics = lint(text);
// [{ rule: 'nnbsp-legacy', severity: 'warning', start: 5, end: 6, fix: '\u180E', … }]

const fixed = applyFixes(text, diagnostics);

lint(text, [nnbspLegacy]); // run a subset — every rule is exported by name
```

`message` is English. `localize(d, 'mn')` gives it in Mongolian, `'zh-Hans'`
or `'fr'` (`locales`; `isLocale` narrows a string such as a UI setting), and
falls back to the English for anything the catalogs lack. `messages` and
`codes` export the catalogs and the code table.

**Offsets are Unicode code points, not UTF-16 units.** Never apply them
with `String.slice`/`substring` — that corrupts text containing astral
characters. Always splice via `applyFixes`, or convert through
`[...text]` first.

**Text typed with the Tungaamal keyboard** (0.6.0+) needs two passes, not
one: its feminine k/g are the Ali Gali look-alikes U+1888/U+1889, and a
particle still spelled with one is not recognised, so a single
`applyFixes(text, lint(text))` joins it with MVS where it takes a space.

```ts
import { isTungaamal, tungaamalToUnicode } from '@gege-mn/gege-linter';

if (isTungaamal(text)) text = tungaamalToUnicode(text);
```

`isTungaamal` is the guard — either look-alike present and no other Ali Gali
letter — because real Ali Gali uses those two as letters in their own right.
The conversion touches only the letters, connectors and stray suffix FVS;
punctuation and spelling are left as written.

#### Text in the Menksoft encoding

```ts
import { isMenksoft, menksoftToUnicode } from '@gege-mn/gege-linter';

if (isMenksoft(text)) text = menksoftToUnicode(text);
```

Menksoft text is Private Use Area glyphs (U+E234–E34F), one code point per
letter shape; `menksoftToUnicode` reads them back as letters and then applies
the linter's own fixes to the result. Hudum only. `isMenksoft` is true when a
Menksoft letter is present and no Private Use Area code point lies outside
that band. `no-pua` offers the same reading as a fix, run by run.

## The rules

| Rule | Code | Severity | Flags | Fix |
|---|---|---|---|---|
| `mvs-context` | GL0201 | error | MVS that is neither before a known suffix nor, after a Mongolian letter or digit, before a Mongolian letter such as the separated a/e. Before a known suffix anything may come first: a Latin or Cyrillic word, a number, a closed bracket or quotation mark, punctuation (gege-linter 0.14.0+; house ruling, see `encoding-model.md`) | — |
| `mvs-context` | GL0202 | info | MVS + a known suffix with nothing, whitespace or an opening bracket or quotation mark before it; the word may be in the piece of text before (0.14.0+; a GL0201 error until then) | — |
| `fvs-placement` | GL0301–03 | error | FVS1–4 not immediately after a Mongolian letter (doubling included) | — |
| `no-pua` | GL0401 | error | Private Use Area code points (Menksoft-era glyph text), one diagnostic per run | the Unicode reading, for a run inside Menksoft's Hudum band |
| `detached-suffix` | GL1201 | error | a connector before the habitual -даг/-дэг, which is always attached to the verb | the attached form |
| `detached-suffix` | GL1202 | warning, **formal mode only** | a connector before the comitative -тай/-тэй or the ordinals -дугаар/-дүгээр, -дахь/-дэх | the attached form |
| `wrong-block` | GL0501–05 | warning | Todo/Sibe/Manchu/Ali Gali letters in Hudum text | ᠬ/ᠭ for the U+1888/U+1889 look-alikes |
| `zwj-zwnj` | GL0601–02 | warning | ZWJ/ZWNJ **between** two Mongolian letters | — |
| `nnbsp-legacy` | GL0101–02 | warning | NNBSP suffix connector (pre-16.0 model) | MVS (U+180E) |
| `unknown-suffix` | GL0801–03 | warning | connector-joined letter run not in the suffix dictionary; a run that *is* a separate word is named as one | the dictionary sequence when only a stray FVS breaks the match; a plain space when a whole word follows an MVS |
| `space-before-suffix` | GL1301 | warning | a known suffix after a bichig word and a plain space (U+0020) instead of a connector. Particles other than ᠴᠤ/ᠴᠦ, ᠬᠢ/ᠬᠢᠨ and the words that take a space (ᠤᠤ, ᠦᠭᠡᠢ…) are never reported | MVS |
| `doubled-ae` | GL1001 | warning | adjacent ᠠᠠ / ᠡᠡ — long a/e take the γ/g hiatus, never a doubled vowel | **none** — the reflexive wants ᠢᠶᠠᠨ/ᠢᠶᠡᠨ, the vocative a single ᠠ/ᠡ and a space |
| `ii-before-final-ae` | GL1401 | warning | ᠢᠢ before a separated final ᠠ/ᠡ (MVS or NNBSP) — the i-glide is ᠢᠶ (Сумъяа `sumiy-a`); the two draw the same | ᠢᠶ |
| `fvs-unregistered` | GL1501–02 | warning | an FVS after a Hudum letter that selects no Hudum form in that position (mongol-bichig `fvsStatus`); GL1502 when only Todo, Sibe, Manchu or Ali Gali registers it | — |
| `undotted-sha` | GL1601 | warning | ᠱ directly before ᠢ with no selector: the font draws it dotless, like ᠰ, so жишээ reads as if spelled with s (mongol-bichig `undottedSha`; gege-linter 0.13.0+) | ᠱ + FVS2 (U+180C) |
| `compat-punctuation` | GL1101–03 | warning | punctuation encoded as a presentation form: Vertical Forms (U+FE10–FE1F), CJK Compatibility Forms (U+FE30–FE4F), Small Form Variants (U+FE50–FE6F) — GB 18030 / CNS 11643 round-trip characters, never for interchange | the native ᠂ ᠃ ᠁ for comma/full stop/ellipsis, ？ for the question mark (UTN #57 Table 1), ASCII `!` for the exclamation, the nominal character otherwise |
| `non-initial-o` | GL0701 | info | O/Ö past the first syllable (heuristic; native exceptions exist) | U/Ü, only in the few words a reader has ruled on |
| `space-before-suffix` | GL1302 | info | the same for a suffix that is also a word (ᠪᠠᠷ бар, ᠨᠠᠷ нар, ᠲᠠᠢ тай…); and, from 0.14.0, a suffix after a plain space where a Latin word or a number that stands alone, or a closed bracket or quotation mark, is right before it. Not after addresses, handles, file names, list markers or smileys, nor in text mostly in Latin script; one-letter suffixes after Latin are left alone | **none** — the text cannot say whether a suffix or a word is meant |
| `compat-punctuation` | GL1104 | info | U+3001/U+3002 (and halfwidth U+FF61/U+FF64) in Hudum text — core spec 13.5 gives these to Todo and Sibe | ᠂ / ᠃ |

At a **word boundary** a joiner is legitimate and `zwj-zwnj` says nothing: the
core spec (16.0 §13.5) sanctions ZWJ/ZWNJ for selecting a positional form in
isolation — `<1820 200D>` initial, `<200D 1820>` final — which is how older
text writes abbreviations (ЗХУ as each letter + ZWJ + U+1802). Emoji sequences
are untouched for the same structural reason. New text writes an abbreviation
with the nirugu instead, each word's first syllable + U+180A + a space
(ХХК → `qi_ qa_ kho_`): some fonts made to the Chinese standard draw ZWJ as a
box (mongol-bichig `encoding-model.md`, repository owner 2026-11-24).

### Modes

Joining the comitative and the ordinals with a connector or attaching them is
a stylistic choice in ordinary text, so the default mode accepts both. Legal
and other formal documents attach them; `formal` mode reports the joined form
and fixes it. After a digit nothing is reported in either mode.

```ts
import { formalRules, lint, rulesFor } from '@gege-mn/gege-linter';

lint(text, formalRules); // or rulesFor('formal')
```

```sh
gege-linter --mode formal contract.txt
```

Build the rule list from `formalRules` rather than by hand: it swaps two
rules together so their fixes never overlap.

### One rule is opt-in

`fusableStack` (info, GL0901) is **exported but not in `rules`**, because it reports
text that is already correct: an analytic case + reflexive stack that has a
registered fused equivalent (ᠳᠤ + ᠪᠠᠨ → ᠳᠠᠭᠠᠨ). Задлаг and нийлэг are both
valid and choosing between them is style, so it carries no `fix` and `--fix`
cannot rewrite one into the other. The fused sequence is named in the message
and the span covers the whole stack including its leading connector, so a UI
that wants one-click apply builds connector + sequence over that span.

```ts
lint(text, [...rules, fusableStack]); // an editor panel wanting the hint
```

The suffix dictionary is not the linter's own: it comes from
`@gege-mn/mongol-bichig`, re-exported here as `suffixes` for convenience.
Where the linter's model and Mongolia's official orthography rule differ, what
was decided is under "Rulings so far" in `references/national-rule.md`.

The human-readable form is `references/suffixes.md` in the mongol-bichig
skill, which is also its normative source.

## Conventions when writing code/tests around this library

- Never type invisible characters (U+202F, U+180E, U+180B–180D, U+180F,
  U+200C/D) as literals in source — always `\uXXXX` escapes. Visible
  bichig letters may appear literally.
- Lint **raw** text: never NFKC/normalize input first (NFKC destroys the
  NNBSP evidence and manufactures space-corruption; see the mongol-bichig
  skill's normalization section).
- Diagnostics arrive sorted by position; `applyFixes` applies back-to-front
  so offsets stay valid.
