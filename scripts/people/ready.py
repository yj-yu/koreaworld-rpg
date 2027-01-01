"""Garments that other people made for MakeHuman and gave away, refitted to KO-OP bodies.

A MakeHuman garment (.mhclo) names three points of the MakeHuman base mesh for each of its own points, and our bodies are
shaped from that same mesh. So a garment follows our reference body without modelling. Here it is moved, made finer, lifted
clear of the skin and written in the form of a sewn piece (see library.py), so everything after that treats both alike.

Only garments whose own file names a licence that allows changing and passing on (CC0, CC BY). Credits: docs/ASSETS.md.
"""
import glob
import os
import urllib.request
import zipfile
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
import garment
import mh

PACKS = 'https://files.makehumancommunity.org/asset_packs/'          # MakeHuman community, open to all
GLAM = 'https://raw.githubusercontent.com/k3yg4n/glamcam-makehuman-clothing-assets/92118047e35fd678096eb861751dc58f75c67132/finalized_clothes/'


FREE = ('CC0', 'CC-0', 'CC BY', 'CC-BY', 'CC_BY')


def fetch(url, folder):
    """A file from the web, kept in `folder`."""
    p = os.path.join(folder, '/'.join(url.split('/')[-2:]))
    if not os.path.exists(p): os.makedirs(os.path.dirname(p), exist_ok=True); urllib.request.urlretrieve(url, p + '.part'); os.replace(p + '.part', p)
    return p


def find(source, folder):
    """Files of a garment: path without ending, colour, bumps. source: 'pack/garment' or 'web/folder/garment'."""
    pack, *rest = source.split('/')
    if pack == 'web':
        path = fetch(GLAM + '/'.join(rest) + '.mhclo', folder)[:-6]; [fetch(GLAM + '/'.join(rest) + e, folder) for e in ('.obj', '.mhmat')]; near = lambda n: fetch(f'{GLAM}{rest[0]}/{n}', folder)
    else:
        at = f'{folder}/{pack}'
        if not os.path.isdir(at): zipfile.ZipFile(fetch(f"{PACKS}{pack.split('_')[0]}/{pack}.zip", folder)).extractall(at)
        path = glob.glob(f'{at}/clothes/{rest[0]}/*.mhclo')[0][:-6]; near = lambda n: f'{os.path.dirname(path)}/{n}'
    said = {l.split()[0]: l.split()[1] for m in glob.glob(glob.escape(os.path.dirname(path)) + '/*.mhmat') for l in open(m) if len(l.split()) > 1}
    return path, near(said['diffuseTexture']), 'normalmapTexture' in said and near(said['normalmapTexture'])


def mesh(path):
    """Points of the texture and faces of an .obj, corners in fours (a triangle repeats its last one)."""
    uv, f, fuv = [], [], []
    for l in open(path):
        p = l.split()
        if p[:1] == ['vt']: uv.append([float(x) for x in p[1:3]])
        elif p[:1] == ['f']:
            c = [[int(x) - 1 for x in q.split('/')[:2]] for q in p[1:]]
            for k in range(1, len(c) - 1, 2): q = [c[0], c[k], c[k + 1], c[min(k + 2, len(c) - 1)]]; f.append([x[0] for x in q]); fuv.append([x[1] for x in q])
    return np.array(uv), np.array(f), np.array(fuv)


def finer(v, uv, g, t):
    """Four triangles for one, on a surface that rounds with the normals (Phong tessellation). g: which points are one."""
    n = garment.normals(v, t); e = np.sort(np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); u, i = np.unique(e, axis=0, return_inverse=True); i = i.reshape(3, -1) + len(v); a, b = u.T
    m = (v[a] + v[b]) / 2; flat = lambda k: m - ((m - v[k]) * n[k]).sum(1, keepdims=True) * n[k]; m += .6 * ((flat(a) + flat(b)) / 2 - m)
    h = np.sort(g[u], 1); w = np.unique(h, axis=0, return_inverse=True)[1].reshape(-1) + g.max() + 1; x, y, z = t.T; p, q, r = i
    return np.vstack([v, m]), np.vstack([uv, (uv[a] + uv[b]) / 2]), np.r_[g, w], np.vstack([np.c_[x, p, r], np.c_[p, y, q], np.c_[r, q, z], np.c_[p, q, r]])


def spread(d, g, t, fixed, rounds=60):
    """Movement known at the `fixed` points, fading out evenly over the others."""
    f = g[t]; e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e = np.vstack([e, e[:, ::-1]]); n = g.max() + 1; m = lambda i, x: np.stack([np.bincount(i, x[:, k], n) for k in range(3)], 1)
    c = np.maximum(np.bincount(g, minlength=n), 1)[:, None]; k = np.maximum(np.bincount(e[:, 0], minlength=n), 1)[:, None]; own = np.bincount(g, fixed, n) > 0; x = m(g, d) / c; a = x = x * own[:, None] if own.any() else x
    for _ in range(rounds): x = np.where(own[:, None], a, m(e[:, 0], x[e[:, 1]]) / k)
    return x[g]


