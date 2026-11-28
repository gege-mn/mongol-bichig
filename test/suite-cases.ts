// The shaping suites mongfontbuilder carries (vendor/mongfontbuilder/suites), read as cases: the
// text a case is written with, and the written units the standard expects.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { unitsOf } from '../src/shape.js';

const VENDOR = fileURLToPath(new URL('../vendor/', import.meta.url));
const SUITES = `${VENDOR}mongfontbuilder/suites/`;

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

/** A writing system's aliases are read in the namespace of its locale, `TODx` in `TOD`'s. */
export type Namespace = 'MNG' | 'TOD' | 'SIB' | 'MCH';

function aliasesOf(namespace: Namespace): Readonly<Record<string, number>> {
  const cpOf = new Map<string, number>();
  for (const line of readFileSync(
    `${VENDOR}unicode/UnicodeData-18.0.0-mongolian.txt`,
    'utf8',
  ).split('\n')) {
    const [hex, name] = line.split(';');
    if (hex && name) cpOf.set(name, Number.parseInt(hex, 16));
  }
  const aliases: Record<string, string | Record<string, string | null>> = JSON.parse(
    readFileSync(`${VENDOR}mongfontbuilder/aliases.json`, 'utf8'),
  );
  // As mongfontbuilder's utils read it: the first character an alias names wins, and an alias
  // written as a string names its character in every namespace.
  const out: Record<string, number> = {};
  for (const [name, alias] of Object.entries(aliases)) {
    const cp = cpOf.get(name);
    const own = typeof alias === 'string' ? alias : alias[namespace];
    if (cp !== undefined && own && !(own in out)) out[own] = cp;
  }
  return { ...out, ...CONTROLS };
}

const ALIASES = new Map<Namespace, Readonly<Record<string, number>>>();

export interface SuiteCase {
  readonly id: string;
  readonly input: string;
  readonly text: string;
  /** The expected written units, the padding marks `<` `>` left out. */
  readonly expected: string;
}

export function suiteCases(file: string, namespace: Namespace = 'MNG'): SuiteCase[] {
  let alias = ALIASES.get(namespace);
  if (!alias) {
    alias = aliasesOf(namespace);
    ALIASES.set(namespace, alias);
  }
  const names = alias;
  return readFileSync(`${SUITES}${file}`, 'utf8')
    .split('\n')
    .filter((row) => row && !row.startsWith('#'))
    .map((row) => {
      const [id = '', input = '', expected = ''] = row.split('\t');
      const text = String.fromCodePoint(
        ...input.split(' ').map((a) => {
          const cp = names[a];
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

// The suites name the Ali Gali marks as the written units mongfontbuilder's own fonts give them
// (`glyphNameMapping` in its testSuites package); Noto names them by code point alone.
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
  u1880: 'Anusvara',
  u1882: 'Damaru',
  u1883: 'Ubadama',
  u1884: 'Invubadama',
  u1885: 'Baluda',
  u1886: 'Tribaluda',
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
