# Searching bichig — keys that match what the reader sees

Written 2026-11-28 from mongfontbuilder 0.15.3's Hudum data (`variants.json`,
the two Hudum shaping suites) and the tokenizer measurements below; the
other writing systems from the same release's composer and suites
([below](#todo-sibe-manchu-and-ali-gali)). The machine-readable side is
`@gege-mn/mongol-bichig/search`.

## Why a plain text search fails

A reader recognises a bichig word by its shape. Unicode stores the letters
that produce the shape, and many different letter sequences produce the
same shape. A search that compares code points misses on four levels:

| Level | Example | What differs | Fixed by |
|---|---|---|---|
| 1. Invisible controls | the same word with and without FVS1, joined by MVS or by NNBSP | format characters only | dropping or unifying them (every search needs this) |
| 2. Letters drawn alike | monggol, monggul, munggol, munggul; nay1ma, nai3ma | the letters, not the shape | **the shape key** |
| 3. Misspelling | s for š, a/e harmony wrong (saqar for seγer) | the shape | not merged (see below) |
| 4. Another script | a Cyrillic query for a bichig text | everything | conversion first; out of scope here |

(Spellings in this document are Classical romanization as `toScript` reads
it: a digit after a letter is the FVS it takes, `-` is MVS.)

Which spelling is *correct* is a separate question, for orthography: of the
four forms of Mongolia only mongγul follows the school rule
([orthography.md](orthography.md), the o/ö distribution rule). Search does
not take a side. It finds all four, and the exact one ranks first.

### Level 1 already breaks SQLite

SQLite's default FTS5 tokenizer, `unicode61`, splits tokens at FVS1–3,
MVS, NNBSP, ZWJ and nirugu. It uses Unicode 6.1 categories, in which FVS1–3
are Mn and MVS and NNBSP are Zs. FVS4 (U+180F) was unassigned in 6.1 and
stays inside the token. So a raw word written with a selector never matches
itself written without one. Measured with SQLite 3.46.1, 2026-09-29.

### Dropping FVS is not enough

The obvious fold, which strips FVS, ZWJ and nirugu, fixes level 1 but not
level 2, and sometimes makes level 2 worse. nay1ma is NA A YA FVS1 MA A: the
FVS1 makes the medial YA draw the same stroke as a medial I. Strip it and
you get bare medial YA, which is no longer the word the writer drew, and the
search still won't match nai3ma. (Plain naima is a third shape: its medial i
is drawn long, II, so it is a different key, as it is a different picture.) The selector is part of the shape, so the
key has to shape the word *with* its selectors before throwing the encoding
away.

## Letters that draw alike (Hudum)

From `variants.json`, MNG locale. "Units" are the standard's written units,
the strokes a glyph is made of.

| Letters | Where they coincide | Units |
|---|---|---|
| o, u | everywhere except the particle forms of u | AO initial, O medial, U (or O after a bowed letter) final |
| ö, ü | the same, except the particle forms of ü | AOI initial, OI medial in the first syllable, AUe isolate |
| o/u, ö/ü | after the first syllable: medial ö/ü draws plain O | O medial, U final |
| a, e | medial and final (they differ only word-initially and alone) | A medial, A (Aa after a bowed letter) final |
| i, y | final always; medial when y takes FVS1 | I |
| ǰ, y FVS1, i (particle) | initial | I |
| t, d | medial before a vowel; initial | D medial, T initial |
| n, a/e | an n that closes a syllable has no dot: it is the a/e stroke | A |
| w, o/u | medial WA FVS1 draws O, final WA FVS1 draws U | O / U |
| q/k, γ/g | already one code point each (U+182C, U+182D); gender chooses the form | H, Hx, G, Gx |

Not merged: ö/ü against o/u in the first syllable
(OI against O). The extra tooth is a different shape a reader sees, so it
stays a different key.

## The keys

`writtenUnits(word)` shapes one word the way UTN #57 does. It ports
mongfontbuilder's Hudum rules (positional forms, FVS, MVS and chachlag,
gender, dotless, post-bowed, particles) and returns the units a conformant
font draws. It is checked against both Hudum suites of the standard and,
with `hb-shape`, against Noto Sans Mongolian 3.100, whose glyph names spell
the units (`scripts/search-oracle.mjs`). Measured 2026-11-28:

- Suites: 3,684 of 3,689 cases as the standard expects. The five others are
  NNBSP kept as a space (the key reads NNBSP as MVS on purpose) and an FVS
  before a chachlag MVS; four are drawn as Noto draws them.
- 53,643 dictionary headwords: 100% agree with Noto. A perturbed copy (o/u
  swapped, a random FVS, a suffix by MVS or NNBSP): 99.78%. The rest are
  FVS that Hudum does not register, which Noto draws from Todo or Manchu
  forms and gege-linter flags as `fvs-unregistered`.
