# Searching bichig — keys that match what the reader sees

Written 2026-11-28 from mongfontbuilder 0.15.3's Hudum data (`variants.json`,
the two Hudum shaping suites) and the tokenizer measurements below. The
machine-readable side is `@gege-mn/mongol-bichig/search`.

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
- **Todo, Sibe, Manchu and Ali Gali letters** are not shaped, only keyed by
  code point.

**`presentation(text)`** writes those units out as a readable string, for
example mongγul as `M O A G Hx O L`.
Within a word, ` - ` marks a suffix set off by MVS or NNBSP and ` _ ` a
chachlag MVS; ` | ` separates words. Joining positions are not stored.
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
- **Tokens are `[a-z0-9]`, at least three characters, with a fixed prefix.**
  Every tokenizer keeps them (FTS5 `unicode61`, PostgreSQL `simple`,
  InnoDB FULLTEXT with its minimum token size of 3), and none matches a
  stopword.
- **A word is shaped whole, then cut at MVS and NNBSP.** The stem and the
  suffix each become a token. A search for the stem finds every suffixed
  form, and the stem's last letter is drawn as the writer saw it.
- **`SHAPE_KEY_VERSION`** changes whenever the same text would get a
  different key. Store it with the index and rebuild when it changes.
- Keys are derived and disposable. Never store a key as content, and never
  normalise the stored text to make keys match (no NFKC, no case folding:
  [encoding-model.md](encoding-model.md), normalization).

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
