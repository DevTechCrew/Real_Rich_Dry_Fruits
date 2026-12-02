# Turns the raw Blender renders (blend-src/out, rendered at 2x) into the site's files in public/.
# Run with the system Python (needs Pillow):  python3 blender/export_web.py [packs] [art] [stage] [sections] [hero] [og]
import json, math, os, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

PROJECT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.path.dirname(PROJECT), 'blend-src', 'out')
PUB = os.path.join(PROJECT, 'public', 'images')
SLUGS = ('almonds', 'cashew', 'pistachio', 'raisins')


def resize(im, size):
    """Resize RGBA through premultiplied alpha, so edges never pick up a dark fringe from transparent pixels."""
    return im.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA')


def save_webp(im, path, quality, budget_kb, exact=False):
    """exact keeps the colours under transparent pixels (cut-outs bled with cutouts.bleed, for WebGL mipmaps)."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    q = quality
    while True:
        im.save(path, 'WEBP', quality=q, method=6, alpha_quality=90, exact=exact)
        kb = os.path.getsize(path) / 1024
        if kb <= budget_kb or q <= 60:
            break
        q -= 4
    print(f'{os.path.relpath(path, PROJECT):44s} {im.size[0]}x{im.size[1]}  q{q}  {kb:.0f} KB')


def fade_shadow(im):
    """The render's shadow catcher darkens the whole floor a little; keep the contact shadow under the pouch and fade
    the rest out well before the image edge, so no faint rectangle shows over the photo. Pouch pixels are untouched."""
    W, H = im.size
    px = im.load()
    rows = [y for y in range(H) if any(px[x, y][3] == 255 and max(px[x, y][:3]) > 40 for x in range(0, W, 3))]
    base = rows[-1]
    cols = [x for x in range(W) if px[x, base - 40][3] == 255]
    cx, half = (cols[0] + cols[-1]) / 2, (cols[-1] - cols[0]) / 2
    mask = Image.new('L', (W, H), 0); mp = mask.load()
    for y in range(base - 60, H):
        for x in range(W):
            r, g, b, a = px[x, y]
            if a == 0 or a == 255 or max(r, g, b) > 6:
                continue                                    # only the black, half-transparent shadow pixels
            dx = max(0.0, abs(x - cx) - half * 0.8) / (half * 0.42)
            dy = max(0.0, y - base) / ((H - base) * 0.9)
            f = max(0.0, 1 - (dx * dx + dy * dy)) ** 1.6
            mp[x, y] = int(min(255, a * 1.25) * f)
    alpha = im.getchannel('A')
    shadow_px = Image.eval(im.convert('L'), lambda v: 255 if v <= 6 else 0)
    keep = ImageChops.multiply(alpha, Image.eval(shadow_px, lambda v: 255 - v))   # pouch pixels as they are
    out = im.copy(); out.putalpha(ImageChops.lighter(keep, ImageChops.multiply(mask, shadow_px)))
    return out


def packs():
    for slug in SLUGS:
        im = Image.open(os.path.join(OUT, 'packs', f'{slug}.png')).convert('RGBA')
        save_webp(resize(fade_shadow(im), (480, 690)), os.path.join(PUB, 'packs', f'{slug}.webp'), 88, 70)


RANGE = ('almonds', 'cashew', 'pistachio', 'raisins', 'golden-raisin', 'black-raisin', 'dates', 'fig', 'walnut', 'mixed-nuts')
BOXES = ('fig', 'walnut')


def avif_matched(master, webp_path, qualities=(64, 68, 72, 76, 80, 84, 88)):
    """An AVIF next to a WebP, judged against the master it was made from: the lowest quality whose error on the
    master's edges (its 10% strongest gradients: the print) is no worse than the WebP's own, kept only if 8%+ smaller."""
    import io
    L = lambda im: np.asarray(im.convert('L'), np.float32)
    M = L(master); g = np.hypot(*np.gradient(M)); mask = g > np.percentile(g, 90)
    err = lambda im: float(((L(im) - M)[mask] ** 2).mean())
    bar = err(Image.open(webp_path)); size = os.path.getsize(webp_path); out = webp_path[:-5] + '.avif'
    for q in qualities:
        b = io.BytesIO(); master.save(b, 'AVIF', quality=q, speed=4); data = b.getvalue()
        if err(Image.open(io.BytesIO(data))) <= bar:
            if len(data) <= size * 0.92:
                open(out, 'wb').write(data); print(f'{os.path.relpath(out, PROJECT):44s} q{q}  {size // 1024} -> {len(data) // 1024} KB (as sharp as the WebP)')
                return
            break
    if os.path.exists(out): os.remove(out)
    print(f'{os.path.relpath(out, PROJECT):44s} none (no smaller AVIF as sharp as the WebP)')


def pack3d():
    """Textures for the 3D packs (src/lib/packs3d.ts, the hero in src/lib/stage3d.ts): each pack's front and back (and
    the boxes' side panel) in two sizes, never past the source:
      <slug>-<face>.webp     full: the source's own resolution, up to 2465 px tall (the print files' 16 x 23 cm panel),
                             for screens 880 px and wider
      <slug>-<face>-m.webp   1536 px tall, for phones and for the hero (its pouch is smaller on screen)
    Saved at q92 (never below), so the fine print on the backs keeps clean edges; and the pouch's die-cut mask."""
    A = os.path.join(os.path.dirname(PROJECT), 'blend-src', 'art')
    for slug in RANGE:
        faces = {'front': f'{slug}.png', 'back': f'back-{slug}.png'} | ({'side': f'{slug}-side.png'} if slug in BOXES else {})
        for face, src in faces.items():
            im = Image.open(os.path.join(A, src)).convert('RGB')
            for suffix, cap in (('', 2465), ('-m', 1536)):
                h = min(cap, im.height)
                out = im if h == im.height else im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
                if face == 'back':     # its fine print is seen 3-5x smaller than the texture: lift the detail that
                    #                  survives that (unsharp mask at the scale of the minification, measured on screen:
                    #                  +34% edge sharpness with no visible halo); the flat backs on the product pages stay untouched
                    out = out.filter(ImageFilter.UnsharpMask(radius=3.0 * h / 2465, percent=70, threshold=2))
                dst_ = os.path.join(PROJECT, 'public', 'models', 'pack', f'{slug}-{face}{suffix}.webp')
                save_webp(out, dst_, 92, 900)
                avif_matched(out, dst_)
    m = Image.open(os.path.join(A, 'pouch-mask.png')).convert('L')
    m.save(os.path.join(PROJECT, 'public', 'models', 'pouch-mask.png'), optimize=True)
    print('public/models/pouch-mask.png', m.size)


