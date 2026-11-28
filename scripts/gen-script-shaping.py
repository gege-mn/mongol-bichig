# /// script
# requires-python = ">=3.11"
# dependencies = ["mongfontbuilder==0.15.3"]
# ///
"""Write src/data/scripts.ts: the shaping lookups of Todo, Sibe, Manchu and the Ali Gali sets.

    uv run scripts/gen-script-shaping.py      (or: pnpm run gen:shaping:scripts)

mongfontbuilder's own composer is run for every writing system it knows, as Noto Sans Mongolian
is built, and the lookups it writes (Phase IIa, the cmap defaults per joining position; Phase III,
the choice of written forms; the ligatures and the localized final M of Phase IIb) are written
out as a table that `src/shape.ts` replays. Hudum keeps its own replay of the MNG locale alone.

The composer is given no font: Phase III does not depend on the glyphs a font has. The data the
wheel carries must be byte-identical to `vendor/mongfontbuilder/`, or the run stops; the hash of
the vendored files is written into the output so that `test/search-scripts.test.ts` sees a stale
table.
"""

import hashlib
import json
import subprocess
import sys
from importlib.resources import files
from pathlib import Path

from fontTools.feaLib import ast
from mongfontbuilder.data import codePointToOutsideUnits
from fontTools import unicodedata
from mongfontbuilder.otl import MongFeaComposer
from mongfontbuilder.utils import getAliasesByLocale, getCharNameByAlias

ROOT = Path(__file__).resolve().parent.parent
VENDOR = ROOT / "vendor" / "mongfontbuilder"
OUT = ROOT / "src" / "data" / "scripts.ts"
LOCALES = ["MNG", "MNGx", "TOD", "TODx", "SIB", "MCH", "MCHx"]
DATA = ["aliases.json", "locales.json", "particles.json", "variants.json", "writtenUnits.json"]
POSITIONS = ["isol", "init", "medi", "fina"]
IGNORE_MARKS = 0x8
USE_MARK_FILTERING_SET = 0x10


def vendoredHash() -> str:
    wheel = files("mongfontbuilder") / "data"
    digest = hashlib.sha256()
    for name in DATA:
        vendored = (VENDOR / name).read_bytes()
        if (wheel / name).read_bytes() != vendored:
            sys.exit(f"{name}: the wheel's data differs from vendor/mongfontbuilder/")
        digest.update(name.encode() + b"\0" + vendored)
    return digest.hexdigest()[:16]


class Table:
    def __init__(self) -> None:
        self.glyphs: list[str] = []
        self.glyphIndex: dict[str, int] = {}
        self.classes: list[list[int]] = []
        self.classIndex: dict[tuple[int, ...], int] = {}
        self.lookups: list[dict] = []
        self.lookupIndex: dict[str, int] = {}

    def glyph(self, name: str) -> int:
        if name not in self.glyphIndex:
            self.glyphIndex[name] = len(self.glyphs)
            self.glyphs.append(name)
        return self.glyphIndex[name]

    def cls(self, item) -> int:
        members = tuple(dict.fromkeys(self.glyph(str(g)) for g in names(item)))
        if members not in self.classIndex:
            self.classIndex[members] = len(self.classes)
            self.classes.append(list(members))
        return self.classIndex[members]

    def anonymous(self, flags: dict, pairs: list[tuple[str, list[str]]]) -> int:
        index = len(self.lookups)
        self.lookups.append(
            {**flags, "rules": [["m", [[self.glyph(a), [self.glyph(b) for b in bs]] for a, bs in pairs]]]}
        )
        return index


def names(item) -> list[str]:
    """The glyphs of a glyph, a class or a class of classes, flattened in order."""
    if isinstance(item, str):
        return [item]
    if isinstance(item, ast.GlyphName):
        return [item.glyph]
    return [g for member in item.glyphSet() for g in names(member)]


def pairsOf(source, target) -> list[tuple[str, list[str]]]:
    sources, targets = names(source), names(target)
    if len(targets) == 1:
        return [(s, targets) for s in sources]
    assert len(sources) == len(targets), (sources, targets)
    return [(s, [t]) for s, t in zip(sources, targets)]


