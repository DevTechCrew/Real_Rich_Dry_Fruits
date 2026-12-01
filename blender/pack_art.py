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
SIZE = (1714, 2465)                                        # 16 x 23 at the print files' resolution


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


def box_front(name):
    from mockups import coeffs
    im = Image.open(os.path.join(FB, name)).convert('RGB'); w, h = 1024, 1472
    return im.transform((w, h), Image.PERSPECTIVE, coeffs([(0, 0), (w, 0), (w, h), (0, h)], BOX_FACE), Image.BICUBIC)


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
        out[slug] = box_front(name)
    for slug, im in out.items():
        im.save(os.path.join(OUT, f'{slug}.png')); print(f'{slug:14s} {im.width} x {im.height}')
