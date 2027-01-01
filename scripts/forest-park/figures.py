# The girl on the rail and the boy who listens at it, in the Gyeongui Line Forest Park. Modelled here from soft joined volumes, by eye after two photographs of
# the city's newsroom (mediahub.seoul.go.kr/archives/2013972, looked at only), and written to public/nature/forestpath-figures.js. Sizes are estimates.
#   pip install numpy scikit-image fast-simplification; python3 scripts/forest-park/figures.py [preview.png]
import base64, sys
from pathlib import Path
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification
OUT = Path(__file__).resolve().parents[2] / 'public/nature/forestpath-figures.js'
V = np.array
def cone(p, a, b, ra, rb, sq=(1, 1, 1)):
    a, b, s = V(a), V(b), V(sq); q, d = (p - a) / s, (b - a) / s; t = np.clip((q @ d) / (d @ d), 0, 1)
    return np.linalg.norm(q - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
def ball(p, c, r):
    r = V(r); q = (p - V(c)) / r; k = np.linalg.norm(q, axis=-1); return (k - 1) * r.min()
def box(p, c, h, r):
    q = np.abs(p - V(c)) - V(h) + r; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def join(a, b, k=.02): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k / 4
def cut(a, b, k=.012): return -join(-a, b, k)
def many(k, *L):
    d = L[0]
    for e in L[1:]: d = join(d, e, k)
    return d

def face(p, c, fwd, up, side):
    # head: skull, jaw, nose, brow and cheeks. fwd, up, side: unit axes
    F, U, S = V(fwd), V(up), V(side); at = lambda f, u, s: V(c) + F * f + U * u + S * s; r = lambda f, u, s: np.abs(F) * f + np.abs(U) * u + np.abs(S) * s
    d = many(.03, ball(p, at(0, .012, 0), r(.092, .105, .084)), ball(p, at(.022, -.045, 0), r(.066, .062, .062)))
    for e in (-1, 1): d = join(d, ball(p, at(.058, -.03, e * .034), r(.026, .024, .024)), .02); d = cut(d, ball(p, at(.098, .006, e * .034), r(.024, .014, .021)), .016); d = join(d, ball(p, at(.004, -.014, e * .088), r(.018, .028, .016)), .006); d = join(d, ball(p, at(.092, .030, e * .034), r(.008, .006, .022)), .016)
    d = join(d, ball(p, at(.100, -.022, 0), r(.019, .022, .014)), .010); return join(d, ball(p, at(.086, -.060, 0), r(.013, .009, .027)), .006), at, r

def girl(p):
    d, at, r = face(p, (.012, 1.185, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    hair = cut(ball(p, at(-.014, .024, 0), r(.116, .118, .108)), ball(p, at(.095, -.030, 0), r(.066, .086, .080)), .006); d = join(d, hair, .002)
    for e in (-1, 1): d = join(d, many(.012, ball(p, at(-.03, .012, e * .108), (.026, .026, .022)), cone(p, at(-.034, .0, e * .125), at(-.045, -.085, e * .152), .034, .014)), .008)
    d = join(d, cone(p, (0, 1.02, 0), (.006, 1.10, 0), .036, .034), .02)
    body = many(.03, cone(p, (-.004, .80, 0), (0, .97, 0), .098, .100, (.82, 1, 1)), cone(p, (0, .985, -.09), (0, .985, .09), .046, .046), ball(p, (.012, 1.018, 0), (.066, .020, .072)))
    y, a, rad = p[..., 1], np.arctan2(p[..., 2], p[..., 0] + .01), np.hypot((p[..., 0] + .01) / .94, p[..., 2]); t = np.clip((.82 - y) / .33, 0, 1); R = (.094 + .125 * t ** .8) * (1 + .055 * t * np.cos(11 * a + 1.5 * t))
    skirt = np.maximum((rad - R) * .8, np.maximum(.49 - y, y - .83)); d = join(join(d, body, .012), skirt, .015)
    for e, K, A in ((1, (.085, .33, .035), (.105, .085, .004)), (-1, (-.02, .33, -.038), (-.135, .095, -.004))):
        d = join(d, many(.02, cone(p, (0, .58, e * .055), K, .060, .043), cone(p, K, A, .043, .029), ball(p, (K[0] - .012, K[1] - .09, K[2]), (.040, .07, .036))), .006); s = V(A); d = join(d, many(.012, cone(p, s + V([-.03, -.052, 0]), s + V([.075, -.058, 0]), .031, .026, (1, .85, 1.1)), cone(p, s + V([0, -.02, 0]), s + V([0, -.03, 0]), .036, .036)), .004)
    for e in (-1, 1): d = join(d, many(.02, cone(p, (0, .985, e * .105), (.022, .962, e * .29), .047, .036), cone(p, (.022, .962, e * .29), (.045, .982, e * .45), .036, .027)), .015); d = join(d, many(.008, ball(p, (.05, .988, e * .495), (.034, .014, .042)), cone(p, (.055, .99, e * .52), (.062, .992, e * .565), .011, .007), cone(p, (.036, .99, e * .52), (.036, .994, e * .572), .010, .007), cone(p, (.076, .99, e * .49), (.096, .996, e * .52), .009, .007)), .008)
    return join(d, box(p, (-.135, .885, 0), (.058, .118, .098), .03), .006)

def boy(p):
    # his head lies on the southern rail (z = 0 is its middle, y = 0 its top), the body kneels south of it; the ground is .1 lower
    d, at, r = face(p, (.0, .086, -.012), (1, 0, 0), (0, 0, -1), (0, 1, 0))
    d = join(d, cut(ball(p, at(-.016, .02, 0), r(.112, .118, .100)), ball(p, at(.096, -.032, 0), r(.066, .092, .090)), .006), .002)
    d = join(d, cone(p, (0, .10, .08), (0, .14, .16), .040, .046), .025)
    torso = many(.05, cone(p, (0, .17, .20), (0, .255, .36), .105, .118, (1.12, 1, 1)), cone(p, (0, .255, .36), (0, .285, .52), .122, .134, (1.1, 1, 1)))
    # loose shorts down to the knee, the shirt hangs over their band
    hips = box(p, (0, .25, .555), (.165, .135, .125), .10); legs = [many(.05, box(p, (e * .092, .13, .545), (.090, .13, .100), .06), cone(p, (e * .092, .12, .53), (e * .098, .02, .50), .092, .098)) for e in (-1, 1)]
    shorts = np.maximum(join(hips, np.minimum(*legs), .07), .005 - p[..., 1]); d = join(d, shorts, .004)
    shirt = np.maximum(many(.05, torso - .012, box(p, (0, .29, .50), (.172, .115, .13), .09)), p[..., 2] - .585 + .25 * np.maximum(.33 - p[..., 1], 0)); d = join(d, shirt, .003)
    for e in (-1, 1):
        d = join(d, cone(p, (e * .098, .10, .53), (e * .098, -.03, .485), .064, .060), .003)
        d = join(d, many(.02, cone(p, (e * .098, -.045, .47), (e * .098, -.058, .60), .052, .047), cone(p, (e * .098, -.058, .60), (e * .092, -.062, .78), .047, .030)), .008)
        d = join(d, many(.012, cone(p, (e * .092, -.055, .80), (e * .092, -.030, .855), .034, .032), cone(p, (e * .092, -.030, .855), (e * .098, -.078, .875), .030, .026)), .004)
        d = join(d, cone(p, (e * .112, .175, .20), (e * .180, .105, .245), .060, .056), .02); d = join(d, many(.02, cone(p, (e * .150, .135, .22), (e * .215, .065, .26), .042, .038), cone(p, (e * .215, .065, .26), (e * .20, -.065, .13), .034, .026)), .003); d = join(d, many(.01, ball(p, (e * .198, -.080, .09), (.036, .016, .045)), cone(p, (e * .188, -.084, .10), (e * .182, -.086, .035), .011, .008), cone(p, (e * .208, -.084, .10), (e * .212, -.086, .035), .011, .008)), .008)
    return d

def mesh(f, lo, hi, step, tris):
    ax = [np.arange(a, b, step) for a, b in zip(lo, hi)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1); d = f(g)
    v, q, *_ = marching_cubes(d, 0, spacing=(step,) * 3); v += V(lo); v, q = fast_simplification.simplify(v.astype('f4'), q.astype('i4'), target_count=tris, agg=5)
    e = 1e-3; grad = np.stack([f(v + e * V(k)) - f(v - e * V(k)) for k in np.eye(3)], -1); n = grad / np.linalg.norm(grad, axis=1, keepdims=True)
    t = v[q]; w = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); flip = (w * n[q].mean(1)).sum(1) < 0; q[flip] = q[flip][:, ::-1]; return v, n, q

def pack(v, n, q):
    lo, hi = v.min(0), v.max(0); s = (hi - lo) / 255; b = np.round((v - lo) / s).astype('u1'); m = np.round(n * 127).astype('i1'); e = lambda a: base64.b64encode(a.tobytes()).decode()
    return f"{{ lo: {[round(float(x), 4) for x in lo]}, step: {[round(float(x), 6) for x in s]}, v: '{e(b)}', n: '{e(m)}', q: '{e(q.astype('<u2'))}' }}"

M = {'girl': mesh(girl, (-.24, -.01, -.62), (.22, 1.34, .62), .007, 1000), 'boy': mesh(boy, (-.30, -.13, -.16), (.30, .46, .93), .007, 1100)}
OUT.write_text("// Written by scripts/forest-park/figures.py, never by hand: the girl who balances on the rail and the boy who listens at it, our own models by eye after\n//   photographs. v, n: bytes, three a corner; q: three corners a triangle. The girl looks to +x, her feet on y = 0; the boy's head lies at the origin.\n"
    + ''.join(f'export const {k.upper()} = {pack(*m)};\n' for k, m in M.items()))
print({k: (len(m[0]), len(m[2])) for k, m in M.items()}, OUT.stat().st_size)
if len(sys.argv) > 1:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from mpl_toolkits.mplot3d.art3d import Poly3DCollection
    fig = plt.figure(figsize=(16, 9))
    for i, (k, az, el) in enumerate((('girl', 10, 8), ('girl', 50, 8), ('girlhead', 20, 5), ('boy', 30, 25), ('boy', 65, 20), ('boyhead', 0, 40))):
        v, n, q = M[k[:4] if k[0] == 'g' else 'boy']; q = q[v[q].mean(1)[:, 1] > 1.0] if k == 'girlhead' else q[v[q].mean(1)[:, 2] < .16] if k == 'boyhead' else q; v = v[np.unique(q)] if 0 else v; a = fig.add_subplot(2, 3, i + 1, projection='3d'); L = V([.5, .5, .7]); c = np.clip(n[q].mean(1)[:, [0, 2, 1]] @ L / np.linalg.norm(L), 0, 1) * .75 + .25
        a.add_collection3d(Poly3DCollection(v[q][:, :, [0, 2, 1]], facecolors=np.outer(c, [.85, .7, .42]).clip(0, 1))); w = v[np.unique(q)]; lo, hi = w.min(0), w.max(0); lo, hi = ((V([-.12, 1.02, -.17]), V([.14, 1.32, .17])) if k == 'girlhead' else (lo, hi)); m, h = (lo + hi) / 2, (hi - lo).max() / 2 * .8
        a.set_xlim(m[0] - h, m[0] + h); a.set_ylim(m[2] - h, m[2] + h); a.set_zlim(m[1] - h, m[1] + h); a.view_init(el, az); a.set_box_aspect((1, 1, 1)); a.axis('off')
    plt.tight_layout(); plt.savefig(sys.argv[1], dpi=90)