def convertLookup(table: Table, block: ast.LookupBlock) -> None:
    flags: dict = {}
    entry = {"rules": []}
    table.lookupIndex[block.name] = len(table.lookups)
    table.lookups.append(entry)
    rules = entry["rules"]
    for s in block.statements:
        if isinstance(s, ast.LookupFlagStatement):
            assert not flags, block.name
            if s.value & IGNORE_MARKS:
                flags["ignoreMarks"] = 1
            if s.markFilteringSet is not None:
                flags["filter"] = table.cls(s.markFilteringSet)
            assert s.value & ~(IGNORE_MARKS | USE_MARK_FILTERING_SET) == 0, (block.name, s.value)
            entry.update(flags)
        elif isinstance(s, (ast.Comment, ast.GlyphClassDefinition)):
            continue
        elif isinstance(s, ast.SingleSubstStatement):
            assert len(s.glyphs) == 1 and len(s.replacements) == 1, block.name
            pairs = pairsOf(s.glyphs[0], s.replacements[0])
            if s.prefix or s.suffix or s.forceChain:
                act = table.anonymous(flags, pairs)
                rules.append(chain(table, s.prefix, s.glyphs, [act], s.suffix))
            else:
                rules.append(["m", [[table.glyph(a), [table.glyph(b) for b in bs]] for a, bs in pairs]])
        elif isinstance(s, ast.MultipleSubstStatement):
            sequence = [str(g) for g in s.replacement]
            pairs = [(g, sequence) for g in names(s.glyph)]
            if s.prefix or s.suffix or s.forceChain:
                act = table.anonymous(flags, pairs)
                rules.append(chain(table, s.prefix, [s.glyph], [act], s.suffix))
            else:
                rules.append(["m", [[table.glyph(a), [table.glyph(b) for b in bs]] for a, bs in pairs]])
        elif isinstance(s, ast.LigatureSubstStatement):
            assert not (s.prefix or s.suffix or s.forceChain) and len(s.glyphs) == 2, block.name
            rules.append(["l", table.cls(s.glyphs[0]), table.cls(s.glyphs[1]), table.glyph(str(s.replacement))])
        elif isinstance(s, ast.ChainContextSubstStatement):
            acts = []
            for lookups in s.lookups:
                assert not lookups or len(lookups) == 1, block.name
                acts.append(table.lookupIndex[lookups[0].name] if lookups else -1)
            rules.append(chain(table, s.prefix, s.glyphs, acts, s.suffix))
        elif isinstance(s, ast.IgnoreSubstStatement):
            for prefix, glyphs, suffix in s.chainContexts:
                rules.append(chain(table, prefix, glyphs, [-1] * len(glyphs), suffix))
        elif isinstance(s, ast.ReverseChainSingleSubstStatement):
            assert not s.old_prefix and len(s.glyphs) == 1, block.name
            pairs = pairsOf(s.glyphs[0], s.replacements[0])
            ahead = [table.cls(c) for c in s.old_suffix]
            rules.append(["r", [[table.glyph(a), table.glyph(bs[0])] for a, bs in pairs], ahead])
        else:
            raise NotImplementedError((block.name, type(s).__name__))


def chain(table: Table, prefix, glyphs, acts: list[int], suffix) -> list:
    # Backtrack nearest first, as the engine reads it.
    return [
        "c",
        [table.cls(c) for c in reversed(prefix)],
        [table.cls(c) for c in glyphs],
        acts,
        [table.cls(c) for c in suffix],
    ]


