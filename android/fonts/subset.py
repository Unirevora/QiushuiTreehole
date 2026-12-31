"""Optional regeneration with fonttools[woff]. The APK build uses the checked-in WOFF2 files."""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SOURCE = Path(sys.argv[1])
font = TTFont(SOURCE)
if font["name"].getDebugName(6) != "SourceHanSerifSC-SemiBold":
    raise ValueError("Expected SourceHanSerifSC-SemiBold.otf")

shared = set(TTFont(ROOT / "src/assets/fonts/qiushui-heading.woff2").getBestCmap())
available = set(font.getBestCmap())
ui = set()
for path in [ROOT / "android/index.html", *(ROOT / "src").rglob("*.ts*")]:
    if path.name == "mock.ts" or ".test." in path.name or "test" in path.parts:
        continue
    ui.update(map(ord, path.read_text(encoding="utf-8")))


def build(label, points):
    family = f"Qiushui {label}"
    name = family.replace(" ", "")
    target = HERE / f"qiushui-{label.lower()}.woff2"
    face = TTFont(SOURCE, recalcTimestamp=False)
    options = subset.Options()
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    options.layout_scripts = ["DFLT", "latn", "hani"]
    worker = subset.Subsetter(options=options)
    worker.populate(unicodes=points)
    worker.subset(face)
    for record in face["name"].names:
        if record.nameID in (1, 4):
            record.string = family
        elif record.nameID in (3, 6):
            record.string = name
    cff = face["CFF "].cff
    cff.fontNames[0] = name
    cff[0].FamilyName = cff[0].FullName = family
    for dictionary in cff[0].FDArray:
        dictionary.FontName = name + "-" + dictionary.FontName.split("-")[-1]
    face.flavor = "woff2"
    face.save(target)
    actual = set(TTFont(target).getBestCmap())
    if actual != points:
        raise ValueError(f"Unexpected character coverage in {target}")
    print(target.name, len(actual), target.stat().st_size, flush=True)
    return target.name


# Static labels load first. A nickname can require any remaining character.
build("Labels", (available & ui) - shared)
remaining = available - ui - shared
edges = [0, *range(0x3000, 0x10000, 0x1000), 0x30000]
rules = []
for start, end in zip(edges, edges[1:]):
    points = {c for c in remaining if start <= c < end}
    if not points:
        continue
    file = build(f"Names-{start:x}", points)
    remaining -= points
    rules.append(f"""@font-face {{
  font-family: QiushuiNames;
  src: url('./{file}') format('woff2');
  unicode-range: U+{start:X}-{end - 1:X};
  font-weight: 600;
  font-display: swap;
}}
""")
if remaining:
    raise ValueError("Unassigned code points")
(HERE / "names.css").write_text("\n".join(rules), encoding="utf-8", newline="\n")
