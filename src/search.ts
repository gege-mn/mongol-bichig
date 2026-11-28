/**
 * Search keys for Mongol bichig: what a word looks like, not how it was typed.
 *
 * Hudum draws several letters the same way, so one word reaches a database typed many ways:
 * ᠮᠣᠩᠭᠣᠯ, ᠮᠣᠩᠭᠤᠯ, ᠮᠤᠩᠭᠣᠯ and ᠮᠤᠩᠭᠤᠯ look identical (o and u share every non-initial form), and
 * so do NA A YA+FVS1 MA A and NA A I+FVS3 MA A. Text is shaped with the Hudum rules of the
 * national standard (GB/T 25914—2023 as mongfontbuilder's data encodes it; see `shape.ts`) and
 * written down as the written units it is drawn with, so every spelling drawn the same way gets
 * the same key. Index the key beside the text and search it with the key of the query.
 *
 * Todo, Sibe, Manchu and the Ali Gali sets are shaped as mongfontbuilder composes them. Which
 * writing system a word is in is the `locale` option of every function that shapes: by default
 * (`'auto'`) each word is shaped as the first of MNG, TOD, SIB, MCH, MNGx, TODx, MCHx whose letters
 * hold all of its letters (else the one holding most), so a word of Hudum letters is Hudum, a
 * Todo letter makes it Todo, a Manchu letter Manchu, a Sibe letter Sibe (the letters the two
 * share are Unicode's SIBE letters), an Ali Gali letter the Ali Gali set of the letters around
 * it. A locale given shapes every word as that one. Index and query with the same option.
 *
 * Two derived forms, the second from the first:
 *
 * - `presentation(text)`: the written units of every bichig word, readable and stable, made to
 *   be stored beside the text. `parsePresentation` reads it back.
 * - `shapeKey(text)`, or `shapeKeyOf(presentation)` from a stored presentation: the search
 *   tokens. The two are equal by construction, so a database that stores only the presentation
 *   can rebuild its keys without the original text.
 *
 * The presentation format, stable until SHAPE_KEY_VERSION changes:
 *
 * - Written units by their mongfontbuilder names (`M O A G Hx O L`), one space between. A
 *   letter no unit is drawn for (an Ali Gali mark) is `u` and its code point (`u1885`); no unit
 *   name starts with a small letter.
 * - A word of another writing system starts with its locale and a colon (`TOD: G E G E Lv A`);
 *   a Hudum word has no mark.
 * - Within a word, ` - ` where an MVS or NNBSP separates a suffix, ` _ ` where an MVS sets off
 *   a chachlag a or e: the two gaps a reader sees. Words are separated by ` | `.
 * - Joining positions are not carried: the units already differ where the positions draw
 *   differently, and the keys need nothing more.
 * - Only bichig words appear. Latin, Cyrillic, digits and punctuation are dropped, and so are
 *   nirugu, ZWJ, ZWNJ and an FVS that selected nothing, which draw no written unit.
 *
 * The key format, stable until SHAPE_KEY_VERSION changes (bump it and reindex):
 *
 * - Space-separated tokens of ASCII `[a-z0-9]`, which every tokenizer keeps whole: SQLite FTS5
 *   unicode61, Postgres `simple`, MySQL InnoDB FULLTEXT.
 * - One token per piece of a word, the pieces cut where the presentation has `-` or `_`, after
 *   the whole word is shaped: stem and suffix are shaped in context but searchable apart, the
 *   stem alone finding every suffixed form and stem and suffix together finding it as a phrase.
 *   NNBSP is read as MVS before shaping: the two draw identically in current fonts.
 * - Only bichig words make tokens, so no word of another script can collide with one: index
 *   ordinary text in its own column.
 * - A token is the prefix of its writing system and one code per written unit: `mb` Hudum,
 *   `tod` Todo, `sib` Sibe, `mch` Manchu, an Ali Gali set the prefix of the one it extends. The
 *   prefixes are prefix-free, so the keys of two writing systems never meet, and a token is at
 *   least three characters and never an English stopword (MySQL drops both by default). Codes
 *   are prefix-free: a unit of one capital is its small letter (`A` → `a`); a capital and one
 *   more character is `0` and both in small letters (`Aa` → `0aa`, `K2` → `0k2`); a capital and
 *   two more, `1` and all three. A letter drawn as no unit is `9` and its four hex digits
 *   (`91885`).
 */

