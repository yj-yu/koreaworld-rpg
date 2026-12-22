"""Seats a dressed person on the street scooter and lets the clothes fold.

    python3 scripts/rider/sculpt.py --packs <folder with body-m, fleece-m, chinos-m, runners-m .kpl> --people <scripts/people> --out <dense.npz>
    python3 scripts/rider/dress.py <dense.npz> <dense.bin>   helmet, gloves, bands, shade
    node scripts/rider/pack.mjs <dense.bin>                  writes scripts/lib/fleet-bake/rider.bin

Body: MakeHuman base (CC0). Jacket, trousers and trainers: KO-OP's own patterns and shoes (scripts/people), cut with FreeSewing (MIT).
Only needed to change the figure. scripts/bake-fleet-models.mjs reads rider.bin and needs neither Python nor the packs.
The body is bent from the standing pose to the riding pose in small steps. After each step the cloth, which keeps the thread lengths
of the sewn garment, falls back onto the body (solver of scripts/people/sew.py), so the creases at hip, knee and elbow are its own.
Contact points are those of scooter.js: grips, deck and saddle. Riding posture and sizes are estimates for a person of 1.72 m.
"""
import argparse, json, struct, sys, zlib
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

ap = argparse.ArgumentParser(); ap.add_argument('--packs', required=True); ap.add_argument('--people', required=True); ap.add_argument('--out', required=True); ap.add_argument('--quick', action='store_true')
A = ap.parse_args(); sys.path.insert(0, A.people)
from sew import Field, settle, threads  # noqa: E402

GRIP = np.array([.275, 1.025, .352]); DECK = .371; SEAT = .772
SCALE = 1.72 / 1.7404
KIND = {'i1': 'i1', 'u1': 'u1', 'i2': '<i2', 'u2': '<u2', 'u4': '<u4', 'f4': '<f4'}


def pack(name):
    """public/people/pack.js in Python"""
    b = open(f'{A.packs}/{name}.kpl', 'rb').read(); n = struct.unpack('<I', b[4:8])[0]; head = json.loads(b[8:8 + n]); raw = zlib.decompress(b[8 + n:], -15); at, out = 0, {}
    for h in head['arrays']:
        t = np.dtype(KIND[h['type']]); rows = h['shape'][0]; cols = int(np.prod(h['shape'][1:])) if len(h['shape']) > 1 else 1; size = rows * cols * t.itemsize
        a = np.frombuffer(raw[at:at + size], 'u1').reshape(t.itemsize, cols, rows).transpose(2, 1, 0).tobytes(); at += size
        q = np.frombuffer(a, t).reshape(rows, cols)
        if h.get('delta'): q = np.cumsum(q.astype('i8'), 0).astype(t)
        out[h['name']] = q * h['step'] if h.get('step') else q
    return head, out


unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def spin(axis, a):
    x, y, z = unit(np.asarray(axis, float)); K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def arc(a, b):
    a, b = unit(np.asarray(a, float)), unit(np.asarray(b, float)); c = np.cross(a, b); s = np.linalg.norm(c)
    return np.eye(3) if s < 1e-9 else spin(c, np.arctan2(s, a @ b))


def smooth_normals(v, t, weld=None):
    w = t if weld is None else weld[t]; n = np.zeros((len(v) if weld is None else weld.max() + 1, 3))
    f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    for k in range(3): np.add.at(n, w[:, k], f)
    n = unit(n); return n if weld is None else n[weld]


head, B = pack('body-m'); names = head['bones'] + head['tips']; J0 = dict(zip(names, B['joint'].reshape(-1, 3) * SCALE)); parent = dict(zip(head['bones'], head['parents'])); idx = {n: i for i, n in enumerate(head['bones'])}
Bv = B['position'] * SCALE
SKIRT = ['Skirt.FL', 'Skirt.FR', 'Skirt.BL', 'Skirt.BR']


def two_bone(a, b, c, start, end, pole):
    """turn of the upper and lower bone so that c lands on end"""
    u, v = J0[b] - J0[a], J0[c] - J0[b]; l, r = np.linalg.norm(u), np.linalg.norm(v); ax = end - start; d = min(np.linalg.norm(ax), l + r - .004); ax = unit(ax)
    t = (d * d + l * l - r * r) / (2 * d); m = pole - ax * (pole @ ax); mid = unit(m) * np.sqrt(max(0, l * l - t * t)) + ax * t
    return arc(u, mid), arc(v, ax * d - mid), start + mid