def _cards(spec, W, H):
    """The hero's photographed nuts at t = 0, placed as src/lib/stage3d.ts draws them: cards facing the camera, so each
    one projects to its cut-out, scaled by distance and turned by its roll. Yields (depth, x, y, long side px, roll, name)."""
    cam = np.array(spec['camera']['position'], float)
    fwd = np.array(spec['camera']['target'], float) - cam; fwd /= np.linalg.norm(fwd)
    right = np.cross(fwd, (0, 1, 0)); right /= np.linalg.norm(right); up = np.cross(right, fwd)
    f = H / 2 / math.tan(math.radians(spec['camera']['fov']) / 2)
    ring = spec['ring']; tilt = math.radians(ring['tilt'])
    yield (np.array(spec['pouch']['position'], float) - cam) @ fwd, 0, 0, 0, 0, None      # the pouch's own depth
    for n in spec['nuts']:
        a = math.radians(n['a'])
        p = np.array((n['r'] * math.cos(a), ring['y'] + n['h'] - n['r'] * math.sin(a) * math.sin(tilt), n['r'] * math.sin(a) * math.cos(tilt))) - cam
        z = p @ fwd
        yield z, W / 2 + f * (p @ right) / z, H / 2 - f * (p @ up) / z, f * n['size'] / z, n['roll'], n['kind'] + (f"-{n['pose']}" if n['pose'] > 1 else '')


