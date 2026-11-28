import { describe, expect, it } from 'vitest';
import { deriveHudum } from '../scripts/gen-shaping.mjs';
import { hudum } from '../src/data/hudum.js';
import { toScript } from '../src/romanize.js';
import {
  formatPresentation,
  parsePresentation,
  presentation,
  SHAPE_KEY_VERSION,
  shapeKey,
  shapeKeyOf,
  writtenUnits,
} from '../src/search.js';
import { shapeHudum } from '../src/shape.js';
import { notation, suiteCases } from './suite-cases.js';

/**
 * Suite rows the shaping answers differently from the standard, each with what Noto Sans
 * Mongolian 3.100 (built by mongfontbuilder) draws, measured with hb-shape.
 */
const KNOWN: Readonly<Record<string, string>> = {
  // GB keeps an NNBSP that stands in a word as a space-like glyph that joins nothing; Noto
  // 3.100 draws it as the MVS it replaces, and so does this shaping. The search key reads
  // NNBSP as MVS on purpose.
  'XIM11-39': 'Noto: B A Hx _ Aa',
  'XIM11-40': 'Noto: A A B O - I I A',
  'XIM11-41': 'Noto: A A B O - A J I',
  // An FVS between a final letter and a chachlag MVS: the standard leaves the FVS unused and
  // draws the letter by context. Noto honours the FVS (Nx with FVS3, which its Ali Gali
  // locale registers; G with FVS2), and this shaping follows Noto's lookups for MNG.
  'XIM11-46': 'Noto: A Nx _ Aa',
  'XIM11-1012': 'Noto: B A G _ Aa',
};

describe('Hudum shaping against the national standard suites', () => {
  for (const file of ['core-hud.tsv', 'eac-hud.tsv']) {
    it(`draws every case of ${file} as the standard expects`, () => {
      const wrong: string[] = [];
      for (const c of suiteCases(file)) {
        const got = notation(shapeHudum(c.text));
        if (c.id in KNOWN) {
          expect(got, `${c.id} now matches: remove it from KNOWN`).not.toBe(c.expected);
          continue;
        }
        if (got !== c.expected)
          wrong.push(`${c.id} ${c.input}: expected ${c.expected}, got ${got}`);
      }
      expect(wrong).toEqual([]);
    });
  }
});

describe('the generated data', () => {
  it('is what scripts/gen-shaping.mjs derives from the vendored data', () => {
    expect(hudum).toEqual(deriveHudum());
  });
});

const script = (roman: string): string => toScript(roman);

describe('shapeKey', () => {
  it('gives every spelling of Mongol that looks the same one key', () => {
    const keys = ['monggol', 'monggul', 'munggol', 'munggul'].map((r) => shapeKey(script(r)));
    expect(new Set(keys).size).toBe(1);
    expect(keys[0]).toMatch(/^mb[a-z0-9]+$/);
  });

  it('gives naima typed with YA+FVS1 or I+FVS3 one key, and the plain I its long form', () => {
    expect(shapeKey(script('nay1ma'))).toBe(shapeKey(script('nai3ma')));
    // Unselected, I after a vowel takes its long medial form (II), which looks different.
    expect(shapeKey(script('naima'))).not.toBe(shapeKey(script('nai3ma')));
  });

  it('tells apart words that are drawn differently', () => {
    expect(shapeKey(script('ger'))).not.toBe(shapeKey(script('γar')));
    expect(shapeKey(script('nom'))).not.toBe(shapeKey(script('nemen')));
  });

  it('cuts a word at MVS and NNBSP into a token per piece, after shaping it whole', () => {
    const mvs = shapeKey(script('nom-un'));
    expect(mvs.split(' ')).toHaveLength(2);
    expect(shapeKey(script('nom-un').replace('\u180E', '\u202F'))).toBe(mvs);
    expect(mvs.split(' ')[0]).toBe(shapeKey(script('nom')));
  });

  it('keeps only Mongolian-script words', () => {
    const word = shapeKey(script('nom'));
    expect(shapeKey(`Монгол ${script('nom')} 2024 ᠑᠒ mongol, `)).toBe(word);
    expect(shapeKey('Mongolia 1206')).toBe('');
    expect(shapeKey('')).toBe('');
  });

  it('writes tokens MySQL FULLTEXT keeps: three characters or more, all prefixed', () => {
    for (const roman of ['a', 'e', 'i', 'o', 'nom-a', 'ger-e', 'bi']) {
      for (const token of shapeKey(script(roman)).split(' ')) {
        expect(token).toMatch(/^mb[a-z0-9]+$/);
        expect(token.length).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('adds nothing for nirugu or for an FVS that selects nothing', () => {
    // FVS4 selects no form of a final m.
    expect(shapeKey(`${script('nom')}\u180F`)).toBe(shapeKey(script('nom')));
    expect(shapeKey(`${script('nom')}\u180A`)).not.toContain('0ni');
  });

  it('keys a letter no written unit is drawn for by its code point', () => {
    expect(shapeKey(String.fromCodePoint(0x1820, 0x1885))).toContain('91885');
  });

  it('has a version', () => {
    expect(SHAPE_KEY_VERSION).toBe(1);
  });
});

describe('writtenUnits', () => {
  it('spells the written units of a word', () => {
    expect(writtenUnits(script('monggol'))).toEqual(['M', 'O', 'A', 'G', 'Hx', 'O', 'L']);
    expect(writtenUnits(script('nay1ma'))).toEqual(writtenUnits(script('nai3ma')));
  });
});

describe('presentation', () => {
  it('writes the written units of a word, a gap at a suffix, a bar between words', () => {
    expect(presentation(script('monggol'))).toBe('M O A G Hx O L');
    expect(presentation(`${script('nom-un')} ${script('bi')}`)).toMatch(
      /^N O M - [A-Z].* \| [A-Z]/,
    );
    expect(presentation(script('nom-un'))).toBe(
      presentation(script('nom-un').replace('\u180E', '\u202F')),
    );
  });

  it('marks the MVS of a chachlag apart from a separated suffix', () => {
    expect(presentation(script('γar-a'))).toMatch(/ _ Aa$/);
  });

  it('drops everything that is not bichig', () => {
    expect(presentation(`Монгол ${script('nom')} 2024, mongol`)).toBe(presentation(script('nom')));
    expect(presentation('Mongolia')).toBe('');
  });

  it('reads back what it writes, and rebuilds the key from it, on every suite case', () => {
    for (const file of ['core-hud.tsv', 'eac-hud.tsv'])
      for (const c of suiteCases(file)) {
        const stored = presentation(c.text);
        expect(formatPresentation(parsePresentation(stored)), c.id).toBe(stored);
        expect(shapeKeyOf(stored), c.id).toBe(shapeKey(c.text));
      }
  });

  it('refuses what it would never write', () => {
    expect(() => parsePresentation('M O nom')).toThrow();
    expect(() => parsePresentation('M  O')).toThrow();
    expect(parsePresentation('')).toEqual([]);
  });
});
