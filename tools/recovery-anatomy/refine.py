#!/usr/bin/env python3
"""Step 7: symmetric, smooth RECOVERY+ figures with really fine lines (owner, Dec 2026).

Reads the traced figures (traced-source.json = emit.py's RA_DATA) and writes js/data/recovery-anatomy.js with:
  * one half of every figure mirrored onto the other (the axis is the one that best matches the silhouette with itself), so the
    left and right muscles and heads are the same shape when they are coloured green / orange / red;
  * the artwork's white lines kept as gaps between regions (their natural taper), capped at LINE_MAX: wider gaps (the trace's jagged
    white blobs) are given to the nearest regions, leaving a fine line along their middle; stray islands, teeth and dashes removed;
  * every region edge smoothed and written as cubic Bezier curves instead of 1 px polylines; the wide white trace blobs (wl) are dropped.
The outline, proportions and line positions stay the traced artwork's (changes are about 1 px of the 1199 px sheet).

  python3 tools/recovery-anatomy/refine.py            (needs numpy, scipy, scikit-image, Pillow)
"""
import json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage import measure

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'traced-source.json')
OUT = os.path.join(HERE, '..', '..', 'js', 'data', 'recovery-anatomy.js')
K = 3                 # raster scale (sheet px -> work px)
PAD = 14              # sheet px around each figure box
SIG = 0.8 * K         # region smoothing (work px)
SIG_Z = 0.9 * K       # hair / hands / feet tones and highlight bands
SMOOTH = 1.2          # sheet px: smoothing along each outline (shared edges get the same treatment from both sides)
LINE_MAX = 1.5        # sheet px: widest white line kept (wider = the trace's blobs)
RDP = 0.3            # sheet px: point thinning before the curves
# which half is kept per figure: 'L' = the viewer's left half, 'R' = right (chosen by eye on the compare sheets)
KEEP = {('m', 'f'): 'L', ('m', 'b'): 'L', ('f', 'f'): 'L', ('f', 'b'): 'L'}
if os.environ.get('RA_KEEP'):
    for kv in os.environ['RA_KEEP'].split(','):
        k, v = kv.split('='); KEEP[(k[0], k[1])] = v

NUM = re.compile(r'-?\d*\.?\d+(?:e-?\d+)?')


def subpaths(d):
    """'Mx y l dx dy ... z' (relative polylines) -> list of absolute point lists."""
    out = []
    for sp in re.findall(r'M[^M]*', d):
        m = re.match(r'M\s*(-?[\d.]+)[ ,](-?[\d.]+)\s*l?(.*)', sp.replace('z', ''))
        if not m:
            continue
        x, y = float(m.group(1)), float(m.group(2)); pts = [(x, y)]
        nums = [float(v) for v in NUM.findall(m.group(3))]
        for i in range(0, len(nums) - 1, 2):
            x += nums[i]; y += nums[i + 1]; pts.append((x, y))
        if len(pts) >= 3:
            out.append(pts)
    return out


class Fig:
    def __init__(self, box):
        self.ox, self.oy = box[0] - PAD, box[1] - PAD
        self.w, self.h = int((box[2] + 2 * PAD) * K), int((box[3] + 2 * PAD) * K)

    def raster(self, d):
        acc = np.zeros((self.h, self.w), bool)
        for pts in subpaths(d):
            im = Image.new('1', (self.w, self.h), 0)
            ImageDraw.Draw(im).polygon([((x - self.ox) * K - .5, (y - self.oy) * K - .5) for x, y in pts], fill=1)
            acc ^= np.array(im, bool)          # even-odd: holes stay holes
        return acc

    def to_sheet(self, r, c):
        return (c + .5) / K + self.ox, (r + .5) / K + self.oy


def best_axis(sil):
    cols = np.where(sil.any(0))[0]; c0 = (cols[0] + cols[-1])
    best = None
    for m in range(c0 - 30 * K, c0 + 30 * K + 1):      # axis at m/2 (work px): x' = m - x
        xs = np.arange(sil.shape[1]); src = m - xs; ok = (src >= 0) & (src < sil.shape[1])
        mir = np.zeros_like(sil); mir[:, ok] = sil[:, src[ok]]
        iou = (sil & mir).sum() / max(1, (sil | mir).sum())
        if best is None or iou > best[0]:
            best = (iou, m)
    return best


