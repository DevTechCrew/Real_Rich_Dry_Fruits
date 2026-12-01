# Codex image jobs for the Dec 2026 change request (run with the project venv; needs the codex CLI, signed in):
#   plates   each mockup (Mockup ZIP) with its pack removed, the scene kept: the backdrop for the 3D pack in Our Range
#            -> blend-src/photo/plates/gen-<slug>/plate.png (then: python3 blender/plates.py)
#   restore  the pack faces that only exist at low resolution (box fronts and sides, the dates pouch), restored to
#            1024 x 1536 by Codex, the art itself unchanged (each padded onto a 1024 x 1536 canvas first, cropped after)
#            -> blend-src/photo/restore/gen-<slug>/restored.png (then installed into blend-src/art, see README)
#   python3 blender/codex_jobs.py plates|restore [--run]
#   writes each job's prompt.txt and input image; --run also runs Codex on all of them in parallel and waits
import os, sys, subprocess
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))   # the folder that holds real-rich/
HERE = os.path.join(ROOT, 'blend-src', 'photo', 'plates')
MOCK = os.path.join(ROOT, 'Change requirements', '2026-11-30', 'extracted', 'Mockup')
ART = os.path.join(ROOT, 'blend-src', 'art')
MOCKUPS = {'almonds': ('Almond.png', 'pouch', 'almonds'), 'cashew': ('Cashew.png', 'pouch', 'cashews'),
           'pistachio': ('Pistachio.png', 'pouch', 'pistachios'), 'raisins': ('Raisins.png', 'pouch', 'raisins'),
           'golden-raisin': ('Premium Raisin.png', 'pouch', 'golden raisins'), 'black-raisin': ('Black Raisin.png', 'pouch', 'black raisins'),
           'dates': ('Dry Dates.png', 'pouch', 'dates'), 'fig': ('Premium Fig.png', 'box', 'dried figs'),
           'walnut': ('Premium Walnut.png', 'box', 'walnuts'), 'mixed-nuts': ('Mixed Nuts.png', 'pouch', 'nuts')}
PLATE = '''Use your built-in image editing tool on the attached photo (scene.png) and save the result in the current directory as plate.png at the tool's full native size (1536 x 1024). Do not resize or upscale it afterwards. Do nothing else.

Edit: remove the {kind} standing in the middle completely, and rebuild what is behind it so the scene looks naturally empty where it stood: the warm beige wall with its soft leaf shadows, the green arch on the right, and the table top with its gentle texture. Leave no trace of the {kind} and no shadow of it.
Keep everything else exactly as it is in the photo: the scattered {props} and their positions, the leaf shadows, the colours, the warm light from the left, the camera angle, the framing and the composition.
Photorealistic and tack sharp. No text, no new objects.'''
RESTORE = '''Use your built-in image editing tool on the attached image (input.png) and save the result in the current directory as restored.png at exactly 1024 x 1536 pixels (the tool's native portrait size). Do not resize it afterwards. Do nothing else.

The image is flat printed packaging artwork{what}, photographed or scanned at low resolution, centred on a plain grey canvas. Restore it as a sharp, clean, high-resolution version of the very same artwork: identical layout, positions, sizes, colours, typography, letter shapes and spelling, every word exactly as written, every illustration exactly as drawn. Do not add, remove, move, restyle or re-word anything; do not change the grey canvas around it; only recover crisp detail and clean edges, as a high-quality print scan would show them.'''
RESTORES = {'fig': ('fig.png', ' (the front of a carton box)'), 'walnut': ('walnut.png', ' (the front of a carton box)'),
            'fig-side': ('fig-side.png', ' (the narrow side panel of a carton box)'), 'walnut-side': ('walnut-side.png', ' (the narrow side panel of a carton box)'),
            'dates': ('dates.png', ' (the front of a stand-up pouch)')}
GREY = (128, 128, 128)

if __name__ == '__main__':
    job = sys.argv[1]
    if job == 'plates':
        for slug, (name, kind, props) in MOCKUPS.items():
            d = os.path.join(HERE, f'gen-{slug}'); os.makedirs(d, exist_ok=True)
            Image.open(os.path.join(MOCK, name)).convert('RGB').save(os.path.join(d, 'scene.png'))
            open(os.path.join(d, 'prompt.txt'), 'w').write(PLATE.format(kind='carton box' if kind == 'box' else 'stand-up pouch', props=props))
    elif job == 'restore':
        for slug, (name, what) in RESTORES.items():
            d = os.path.join(HERE, '..', 'restore', f'gen-{slug}'); os.makedirs(d, exist_ok=True)
            art = Image.open(os.path.join(ART, name)).convert('RGB')
            k = min(1024 / art.width, 1536 / art.height); w, h = round(art.width * k), round(art.height * k)
            canvas = Image.new('RGB', (1024, 1536), GREY); x, y = (1024 - w) // 2, (1536 - h) // 2
            canvas.paste(art.resize((w, h), Image.LANCZOS), (x, y)); canvas.save(os.path.join(d, 'input.png'))
            open(os.path.join(d, 'box.txt'), 'w').write(f'{x} {y} {w} {h} {art.width} {art.height}')
            open(os.path.join(d, 'prompt.txt'), 'w').write(RESTORE.format(what=what))
    if '--run' in sys.argv:                               # Codex on every job at once, then wait for all of them
        base = HERE if job == 'plates' else os.path.join(HERE, '..', 'restore')
        img = 'scene.png' if job == 'plates' else 'input.png'
        procs = []
        for d in sorted(os.listdir(base)):
            if d.startswith('gen-'):
                p = os.path.join(base, d)
                procs.append((d, subprocess.Popen(['codex', 'exec', '-C', p, '--skip-git-repo-check', '--sandbox', 'workspace-write',
                    '-i', os.path.join(p, img), '-o', os.path.join(p, 'last.txt'), '-'], stdin=open(os.path.join(p, 'prompt.txt')),
                    stdout=open(os.path.join(p, 'log.txt'), 'w'), stderr=subprocess.STDOUT)))
        for d, pr in procs:
            print(d, 'exit', pr.wait())
    print('ok', job)
