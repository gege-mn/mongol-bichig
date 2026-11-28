/**
 * Mongol bichig shaping without a font. Hudum: the lookups mongfontbuilder composes for the MNG
 * locale (Phase III of its `otl` package, the part that chooses written forms), replayed in order
 * over a buffer of glyph names, with OpenType's matching rules (IgnoreMarks, mark filtering
 * sets, backtrack and lookahead that skip what the lookup ignores, reverse chaining).
 *
 * What a font adds after Phase III — ligatures, the `pre_mvs` drawing, the split of a wide
 * MVS — names glyphs differently but draws the same written units, so it is left out.
 *
 * Todo, Sibe, Manchu and the Ali Gali sets (`shapeScript`): the lookups mongfontbuilder composes
 * for every locale at once, as Noto Sans Mongolian carries them, from the table
 * `scripts/gen-script-shaping.py` writes, replayed by the same engine. Hudum keeps its own replay.
 *
 * The answer is the sequence of glyph names Noto Sans Mongolian (built by mongfontbuilder)
 * draws: `u1824.O.medi`, or `u1828.N.init._isol` for a form borrowed from another position.
 */

import { type HudumPosition, hudum } from './data/hudum.js';
import { type ScriptRule, scripts } from './data/scripts.js';

type Cls = ReadonlySet<string>;

interface Flags {
  readonly ignoreMarks?: boolean;
  readonly filter?: Cls;
}

type Action = { readonly lookup: Lookup } | { readonly by: readonly string[] } | null;

type Rule =
  | { readonly t: 'map'; readonly map: ReadonlyMap<string, readonly string[]> }
  // `out` null: the first glyph stays and the second is deleted.
  | { readonly t: 'lig'; readonly first: Cls; readonly second: string; readonly out: string | null }
  | {
      readonly t: 'chain';
      /** Nearest first. */
      readonly back: readonly Cls[];
      readonly input: readonly Cls[];
      /** One per input; a rule whose actions are all null is an `ignore` rule. */
      readonly acts: readonly Action[];
      readonly ahead: readonly Cls[];
    }
  | { readonly t: 'rev'; readonly input: Cls; readonly ahead: readonly Cls[]; readonly by: string };

interface Lookup {
  readonly flags: Flags;
  readonly rules: readonly Rule[];
}

const MASC = 'marker.masculine';
const FEM = 'marker.feminine';
const INITIAL = 'marker.initial';
const MASC_FALSE = 'marker.masculine.false';
const MASC_TRUE = 'marker.masculine.true';
const FVS_NUMBERS = [1, 2, 3, 4] as const;

const MARKS: Cls = new Set([
  ...FVS_NUMBERS.flatMap((n) => [`fvs${n}.valid`, `fvs${n}.ignored`]),
  'nirugu.ignored',
  'zwj',
  'zwj.ignored',
  'zwnj',
  'zwnj.ignored',
  'mvs.ignored',
  MASC,
  FEM,
  INITIAL,
  'u1885',
  'u1886',
  'u18A9',
]);

// ── classes ─────────────────────────────────────────────────────────────────

const POSITIONS = ['isol', 'init', 'medi', 'fina'] as const;
type Position = (typeof POSITIONS)[number];

const { letters, categories, particles } = hudum;
const aliasOf = new Map<number, string>(Object.entries(letters).map(([a, l]) => [l.cp, a]));

const at = (alias: string, position: Position): HudumPosition | undefined =>
  letters[alias]?.positions[position];

const union = (...sets: Iterable<string>[]): Cls => {
  const out = new Set<string>();
  for (const s of sets) for (const g of s) out.add(g);
  return out;
};

/** `@MNG-<alias>.<position>`: every Hudum form of the letter in the position. */
const cls = (alias: string, position: Position): Cls =>
  new Set(at(alias, position)?.variants.map((v) => v.mng) ?? []);

const letterCls = (alias: string, positions: readonly Position[] = POSITIONS): Cls =>
  union(...positions.map((p) => cls(alias, p)));

const variantsOf = (aliases: readonly string[], positions: readonly Position[] = POSITIONS): Cls =>
  union(...aliases.map((a) => letterCls(a, positions)));

const category = (name: string): readonly string[] => categories[name] ?? [];
const VOWEL = category('vowel');
const CONSONANT = category('consonant');
const MASCULINE = category('vowelMasculine');
const FEMININE = category('vowelFeminine');
const NEUTER = category('vowelNeuter');
const ALL_ALIASES = [...MASCULINE, ...FEMININE, ...NEUTER, ...CONSONANT];

const defaultOf = (alias: string, position: Position): string => {
  const form = at(alias, position);
  if (!form) throw new Error(`no ${alias}.${position}`);
  return form.default;
};