def stage():
    """Hero stage poster (blender/render_stage.py): keep the soft shadow under the floating pack, fade the rest of the
    shadow catcher's floor shading out, so the transparent image sits cleanly on the hero background. Then the ring of
    photographed nuts (blender/cutouts.py masters), painted far to near round the pouch: over its shadow, as three.js does."""
    src = os.path.join(OUT, 'stage', 'hero-stage.png')
    bx, by = json.load(open(src[:-4] + '.json'))['base']
    a = np.asarray(Image.open(src).convert('RGBA')).astype(np.float32)
    H, W = a.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W]
    shadow = (a[..., 3] > 0) & (a[..., 3] < 255) & (a[..., :3].max(axis=2) <= 6)
    f = np.clip(1 - (((xx - bx) / (W * 0.26)) ** 2 + ((yy - by) / (H * 0.1)) ** 2), 0, 1) ** 1.5
    a[..., 3] = np.where(shadow, np.minimum(255, a[..., 3] * 1.2) * f, a[..., 3])
    layer = lambda x: Image.fromarray(x.astype(np.uint8))
    spec = json.load(open(os.path.join(PROJECT, 'src', 'data', 'stage.json')))
    m = 300                                                          # margin, so a card may run off the frame
    im = Image.new('RGBA', (W + 2 * m, H + 2 * m)); im.alpha_composite(layer(np.where(shadow[..., None], a, 0)), (m, m))
    for z, x, y, s, roll, name in sorted(_cards(spec, W, H), key=lambda c: -c[0]):
        if name is None:
            im.alpha_composite(layer(np.where(shadow[..., None], 0, a)), (m, m)); continue
        card = Image.open(os.path.join(os.path.dirname(PROJECT), 'blend-src', 'photo', 'cut', f'{name}.png')).convert('RGBA')
        k = s / max(card.size); card = resize(card, (round(card.width * k), round(card.height * k)))
        card = card.convert('RGBa').rotate(roll, Image.BICUBIC, expand=True).convert('RGBA')
        im.alpha_composite(card, (round(m + x - card.width / 2), round(m + y - card.height / 2)))
    save_webp(im.crop((m, m, m + W, m + H)), os.path.join(PUB, 'photos', 'hero-stage.webp'), 86, 170)


def _crop_object(im, pad=0.04, keep_shadow=0.35):
    """Fade the shadow catcher's floor shading out around the object (a soft margin of `keep_shadow` x its size),
    then crop to what is left with a little air."""
    a = np.asarray(im.convert('RGBA')).astype(np.float32)
    H, W = a.shape[:2]
    obj = (a[..., 3] > 200) & (a[..., :3].max(axis=2) > 12)
    ys, xs = np.nonzero(obj)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    mx, my = (x1 - x0) * keep_shadow, (y1 - y0) * keep_shadow
    yy, xx = np.mgrid[0:H, 0:W]
    dx = np.maximum(0, np.maximum(x0 - xx, xx - x1)) / max(1, mx); dy = np.maximum(0, np.maximum(y0 - yy, yy - y1)) / max(1, my)
    f = np.clip(1 - np.sqrt(dx * dx + dy * dy), 0, 1) ** 1.5
    shadow = (a[..., 3] < 255) & (a[..., :3].max(axis=2) <= 12)
    a[..., 3] = np.where(shadow, a[..., 3] * f, a[..., 3])
    out = Image.fromarray(a.astype(np.uint8))
    bx = out.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox()
    px, py = int((bx[2] - bx[0]) * pad), int((bx[3] - bx[1]) * pad)
    c = np.asarray(out.crop((max(0, bx[0] - px), max(0, bx[1] - py), min(W, bx[2] + px), min(H, bx[3] + py)))).astype(np.float32)
    h, w = c.shape[:2]; yy, xx = np.mgrid[0:h, 0:w]                     # and any shadow left reaches zero before the border
    edge = np.clip(np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) / (0.1 * min(w, h)), 0, 1) ** 1.5
    sh = (c[..., 3] < 255) & (c[..., :3].max(axis=2) <= 12)
    c[..., 3] = np.where(sh, c[..., 3] * edge, c[..., 3])
    return Image.fromarray(c.astype(np.uint8))