def mirror_img(img, m, keep):
    """copy the kept half onto the other: pixels past the axis take the value of their mirror twin."""
    out = img.copy(); W = img.shape[1]; xs = np.arange(W); src = m - xs
    other = (xs * 2 > m) if keep == 'L' else (xs * 2 < m)
    ok = other & (src >= 0) & (src < W)
    out[:, other] = 0
    out[:, ok] = img[:, src[ok]]
    return out


def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    a, b = pts[0], pts[-1]; ab = b - a; L = np.hypot(*ab)
    if L < 1e-9:
        dist = np.hypot(*(pts - a).T)
    else:
        dist = np.abs(ab[0] * (pts[:, 1] - a[1]) - ab[1] * (pts[:, 0] - a[0])) / L
    i = int(np.argmax(dist))
    if dist[i] > eps:
        return np.vstack([rdp(pts[:i + 1], eps)[:-1], rdp(pts[i:], eps)])
    return np.array([a, b])


def curve(pts, tol=None):
    """closed point ring (sheet px) -> 'Mx y c...z' through every point (Catmull-Rom as cubic Beziers, relative, 1 decimal)."""
    if np.allclose(pts[0], pts[-1]):
        pts = pts[:-1]
    # thin: split the ring at its two farthest points so RDP keeps the closed shape
    i0 = 0; i1 = int(np.argmax(np.hypot(*(pts - pts[0]).T)))
    ring = np.vstack([pts, pts[:1]])
    t = tol or RDP
    p = np.vstack([rdp(ring[i0:i1 + 1], t)[:-1], rdp(ring[i1:], t)[:-1]])
    n = len(p)
    if n < 3:
        return ''
    r = lambda v: round(v * 10) / 10
    cur = (r(p[0][0]), r(p[0][1])); s = [f'M{cur[0]:.1f} {cur[1]:.1f}c']; parts = []
    for i in range(n):
        p0, p1, p2, p3 = p[i - 1], p[i], p[(i + 1) % n], p[(i + 2) % n]
        c1 = p1 + (p2 - p0) / 6; c2 = p2 - (p3 - p1) / 6
        a = [(r(c1[0]), r(c1[1])), (r(c2[0]), r(c2[1])), (r(p2[0]), r(p2[1]))]
        parts.append(' '.join(fmt(q[0] - cur[0]) + fmt(q[1] - cur[1], True) for q in a))
        cur = a[2]
    return s[0] + ' '.join(parts) + 'z'


def fmt(v, join=False):
    t = ('%.1f' % v).rstrip('0').rstrip('.')
    if t in ('-0', ''):
        t = '0'
    if t.startswith('0.'):
        t = t[1:]
    elif t.startswith('-0.'):
        t = '-' + t[2:]
    return ('' if t.startswith('-') else ' ') + t if join else t


def ring_smooth(xy, sig):
    """smooth a closed outline along its own length (sig in sheet px): no wobble, no kinks; resampled every 0.5 px first."""
    if np.allclose(xy[0], xy[-1]):
        xy = xy[:-1]
    seg = np.hypot(*np.diff(np.vstack([xy, xy[:1]]), axis=0).T); L = seg.sum()
    if L < 8 * sig:
        return xy
    t = np.concatenate([[0], np.cumsum(seg)]); n = int(L / .5)
    u = np.linspace(0, L, n, endpoint=False); ring = np.vstack([xy, xy[:1]])
    pts = np.stack([np.interp(u, t, ring[:, 0]), np.interp(u, t, ring[:, 1])], 1)
    return ndi.gaussian_filter1d(pts, sig / .5, axis=0, mode='wrap')


def contours_to_d(fig, field, r0, c0, level=0.0, min_area=1.5, tol=None, smooth=None):
    out = []
    for c in measure.find_contours(field, level):
        if len(c) < 4:
            continue
        xy = np.array([fig.to_sheet(r + r0, cc + c0) for r, cc in c])
        if smooth:
            xy = ring_smooth(xy, smooth)
        area = .5 * abs(np.dot(xy[:, 0], np.roll(xy[:, 1], 1)) - np.dot(xy[:, 1], np.roll(xy[:, 0], 1)))
        if area < min_area:
            continue
        d = curve(xy, tol)
        if d:
            out.append(d)
    return ''.join(out)


