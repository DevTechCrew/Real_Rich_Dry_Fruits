# Our Range and the product pages show each pack in the client's studio mockup (Change requirements/2026-11-30, Mockup
# ZIP: one 1536 x 1024 scene per product, front of pack). This makes the matching back for each scene and writes both
# to the site, in one shared frame so every pack stands at the same scale and place.
#
# Back of pack, in the same scene (nothing else in the photo changes, so the card never moves when it turns):
#   - outline: Apple's Vision subject lifting (blender/lift.swift), keeping the largest connected shape (not the nuts);
#   - artwork: the back panel (blender/back_art.py, upright 16 x 23 cm) fills a pouch's outline (pouches are shot face
#     on); on a box it is warped onto the front face (corners measured on the mockups) and the side panel is kept;
#   - light: the paper is the same stock front and back, so the light on it is measured from the front's own cream
#     areas (scene colour / printed cream, per channel) and fitted with a smooth surface;
#   - surface: the pouch's physical relief (zip ribs, seals, film creases) is lifted from the front by lining up the
#     front artwork with the photo and keeping only scene / artwork detail, away from the artwork's own edges (filled
#     there from around), so none of the front design carries over;
#   - edges: the background just behind the outline is rebuilt from around it, so the soft edge blends the back with
#     the room, never with the front's colours.
#
# Shared frame: every scene is scaled (never up) so its pack is the same height, then cropped to one 3:2 window with the
# pack centred and standing on the same line. Boxes keep their own (wider) proportions.
# Writes public/images/mockups/<slug>-<front|back>-<width>.webp at each of WIDTHS and the full frame (srcset), and the
# flat front and back packaging public/images/packs/<front|back>/<slug>-<width>.webp for the product page. The Almond,
# Cashew and Pista mockups show the old packaging, so their front is remade the same way with the updated front art.
# Since Dec 2026 the site's fronts come from blender/packaging.py (public/images/packaging), made from the front frames
# this script leaves in blend-src/mockups: the front WebPs written here are not used by the site, only the backs are.
#   python3 blender/mockups.py            (all products; full-size PNGs of each scene stay in blend-src/mockups)
import os, sys, json
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cutouts import lift, _box

HERE = os.path.dirname(os.path.abspath(__file__))
PROJECT = os.path.dirname(HERE)
ROOT = os.path.dirname(PROJECT)
CR = os.path.join(ROOT, 'Change requirements', '2026-11-30', 'extracted')
SRC = os.path.join(CR, 'Mockup')
ART = os.path.join(ROOT, 'blend-src', 'art')
WORK = os.path.join(ROOT, 'blend-src', 'mockups')
PUB = os.path.join(PROJECT, 'public', 'images')
MOCKUPS = {'almonds': 'Almond.png', 'cashew': 'Cashew.png', 'pistachio': 'Pistachio.png', 'raisins': 'Raisins.png',
           'golden-raisin': 'Premium Raisin.png', 'black-raisin': 'Black Raisin.png', 'dates': 'Dry Dates.png',
           'fig': 'Premium Fig.png', 'walnut': 'Premium Walnut.png', 'mixed-nuts': 'Mixed Nuts.png'}
# box front faces on the mockups, clockwise from top left (both boxes share one template)
FACE = {'fig': [(534, 100), (1063, 119), (1062, 897), (534, 911)], 'walnut': [(534, 100), (1063, 119), (1062, 897), (534, 911)]}
FACES = {}                                                 # the faces as refined on each mockup (refine_quad)
POUCH_RADII = (28.0, 21.0)                                 # the pouch's corners, top and bottom, in mockup px
NOTCH = (60.0, 7.0)                                        # tear notch: below the top edge, radius (when not seen)
CREAM = np.array([250, 233, 205], np.float32) / 255       # the printed paper colour on the back panels
WIDTHS = (640, 960, 1280)                                  # srcset widths, plus the full frame width
FLAT_WIDTHS = (600, 1200, 1714)                            # the flat front and back on the product page (capped at source)
# mockups that still show the old packaging: the updated front (blender/pack_art.py) is printed on their pack instead
UPDATED_FRONT = ('almonds', 'cashew', 'pistachio')
lum = lambda a: a[..., :3] @ np.array([0.299, 0.587, 0.114], np.float32)


