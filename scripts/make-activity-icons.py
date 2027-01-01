"""Build the original 24 x 24 activity symbols for older system fonts.

Run with Python 3 and fonttools. Only the generated WOFF is used by the game.
"""
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path

# Filled contours in screen coordinates. Holes run in the opposite direction.
SHAPES = {
    "🪨": "M2 18L4 12L10 10L19 12L22 17L20 20L5 20Z M6 8L9 4L15 3L19 7L17 9L10 7Z",
    "🪶": "M2 21L6 15Q3 8 17 2L22 2L21 8L16 10L20 10Q17 17 9 17L17 7L4 22Z",
    "🪁": "M2 8L16 2L22 9L12 19L11 17L16 12L7 10L10 16L8 17Z "
          "M7 8L16 10L15 5Z M9 17Q7 22 2 19L2 21Q8 25 11 18Z",
    "🪢": "M1 10H6V14H1Z M18 10H23V14H18Z M6 9L10 4H14L18 9L14 10L12 7L10 10Z "
          "M6 15L10 20H14L18 15L14 14L12 17L10 14Z M8 11H16V13H8Z",
    "🪝": "M14 10Q7 6 12 2Q17 -1 20 5Q21 9 17 10V16Q17 22 10 22Q3 22 3 15V9L10 14H6"
          "Q5 19 10 19Q14 19 14 16Z M13 6Q13 8 15 8Q18 8 18 6Q18 4 15 4Q13 4 13 6Z",
    "🫧": "M1 15Q1 8 8 8Q15 8 15 15Q15 22 8 22Q1 22 1 15Z "
          "M4 15Q4 19 8 19Q12 19 12 15Q12 11 8 11Q4 11 4 15Z "
          "M12 5Q12 1 17 1Q22 1 22 5Q22 9 17 9Q12 9 12 5Z "
          "M15 5Q15 7 17 7Q19 7 19 5Q19 3 17 3Q15 3 15 5Z M18 13H22V17H18Z",
    "🪷": "M12 2Q19 10 12 17Q5 10 12 2Z M1 9Q8 9 11 20Q2 20 1 9Z M23 9Q22 20 13 20Q16 9 23 9Z",
}


def build():
    names = {ord(c): f"u{ord(c):X}" for c in SHAPES}
    builder = FontBuilder(960, isTTF=True)
    builder.setupGlyphOrder([".notdef", *names.values()])
    builder.setupCharacterMap(names)
    glyphs = {".notdef": TTGlyphPen(None).glyph()}
    for char, path in SHAPES.items():
        pen = TTGlyphPen(None)
        parse_path(path, TransformPen(pen, (40, 0, 0, -40, 0, 800)))
        glyphs[names[ord(char)]] = pen.glyph()
    builder.setupGlyf(glyphs)
    builder.setupHorizontalMetrics({k: (960, getattr(g, "xMin", 0)) for k, g in glyphs.items()})
    builder.setupHorizontalHeader(ascent=800, descent=-160)
    builder.setupNameTable(dict(familyName="Koop Activity", styleName="Regular",
                                fullName="Koop Activity", psName="KoopActivity"))
    builder.setupOS2(sTypoAscender=800, sTypoDescender=-160, usWinAscent=800, usWinDescent=160)
    builder.setupPost()
    font = builder.font
    font.recalcTimestamp = False
    font["head"].created = font["head"].modified = 3848947200
    font.flavor = "woff"
    font.save(Path(__file__).resolve().parents[1] / "public/ui/activity-icons.woff")


if __name__ == "__main__":
    build()