def smooth_mask_d(fig, mask, sig, tol=None, min_area=1.5, smooth=None):
    if not mask.any():
        return ''
    f = ndi.gaussian_filter(mask.astype(np.float32), sig)
    f = np.pad(f, 1)                              # closed contours at the border
    return contours_to_d(fig, f, -1, -1, .5, min_area, tol, smooth)


def clean_labels(lab):
    """trace noise -> gap (refilled from the neighbours): stray islands of a region and teeth thinner than ~3 sheet px."""
    out = lab.copy(); disk = ndi.generate_binary_structure(2, 1)
    disk = ndi.iterate_structure(disk, 4)
    for k in np.unique(lab):
        if k == 0:
            continue
        mk = lab == k
        sl = ndi.find_objects(mk.astype(np.int8))[0]
        sl = tuple(slice(max(0, q.start - 6), q.stop + 6) for q in sl)
        sub = mk[sl]
        opened = ndi.binary_opening(sub, disk)
        if opened.sum() < .5 * sub.sum():        # a thin region: keep it as traced
            opened = sub
        cc, n = ndi.label(opened)
        if n > 1:
            sizes = ndi.sum(opened, cc, range(1, n + 1)); big = sizes.max()
            opened = np.isin(cc, [i + 1 for i, z in enumerate(sizes) if z >= max(.2 * big, 600)])
        drop = sub & ~opened
        out[sl][drop] = 0
    return out


DELTS = ('delt_front', 'delt_side', 'delt_rear')
DELT_SIDE_SHARE = {'f': .42, 'b': .3}   # the side head's share of the deltoid's width, from the outer edge


def fix_delts(lab, meta, sil, m, view, N):
    """owner, Dec 2026 ("fix the shoulders"): every deltoid is one cap split by one smooth line, the same on both sexes: front view =
    front head (inner) + side head (outer), back view = rear head (inner) + side head (outer). The traced pieces (a broken line on the
    male front, no line on the female front, side-head slivers on the male back, no side head on the female back) are replaced."""
    ks = [k for k, (hid, par) in meta.items() if hid in DELTS and (lab == k).any()]
    okey = {}
    if not ks:
        return lab, okey
    first = min(ks)
    D = np.isin(lab, ks)
    st = ndi.iterate_structure(ndi.generate_binary_structure(2, 1), int(2.5 * K))
    D = D | (ndi.binary_closing(D, st) & (lab == 0) & sil)
    lab = lab.copy(); lab[D] = 0
    cc, n = ndi.label(D); sizes = ndi.sum(D, cc, range(1, n + 1)); ax = m / 2
    nxt = max(meta) + 1; f = DELT_SIDE_SHARE[view]; main = 'delt_front' if view == 'f' else 'delt_rear'
    for ci in range(1, n + 1):
        comp = cc == ci
        if sizes[ci - 1] < 300 * K * K:
            continue
        rows = np.where(comp.any(1))[0]; y0, y1 = rows[0], rows[-1]
        sgn = 1 if np.where(comp)[1].mean() > ax else -1
        split = np.zeros(y1 - y0 + 1)
        for y in range(y0, y1 + 1):
            xs = np.where(comp[y])[0]
            outer, inner = (xs.max(), xs.min()) if sgn > 0 else (xs.min(), xs.max())
            split[y - y0] = outer + f * (inner - outer)
        split = ndi.gaussian_filter1d(split, 5 * K, mode='nearest')
        Y, X = np.nonzero(comp); sx = split[Y - y0]
        side = sgn * (X - sx) > 0; line = np.abs(X - sx) <= .5 * K
        ks_side, ks_main = nxt, nxt + 1; nxt += 2
        meta[ks_side] = ('delt_side', None); meta[ks_main] = (main, None)
        okey[ks_main] = ((first - 1) % N, False, ks_main); okey[ks_side] = ((first - 1) % N, False, ks_side + 1000)
        lab[Y[side & ~line], X[side & ~line]] = ks_side
        lab[Y[~side & ~line], X[~side & ~line]] = ks_main
    return lab, okey


CHEST = ('chest_upper', 'chest_mid', 'chest_lower')
CHEST_SPLIT = (.26, .70)   # down each column of the pec: upper chest above the first, lower chest below the second