- Merging: 3,579 of the 53,643 spellings share a shape key with another
  (1,738 keys), all true look-alikes such as doγ / duγ / toq / toγ / tuγ.
- About 25 µs a word, linear in the length of a text.

What the key deliberately ignores, and its known gaps:

- **Invisible characters a shaper joins through** (ZWSP, soft hyphen, BOM,
  word joiner, bidi marks, other default-ignorables) are left out before
  shaping, so a word pasted from the web keeps one key. The Mongolian
  selectors, ZWJ and ZWNJ are kept: they shape the word.
- **The kind of gap**: a narrow chachlag MVS and a wide one key alike, and
  so does an FVS that selects nothing (where Noto draws it as a break in a
  ligature).
- **Runs longer than `MAX_WORD_LENGTH`** (256 code points) get no key.
  Shaping time grows with the square of a run's length, so without the cap
  one hostile 100,000-letter "word" costs 30 s of CPU. No word comes close.
- **A suffix set off by a plain space** draws as a word of its own and is
  indexed so: the index keeps what was drawn. `fts5Match` looks for both
  spacings instead. A query joined by MVS or NNBSP also matches the pieces
  set off by spaces, and a query word that is a registry connector suffix
  also matches the form it takes joined to the word before. Many real words
  are spelled like a suffix (nar "sun", tür, tai, ban), which is why the
  index is not rewritten. NFKC turns NNBSP into such a space: never
  normalise before keying.
- **The Ali Gali marks** (U+1880–1886, U+18A9) draw no written unit of
  their own in the data, so they are keyed by code point (`u1885`, token
  code `91885`).

**`presentation(text)`** writes those units out as a readable string, for
example mongγul as `M O A G Hx O L`.
Within a word, ` - ` marks a suffix set off by MVS or NNBSP and ` _ ` a
chachlag MVS; ` | ` separates words. Joining positions are not stored. A
word of another writing system starts with its locale and a colon
(`TOD: G E G E Lv A`); a Hudum word carries no mark.
It is the presentation form: what
the reader sees, spelled in the standard's stroke names. Unicode has no
presentation-form block for Mongolian, and the legacy PUA glyph codes belong
to particular fonts, so the written units are the only standard spelling of
a shape. Storing it is optional: the key can be re-derived from it
(`shapeKeyOf`), but re-deriving from the text costs the same. It is mainly
for reading and debugging, and it is never indexed for full-text search:
its single-letter units are in every document.

From the units comes the key:

- **`shapeKey(text)`** — one ASCII token per word piece. Two spellings get
  the same token exactly when a conformant font draws them the same.

Key rules, all load-bearing:

- **Only bichig words produce tokens.** Latin, Cyrillic and digits are
  dropped. Index ordinary text in its own column, so a Latin word can never
  collide with a key token.
- **Tokens are `[a-z0-9]`, at least three characters, with a fixed prefix
  per writing system** (`mb` for Hudum). Every tokenizer keeps them (FTS5
  `unicode61`, PostgreSQL `simple`, InnoDB FULLTEXT with its minimum token
  size of 3), and none matches a stopword.
- **A word is shaped whole, then cut at MVS and NNBSP.** The stem and the
  suffix each become a token. A search for the stem finds every suffixed
  form, and the stem's last letter is drawn as the writer saw it.
- **`SHAPE_KEY_VERSION`** changes whenever the same text would get a
  different key. Store it with the index and rebuild when it changes.
- Keys are derived and disposable. Never store a key as content, and never
  normalise the stored text to make keys match (no NFKC, no case folding:
  [encoding-model.md](encoding-model.md), normalization).

## Todo, Sibe, Manchu and Ali Gali

The other writing systems are shaped as Noto Sans Mongolian shapes them.
`scripts/gen-script-shaping.py` runs mongfontbuilder 0.15.3's own composer
for all seven locales at once (MNG, MNGx, TOD, TODx, SIB, MCH, MCHx), as
the font is built, and writes its lookups (the positional defaults of
Phase IIa, all of Phase III, the ligatures and the localized final M of
Phase IIb) to `src/data/scripts.ts`; the same engine replays them. Hudum
words keep the MNG-only replay above: on 2026-11-28 the keys, presentations
and written units of all 53,643 headwords and of both Hudum suites were
byte-identical before and after.

**`{ locale }`**, on every function that shapes (`writtenUnits`,
`presentation`, `presentationWords`, `shapeKey`, `queryWords`, `fts5Match`):