/** The written forms of every Hudum letter whose units satisfy `test`. */
const writtens = (
  test: (units: string[]) => boolean,
  positions: readonly Position[] = POSITIONS,
  aliases: readonly string[] = [...VOWEL, ...CONSONANT],
): Cls => {
  const out = new Set<string>();
  for (const alias of aliases)
    for (const p of positions)
      for (const v of at(alias, p)?.variants ?? []) if (test(unitsOf(v.mng))) out.add(v.mng);
  return out;
};

const fvsCls = (n: number): Cls => new Set([`fvs${n}`, `fvs${n}.valid`, `fvs${n}.ignored`]);
const FVS_ANY = union(...FVS_NUMBERS.map(fvsCls));
const FVS_INVALID: Cls = new Set(FVS_NUMBERS.map((n) => `fvs${n}`));
const FVS_IGNORED: Cls = new Set(FVS_NUMBERS.map((n) => `fvs${n}.ignored`));
const MVS_ANY: Cls = new Set(['mvs', 'mvs.narrow', 'mvs.wide', 'nnbsp']);
const MVS_INVALID: Cls = new Set(['mvs', 'nnbsp']);
const MVS_VALID: Cls = new Set(['mvs.narrow', 'mvs.wide']);
const one = (g: string): Cls => new Set([g]);

// ── lookups ─────────────────────────────────────────────────────────────────

const mapLookup = (pairs: Iterable<readonly [string, readonly string[]]>, flags: Flags = {}) => ({
  flags,
  rules: [{ t: 'map' as const, map: new Map(pairs) }],
});

const condition = (name: string): Lookup => {
  const pairs: [string, string[]][] = [];
  for (const alias of [...VOWEL, ...CONSONANT])
    for (const p of POSITIONS)
      for (const v of at(alias, p)?.variants ?? [])
        if (v.conditions.includes(name)) for (const g of cls(alias, p)) pairs.push([g, [v.mng]]);
  return mapLookup(pairs);
};

const RESET_LETTERS = mapLookup(
  [...VOWEL, ...CONSONANT].flatMap((alias) =>
    POSITIONS.flatMap((p) =>
      at(alias, p) ? [...cls(alias, p)].map((g) => [g, [defaultOf(alias, p)]] as const) : [],
    ),
  ),
);

const C = Object.fromEntries(
  [
    'chachlag',
    'marked',
    'chachlag_onset',
    'chachlag_onset_gb',
    'onset',
    'devsger',
    'masculine_onset',
    'masculine_devsger',
    'feminine',
    'dotless',
    'particle',
    'vowel_devsger',
    'post_bowed',
  ].map((name) => [name, condition(name)]),
) as Record<string, Lookup>;

const IGNORED = mapLookup([
  ['nirugu', ['nirugu.ignored']],
  ['zwj', ['zwj.ignored']],
  ['zwnj', ['zwnj.ignored']],
  ...FVS_NUMBERS.flatMap((n) => [
    [`fvs${n}`, [`fvs${n}.ignored`]] as const,
    [`fvs${n}.valid`, [`fvs${n}.ignored`]] as const,
  ]),
]);
const VALID = mapLookup(
  FVS_NUMBERS.flatMap((n) => [
    [`fvs${n}`, [`fvs${n}.valid`]] as const,
    [`fvs${n}.ignored`, [`fvs${n}.valid`]] as const,
  ]),
);
const RESET = mapLookup([
  ['mvs.narrow', ['mvs']],
  ['mvs.wide', ['mvs']],
  ['nirugu.ignored', ['nirugu']],
  ...FVS_NUMBERS.flatMap((n) => [
    [`fvs${n}.ignored`, [`fvs${n}`]] as const,
    [`fvs${n}.valid`, [`fvs${n}`]] as const,
  ]),
]);
const NARROW = mapLookup(['mvs', 'mvs.wide', 'nnbsp'].map((g) => [g, ['mvs.narrow']] as const));
const WIDE = mapLookup(['mvs', 'mvs.narrow', 'nnbsp'].map((g) => [g, ['mvs.wide']] as const));

const IGNORE_MARKS: Flags = { ignoreMarks: true };
const FILTER_FVS: Flags = { filter: FVS_ANY };

const chain = (
  back: readonly Cls[],
  input: readonly Cls[],
  acts: readonly Action[],
  ahead: readonly Cls[] = [],
): Rule => ({ t: 'chain', back: [...back].reverse(), input, acts, ahead });
const lk = (flags: Flags, rules: Rule[]): Lookup => ({ flags, rules });
const via = (lookup: Lookup): Action => ({ lookup });
const by = (...glyphs: string[]): Action => ({ by: glyphs });
const lig = (first: Cls, second: string, out: string | null = null): Rule => ({
  t: 'lig',
  first,
  second,
  out,
});
const mult = (pairs: [string, string[]][]): Rule => ({ t: 'map', map: new Map(pairs) });