def sections():
    """The section renders (blender/render_sections.py) for public/images/studio/."""
    src = lambda n: Image.open(os.path.join(OUT, 'sections', f'{n}.png'))
    dst = lambda n: os.path.join(PUB, 'studio', n)
    sizes = {}
    for f in sorted(os.listdir(os.path.join(OUT, 'sections'))):
        if f.startswith('icon-') and f.endswith('.png') and '_draft' not in f:
            im = _crop_object(src(f[:-4]), pad=0.02, keep_shadow=0)
            save_webp(resize(im, (160, round(160 * im.height / im.width))), dst(f'icons/{f[5:-4]}.webp'), 88, 20)
    for name, width, budget in (('crate', 0, 260), ('seal', 640, 70), ('pin', 480, 50), ('footer', 1520, 90)):
        im = _crop_object(src(name))
        width = width or im.width                                  # crate: at its full render size (sharp on 2x screens)
        out = im if width == im.width else resize(im, (width, round(width * im.height / im.width))); sizes[name] = out.size
        save_webp(out, dst(f'{name}.webp'), 86, budget)
        if name == 'crate':                                        # smaller sizes for srcset (phones)
            for w in (800, 1200):
                save_webp(resize(out, (w, round(w * out.height / out.width))), dst(f'crate-{w}.webp'), 86, budget)
    # the final call to action's showcase: each pouch alone, cropped to one common frame so they line up in the row
    shows = sorted(f[5:-4] for f in os.listdir(os.path.join(OUT, 'sections')) if f.startswith('show-') and f.endswith('.png'))
    crops = {k: _crop_object(src(f'show-{k}'), pad=0.03, keep_shadow=0.22) for k in shows}
    cw = max(c.width for c in crops.values()); ch = max(c.height for c in crops.values())
    for k, c in crops.items():
        canvas = Image.new('RGBA', (cw, ch)); canvas.alpha_composite(c, ((cw - c.width) // 2, ch - c.height))   # one baseline
        out = resize(canvas, (600, round(600 * ch / cw))); sizes[f'show-{k}'] = out.size
        save_webp(out, dst(f'show/{k}.webp'), 88, 140)
        save_webp(resize(out, (300, round(300 * out.height / out.width))), dst(f'show/{k}-300.webp'), 88, 60)
    flat = src('flatlay').convert('RGB')
    save_webp(flat, dst('flatlay.webp'), 88, 420); sizes['flatlay'] = flat.size     # full render size (2400 x 1200)
    for w in (1200, 1800):                                                          # and smaller, for srcset
        save_webp(flat.resize((w, w // 2), Image.LANCZOS), dst(f'flatlay-{w}.webp'), 88, 260)
    for f in sorted(os.listdir(dst('icons'))):
        sizes[f'icon-{f[:-5]}'] = Image.open(dst(f'icons/{f}')).size
    json.dump(sizes, open(os.path.join(OUT, 'sections', 'sizes.json'), 'w'), indent=1)   # for the img width/height attributes
    print('SIZES', json.dumps(sizes))


def hero():
    im = Image.open(os.path.join(OUT, 'scenes', 'hero.png')).convert('RGB')
    save_webp(im.resize((1200, 800), Image.LANCZOS), os.path.join(PUB, 'photos', 'hero.webp'), 86, 180)


def og():
    """Share image: the wide frame of the hero set, the logo on the calm linen in the left third, the gold top rule."""
    im = Image.open(os.path.join(OUT, 'scenes', 'og.png')).convert('RGBA').resize((1200, 630), Image.LANCZOS)
    ImageDraw.Draw(im).rectangle([0, 0, 1199, 7], fill=(184, 149, 74, 255))
    logo = Image.open(os.path.join(PROJECT, 'public', 'logo.png')).convert('RGBA')
    lw = 360; lg = resize(logo, (lw, round(lw * logo.height / logo.width)))
    im.alpha_composite(lg, (215 - lw // 2, 318 - lg.height // 2))
    path = os.path.join(PROJECT, 'public', 'og-image.png')
    rgb = im.convert('RGB'); rgb.save(path, optimize=True)
    if os.path.getsize(path) > 400 * 1024:              # photographic PNGs run large: 256 colours, dithered, still clean
        rgb.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(path, optimize=True)
    print(f'{os.path.relpath(path, PROJECT):44s} 1200x630  {os.path.getsize(path) / 1024:.0f} KB')


if __name__ == '__main__':
    jobs = sys.argv[1:] or ['packs']
    for j in jobs:
        globals()[j]()
