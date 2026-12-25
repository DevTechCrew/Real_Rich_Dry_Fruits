# The packs standing beside the bowl in the Home hero: the show-<slug> studio renders (render_sections.py lineup) with
# the render's faint shadow haze cut away, so nothing shows as a box on the dark hero (CSS adds the drop shadow).
#   python3 blender/hero_packs.py   ->  public/images/hero/pack-<slug>.webp
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PROJECT = os.path.dirname(HERE)
SRC = os.path.join(os.path.dirname(PROJECT), 'blend-src', 'out', 'sections')
OUT = os.path.join(PROJECT, 'public', 'images', 'hero')

for slug in ('cashew', 'almonds', 'mixed-nuts'):
    a = np.asarray(Image.open(os.path.join(SRC, f'show-{slug}.png')).convert('RGBA')).copy()
    a[..., 3] = (np.clip((a[..., 3].astype(float) - 205) / 45, 0, 1) * 255).astype(np.uint8)
    im = Image.fromarray(a)
    im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 128)).getbbox())
    im = im.resize((round(im.width * 760 / im.height), 760), Image.LANCZOS)
    im.save(os.path.join(OUT, f'pack-{slug}.webp'), 'WEBP', quality=90, method=6)
    print(slug, im.size)