def largest_shape(m):
    """The largest connected shape of a soft mask (found at quarter size), as a soft mask."""
    s = 4; small = m[::s, ::s] > 0.5; h, w = small.shape
    lab = np.zeros((h, w), np.int32); best = (0, 0); cur = 0
    for y in range(h):
        for x in range(w):
            if small[y, x] and not lab[y, x]:
                cur += 1; q = deque([(y, x)]); lab[y, x] = cur; n = 0
                while q:
                    a, b = q.popleft(); n += 1
                    for c, d in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                        if 0 <= c < h and 0 <= d < w and small[c, d] and not lab[c, d]:
                            lab[c, d] = cur; q.append((c, d))
                if n > best[0]: best = (n, cur)
    keep = Image.fromarray(((lab == best[1]) * 255).astype(np.uint8)).resize((m.shape[1], m.shape[0]), Image.NEAREST)
    keep = np.asarray(keep.filter(ImageFilter.MaxFilter(17))) > 0          # room for the soft edge
    return np.where(keep, m, 0.0).astype(np.float32)


def bbox(a, t=0.5):
    ys, xs = np.nonzero(a > t)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def fill(values, valid):
    """Fills values where not valid from the nearest valid ones (push-pull: average down, then back up)."""
    v = values if values.ndim == 3 else values[..., None]
    a = valid.astype(np.float32)[..., None]; c = v * a
    levels = [(c, a)]
    while min(levels[-1][1].shape[:2]) > 1:
        c, a = levels[-1]; h, w = (c.shape[0] + 1) // 2, (c.shape[1] + 1) // 2
        pad = lambda t: np.pad(t, ((0, h * 2 - t.shape[0]), (0, w * 2 - t.shape[1]), (0, 0)), mode='edge')
        c, a = pad(c), pad(a)
        levels.append((c.reshape(h, 2, w, 2, -1).sum((1, 3)), a.reshape(h, 2, w, 2, 1).sum((1, 3))))
    col = levels[-1][0] / np.maximum(levels[-1][1], 1e-6)
    for c, a in reversed(levels[:-1]):
        up = np.repeat(np.repeat(col, 2, 0), 2, 1)[:c.shape[0], :c.shape[1]]
        k = np.clip(a, 0, 1); col = c / np.maximum(a, 1e-6) * k + up * (1 - k)
    return col if values.ndim == 3 else col[..., 0]


def blur(x, r):
    """About a Gaussian of sigma r: three box blurs."""
    for _ in range(3):
        x = _box(x, max(1, int(r * 0.58)))
    return x


def crisp(m):
    """Vision's outline fades over ~8 px, the real edge over 1-2: the edge at its midpoint, anti-aliased over ~1.5 px."""
    return np.clip((blur(m, 0.7) - 0.5) / 0.16 + 0.5, 0, 1).astype(np.float32)


def edge_alpha(scene, m):
    """The pack's exact edge, measured from the photo. Vision's outline is coarse (a few px off in places), so only
    pixels at least 7 px from it count as known pack or known wall; in the band between, each pixel is a mix of the pack
    colour just inside and the wall colour just outside, and its share of pack is the projection onto that pair (a 3 x 3
    median then drops single stray pixels). Where the two colours are too alike to tell apart, the sharpened outline is
    used. Returns the edge, the band and the rebuilt wall behind it."""
    c = crisp(m)
    core = (blur(m, 1) > 0.5).astype(np.uint8) * 255
    erode = lambda x, r: np.asarray(Image.fromarray(x).filter(ImageFilter.MinFilter(r))) > 0
    fg_known = erode(core, 15); bg_known = erode(255 - core, 15)
    band = ~(fg_known | bg_known)
    fg = grow(scene, fg_known, 20); bg = grow(scene, bg_known, 20)
    d = fg - bg; den = (d * d).sum(2)
    am = np.clip(((scene - bg) * d).sum(2) / np.maximum(den, 1e-6), 0, 1)
    conf = np.clip((np.sqrt(den) - 0.05) / 0.08, 0, 1)
    a = np.where(band, conf * am + (1 - conf) * c, fg_known.astype(np.float32))
    a = np.asarray(Image.fromarray((a * 255 + 0.5).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)), np.float32) / 255
    return a, band, bg


