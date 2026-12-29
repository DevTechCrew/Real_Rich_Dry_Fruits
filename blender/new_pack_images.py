# Site images for the new artwork: the pack cut out (the design's shelves, truck, niches), the flat front and back
# (product pages), the link-preview JPEG; and the pistachio pack for the hero, which replaces Mixed Nuts there.
#   python3 blender/new_pack_images.py
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PROJECT = os.path.dirname(HERE)
ROOT = os.path.dirname(PROJECT)
ART = os.path.join(ROOT, 'blend-src', 'art')
RENDERS = os.path.join(ROOT, 'blend-src', 'out', 'sections')
PUB = os.path.join(PROJECT, 'public', 'images')


def cut(name, height):
    """A studio render with its faint shadow haze removed, trimmed to the pack."""
    a = np.asarray(Image.open(os.path.join(RENDERS, f'show-{name}.png')).convert('RGBA')).copy()
    a[..., 3] = (np.clip((a[..., 3].astype(float) - 205) / 45, 0, 1) * 255).astype(np.uint8)
    im = Image.fromarray(a)
    im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 128)).getbbox())
    return im.resize((round(im.width * height / im.height), height), Image.LANCZOS)


for slug in ('black-raisin', 'dates', 'golden-raisin'):
    pack = cut(f'{slug}-2027', 640)
    pack.save(os.path.join(PUB, 'home', f'{slug}-2027.webp'), 'WEBP', quality=92, method=6)
    for side, file in (('front', f'{slug}-2027.png'), ('back', f'back-{slug}-2027.png')):
        flat = Image.open(os.path.join(ART, file)).convert('RGB')                 # the proof's own size: never upscaled
        flat.save(os.path.join(PUB, 'packs', side, f'{slug}-2027.webp'), 'WEBP', quality=93, method=6)
    card = Image.new('RGB', (1200, 800), (251, 243, 226))
    big = cut(f'{slug}-2027', 700)
    card.paste(big, ((1200 - big.width) // 2, 50), big)
    card.save(os.path.join(PUB, 'og', f'{slug}.jpg'), 'JPEG', quality=88, optimize=True, progressive=True)
    print(slug, pack.size)

cut('pistachio', 760).save(os.path.join(PUB, 'home', 'hero-pistachio.webp'), 'WEBP', quality=92, method=6)
