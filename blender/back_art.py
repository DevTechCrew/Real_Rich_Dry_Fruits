# Back-of-pack artwork for every product, from the client's print files (Change requirements/2026-11-30, Front and Back
# ZIP: REAL RICH ALMOND / CASHEW / PISTA). Each print file is the whole pouch film: the front, the bottom gusset, then
# the back printed upside down. The back is cut at the same 16 x 23 cm window as the front PDFs (matched against
# Almonds.pdf: 152 px below the top of the film at this scale) and turned upright. Almond, Cashew and Pista have their
# own backs; every other product uses the almond back as the template with only the product name changed, and the net
# weight where it differs (Fig and Walnut: 500 G), as the Nov 2026 change request asks.
# Run with the system Python (needs Pillow):  python3 blender/back_art.py   ->  ../blend-src/art/back-<slug>.png
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # the folder that holds real-rich/
SRC = os.path.join(ROOT, 'Change requirements', '2026-11-30', 'extracted', 'front and back')
OUT = os.path.join(ROOT, 'blend-src', 'art')
FILM = {'almonds': 'REAL RICH ALMOND.jpg.jpeg', 'cashew': 'REAL RICH CASHEW.jpg.jpeg', 'pistachio': 'REAL RICH PISTA.jpg.jpeg'}
BACK_BOX = (385, 4175, 2099, 6640)        # the back panel in the print file (2484 x 7324), upside down
# product -> (ingredient line, net weight or None to keep 250 G); all made from the almond back
FROM_ALMOND = {
    'raisins': ('Raisins', None), 'golden-raisin': ('Golden Raisins', None), 'black-raisin': ('Black Raisins', None),
    'dates': ('Dry Dates', None), 'fig': ('Figs', '500 G'), 'walnut': ('Walnuts', '500 G'), 'mixed-nuts': ('Mixed Nuts', None),
}
FONT = '/System/Library/Fonts/HelveticaNeue.ttc'                   # matches the print to within a pixel
CREAM, WHITE = (250, 233, 205), (254, 254, 254)
# where the replaced words sit on the upright back (1714 x 2465): clear box, text baseline, size in px, ink
INGREDIENT = dict(clear=(240, 1403, 600, 1436), at=(248, 1430), size=28, ink=(0, 0, 0), bg=CREAM)
WEIGHT = dict(clear=(1294, 1888, 1440, 1922), at=(1300, 1916), size=26, ink=(36, 36, 34), bg=WHITE)   # printed dark grey


def back(slug):
    return Image.open(os.path.join(SRC, FILM[slug])).convert('RGB').crop(BACK_BOX).rotate(180)


def write(im, spec, text):
    d = ImageDraw.Draw(im)
    d.rectangle(spec['clear'], fill=spec['bg'])
    d.text(spec['at'], text, font=ImageFont.truetype(FONT, spec['size'], index=0), fill=spec['ink'], anchor='ls')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for slug in FILM:
        back(slug).save(os.path.join(OUT, f'back-{slug}.png')); print('back', slug)
    for slug, (name, weight) in FROM_ALMOND.items():
        im = back('almonds')
        write(im, INGREDIENT, name)
        if weight:
            write(im, WEIGHT, weight)
        im.save(os.path.join(OUT, f'back-{slug}.png')); print('back', slug, '<- almonds:', name, weight or '')