const defaults = (aliases: readonly string[], positions: readonly Position[]): string[] =>
  aliases.flatMap((a) => positions.filter((p) => at(a, p)).map((p) => defaultOf(a, p)));

const INIT_MEDI: Position[] = ['init', 'medi'];
const MEDI_FINA: Position[] = ['medi', 'fina'];
const INIT_MEDI_FINA: Position[] = ['init', 'medi', 'fina'];

/** III.0b: gender carried forward and backward through the word, as GB asks. */
function genderMarkers(): Lookup[] {
  const forward = (vowels: readonly string[], marker: string): Lookup[] => [
    lk({}, [mult(defaults(vowels, INIT_MEDI).map((d) => [d, [d, marker]]))]),
    lk({ filter: one(marker) }, [
      ...defaults([...NEUTER, ...CONSONANT], MEDI_FINA).map((d) =>
        chain([one(marker)], [one(d)], [by(d, marker)]),
      ),
    ]),
    lk(
      {},
      defaults(
        [...vowels, ...NEUTER, ...CONSONANT].filter((a) => a !== 'h' && a !== 'g'),
        INIT_MEDI_FINA,
      ).map((d) => lig(one(d), marker)),
    ),
  ];
  const passing = [...MASCULINE, ...NEUTER, ...CONSONANT];
  const between = union(defaults(passing, [...INIT_MEDI_FINA, 'isol']), [
    MASC_FALSE,
    MASC_TRUE,
    MASC,
    FEM,
    ...MVS_ANY,
  ]);
  const aIsol = one(defaultOf('a', 'isol'));
  return [
    ...forward(MASCULINE, MASC),
    ...forward(FEMININE, FEM),
    lk(IGNORE_MARKS, [
      mult(defaults(ALL_ALIASES, INIT_MEDI_FINA).map((d) => [d, [d, MASC_FALSE]])),
    ]),
    lk(IGNORE_MARKS, [
      ...defaults(MASCULINE, MEDI_FINA).map((d) =>
        chain([one(d)], [one(MASC_FALSE)], [by(MASC_TRUE)]),
      ),
    ]),
    lk(IGNORE_MARKS, [
      chain([], [one(MASC_FALSE)], [null], [MVS_ANY, aIsol, FVS_ANY]),
      chain([], [one(MASC_FALSE)], [by(MASC_TRUE)], [MVS_ANY, aIsol]),
      chain([], [one(MASC_FALSE)], [null], [FVS_ANY, MVS_ANY, aIsol, FVS_ANY]),
      chain([], [one(MASC_FALSE)], [by(MASC_TRUE)], [FVS_ANY, MVS_ANY, aIsol]),
    ]),
    lk(IGNORE_MARKS, [
      { t: 'rev', input: one(MASC_FALSE), ahead: [between, one(MASC_TRUE)], by: MASC_TRUE },
      {
        t: 'rev',
        input: one(MASC_FALSE),
        ahead: [one(MASC), between, one(MASC_TRUE)],
        by: MASC_TRUE,
      },
    ]),
    lk(
      {},
      defaults(ALL_ALIASES, INIT_MEDI_FINA).map((d) => lig(one(d), MASC_FALSE)),
    ),
    lk(
      {},
      defaults(['g'], INIT_MEDI_FINA).map((d) => chain([one(d)], [one(MASC_TRUE)], [by(MASC)])),
    ),
    lk(
      {},
      defaults(
        ALL_ALIASES.filter((a) => a !== 'g'),
        INIT_MEDI_FINA,
      ).map((d) => lig(one(d), MASC_TRUE)),
    ),
    lk({}, [lig(one(MASC), MASC, MASC), lig(one(MASC), FEM, FEM)]),
  ];
}

function particleRules(): Rule[] {
  const rules: Rule[] = [];
  for (const [string, given] of Object.entries(particles)) {
    let aliases = string.split(' ');
    let indices = [...given];
    const hasMvs = aliases[0] === 'mvs';
    if (hasMvs) {
      aliases = aliases.slice(1);
      indices = indices.map((i) => i - 1);
    }
    const n = aliases.length;
    const classes = aliases.map((a, i) =>
      cls(a, n === 1 ? 'isol' : i === 0 ? 'init' : i === n - 1 ? 'fina' : 'medi'),
    );
    const ignoreInput = [...(hasMvs ? [MVS_ANY] : []), ...classes];
    rules.push(
      chain(
        [],
        ignoreInput,
        ignoreInput.map(() => null),
        [FVS_ANY],
      ),
    );

    const min = hasMvs ? 0 : Math.min(...indices);
    const max = Math.max(...indices);
    const back: Cls[] = [];
    const input: Cls[] = [];
    const acts: Action[] = [];
    const ahead: Cls[] = [];
    if (hasMvs) {
      input.push(MVS_INVALID);
      acts.push(via(WIDE));
    }
    classes.forEach((c, i) => {
      if (indices.includes(i)) {
        input.push(c);
        acts.push(via(C.particle as Lookup));
      } else if (i >= min && i <= max) {
        input.push(c);
        acts.push(null);
      } else if (i < min) back.push(c);
      else ahead.push(c);
    });
    rules.push(chain(back, input, acts, ahead));
  }
  return rules;
}