import { MVS } from './chars.js';
import { scripts } from './data/scripts.js';
import { type ScriptLanguage, shapeHudum, shapeScript, unitsOf } from './shape.js';
import { connectorSuffixes } from './suffixes.js';

/** Bump when a key or a presentation could change for the same text; then rebuild them all. */
export const SHAPE_KEY_VERSION = 1;

/** A writing system other than Hudum, by its mongfontbuilder locale: Hudum Ali Gali (`MNGx`),
 * Todo, Todo Ali Gali, Sibe, Manchu and Manchu Ali Gali. */
export type ScriptLocale = 'MNGx' | 'TOD' | 'TODx' | 'SIB' | 'MCH' | 'MCHx';

/** Hudum (`MNG`) or another writing system. */
export type SearchLocale = 'MNG' | ScriptLocale;

export interface ShapeOptions {
  /**
   * The writing system each word is shaped as. `'auto'`, the default, reads it off the word's
   * letters (see the module); a locale shapes every word as that writing system. The index and
   * the query must be keyed with the same option, or the same word keys apart.
   */
  readonly locale?: 'auto' | SearchLocale;
}

/** One piece of a word: its written units, and the gap that ends it, if one does. */
export interface PresentationPiece {
  readonly units: readonly string[];
  /** `-` a suffix separated by MVS or NNBSP, `_` the MVS before a chachlag a or e. */
  readonly gap?: '-' | '_';
}

/** A bichig word as it is drawn: its pieces in order, and the writing system it was shaped as
 * unless that is Hudum. */
export type PresentationWord = readonly PresentationPiece[] & { readonly locale?: ScriptLocale };

const LETTER = /[\u1820-\u18AA]/u;

const GAP: Readonly<Record<string, '-' | '_'>> = {
  mvs: '-',
  'mvs.wide': '-',
  nnbsp: '-',
  'mvs.narrow': '_',
};

// A run of what a bichig word is made of: the letters of every Mongolian script, the Sibe
// syllable boundary marker, nirugu, the FVS, MVS, NNBSP and the two joiners. Digits and
// punctuation end a word.
const WORD = /[\u1807\u180A-\u180F\u1820-\u18AA\u202F\u200C\u200D]+/gu;

// Default-ignorable characters a shaper joins straight through (ZWSP, soft hyphen, BOM, word
// joiner, bidi marks, variation selectors, tags), common in text pasted from the web. Left in,
// they would cut one drawn word into two keys. The Mongolian selectors and ZWJ/ZWNJ shape the
// word and are kept.
const TRANSPARENT = /(?![\u180B-\u180F\u200C\u200D])\p{Default_Ignorable_Code_Point}/gu;

/**
 * The longest run, in code points, that is shaped as one word. Shaping time grows with the square
 * of a run's length, and no word comes near this; a longer run is not a word and gets no key, so
 * a hostile text cannot spend seconds of CPU.
 */
export const MAX_WORD_LENGTH = 256;

function wordsOf(text: string): string[] {
  const words: string[] = [];
  for (const [word] of text.replace(TRANSPARENT, '').replaceAll('\u202F', MVS).matchAll(WORD)) {
    // Every character WORD matches is in the BMP, so its length counts code points.
    if (LETTER.test(word) && word.length <= MAX_WORD_LENGTH) words.push(word);
  }
  return words;
}

// ── which writing system a word is in ───────────────────────────────────────

