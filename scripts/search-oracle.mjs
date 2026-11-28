// Check the font-free Hudum shaping of `/search` against HarfBuzz and a real font, word by
// word over a dictionary, and measure how many spellings the search keys merge.
//
//   pnpm run build && node scripts/search-oracle.mjs --words DIR [--font FONT] [--out FILE]
//
// Beside the dictionary's own spellings it shapes one perturbed copy of each, drawn by a seeded
// generator so a run is repeatable: o and u swapped, ö and ü swapped, an FVS after a random
// letter, or a registry suffix joined by MVS or NNBSP. Those are the spellings a search meets
// and a dictionary never holds.
//
// The font is Noto Sans Mongolian (3.100 for the counts recorded), whose glyph names spell the
// written units a letter was set in (`u1824.AO.init`, `u182A_u1820.BA.init` for a ligature), so
// HarfBuzz's answer can be read as units and compared with `writtenUnits()`. The words are the
// `bichig` field of every row of the `*.jsonl` files in DIR, a dictionary's headwords; they
// are read and never written.
//
// Needs `hb-shape` (HarfBuzz) on the PATH and a built `dist/`.

import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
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
  return i >= 0 && args[i + 1] ? resolve(args[i + 1]) : fallback;
};
const FONT = option('--font', join(ROOT, '../gege.mn/static/fonts/NotoSansMongolian-Regular.ttf'));
const WORDS = option('--words', null);
if (!WORDS) {
  process.stderr.write(
    'usage: node scripts/search-oracle.mjs --words DIR [--font FONT] [--out FILE]\n',
  );
  process.exit(2);
}
const OUT = option('--out', null);

function readWords() {
  const rows = [];
  for (const file of readdirSync(WORDS)
    .filter((f) => f.endsWith('.jsonl'))
    .sort()) {
    for (const line of readFileSync(join(WORDS, file), 'utf8').split('\n')) {
      if (!line.trim()) continue;
      const row = JSON.parse(line);
      if (typeof row.bichig === 'string' && row.bichig) rows.push(row);
    }
  }
  return rows;
}

const unitsOfName = (name) => {
  const parts = name.split('.');
  if (parts.length < 3 || !/^u[0-9A-F]{4}(_u[0-9A-F]{4})*$/.test(parts[0])) return [];
  return parts[1].split(/(?=[A-Z])/).filter(Boolean);
};

function shapeAll(texts) {
  const run = spawnSync('hb-shape', [FONT, '-O', 'json', '--no-positions', '--no-clusters'], {
    input: `${texts.join('\n')}\n`,
    encoding: 'utf8',
    maxBuffer: 1 << 30,
  });
  if (run.error?.code === 'ENOENT') throw new Error('hb-shape not found: install HarfBuzz');
  if (run.status !== 0) throw new Error(`hb-shape failed: ${run.stderr}`);
  const rows = run.stdout.trimEnd().split('\n');
  if (rows.length !== texts.length) throw new Error(`hb-shape answered ${rows.length} rows`);
  return rows.map((row) => JSON.parse(row).flatMap((g) => unitsOfName(String(g.g))));
}

const cps = (text) =>
  Array.from(text, (ch) => `U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`);

function firstDifference(a, b) {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return {
    at: i,
    font: a.slice(i, i + 2).join(' ') || '∅',
    ours: b.slice(i, i + 2).join(' ') || '∅',
  };
}

function groups(rows, keyOf) {
  const byKey = new Map();
  for (const row of rows) {
    const key = keyOf(row.bichig);
    if (!key) continue;
    const set = byKey.get(key) ?? new Map();
    set.set(row.bichig, row);
    byKey.set(key, set);
  }
  const merged = [...byKey.values()].filter((s) => s.size > 1);
  return {
    keys: byKey.size,
    mergedKeys: merged.length,
    mergedSpellings: merged.reduce((n, s) => n + s.size, 0),
    largest: merged
      .sort((a, b) => b.size - a.size)
      .slice(0, 12)
      .map((s) => [...s.values()].map((r) => `${r.roman} (${(r.cyrillic ?? []).join('/')})`)),
  };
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

const SWAP = new Map([
  [0x1823, 0x1824],
  [0x1824, 0x1823],
  [0x1825, 0x1826],
  [0x1826, 0x1825],
]);
const FVS = [0x180b, 0x180c, 0x180d, 0x180f];
const suffixes = JSON.parse(readFileSync(join(ROOT, 'data/suffixes.json'), 'utf8'))
  .entries.filter((e) => e.join !== 'space')
  .map((e) => e.codepoints.map((c) => Number.parseInt(c.slice(2), 16)));

function perturb(text, random) {
  const cps = Array.from(text, (ch) => ch.codePointAt(0));
  const letters = cps.flatMap((c, i) => (c >= 0x1820 && c <= 0x1842 ? [i] : []));
  const pick = (list) => list[Math.floor(random() * list.length)];
  switch (Math.floor(random() * 4)) {
    case 0:
      return String.fromCodePoint(...cps.map((c) => SWAP.get(c) ?? c));
    case 1: {
      if (!letters.length) return text;
      const at = pick(letters);
      return String.fromCodePoint(...cps.slice(0, at + 1), pick(FVS), ...cps.slice(at + 1));
    }
    default:
      return String.fromCodePoint(...cps, random() < 0.5 ? 0x180e : 0x202f, ...pick(suffixes));
  }
}

const rows = readWords();
const dictionary = [...new Map(rows.map((r) => [r.bichig, r])).values()];
const random = mulberry32(0x5eed);
const perturbed = dictionary.map((r) => ({
  ...r,
  bichig: perturb(r.bichig, random),
  perturbed: true,
}));
const spellings = [...dictionary, ...perturbed];
const font = shapeAll(spellings.map((r) => r.bichig));
const patterns = new Map();
const examples = new Map();
let agree = 0;
let agreePerturbed = 0;
spellings.forEach((row, i) => {
  const ours = writtenUnits(row.bichig);
  const theirs = font[i];
  if (ours.join(' ') === theirs.join(' ')) {
    if (row.perturbed) agreePerturbed++;
    else agree++;
    return;
  }
  const d = firstDifference(theirs, ours);
  const pattern = `font ${d.font} / ours ${d.ours}`;
  patterns.set(pattern, (patterns.get(pattern) ?? 0) + 1);
  if (!examples.has(pattern))
    examples.set(
      pattern,
      `${row.roman}: ${cps(row.bichig).join(' ')} → font ${theirs.join(' ')} | ours ${ours.join(' ')}`,
    );
});

// A stored presentation must read back as itself and rebuild the key of the text.
const roundTrip = spellings.filter((row) => {
  const stored = presentation(row.bichig);
  return (
    formatPresentation(parsePresentation(stored)) !== stored ||
    shapeKeyOf(stored) !== shapeKey(row.bichig)
  );
});

const percent = (n, of) => `${((n / of) * 100).toFixed(2)}%`;
const report = {
  font: FONT,
  words: rows.length,
  dictionary: {
    spellings: dictionary.length,
    agree,
    agreement: percent(agree, dictionary.length),
  },
  perturbed: {
    spellings: perturbed.length,
    agree: agreePerturbed,
    agreement: percent(agreePerturbed, perturbed.length),
  },
  presentationRoundTripFailures: roundTrip.length,
  patterns: [...patterns.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 25)
    .map(([p, n]) => ({ count: n, pattern: p, example: examples.get(p) })),
  shapeKey: groups(dictionary, shapeKey),
};
const text = JSON.stringify(report, null, 2);
if (OUT) writeFileSync(OUT, `${text}\n`);
process.stdout.write(`${text}\n`);