def make(F, source, folder, under=(), cage=None, gap=.006, loose=0., longer=0., split=1, most=26000, thin=None):
    """A garment on the reference body F, as if it had been sewn. under: sewn pieces it is worn over, cage: a sewn skirt that shows it how to
    lie on a lap, loose: metres of extra room, longer: metres added below the hip, split: rounds of refining,
    thin: share of the triangles to keep of a mesh that is finer than it needs to be."""
    path, colour, bumps = find(source, folder)
    said = next((l for l in open(path + '.mhclo', errors='replace') if 'license' in l.lower()), '')
    if not any(k in said.upper() for k in FREE): raise ValueError(f'{source}: no free licence in its file ({said.strip()})')
    uv, f, fuv = mesh(glob.glob(glob.escape(os.path.dirname(path)) + '/*.obj')[0]); P = mh.Proxy(F.base, path, (uv, f, fuv)); v = F.place(P.fit(F.raw)); t, tu = mh.tris(f, fuv)
    _, one = np.unique(v.round(5), axis=0, return_inverse=True); v, uv, t, vi, _ = mh.weld(v, uv, t, tu); g = one.reshape(-1)[vi]; keep = g[t]; t = t[(keep[:, 0] != keep[:, 1]) & (keep[:, 1] != keep[:, 2]) & (keep[:, 2] != keep[:, 0])]
    for _ in range(split):
        if len(t) < most: v, uv, g, t = finer(v, uv, g, t)
    if loose: v = v + garment.normals(v, t) * loose
    if thin: import library; t = library.levels(v, t, (thin,))[0].astype(int); ids, t = np.unique(t, return_inverse=True); t = t.reshape(-1, 3); v, uv, g = v[ids], uv[ids], np.unique(g[ids], return_inverse=True)[1].reshape(-1)
    hip = F.rig.P['UpperLeg.L'][1]
    if longer: low = v[:, 1].min(); v[:, 1] -= longer * np.clip((hip + .10 - v[:, 1]) / (hip + .10 - low), 0, 1)
    x = garment.clear(v, t, F.bv, F.bt, F.bn, gap)
    d, i = cKDTree(F.bv).query(v, 8); arm = garment.along(F.bv, F.rig.P, F.bw, F.rig.names)[i[:, 0]]
    for u in under:          # sleeves keep their own width: what is worn below may end at the elbow
        d = garment.clear(x, t, u['v'], u['t'], garment.normals(u['v'], u['t']), .004) - x; x = x + spread(d, g, t, arm < .021)
    x = garment.clear(x, t, F.bv, F.bt, F.bn, gap)
    x = v + spread(x - v, g, t, np.zeros(len(v), bool), 10)          # even: neighbours pushed from two sides, as in an armpit, would tear apart
    v = x if cage is None else v + (x - v) * np.clip((v[:, 1] - hip + .02) / .06, 0, 1)[:, None]; g = np.unique(g, return_inverse=True)[1].reshape(-1)
    d, i = cKDTree(F.bv).query(v, 8); w = 1 / (d + .012) ** 2; W = np.einsum('nk,nkj->nj', w / w.sum(1, keepdims=True), F.bw[i])
    arm = arm > .04
    return dict(v=v, t=t, uv=np.stack([uv[:, 0], 1 - uv[:, 1]], 1), weld=g, W=W, flat=v.copy(), panels={}, at={}, arms=arm, sleeves=bool(arm.mean() > .1), c=np.ones((len(v), 3)), cage=cage,
                sheets=[colour, bumps])


def paint(q, base, plain=None, even=True, level=1., relief=1., drawing=1., weave='twill', amt=.3, fuzz=.1, rough=.9, pixels=2048):
    """Its own colour and bumps. plain: brightness of a version without colour, which the game may then dye, even: without its large light and dark parts. relief: how strongly the drawing raises the cloth. drawing: how much of it is left in the plain version."""
    im = np.asarray(Image.open(q['sheets'][0]).convert('RGB').resize((pixels,) * 2, 3), 'f4') / 255; c = np.where(im < .04045, im / 12.92, ((im + .055) / 1.055) ** 2.4)
    if plain: y = c @ np.array([.21, .72, .07], 'f4'); b = gaussian_filter(y, 24) + 1e-4 if even else y.mean() * 2; c = (plain * np.clip(1 + (y / b - 1) * drawing, .3, 1.6))[..., None] * np.ones(3)
    c = np.clip(c * level, 0, 1); s = np.where(c < .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
    if q['sheets'][1]: n = np.asarray(Image.open(q['sheets'][1]).convert('RGB').resize((pixels,) * 2, 3), 'f4') / 127.5 - 1; n[..., 1] *= -1; n[..., :2] *= relief          # drawn with up as up, ours count downwards
    else: h = gaussian_filter(im.mean(2), .8) * 6 * relief; n = np.stack([-np.gradient(h, axis=1), -np.gradient(h, axis=0), np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    for a, k in ((s, 'c'), (n * .5 + .5, 'n')): Image.fromarray((a * 255 + .5).clip(0, 255).astype('u1')).save(f'{base}-{k}.png', compress_level=1)
    return dict(weave=weave, amt=amt, fuzz=fuzz, rough=rough)


def shoes(F, source, folder):
    """A ready-made pair, with what is inside it."""
    q = make(F, source, folder, gap=.002, most=9000); low = q['v'][:, 1].max(); q['c'][:] = 1
    hide = garment.covered(F.bv, F.bn, [dict(v=q['v'], t=[q['t']])], edge=.022)[0] & (F.bv[:, 1] < low); return q | dict(hide=hide)
