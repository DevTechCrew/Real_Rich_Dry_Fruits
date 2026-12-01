# An AVIF copy of every WebP in public/images, next to it with the same name (the 3D pack textures get theirs from
# blender/export_web.py pack3d, judged against their masters):
# the page and the 3D use the AVIF where the browser supports it and keep the WebP as the fallback
# (src/components/Pic.tsx, src/lib/formats.ts).
# Quality-matched, never a visible loss: for each image the lowest AVIF quality (from QUALITIES) whose error on the
# image's edges (the 10% strongest gradients: where print, text and outlines live), measured against the WebP, is no
# worse than re-encoding that WebP as WebP q92 would give, so text stays exactly as crisp (no quality meets that: no
# AVIF); images with transparency are judged composited over mid grey. A copy is kept only if 8%+ smaller than the WebP. Re-encodes only images whose WebP is newer than their AVIF (or with --all).
#   python3 scripts/avif.py [--all] [public/.../file.webp ...]   (then writes src/data/avif.json; --manifest: only that)
import io, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public')
DIRS = ('images',)                                        # models/pack: made by blender/export_web.py pack3d, judged against the masters
MANIFEST_DIRS = ('images', os.path.join('models', 'pack'))
QUALITIES = (72, 76, 80, 84, 88, 92, 95)
MIN_SAVING = 0.08
MIN_KB = 8                                                  # tiny files: not worth a second request format


def flat(im):
    if im.mode in ('RGBA', 'LA') or 'transparency' in im.info:
        bg = Image.new('RGBA', im.size, (128, 128, 128, 255)); bg.alpha_composite(im.convert('RGBA')); return bg.convert('RGB')
    return im.convert('RGB')


def edge_err(ref, test, mask):
    d = np.asarray(ref.convert('L'), np.float32) - np.asarray(test.convert('L'), np.float32)
    return float((d[mask] ** 2).mean())


def one(path):
    out = path[:-5] + '.avif'
    if '--all' not in sys.argv and os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(path):
        return f'{os.path.relpath(out, ROOT)}  up to date'
    src = Image.open(path); src.load()
    alpha = src.mode in ('RGBA', 'LA') or 'transparency' in src.info
    img = src.convert('RGBA' if alpha else 'RGB')
    ref = flat(img)
    L = np.asarray(ref.convert('L'), np.float32); g = np.hypot(*np.gradient(L)); mask = g > np.percentile(g, 90)
    # the bar: the AVIF must reproduce the WebP's edges at least as faithfully as re-encoding it as WebP q92 would
    b = io.BytesIO(); ref.save(b, 'WEBP', quality=92, method=4); bar = edge_err(ref, Image.open(io.BytesIO(b.getvalue())), mask)
    size_webp = os.path.getsize(path)
    ok = False
    for q in QUALITIES:
        b = io.BytesIO(); img.save(b, 'AVIF', quality=q, speed=4); data = b.getvalue()
        if edge_err(ref, flat(Image.open(io.BytesIO(data))), mask) <= bar:
            ok = True; break
    if not ok:                                              # no quality meets the bar: the WebP alone
        if os.path.exists(out): os.remove(out)
        return f'{os.path.relpath(path, ROOT)}  no AVIF (no quality up to q{QUALITIES[-1]} as sharp as the WebP)'
    if len(data) > size_webp * (1 - MIN_SAVING):
        if os.path.exists(out): os.remove(out)
        return f'{os.path.relpath(path, ROOT)}  no AVIF (not smaller: {len(data) // 1024} vs {size_webp // 1024} KB)'
    open(out, 'wb').write(data)
    return f'{os.path.relpath(out, ROOT)}  q{q}  {size_webp // 1024} -> {len(data) // 1024} KB'


def manifest():
    """src/data/avif.json: every WebP that has an AVIF copy (a <picture> must only offer AVIF where it exists)."""
    have = []
    for d in MANIFEST_DIRS:
        for dp, _, fs in os.walk(os.path.join(ROOT, d)):
            have += ['/' + os.path.relpath(os.path.join(dp, f[:-5] + '.webp'), ROOT) for f in fs if f.endswith('.avif')
                     and os.path.exists(os.path.join(dp, f[:-5] + '.webp'))]
    path = os.path.join(os.path.dirname(ROOT), 'src', 'data', 'avif.json')
    import json; json.dump(sorted(have), open(path, 'w'), indent=0)
    print(f'{os.path.relpath(path, os.path.dirname(ROOT))}: {len(have)} images with an AVIF copy')


if __name__ == '__main__':
    if sys.argv[1:] == ['--manifest']:
        manifest(); sys.exit()
    only = [os.path.abspath(a) for a in sys.argv[1:] if not a.startswith('--')]   # optional: just these WebP files
    files = []
    for d in DIRS:
        for dp, _, fs in os.walk(os.path.join(ROOT, d)):
            files += [os.path.join(dp, f) for f in fs if f.endswith('.webp') and os.path.getsize(os.path.join(dp, f)) >= MIN_KB * 1024]
    if only:
        files = [f for f in files if os.path.abspath(f) in only]
    with ProcessPoolExecutor() as ex:
        for line in ex.map(one, sorted(files)):
            print(line)
    manifest()