const LANGUAGE: Readonly<Record<SearchLocale, ScriptLanguage>> = {
  MNG: 'MNG',
  MNGx: 'MNG',
  TOD: 'TOD',
  TODx: 'TOD',
  SIB: 'SIB',
  MCH: 'MCH',
  MCHx: 'MCH',
};

/** The token prefix of each writing system; an Ali Gali set keys with the one it extends. */
const FAMILY: Readonly<Record<SearchLocale, string>> = {
  MNG: 'mb',
  MNGx: 'mb',
  TOD: 'tod',
  TODx: 'tod',
  SIB: 'sib',
  MCH: 'mch',
  MCHx: 'mch',
};

// The order `auto` tries the writing systems in: Hudum, then the writing systems a letter of
// their own names, then the Ali Gali sets. Sibe comes before Manchu because the letters the two
// share are Unicode's SIBE letters; a word is Manchu only with a MANCHU letter (U+1873–1877).
const AUTO: readonly SearchLocale[] = ['MNG', 'TOD', 'SIB', 'MCH', 'MNGx', 'TODx', 'MCHx'];

let REPERTOIRES: ReadonlyMap<SearchLocale, ReadonlySet<number>> | undefined;
let KNOWN: ReadonlySet<number> | undefined;

function repertoires(): ReadonlyMap<SearchLocale, ReadonlySet<number>> {
  if (!REPERTOIRES) {
    const own = (l: SearchLocale): readonly number[] => scripts.letters[l] ?? [];
    // An Ali Gali set writes the letters of the writing system it extends beside its own.
    REPERTOIRES = new Map(
      AUTO.map((l) => [l, new Set([...own(l), ...(l.endsWith('x') ? own(LANGUAGE[l]) : [])])]),
    );
    KNOWN = new Set(AUTO.flatMap(own));
  }
  return REPERTOIRES;
}

/** The writing system `auto` shapes a word as: the first whose letters hold all of the word's. */
function detect(word: string): SearchLocale {
  const sets = repertoires();
  const letters: number[] = [];
  for (const ch of word) {
    const cp = ch.codePointAt(0) ?? 0;
    if (KNOWN?.has(cp)) letters.push(cp);
  }
  if (letters.every((cp) => cp >= 0x1820 && cp <= 0x1842)) return 'MNG';
  let best: SearchLocale = 'MNG';
  let most = -1;
  for (const locale of AUTO) {
    const set = sets.get(locale) as ReadonlySet<number>;
    const held = letters.filter((cp) => set.has(cp)).length;
    if (held === letters.length) return locale;
    // No writing system has every letter: the one with the most of them.
    if (held > most) {
      best = locale;
      most = held;
    }
  }
  return best;
}

const localeOf = (word: string, options: ShapeOptions): SearchLocale =>
  options.locale === undefined || options.locale === 'auto' ? detect(word) : options.locale;

const shape = (word: string, locale: SearchLocale): string[] =>
  locale === 'MNG' ? shapeHudum(word) : shapeScript(word, LANGUAGE[locale]);

// ── the presentation ────────────────────────────────────────────────────────

const OPAQUE = /^u[0-9A-F]{4}$/;
const UNIT = /^(?:[A-Z][a-z0-9]{0,2}|u[0-9A-F]{4})$/;
const LOCALE_TAG = /^(MNGx|TODx?|SIB|MCHx?):$/;

/** A letter no written unit is drawn for, as its `uXXXX` (an Ali Gali mark after an FVS too). */
function opaqueOf(glyph: string): string | undefined {
  const base = glyph.split('.')[0] ?? '';
  if (!OPAQUE.test(base) || unitsOf(glyph).length) return undefined;
  return LETTER.test(String.fromCodePoint(Number.parseInt(base.slice(1), 16))) ? base : undefined;
}

const unitsOfGlyph = (glyph: string): string[] => {
  const opaque = opaqueOf(glyph);
  return opaque ? [opaque] : unitsOf(glyph);
};