def pose(k):
    """World turn and place of every joint, k = 0 standing as modelled, 1 riding."""
    R, P = {}, {}; ease = k
    lean = {'Hips': -.10, 'Abdomen': .02, 'Torso': .13, 'Chest': .22, 'Neck': .20, 'Head': .06}
    hip0 = (J0['UpperLeg.L'] + J0['UpperLeg.R']) / 2; seat = np.array([0, SEAT + .098, -.215]); lift = np.array([0, .10 * np.sin(np.pi * k), 0])
    hip = hip0 + (seat - hip0) * ease + lift
    for n in head['bones']:
        p = parent[n]
        if not p: R[n] = np.eye(3); P[n] = J0[n] + hip - hip0; continue
        if n in lean: R[n] = spin([1, 0, 0], lean[n] * ease)
        else: R[n] = R[p]
        P[n] = P[p] + R[p] @ (J0[n] - J0[p])
    # shoulders reach a little forward
    for s, i in (('L', 1), ('R', -1)):
        sh = f'Shoulder.{s}'; R[sh] = spin([0, i, 0], -.20 * ease) @ spin([0, 0, i], .03 * ease) @ R['Chest']; ua = f'UpperArm.{s}'; P[ua] = P[sh] + R[sh] @ (J0[ua] - J0[sh])
        # hand: along points forward and a little down, the back of the hand up and outwards
        w = f'Wrist.{s}'; along0 = unit(J0[f'Middle2.{s}'] - J0[w]); over0 = J0[f'Index2.{s}'] - J0[f'Pinky2.{s}']; over0 = unit(over0 - along0 * (over0 @ along0)); F0 = np.stack([along0, over0, np.cross(along0, over0)], 1)
        along = unit(np.array([i * .10, -.20, 1.])); over = np.array([-i * 1., -.06, .06]); over = unit(over - along * (over @ along)); F1 = np.stack([along, over, np.cross(along, over)], 1); T = F1 @ F0.T
        grip = GRIP * [i, 1, 1]; knuckle = T @ ((J0[f'Middle2.{s}'] + J0[f'Ring2.{s}']) / 2 - J0[w]); wrist = grip + np.array([0, .034, .012]) - knuckle  # the knuckles lie above and behind the bar
        full = np.zeros(3) + wrist; now = J0[w] + (hip - hip0); target = now + (full - now) * ease
        a, b, el = two_bone(ua, f'LowerArm.{s}', w, P[ua], target, np.array([i * .55, -1., -.25]))
        la = f'LowerArm.{s}'; P[la] = el; P[w] = target
        # share the turn of the hand between the two arm bones so that the sleeve does not wring at the wrist
        q = spin(unit(P[w] - P[la]), 0); R[ua], R[la] = a, q @ b
        turn = T @ np.linalg.inv(R[la]); ax = unit(P[w] - P[la]); tr = unit(np.cross(ax, [0, 1, 0])); h = turn @ tr; h = h - ax * (h @ ax); tw = np.arctan2(np.cross(tr, h) @ ax, tr @ h)
        R[la] = spin(ax, tw * .5 * ease) @ R[la]; u = unit(P[la] - P[ua]); R[ua] = spin(u, tw * .12 * ease) @ R[ua]
        W = T if ease == 1 else spin_part(R[la], T, ease); R[w] = W
        # fingers closed on a bar: bend angles from the straight hand, thumb round the other side (public/people/hands.js 'shaft')
        palm = np.cross(over0, along0); palm = palm if palm @ (J0[f'Thumb2.{s}'] - J0[w]) > 0 else -palm
        for f, bend, fan in (('Index', (50, 80, 40), .02), ('Middle', (54, 82, 42), 0), ('Ring', (58, 80, 42), -.01), ('Pinky', (62, 76, 40), -.03)):
            n = f'{f}1.{s}'; R[n] = W; P[n] = P[w] + W @ (J0[n] - J0[w]); t = 0; tips = [f'{f}2.{s}', f'{f}3.{s}', f'{f}4.{s}', f'finger{dict(Index=2, Middle=3, Ring=4, Pinky=5)[f]}-3.{s}']
            for j, g in enumerate(bend):
                m, q = tips[j], f'{f}{j + 1}.{s}'; t += np.radians(g); P[m] = P[q] + R[q] @ (J0[m] - J0[q])
                R[m] = W @ part_turn(arc(J0[tips[j + 1]] - J0[m], np.cos(t) * unit(along0 + over0 * fan) + np.sin(t) * palm), ease)
        q = w
        for j, d in enumerate(((.60, .52, .60), (.80, .10, .62), (.88, -.22, .42))):
            m = f'Thumb{j + 1}.{s}'; nx = J0[f'Thumb{j + 2}.{s}' if j < 2 else f'finger1-3.{s}']; P[m] = P[q] + R[q] @ (J0[m] - J0[q]); R[m] = W @ part_turn(arc(nx - J0[m], along0 * d[0] + over0 * d[1] + palm * d[2]), ease); q = m
        # legs: ankles over the deck, knees forward and apart
        ul, ll, ft = f'UpperLeg.{s}', f'LowerLeg.{s}', f'Foot.{s}'; ank = np.array([i * .178, DECK + SOLE + J0[ft][1], .062]); start = J0[ft]; via = start + (ank - start) * ease + [0, .16 * np.sin(np.pi * ease), .10 * np.sin(np.pi * ease)]
        a, b, kn = two_bone(ul, ll, ft, P[ul], via, np.array([i * (.10 + .20 * ease), .3, 1.])); R[ul], R[ll], P[ll], P[ft] = a, b, kn, via
        R[ft] = spin([0, 1, 0], i * .10 * ease) @ spin([1, 0, 0], .25 * np.sin(np.pi * ease)); toe = f'Toe.{s}'; R[toe] = R[ft]; P[toe] = P[ft] + R[ft] @ (J0[toe] - J0[ft])
    for n in SKIRT: R[n], P[n] = R['Hips'], P['Hips'] + R['Hips'] @ (J0['UpperLeg.' + n[-1]] - J0['Hips'])
    return R, P


