import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { VENDORED_HASH } from '../src/data/scripts.js';
import {
  formatPresentation,
  fts5Match,
  MAX_WORD_LENGTH,
  parsePresentation,
  presentation,
  presentationWords,
  type SearchLocale,
  shapeKey,
  shapeKeyOf,
  writtenUnits,
} from '../src/search.js';
import { shapeScript, unitsOf } from '../src/shape.js';
import { type Namespace, notation, suiteCases } from './suite-cases.js';

const SUITES: readonly (readonly [string, SearchLocale, Namespace])[] = [
  ['core-todo.tsv', 'TOD', 'TOD'],
  ['core-todo-ali-gali.tsv', 'TODx', 'TOD'],
  ['core-sibe.tsv', 'SIB', 'SIB'],
  ['core-manchu.tsv', 'MCH', 'MCH'],
  ['core-manchu-ali-gali.tsv', 'MCHx', 'MCH'],
  ['core-hudum-ali-gali.tsv', 'MNGx', 'MNG'],
];

const LANGUAGE = { MNG: 'MNG', TOD: 'TOD', SIB: 'SIB', MCH: 'MCH' } as const;

/**
 * Suite rows the shaping answers differently from the standard, each with what Noto Sans
 * Mongolian 3.103 draws under the writing system's language system, measured with hb-shape.
 */
const KNOWN: Readonly<Record<string, string>> = {};

const cp = (...cps: number[]): string => String.fromCodePoint(...cps);

describe('the other writing systems against the standard suites', () => {
  for (const [file, locale, namespace] of SUITES) {
    it(`draws every case of ${file} as the standard expects (${locale})`, () => {
      const wrong: string[] = [];
      for (const c of suiteCases(file, namespace)) {
        const got = notation(shapeScript(c.text, LANGUAGE[namespace]));
        if (c.id in KNOWN) {
          expect(got, `${c.id} now matches: remove it from KNOWN`).not.toBe(c.expected);
          continue;
        }
        if (got !== c.expected)
          wrong.push(`${c.id} ${c.input}: expected ${c.expected}, got ${got}`);
      }
      expect(wrong).toEqual([]);
    });

    it(`keys ${file} through the search functions with the locale given`, () => {
      for (const c of suiteCases(file, namespace)) {
        const stored = presentation(c.text, { locale });
        expect(formatPresentation(parsePresentation(stored)), c.id).toBe(stored);
        expect(shapeKeyOf(stored), c.id).toBe(shapeKey(c.text, { locale }));
        for (const word of stored.split(' | ')) expect(word.startsWith(`${locale}: `)).toBe(true);
        const units = writtenUnits(c.text, { locale }).filter((u) => !/^u[0-9A-F]{4}$/.test(u));
        expect(units, c.id).toEqual(shapeScript(c.text, LANGUAGE[namespace]).flatMap(unitsOf));
      }
    });
  }

  it('reads back what auto writes, and rebuilds the key from it, on every suite case', () => {
    for (const [file, , namespace] of SUITES)
      for (const c of suiteCases(file, namespace)) {
        const stored = presentation(c.text);
        expect(formatPresentation(parsePresentation(stored)), c.id).toBe(stored);
        expect(shapeKeyOf(stored), c.id).toBe(shapeKey(c.text));
      }
  });
});

describe('the generated table', () => {
  it('was written from the vendored mongfontbuilder data (re-run gen:shaping:scripts)', () => {
    const digest = createHash('sha256');
    for (const name of [
      'aliases.json',
      'locales.json',
      'particles.json',
      'variants.json',
      'writtenUnits.json',
    ]) {
      digest.update(`${name}\0`);
      digest.update(readFileSync(new URL(`../vendor/mongfontbuilder/${name}`, import.meta.url)));
    }
    expect(digest.digest('hex').slice(0, 16)).toBe(VENDORED_HASH);
  });
});

// Todo ᡎᡅᡄ (gege), Sibe and Manchu letters, the Ali Gali ones.
const TODO_G = 0x184e;
const TODO_E = 0x1844;
const LVS = 0x1843;
const SIBE_K = 0x1863;
const SIBE_E = 0x185d;
const SIBE_U = 0x1860;
const MANCHU_I = 0x1873;
const ALI_GALI_I = 0x1888;
const ALI_GALI_KA = 0x1889;
const MANCHU_ALI_GALI_A = 0x1887;

const localeOf = (text: string): string | undefined => presentationWords(text)[0]?.locale;