def main() -> None:
    digest = vendoredHash()
    composer = MongFeaComposer(cmap={}, glyphs=[], locales=LOCALES)
    composer.compose()
    doc = composer.asFeatureFile()

    # Every lookup in GSUB order, and the features and language systems that run it.
    blocks: list[ast.LookupBlock] = []
    runs: dict[str, set[tuple[str, str]]] = {}

    def visit(statements, feature: str | None, language: list[str]) -> None:
        for s in statements:
            if isinstance(s, ast.FeatureBlock):
                visit(s.statements, s.name, ["dflt"])
            elif isinstance(s, ast.ScriptStatement):
                language[0] = "DFLT" if s.script == "DFLT" else "dflt"
            elif isinstance(s, ast.LanguageStatement):
                if language[0] != "DFLT":
                    language[0] = s.language.strip()
            elif isinstance(s, (ast.LookupBlock, ast.LookupReferenceStatement)):
                if isinstance(s, ast.LookupBlock):
                    blocks.append(s)
                name = s.name if isinstance(s, ast.LookupBlock) else s.lookup.name
                if feature is not None and language[0] != "DFLT":
                    runs.setdefault(name, set()).add((feature, language[0]))

    visit(doc.statements, None, ["dflt"])

    # Of what a font adds after Phase III, the ligatures are kept: a ligature that skips a mark
    # moves the mark behind it, which the Ali Gali suites expect. The pre_mvs drawing and the
    # split of a wide MVS name glyphs differently but draw the same units, and are left out.
    def kept(name: str) -> bool:
        return name.startswith(("IIa.", "III.", "IIb.localized.", "IIb.ligature"))

    needed: set[str] = set()
    byName = {b.name: b for b in blocks}

    def need(name: str) -> None:
        if name in needed:
            return
        needed.add(name)
        for s in byName[name].statements:
            if isinstance(s, ast.ChainContextSubstStatement):
                for lookups in s.lookups:
                    for lookup in lookups or []:
                        need(lookup.name)

    for name in runs:
        if kept(name):
            need(name)

    table = Table()
    for block in blocks:
        if block.name in needed:
            convertLookup(table, block)

    rclt: dict[int, set[str]] = {}
    cmap: dict[int, dict[str, str]] = {}
    for name, registrations in runs.items():
        if not kept(name):
            continue
        index = table.lookupIndex[name]
        for feature, language in registrations:
            if feature in POSITIONS:
                for rule in table.lookups[index]["rules"]:
                    assert rule[0] == "m", name
                    for source, (target,) in rule[1]:
                        cp = int(table.glyphs[source].removeprefix("u"), 16)
                        cmap.setdefault(cp, {})[feature] = table.glyphs[target]
            elif feature == "rclt":
                rclt.setdefault(index, set()).add(language)
            else:
                raise NotImplementedError((name, feature))

    # A letter outside every writing system, which a font covering them all draws from the
    # written units the data gives it; the composer leaves it out when no font is given.
    for cp, positionToUnits in codePointToOutsideUnits.items():
        for position, units in positionToUnits.items():
            cmap.setdefault(cp, {}).setdefault(position, f"u{cp:04X}.{''.join(units)}.{position}")

    languages = sorted({i for v in rclt.values() for i in v})
    out = {
        "glyphs": table.glyphs,
        "classes": table.classes,
        "lookups": table.lookups,
        # A lookup that every language system runs has no list.
        "rclt": [
            [index, sorted(langs)] if set(langs) != set(languages) else [index]
            for index, langs in sorted(rclt.items())
        ],
        # The letters (vowels and consonants) of each locale, an Ali Gali set without the letters
        # of the writing system it extends.
        "letters": {
            locale: sorted(
                ord(unicodedata.lookup(getCharNameByAlias(locale, alias)))
                for alias in getAliasesByLocale(locale)
            )
            for locale in LOCALES
        },
        "cmap": {
            f"{cp:04X}": [cmap[cp].get(p) for p in POSITIONS] for cp in sorted(cmap)
        },
    }

    OUT.write_text(
        "// Generated by scripts/gen-script-shaping.py from mongfontbuilder 0.15.3 for the locales\n"
        f"// {' '.join(LOCALES)}. Do not edit.\n"
        f"export const VENDORED_HASH = '{digest}';\n\n"
        "export interface ScriptTable {\n"
        "  readonly glyphs: readonly string[];\n"
        "  readonly classes: readonly (readonly number[])[];\n"
        "  readonly lookups: readonly ScriptLookup[];\n"
        "  /** The lookups shaping runs in order, with the language systems that run each, all\n"
        "   * of them when no list is given. */\n"
        "  readonly rclt: readonly (readonly [number] | readonly [number, readonly string[]])[];\n"
        "  /** By code point: the glyph for each joining position, isol init medi fina. */\n"
        "  readonly cmap: Readonly<Record<string, readonly (string | null)[]>>;\n"
        "  /** The letters of each locale by code point; an Ali Gali set lists only its own. */\n"
        "  readonly letters: Readonly<Record<string, readonly number[]>>;\n"
        "}\n\n"
        "export interface ScriptLookup {\n"
        "  readonly ignoreMarks?: 1;\n"
        "  readonly filter?: number;\n"
        "  readonly rules: readonly ScriptRule[];\n"
        "}\n\n"
        "/** m: glyph to sequence; l: ligature of two classes; c: chain (backtrack nearest first,\n"
        " * input, the lookup each input runs or -1, lookahead); r: reverse chain. */\n"
        "export type ScriptRule =\n"
        "  | readonly ['m', readonly (readonly [number, readonly number[]])[]]\n"
        "  | readonly ['l', number, number, number]\n"
        "  | readonly ['c', readonly number[], readonly number[], readonly number[], readonly number[]]\n"
        "  | readonly ['r', readonly (readonly [number, number])[], readonly number[]];\n\n"
        "export const scripts: ScriptTable = JSON.parse(\n"
        f"  {json.dumps(json.dumps(out, separators=(',', ':')))},\n"
        ");\n",
        encoding="utf-8",
    )
    subprocess.run(["pnpm", "biome", "format", "--write", str(OUT)], cwd=ROOT, check=True,
                   capture_output=True)
    print(f"{OUT.relative_to(ROOT)}: {len(table.glyphs)} glyphs, {len(table.classes)} classes, "
          f"{len(table.lookups)} lookups, {len(out['rclt'])} run, {len(cmap)} code points")


if __name__ == "__main__":
    main()