def fix_chest(lab, meta, sil, m, N):
    """owner, Dec 2026 ("check the chest split, premium not janky"): each pec is one shape split down its own height by two smooth curves
    that follow its outline: upper chest (top third, a fine line under it, as the artwork draws it), middle chest, lower chest (bottom
    crescent, drawn over the middle chest only when it is coloured differently: no line, like the artwork's single round pec)."""
    ks = [k for k, (hid, par) in meta.items() if hid in CHEST and (lab == k).any()]
    okey = {}
    if not ks:
        return lab, okey
    first = min(ks)
    P = np.isin(lab, ks)
    st = ndi.iterate_structure(ndi.generate_binary_structure(2, 1), int(2.5 * K))
    P = P | (ndi.binary_closing(P, st) & (lab == 0) & sil)
    lab = lab.copy(); lab[P] = 0
    xs = np.arange(lab.shape[1])[None, :]; mid = np.abs(xs - m / 2) <= .6 * K   # the breastbone line stays: each pec on its own
    P = P & ~mid
    cc, n = ndi.label(P & (xs < m / 2)); c2, n2 = ndi.label(P & (xs > m / 2)); cc = np.where(c2 > 0, c2 + n, cc); n += n2
    sizes = ndi.sum(P, cc, range(1, n + 1))
    nxt = max(meta) + 1
    for ci in range(1, n + 1):
        comp = cc == ci
        if sizes[ci - 1] < 300 * K * K:
            continue
        cols = np.where(comp.any(0))[0]; x0, x1 = cols[0], cols[-1]
        top = np.zeros(x1 - x0 + 1); bot = np.zeros_like(top)
        for x in range(x0, x1 + 1):
            ys = np.where(comp[:, x])[0]
            top[x - x0], bot[x - x0] = (ys.min(), ys.max()) if len(ys) else (np.nan, np.nan)
        top = ndi.gaussian_filter1d(top, 4 * K, mode='nearest'); bot = ndi.gaussian_filter1d(bot, 4 * K, mode='nearest')
        s1 = top + CHEST_SPLIT[0] * (bot - top); s2 = top + CHEST_SPLIT[1] * (bot - top)
        # each split is a clean, gentle arc: a parabola fitted across the pec (weighted by the pec's height in that column)
        xx = np.arange(len(top)); wgt = np.clip(bot - top, 1, None)
        s1 = np.polyval(np.polyfit(xx, s1, 2, w=wgt), xx); s2 = np.polyval(np.polyfit(xx, s2, 2, w=wgt), xx)
        Y, X = np.nonzero(comp); a, b = s1[X - x0], s2[X - x0]
        line = np.abs(Y - a) <= .5 * K
        up, mid_, low = nxt, nxt + 1, nxt + 2; nxt += 3
        meta[up] = ('chest_upper', None); meta[mid_] = ('chest_mid', None); meta[low] = ('chest_lower', mid_)
        base = (first - 1) % N
        okey[up] = (base, False, up); okey[mid_] = (base, False, mid_); okey[low] = (base, False, low)
        sel = (Y < a) & ~line; lab[Y[sel], X[sel]] = up
        sel = (Y > a) & (Y <= b) & ~line; lab[Y[sel], X[sel]] = mid_
        sel = (Y > b) & ~line; lab[Y[sel], X[sel]] = low
    return lab, okey


