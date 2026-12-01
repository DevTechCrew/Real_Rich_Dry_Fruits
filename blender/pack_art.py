# Front artwork of every pack, flat and untouched, as high-resolution textures (blend-src/art/<slug>.png) for the
# Blender renders, the live 3D pouch, the product pages and the mockups (blender/mockups.py).
# The Nov 2026 change request supplies the updated packaging (Change requirements/2026-11-30, Front and Back ZIP):
#   - Almond, Cashew, Pista: the front panel of the client's print files (the whole pouch film), cut at the 16 x 23 cm
#     window of the original PDFs (matched against Almonds.pdf: 152 px below the top of the film at this scale);
#   - Golden and Black Raisin: the flat artwork, cut to 16:23 (a strip off the top and bottom, never stretched);
#   - Dry Dates: the face-on pouch photo, cut at its outline (Vision), the rounded corners filled from the art beside
#     them, trimmed to 16:23;
#   - Fig, Walnut: the box photos, the front face rectified from its four corners (a perspective warp), 16 x 23.
# Raisins and Mixed Nuts had no updated file: their PDFs (Available Info), page 1, untouched.
# Also: the box side panels (rectified like the fronts) and the pouch's die-cut mask (pouch-mask.png: the client's zip
# pouch outline as measured on the mockups: 0.8 cm top corners, 0.6 cm bottom corners, round tear notches 1.7 cm below
# the top), used by the Blender pouch (rr.pouch) and the live 3D (three.js) alike.
# Run with the project venv (PyMuPDF, Pillow):  python3 blender/pack_art.py
import os, sys
import numpy as np
import fitz
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # the folder that holds real-rich/
PDFS = os.path.join(ROOT, 'Available Info')
FB = os.path.join(ROOT, 'Change requirements', '2026-11-30', 'extracted', 'front and back')
OUT = os.path.join(ROOT, 'blend-src', 'art')
PDF = {'raisins': 'Raisins.pdf', 'mixed-nuts': 'Mixed nuts.pdf'}
FILM = {'almonds': 'REAL RICH ALMOND.jpg.jpeg', 'cashew': 'REAL RICH CASHEW.jpg.jpeg', 'pistachio': 'REAL RICH PISTA.jpg.jpeg'}
FRONT_BOX = (385, 684, 2099, 3149)                         # the front panel in the print file (2484 x 7324)
FLAT = {'golden-raisin': 'Luxury Golden Raisin Packaging.png', 'black-raisin': 'Luxurious Real Rich Black Raisin Packaging.png'}
DATES = 'Real Rich Premium Dry Dates Pouch.png'
BOXES = {'fig': 'fig box.jpeg', 'walnut': 'WhatsApp Image 2026-11-27 at 10.56.26.jpeg'}
BOX_FACE = [(327, 118), (996, 170), (995, 1140), (327, 1172)]   # front face on both box photos, clockwise from top left
BOX_SIDE = [(196, 182), (327, 118), (327, 1172), (196, 1142)]   # the left side panel
BOX_DEPTH = 7.0                                            # cm (rr.BOX_SIZE)
MASK = dict(W=16.0, H=23.0, px=40, top_r=0.8, bottom_r=0.6, notch_y=1.7, notch_r=0.25)
SIZE = (1714, 2465)                                        # 16 x 23 at the print files' resolution
# faces that only exist at low resolution in the supplied files, restored by Codex (Dec 2026, blend-src/photo/restore):
# their restored art is kept, not overwritten by the low-resolution cut (the originals are in blend-src/art/pre-restore)
RESTORED = ('fig', 'walnut', 'dates', 'fig-side', 'walnut-side')


def to_16_23(im):
    """Cut to the pouch's 16:23 without stretching: a strip off the top and bottom."""
    h = round(im.width * 23 / 16); top = max(0, (im.height - h) // 2)
    return im.crop((0, top, im.width, top + h))


def dates():
    from cutouts import lift, bbox
    from mockups import fill, largest_shape
    path = os.path.join(FB, DATES); im = Image.open(path).convert('RGB')
    m = largest_shape(lift(path)[0])
    x0, y0, x1, y1 = bbox(m, 0.5); x0 += 28; x1 -= 28              # the film, inside the photo's shaded rim
    inside = Image.fromarray(((m > 0.9) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(25))
    rgba = np.asarray(im, np.float32) / 255
    face = fill(rgba[y0:y1, x0:x1], np.asarray(inside, bool)[y0:y1, x0:x1])   # corners filled from the art beside them
    face = Image.fromarray((np.clip(face, 0, 1) * 255 + 0.5).astype(np.uint8))
    h = round(face.width * 23 / 16); cut = face.height - h; top = round(cut * 0.8)
    return face.crop((0, top, face.width, top + h))


def box_panel(name, quad, w, h=1472):
    from mockups import coeffs
    im = Image.open(os.path.join(FB, name)).convert('RGB')
    return im.transform((w, h), Image.PERSPECTIVE, coeffs([(0, 0), (w, 0), (w, h), (0, h)], quad), Image.BICUBIC)


def pouch_mask(ss=4):
    """The die-cut in the pouch's UV space (16 x 23 cm film, 40 px/cm): white film, rounded corners and round tear
    notches cut out, anti-aliased."""
    from PIL import ImageDraw
    k = MASK['px'] * ss; W, H = round(MASK['W'] * k), round(MASK['H'] * k)
    im = Image.new('L', (W, H), 255); d = ImageDraw.Draw(im)
    for r, top in ((MASK['top_r'] * k, True), (MASK['bottom_r'] * k, False)):
        for left in (True, False):
            cx = r if left else W - r; cy = r if top else H - r
            x0, x1 = (0, cx) if left else (cx, W); y0, y1 = (0, cy) if top else (cy, H)
            d.rectangle([x0, y0, x1, y1], fill=0); d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
    ny, nr = MASK['notch_y'] * k, MASK['notch_r'] * k
    for cx in (0, W):
        d.ellipse([cx - nr, ny - nr, cx + nr, ny + nr], fill=0)
    return im.resize((W // ss, H // ss), Image.LANCZOS)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    out = {}
    for slug, pdf in PDF.items():
        pix = fitz.open(os.path.join(PDFS, pdf))[0].get_pixmap(dpi=400, alpha=False)
        out[slug] = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
    for slug, name in FILM.items():
        out[slug] = Image.open(os.path.join(FB, name)).convert('RGB').crop(FRONT_BOX)
    for slug, name in FLAT.items():
        out[slug] = to_16_23(Image.open(os.path.join(FB, name)).convert('RGB'))
    out['dates'] = dates()
    for slug, name in BOXES.items():
        out[slug] = box_panel(name, BOX_FACE, 1024)
        out[f'{slug}-side'] = box_panel(name, BOX_SIDE, round(1472 * BOX_DEPTH / 23))
    out['pouch-mask'] = pouch_mask()
    for slug, im in out.items():
        if slug in RESTORED and os.path.exists(os.path.join(OUT, f'{slug}.png')):
            print(f'{slug:14s} kept (restored by Codex: blend-src/photo/restore, see README)'); continue
        im.save(os.path.join(OUT, f'{slug}.png')); print(f'{slug:14s} {im.width} x {im.height}')