function presentWord(word: string, locale: SearchLocale): PresentationWord {
  const pieces: PresentationPiece[] = [];
  let units: string[] = [];
  for (const glyph of shape(word, locale)) {
    const gap = GAP[glyph];
    if (gap) {
      pieces.push({ units, gap });
      units = [];
    } else units.push(...unitsOfGlyph(glyph));
  }
  if (units.length) pieces.push({ units });
  return locale === 'MNG' ? pieces : Object.assign(pieces, { locale });
}

/** The bichig words of a text as they are drawn. */
export function presentationWords(text: string, options: ShapeOptions = {}): PresentationWord[] {
  const words: PresentationWord[] = [];
  for (const word of wordsOf(text)) {
    const pieces = presentWord(word, localeOf(word, options));
    if (pieces.some((p) => p.units.length)) words.push(pieces);
  }
  return words;
}

/** Writes words in the presentation format (see the module). */
export function formatPresentation(words: readonly PresentationWord[]): string {
  return words
    .map((pieces) => {
      const units = pieces.flatMap((p) => (p.gap ? [...p.units, p.gap] : p.units));
      return (pieces.locale ? [`${pieces.locale}:`, ...units] : units).join(' ');
    })
    .join(' | ');
}

/** The written units of every bichig word of a text, to be stored beside it. See the module. */
export function presentation(text: string, options: ShapeOptions = {}): string {
  return formatPresentation(presentationWords(text, options));
}

/** Reads a presentation back into words. Throws on anything the format does not produce. */
export function parsePresentation(stored: string): PresentationWord[] {
  if (!stored.trim()) return [];
  return stored.split(' | ').map((word) => {
    const pieces: PresentationPiece[] = [];
    let units: string[] = [];
    const tokens = word.split(' ');
    const locale = LOCALE_TAG.exec(tokens[0] ?? '')?.[1] as ScriptLocale | undefined;
    for (const token of locale ? tokens.slice(1) : tokens) {
      if (token === '-' || token === '_') {
        pieces.push({ units, gap: token });
        units = [];
      } else if (UNIT.test(token)) units.push(token);
      else
        throw new Error(`not a presentation: ${JSON.stringify(token)} in ${JSON.stringify(word)}`);
    }
    if (units.length) pieces.push({ units });
    if (locale && !pieces.length) throw new Error(`not a presentation: ${JSON.stringify(word)}`);
    return locale ? Object.assign(pieces, { locale }) : pieces;
  });
}

function code(unit: string): string {
  if (OPAQUE.test(unit)) return `9${unit.slice(1).toLowerCase()}`;
  if (/^[A-Z]$/.test(unit)) return unit.toLowerCase();
  if (/^[A-Z][a-z0-9]$/.test(unit)) return `0${unit.toLowerCase()}`;
  if (/^[A-Z][a-z0-9]{2}$/.test(unit)) return `1${unit.toLowerCase()}`;
  throw new Error(`no key code for the written unit ${unit}`);
}

const token = (units: readonly string[], locale: SearchLocale = 'MNG'): string =>
  `${FAMILY[locale]}${units.map(code).join('')}`;

function keyOf(words: readonly PresentationWord[]): string {
  const tokens: string[] = [];
  for (const pieces of words)
    for (const { units } of pieces) if (units.length) tokens.push(token(units, pieces.locale));
  return tokens.join(' ');
}

/**
 * The written units a text is drawn with, in order, without a font: Hudum as the national
 * standard gives it, the other writing systems as mongfontbuilder composes them. A letter no
 * written unit is drawn for (an Ali Gali mark) is its glyph name (`u1880`); controls, spaces,
 * other scripts and runs longer than MAX_WORD_LENGTH add nothing.
 */
export function writtenUnits(text: string, options: ShapeOptions = {}): string[] {
  return wordsOf(text).flatMap((word) =>
    shape(word, localeOf(word, options)).flatMap(unitsOfGlyph),
  );
}