def seamless_pairs(lab, gap):
    tot, gp = {}, {}
    for A, B, G in ((lab[:, :-1], lab[:, 1:], gap[:, :-1] | gap[:, 1:]), (lab[:-1, :], lab[1:, :], gap[:-1, :] | gap[1:, :])):
        mk = (A != B) & (A > 0) & (B > 0)
        a, b, g = np.minimum(A[mk], B[mk]), np.maximum(A[mk], B[mk]), G[mk]
        key = a.astype(np.int64) * 100000 + b
        u, inv = np.unique(key, return_inverse=True)
        t = np.bincount(inv); w = np.bincount(inv, weights=g)
        for k, tt, ww in zip(u, t, w):
            tot[k] = tot.get(k, 0) + tt; gp[k] = gp.get(k, 0) + ww
    return {(int(k // 100000), int(k % 100000)): (gp[k] / tot[k], tot[k]) for k in tot}


def build_figure(sex, view, F):
    fig = Fig(F['box']); keep = KEEP[(sex, view)]
    sil = fig.raster(F['sil'])
    iou0, m = best_axis(sil)
    P = F['p']; N = len(P)
    lab = np.zeros((fig.h, fig.w), np.int32)
    for i, part in enumerate(P):
        lab[fig.raster(part[1])] = i + 1
    # labels that really cross the middle stay one region; the others get a mirrored twin (index + N)
    xs = np.arange(fig.w)[None, :]
    left = xs * 2 < m
    cross = set()
    for i in range(1, N + 1):
        mk = lab == i; tot = mk.sum()
        if tot and min((mk & left).sum(), (mk & ~left).sum()) > .15 * tot:
            cross.add(i)
    src = mirror_img(lab, m, keep); other = (xs * 2 > m) if keep == 'L' else (xs * 2 < m)
    other = np.broadcast_to(other, lab.shape)
    twin = other & (src > 0) & ~np.isin(src, list(cross))
    lab = np.where(twin, src + N, src)
    sil = mirror_img(sil, m, keep)
    lab = clean_labels(lab)
    # regions: original index -> (id, parent)
    meta = {}
    for i, part in enumerate(P):
        par = part[2] + 1 if len(part) > 2 else None
        meta[i + 1] = (part[0], par)
        meta[i + 1 + N] = (part[0], None if par is None else (par if par in cross else par + N))
    lab, okey = fix_delts(lab, meta, sil, m, view, N)
    if view == 'f':
        lab, ok2 = fix_chest(lab, meta, sil, m, N); okey.update(ok2)
    # the trace's white lines stay as they are (their natural fine, tapering width); only where a gap is wider than LINE_MAX (the jagged
    # white blobs) the regions grow into it, leaving a line of at most LINE_MAX along the middle (the border between the nearest regions)
    lab[~sil] = 0
    # hands / feet / hair are drawn by the tone layers (z), not by regions: their area is never handed to a muscle
    zmask = mirror_img(fig.raster(F['z'][0]), m, keep) if F['z'][0] else np.zeros_like(sil)
    gap = sil & (lab == 0) & ~zmask
    if gap.any():
        _, (ri, ci) = ndi.distance_transform_edt(lab == 0, return_indices=True)
        T = lab[ri, ci]; T[~sil] = 0
        edge = np.zeros_like(gap)
        for a, b in ((T[:, :-1], T[:, 1:]), (T[:-1, :], T[1:, :])):
            e = (a != b) & (a > 0) & (b > 0)
            if a.shape[1] != T.shape[1]:
                edge[:, :-1] |= e; edge[:, 1:] |= e
            else:
                edge[:-1, :] |= e; edge[1:, :] |= e
        dB = ndi.distance_transform_edt(~edge)
        grow = gap & (dB > LINE_MAX / 2 * K)
        lab[grow] = T[grow]
        gap = sil & (lab == 0) & ~zmask
        # stray bits of line that join nothing (broken dashes of the trace): filled
        cc, n = ndi.label(gap)
        if n:
            sz = ndi.sum(gap, cc, range(1, n + 1)); small = np.isin(cc, [i + 1 for i, z in enumerate(sz) if z < 60 * K * K])
            lab[small] = T[small]; gap = sil & (lab == 0) & ~zmask
        # the artwork draws no line between a split piece and its parent: bits of trace line left there are filled
        for k, (hid, par) in meta.items():
            if par is None or not (lab == k).any() or not (lab == par).any():
                continue
            near = (ndi.distance_transform_edt(lab != k) < 2.5 * K) & (ndi.distance_transform_edt(lab != par) < 2.5 * K)
            fill = gap & near; lab[fill] = T[fill]; gap = sil & (lab == 0) & ~zmask
    present = [k for k in sorted(meta) if (lab == k).any()]
    for k in present:   # a piece whose parent was redrawn (shoulders, chest) stands on its own
        if meta[k][1] is not None and meta[k][1] not in present:
            meta[k] = (meta[k][0], None)
    if os.environ.get('RA_SEAMS'):
        for (a, b), (r, n) in sorted(seam.items()):
            if r < .5 and n > 6:
                print(f'   seam {meta[a][0]}#{a} | {meta[b][0]}#{b}: gap share {r:.2f} over {n} px', file=sys.stderr)
    # keep the regions in drawing order: each original region, then its twin right after it
    order = sorted(present, key=lambda k: okey.get(k, ((k - 1) % N, k > N, 0)))
    # parents before pieces (pieces are drawn over their parent)
    parents = [k for k in order if meta[k][1] is None]; pieces = [k for k in order if meta[k][1] is not None]
    order = parents + pieces
    newidx = {k: i for i, k in enumerate(order)}
    children = {}
    for k in pieces:
        children.setdefault(meta[k][1], []).append(k)
    body = sil
    out_p = []
    pad = int(5 * SIG)
    for k in order:
        group = [k] + children.get(k, [])
        mk = np.isin(lab, group)
        rr, cc = np.where(mk)
        r0, r1 = max(0, rr.min() - pad), min(fig.h, rr.max() + pad + 1)
        c0, c1 = max(0, cc.min() - pad), min(fig.w, cc.max() + pad + 1)
        fld = ndi.gaussian_filter(mk[r0:r1, c0:c1].astype(np.float32), SIG) - .5
        fld = np.pad(fld, 1, constant_values=-1)
        d = contours_to_d(fig, fld, r0 - 1, c0 - 1, smooth=SMOOTH * (2 if meta[k][1] is not None else 1))   # split pieces: the cut is invented, so smoother
        if not d:
            print('  dropped', meta[k][0], k, file=sys.stderr); continue
        e = [meta[k][0], d]
        if meta[k][1] is not None:
            e.append(newidx[meta[k][1]])
        out_p.append(e)
    # the silhouette: same blur as the regions, so the body edge and the region edges agree
    out = {'box': F['box'], 'sil': smooth_mask_d(fig, body, SIG, smooth=SMOOTH)}
    out['z'] = [smooth_mask_d(fig, mirror_img(fig.raster(z), m, keep) & body, SIG_Z, .35, 3) if z else '' for z in F['z']]
    out['hl'] = [smooth_mask_d(fig, mirror_img(fig.raster(h), m, keep) & body, SIG_Z * 2.2, 1.0, 12) if h else '' for h in F['hl']]
    out['wl'] = ''
    out['p'] = out_p
    print(f'{sex}/{view}: axis x={(m / 2 + .5) / K + fig.ox:.1f} (silhouette self-match {iou0:.3f}), kept {keep}, '
          f'{N} -> {len(out_p)} regions', file=sys.stderr)
    return out


HDR = '''// RECOVERY+ anatomy (male + female, front + back): vector regions reconstructed from the owner-approved reference sheets
// docs/design/recovery-anatomy/APPROVED_MALE_2_5D.png and APPROVED_FEMALE_2_5D.png (1312 x 1199, both figures per sheet), in the sheet's own pixels.
// How it was made (tools/recovery-anatomy/README.md): every dark area between the artwork's white lines was traced into its own region and tagged
// with one of the 21 muscle-head ids (js/data/gym.js HEADS), or 'skin' / 'hair' (never coloured). Then (refine.py, Dec 2026) each figure was made
// left-right symmetric (one half mirrored onto the other), trace noise was removed, the white lines (the gaps between regions) were kept fine
// (at most 1.5 px) and every edge was smoothed into curves. A few heads the artwork draws as one shape (lats + lower back, pec middle + lower,
// front + side delt on the female, the female's back of neck) are split without a drawn line: the piece is drawn over its parent only when it
// is coloured differently. Per figure: box (sheet px), sil (outer silhouette), wl (unused, empty), z (hair / hands / feet: 5 tone levels),
// hl (3 faint highlight bands), p: [headId, d] regions, parents first; split pieces after as [headId, d, parentIndex]. Used ONLY by js/recovery-anatomy.js.
'''


def main():
    src = json.load(open(SRC)); out = {}
    for sex in ('m', 'f'):
        o = {'W': src[sex]['W'], 'H': src[sex]['H']}
        for view in ('f', 'b'):
            o[view] = build_figure(sex, view, src[sex][view])
        out[sex] = o
    open(OUT, 'w').write(HDR + 'const RA_DATA = ' + json.dumps(out, separators=(',', ':')) + ';\n')
    print('wrote', os.path.normpath(OUT), os.path.getsize(OUT) // 1024, 'KB', file=sys.stderr)


if __name__ == '__main__':
    main()
