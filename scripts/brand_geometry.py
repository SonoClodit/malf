"""Single source of the MALF logo geometry.

Monogram: M (ivory) and A (dusty rose) drawn as filled polygons on a 200-unit grid,
with the A crossbar running through the M's right stem, as in brand/brand-reference.jpg.
Wordmark: "MALF" converted to vector outlines from a system serif, spaced to match the reference.
Writes src/brand/geometry.json, consumed by the MalfLogo component.
"""
import json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen

# Monogram, raw coordinates (before the optical shift applied in the component).
M_POLYS = [
    # top serifs
    [[26, 44], [48, 44], [48, 49], [26, 49]],
    [[104, 44], [126, 44], [126, 49], [104, 49]],
    # left stem (thin)
    [[36, 49], [41, 49], [41, 146], [36, 146]],
    # left diagonal (thick), top to the bottom apex
    [[37, 49], [50, 49], [82, 146], [70, 146]],
    # right diagonal (thick), apex to the top right
    [[70, 146], [82, 146], [116, 49], [103, 49]],
    # right stem (thin)
    [[112, 49], [116, 49], [116, 146], [112, 146]],
    # bottom serifs
    [[62, 146], [90, 146], [90, 150], [62, 150]],
]
A_POLYS = [
    # apex serif
    [[120, 44], [142, 44], [142, 49], [120, 49]],
    # left leg (thin)
    [[126, 49], [131, 49], [100, 146], [95, 146]],
    # right leg (thick)
    [[136, 49], [147, 49], [176, 146], [165, 146]],
    # crossbar, crossing the M's right stem
    [[108, 107], [160, 107], [160, 112], [108, 112]],
    # bottom serifs
    [[88, 146], [108, 146], [108, 150], [88, 150]],
    [[158, 146], [182, 146], [182, 150], [158, 150]],
]

FONT_PATH = '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'
TEXT = 'MALF'
CAP_TARGET = 30.0      # cap height of the wordmark, in logo units
TRACKING = 0.2         # letter spacing, in em
BASELINE_Y = 200.0     # wordmark baseline in the full logo
CANVAS_W = 200.0


def wordmark():
    font = TTFont(FONT_PATH)
    upm = font['head'].unitsPerEm
    cap = font['OS/2'].sCapHeight
    scale = CAP_TARGET / cap
    cmap = font.getBestCmap()
    glyphs = font.getGlyphSet()
    hmtx = font['hmtx']
    track = TRACKING * upm
    # total advance, with tracking between letters (not after the last one)
    advances = [hmtx[cmap[ord(c)]][0] for c in TEXT]
    total = sum(advances) + track * (len(TEXT) - 1)
    x0 = (CANVAS_W - total * scale) / 2
    pen = SVGPathPen(glyphs)
    cursor = 0.0
    bounds = BoundsPen(glyphs)
    for c, adv in zip(TEXT, advances):
        name = cmap[ord(c)]
        # flip y (font y goes up), scale, move to the baseline
        tp = TransformPen(pen, (scale, 0, 0, -scale, x0 + cursor * scale, BASELINE_Y))
        glyphs[name].draw(tp)
        tb = TransformPen(bounds, (scale, 0, 0, -scale, x0 + cursor * scale, BASELINE_Y))
        glyphs[name].draw(tb)
        cursor += adv + track
    return pen.getCommands(), bounds.bounds


def main():
    d, bounds = wordmark()
    data = {
        'canvas': CANVAS_W,
        'monogram': {'M': M_POLYS, 'A': A_POLYS},
        'wordmark': {'d': d, 'bounds': bounds},
    }
    with open('src/brand/geometry.json', 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False)
    print('geometry written; wordmark bounds', [round(b, 1) for b in bounds])


if __name__ == '__main__':
    main()
