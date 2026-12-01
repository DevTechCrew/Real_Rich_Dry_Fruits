# Our Range backdrops (Dec 2026 change request): each product's own studio mockup (Change requirements/2026-11-30,
# Mockup ZIP), with the photographed pack removed by Codex (blend-src/photo/plates/gen-<slug>/plate.png, prompts in
# blender/codex_jobs.py), so the real 3D pack (src/lib/packs3d.ts) stands in the scene where the photographed one stood.
#   - placement: the pack's outline in the original mockup (Vision subject lifting, the largest shape, so not the nuts)
#     gives its centre across, its base and its height as shares of the frame -> plates.json, read by
#     src/components/PackStage.tsx and handed to the 3D view;
#   - backdrops: written at 960 and 1536 px wide (the plates' native size: never upscaled) for srcset.
#   python3 blender/plates.py [place] [export]
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from mockups import largest_shape, bbox, MOCKUPS, SRC, save_webp
from cutouts import lift

HERE = os.path.dirname(os.path.abspath(__file__))
PROJECT = os.path.dirname(HERE)
PLATES = os.path.join(os.path.dirname(PROJECT), 'blend-src', 'photo', 'plates')
OUT = os.path.join(PROJECT, 'public', 'images', 'plates')
WIDTHS = (960, 1536)


def place():
    out = {}
    for slug, name in MOCKUPS.items():
        path = os.path.join(SRC, name); W, H = Image.open(path).size
        x0, y0, x1, y1 = bbox(largest_shape(lift(path)[0]))
        out[slug] = {'cx': round((x0 + x1) / 2 / W, 4), 'base': round(y1 / H, 4), 'fill': round((y1 - y0) / H, 4)}
        print(f'{slug:14s}', out[slug])
    return out


def export(places):
    os.makedirs(OUT, exist_ok=True)
    for slug in MOCKUPS:
        im = Image.open(os.path.join(PLATES, f'gen-{slug}', 'plate.png')).convert('RGB')
        for w in WIDTHS:
            w = min(w, im.width)
            out = im if w == im.width else im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
            kb = save_webp(out, os.path.join(OUT, f'{slug}-{w}.webp'), 90)
            print(f'{slug:14s} {w}: {kb} KB')
    json.dump({'width': 1536, 'height': 1024, 'widths': list(WIDTHS), 'place': places}, open(os.path.join(OUT, 'plates.json'), 'w'), indent=1)


if __name__ == '__main__':
    jobs = sys.argv[1:] or ['place', 'export']
    places = place()
    if 'export' in jobs:
        export(places)
    else:
        os.makedirs(OUT, exist_ok=True)
        json.dump({'width': 1536, 'height': 1024, 'widths': list(WIDTHS), 'place': places}, open(os.path.join(OUT, 'plates.json'), 'w'), indent=1)