function fvsLookups(): Lookup[] {
  // Hudum's own forms only. A font built for every writing system also draws the few forms
  // Todo or Manchu Ali Gali register on a shared code point (n with FVS3, l with FVS1, ...);
  // the standard calls those FVS unregistered in Hudum, and so does this shaping.
  const lookupFor = (forms: (f: HudumPosition) => readonly { fvs: number; base: string }[]) => {
    const manual: Rule[] = [];
    const pairs: [Cls, Cls][] = [];
    for (const alias of [...VOWEL, ...CONSONANT])
      for (const p of POSITIONS) {
        const form = at(alias, p);
        if (!form) continue;
        const members = union(cls(alias, p), [form.cmap]);
        for (const v of forms(form)) {
          if (v.fvs === 0) continue;
          const ignored = one(`fvs${v.fvs}.ignored`);
          manual.push(chain([], [members], [by(v.base)], [ignored]));
          pairs.push([members, ignored]);
        }
      }
    const manualLookup = lk({}, manual);
    return lk(
      {},
      pairs.map(([members, ignored]) =>
        chain([], [members, ignored], [via(manualLookup), via(VALID)]),
      ),
    );
  };
  return [lookupFor((f) => f.variants)];
}

const S = (...names: string[]): Cls => new Set(names);

