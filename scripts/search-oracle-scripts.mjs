// Check the font-free shaping of `/search` for Todo, Sibe, Manchu and the Ali Gali sets against
// HarfBuzz and Noto Sans Mongolian, as search-oracle.mjs does for Hudum over a dictionary.
//
//   pnpm run build && node scripts/search-oracle-scripts.mjs [--font FONT] [--out FILE] [--count N]
//
// No dictionary of these writing systems is at hand, so the words are made: every word of the
// writing system's suite, every letter in every joining position with and without each FVS, and
// N random strings of its letters (3,000 by default, from a seeded generator so that a run is
// repeatable), some with an FVS after a letter or a suffix joined by MVS. Each locale is shaped by
// `writtenUnits(word, { locale })` and by hb-shape under the BCP 47 tag HarfBuzz maps to the
// writing system's language system in the font: `mn` MNG, `xwo` TOD, `sjo` SIB, `mnc` MCH
// (checked on 2026-11-28 with a copy of the font whose one language system had a marker lookup).
// Hudum is included as random strings too; its dictionary check is search-oracle.mjs.
//
// Needs `hb-shape` (HarfBuzz) on the PATH and a built `dist/`.

import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scripts } from '../dist/data/scripts.js';
import {
  formatPresentation,
  parsePresentation,
  presentation,
  shapeKey,
  shapeKeyOf,
  writtenUnits,
} from '../dist/search.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const FONT = resolve(
  option('--font', join(ROOT, '../gege.mn/static/fonts/NotoSansMongolian-Regular.ttf')),
);
const OUT = option('--out', null);
const COUNT = Number(option('--count', '3000'));

const LOCALES = {
  MNG: { tag: 'mn', namespace: 'MNG', suite: null },
  MNGx: { tag: 'mn', namespace: 'MNG', suite: 'core-hudum-ali-gali.tsv' },
  TOD: { tag: 'xwo', namespace: 'TOD', suite: 'core-todo.tsv' },
  TODx: { tag: 'xwo', namespace: 'TOD', suite: 'core-todo-ali-gali.tsv' },
  SIB: { tag: 'sjo', namespace: 'SIB', suite: 'core-sibe.tsv' },
  MCH: { tag: 'mnc', namespace: 'MCH', suite: 'core-manchu.tsv' },
  MCHx: { tag: 'mnc', namespace: 'MCH', suite: 'core-manchu-ali-gali.tsv' },
};
const CONTROLS = {
  nirugu: 0x180a,
  fvs1: 0x180b,
  fvs2: 0x180c,
  fvs3: 0x180d,
  fvs4: 0x180f,
  mvs: 0x180e,
  nnbsp: 0x202f,
  zwj: 0x200d,
  zwnj: 0x200c,
};
const FVS = [0x180b, 0x180c, 0x180d, 0x180f];
const MVS = 0x180e;
const A = 0x1820;

const read = (path) => readFileSync(join(ROOT, path), 'utf8');

function aliasesOf(namespace) {
  const cpOf = new Map();
  for (const line of read('vendor/unicode/UnicodeData-18.0.0-mongolian.txt').split('\n')) {
    const [hex, name] = line.split(';');
    if (hex && name) cpOf.set(name, Number.parseInt(hex, 16));
  }
  const out = { ...CONTROLS };
  for (const [name, alias] of Object.entries(
    JSON.parse(read('vendor/mongfontbuilder/aliases.json')),
  )) {
    const own = typeof alias === 'string' ? alias : alias[namespace];
    if (cpOf.has(name) && own && !(own in out)) out[own] = cpOf.get(name);
  }
  return out;
}

/** Every space-separated word of every case of a suite, as text. */
function suiteWords(file, namespace) {
  const alias = aliasesOf(namespace);
  const words = [];
  for (const row of read(`vendor/mongfontbuilder/suites/${file}`).split('\n')) {
    if (!row || row.startsWith('#')) continue;
    for (const word of row.split('\t')[1].split(' space ')) {
      const cps = word.split(' ').map((a) => alias[a]);
      if (cps.every((cp) => cp !== undefined)) words.push(String.fromCodePoint(...cps));
    }
  }
  return words;
}