def grow(img, known, steps=14):
    """Extends the known pixels into the unknown ones a pixel at a time (each new pixel the mean of its known
    neighbours), so the rebuilt background behind an edge is the wall right beside it, smooth and exact."""
    v = np.where(known[..., None], img, 0).astype(np.float32); k = known.astype(np.float32)
    for _ in range(steps):
        sv = np.zeros_like(v); sk = np.zeros_like(k)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            sv += np.roll(np.roll(v, dy, 0), dx, 1); sk += np.roll(np.roll(k, dy, 0), dx, 1)
        new = (k == 0) & (sk > 0)
        v[new] = sv[new] / sk[new][..., None]; k[new] = 1
    return np.where(k[..., None] > 0, v, img)


def coeffs(dst, src):
    """PIL PERSPECTIVE coefficients mapping output points dst to input points src."""
    A, b = [], []
    for (x, y), (u, v) in zip(dst, src):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; b += [u, v]
    return np.linalg.solve(np.array(A, float), np.array(b, float)).tolist()


def polygon_mask(size, quad, ss=4):
    im = Image.new('L', (size[0] * ss, size[1] * ss), 0)
    ImageDraw.Draw(im).polygon([(x * ss, y * ss) for x, y in quad], fill=255)
    return np.asarray(im.resize(size, Image.BOX), np.float32) / 255


def grow_outer(quad, d):
    """The face quad with its top, right and bottom edges moved out by d px (the left edge is the fold: kept)."""
    (a, b), (c, e), (f, g), (h, i) = quad
    return [(a, b - d), (c + d, e - d), (f + d, g + d), (h, i + d)]


def scan_edge(line, start, step, n=44, thr=0.07):
    """Walks in from the wall towards the pack along one row or column (`line` gives the pixels), starting `start` px
    out, following the wall's colour as it changes smoothly. Returns the sub-pixel position where the colour first
    breaks from it (the pack's edge) and how strong that break is (the colour step, for confidence), or (nan, 0)."""
    px = [line(start + i * step) for i in range(n)]
    if any(p is None for p in px):
        return np.nan, 0.0
    run = np.array(px[:4]).mean(0); prev = 0.0
    for i in range(4, n - 3):
        dist = float(np.sqrt(((px[i] - run) ** 2).sum()))
        if dist > thr and float(np.sqrt(((px[i + 1] - run) ** 2).sum())) > thr:
            f = (thr - prev) / max(dist - prev, 1e-6)
            return start + (i - 1 + f) * step, float(np.sqrt(((px[i + 3] - run) ** 2).sum()))
        run = run * 0.7 + px[i] * 0.3; prev = dist
    return np.nan, 0.0


