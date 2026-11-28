import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { toScript } from '../src/romanize.js';
import { foldText, fts5Match, queryWords, shapeKey, writtenUnits } from '../src/search.js';

const script = (roman: string): string =>
  roman
    .split(' ')
    .map((w) => toScript(w))
    .join(' ');

/** An FTS5 index of the given texts, by the keys alone, and a search of it ranked by bm25. */
function index(texts: readonly string[]) {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE VIRTUAL TABLE search USING fts5(text, shape)');
  const insert = db.prepare('INSERT INTO search (rowid, text, shape) VALUES (?, ?, ?)');
  texts.forEach((text, i) => {
    insert.run(i + 1, text, shapeKey(text));
  });
  const find = db.prepare(
    'SELECT rowid FROM search WHERE search MATCH ? ORDER BY bm25(search, 4.0, 1.0), rowid',
  );
  const ranked = (query: string, prefix = false): number[] => {
    const match = fts5Match(query, { prefix, columns: { text: 'text' } });
    if (!match) return [];
    return find.all(match).map((row) => Number(row.rowid));
  };
  return {
    ranked,
    /** The rows found, in rowid order: which, not how well. */
    found: (query: string, prefix = false): number[] => ranked(query, prefix).sort((a, b) => a - b),
  };
}

describe('fts5Match on a real FTS5 index', () => {
  const texts = [
    script('monggol ulus'),
    script('monggul'),
    script('munggol'),
    script('nom-un'),
    script('nom'),
    script('γar'),
  ];
  const { found: search } = index(texts);

  it('finds every spelling of a word drawn the same way', () => {
    expect(search(script('munggul'))).toEqual([1, 2, 3]);
  });

  it('finds a stem in its suffixed form, and the suffixed form only where it is', () => {
    expect(search(script('nom'))).toEqual([4, 5]);
    expect(search(script('nom-un'))).toEqual([4]);
  });

  it('needs every word of the query', () => {
    expect(search(script('monggul ulus'))).toEqual([1]);
  });

  it('matches the word being typed as a prefix', () => {
    expect(search(script('monggu'), true)).toEqual([1, 2, 3]);
    expect(search(script('monggu'))).toEqual([]);
  });

  it('reads FTS5 syntax typed in a query as plain text', () => {
    expect(fts5Match('NOT " OR * mongol')).toBe('');
    expect(fts5Match('NOT "', { columns: { text: 'text' } })).toBe('{text} : "not"');
    expect(fts5Match('a"b', { columns: { text: 'text' } })).toBe('{text} : "a""b"');
    expect(search(`${script('nom')} " * ( ^`)).toEqual([4, 5]);
    expect(search(`${script('nom')} NOT`)).toEqual([]);
  });
});

describe('mixed scripts', () => {
  const texts = [
    `Mongol ${script('monggul')} Монгол`,
    `Mongol ${script('nom')}`,
    `${script('munggol')} улс`,
  ];
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE VIRTUAL TABLE search USING fts5(text, shape)');
  const insert = db.prepare('INSERT INTO search (rowid, text, shape) VALUES (?, ?, ?)');
  texts.forEach((text, i) => {
    insert.run(i + 1, text.toLowerCase(), shapeKey(text));
  });
  const find = db.prepare('SELECT rowid FROM search WHERE search MATCH ? ORDER BY rowid');
  const search = (query: string): number[] =>
    find.all(fts5Match(query, { columns: { text: 'text' } })).map((row) => Number(row.rowid));

  it('finds Latin and Cyrillic words in the text column', () => {
    expect(search('mongol')).toEqual([1, 2]);
    expect(search('МОНГОЛ')).toEqual([1]);
  });

  it('needs every word of a query that mixes scripts', () => {
    expect(search(`mongol ${script('munggul')}`)).toEqual([1]);
    expect(search(`${script('monggol')} улс`)).toEqual([3]);
  });
});

describe('ranking', () => {
  it('puts the spelling as typed before one only drawn the same way', () => {
    const { ranked } = index([script('munggol'), script('monggul')]);
    expect(ranked(script('monggul'))).toEqual([2, 1]);
  });
});

describe('queryWords', () => {
  it('drops a single letter being typed, which would match everything', () => {
    expect(queryWords(script('m'), { prefix: true })).toEqual([]);
  });

  it('keeps a suffixed word as its tokens in order', () => {
    const [word] = queryWords(script('nom-un'));
    expect(word?.tokens).toEqual(shapeKey(script('nom-un')).split(' '));
    expect(word?.prefix).toBe(false);
  });

  it('refuses a column name FTS5 would read as syntax', () => {
    expect(() => fts5Match(script('nom'), { columns: { shape: 'a} OR {b' } })).toThrow();
  });
});