function buildLookups(): Lookup[] {
  const ouoeue = ['o', 'u', 'oe', 'ue'];
  const aLikeIsol = variantsOf(['a', 'e'], ['isol']);
  const gLike = variantsOf(['h', 'g']);
  const vowels = variantsOf(VOWEL);
  const consonants = variantsOf(CONSONANT);
  const vowelFina = variantsOf(VOWEL, ['fina']);
  const consonantInit = variantsOf(CONSONANT, ['init']);
  const masculine = variantsOf(MASCULINE);
  const feminine = variantsOf(FEMININE);
  const neuter = variantsOf(NEUTER);
  const fvs24 = union(fvsCls(2), fvsCls(4));
  const fvs13 = union(fvsCls(1), fvsCls(3));
  const bowedB = variantsOf(['b', 'p', 'f']);
  const bowedK = variantsOf(['k', 'k2']);
  const bowedG = writtens((u) => u.length === 1 && (u[0] === 'G' || u[0] === 'Gx'));
  const bowed = union(bowedB, bowedK, bowedG);
  const notEndingWithI = writtens((u) => u[u.length - 1] !== 'I', INIT_MEDI, VOWEL);
  const iAny = letterCls('i');
  const iMediFina = letterCls('i', MEDI_FINA);
  const tLike = variantsOf(['t', 'd']);
  const sLike = variantsOf(['s', 'd']);
  const c = C as Record<string, Lookup>;
  const cond = (name: string): Lookup => {
    const found = c[name];
    if (!found) throw new Error(`no condition ${name}`);
    return found;
  };

  return [
    // III.0a
    lk({}, [chain([], [union(S('zwnj', 'zwj', 'nirugu'), FVS_ANY)], [via(IGNORED)])]),
    // III.0b
    ...genderMarkers(),
    // III.1
    lk(IGNORE_MARKS, [chain([], [MVS_ANY, aLikeIsol], [via(NARROW), via(cond('chachlag'))])]),
    lk(FILTER_FVS, [chain([], [MVS_ANY], [via(RESET)], [aLikeIsol, FVS_ANY])]),
    // III.2a
    lk(IGNORE_MARKS, [chain([consonantInit], [variantsOf(ouoeue)], [via(cond('marked'))])]),
    lk({}, [mult(defaults(CONSONANT, ['init']).map((d) => [d, [d, INITIAL]]))]),
    lk(
      { filter: one(INITIAL) },
      defaults(CONSONANT, MEDI_FINA).map((d) => chain([one(INITIAL)], [one(d)], [by(d, INITIAL)])),
    ),
    lk({ filter: one(INITIAL) }, [
      chain([one(INITIAL)], [variantsOf(ouoeue)], [via(cond('marked'))]),
    ]),
    lk(
      {},
      defaults(CONSONANT, INIT_MEDI_FINA).map((d) => lig(one(d), INITIAL)),
    ),
    lk(FILTER_FVS, [
      chain([], [variantsOf(ouoeue, MEDI_FINA)], [via(RESET_LETTERS)], [FVS_ANY]),
      chain([FVS_ANY], [variantsOf(ouoeue, ['fina'])], [via(RESET_LETTERS)]),
    ]),
    lk(FILTER_FVS, [
      chain(
        [variantsOf(['g', 'h'], ['init']), fvs24],
        [variantsOf(['oe', 'ue'], ['fina'])],
        [via(cond('marked'))],
      ),
    ]),
    lk(IGNORE_MARKS, [chain([], [cls('d', 'init')], [via(cond('marked'))], [vowelFina])]),
    lk(FILTER_FVS, [
      chain([], [cls('d', 'init')], [via(RESET_LETTERS)], [vowelFina, FVS_ANY]),
      chain([], [cls('d', 'init')], [via(RESET_LETTERS)], [FVS_ANY, vowelFina]),
    ]),
    // III.2c
    lk(IGNORE_MARKS, [
      chain(
        [],
        [union(cls('n', 'fina'), cls('j', 'isol'), cls('j', 'fina'), cls('w', 'fina'))],
        [via(cond('chachlag_onset'))],
        [MVS_VALID, S('u1820.Aa.isol', 'u1821.Aa.isol')],
      ),
      chain(
        [],
        [variantsOf(['h', 'g'], ['fina'])],
        [via(cond('chachlag_onset'))],
        [MVS_VALID, S('u1820.Aa.isol')],
      ),
    ]),
    lk(IGNORE_MARKS, [
      chain(
        [],
        [cls('g', 'fina')],
        [via(cond('chachlag_onset_gb'))],
        [MVS_VALID, S('u1821.Aa.isol')],
      ),
    ]),
    // III.2e
    lk(IGNORE_MARKS, [
      chain([], [letterCls('n')], [via(cond('onset'))], [vowels]),
      chain([], [letterCls('n')], [via(cond('devsger'))], [consonants]),
    ]),
    lk(IGNORE_MARKS, [
      chain([], [variantsOf(['t', 'd'], ['init'])], [null], [vowelFina]),
      chain([], [tLike], [via(cond('onset'))], [vowels]),
      chain([], [tLike], [via(cond('devsger'))], [consonants]),
    ]),
    // III.2f
    lk(IGNORE_MARKS, [
      chain([], [gLike], [null], [MVS_ANY, aLikeIsol]),
      chain([], [gLike], [via(cond('masculine_onset'))], [masculine]),
      chain([], [gLike], [via(cond('feminine'))], [union(feminine, neuter)]),
      chain([masculine], [gLike], [via(cond('masculine_devsger'))]),
      chain([feminine], [gLike], [via(cond('feminine'))]),
    ]),
    lk({ filter: one(MASC) }, [
      chain([], [gLike], [null], [vowels]),
      chain([], [gLike], [null], [one(MASC), vowels]),
      chain([], [gLike], [null], [MVS_ANY, aLikeIsol]),
      chain([], [gLike], [null], [one(MASC), MVS_ANY, aLikeIsol]),
      chain([iAny], [gLike], [via(cond('masculine_devsger'))], [one(MASC)]),
      chain([iAny], [letterCls('g')], [via(cond('feminine'))]),
    ]),
    lk(IGNORE_MARKS, [
      chain([], [variantsOf(['h', 'g'], ['init'])], [via(cond('feminine'))], [consonants]),
    ]),
    ...[MASC, FEM].map((marker) =>
      lk(
        { filter: one(marker) },
        ['h', 'g'].flatMap((a) =>
          INIT_MEDI_FINA.flatMap((p) =>
            (at(a, p)?.variants ?? []).map((v) => lig(one(v.base), marker)),
          ),
        ),
      ),
    ),
    // III.2g
    lk(IGNORE_MARKS, [
      chain([], [letterCls('t')], [via(cond('devsger'))], [union(letterCls('ee'), consonants)]),
      chain([], [cls('sh', 'init')], [via(cond('dotless'))], [cls('i', 'medi')]),
      chain([], [cls('sh', 'medi')], [via(cond('dotless'))], [iMediFina]),
      chain([sLike], [cls('g', 'medi')], [via(cond('dotless'))], [masculine]),
      chain([sLike], [cls('g', 'fina')], [via(cond('dotless'))], [MVS_ANY, S('u1820.Aa.isol')]),
    ]),
    // III.3
    lk(FILTER_FVS, particleRules()),
    lk({}, [
      chain(
        [],
        [MVS_INVALID],
        [via(WIDE)],
        [union(vowels, consonants, S('nirugu', 'nirugu.ignored'))],
      ),
    ]),
    // III.4
    lk(IGNORE_MARKS, [chain([notEndingWithI], [iAny], [via(cond('vowel_devsger'))])]),
    lk(FILTER_FVS, [
      chain(
        [variantsOf(['oe', 'ue'], ['medi']), union(fvsCls(1), fvsCls(2))],
        [iMediFina],
        [via(RESET_LETTERS)],
      ),
      chain([variantsOf(['oe', 'ue'], ['medi']), fvsCls(3)], [iAny], [via(cond('vowel_devsger'))]),
      chain([cls('ue', 'init'), fvsCls(2)], [iMediFina], [via(RESET_LETTERS)]),
      chain([cls('ue', 'init'), fvsCls(1)], [iAny], [via(cond('vowel_devsger'))]),
    ]),
    // III.5
    lk(IGNORE_MARKS, [
      chain([bowed], [S('u1825.Ue.fina', 'u1826.Ue.fina')], [null]),
      chain([bowed], [variantsOf(ouoeue, ['fina'])], [via(cond('post_bowed'))]),
      chain([union(bowedB, bowedK)], [variantsOf(['a', 'e'], ['fina'])], [via(cond('post_bowed'))]),
      chain([bowedG], [cls('e', 'fina')], [via(cond('post_bowed'))]),
    ]),
    lk({}, [chain([bowed], [FVS_IGNORED], [via(RESET)])]),
    lk(IGNORE_MARKS, [
      chain([gLike, fvs24], [cls('e', 'fina')], [via(cond('post_bowed'))]),
      chain([gLike, fvs13], [cls('e', 'fina')], [via(RESET_LETTERS)]),
      chain(
        [variantsOf(['b', 'p', 'f', 'k', 'k2'], ['init']), FVS_ANY],
        [variantsOf(['oe', 'ue'], ['fina'])],
        [via(cond('marked'))],
      ),
      chain([gLike, fvs13], [variantsOf(ouoeue, ['fina'])], [via(RESET_LETTERS)]),
      chain(
        [variantsOf(['g', 'h'], INIT_MEDI), fvs24],
        [variantsOf(['o', 'u'], ['fina'])],
        [via(RESET_LETTERS)],
      ),
      chain(
        [variantsOf(['g', 'h'], ['medi']), fvs24],
        [variantsOf(['oe', 'ue'], ['fina'])],
        [via(cond('post_bowed'))],
      ),
      chain(
        [variantsOf(['g', 'h'], ['init']), fvs24],
        [variantsOf(['oe', 'ue'], ['fina'])],
        [via(cond('marked'))],
      ),
    ]),
    lk({}, [chain([bowed], [FVS_INVALID], [via(IGNORED)])]),
    // III.6
    ...fvsLookups(),
    // III.7
    lk({}, [chain([], [union(S('nirugu.ignored'), FVS_IGNORED)], [via(RESET)])]),
  ];
}