def trusted(pos, conf, min_conf=0.11, win=21, out=2.5):
    """Edge samples with a clear colour step that agree with their neighbours (running median); the rest are nan."""
    v = np.where(conf > min_conf, pos, np.nan); ok = ~np.isnan(v)
    if ok.sum() < 10:
        return v
    idx = np.arange(len(v)); filled = np.interp(idx, idx[ok], v[ok])
    pad = np.pad(filled, win // 2, mode='edge'); med = np.array([np.median(pad[i:i + win]) for i in range(len(v))])
    return np.where(ok & (np.abs(v - med) <= out), v, np.nan)


def join(v, sigma=2.0):
    """Joins the gaps between trusted samples linearly (holding the end values) and smooths away pixel jitter."""
    idx = np.arange(len(v)); ok = ~np.isnan(v)
    f = np.interp(idx, idx[ok], v[ok])
    k = np.exp(-0.5 * (np.arange(-6, 7) / sigma) ** 2); k /= k.sum()
    return np.convolve(np.pad(f, 6, mode='edge'), k, 'valid')


def silhouette(scene, m, box):
    """A pouch's exact outline. A filled stand-up pouch is not a rectangle: its sides draw in where the film bulges and
    flare at the base, so the outline is measured in the photo (scan_edge, in from the wall, on every row for the sides
    and every column for the top) and only samples with a clear colour step are trusted; the gaps between them (cream
    print against the beige wall, the contact shadow at the base) are joined smoothly. The base comes from Vision's
    outline. The corners are rounded with the pouch's own radii and the tear notches drawn as clean circles (found on
    the photo where the side dips inward near the top, else where the other pouches have them). Coverage is computed
    per pixel from the sub-pixel edges, so the edge is exactly anti-aliased."""
    x0, y0, x1, y1 = box; H, W = m.shape
    mb = blur(m, 1.5) > 0.5; S = blur(scene, 0.7)
    rows = np.arange(y0 - 6, y1 + 6); cols = np.arange(x0 - 6, x1 + 6)
    def first(a):
        i = np.argmax(a); return i if a[i] else np.nan
    Lv = np.array([first(mb[y, x0 - 8:x1 + 8]) + x0 - 8 for y in rows], float)
    Rv = np.array([x1 + 7 - first(mb[y, x0 - 8:x1 + 8][::-1]) for y in rows], float)
    Tv = np.array([first(mb[y0 - 8:y1 + 8, x]) + y0 - 8 for x in cols], float)
    Bv = np.array([y1 + 7 - first(mb[y0 - 8:y1 + 8, x][::-1]) for x in cols], float)
    get = lambda yy, xx: S[int(yy), int(xx)] if 0 <= int(xx) < W and 0 <= int(yy) < H else None
    def scans(vis, mk, out_dir):
        r = [scan_edge(mk(i), vis[i] + 16 * out_dir, -out_dir) if not np.isnan(vis[i]) else (np.nan, 0.0) for i in range(len(vis))]
        return np.array([a for a, _ in r]), np.array([c for _, c in r])
    L, cL = scans(Lv, lambda i: (lambda t, y=rows[i]: get(y, t)), -1)
    R, cR = scans(Rv, lambda i: (lambda t, y=rows[i]: get(y, t)), +1)
    T, cT = scans(Tv, lambda i: (lambda t, x=cols[i]: get(t, x)), -1)
    top = float(np.nanmedian(np.where(cT > 0.11, T, np.nan)[(cols > x0 + 0.2 * (x1 - x0)) & (cols < x1 - 0.2 * (x1 - x0))]))
    # the tear notches: a short inward dip of a trusted side near the top
    notches = []
    for side, E, C, sgn in (('l', L, cL, 1), ('r', R, cR, -1)):
        tr = trusted(E, C, win=41, out=99)
        zone = (rows > top + 30) & (rows < top + 110)
        base = np.nanmedian(tr[(rows > top + 110) & (rows < top + 200)])
        dip = (tr - base) * sgn
        cand = zone & (dip > 3)
        if cand.sum() >= 4:
            j = int(np.nanargmax(np.where(cand, dip, -1))); notches.append((side, float(rows[j]), float(np.clip(dip[j], 5, 9))))
        else:
            notches.append((side, None, NOTCH[1]))
        if side == 'l': L = np.where(zone & (np.abs(rows - (notches[-1][1] or 0)) < 16), np.nan, L)
        else: R = np.where(zone & (np.abs(rows - (notches[-1][1] or 0)) < 16), np.nan, R)
    known = [n[1] - top for n in notches if n[1] is not None]
    off = float(np.mean(known)) if known else NOTCH[0]
    notches = [(sd, (y if y is not None else top + off), r) for sd, y, r in notches]
    Ls = join(trusted(L, cL)); Rs = join(trusted(R, cR))
    tT = trusted(T, cT); okT = ~np.isnan(tT) & (cols > x0 + 0.1 * (x1 - x0)) & (cols < x1 - 0.1 * (x1 - x0))
    kT = np.polyfit(cols[okT], tT[okT], 1); Ts = np.polyval(kT, cols.astype(float))   # the top is a straight heat seal
    hb = ~np.isnan(Bv); mc = hb & (cols > x0 + 0.15 * (x1 - x0)) & (cols < x1 - 0.15 * (x1 - x0))
    kB = np.polyfit(cols[mc], Bv[mc], 2); Bs = np.polyval(kB, cols.astype(float))
    # coverage from the four edges
    cov = lambda d: np.clip(d + 0.5, 0, 1)
    yy = np.arange(H)[:, None].astype(float) + 0.5; xx = np.arange(W)[None, :].astype(float) + 0.5
    a = np.zeros((H, W), np.float32)
    r0, r1, c0, c1 = rows[0], rows[-1] + 1, cols[0], cols[-1] + 1
    sub_x = xx[:, c0:c1]; sub_y = yy[r0:r1, :]
    a[r0:r1, c0:c1] = (cov(sub_x - Ls[:, None]) * cov(Rs[:, None] - sub_x) * cov(sub_y - Ts[None, :]) * cov(Bs[None, :] - sub_y)).astype(np.float32)
    at_row = lambda E, y: float(E[int(np.clip(round(y) - rows[0], 0, len(rows) - 1))])
    at_col = lambda E, x: float(E[int(np.clip(round(x) - cols[0], 0, len(cols) - 1))])
    # rounded corners: (corner on the side edge, which way is inside, radius)
    for side, is_top in (('l', True), ('r', True), ('l', False), ('r', False)):
        r = POUCH_RADII[0] if is_top else POUCH_RADII[1]
        E = Ls if side == 'l' else Rs; sx = 1 if side == 'l' else -1
        ye = at_col(Ts, at_row(E, top)) if is_top else float(np.polyval(kB, at_row(E, y1)))
        xe = at_row(E, ye + (r if is_top else -r))
        cx = xe + sx * r; cy = ye + r if is_top else ye - r
        sy = slice(int(cy - r - 4), int(cy) + 1) if is_top else slice(int(cy), int(cy + r + 4))
        sxs = slice(int(xe - 4), int(cx) + 1) if side == 'l' else slice(int(cx), int(xe + 5))
        Y, X = yy[sy, :], xx[:, sxs]
        quad = ((X < cx) if side == 'l' else (X > cx)) & ((Y < cy) if is_top else (Y > cy))
        d = np.sqrt((X - cx) ** 2 + (Y - cy) ** 2)
        a[sy, sxs] *= np.where(quad, cov(r - d), 1).astype(np.float32)
    for side, yc, rn in notches:                               # the tear notches, as clean circles cut in
        xc = at_row(Ls if side == 'l' else Rs, yc)
        sy = slice(int(yc - rn - 3), int(yc + rn + 4)); sxs = slice(int(xc - rn - 3), int(xc + rn + 4))
        d = np.sqrt((xx[:, sxs] - xc) ** 2 + (yy[sy, :] - yc) ** 2)
        a[sy, sxs] *= (1 - cov(rn - d)).astype(np.float32)
    return a, {'notches': [(sd, round(y - top, 1), round(r, 1)) for sd, y, r in notches],
               'trusted': round(float(np.mean(np.concatenate([cL, cR]) > 0.11)), 2)}


def ring(a, r):
    """The band within r px of an outline."""
    b = (a > 0.5).astype(np.uint8) * 255
    return (np.asarray(Image.fromarray(b).filter(ImageFilter.MaxFilter(2 * r + 1))) > 0) & ~(np.asarray(Image.fromarray(b).filter(ImageFilter.MinFilter(2 * r + 1))) > 0)


def refine_quad(scene, quad, r=5):
    """A box face's top, right and bottom edges are straight: each is re-found as a line through the strongest
    brightness step within r px of the measured one (robust fit), and the corners are their intersections. The left
    edge is the fold against the side panel and stays as measured."""
    L = blur(lum(scene), 0.8); gy, gx = np.gradient(L)
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = quad
    def fit(ts, vals):
        A = np.stack([ts, np.ones_like(ts)], 1); keep = np.ones(len(ts), bool)
        for _ in range(3):
            k, *_ = np.linalg.lstsq(A[keep], vals[keep], rcond=None); res = vals - A @ k; sd = res[keep].std()
            keep = np.abs(res) < max(2.5 * sd, 0.6)
        return k
    ys = np.arange(int(y1) + 12, int(y2) - 12, 3).astype(float)                    # right edge: x(y)
    xs = np.array([x1 + (x2 - x1) * (y - y1) / (y2 - y1) for y in ys])
    right = fit(ys, np.array([round(x) - r + np.argmax(np.abs(gx[int(y), round(x) - r:round(x) + r + 1])) for x, y in zip(xs, ys)], float))
    def horiz(xa, ya, xb, yb):                                                      # a top/bottom edge: y(x)
        t = np.arange(int(xa) + 12, int(xb) - 12, 3).astype(float)
        yl = np.array([ya + (yb - ya) * (x - xa) / (xb - xa) for x in t])
        return fit(t, np.array([round(y) - r + np.argmax(np.abs(gy[round(y) - r:round(y) + r + 1, int(x)])) for x, y in zip(t, yl)], float))
    top, bot = horiz(x0, y0, x1, y1), horiz(x3, y3, x2, y2)
    fold = lambda y: x0 + (x3 - x0) * (y - y0) / (y3 - y0)
    def meet(h, xfun):                                                              # y = h0 x + h1 with x = xfun(y)
        y = y0
        for _ in range(20): y = h[0] * xfun(y) + h[1]
        return (xfun(y), y)
    tl, bl = meet(top, fold), meet(bot, fold)
    tr, br = meet(top, lambda y: right[0] * y + right[1]), meet(bot, lambda y: right[0] * y + right[1])
    return [tl, tr, br, bl]


def place_art(art, size, slug, box):
    """The back panel in scene coordinates (RGB float)."""
    W, H = size
    if slug in FACE:
        quad = FACES[slug]
        tw = int(max(quad[1][0] - quad[0][0], quad[2][0] - quad[3][0])); th = int(max(quad[3][1] - quad[0][1], quad[2][1] - quad[1][1]))
        a = art.resize((tw, th), Image.LANCZOS)                   # down to the face's size first, then a near 1:1 warp
        pad = 8                                                   # its own edge colour round it: nothing black past the face
        a = Image.fromarray(np.pad(np.asarray(a), ((pad, pad), (pad, pad), (0, 0)), mode='edge'))
        k = coeffs(quad, [(0, 0), (tw, 0), (tw, th), (0, th)])
        k = [k[0] + pad * k[6], k[1] + pad * k[7], k[2] + pad, k[3] + pad * k[6], k[4] + pad * k[7], k[5] + pad, k[6], k[7]]
        warped = a.transform((W, H), Image.PERSPECTIVE, k, Image.BICUBIC)
        return np.asarray(warped, np.float32) / 255
    x0, y0, x1, y1 = box
    canvas = Image.new('RGB', (W, H), tuple(int(v * 255) for v in CREAM))
    canvas.paste(art.resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
    return np.asarray(canvas, np.float32) / 255


def cream_pixels(sub, reg):
    """The front's plain cream paper inside the pack: warm, pale, low saturation and smooth (no print, no edges)."""
    L = lum(sub); mx, mn = sub.max(2), sub.min(2); sat = (mx - mn) / np.maximum(mx, 1e-3)
    gy, gx = np.gradient(blur(L, 1))
    warm = (sub[..., 0] >= sub[..., 1]) & (sub[..., 1] >= sub[..., 2])
    inside = reg > 0.99
    return inside & (sat < 0.32) & warm & (L > np.percentile(L[inside], 35)) & (np.hypot(gx, gy) < 0.01)


def light(scene, region, box, cream):
    """Light on the paper: its brightness (scene / printed cream, averaged over the channels) measured on the front's
    cream areas and fitted with a gentle quadratic surface, clamped to the range actually measured so it cannot drift
    where the front has no cream; its colour is one constant per pack (the median tint of the measured cream)."""
    x0, y0, x1, y1 = box
    sub = scene[y0:y1, x0:x1]; h, w = cream.shape
    ys, xs = np.nonzero(cream)
    if len(xs) < 2000:
        raise SystemExit(f'too little cream to measure the light ({len(xs)} px)')
    r = (sub[ys, xs] / CREAM).astype(np.float64); q = r.mean(1)
    tint = np.median(r / q[:, None], 0)
    u = xs / w * 2 - 1; v = ys / h * 2 - 1
    terms = [(i, j) for i in range(3) for j in range(3) if i + j <= 2]
    A = np.stack([u ** i * v ** j for i, j in terms], 1); keep = np.ones(len(q), bool)
    for _ in range(3):
        coef, *_ = np.linalg.lstsq(A[keep], q[keep], rcond=None)
        res = q - A @ coef; sd = res[keep].std(); keep = np.abs(res) < 2.5 * sd if sd > 0 else keep
    uu, vv = np.meshgrid(np.linspace(-1, 1, w), np.linspace(-1, 1, h))
    Q = sum(c * uu ** i * vv ** j for c, (i, j) in zip(coef, terms))
    lo, hi = np.percentile(q[keep], [2, 98])
    Q = np.clip(Q, lo, hi)
    full = np.ones_like(scene); full[y0:y1, x0:x1] = (Q[..., None] * tint[None, None, :]).astype(np.float32)
    return full


def relief(scene, box, cream, Lfit):
    """The pouch's physical relief (zip ribs, top seal), which runs straight across the pouch: one brightness profile
    down the pack, the row median of the cream paper's brightness over its fitted light, as a ratio to its own smooth
    trend. One-dimensional, so nothing of the front design can come through."""
    x0, y0, x1, y1 = box
    sub = scene[y0:y1, x0:x1]
    ratio = lum(sub) / np.maximum(lum(Lfit[y0:y1, x0:x1] * CREAM), 1e-3)
    prof = np.full(cream.shape[0], np.nan)
    for y in range(cream.shape[0]):
        row = ratio[y][cream[y]]
        if row.size >= 25:
            prof[y] = np.median(row)
    idx = np.arange(prof.size); ok = ~np.isnan(prof)
    prof = np.interp(idx, idx[ok], prof[ok])
    k = np.exp(-0.5 * (np.arange(-30, 31) / 10) ** 2); k /= k.sum()
    trend = np.convolve(np.pad(prof, 30, mode='edge'), k, 'valid')
    d = prof / trend
    k2 = np.exp(-0.5 * (np.arange(-2, 3) / 0.8) ** 2); k2 /= k2.sum()
    d = np.convolve(np.pad(d, 2, mode='edge'), k2, 'valid')
    D = np.ones(scene.shape[:2], np.float32); D[y0:y1, x0:x1] = np.clip(d, 0.9, 1.08)[:, None]
    return D, float(ok.mean())


def art_scene(slug, art_file):
    """The mockup scene with `art_file` (blend-src/art) printed on its pack: the back, or an updated front."""
    path = os.path.join(SRC, MOCKUPS[slug])
    img = Image.open(path).convert('RGB'); W, H = img.size
    scene = np.asarray(img, np.float32) / 255
    m = largest_shape(lift(path)[0]); box = bbox(m)
    edge, band, bg = edge_alpha(scene, m)
    info = {}
    if slug in FACE:
        quad = FACES[slug] = refine_quad(scene, FACE[slug]); info['face'] = [tuple(round(v, 1) for v in q) for q in quad]
        a = polygon_mask((W, H), quad)                                # the face, with exact straight edges
        c = np.mean(quad, 0); inner = polygon_mask((W, H), [tuple(c + (np.array(q) - c) * 0.97) for q in quad])
        fb = bbox(polygon_mask((W, H), quad))
        cream = cream_pixels(scene[fb[1]:fb[3], fb[0]:fb[2]], inner[fb[1]:fb[3], fb[0]:fb[2]])
        L = light(scene, inner, fb, cream); D = 1.0
    else:
        a, info['outline'] = silhouette(scene, m, box)
        cream = cream_pixels(scene[box[1]:box[3], box[0]:box[2]], m[box[1]:box[3], box[0]:box[2]])
        L = light(scene, m, box, cream)
        D, info['rows'] = relief(scene, box, cream, L); D = D[..., None]
    info['cream'] = int(cream.sum())
    art = place_art(Image.open(os.path.join(ART, art_file)).convert('RGB'), (W, H), slug, box)
    comp = np.clip(art * L * D, 0, 1)
    if slug not in FACE:                                          # a pouch: everything of the photographed pack the back
        was = np.asarray(Image.fromarray(((m > 0.3) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
        band = (was | ring(a, 2)) & (a < 0.999)                   # does not fully cover becomes the wall behind it
        bg = grow(scene, ~(was | ring(a, 2)), 30)
    if slug in FACE:                                              # a box: a ring along the face's outer edges only
        q = FACES[slug]
        out4 = polygon_mask((W, H), grow_outer(q, 4)) > 0; in4 = polygon_mask((W, H), grow_outer(q, -4)) >= 1
        band = out4 & ~in4 & (polygon_mask((W, H), q) > 0) | (out4 & (polygon_mask((W, H), q) == 0) & (np.arange(W)[None, :] > q[0][0] + 2))
        bg = grow(scene, ~out4 & (np.arange(W)[None, :] > q[0][0] + 2), 12)
    base = np.where(band[..., None], bg, scene)                   # at the edge, the room just behind the outline
    out = base * (1 - a[..., None]) + comp * a[..., None]
    return img, Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)), box, info


def frame(boxes, sizes):
    """One 3:2 window for all scenes: each scaled (never up) so its pack has the shortest pack's height, then the
    largest window that holds every pack centred, its base at the same height in the window as in the scenes."""
    ht = min(b[3] - b[1] for b in boxes.values())
    sc = {k: ht / (b[3] - b[1]) for k, b in boxes.items()}
    Ws = {k: sizes[k][0] * sc[k] for k in boxes}; Hs = {k: sizes[k][1] * sc[k] for k in boxes}
    cx = {k: (b[0] + b[2]) / 2 * sc[k] for k, b in boxes.items()}
    base = {k: b[3] * sc[k] for k, b in boxes.items()}
    f = float(np.mean([base[k] / Hs[k] for k in boxes]))          # where the packs stand in the scenes
    for Wn in range(int(min(Ws.values())) // 2 * 2, 600, -2):
        Hn = Wn * 2 // 3
        lefts = {k: cx[k] - Wn / 2 for k in boxes}; tops = {k: base[k] - f * Hn for k in boxes}
        if all(lefts[k] >= 0 and lefts[k] + Wn <= Ws[k] and tops[k] >= 0 and tops[k] + Hn <= Hs[k] for k in boxes):
            return {k: (sc[k], (lefts[k], tops[k])) for k in boxes}, (Wn, Hn)
    raise SystemExit('no common frame fits')


def save_webp(im, path, q=90):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, 'WEBP', quality=q, method=6)
    return os.path.getsize(path) // 1024


if __name__ == '__main__':
    os.makedirs(WORK, exist_ok=True)
    scenes, boxes, sizes = {}, {}, {}
    for slug in MOCKUPS:
        front, back, box, info = art_scene(slug, f'back-{slug}.png')
        if slug in UPDATED_FRONT:                                 # the mockup shows the old packaging: print the new
            front = art_scene(slug, f'{slug}.png')[1]
            front.save(os.path.join(WORK, f'{slug}-front.png'))
        back.save(os.path.join(WORK, f'{slug}-back.png'))
        scenes[slug] = (front, back); boxes[slug] = box; sizes[slug] = front.size
        print(slug, 'pack', box, info)
    place, (Wn, Hn) = frame(boxes, sizes)
    print('frame', Wn, 'x', Hn)
    flats = {}
    for slug, (front, back) in scenes.items():
        s, (left, top) = place[slug]
        for side, im in (('front', front), ('back', back)):
            sw, sh = round(im.width * s), round(im.height * s)
            scaled = im if (sw, sh) == im.size else im.resize((sw, sh), Image.LANCZOS)
            win = scaled.crop((round(left), round(top), round(left) + Wn, round(top) + Hn))
            win.save(os.path.join(WORK, f'{slug}-{side}-frame.png'))
            kb = []
            for w in WIDTHS + (Wn,):
                out = win if w == Wn else win.resize((w, round(w * Hn / Wn)), Image.LANCZOS)
                kb.append(f'{w}:{save_webp(out, os.path.join(PUB, "mockups", f"{slug}-{side}-{w}.webp"))}KB')
            print(f'{slug:14s} {side:5s}', ' '.join(kb))
        for side, name in (('front', f'{slug}.png'), ('back', f'back-{slug}.png')):   # the flat packaging, product page
            flat = Image.open(os.path.join(ART, name)).convert('RGB')
            if flat.width > 1714:                                 # the PDF fronts: at the print files' 16 x 23 cm scale
                flat = flat.resize((1714, round(1714 * flat.height / flat.width)), Image.LANCZOS)
            for w in sorted({min(w, flat.width) for w in FLAT_WIDTHS}):   # never upscaled
                save_webp(flat if w == flat.width else flat.resize((w, round(w * flat.height / flat.width)), Image.LANCZOS),
                          os.path.join(PUB, 'packs', side, f'{slug}-{w}.webp'), 92)
            flats[slug + '-' + side] = sorted({min(w, flat.width) for w in FLAT_WIDTHS})
    json.dump({'width': Wn, 'height': Hn, 'widths': list(WIDTHS) + [Wn], 'flat': flats}, open(os.path.join(PUB, 'mockups', 'frame.json'), 'w'))