describe('auto', () => {
  it('keeps a word of Hudum letters Hudum, unmarked', () => {
    const word = cp(0x182e, 0x1823, 0x1829, 0x182d, 0x1823, 0x182f);
    expect(localeOf(word)).toBeUndefined();
    expect(presentation(word)).toBe('M O A G Hx O L');
  });

  it('reads the writing system off a letter of its own', () => {
    expect(localeOf(cp(TODO_G, TODO_E, TODO_G, TODO_E, LVS, 0x1828))).toBe('TOD');
    expect(localeOf(cp(SIBE_K, 0x1820, SIBE_E))).toBe('SIB');
    expect(localeOf(cp(MANCHU_I, 0x1820))).toBe('MCH');
  });

  it('reads a letter Sibe and Manchu share as Sibe, a Manchu letter beside it as Manchu', () => {
    expect(localeOf(cp(0x1820, SIBE_U))).toBe('SIB');
    expect(localeOf(cp(MANCHU_I, SIBE_U))).toBe('MCH');
  });

  it('takes the Ali Gali set of the letters around an Ali Gali letter', () => {
    expect(localeOf(cp(0x1820, ALI_GALI_I))).toBe('MNGx');
    expect(localeOf(cp(ALI_GALI_KA, TODO_E))).toBe('TODx');
    expect(localeOf(cp(MANCHU_ALI_GALI_A, MANCHU_I))).toBe('MCHx');
  });

  it('decides each word apart', () => {
    const todo = cp(TODO_G, TODO_E);
    const hudum = cp(0x1828, 0x1823, 0x182e);
    expect(presentationWords(`${hudum} ${todo}`).map((w) => w.locale)).toEqual([undefined, 'TOD']);
  });

  it('shapes every word as the locale given, whatever its letters', () => {
    const hudum = cp(0x1828, 0x1823, 0x182e);
    expect(localeOf(presentation(hudum, { locale: 'MCH' }))).toBeUndefined();
    expect(presentation(hudum, { locale: 'MCH' })).toBe('MCH: N O M3');
    expect(presentation(hudum, { locale: 'TOD' })).toBe('TOD: N O M');
    expect(presentation(hudum, { locale: 'MNG' })).toBe('N O M');
  });
});

describe('keys of the other writing systems', () => {
  const hudum = cp(0x1828, 0x1823, 0x182e);

  it('never meet the keys of another writing system', () => {
    const keys = (['MNG', 'TOD', 'SIB', 'MCH'] as const).map((locale) =>
      shapeKey(hudum, { locale }),
    );
    expect(keys).toEqual(['mbnom', 'todnom', 'sibno0m3', 'mchno0m3']);
    // The prefixes are prefix-free: an FTS5 prefix query of one never reaches another.
    for (const a of ['mb', 'tod', 'sib', 'mch'])
      for (const b of ['mb', 'tod', 'sib', 'mch']) if (a !== b) expect(b.startsWith(a)).toBe(false);
  });

  it('key an Ali Gali set with the writing system it extends', () => {
    expect(shapeKey(hudum, { locale: 'TODx' })).toBe(shapeKey(hudum, { locale: 'TOD' }));
    expect(shapeKey(hudum, { locale: 'MNGx' })).toBe(shapeKey(hudum, { locale: 'MNG' }));
    expect(presentation(hudum, { locale: 'TODx' })).toBe('TODx: N O M');
  });

  it('are found in an FTS5 index, by the same option on both sides', () => {
    const todo = cp(TODO_G, TODO_E, TODO_G, TODO_E, LVS, 0x1828);
    const db = new DatabaseSync(':memory:');
    db.exec('CREATE VIRTUAL TABLE search USING fts5(shape)');
    const insert = db.prepare('INSERT INTO search (rowid, shape) VALUES (?, ?)');
    insert.run(1, shapeKey(todo));
    insert.run(2, shapeKey(hudum));
    insert.run(3, shapeKey(hudum, { locale: 'TOD' }));
    const find = db.prepare('SELECT rowid FROM search WHERE search MATCH ? ORDER BY rowid');
    const search = (q: string, o = {}) => find.all(fts5Match(q, o)).map((r) => Number(r.rowid));
    expect(search(todo)).toEqual([1]);
    expect(search(hudum)).toEqual([2]);
    expect(search(hudum, { locale: 'TOD' })).toEqual([3]);
    expect(search(cp(TODO_G, TODO_E, TODO_G), { prefix: true })).toEqual([1]);
  });

  it('look for no other spelling of a suffix outside Hudum', () => {
    const todo = cp(TODO_G, TODO_E, 0x180e, 0x1828, TODO_E);
    expect(fts5Match(todo)).not.toContain(' OR ');
    expect(fts5Match(cp(0x1828, 0x1823, 0x182e, 0x180e, 0x1824, 0x1828))).toContain(' OR ');
  });

  it('keep the word-length cap and the transparent characters out', () => {
    const todo = cp(TODO_G, TODO_E, TODO_G, TODO_E);
    expect(shapeKey(todo.repeat(MAX_WORD_LENGTH))).toBe('');
    expect(shapeKey(`${todo.slice(0, 2)}${cp(0x200b)}${todo.slice(2)}`)).toBe(shapeKey(todo));
  });

  it('read a marked word back and refuse a mark with nothing after it', () => {
    expect(parsePresentation('TOD: G E')[0]?.locale).toBe('TOD');
    expect(() => parsePresentation('TOD:')).toThrow();
    expect(() => parsePresentation('MNG: N O M')).toThrow();
  });
});