let LOOKUPS: Lookup[] | undefined;

// ── the engine ──────────────────────────────────────────────────────────────

const skips = (flags: Flags, g: string): boolean =>
  MARKS.has(g) &&
  (flags.ignoreMarks === true || (flags.filter !== undefined && !flags.filter.has(g)));

function nextIndex(buf: string[], j: number, flags: Flags): number {
  let k = j + 1;
  while (k < buf.length && skips(flags, buf[k] as string)) k++;
  return k;
}

function prevIndex(buf: string[], j: number, flags: Flags): number {
  let k = j - 1;
  while (k >= 0 && skips(flags, buf[k] as string)) k--;
  return k;
}

function matchAhead(buf: string[], from: number, ahead: readonly Cls[], flags: Flags): boolean {
  let j = from;
  for (const c of ahead) {
    j = nextIndex(buf, j, flags);
    if (j >= buf.length || !c.has(buf[j] as string)) return false;
  }
  return true;
}

/** Applies `rule` at `i`; the index to continue from, or -1 when it does not match. */
function tryRule(buf: string[], i: number, rule: Rule, flags: Flags): number {
  const g = buf[i] as string;
  switch (rule.t) {
    case 'map': {
      const seq = rule.map.get(g);
      if (!seq) return -1;
      buf.splice(i, 1, ...seq);
      return i + seq.length;
    }
    case 'lig': {
      if (!rule.first.has(g)) return -1;
      const j = nextIndex(buf, i, flags);
      if (j >= buf.length || buf[j] !== rule.second) return -1;
      buf.splice(j, 1);
      if (rule.out !== null) buf[i] = rule.out;
      return i + 1;
    }
    case 'chain': {
      const positions: number[] = [];
      let j = i;
      for (let k = 0; k < rule.input.length; k++) {
        if (k > 0) j = nextIndex(buf, j, flags);
        if (j >= buf.length || !rule.input[k]?.has(buf[j] as string)) return -1;
        positions.push(j);
      }
      let b = i;
      for (const c of rule.back) {
        b = prevIndex(buf, b, flags);
        if (b < 0 || !c.has(buf[b] as string)) return -1;
      }
      if (!matchAhead(buf, j, rule.ahead, flags)) return -1;
      let delta = 0;
      for (let k = 0; k < positions.length; k++) {
        const act = rule.acts[k];
        if (!act) continue;
        const p = (positions[k] as number) + delta;
        const before = buf.length;
        if ('by' in act) buf.splice(p, 1, ...act.by);
        else applyAt(buf, p, act.lookup);
        // Only the glyphs after p move; a later input stands after p.
        delta += buf.length - before;
      }
      return j + 1 + delta;
    }
    case 'rev':
      return -1;
  }
}