const lettersOf = (locale) => {
  const own = scripts.letters[locale] ?? [];
  return locale.endsWith('x')
    ? [...new Set([...own, ...scripts.letters[locale.slice(0, -1)]])]
    : own;
};

function positional(letters) {
  const words = [];
  for (const x of letters)
    for (const f of [null, ...FVS]) {
      const s = f === null ? [x] : [x, f];
      words.push([...s], [...s, A], [A, ...s, A], [A, ...s]);
    }
  return words.map((cps) => String.fromCodePoint(...cps));
}

function mulberry32(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomWords(letters, random) {
  const pick = (list) => list[Math.floor(random() * list.length)];
  const words = [];
  for (let n = 0; n < COUNT; n++) {
    const length = 2 + Math.floor(random() * 6);
    const cps = [];
    for (let i = 0; i < length; i++) {
      if (i > 1 && i === length - 2 && random() < 0.1) cps.push(MVS);
      cps.push(pick(letters));
      if (random() < 0.15) cps.push(pick(FVS));
    }
    words.push(String.fromCodePoint(...cps));
  }
  return words;
}

const unitsOfName = (name) => {
  const parts = name.split('.');
  if (parts.length < 3 || !/^u[0-9A-F]{4}(_u[0-9A-F]{4})*$/.test(parts[0])) return [];
  return parts[1].split(/(?=[A-Z])/).filter(Boolean);
};

function shapeAll(texts, tag) {
  const run = spawnSync(
    'hb-shape',
    [FONT, '-O', 'json', '--no-positions', '--no-clusters', `--language=${tag}`],
    { input: `${texts.join('\n')}\n`, encoding: 'utf8', maxBuffer: 1 << 30 },
  );
  if (run.error?.code === 'ENOENT') throw new Error('hb-shape not found: install HarfBuzz');
  if (run.status !== 0) throw new Error(`hb-shape failed: ${run.stderr}`);
  const rows = run.stdout.trimEnd().split('\n');
  if (rows.length !== texts.length) throw new Error(`hb-shape answered ${rows.length} rows`);
  return rows.map((row) => JSON.parse(row).flatMap((g) => unitsOfName(String(g.g))));
}

const cps = (text) =>
  Array.from(text, (ch) => `U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`);
const OPAQUE = /^u[0-9A-F]{4}$/;
const percent = (n, of) => `${((n / of) * 100).toFixed(2)}%`;

const random = mulberry32(0x5eed);
const report = { font: FONT, locales: {} };
for (const [locale, { tag, namespace, suite }] of Object.entries(LOCALES)) {
  const letters = lettersOf(locale);
  const sets = {
    suite: suite ? suiteWords(suite, namespace) : [],
    positional: positional(letters),
    random: randomWords(letters, random),
  };
  const entry = { tag, sets: {}, differences: [] };
  const patterns = new Map();
  for (const [set, words] of Object.entries(sets)) {
    if (!words.length) continue;
    const font = shapeAll(words, tag);
    let agree = 0;
    let roundTrip = 0;
    words.forEach((word, i) => {
      const ours = writtenUnits(word, { locale }).filter((u) => !OPAQUE.test(u));
      if (ours.join(' ') === font[i].join(' ')) agree++;
      else {
        const key = `${set}: font ${font[i].join(' ')} / ours ${ours.join(' ')}`;
        if (!patterns.has(key)) patterns.set(key, `${cps(word).join(' ')}`);
      }
      const stored = presentation(word, { locale });
      if (
        formatPresentation(parsePresentation(stored)) === stored &&
        shapeKeyOf(stored) === shapeKey(word, { locale })
      )
        roundTrip++;
    });
    entry.sets[set] = {
      words: words.length,
      agree,
      agreement: percent(agree, words.length),
      roundTrip: percent(roundTrip, words.length),
    };
  }
  entry.differences = [...patterns].slice(0, 20).map(([k, v]) => `${k} ← ${v}`);
  entry.differenceCount = patterns.size;
  report.locales[locale] = entry;
  const line = Object.entries(entry.sets)
    .map(([set, s]) => `${set} ${s.agree}/${s.words} (${s.agreement})`)
    .join(', ');
  process.stdout.write(`${locale.padEnd(5)} ${tag.padEnd(4)} ${line}\n`);
}

if (OUT) writeFileSync(OUT, `${JSON.stringify(report, null, 2)}\n`);
else process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
