# Hudum suffix registry (залгах нөхцөл)

Knowledge base for Tier-2 rules (`unknown-suffix`, `space-before-suffix`).
Drafted 2026-07-25 from `suffixes.csv`, cross-checked against school grammar
tables (тийн ялгалын хүснэгт, `.tmp/` images), UTN #57 v4 (2024-08-14, latest
as of this writing), and the mongfontbuilder particle shaping registry.

## Encoding ground rules

- **The suffix connector is MVS (U+180E)** — Unicode 16.0 core spec §13.5
  moved this role from NNBSP (U+202F), which is now legacy/back-compat only.
  Everything below assumes MVS.
- **Before a suffix of this registry MVS may follow anything**, a Latin or
  Cyrillic word, a number, a closed bracket or quotation mark included (house
  ruling, 2026-11-30; `encoding-model.md`, "What may precede a suffix's MVS").
- **Question particles are NOT MVS-joined** — ᠤᠤ / ᠦᠦ follow a plain
  space (U+0020) per the UTN #57 registry ("u u", "ue ue" entries have no
  `mvs` prefix). The `space-before-suffix` rule must never flag these.
- Bichig cells in the tables show **letters only, without the leading
  connector** (project rule: never type invisible characters as literals).
  The **Code points** column is normative and includes the connector.
  `⟨MVS⟩` marks a *word-internal* U+180E (only ᠯᠤᠭ⟨MVS⟩ᠠ has one).
- Rendering note: cells display in isolated/word-initial letter forms; in
  real text after MVS they take particle-specific forms (e.g. crownless
  initial a/e, tailed final u/ü).

## How to read the conditions

School grammar classifies stem endings into four groups:

| Group | Endings |
|---|---|
| эгшиг | any vowel |
| н | word-final ᠨ |
| м, л, нг | soft consonant finals |
| хатуу дэвсгэр | **б, г, р, с, д** (hard finals) |

