# Packaging photography for the Home catalog and the product pages (Dec 2026 change request, Change requirements/
# 2026-12-23, Mockup ZIP: 21 images), plus the Home hero photograph.
#   - main: the ten studio scenes (warm wall, green arch, leaf shadows), one per product. These are the Mockup ZIP scenes
#     with the client's updated print fronts (blender/mockups.py, the frame every pack shares, so each pack stands at
#     the same size and place): the client chose these over the raw ZIP photos, whose Almonds, Cashew and Pistachio
#     pouches still carry the old front. 1390 x 926 lossless frames, never upscaled -> {slug}-{480,960,1390}.webp
#   - alternates: the eleven other photographs as supplied (jars, luxury pouches, boxes, flat raisin labels), untouched
#     but for scaling -> {name}-1024.webp, plus the full source width when it is clearly larger (sharp on retina
#     screens, and the full-size view on product pages)
#   - hero: the mixed-nuts bowl (the Quality page's origin photo) from its 1536 px original -> /images/hero
# Writes public/images/packaging/packaging.json (sizes and widths, read by src/data/products.ts).
#   python3 blender/packaging.py
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PROJECT = os.path.dirname(HERE)
ROOT = os.path.dirname(PROJECT)
ZIP = os.path.join(ROOT, 'Change requirements', '2026-12-23', 'extracted', 'Mockup')
FRAMES = os.path.join(ROOT, 'blend-src', 'mockups')
HERO_SRC = os.path.join(ROOT, 'blend-src', 'photo', 'origins-new', 'gen-mixed-nuts', 'photo.png')
OUT = os.path.join(PROJECT, 'public', 'images', 'packaging')
HERO_OUT = os.path.join(PROJECT, 'public', 'images', 'hero')
OG_OUT = os.path.join(PROJECT, 'public', 'images', 'og')
Q = 90                                                      # WebP quality the brief asks for

MAIN = ['almonds', 'cashew', 'pistachio', 'raisins', 'golden-raisin', 'black-raisin', 'dates', 'fig', 'walnut', 'mixed-nuts']
MAIN_WIDTHS = (480, 960)                                     # plus the full frame width
# alternate view -> the supplied file it is made from (identified by the label and packaging on each photograph)
ALT = {
    'almonds-jar': 'Premium Almond Jar Display.png',
    'cashew-jar': 'Real Rich Cashew Premium Jar Mockup.png',
    'pistachio-jar': 'Premium Pistachio Jar Showcase.png',
    'almonds-pouch': 'Real Rich Almonds Luxury Pouch.png',
    'cashew-pouch': 'Real Rich Cashew Luxe Product Display.png',
    'pistachio-pouch': 'Real Rich Pistachio Premium Pouch.png',
    'dates-pouch': 'Real Rich Premium Dry Dates Pouch (2).png',
    'fig-box': 'FIG.jpg.jpeg',
    'walnut-box': 'WALNUT.jpg.jpeg',
    'black-raisin-label': 'Luxurious Real Rich Black Raisin Packaging (2).png',
    'golden-raisin-label': 'Luxury Golden Raisin Packaging (2).png',
}
ALT_WIDTH = 1024
FULL_IF = 1.15                                               # also keep the source width if it is this much larger
HERO_WIDTHS = (960, 1536)


def save(im, w, path):
    out = im if w == im.width else im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
    out.save(path, 'WEBP', quality=Q, method=6)
    return out.size, os.path.getsize(path) // 1024


def widths_for(im, base):
    ws = [w for w in base if w < im.width] + [im.width]
    return sorted(set(ws))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); os.makedirs(HERO_OUT, exist_ok=True)
    manifest = {'main': {}, 'alt': {}}
    for slug in MAIN:
        im = Image.open(os.path.join(FRAMES, f'{slug}-front-frame.png')).convert('RGB')
        ws = widths_for(im, MAIN_WIDTHS)
        kb = [f'{w}:{save(im, w, os.path.join(OUT, f"{slug}-{w}.webp"))[1]}KB' for w in ws]
        manifest['main'] = {'width': im.width, 'height': im.height, 'widths': ws}
        print(f'{slug:20s}', im.size, ' '.join(kb))
    for name, file in ALT.items():
        im = Image.open(os.path.join(ZIP, file)).convert('RGB')
        ws = [min(ALT_WIDTH, im.width)] + ([im.width] if im.width >= ALT_WIDTH * FULL_IF else [])
        kb = [f'{w}:{save(im, w, os.path.join(OUT, f"{name}-{w}.webp"))[1]}KB' for w in ws]
        manifest['alt'][name] = {'width': ws[-1], 'height': round(ws[-1] * im.height / im.width), 'widths': ws}
        print(f'{name:20s}', im.size, ' '.join(kb), '<-', file)
    im = Image.open(HERO_SRC).convert('RGB')
    for w in HERO_WIDTHS:
        print('hero', w, save(im, w, os.path.join(HERO_OUT, f'mixed-nuts-{w}.webp')))
    # link previews (og:image) for the product pages: the main photograph as a 1200 x 800 JPEG, which every preview
    # service reads (WhatsApp, where the site is shared most, included)
    os.makedirs(OG_OUT, exist_ok=True)
    for slug in MAIN:
        im = Image.open(os.path.join(FRAMES, f'{slug}-front-frame.png')).convert('RGB').resize((1200, 800), Image.LANCZOS)
        im.save(os.path.join(OG_OUT, f'{slug}.jpg'), 'JPEG', quality=86, optimize=True, progressive=True)
        print('og', slug, os.path.getsize(os.path.join(OG_OUT, f'{slug}.jpg')) // 1024, 'KB')
    json.dump(manifest, open(os.path.join(OUT, 'packaging.json'), 'w'), indent=1)