part_turn = lambda q, k: spin_part(np.eye(3), q, k)


def spin_part(a, b, k):
    d = b @ a.T; ang = np.arccos(np.clip((np.trace(d) - 1) / 2, -1, 1))
    if ang < 1e-6: return b
    ax = np.array([d[2, 1] - d[1, 2], d[0, 2] - d[2, 0], d[1, 0] - d[0, 1]]) / (2 * np.sin(ang)); return spin(ax, ang * k) @ a


def mats(k):
    R, P = pose(k); M = np.zeros((len(idx) + 4, 3, 4))
    for n, i in [*idx.items(), *((s, len(idx) + j) for j, s in enumerate(SKIRT))]:
        o = J0['UpperLeg.' + n[-1]] if n in SKIRT else J0[n]; M[i, :, :3] = R[n]; M[i, :, 3] = P[n] - R[n] @ o
    return M


def blend(M, j, w): return np.einsum('nk,nkab->nab', w, M[j])
def move(T, v): return np.einsum('nab,nb->na', T[:, :, :3], v) + T[:, :, 3]


# ---- pieces, welded
def main_piece(t, n):
    g = connected_components(coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), (n, n)), False)[1]; return g[t[:, 0]] == np.bincount(g[t[:, 0]]).argmax()


def piece(name, largest=False):
    h, a = pack(name); g = a['weld'].ravel().astype(int); n = g.max() + 1; first = np.zeros(n, int); first[g[::-1]] = np.arange(len(g))[::-1]; used, back = np.unique(g, return_inverse=True); first = first[used]
    t = back[a['lod0'].reshape(-1, 3).astype(int)]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    t = t[main_piece(t, len(used))] if largest else t
    w = a['weights'].reshape(-1, 4)[first].astype(float); w /= w.sum(1, keepdims=True)
    return dict(name=name, v=(a['position'] * SCALE)[first], t=t, j=a['joints'].reshape(-1, 4)[first].astype(int), w=w)


shoes, trousers, jacket = piece('runners-m'), piece('chinos-m', True), piece('fleece-m', True); SOLE = -shoes['v'][:, 1].min()
bj, bw = B['joints'].reshape(-1, 4).astype(int), B['weights'].reshape(-1, 4) / 255.; bw /= bw.sum(1, keepdims=True)
n_body = head['body']; st = B['skin.from'].ravel()[B['skin.t'].reshape(-1, 3)].astype(int); st = st[(st < n_body).all(1)]
hand = np.array(['Wrist' in n or 'Index' in n or 'Middle' in n or 'Ring' in n or 'Pinky' in n or 'Thumb' in n for n in head['bones']])
handed = (hand[bj] * bw).sum(1); headed = ((bj == idx['Head']) * bw).sum(1)
STEPS = 4 if A.quick else 14; ks = [0, *(np.arange(1, STEPS + 1) / STEPS)]
Ms = [mats(k) for k in ks]
v = np.stack([move(blend(M, bj, bw), Bv) for M in Ms])


def rim_of(t):
    e = np.sort(np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); k, c = np.unique(e, axis=0, return_counts=True); return np.unique(k[c == 1])


def seat_field(F, k):
    """adds the saddle to the field once the figure is nearly down (signed distance, positive outside)"""
    if k < .8: return
    dim = F.d.shape; g = [F.lo[i] + np.arange(dim[i]) * F.h for i in range(3)]; X, Y, Z = np.meshgrid(*g, indexing='ij', sparse=True)
    top = SEAT + (np.clip(-.22 - Z, 0, .3)) * .19 - np.clip(Z + .16, 0, .3) * .10; half = .17 - np.clip(Z + .25, 0, .4) * .16
    qx, qy, qz = np.abs(X) - (half - .035), Y - (top - .035), np.abs(Z + .30) - .34
    d = np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2 + np.maximum(qz, 0) ** 2) + np.minimum(np.maximum(np.maximum(qx, qy), qz), 0) - .035
    F.d = np.minimum(F.d, d.astype('f4'))


