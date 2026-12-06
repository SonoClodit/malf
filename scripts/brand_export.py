"""Writes the public SVG files from src/brand/geometry.json (same shapes as the MalfLogo component)."""
import json, pathlib

G = json.load(open('src/brand/geometry.json', encoding='utf-8'))
IVORY, BURGUNDY, ROSE, DEEP = '#F9F4EA', '#451425', '#C5949E', '#3D1120'
SHIFT = 'translate(-4 3)'


def poly(polys):
    return ' '.join('M' + ' L'.join(f'{x} {y}' for x, y in p) + ' Z' for p in polys)


def mark(ink):
    return (f'<g transform="{SHIFT}"><path d="{poly(G["monogram"]["M"])}" fill="{ink}"/>'
            f'<path d="{poly(G["monogram"]["A"])}" fill="{ROSE}"/></g>')


def svg(vb, body, label='MALF'):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="{label}">'
            f'<title>{label}</title>{body}</svg>\n')


def write(name, text):
    p = pathlib.Path('public/icons') / name
    p.write_text(text, encoding='utf-8')
    print('wrote', p)


write('logo-full.svg', svg('0 36 200 176', mark(IVORY) + f'<path d="{G["wordmark"]["d"]}" fill="{IVORY}"/>'))
write('logo-full-light.svg', svg('0 36 200 176', mark(BURGUNDY) + f'<path d="{G["wordmark"]["d"]}" fill="{BURGUNDY}"/>'))
write('logo-monogram.svg', svg('0 0 200 200', mark(IVORY)))
write('logo-monogram-light.svg', svg('0 0 200 200', mark(BURGUNDY)))
icon_body = lambda ink, bg: (f'<rect width="200" height="200" rx="46" fill="{bg}"/>'
                              f'<g transform="translate(100 100) scale(0.72) translate(-100 -100)">{mark(ink)}</g>')
write('icon.svg', svg('0 0 200 200', icon_body(IVORY, BURGUNDY)))
write('icon-light.svg', svg('0 0 200 200', icon_body(BURGUNDY, IVORY)))

# Square full-bleed variants: iOS and Android apply their own masks.
square = lambda body: svg('0 0 200 200', body)
write('icon-square.svg', square(f'<rect width="200" height="200" fill="{BURGUNDY}"/>'
                                f'<g transform="translate(100 100) scale(0.72) translate(-100 -100)">{mark(IVORY)}</g>'))
# Maskable: the mark sits inside the central 80% safe zone.
write('icon-maskable.svg', square(f'<rect width="200" height="200" fill="{BURGUNDY}"/>'
                                  f'<g transform="translate(100 100) scale(0.56) translate(-100 -100)">{mark(IVORY)}</g>'))
