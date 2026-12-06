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

FONT_PATH = '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'
TEXT = 'MALF'
CAP_TARGET = 33.0      # cap height of the wordmark, in logo units
TRACKING = 0.12        # letter spacing, in em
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


MONO_CAP = 88.0        # cap height of the monogram letters
MONO_TOP = 56.0        # top of the monogram, centres it vertically on the 200 canvas
A_OVERLAP = 0.46       # share of the A width that sits over the M right stem


def glyph_outline(name, scale, x, y_base):
    font = TTFont(FONT_PATH)
    glyphs = font.getGlyphSet()
    pen = SVGPathPen(glyphs)
    tp = TransformPen(pen, (scale, 0, 0, -scale, x, y_base))
    glyphs[name].draw(tp)
    bp = BoundsPen(glyphs)
    glyphs[name].draw(TransformPen(bp, (scale, 0, 0, -scale, x, y_base)))
    return pen.getCommands(), bp.bounds


def monogram():
    font = TTFont(FONT_PATH)
    cmap = font.getBestCmap()
    cap = font['OS/2'].sCapHeight
    scale = MONO_CAP / cap
    hmtx = font['hmtx']
    m_name, a_name = cmap[ord('M')], cmap[ord('A')]
    m_w = hmtx[m_name][0] * scale
    a_w = hmtx[a_name][0] * scale
    total = m_w + a_w * (1 - A_OVERLAP)
    x0 = (CANVAS_W - total) / 2
    y_base = MONO_TOP + MONO_CAP
    m_d, m_b = glyph_outline(m_name, scale, x0, y_base)
    a_d, a_b = glyph_outline(a_name, scale, x0 + m_w - a_w * A_OVERLAP, y_base)
    return m_d, a_d


def main():
    d, bounds = wordmark()
    m_d, a_d = monogram()
    data = {
        'canvas': CANVAS_W,
        'monogram': {'M': m_d, 'A': a_d},
        'wordmark': {'d': d, 'bounds': bounds},
    }
    with open('src/brand/geometry.json', 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False)
    print('geometry written; wordmark bounds', [round(b, 1) for b in bounds])


if __name__ == '__main__':
    main()