Gender = vowel harmony: masculine (a/o/u) vs feminine (e/ö/ü) stems;
"neutral" = single form for both. `Reg` column: ✓ = present in the UTN #57
shaping registry; — = absent there *only because it needs no special letter
forms* (absence ≠ invalid; see [Provenance](#provenance--the-registry-caveat)).

## Case suffixes (тийн ялгал)

### 1. Genitive — харьяалахын тийн ялгал (-ын/-ийн/-ы/-ий)

| Bichig | Code points | Translit | Cyrillic | Gender | Use after | Reg |
|---|---|---|---|---|---|---|
| ᠶᠢᠨ | `U+180E U+1836 U+1822 U+1828` | yin | -ийн/-ын | neutral | vowels | ✓ |
| ᠤᠨ | `U+180E U+1824 U+1828` | un | -ын | masc | consonants except н | ✓ |
| ᠦᠨ | `U+180E U+1826 U+1828` | ün | -ийн | fem | consonants except н | ✓ |
| ᠤ | `U+180E U+1824` | u | -ы | masc | н | ✓ |
| ᠦ | `U+180E U+1826` | ü | -ий | fem | н | ✓ |

Note: for ᠤ/ᠦ the н belongs to the *stem* in bichig (ᠬᠠᠭᠠᠨ ᠤ = хааны);
Cyrillic surface -ны/-ний appears when the Cyrillic stem hides the historic
n (морь(н) → морины).

### 2. Accusative — заахын тийн ялгал (-ыг/-ийг/-г)

| Bichig | Code points | Translit | Cyrillic | Gender | Use after | Reg |
|---|---|---|---|---|---|---|
| ᠶᠢ | `U+180E U+1836 U+1822` | yi | -г | neutral | vowels | ✓ |
| ᠢ | `U+180E U+1822` | i | -ыг/-ийг | neutral | consonants | ✓ |

### 3. Dative-locative — өгөх оршихын тийн ялгал (-д/-т)

d-forms after vowels and soft finals (н, м, л, нг); t-forms after the hard
finals б, г, р, с, д. The -р forms are the fuller classical variants; the
short forms are equally standard.

| Bichig | Code points | Translit | Cyrillic | Gender | Use after | Reg |
|---|---|---|---|---|---|---|
| ᠳᠤ | `U+180E U+1833 U+1824` | du | -д | masc | vowel/soft finals | ✓ |
| ᠳᠦ | `U+180E U+1833 U+1826` | dü | -д | fem | vowel/soft finals | ✓ |
| ᠳᠤᠷ | `U+180E U+1833 U+1824 U+1837` | dur | -д | masc | vowel/soft finals | ✓ |
| ᠳᠦᠷ | `U+180E U+1833 U+1826 U+1837` | dür | -д | fem | vowel/soft finals | ✓ |
| ᠲᠤ | `U+180E U+1832 U+1824` | tu | -т | masc | б г р с д | ✓ |
| ᠲᠦ | `U+180E U+1832 U+1826` | tü | -т | fem | б г р с д | ✓ |
| ᠲᠤᠷ | `U+180E U+1832 U+1824 U+1837` | tur | -т | masc | б г р с д | — |
| ᠲᠦᠷ | `U+180E U+1832 U+1826 U+1837` | tür | -т | fem | б г р с д | ✓ |

### 4. Ablative — гарахын тийн ялгал (-аас⁴)

| Bichig | Code points | Translit | Cyrillic | Gender | Use after | Reg |
|---|---|---|---|---|---|---|
| ᠠᠴᠠ | `U+180E U+1820 U+1834 U+1820` | acha | -аас/-оос | masc | any ending | ✓ |
| ᠡᠴᠡ | `U+180E U+1821 U+1834 U+1821` | eche | -ээс/-өөс | fem | any ending | — |

### 5. Instrumental — үйлдэхийн тийн ялгал (-аар⁴)

| Bichig | Code points | Translit | Cyrillic | Gender | Use after | Reg |
|---|---|---|---|---|---|---|
| ᠪᠠᠷ | `U+180E U+182A U+1820 U+1837` | bar | -аар/-оор | masc | vowels | — |
| ᠪᠡᠷ | `U+180E U+182A U+1821 U+1837` | ber | -ээр/-өөр | fem | vowels | — |
| ᠢᠶᠠᠷ | `U+180E U+1822 U+1836 U+1820 U+1837` | iyar | -аар/-оор | masc | consonants | ✓ |
| ᠢᠶᠡᠷ | `U+180E U+1822 U+1836 U+1821 U+1837` | iyer | -ээр/-өөр | fem | consonants | ✓ |

### 6. Comitative — хамтрахын тийн ялгал (-тай/-тэй)

| Bichig | Code points | Translit | Cyrillic | Gender | Use after | Reg |
|---|---|---|---|---|---|---|
| ᠲᠠᠢ | `U+180E U+1832 U+1820 U+1822` | tai | -тай | masc | any ending | — |
| ᠲᠡᠢ | `U+180E U+1832 U+1821 U+1822` | tei | -тэй | fem | any ending | — |
| ᠯᠤᠭ⟨MVS⟩ᠠ | `U+180E U+182F U+1824 U+182D U+180E U+1820` | luγ-a | лугаа | masc | any ending (literary) | — |
| ᠯᠦᠭᠡ | `U+180E U+182F U+1826 U+182D U+1821` | lüge | лүгээ | fem | any ending (literary) | ✓ |

May also be written *attached* to the stem — a stylistic choice in ordinary
text, and both are valid (so the linter must accept attached ᠲᠠᠢ without a
preceding connector). **Legal and other formal documents attach it**, and so
do the ordinals ᠳᠤᠭᠠᠷ/ᠳᠦᠭᠡᠷ and ᠳᠠᠬᠢ/ᠳᠡᠬᠢ on a number word (repository owner,
2026-10-11). The tools follow that: the converter attaches all six by
default with an option for the connector-joined form, and the linter checks
for the attached form in its formal mode only. The national rule (§2.3.6)
puts the line elsewhere, by function; that is recorded in `national-rule.md`
and not adopted.
ᠯᠤᠭ⟨MVS⟩ᠠ carries a word-internal MVS before its final ᠠ.

### 7. Directive — чиглэхийн тийн ялгал (-руу/-рүү/-луу/-лүү)

**Confirmed by a bichig reader, 2026-07-30.** School tables list it as a case;
in bichig it is the separate word ᠤᠷᠤᠭᠤ (uruγu,
`U+1824 U+1837 U+1824 U+182D U+1824`) joined by a plain space, not an MVS
particle — which is why it is absent from the UTN #57 registry. It is listed
again under [space-joined particles](#space-joined-particles-plain-u0020-never-mvs)
below; that entry and this one are the same fact.

| | |
|---|---|
| Bichig | **one form only** — ᠤᠷᠤᠭᠤ, whatever the stem's harmony |
| Cyrillic | four surface forms: -руу / -рүү / -луу / -лүү |
| Joining | always a plain space in bichig; **either** attached or spaced in Cyrillic, writer's choice |

The asymmetry is the point, and it is the kind of rule a converter gets wrong
by symmetry-seeking: **the four Cyrillic forms collapse to one bichig word.**
There is no feminine ᠦᠷᠦᠭᠦ. A converter that harmonises the suffix to the stem
— as it must for every other case in this table — produces a form that does not
exist. Ruled in the reader's own words: *"always urugu regardless of gender of
previous word."*

The Cyrillic-side freedom is the other half: монголруу and монгол руу are both
accepted input, and both convert to two bichig words. Consumers therefore need
a **clitic split**, not a suffix row — see the note in gege-converter's
`src/clitics.ts`.

Superseded: this section previously read "⚠ needs confirmation … excluded from
the linter dictionary v1 until verified", which had already been overtaken by
the 2026-07-27 ruling recorded 60 lines below it in this same file. Both are
now settled and cross-linked.

## Reflexive-possessive — хамаатуулах нөхцөл (-аа⁴)

| Bichig | Code points | Translit | Cyrillic | Gender | Use after | Reg |
|---|---|---|---|---|---|---|
| ᠪᠠᠨ | `U+180E U+182A U+1820 U+1828` | ban | -аа/-оо | masc | vowels | — |
| ᠪᠡᠨ | `U+180E U+182A U+1821 U+1828` | ben | -ээ/-өө | fem | vowels | — |
| ᠢᠶᠠᠨ | `U+180E U+1822 U+1836 U+1820 U+1828` | iyan | -аа/-оо | masc | consonants | ✓ |
| ᠢᠶᠡᠨ | `U+180E U+1822 U+1836 U+1821 U+1828` | iyen | -ээ/-өө | fem | consonants | ✓ |

Stacks after case suffixes (задлаг хэлбэр): ᠲᠠᠢ ᠪᠠᠨ = -тайгаа,
ᠶᠢᠨ ᠢᠶᠡᠨ = -нийхээ, etc. — each piece gets its own MVS. Fused
(нийлэг) forms exist for the dative: see ᠳᠠᠭᠠᠨ/ᠳᠡᠭᠡᠨ below.

## Plural — олон тооны дагавар

| Bichig | Code points | Translit | Cyrillic | Gender | Use after | Reg |
|---|---|---|---|---|---|---|
| ᠤᠳ | `U+180E U+1824 U+1833` | ud | -ууд | masc | consonants except н | ✓ |
| ᠦᠳ | `U+180E U+1826 U+1833` | üd | -үүд | fem | consonants except н | ✓ |
| ᠨᠤᠭᠤᠳ | `U+180E U+1828 U+1824 U+182D U+1824 U+1833` | nuγud | -ууд | masc | vowels, н | — |
| ᠨᠦᠭᠦᠳ | `U+180E U+1828 U+1826 U+182D U+1826 U+1833` | nügüd | -үүд | fem | vowels, н | ✓ |
| ᠨᠠᠷ | `U+180E U+1828 U+1820 U+1837` | nar | нар | masc | people/titles | — |

A stem ending in n takes ᠨᠤᠭᠤᠳ/ᠨᠦᠭᠦᠳ, not ᠤᠳ/ᠦᠳ: сонинууд is `sonin-nuγud`.
Ruled by the repository owner on 2026-10-11, following the national rule
(Appendix 1 §1.1.1 #1). Until then this table had ᠤᠳ/ᠦᠳ after every
consonant.

The same reader had given мэргэжилтнүүд with the bare form on 2026-07-26 and
re-ruled it on 2026-10-11: it is `merγeǰilten-nügüd`. The rule has no known
exception; gege-converter follows it as of 0.6.0.

**ᠨᠠᠷ has no feminine form.** Ruled by the repository owner on 2026-12-01, in
his own words: the plural нар *"is always masculine, has no feminine version"*.
It takes MVS before it and follows every host that has a plural in нар,
masculine and feminine alike: багш нар is `baγsi-nar`, эмч нар is `emchi-nar`,
дүү нар is `degüü-nar`. *masc* in its row is the suffix's own harmony, which the
endings after it follow (`emchi-nar-un`), not a condition on the word before it.
Nor is every нар this plural: хань нар (`qani-nar`) and эд нар (`ed1-nar`) are
plurals, хүн нар and охин нар are not (same ruling). The noun нэр "name",
`ner-e`, is another word.

**It carries a dissent.** The Unicode working group's 2015 list of suffixes
joined with NNBSP has both ᠨᠠᠷ and ᠨᠡᠷ (seen in a search extract; the document
itself was not opened), and this table had both until the ruling. Nothing else
consulted has the second: UTN #57 and the mongfontbuilder particle registry name
neither, *Монгол толь* gives only `nar` under НАР II and has no plural нэр, and
the national rule of 2026 names only нар. The ruling stands deliberately, as
ᠤᠷᠤᠭᠤ's does: MVS before ᠨᠡᠷ is wrong here, against the one list that has it.
The two draw the same, so only the code points tell them apart.

## Fused and clitic combinations (registry-confirmed)

| Bichig | Code points | Translit | Cyrillic | Meaning | Reg |
|---|---|---|---|---|---|
| ᠳᠠᠭᠠᠨ | `U+180E U+1833 U+1820 U+182D U+1820 U+1828` | daγan | -даа/-доо | dative + reflexive | ✓ |
| ᠳᠡᠭᠡᠨ | `U+180E U+1833 U+1821 U+182D U+1821 U+1828` | degen | -дээ/-дөө | dative + reflexive | ✓ |
| ᠠᠴᠠᠭᠠᠨ | `U+180E U+1820 U+1834 U+1820 U+182D U+1820 U+1828` | achaγan | -аасаа | ablative + reflexive | ✓ |
| ᠲᠠᠢᠭᠠᠨ | `U+180E U+1832 U+1820 U+1822 U+182D U+1820 U+1828` | taiγan | -тайгаа | comitative + reflexive | — |
| ᠲᠡᠢᠭᠡᠨ | `U+180E U+1832 U+1821 U+1822 U+182D U+1821 U+1828` | teigen | -тэйгээ | comitative + reflexive | — |
| ᠳᠤᠨᠢ | `U+180E U+1833 U+1824 U+1828 U+1822` | duni | -д нь | dative + 3p poss. | ✓ |
| ᠳᠦᠨᠢ | `U+180E U+1833 U+1826 U+1828 U+1822` | düni | -д нь | dative + 3p poss. | ✓ |
| ᠲᠦᠨᠢ | `U+180E U+1832 U+1826 U+1828 U+1822` | tüni | -т нь | dative + 3p poss. | ✓ |
| ᠳᠠᠬᠢ | `U+180E U+1833 U+1820 U+182C U+1822` | daqi | -дахь | "located at" | ✓ |
| ᠳᠡᠬᠢ | `U+180E U+1833 U+1821 U+182C U+1822` | deqi | -дэхь | "located at" | ✓ |
| ᠳᠤᠭᠠᠷ | `U+180E U+1833 U+1824 U+182D U+1820 U+1837` | duγar | -дугаар | ordinal | ✓ |
| ᠳᠦᠭᠡᠷ | `U+180E U+1833 U+1826 U+182D U+1821 U+1837` | düger | -дүгээр | ordinal | ✓ |

Expected-but-unregistered harmonic mates (valid, no special shaping, hence
absent from the registry): ᠲᠠᠭᠠᠨ/ᠲᠡᠭᠡᠨ (-таа/-тээ after hard finals),
ᠡᠴᠡᠭᠡᠨ (-ээсээ), ᠲᠤᠨᠢ (-т нь masc).

ᠲᠠᠢᠭᠠᠨ/ᠲᠡᠢᠭᠡᠨ are the comitative stack written as one suffix — -tai-ban and
-tei-ben conjoined because one is easier to write than two (bichig reader,
2026-10-11). Like ᠲᠠᠢ itself they shape by default rules, hence `Reg —`.

They are six letters, with a single i. On paper the i after a vowel is drawn
with two strokes (шилбэ), which is why the national rule's appendix spells
them with seven and why the sound is traditionally analysed as y + i. In
Unicode that doubling is the font's work, not the writer's: UTN #57 gives
medial I a two-stroke variant under the condition `vowel_devsger`, and Noto
shapes a lone U+1822 after a vowel as `u1822.II.medi`. The same holds for
сайн, which is `sain` and never `sayin` or `saiin`. Typing the y as well
adds a third stroke.

## Space-joined particles (plain U+0020, never MVS)

| Bichig | Code points | Cyrillic | Meaning | Reg |
|---|---|---|---|---|
| ᠤᠤ | `U+1824 U+1824` | уу | question particle | ✓ |
| ᠦᠦ | `U+1826 U+1826` | үү | question particle | ✓ |
| ᠪᠦᠦ | `U+182A U+1826 U+1826` | бүү | prohibitive (preposed) | ✓ |
| ᠦᠭᠡᠢ | `U+1826 U+182D U+1821 U+1822` | үгүй / Cyrillic -гүй | negation ("without") | — |
| ᠰᠢᠭ | `U+1830 U+1822 U+182D` | шиг | comparative "like/as" | — |
| ᠤᠷᠤᠭᠤ | `U+1824 U+1837 U+1824 U+182D U+1824` | руу / рүү / луу / лүү | directive "towards" — one bichig form for all four | — |
| ᠰᠠᠨ | `U+1830 U+1820 U+1828` | сан | wish/regret modal | — |
| ᠰᠡᠨ | `U+1830 U+1821 U+1828` | сэн | wish/regret modal | — |

The last four were ruled by a bichig reader on 2026-07-27, from a corpus draw
of the letter runs a linter could not account for. Support outside the ruling:
the CeLCAR Mongolian grammar files **шиг** under "postpositions of comparison:
шиг, мэт", and it is absent from L2/17-036 Appendix IV.

**ᠤᠷᠤᠭᠤ carries a dissent.** Appendix IV *does* list it — under "DIRECTIVE
CASE (may or may not use NNBSP)", i.e. the connector is tolerated there —
and Wiktionary's руу notes that directive-case forms take a space only
because the case developed recently. Treating a connector before it as an
error therefore goes further than the source does. Put to the reader again on
2026-07-27 with the conflict spelled out, and the ruling stands deliberately:
gege-linter warns and offers a fix to a plain space. With the plural ᠨᠠᠷ
([above](#plural--олон-тооны-дагавар)), this is where a gege-mn tool is knowingly stricter than a
published source.

**The vocative ᠠ/ᠡ carries the same dissent.** Appendix IV's VOCATIVE CASE
entry is a *single* ᠠ / ᠡ, which matches the reader exactly, but writes it
with the connector. Ruled 2026-07-27: "let's just use regular space with
singular a or e." So a space is correct here and a connector is not, against
the only source that lists the form. The related Cyrillic ambiguity — why
corpus text is full of doubled аа where a single vocative a belongs — is in
`orthography.md` under vowel sequences, because it explains an artifact, not a
suffix.

**ᠰᠠᠨ/ᠰᠡᠨ is only the modal.** The reader separated two morphemes that look
identical in Cyrillic: the wish/regret particle of *тэгэх юм сан*, which is
written apart and is what these rows are, and the past-tense participle
-сан/-сон/-сэн/-сөн, which attaches **inside** the word as `gsan`/`gsen` and
takes neither a connector nor a space. A connector-split ᠰᠠᠨ is wrong under
either reading.

ᠦᠭᠡᠢ (ügei) is an ordinary separate word, never connector-joined (ruled
2026-07-25): bichig does not make Cyrillic's -гүй contraction — санамсаргүй
is written ᠰᠠᠨᠠᠮᠰᠠᠷ ᠦᠭᠡᠢ with a plain space. Unlike ᠤᠤ/ᠦᠦ it has no
particle-shaping registration in UTN #57 (it keeps normal word-initial
forms), and no particle inventory in any era (NNBSP-based MLREQ included)
lists it. `space-before-suffix` must treat a space before it as correct;
MVS before it is the error.

This is about negating a word, not about every word that ends in -гүй. A few
have long since become words of their own and are written as one: эзгүй
("deserted"), ашгүй, бүсгүй ("woman", which is not a negation of anything).
Nobody writes them with a separate үгүй even in Cyrillic, so they are a plain
adjective and noun, not a stem plus ᠦᠭᠡᠢ (repository owner, 2026-10-11; the
national rule §2.3.7 names the same three as a set kept together by custom).
A converter needs them as dictionary words; no rule should split them.

ᠦᠭᠡᠢ is also **invariantly feminine** — it has no masculine counterpart and
does not harmonise to the preceding stem, so ᠠᠪᠤ ᠦᠭᠡᠢ (аавгүй) pairs a
masculine stem with a feminine particle and that is correct (confirmed
2026-07-26). Consequence for anything inferring harmony from letter choice:
read the **stem only**. Tungaamal writes this particle with its feminine-g
letter U+1889 unconditionally, so a whole-string reading tags every -гүй
word feminine regardless of what the stem actually is.

## Possessive clitics (added 2026-07-25, corpus-verified)

Standard detached clitics, MVS-joined; absent from the shaping registry only
because they need no special letter forms. Found missing when corpus-linting
gege.mn's blog (ᠳᠠᠷᠠᠭ⟨MVS⟩ᠠ ᠨᠢ etc. warned).

**Open question, raised by the reader on 2026-07-27:** whether ᠨᠢ and ᠮᠢᠨᠢ
belong here as connector-joined at all — they accepted ᠳᠠ/ᠳᠡ without
hesitation but not these. Two things bear on it and neither settles it.
L2/17-036 Appendix IV does **not** list ni, mini or chini; its scope is case
suffixes, so that is an argument from silence. UTN #57 is more suggestive: its
letter-n table carries a particle rule reading *"n — if follows an MVS:
Particle"*, and the document names the particle *–ni* explicitly, transcribed
with the connector — but it says so of **Todo**, not Hudum. Worth a grammar
source before anything moves.

| Bichig | Code points | Translit | Cyrillic | Meaning |
|---|---|---|---|---|
| ᠨᠢ | `U+180E U+1828 U+1822` | ni | нь | 3p possessive |
| ᠮᠢᠨᠢ | `U+180E U+182E U+1822 U+1828 U+1822` | mini | минь | 1sg possessive |
| ᠴᠢᠨᠢ | `U+180E U+1834 U+1822 U+1828 U+1822` | chini | чинь | 2sg possessive |
| ᠮᠠᠨᠢ | `U+180E U+182E U+1820 U+1828 U+1822` | mani | маань | 1pl possessive |
| ᠲᠠᠨᠢ | `U+180E U+1832 U+1820 U+1828 U+1822` | tani | тань | 2pl possessive |
| ᠠᠨᠤ | `U+180E U+1820 U+1828 U+1824` | anu | ану | 3p possessive, older form (masc) |
| ᠢᠨᠦ | `U+180E U+1822 U+1828 U+1826` | inü | инү | 3p possessive, older form (fem) |

The last four were added on 2026-10-11 on the repository owner's ruling that
the whole family follows минь and чинь: маань and тань are their plural
counterparts, ану and инү the older forms of нь. The national rule lists all
of them as possessive endings written after the word (Appendix 2), without
saying how they are joined; the Unicode shaping data lists none of the seven,
because none needs a special letter shape.

The same corpus scan surfaced two encoding bugs in gege.mn, both ruled by
its author 2026-07-25: (1) the blog wrote санамсаргүй with an MVS before
ᠦᠭᠡᠢ — fix is MVS → plain space (see the space-joined particles section);
(2) the landing page wrote plural захидлууд with an FVS1 inside the suffix
(`U+180E U+1824 U+180B U+1833`) — registered in UCD as U's "second form",
but redundant since particle shaping after the connector is automatic, and
therefore incorrect. The rule's stray-FVS strip fix repairs exactly this.

## Verb suffixes are NOT in this registry (noted 2026-07-27)

Everything above is **nominal** — case, reflexive, plural, clitics, particles.
There is no verb morphology here at all: no participles, converbs, tense or
negation. The one verb-adjacent row is `daγ`/`deγ` in the table below, and it is
marked low confidence.

That is a real gap, not an oversight of documentation. Anyone adding verb
suffixes should add them **here**, with sources, so both consumers get them.

Until then, `@gege-mn/gege-converter` carries its own
`src/data/verb-suffixes.ts`, and that table is explicitly **not** canonical: its
Classical column was *mined from attested pairs* by
`scripts/mine-verb-suffixes.mjs` rather than sourced, and every row records how
many times the pairing was seen. It should be replaced by a sourced table here
the moment one exists. Two findings from that mining worth keeping:

- **`-сан`/`-сон` → `γsan`** at 94–100% over 25 attestations, independently
  confirmed by a bichig reader the same day.
- **`-аад`/`-ээд`, the perfective converb, has zero attestations** in a lemma
  dictionary — it is an inflection, so it never appears as a headword. It cannot
  be established from dictionary data at all and needs a grammar source.

## Registry entries not yet in scope

MVS-joined particles present in the UTN #57 registry but outside the current
tables — candidates for a later expansion pass:

| Translit | Bichig | Cyrillic (best guess) | Confidence |
|---|---|---|---|
| chu / chü | ᠴᠤ / ᠴᠦ | ч ("also/even") | high; house ruling (owner): always after MVS, never a plain space |
| yüm | ᠶᠦᠮ | юм | high |
| yümsen | ᠶᠦᠮᠰᠡᠨ | юмсан | medium |
| da / de | ᠳᠠ / ᠳᠡ | archaic dative -да/-дэ | medium |
| yügen | ᠶᠦᠭᠡᠨ | -ийгээ (refl. acc.)? | low |
| nügen | ᠨᠦᠭᠡᠨ | ? | low |
| hü | ᠬᠦ | кү/хү emphatic (classical) | medium |

**Not the habitual -даг/-дэг.** The registry also has a `d a g` / `d e g`
shaping entry after MVS. This table once guessed it was the habitual verbal
ending and listed it as connector-joined. That was wrong and the row is gone
(repository owner, 2026-10-11): -даг is always written attached to the verb
stem, as verbal endings are, and has no standalone form — явдаг is `yabudaγ`,
and a connector before it is an error, not a style. What the registry entry is
for remains unidentified; a shaping entry only says how a font draws the
sequence if someone writes it, not that writing it is correct.

## Case-bound possession, and three more from Appendix IV

Added 2026-07-27 after diffing the registry against **L2/17-036 Appendix IV**,
"Mongolian suffixes as connected by NNBSP" — the 2017 proposal by Eck, West,
Sanlig, Siqinbilige and Ou Rileke that produced U+180F, and the only published
enumeration of connector-joined suffixes.

| Bichig | Code points | Translit | Cyrillic | Meaning | Reg |
|---|---|---|---|---|---|
| ᠬᠢ | `U+180E U+182C U+1822` | qi | -ынх / -ных | case-bound possession | — |
| ᠬᠢᠨ | `U+180E U+182C U+1822 U+1828` | qin | -ынхан / -ныхан | the same, of people | — |
| ᠶᠤᠭᠠᠨ | `U+180E U+1836 U+1824 U+182D U+1820 U+1828` | yuγan | ? | reflexive + accusative | ✓ |
| ᠯᠠ | `U+180E U+182F U+1820` | la | л | emphatic particle | — |
| ᠯᠡ | `U+180E U+182F U+1821` | le | л | emphatic particle | — |

**ᠬᠢ/ᠬᠢᠨ** are doubly attested: Appendix IV lists both under "case-bound
possession case", and a bichig reader ruled ᠬᠢ a real suffix twice on
2026-07-27 (анчдынх, холтосныхоо) without having seen the document. It stacks
outside a genitive and takes a reflexive outside itself — холтос-ных-оо — hence
the `possession` category, sitting between case and reflexive in the chain.
`Reg —` for both because they are q-initial: UTN #57's particle shaping only
reaches particles beginning a/e/i/u/ü/d/y/n, so it could never list them
whatever their status, and its silence is not evidence. **ᠶᠤᠭᠠᠨ** is the
masculine mate of ᠶᠦᠭᠡᠨ; its absence was an oversight.

**ᠯᠠ/ᠯᠡ is the weakest-sourced row in this file.** No inventory lists it either
way, in any era. It is here on a reader's ruling of 2026-07-27, made on class
membership rather than a citation, and the reader recorded their own
uncertainty. The tempting counter-argument — "Cyrillic writes л apart, so
bichig should space it" — is a trap: нь, минь, чинь and даа are all written
apart in Cyrillic and connector-joined in bichig, and are already in this
file. The same reader also asked, in the same breath, whether ᠨᠢ and ᠮᠢᠨᠢ
really belong as connector-joined; see the note under Provenance. If any row
here is later overturned, expect it to be this one.

## Provenance & the registry caveat

- **mongfontbuilder `particles.json` is a *shaping* registry, not a
  suffix dictionary.** Each of its 47 MNG entries maps a particle to the
  letter indices that take particle-specific written forms. Particles whose
  letters all shape by default rules (ᠪᠠᠷ, ᠲᠠᠢ, ᠲᠤᠷ, ᠨᠤᠭᠤᠳ, ᠡᠴᠡ,
  ᠪᠠᠨ …) are simply absent. It therefore *validates* entries it contains
  but cannot *refute* ones it lacks. The `unknown-suffix` dictionary must be
  this document's tables, not that file alone.
- Sources: Unicode 16.0 core spec §13.5 · UTN #57 v4 `utn57-mong-4.pdf`
  (2024-08-14) · `Kushim-Jiang/mongfontbuilder` `data/particles.ts` (fetched
  2026-07-25) · Mongolian school grammar tables (тийн ялгал / ерөнхийлөн
  хамаатуулах charts, `.tmp/`, collected 2026-07-25) · `suffixes.csv`
  (hand-compiled, errata below).

## Errata found in suffixes.csv (2026-07-25 audit)

1. **Mixed connectors**: rows 7–10 and 17–22 used legacy NNBSP (U+202F);
   the rest used MVS. Normalized to MVS throughout this doc.
2. **Rows 7–8 mislabeled**: ᠢᠶᠠᠨ/ᠢᠶᠡᠨ were tagged genitive (-ийн/-ын);
   they are the reflexive-possessive (-аа⁴ after consonant stems).
   Confirmed by the ерөнхийлөн хамаатуулах chart and the registry.
3. **Row 28 corrupted** (тэй): cell contained `TA E OE ⟨MVS⟩ BA E NA` —
   U+1825 (OE) typo for U+1822 (I), plus a stray ᠪᠡᠨ pasted in from
   row 30. Correct form: `U+180E U+1832 U+1821 U+1822`.
4. **Row 29 truncated** (тай бан → -тайгаа): only ᠲᠠᠢ present; the
   ` ᠪᠠᠨ` part was missing.
5. **Row 30** (тэй бэн): same OE-for-I typo as row 28.
6. **Coverage gaps**: ablative, directive, standalone ᠪᠠᠨ/ᠪᠡᠨ, plural
   ᠨᠠᠷ, question particles, and fused forms were absent — added above. (ᠨᠡᠷ was
   added with ᠨᠠᠷ and removed on 2026-12-01; see [Plural](#plural--олон-тооны-дагавар).)
7. Confirmed correct: the hard-final list **б, г, р, с, д** (rows 23–26)
   matches the school tables exactly; genitive/accusative/instrumental/
   plural conditions all check out.

## Linter implications

- `unknown-suffix` (rule 7): after MVS, the following letter run must match
  a table entry above (longest-match). Warn, not error — the tables are
  believed complete for standard Hudum, but Ali Gali/foreign text exists.
- `space-before-suffix` (rule 8, shipped in gege-linter 0.10.0): plain space
  followed by a dictionary suffix → "did you mean MVS?" — but **whitelist
  ᠤᠤ/ᠦᠦ/ᠪᠦᠦ** (space is correct) and standalone-word homographs (ᠤᠷᠤᠭᠤ). After
  a bichig word it is a warning with a fix (GL1301). It is a hint with no fix
  (GL1302) for a suffix that is also a word, and, since 0.14.0 (house ruling,
  2026-11-30), after a Latin word, a number, or a closed bracket or quotation
  mark: nothing there says whether a suffix or a word is meant.
- `mvs-context`: MVS before a dictionary suffix is never an error; with
  nothing, whitespace or an opening bracket or quotation mark before it, a hint
  (GL0202, 0.14.0).
- Comitative ᠲᠠᠢ/ᠲᠡᠢ attached directly to a stem is valid — no diagnostic.
- Machine-readable form: vendor these tables as `src/data/suffixes.json`
  (generated, with provenance header) when implementing.

## Word-forming suffixes are NOT in this registry (noted 2026-07-30)

Same boundary as the verb suffixes above, for the same reason: this registry is
**inflection** — case, reflexive, plural, clitics — and derivational morphology
is a different system that the shaping tables do not cover.

The one a consumer has ruled so far, recorded here so the fact has a home even
though the package does not carry it:

| Cyrillic | Classical | Joining | Note |
|---|---|---|---|
| -лаг / -лэг / -лог / -лөг | `lig` | attached, no connector | **One form for all four surfaces** |

Ruled by a bichig reader 2026-07-30: *"in cyrillic, it's загвар + лаг, exactly
same logic as style + ish => stylish. in similar suffixes, it's always 'лиг'
ending, e.g., оюунлаг = оюун + лаг = ойунлиг"* — so загварлаг is ᠵᠠᠭᠪᠤᠷᠯᠢᠭ
`zaγburlig`, one word. Corroborated by the official Нэр үгийн хувилал table.

**This is the second suffix found this week whose four Cyrillic surfaces
collapse to one bichig form**, after the directive. Both break the symmetry
every other row in this file has, and a converter that harmonises by reflex
gets both wrong.

## Fused case-possessive forms are compositions, not entries

-ынхаа/-ийнхээ (Тийн ялгалтай хамаатуулах нөхцөл, Харьяалах column) is the
genitive followed by the reflexive, and **the Cyrillic х has no counterpart in
bichig at all**: ангийнхаа is анги + ийн + аа = ᠠᠩᠭᠢ⟨MVS⟩ᠶᠢᠨ⟨MVS⟩ᠢᠶᠠᠨ,
`angγi-yin-iyan` (reader, 2026-07-30).

Every part is already a row above — `yin`/`un`/`ün`/`u`/`ü` and
`iyan`/`iyen`/`ban`/`ben` — so nothing is added here. Recorded because a
consumer checking its Classical column against this registry will otherwise
look up the concatenation, find nothing, and conclude the registry is missing
an entry rather than that it holds the parts. The reflexive allomorph follows
what the genitive left behind: `iyan`/`iyen` after the n of `yin`/`un`/`ün`,
`ban`/`ben` after the bare vowel of `u`/`ü`.