- `'auto'`, the default, decides each word apart: the first of MNG, TOD,
  SIB, MCH, MNGx, TODx, MCHx whose letters hold every letter of the word,
  else the one holding most. The letters are `locales.json`'s vowels and
  consonants; an Ali Gali set holds those of the writing system it extends
  beside its own. In effect a word of Hudum letters is Hudum, a Todo letter
  (U+1843–185C) makes it Todo, a Manchu letter (U+1873–1877) Manchu, any
  other Sibe letter Sibe, and an Ali Gali letter the Ali Gali set of the
  letters around it. The Ali Gali marks belong to no repertoire and decide
  nothing.
- **Sibe or Manchu.** The two share most of their letters, and Unicode
  names the shared ones SIBE (U+185D, U+185F–1861, U+1864–1869,
  U+186C–1871, and the syllable boundary marker U+1807). A word of shared
  letters is therefore Sibe; only a MANCHU letter makes it Manchu. Sibe
  alone writes U+185E, 1862, 1863, 186A, 186B and 1872.
- A word of Hudum letters inside a Sibe or Manchu text is Hudum under
  `auto` (Manchu ama typed with Hudum a and m). Index and query decide it
  the same way, so they still meet; a corpus known to be in one writing
  system should pass its locale instead. **The index and the query must be
  keyed with the same option.**
- A locale given shapes every word as that writing system, whatever its
  letters.

Keys and presentation:

- **One token prefix per writing system**: `mb` Hudum, `tod` Todo, `sib`
  Sibe, `mch` Manchu. An Ali Gali set keys with the writing system it
  extends, so a word it draws as the plain one does is found by it. The
  prefixes are prefix-free, so no exact or prefix query of one reaches
  another. NA O MA keys `mbnom` as Hudum, `todnom` as Todo, and `sibno0m3`
  and `mchno0m3` as Sibe and Manchu, which draw the final m with the large
  tail (`M3`).
- The presentation names the locale of every non-Hudum word, so
  `parsePresentation` reads it back (`PresentationWord.locale`) and
  `shapeKeyOf(presentation(t))` equals `shapeKey(t)` for every writing
  system.
- The other spellings of a suffix that `fts5Match` adds stay Hudum's: the
  suffix registry is Hudum's, and a word of another writing system gets
  none.
- `MAX_WORD_LENGTH` and the stripping of transparent characters apply
  unchanged.

**The language system.** Noto's GSUB has the language systems MNG, TOD, SIB
and MCH, and every lookup runs under all of them except the large-tailed
final M, which only SIB and MCH run. HarfBuzz 14.4 selects them from the
BCP 47 tags `mn` (MNG), `xwo` and `xal` (TOD), `sjo` (SIB) and `mnc` (MCH),
checked 2026-11-28 by adding a marker lookup to one language system of a
copy of the font and watching the glyph names change.

Measured 2026-11-28, `test/search-scripts.test.ts` and
`scripts/search-oracle-scripts.mjs` (hb-shape 14.4.0, Noto 3.103, the tags
above). No dictionary of these writing systems was at hand, so the oracle
shapes every word of the suite, every letter in every joining position
with and without each FVS (positional), and 3,000 seeded random strings of
the writing system's letters with FVS and MVS among them:

| Locale | Suite cases | Oracle: suite words | Positional | Random |
|---|---|---|---|---|
| TOD | 110 / 110 | 110 / 110 | 700 / 700 | 3,000 / 3,000 |
| TODx | 113 / 113 | 521 / 521 | 1,060 / 1,060 | 3,000 / 3,000 |
| SIB | 122 / 122 | 147 / 147 | 695 / 700 | 2,998 / 3,000 |
| MCH | 124 / 124 | 188 / 188 | 695 / 700 | 2,998 / 3,000 |
| MCHx | 187 / 187 | 834 / 834 | 1,035 / 1,040 | 2,998 / 3,000 |
| MNGx | 261 / 261 | 797 / 797 | 1,160 / 1,160 | 2,990 / 3,000 |

What differs is not a word: U+1807 alone (a word needs a letter of
U+1820–18AA, so it keys nothing; Noto draws A2), and a final o, u, ö or ü
with no vowel before it in the word (l r o), which Noto 3.103, built from
an earlier mongfontbuilder, draws U where 0.15.3's data gives O or Ue. Hudum
random strings, through the Hudum replay, agree 96.67% (positional 98.86%):
the same final vowel, and FVS that Hudum does not register, which Noto
draws from another writing system's forms (see the gaps above).

## Two columns, ranked

| Column | Holds | Finds |
|---|---|---|
| `text` | the text folded as the site already folds it: controls removed, connectors as spaces, other scripts lower-cased | the spelling as typed, and every Latin, Cyrillic or other word |
| `shape` | `shapeKey(text)` | every spelling of a bichig word that looks the same |

Rank text above shape, so the spelling as typed comes first. A query that
mixes scripts is matched word by word: a bichig word in either column, any
other word in the text column, every word required.

### Cost