def drape(p, solids, gap, slack, pin, tail, gravity=2.2e-5, stiff=1.):
    x = p['v'].copy(); t = p['t']; e, f = threads(x, t); r = lambda q: np.linalg.norm(p['v'][q[:, 0]] - p['v'][q[:, 1]], axis=1)
    two = f; tree = cKDTree(p['v']); pairs = tree.query_pairs(.046, output_type='ndarray'); d = r(pairs); pairs = pairs[d > .036]; nn = smooth_normals(x, t); pairs = pairs[(nn[pairs[:, 0]] * nn[pairs[:, 1]]).sum(1) > .5]
    E = np.vstack([e, two, pairs]); rest = np.r_[r(e) * slack, r(two) * slack, r(pairs) * .93 * slack]; soft = np.r_[np.full(len(e), .05), np.full(len(two), 2.5 * stiff), np.full(len(pairs), -3.5 * stiff)]
    ok = rest > 1e-5; E, rest, soft = E[ok], rest[ok], soft[ok]; o = np.random.default_rng(2).permutation(len(E)); E, rest, soft = E[o].astype(np.int64), rest[o], soft[o]
    hold = np.where(pin, -1., 0.); none = np.zeros((0, 2), np.int64); T0 = blend(Ms[0], p['j'], p['w'])
    for i in range(1, len(ks)):
        T1 = blend(Ms[i], p['j'], p['w']); D0 = np.linalg.inv(T0[:, :, :3]); base = np.einsum('nab,nb->na', D0, x - T0[:, :, 3]); x = move(T1, base); T0 = T1
        x[pin] = move(T1, p['v'])[pin]
        F = solids(i); steps = 130 if i < len(ks) - 1 else tail
        x = settle(x, E, rest, soft, none, hold, x[:, 1].copy(), np.full(len(x), gap), F.d.astype(float), F.lo, F.h, steps, 1, gravity, .30, 1)
    return x


bt = st; body_n = [smooth_normals(q, bt) for q in v]
sh = [move(blend(M, shoes['j'], shoes['w']), shoes['v']) for M in Ms]
keep_head = headed[bt].max(1) < .5  # the helmet replaces the head


def solid_body(i):  # with the shoes on
    a, t = np.vstack([v[i], sh[i]]), np.vstack([bt, shoes['t'] + len(v[i])]); F = Field(a, t, np.vstack([body_n[i], smooth_normals(sh[i], shoes['t'])]), cell=.010 if A.quick else .008, pad=.10); seat_field(F, ks[i]); return F


tv = trousers['v']
print('trousers', len(tv), flush=True); T = drape(trousers, solid_body, .004, 1.0, (tv[:, 1] > tv[:, 1].max() - .03) & (tv[:, 2] < -.02), 700)  # the belt holds at the back, the front folds under the jacket
trouser_steps = [move(blend(M, trousers['j'], trousers['w']), tv) for M in Ms]; trouser_steps[-1] = T


def solid_dressed(i):
    q = trouser_steps[i]; a = np.vstack([v[i], q]); t = np.vstack([bt, trousers['t'] + len(v[i])]); F = Field(a, t, np.vstack([body_n[i], smooth_normals(q, trousers['t'])]), cell=.010 if A.quick else .008, pad=.10); seat_field(F, ks[i]); return F


jv = jacket['v']; rim = np.zeros(len(jv), bool); rim[rim_of(jacket['t'])] = True
lower = np.isin(jacket['j'], [idx['LowerArm.L'], idx['LowerArm.R'], idx['Wrist.L'], idx['Wrist.R']]); cuff = rim & ((lower * jacket['w']).sum(1) > .6); collar = rim & (jv[:, 1] > J0['Neck'][1] - .02)
print('jacket', len(jv), 'cuff', cuff.sum(), 'collar', collar.sum(), flush=True); K = drape(jacket, solid_dressed, .005, 1.0, cuff | collar, 900, stiff=1.4)

np.savez(A.out, body=v[-1], body_t=bt, handed=handed, headed=headed, neck=((bj == idx['Neck']) * bw).sum(1), trousers=T, trousers_t=trousers['t'], trousers0=tv, jacket=K, jacket_t=jacket['t'], jacket0=jv, shoes=sh[-1], shoes_t=shoes['t'], shoes0=shoes['v'],
         head=Ms[-1][idx['Head']], head0=J0['Head'], arm=(np.isin(jacket['j'], [idx[f'{n}.{s}'] for s in 'LR' for n in ('UpperArm', 'LowerArm', 'Wrist')]) * jacket['w']).sum(1), sh0=J0['UpperArm.L'], el0=J0['LowerArm.L'], sole=SOLE)