/** The shape key of a text: one token per drawn piece of each bichig word. See the module. */
export function shapeKey(text: string, options: ShapeOptions = {}): string {
  return keyOf(presentationWords(text, options));
}

/** The shape key rebuilt from a stored presentation; equal to `shapeKey` of the text. */
export function shapeKeyOf(stored: string): string {
  return keyOf(parsePresentation(stored));
}

// ── Query helpers ───────────────────────────────────────────────────────────

export interface QueryOptions extends ShapeOptions {
  /**
   * The last word is still being typed. Its last letter is drawn in final form, which it will
   * not keep once the word goes on, so that letter is dropped and the rest is matched as a prefix.
   * Not exact: a letter before it can still change its dots or gender once the next is typed.
   */
  readonly prefix?: boolean;
}

// Shapes are joined through, connectors part words; the same fold a site's text column wants.
const SELECTORS = /\u180A|\u180B|\u180C|\u180D|\u180F|\u200C|\u200D/g;

/**
 * Ordinary text folded for a text column: the selectors, joiners, nirugu and transparent
 * characters left out, MVS and NNBSP as spaces, lower case, white space collapsed. Never NFKC.
 * The default `fold` of `fts5Match`; index the text column with the same function.
 */
export function foldText(text: string): string {
  return text
    .replace(TRANSPARENT, '')
    .replace(SELECTORS, '')
    .replace(/[\u180E\u202F]/g, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** A query word as its tokens, in order, and whether its last token is a prefix. */
export interface QueryWord {
  readonly tokens: readonly string[];
  readonly prefix: boolean;
}

/**
 * The words of a query as key tokens. A word joined by MVS or NNBSP gives several tokens, which
 * must be found side by side. Words with nothing left to search are left out, so an empty
 * result means the query has no bichig to look for.
 */
export function queryWords(query: string, options: QueryOptions = {}): QueryWord[] {
  const words = presentationWords(query, options);
  const out: QueryWord[] = [];
  words.forEach((pieces, w) => {
    let units = pieces.map((p) => p.units).filter((u) => u.length);
    let prefix = options.prefix === true && w === words.length - 1;
    if (prefix) {
      if (pieces.at(-1)?.gap) {
        // The word ends on a connector: the stem is complete, but before a chachlag a or e its
        // last letter takes another form, so it stays a prefix.
        units = [...units.slice(0, -1), (units.at(-1) ?? []).slice(0, -1)];
        if (!units.at(-1)?.length) return;
      } else if (units.length > 1) {
        // A suffix being typed takes its own forms (a particle's) only once complete: match
        // the complete pieces before it.
        units = units.slice(0, -1);
        prefix = false;
      } else {
        units = [(units[0] ?? []).slice(0, -1)];
        // A single typed letter keys nothing: every word would match its empty prefix.
        if (!units[0]?.length) return;
      }
    }
    if (!units.length) return;
    out.push({ tokens: units.map((u) => token(u, pieces.locale)), prefix });
  });
  return out;
}

/** How a query is matched against an FTS5 table. */
export interface Fts5Options extends ShapeOptions {
  /** The last word is still being typed (see QueryOptions). */
  readonly prefix?: boolean;
  /**
   * Column names. `text` holds the ordinary text, folded by `fold`, and is where a word of any
   * other script (Latin, Cyrillic, digits) is looked for; leave it out to search the shape key
   * alone. `shape` defaults to 'shape'.
   */
  readonly columns?: { readonly text?: string; readonly shape?: string };
  /** What the text column was folded with when indexed, run over each query word: `foldText`
   * unless given. */
  readonly fold?: (word: string) => string;
}

// Whitespace separates query words; NNBSP is a suffix connector and stays inside its word.
const QUERY_WORD = /[^\S\u202F]+/;
const SEARCHABLE = /[\p{L}\p{N}]/u;
const COLUMN = /^[A-Za-z_][A-Za-z0-9_]*$/;

const quoted = (tokens: string, prefix: boolean): string =>
  `"${tokens.replaceAll('"', '""')}"${prefix ? ' *' : ''}`;

// A suffix typed after a plain space draws as a word of its own, so a text that spaces its
// suffixes keys them apart from the same text joined by MVS. The index keeps what was drawn; a
// query looks for both. Only the registry's connector suffixes count, keyed so look-alike
// spellings of a suffix count too.
let SUFFIX_KEYS: ReadonlySet<string> | undefined;
const isSuffix = (word: string): boolean => {
  SUFFIX_KEYS ??= new Set(connectorSuffixes.map((s) => shapeKey(s.sequence)));
  const key = shapeKey(word);
  return key !== '' && !key.includes(' ') && SUFFIX_KEYS.has(key);
};

const phraseOf = (words: readonly QueryWord[]): string => words.flatMap((w) => w.tokens).join(' ');

// The suffix registry is Hudum's: a word of another writing system has no other spellings.
const isHudum = (text: string, options: ShapeOptions): boolean =>
  wordsOf(text).every((word) => localeOf(word, options) === 'MNG');

/** The other spellings of a query word to look for in the shape column, as phrases. */
function spacings(word: string, before: string | undefined, options: ShapeOptions): string[] {
  if (!isHudum(word, options)) return [];
  const out: string[] = [];
  // Joined by MVS or NNBSP in the query: also as the same pieces set off by spaces.
  if (/[\u180E\u202F]/.test(word))
    out.push(phraseOf(queryWords(word.replace(/[\u180E\u202F]/g, ' '), options)));
  // A suffix set off by a space in the query: also as it draws joined to the word before.
  if (before !== undefined && isHudum(before, options) && isSuffix(word)) {
    const joined = queryWords(`${before}${MVS}${word}`, options).at(-1)?.tokens.at(-1);
    if (joined) out.push(joined);
  }
  return out.filter((p) => p !== '');
}

/**
 * An FTS5 MATCH expression for a query of any scripts. Every word must be found: a bichig word
 * in the shape column or the text column as written, any other word in the
 * text column. Each word is quoted, so nothing typed is read as an FTS5 operator. Rank with
 * `bm25()`, weighting text above shape. Returns '' when nothing is left to search,
 * and then MATCH must not run.
 */
export function fts5Match(query: string, options: Fts5Options = {}): string {
  const { text, shape = 'shape' } = options.columns ?? {};
  for (const name of [text, shape])
    if (name !== undefined && !COLUMN.test(name)) throw new Error(`not a column name: ${name}`);
  const fold = options.fold ?? foldText;
  const words = query.split(QUERY_WORD).filter((w) => w !== '');
  const parts: string[] = [];
  words.forEach((word, i) => {
    const prefix = options.prefix === true && i === words.length - 1;
    const either: string[] = [];
    // FTS5 reads a query only up to a NUL, which would leave the quote open.
    const folded = text === undefined ? '' : fold(word).replaceAll('\0', '').trim();
    if (text !== undefined && SEARCHABLE.test(folded))
      either.push(`{${text}} : ${quoted(folded, prefix)}`);
    // Punctuation or a digit inside a typed word parts its bichig runs; the index holds them
    // side by side, so they are one phrase.
    const drawn = queryWords(word, {
      prefix,
      ...(options.locale ? { locale: options.locale } : {}),
    });
    if (drawn.length) {
      const tokens = phraseOf(drawn);
      either.push(`{${shape}} : ${quoted(tokens, drawn.at(-1)?.prefix === true)}`);
      if (!prefix)
        for (const other of new Set(spacings(word, words[i - 1], options)))
          if (other !== tokens) either.push(`{${shape}} : ${quoted(other, false)}`);
    }
    if (either.length)
      parts.push(either.length === 1 ? (either[0] ?? '') : `(${either.join(' OR ')})`);
  });
  return parts.join(' AND ');
}