Measured 2026-11-28 with SQLite FTS5 over 2,000 documents of 400 random
dictionary words (real text repeats words, so it indexes smaller):

| Index | Size | Per 400-word document |
|---|---|---|
| text only | 27.9 MB | — |
| text + shape | 41.3 MB | +6.7 KB (+48%), about 10 ms to key |

Index writes grow in the same proportion. Ten milliseconds of CPU per
document is nothing on a paid serverless plan but is the whole budget of
a 10 ms free one: key in steps when rebuilding.

### Why there is no loose key

A looser key that also ignored dots and the gender of q/γ was built and
measured, and dropped on 2026-11-28. Dots and gender follow from the
letters, so a writer only changes them by misspelling (s for š, a/e
harmony). The looser key merged 7,507 dictionary spellings, against 3,579
for the shape key, so it brought back about twice as many wrong words and
doubled the index again (55.1 MB in the measurement above). A misspelling
is better met with a dictionary: group a word list by `shapeKey` and
suggest a near spelling when a query finds nothing.

## Recipes

### SQLite, D1, libSQL (FTS5)

```sql
CREATE VIRTUAL TABLE search USING fts5(text, shape);
-- INSERT INTO search (rowid, text, shape) VALUES (:id, foldText(body), shapeKey(body))

SELECT rowid, bm25(search, 4.0, 1.0) AS score
FROM search
WHERE search MATCH :match       -- fts5Match(query, { columns: { text: 'text' }, fold })
ORDER BY score                  -- bm25: lower is better
LIMIT 20;
```

`fts5Match` builds the expression word by word: a bichig word may be found
in the shape column or the text as written, any other word in the text
column. Every word is required, and quoted so FTS5 operators in the query
are plain text. `fold` must be the function the text column was folded
with; it defaults to `foldText`, which the library also exports for
indexing. On D1
a database with a virtual table cannot be exported, so keep the index
rebuildable from the content and drop it before an export.

### Any SQL, no full-text engine

A side table works everywhere, D1 included:

```sql
CREATE TABLE word_keys (doc INTEGER NOT NULL, kind TEXT NOT NULL, token TEXT NOT NULL);
CREATE INDEX word_keys_lookup ON word_keys (kind, token);

SELECT doc, MIN(CASE kind WHEN 'text' THEN 0 ELSE 1 END) AS tier
FROM word_keys
WHERE (kind = 'text' AND token = :text) OR (kind = 'shape' AND token = :shape)
GROUP BY doc ORDER BY tier;
```

For a prefix, use a range on the index, `token >= :p AND token < :p || '~'`.
`LIKE 'p%'` uses the index only under some collations.

### PostgreSQL

The keys are computed in the application, like everywhere else. Store them
in columns and index those:

```sql
ALTER TABLE posts ADD COLUMN shape text;
CREATE INDEX posts_shape ON posts USING gin (to_tsvector('simple', shape));
SELECT id FROM posts
WHERE to_tsvector('simple', shape) @@ phraseto_tsquery('simple', :shape_of_word);
```

Use `simple`, never a language configuration: it has no stemmer and no
stopwords, and the keys are already lower case.

### MySQL, MariaDB (InnoDB FULLTEXT)

```sql
ALTER TABLE posts ADD FULLTEXT INDEX posts_shape (shape);
SELECT id FROM posts
WHERE MATCH (shape) AGAINST (? IN BOOLEAN MODE);
-- bind '"' + shapeKey(word) + '"' for each word, never concatenated into SQL
```

The token format already clears `innodb_ft_min_token_size` (3) and the
default stopword list. Changing either setting needs an index rebuild.

## Search as you type

A half-typed word is drawn with its last letter in final form, so the key of
a prefix is not a prefix of the key. A final a is Aa, but medial it is A.
For the word being typed, drop its last unit and match the rest as a prefix.
`fts5Match(query, { prefix: true })` does this. While a suffix is being
typed it matches the stem alone, because a suffix takes its particle forms
only once it is complete. A stem that ends on a connector stays a prefix
too, since before a chachlag a or e its last letter takes another form. A
single typed letter keys nothing. Measured 2026-11-28 in a real FTS5 index:
every prefix of 4,641 headwords and their suffixed forms (47,372 queries)
found its word in the shape column. It is still approximate in principle,
since a letter can change its dots or gender once a later vowel is typed;
the text column matches the spelling as typed either way.

## Beyond search

- **"Did you mean"**: group a word list by `shapeKey`. A query whose key
  holds one dictionary spelling can offer that spelling (mongγul for
  monggol). Where a key holds several dictionary words, they are real
  homographs and the context decides.
- **Duplicate detection**: two titles with one shape key look identical
  to a reader. Treat them as the same title.
- **Cyrillic queries**: convert first. A Classical-romanization query can be
  keyed directly with `shapeKey(toScript(q))`.