const firstGlyphs = (rule: Rule): Iterable<string> => {
  switch (rule.t) {
    case 'map':
      return rule.map.keys();
    case 'lig':
      return rule.first;
    case 'chain':
      return rule.input[0] ?? [];
    case 'rev':
      return rule.input;
  }
};

// The rules a glyph can start, in lookup order: an OpenType coverage table, so a position
// tries only what could match it.
const coverage = new WeakMap<Lookup, Map<string, Rule[]>>();

function rulesFor(lookup: Lookup, glyph: string): readonly Rule[] {
  let index = coverage.get(lookup);
  if (!index) {
    index = new Map();
    for (const rule of lookup.rules)
      for (const g of firstGlyphs(rule)) {
        const list = index.get(g);
        if (list) {
          if (list[list.length - 1] !== rule) list.push(rule);
        } else index.set(g, [rule]);
      }
    coverage.set(lookup, index);
  }
  return index.get(glyph) ?? [];
}

function applyAt(buf: string[], p: number, lookup: Lookup): void {
  for (const rule of rulesFor(lookup, buf[p] as string))
    if (tryRule(buf, p, rule, lookup.flags) >= 0) return;
}

function apply(buf: string[], lookup: Lookup): void {
  const { flags, rules } = lookup;
  if (rules[0]?.t === 'rev') {
    for (let i = buf.length - 1; i >= 0; i--) {
      const g = buf[i] as string;
      if (skips(flags, g)) continue;
      for (const rule of rulesFor(lookup, g)) {
        if (rule.t !== 'rev') continue;
        if (matchAhead(buf, i, rule.ahead, flags)) {
          buf[i] = rule.by;
          break;
        }
      }
    }
    return;
  }
  let i = 0;
  while (i < buf.length) {
    if (skips(flags, buf[i] as string)) {
      i++;
      continue;
    }
    let next = -1;
    for (const rule of rulesFor(lookup, buf[i] as string)) {
      next = tryRule(buf, i, rule, flags);
      if (next >= 0) break;
    }
    i = next > i ? next : i + 1;
  }
}

// ── characters to glyphs ────────────────────────────────────────────────────

type Joining = 'D' | 'C' | 'T' | 'U';

function joiningOf(cp: number): Joining {
  if (cp === 0x180a || cp === 0x200d) return 'C';
  if ((cp >= 0x180b && cp <= 0x180d) || cp === 0x180f) return 'T';
  if (cp === 0x1885 || cp === 0x1886 || cp === 0x18a9) return 'T';
  // Unicode's joining types: the Ali Gali anusvara and visarga letters join nothing, and the Sibe
  // syllable boundary marker joins both sides.
  if (cp >= 0x1880 && cp <= 0x1884) return 'U';
  if (cp === 0x1807 || (cp >= 0x1820 && cp <= 0x18aa)) return 'D';
  return 'U';
}

const CONTROL_GLYPH = new Map<number, string>([
  [0x180a, 'nirugu'],
  [0x180b, 'fvs1'],
  [0x180c, 'fvs2'],
  [0x180d, 'fvs3'],
  [0x180f, 'fvs4'],
  [0x180e, 'mvs'],
  [0x202f, 'nnbsp'],
  [0x200d, 'zwj'],
  [0x200c, 'zwnj'],
  [0x20, 'space'],
]);

const hex4 = (cp: number): string => cp.toString(16).toUpperCase().padStart(4, '0');

