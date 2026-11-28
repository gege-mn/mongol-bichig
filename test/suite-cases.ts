// The Hudum shaping suites mongfontbuilder carries (vendor/mongfontbuilder/suites), read as
// cases: the text a case is written with, and the written units the standard expects.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { unitsOf } from '../src/shape.js';

const SUITES = fileURLToPath(new URL('../vendor/mongfontbuilder/suites/', import.meta.url));

const CONTROLS: Record<string, number> = {
  nirugu: 0x180a,
  fvs1: 0x180b,
  fvs2: 0x180c,
  fvs3: 0x180d,
  fvs4: 0x180f,
  mvs: 0x180e,
  nnbsp: 0x202f,
  zwj: 0x200d,
  zwnj: 0x200c,
  space: 0x20,
};

const LETTERS = [
  'a e i o u oe ue ee n ng b p h g m l s sh t d ch j y r w f k2 k c z hh rh lh zr cr',
].flatMap((s) => s.split(' '));

export const ALIAS: Readonly<Record<string, number>> = {
  ...Object.fromEntries(LETTERS.map((a, i) => [a, 0x1820 + i])),
  ...CONTROLS,
};

export interface SuiteCase {
  readonly id: string;
  readonly input: string;
  readonly text: string;
  /** The expected written units, the padding marks `<` `>` left out. */
  readonly expected: string;
}

export function suiteCases(file: string): SuiteCase[] {
  return readFileSync(`${SUITES}${file}`, 'utf8')
    .split('\n')
    .filter((row) => row && !row.startsWith('#'))
    .map((row) => {
      const [id = '', input = '', expected = ''] = row.split('\t');
      const text = String.fromCodePoint(
        ...input.split(' ').map((a) => {
          const cp = ALIAS[a];
          if (cp === undefined) throw new Error(`unknown alias ${a} in ${id}`);
          return cp;
        }),
      );
      return {
        id,
        input,
        text,
        expected: expected
          .split(' ')
          .filter((u) => u !== '<' && u !== '>')
          .join(' '),
      };
    });
}

const NOTATION: Record<string, string> = {
  'mvs.narrow': '_',
  'mvs.wide': '-',
  space: '-',
  mvs: 'Mvs',
  nnbsp: 'Nnbsp',
  nirugu: 'Ni',
  fvs1: 'Fvs1',
  fvs2: 'Fvs2',
  fvs3: 'Fvs3',
  fvs4: 'Fvs4',
};

/** Shaped glyphs in the suites' notation. */
export function notation(glyphs: readonly string[]): string {
  return glyphs
    .flatMap((g) => {
      const units = unitsOf(g);
      if (units.length) return units;
      const n = NOTATION[g];
      return n ? [n] : [];
    })
    .join(' ');
}