describe('audit regressions', () => {
  const nom = script('nom');
  const ulus = script('ulus');

  it('keys a word cut by an invisible character from the web as the word it draws', () => {
    for (const cut of [0x200b, 0xad, 0x2060, 0xfeff, 0x200e, 0x34f].map((cp) =>
      String.fromCodePoint(cp),
    )) {
      const word = script('nama');
      const cutWord = `${word.slice(0, 2)}${cut}${word.slice(2)}`;
      expect(shapeKey(cutWord), cut.codePointAt(0)?.toString(16)).toBe(shapeKey(word));
    }
  });

  it('gives no key to a run longer than a word, and does not spend seconds on it', () => {
    const run = script('monggol').repeat(20_000);
    const started = performance.now();
    expect(shapeKey(run)).toBe('');
    expect(writtenUnits(run)).toEqual([]);
    expect(fts5Match(run)).toBe('');
    expect(performance.now() - started).toBeLessThan(500);
    expect(shapeKey(`${run} ${nom}`)).toBe(shapeKey(nom));
  });

  it('shapes a long document word by word, in linear time', () => {
    const doc = Array.from({ length: 4000 }, () => script('monggol')).join(' ');
    const started = performance.now();
    expect(writtenUnits(doc)).toHaveLength(4000 * writtenUnits(script('monggol')).length);
    expect(performance.now() - started).toBeLessThan(1000);
  });

  it('keeps every bichig run of a query word, punctuation or digits between them', () => {
    const glued = [`${nom}᠂${ulus}`, `${nom}2${ulus}`, `${nom}"${ulus}`];
    for (const word of glued)
      expect(fts5Match(word)).toBe(`{shape} : "${shapeKey(`${nom} ${ulus}`)}"`);
  });

  it('never leaves an FTS5 string open on a NUL', () => {
    const db = new DatabaseSync(':memory:');
    db.exec('CREATE VIRTUAL TABLE search USING fts5(text, shape)');
    const find = db.prepare('SELECT rowid FROM search WHERE search MATCH ?');
    for (const query of ['a\0b', `${nom}\0`, '\0', `x\0 ${nom}`])
      for (const prefix of [false, true]) {
        const match = fts5Match(query, { prefix, columns: { text: 'text' } });
        if (match) expect(() => find.all(match), JSON.stringify(query)).not.toThrow();
      }
  });

  it('still finds the word when the stem typed so far ends on a connector', () => {
    const typed = `${script('alačuγ')}${String.fromCodePoint(0x180e)}`;
    const [word] = queryWords(typed, { prefix: true });
    expect(word?.prefix).toBe(true);
    // Before a chachlag a the γ takes another form: the stem is matched as a prefix.
    expect(shapeKey(script('alačuγ-a')).startsWith(word?.tokens[0] ?? '-')).toBe(true);
  });

  it('matches the stem alone while a suffix is being typed', () => {
    const typing = `${nom}${String.fromCodePoint(0x180e)}${script('ač')}`;
    expect(queryWords(typing, { prefix: true })).toEqual([
      { tokens: [shapeKey(nom)], prefix: false },
    ]);
  });

  it('folds the text column the way the docs say by default', () => {
    expect(foldText(`${script('nay1ma')} Монгол${String.fromCodePoint(0x200b)}`)).toBe(
      `${script('nayma')} монгол`,
    );
    expect(fts5Match(script('nay1ma'), { columns: { text: 'text' } })).toContain(
      `{text} : "${script('nayma')}"`,
    );
  });
});

describe('a suffix set off by a plain space', () => {
  const MVS = String.fromCodePoint(0x180e);
  const joined = `${script('nom')}${MVS}${script('un')}`;
  const spaced = `${script('nom')} ${script('un')}`;
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE VIRTUAL TABLE search USING fts5(text, shape)');
  const insert = db.prepare('INSERT INTO search (rowid, text, shape) VALUES (?, ?, ?)');
  [joined, spaced, script('naran'), script('nar')].forEach((text, i) => {
    insert.run(i + 1, foldText(text), shapeKey(text));
  });
  const find = db.prepare('SELECT rowid FROM search WHERE search MATCH ? ORDER BY rowid');
  const search = (query: string): number[] =>
    find.all(fts5Match(query)).map((row) => Number(row.rowid));

  it('is drawn, and keyed, apart from the suffix joined by MVS', () => {
    expect(shapeKey(spaced)).not.toBe(shapeKey(joined));
  });

  it('is found by the joined query, and the joined text by the spaced query', () => {
    expect(search(joined)).toEqual([1, 2]);
    expect(search(spaced)).toEqual([1, 2]);
  });

  it('leaves alone a word that only looks like a suffix when nothing comes before it', () => {
    expect(search(script('nar'))).toEqual([4]);
  });
});