/** The glyph of every character of `text` in its joining position, as Phase IIa maps it. */
function cmapGlyphs(text: string, glyphAt: (cp: number, position: Position) => string | undefined) {
  const cps = Array.from(text, (ch) => ch.codePointAt(0) ?? 0);
  const joining = cps.map(joiningOf);
  const joins = (from: number, step: 1 | -1): boolean => {
    for (let k = from + step; k >= 0 && k < cps.length; k += step) {
      if (joining[k] === 'T') continue;
      return joining[k] === 'D' || joining[k] === 'C';
    }
    return false;
  };
  return cps.map((cp, i) => {
    const control = CONTROL_GLYPH.get(cp);
    if (control) return control;
    const before = joins(i, -1);
    const after = joins(i, 1);
    const position: Position = before ? (after ? 'medi' : 'fina') : after ? 'init' : 'isol';
    return glyphAt(cp, position) ?? `u${hex4(cp)}`;
  });
}

/** The glyphs mongfontbuilder's Hudum shaping draws for `text`, one per glyph. */
export function shapeHudum(text: string): string[] {
  const buf = cmapGlyphs(text, (cp, position) => {
    const alias = aliasOf.get(cp);
    return alias === undefined ? undefined : at(alias, position)?.cmap;
  });
  LOOKUPS ??= buildLookups();
  for (const lookup of LOOKUPS) apply(buf, lookup);
  return buf;
}

// ── the other writing systems ───────────────────────────────────────────────

/** The language systems of Noto Sans Mongolian, one per writing system and its Ali Gali set. */
export type ScriptLanguage = 'MNG' | 'TOD' | 'SIB' | 'MCH';

interface ScriptLookups {
  readonly run: readonly { readonly lookup: Lookup; readonly languages?: ReadonlySet<string> }[];
}

let SCRIPT_LOOKUPS: ScriptLookups | undefined;

function loadScripts(): ScriptLookups {
  const glyph = (i: number): string => scripts.glyphs[i] as string;
  const classes: Cls[] = scripts.classes.map((c) => new Set(c.map(glyph)));
  const cls = (i: number): Cls => classes[i] as Cls;
  // A chain may name a lookup written after it, so every lookup exists before rules are read.
  const lookups = scripts.lookups.map((l) => {
    const flags: { ignoreMarks?: boolean; filter?: Cls } = {};
    if (l.ignoreMarks) flags.ignoreMarks = true;
    if (l.filter !== undefined) flags.filter = cls(l.filter);
    return { flags, rules: [] as Rule[] };
  });
  const ruleOf = (r: ScriptRule): Rule[] => {
    switch (r[0]) {
      case 'm':
        return [{ t: 'map', map: new Map(r[1].map(([a, b]) => [glyph(a), b.map(glyph)])) }];
      case 'l':
        return [...cls(r[2])].map((second) => ({
          t: 'lig',
          first: cls(r[1]),
          second,
          out: glyph(r[3]),
        }));
      case 'c':
        return [
          {
            t: 'chain',
            back: r[1].map(cls),
            input: r[2].map(cls),
            acts: r[3].map((a) => (a < 0 ? null : { lookup: lookups[a] as Lookup })),
            ahead: r[4].map(cls),
          },
        ];
      case 'r':
        return r[1].map(([a, b]) => ({
          t: 'rev',
          input: one(glyph(a)),
          ahead: r[2].map(cls),
          by: glyph(b),
        }));
    }
  };
  scripts.lookups.forEach((l, i) => {
    (lookups[i] as { rules: Rule[] }).rules.push(...l.rules.flatMap(ruleOf));
  });
  return {
    run: scripts.rclt.map(([index, languages]) => ({
      lookup: lookups[index] as Lookup,
      ...(languages ? { languages: new Set(languages) } : {}),
    })),
  };
}

const POSITION_INDEX: Readonly<Record<Position, number>> = { isol: 0, init: 1, medi: 2, fina: 3 };

/**
 * The glyphs Noto Sans Mongolian draws for `text` under the language system `language`: the
 * lookups mongfontbuilder composes for every writing system at once, as the font carries them,
 * of which a language system runs all but the few that are its own (the large-tailed final M of
 * Sibe and Manchu).
 */
export function shapeScript(text: string, language: ScriptLanguage): string[] {
  const buf = cmapGlyphs(
    text,
    (cp, position) => scripts.cmap[hex4(cp)]?.[POSITION_INDEX[position]] ?? undefined,
  );
  SCRIPT_LOOKUPS ??= loadScripts();
  for (const { lookup, languages } of SCRIPT_LOOKUPS.run)
    if (!languages || languages.has(language)) apply(buf, lookup);
  return buf;
}

/** The written units a glyph name spells, `[]` for a glyph that is no written form. */
export function unitsOf(glyph: string): string[] {
  const parts = glyph.split('.');
  if (parts.length < 3 || !/^u[0-9A-F]{4}/.test(parts[0] ?? '')) return [];
  return (parts[1] ?? '').split(/(?=[A-Z])/).filter(Boolean);
}
