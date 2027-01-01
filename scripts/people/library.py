"""Build the wardrobe of KO-OP people: bodies, clothes, shoes and hair as separate packs that fit each other.

    python3 scripts/people/library.py --makehuman <MakeHuman data> --freesewing <folder with node_modules> --out <folder> [names...]

Every piece is made once on the reference body and tied to nearby body points. The game adds up body and face
changes and moves the pieces along, so any mix of face, build, clothes and hair fits without a file of its own.
"""
import argparse
import os
import sys
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
import bottoms
import cast
import cut
import face
import fabric
import figure
import garment
import block  # noqa: F401  its garments join cut.GARMENTS
import borrow
import hair
import marks
import mh
import pack
import ready
import rig
import shoes
import shoes_paint
import sit
import wear
import weave

HERE = os.path.dirname(os.path.abspath(__file__))
RIG = os.path.join(HERE, 'rig-source/f-suit-top.glb')  # its skeleton: names, order and axes of the bones
MM = 1e-3


def oct16(n):
    """Unit vectors in two bytes."""
    n = n / np.maximum(abs(n).sum(1, keepdims=True), 1e-9); x, y = n[:, 0], n[:, 1]
    fx, fy = (1 - abs(y)) * np.where(x < 0, -1, 1), (1 - abs(x)) * np.where(y < 0, -1, 1); low = n[:, 2] < 0
    return np.round(np.stack([np.where(low, fx, x), np.where(low, fy, y)], 1) * 127).astype('i1')


def tie(points, body, count=4):
    """The body points a loose point moves with."""
    d, i = cKDTree(body).query(points, count); w = 1 / (d + .008) ** 2; w /= w.sum(1, keepdims=True); q = np.floor(w * 255 + .5).astype(int); q[:, 0] += 255 - q.sum(1)
    return i.astype('u2'), q.clip(0, 255).astype('u1')


def tie_hair(points, body, ear, space=.013):
    """Like tie(), for hair: it follows the skull and never the ears, by points spread evenly over the skin. Their share
    falls to nothing where the next point takes over, so strands side by side move alike and the outline stays smooth."""
    ok = np.where(~ear)[0]; pick = []; near = cKDTree(body[ok]); free = np.ones(len(ok), bool)
    for i in range(len(ok)):
        if free[i]: pick.append(ok[i]); free[near.query_ball_point(body[ok[i]], space)] = False
    pick = np.array(pick); d, i = cKDTree(body[pick]).query(points, 5); R = d[:, 4:]; w = (np.maximum(R - d[:, :4], 0) / (R * (d[:, :4] + .004))) ** 2 + 1e-9; w /= w.sum(1, keepdims=True)
    q = np.floor(w * 255 + .5).astype(int); q[:, 0] += 255 - q.sum(1); return pick[i[:, :4]].astype('u2'), q.clip(0, 255).astype('u1')


def levels(v, t, shares, lock=False):
    """Triangle lists with fewer and fewer triangles over the same points (meshoptimizer)."""
    import subprocess, tempfile
    with tempfile.TemporaryDirectory() as d:
        v.astype('<f4').tofile(d + '/v'); t.astype('<u4').tofile(d + '/t')
        subprocess.run(['node', os.path.join(HERE, 'simplify.mjs'), d, *map(str, shares)], check=True)
        return [np.fromfile(f'{d}/{i}', '<u4').reshape(-1, 3) for i in range(len(shares))]


def tile(v, uv, t, kind):
    """How often a woven detail tile repeats per texture side."""
    e = lambda a: np.linalg.norm(a[t[:, 1]] - a[t[:, 0]], axis=1); k = e(uv) > 1e-5
    return round(float(np.median(e(v)[k] / e(uv)[k]) / weave.SIZE[kind]), 3)


class Library:
    def __init__(self, a):
        self.a = a; self.base = mh.Base(a.makehuman); self.F = {}; self.styles = hair.styles(); self.clothes = {}; os.makedirs(a.out, exist_ok=True)

    def figure(self, s):
        if s not in self.F:
            F = self.F[s] = figure.Figure(self.base, self.a.makehuman, cast.REF[s], RIG)
            F.bv, F.bt, F.bn, F.bw = F.v[:figure.BODY], F.tris['skin'][0], F.n[:figure.BODY], F.W[:figure.BODY]; F.head = F.bv[:, 1] > F.eyes[0][1] - .20
            F.shoes = shoes.pair('sneakers', F.bv, F.bt, F.bw, F.rig.names, F.rig.P)          # trouser hems are draped on these
        return self.F[s]

    def save(self, name, head, arrays):
        n = pack.pack(os.path.join(self.a.out, name + '.kpl'), head, arrays); print(f'{name}: {n / 1024:.0f} KB', flush=True)

    # ---- body
    def body(self, s):
        F = self.figure(s); r = F.rig; P = F.joints(F.raw, F.y0); A = {}; shapes = []
        i4, w4 = r.top4(F.W); eye = F.eyes; mid = np.abs(F.v[:, 0]) < .004
        nose = F.v[:figure.BODY][mid[:figure.BODY] & (F.bv[:, 1] > eye[0][1] - .06) & (F.bv[:, 1] < eye[0][1] - .02)]; nose = nose[nose[:, 2].argmax()]
        red = np.zeros(len(F.v)); red[:figure.BODY] = np.where(F.head, face.blood(F.bv, eye[0], nose, s), 0)
        ao = np.ones(len(F.v)); k = np.where(F.head)[0]; ao[k] = face.even(face.occlusion(F.v, F.n, F.bv, F.bt)[:figure.BODY] if len(k) > 9e3 else self.light(F, k), self.local(F.bt, k))
        own = F.v + F.feature(cast.FORMS['fair-' + s]); n0 = figure.BODY; balls = own[n0:n0 + len(F.proxies[0][1].vi)]; at = np.array([(balls[m].min(0) + balls[m].max(0)) / 2 for m in (balls[:, 0] > 0, balls[:, 0] < 0)]); own_n = mh.normals(own[:n0], F.bt)          # lids are measured on the face everybody starts from
        lid = face.lids(own[:n0], own_n, own[n0 + len(balls):][:len(F.proxies[1][1].vi)], at); near = (lid[:, 0] < .7) & (lid[:, 2] < .5) & (F.bn[:, 2] > 0)
        nail = marks.nails(self.base, F.raw)[:figure.BODY]; lid[nail > 0, 3] = nail[nail > 0]          # hands use the place along the eye for the nails
        red[:figure.BODY] = np.maximum(red[:figure.BODY], self.knuckles(F)); hand = np.where(F.bw[:, [i for i, n in enumerate(r.names) if n[:4] in wear.HAND]].sum(1) > .3)[0]
        shut = self.closed(r, F); ao[hand] = face.even(face.occlusion(shut[hand], mh.normals(shut, F.bt)[hand], shut, F.bt[np.isin(F.bt, hand).any(1)], reach=.035), self.local(F.bt, hand), 1)
        b = ao[:figure.BODY]; b[near] = np.maximum(b[near], .84)                    # a lid that closes comes out of its fold
        t, c, uv = F.tris['skin']; u = np.zeros((figure.BODY, 2)); u[t.reshape(-1)] = uv[c.reshape(-1)]; lid[F.head & (u[:, 0] > .74) & (u[:, 1] < .16) & (F.bv[:, 2] > eye[0][2] - .09), 2] = 1          # inside of the mouth, dark when it opens: its own corner of the texture
        A |= {'position': (F.v, 'i2', 1e-4), 'joints': i4.astype('u1'), 'weights': w4.astype('u1'), 'red': (red, 'u1', 1 / 255), 'shade': (ao.clip(0, 1), 'u1', 1 / 255), 'joint': (P, 'i2', 1e-4),
              'lid': (lid, 'u1', 1 / 255)}
        for n, (t, tu, uv) in F.tris.items(): _, q, tt, vi, _ = mh.weld(F.v, uv, t, tu); A |= {f'{n}.t': tt.astype('u2'), f'{n}.from': vi.astype('u2'), f'{n}.uv': (np.stack([q[:, 0], 1 - q[:, 1]], 1).clip(0, 1), 'u2', 1 / 65535)}
        heads = cast.HEADS[s]; own = F.feature(cast.FORMS['fair-' + s]); looks = [own] + [own + F.feature(cast.FORMS[k]) for k in heads[1:]]
        for k, f in cast.SHAPES.items(): d, j = F.change(f(F.ref)); d = F.cover(d, looks) if k in ('old', 'mid', 'child', 'teen') else d; shapes.append(k); A |= {f'shape.{k}': (d, 'i2', 1e-4), f'shape.{k}.joint': (j, 'i2', 1e-4)}
        head = dict(kind='body', sex=s, bones=r.names, parents=[r.par[n] or '' for n in r.names], rest=[[round(float(x), 6) for x in rig.m2q(r.R0[n])] for n in r.names], tips=F.tips(), aim=rig.AIM, body=figure.BODY, **{n: len(p.vi) for n, p in F.proxies if n != 'eyes'}, eyes=eye.round(4).tolist(), shapes=shapes,
                    tile=tile(F.v, F.tris['skin'][2][self.first(F)], F.bt[F.head[F.bt].all(1)], 'pores'))
        self.save(f'body-{s}', head, A)

    @staticmethod
    def closed(r, F):
        """The body with fingers at rest, as they are most of the day: that is when they shade each other."""
        R = {k: (r.R[r.par[k]].T @ r.R[k]) if r.par[k] else r.R[k] for k in r.names}; return r.skin(F.bv, F.bw, r.pose(rig.relax(r, R, curl=(8, 20, 9))))

    @staticmethod
    def knuckles(F):
        """More blood shows over the finger joints and in the finger tips."""
        P = F.rig.P; out = np.zeros(len(F.bv))
        for s in 'LR':
            for f in ('Index', 'Middle', 'Ring', 'Pinky'):
                for j, a, r in ((2, .30, .010), (3, .42, .008), (4, .30, .007)): out = np.maximum(out, a * np.exp(-(np.linalg.norm(F.bv - P[f'{f}{j}.{s}'], axis=1) / r) ** 4))
        return out

    def first(self, F):
        """One texture corner per body point."""
        t, c, _ = F.tris['skin']; o = np.zeros(len(F.v), int); o[t.reshape(-1)] = c.reshape(-1); return o

    @staticmethod
    def local(t, ids):
        m = np.full(t.max() + 1, -1); m[ids] = np.arange(len(ids)); q = m[t]; return q[(q >= 0).all(1)]

    def light(self, F, ids, v=None, t=None, reach=.16):
        """How open the sky is above some body points, seen from the body itself plus an optional piece worn over it."""
        near = F.bt[F.head[F.bt].any(1)] if reach == .16 else F.bt; over, tris = F.bv, near
        if v is not None: over, tris = np.vstack([F.bv, v]), np.vstack([near, t + len(F.bv)])
        return face.occlusion(F.v[ids], F.n[ids], over, tris)

    # ---- features and expressions, shared
    def faces(self):
        F = self.figure('f'); A, names = {}, {}
        for group, items in (('feature', cast.FEATURES), ('form', cast.FORMS), ('expression', cast.EXPRESSIONS)):
            names[group] = list(items)
            for k, d in items.items():
                for sign, one in (('+', d), ('-', {q: -x for q, x in d.items()})) if group == 'feature' else (('', d),):
                    x = (self.figure('m') if k == 'fair-m' or k in cast.HEADS['m'] else F).feature(one, group == 'expression'); i = np.where(abs(x).max(1) > 2e-5)[0]; A |= {f'{group}.{k}{sign}.i': i.astype('u2'), f'{group}.{k}{sign}': (x[i], 'i2', 5e-5)}
        self.save('faces', dict(kind='faces', **names), A)

    # ---- clothes
    def worn(self, s, name):
        """Drape a piece together with what belongs under it."""
        F = self.figure(s); g = cast.garment(name)
        if 'ready' in g: return g, ready.make(F, g['ready'], self.a.ready, [self.worn(s, k)[1] for k in g.get('over', [])], g.get('cage') and self.worn(s, g['cage'])[1], **g.get('fit', {}))
        if g['kind'] == 'skin': return g, bottoms.second_skin(F, **g['sew'].get(s, {}))
        stack = [cast.WARDROBE[k] | {'name': k} for k in (g.get('over', []) if isinstance(g.get('over', []), list) else g['over'][s])] + [g | {'name': name}]
        sh = F.shoes; key = (s, tuple(x['name'] for x in stack))
        if key not in self.clothes:
            self.clothes[key] = wear.dress(wear.stand(F.rig, F.bv, F.bt, F.bw), self.a.freesewing, [(x['name'], x['kind'], x['sew'].get(s, x['sew'].get('any', {}))) for x in stack], shoes=[(sh['v'], sh['solid'], sh['W'])], store=self.a.store)
        return g, self.clothes[key][name]

    def piece(self, s, name, g, q, trousers=False, extra=None):
        """Save one sewn piece: shape, folds, weights, what it hides and how it shades the skin beside it."""
        F = self.figure(s); q = q if 'sheets' in q else fabric.lay_out(q); q['n'] = garment.normals(q['v'], q['t']); tex = f'{self.a.out}/{name}-{s}'
        fx = (ready.paint if 'ready' in g else shoes_paint.leather if g['paint'] == 'leather' else getattr(fabric, g['paint']))(q, tex, **g.get('look', {}))
        slack = None
        if g.get('kind') in wear.ROUND: W, slack = bottoms.hang(q, F, .034 if g.get('over') else .014)
        else: W = self.skirt(q, F) if g.get('kind') in wear.SKIRTED else q['W']
        if g.get('kind') == 'work-vest': W = self.off_arms(q, F, W)
        i4, w4 = F.rig.top4(W); ti, tw = tie(q.get('near', q['v']), F.bv); one = dict(v=q['v'], t=[q['t']], W=q['W'])
        sat, seen = {}, {}
        short = bool(next(iter((g.get('sew') or {'': {}}).values()), {}).get('crop')) and g.get('kind') == 'trousers'
        if q.get('cage'):
            c = q['cage']; c4, cw = F.rig.top4(bottoms.hang(c, F, .014)[0]); knees = g.get('knees', .10); skirt_ = True; sat, seen = sit.follow(q, i4, w4, c, dict(rig=F.rig, poses=sit.drape(F, c, c4, cw, ['sit', 'crossL'], knees, .006)[1]))
        elif short or g.get('kind') in wear.SKIRTED: skirt_ = g['kind'] in wear.ROUND; sat, seen = sit.drape(F, q, i4, w4, ['sit', 'crossL'] if skirt_ else list(sit.POSES), g.get('knees', .10) if skirt_ else None, g.get('room', .006 if skirt_ or short else .013), .14 if g['kind'] == 'dress' else None if skirt_ or short else .22)
        hide, out = garment.covered(F.bv, F.bn, [one], edge=.04); names, P = F.rig.names, F.rig.P
        if q.get('hide') is not None: hide, out = q['hide'].copy(), out & False                               # a shoe knows what is inside it
        elif not g.get('bare'): hide |= garment.dressed(F.bv, F.bw, names, P, [] if trousers else [one], [one] if trousers else [])
        near = np.zeros(len(F.bv), bool); deep = near; shown = near.copy()
        if not trousers and g['paint'] != 'leather':                    # skin near an open edge stays: one can look into a neckline or a cuff
            rim = q['v'][sit.rim(q)]; rim = rim[rim[:, 1] > P['UpperLeg.L'][1] + .08]; d = cKDTree(rim).query(F.bv)[0]; near = (d < .05) | self.neck(F, rim); hide &= ~near; out &= ~near; deep = (d < np.where(garment.along(F.bv, P, F.bw, names) > .5, .010, .022)) | self.opening(F, rim)
            if 'collar' in q['panels'] and g.get('kind') in ('blazer', 'coat'): d = cKDTree(q['v'][q['at']['collar']:][:len(q['panels']['collar'].p)][q['panels']['collar'].edge['base']]).query(F.bv)[0]; near |= d < .05; deep |= (d < .045) & (F.bv[:, 2] > P['Neck'][2] - .02); hide &= ~near; out &= ~near          # one looks in behind a lapel
        if g.get('kind') in wear.ROUND: hide |= (F.bw[:, [i for i, n in enumerate(names) if 'Leg' in n]].sum(1) > .5) & (F.bv[:, 1] > np.quantile(q['v'][:, 1], .02) + .008)          # legs never show through a skirt
        for o in seen.values() if g.get('kind') not in wear.ROUND or np.quantile(q['v'][:, 1], .02) > .16 else ():      # and only what stays covered when the person sits down
            low = F.bw[:, [i for i, n in enumerate(names) if 'Leg' in n]].sum(1) > .5; shin = (F.bw[:, [i for i, n in enumerate(names) if n[:4] in ('Lowe', 'Foot', 'Toe.') and 'Arm' not in n]].sum(1) > .5) & (np.quantile(q['v'][:, 1], .02) > .16); k = shin | ~garment.covered(o['body'], o['normal'], [dict(v=o['v'], t=[q['t']])], edge=.05 if skirt_ else .12 if short else .03)[0] & low; hide &= ~k; shown |= k
        face_ = F.bw[:, names.index('Head')] > .4; hide &= ~face_; out &= ~face_
        d = cKDTree(q['v']).query(F.bv)[0]; k = np.where((d < .10) & ~hide)[0]; shade = np.ones(len(F.bv))
        if len(k): shade[k] = (self.light(F, k, q['v'], q['t'], 1) / np.maximum(self.light(F, k, None, None, 1), .05)).clip(0, 1)
        thin = np.zeros(len(q['v']), bool); [thin.__setitem__(slice(q['at'][n], q['at'][n] + len(p.p)), True) for n, p in q['panels'].items() if n.startswith('strap')]; under, _ = garment.covered(F.bv, F.bn, [one | dict(t=[q['t'][~thin[q['t'][:, 0]]]])], edge=.012); under = (under | hide) & ~deep          # cloth below this piece may be cut closer to its edge than skin
        if not trousers and g['paint'] != 'leather':                    # whatever a top hangs over, down to its hem
            loose = wear.arms(q); [loose.__setitem__(slice(q['at'][n], q['at'][n] + len(p.p)), True) for n, p in q['panels'].items() if n.startswith(('tail', 'loop', 'strap'))]; hem = np.quantile(q['v'][~loose, 1], .02) + .012; trunk = garment.along(F.bv, P, F.bw, names) < .02; neck = rim[(abs(rim[:, 0]) < .12) & (rim[:, 1] > P['Abdomen'][1])][:, 1].min(initial=9); under |= trunk & (F.bv[:, 1] > hem) & (F.bv[:, 1] < max(P['Abdomen'][1], neck - .025 if neck < 9 else 0)); under &= ~(trunk & (F.bv[:, 1] <= hem))          # but nothing below the hem
        if g.get('kind') == 'skin': under[:] = False                    # socks and boots go over tights
        under &= ~shown
        if not trousers and g['paint'] != 'leather' and 'sleeveL' not in q['panels'] and not q.get('sleeves'): k = garment.along(F.bv, P, F.bw, names) >= .02; hide &= ~k; under &= ~k          # arms of a sleeveless piece
        if g.get('kind') == 'apron': k = (F.bv[:, 2] > P['Chest'][2] - .02) & (F.bn[:, 2] > .1) & ~shown; hide = hide & False; under = garment.covered(F.bv, F.bn, [one], edge=.035)[0] & k          # open behind: only what lies right under it
        if g.get('kind') == 'work-vest': r = rim[(abs(rim[:, 0]) > .13) & (rim[:, 1] > P['Abdomen'][1])]; k = (F.bv[:, 1] < r[:, 1].min() - .05) | (abs(F.bv[:, 0]) < .10); under &= k; hide &= k; near &= k          # one looks into its armholes: the shirt goes on in there
        lods = [q['t']] + levels(q['v'], q['t'], (.35, .1))
        A = {'position': (q['v'], 'i2', 1e-4), 'joints': i4.astype('u1'), 'weights': w4.astype('u1'), 'tie': ti, 'tieWeight': tw, 'uv': (np.stack([q['uv'][:, 0], q['uv'][:, 1]], 1), 'u2', 1 / 65535), 'weld': q['weld'].astype('u2' if len(q['v']) < 65536 else 'u4'),
             'fold': (q['c'].clip(0, 1.27), 'u1', .005), 'hides': (hide + 2 * out + 4 * under + 8 * near).astype('u1'), 'shade': (shade, 'u1', 1 / 255)}
        A |= {k: (d, 'i2', 5e-4) for k, d in sat.items()} | {k + '.n': oct16(seen[k]['turn']) for k in sat}
        if under.any() and g['paint'] != 'leather' and g.get('kind') != 'skin': A['tuck'] = (hair.smooth(-cKDTree(F.bv[under]).query(F.bv)[0], -.055, -.012), 'u1', 1 / 255)          # how much looser cloth below is pressed to the body here
        if g.get('kind') == 'apron': band = np.concatenate([q['v'][q['at'][f'band{i}']:][:len(q['panels'][f'band{i}'].p)] for i in range(4)]); A['tuck'] = (np.maximum(A['tuck'][0], hair.smooth(-cKDTree(band).query(F.bv)[0], -.09, -.04)), 'u1', 1 / 255)          # the tie draws a shirt in all around
        if g.get('kind') == 'work-vest': A['tuck'] = (np.maximum(A['tuck'][0], hair.smooth(-cKDTree(q['v']).query(F.bv)[0], -.095, -.060) * (garment.along(F.bv, P, F.bw, names) < .03) * (1 - hair.smooth(F.bv[:, 1], P['Neck'][1] - .05, P['Neck'][1]))), 'u1', 1 / 255)          # it lies on a padded jacket and presses it down, over the shoulders too, but not the collar
        if g.get('kind') == 'coat': y = np.quantile(q['v'][:, 1], .02); k = F.bw[:, [i for i, n in enumerate(names) if 'Leg' in n]].sum(1) > .5; A['tuck'] = (np.maximum(A['tuck'][0], .8 * k * hair.smooth(F.bv[:, 1], y + .02, y + .14)), 'u1', 1 / 255)          # and so do close-cut ones, or they come through its lap
        if g.get('kind') == 'robe': y = P['LowerLeg.L'][1]; k = F.bw[:, [i for i, n in enumerate(names) if 'Leg' in n]].sum(1) > .5; A['tuck'] = (np.maximum(A['tuck'][0], k) * hair.smooth(F.bv[:, 1], y - .34, y - .08), 'u1', 1 / 255)          # wide trousers lie close to the leg over the knee and get their width back below it
        A |= {f'lod{i}': t.astype('u2' if len(q['v']) < 65536 else 'u4') for i, t in enumerate(lods)}
        self.save(f'{name}-{s}', dict(kind='piece', name=name, sex=s, layer=g.get('layer', 0), lods=len(lods), skirt=int(g.get('kind') in wear.SKIRTED), **({'loose': 1} if g.get('loose') else {}), **({'legs': 1} if g.get('kind') in ('coat', 'robe') else {}), **({} if slack is None else {'slack': round(slack, 3)}), fx=fx | {'tile': tile(q['v'], q['uv'], q['t'], fx['weave'])}, **({'poses': {k: o['at'] for k, o in seen.items()}, 'knees': g.get('knees', .10) if g['kind'] in wear.ROUND else None} if seen else {}), **(extra or {})), A)
        for part in ('c', 'n'):
            im = Image.open(f'{tex}-{part}.png').convert('RGB')
            im.resize((1024,) * 2, 3).save(f'{tex}-{part}.webp', quality=88 if part == 'c' else 92, method=4)
            if os.path.getsize(f'{tex}-{part}.webp') > 3e5: im.resize((1024,) * 2, 3).save(f'{tex}-{part}.webp', quality=78, method=4)          # pile and mesh are all noise, which hides the loss
            os.remove(f'{tex}-{part}.png')

    @staticmethod
    def neck(F, rim):
        """Skin inside a wide neckline."""
        P = F.rig.P; c = P['Neck'][[0, 2]]; r = rim[(rim[:, 1] > P['Chest'][1]) & (np.linalg.norm(rim[:, [0, 2]] - c, axis=1) < .15) & (abs(rim[:, 0]) < .125)]
        if len(r) < 9: return np.zeros(len(F.bv), bool)
        turn = lambda v: np.arctan2(v[:, 0] - c[0], v[:, 2] - c[1]); a = np.linspace(-np.pi, np.pi, 25); k = turn(r); low = [r[np.abs((k - x + np.pi) % (2 * np.pi) - np.pi) < .3][:, 1].min(initial=9) for x in a]
        return (F.bv[:, 1] > np.interp(turn(F.bv), a, low) - .01) & (np.linalg.norm(F.bv[:, [0, 2]] - c, axis=1) < .13)

    @staticmethod
    def opening(F, rim, room=.03):
        """What one sees of the layer below between the two edges of an open front."""
        P = F.rig.P; r = rim[(rim[:, 2] > P['Chest'][2]) & (abs(rim[:, 0]) < .16) & (rim[:, 1] > P['Abdomen'][1])]
        if not len(r): return np.zeros(len(F.bv), bool)
        y = np.arange(r[:, 1].min(), r[:, 1].max(), .01); wide = [abs(r[abs(r[:, 1] - a) < .015][:, 0]).max(initial=0) for a in y]
        return (F.bv[:, 2] > P['Chest'][2]) & (F.bv[:, 1] > y[0]) & (abs(F.bv[:, 0]) < np.interp(F.bv[:, 1], y, wide) + room)

    @staticmethod
    def off_arms(q, F, W, hang=.21):
        """A sleeveless vest stays on the trunk when an arm goes up: the sleeve moves out through its armhole. It was draped around
        arms held out, so its sides are first laid in to where they are beside a hanging arm (hang: its angle to the side)."""
        names, P = F.rig.names, F.rig.P; W = W.copy(); v = q['v'].copy()
        for s, g in (('L', 1), ('R', -1)):
            arm = [i for i, n in enumerate(names) if n.endswith(f'.{s}') and not n.startswith(('Shoulder', 'UpperLeg', 'LowerLeg', 'Foot', 'Toe'))]; arm.sort(key=lambda i: names[i] != f'UpperArm.{s}'); c = P[f'UpperArm.{s}']; k = W[:, arm].sum(1); up = hair.smooth(v[:, 1], c[1] - .05, c[1] + .02); low = k * (1 - up)
            d = P[f'LowerArm.{s}'] - c; a = -g * (np.arctan2(g * d[0], -d[1]) - hang); x, y = (v[:, :2] - c[:2]).T
            v[:, 0] += low * (x * np.cos(a) - y * np.sin(a) - x); v[:, 1] += low * (x * np.sin(a) + y * np.cos(a) - y)
            trunk = F.bv[(garment.along(F.bv, P, F.bw, names) < .02) & (F.bv[:, 1] > P['Hips'][1])]; y = np.arange(P['Hips'][1], c[1] + .06, .02); wide = np.array([np.quantile(g * trunk[abs(trunk[:, 1] - h) < .02][:, 0], .99) for h in y])
            over = g * v[:, 0] - np.interp(v[:, 1], y, wide) - .035; v[:, 0] -= g * np.maximum(over, 0) * .85 * hair.smooth(v[:, 1], c[1] - .30, c[1] - .18) * (1 - up)          # no loose corner stands out at the armpit
            W[:, arm] = 0; W[:, arm[0]] = k * up * .2; W[:, names.index(f'Shoulder.{s}')] += k * .8; W[:, names.index('Chest')] += low * .2 + W[:, names.index(f'Shoulder.{s}')] * (1 - up); W[:, names.index(f'Shoulder.{s}')] *= up
        c = P['UpperArm.L'][1]; k = np.bincount(q['weld'], hair.smooth(v[:, 1], c - .30, c - .20) * (1 - hair.smooth(v[:, 1], c - .04, c + .02)) * hair.smooth(abs(v[:, 0]), .09, .13)) / np.bincount(q['weld']); e = q['weld'][np.vstack([q['t'][:, [0, 1]], q['t'][:, [1, 2]], q['t'][:, [2, 0]]])]; n = len(k); x = np.zeros((n, 3)); x[q['weld']] = v; e = np.vstack([e, e[:, ::-1]]); near = np.bincount(e[:, 0], minlength=n).clip(1)
        for _ in range(24): x += k[:, None] * .6 * (np.stack([np.bincount(e[:, 0], x[e[:, 1], i], n) for i in range(3)], 1) / near[:, None] - x)          # the crumpled cloth under the arm falls smooth
        v = v + (x[q['weld']] - v) * k[q['weld']].clip(0, 1)[:, None]; q['v'] = v; q['n'] = garment.normals(v, q['t']); return W

    @staticmethod
    def skirt(q, F):
        """Cloth around both legs hangs on four helper bones after the real ones (front and back, left and right). The game
        turns the front ones with whichever leg is ahead and the back ones with the leg behind."""
        names = F.rig.names; legs = [names.index(f'{k}.{s}') for k in ('UpperLeg', 'LowerLeg', 'Foot', 'Toe') for s in 'LR']; W = np.hstack([q['W'], np.zeros((len(q['v']), 4))])
        k = W[:, legs].sum(1); W[:, legs] = 0; z = hair.smooth(q['v'][:, 2], F.rig.P['UpperLeg.L'][2] - .07, F.rig.P['UpperLeg.L'][2] + .07); x = hair.smooth(q['v'][:, 0], -.09, .09); n = len(names)
        for i, share in enumerate((z * x, z * (1 - x), (1 - z) * x, (1 - z) * (1 - x))): W[:, n + i] = k * share
        return W

    def clothing(self, s, name):
        if name in cast.SHOES: F = self.figure(s); g = cast.SHOES[name]; return self.piece(s, name, g, ready.shoes(F, g['ready'][s], self.a.ready) if 'ready' in g else shoes.pair(name, F.bv, F.bt, F.bw, F.rig.names, F.rig.P))
        g, q = self.worn(s, name); self.piece(s, name, g, dict(q), g['kind'] in ('trousers', 'skin', 'skirt', 'chima'))

    # ---- hair
    @staticmethod
    def ears(v, eye):
        x, y = abs(v[:, 0]), v[:, 1] - eye - .018; return (x > .070) & (y < .012) & (y > -.095)

    def hair(self, s, style):
        """Hair grows on a dressed body with the arms down, so it falls over the shoulders of a jacket."""
        F = self.figure(s); G = self.figure('m' if s == 'f' else 'f'); st = self.styles[style]; b = wear.stand(F.rig, F.bv, F.bt, F.bw, arm=9, leg=3); _, q = self.worn(s, 'puffer'); top = F.eyes[0][1]
        gv = F.rig.skin(q['v'], q['W'], b['M']); k = gv[:, 1] > top - .55
        hv, hn = b['v'][F.head].copy(), b['n'][F.head].copy()
        if st.get('tight'):          # hair that is combed back lies on the skull behind the ears: they are pressed flat, to the level of the skin around them
            for m in (1, -1):
                ear = self.ears(hv, top) & (hv[:, 0] * m > 0); ring = ~ear & (hv[:, 0] * m > .052)
                d, i = cKDTree(hv[ring][:, 1:]).query(hv[ear][:, 1:], 12); w = 1 / (d + .002) ** 2; w /= w.sum(1, keepdims=True); hv[ear, 0] = (hv[ring][i, 0] * w).sum(1) + m * .003; hn[ear] = hair.unit((hn[ring][i] * w[..., None]).sum(1) + [m, 0, 0])
        solid = [(hv, hn), (gv[k], garment.normals(gv, q['t'])[k])]
        H = hair.Head(b['v'], F.bt[F.head[F.bt].all(1)], b['n'], top, *map(np.vstack, zip(*solid)), store=self.a.store)
        if 'lent' in st: H.lent = borrow.Borrowed(os.path.join(self.a.hair, st['lent'])); H.lent_v = (H.lent.fit(F.raw) - [0, F.y0, 0]) * .1
        v, n, uv, t, tan, depth, soft, sway = hair.grow(H, st, seed=5)
        W = np.zeros((len(v), len(F.rig.names))); up = hair.smooth(v[:, 1], top - .20, top - .06); ix = F.rig.names.index; W[:, ix('Head')] = up; W[:, ix('Chest')] = 1 - up
        d, i = cKDTree(gv).query(v, 6); w = 1 / (d + .01) ** 2; w /= w.sum(1, keepdims=True); on = hair.smooth(-d[:, 0], -.05, -.015) * (1 - up) * .85        # where hair lies on the shoulder it moves with the shoulder
        W = W * (1 - on)[:, None] + np.einsum('nk,nkj->nj', w, q['W'][i]) * on[:, None]; bind = wear.unpose(b, v, W); turn = lambda d_: self.turned(b, v, d_, W, bind)
        i4, w4 = F.rig.top4(W); ti, tw = tie_hair(bind, F.bv[F.head], self.ears(F.bv[F.head], top)); ti = np.where(F.head)[0][ti].astype('u2'); line = st.get('hairline') or (hair.LINE_M if st.get('line') == 'm' else hair.LINE_F)
        flat = hair.Head(F.bv, F.bt[:1], F.bn, top, F.bv[:4], F.bn[:4]); flat.c = H.c; scalp = np.where(F.bv[:, 1] > top - .12, flat.scalp(F.bv, line, 8 if st.get('tight') else 6, 4 if st.get('tight') else 1 if st.get('line') == 'm' else 4, 2.6 if st.get('tight') else None), 0); scalp = scalp * hair.Head.fade(*flat.angles(F.bv), line) if st.get('fade') else scalp; scalp[(abs(F.bv[:, 0]) > (.083 if s == 'm' else .077) - .004) & (F.bv[:, 1] < H.c[1] + .004)] = 0          # not the ears
        ids = np.where(F.head)[0]; shade = np.ones(len(F.bv)); shade[ids] = (self.light(F, ids, bind, t[::3]) / np.maximum(self.light(F, ids), .05)).clip(0, 1); shade[ids] = face.even(shade[ids], self.local(F.bt, ids), 1)
        if 'cover' in st: shade = 1 - (1 - shade) * (.2 + .8 * scalp)          # a few hairs left on top let the light through
        A = {'position': (bind, 'i2', 1e-4), 'normal': oct16(turn(n)), 'tangent': oct16(turn(tan)), 'joints': i4.astype('u1'), 'weights': w4.astype('u1'), 'tie': ti, 'tieWeight': tw, 'uv': (np.stack([uv[:, 0], uv[:, 1]], 1).clip(0, 1), 'u1', 1 / 255), 'depth': (np.c_[depth, 1 - up], 'u1', 1 / 255),
             'sway': (sway * (1 - on * .8), 'u1', 1 / 255), 'scalp': (scalp, 'u1', 1 / 255), 'shade': (shade, 'u1', 1 / 255), 'lod0': t.astype('u2' if len(v) < 65536 else 'u4'), 'swapAt': np.where(F.head)[0].astype('u2'), 'swap': ((G.bv - F.bv)[F.head], 'i2', 1e-4),          # the way to the same points of the other body, so either sex can wear it
             'soft': soft.astype('u2' if len(v) < 65536 else 'u4')}
        self.save(f'hair-{style}', dict(kind='hair', name=style, sex=s, lods=1), A)

    @staticmethod
    def turned(b, v, d, W, bind):
        e = wear.unpose(b, v + d * 1e-3, W) - bind; return e / np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-12)


def main():
    p = argparse.ArgumentParser(); p.add_argument('--makehuman', required=True); p.add_argument('--freesewing', required=True); p.add_argument('--out', required=True); p.add_argument('--hair', help='folder with the borrowed MakeHuman hair, see HAIR-CREDITS.md'); p.add_argument('--store'); p.add_argument('--ready', default=os.path.expanduser('~/.cache/koop-ready'), help='where ready-made garments are kept once downloaded'); p.add_argument('names', nargs='*')
    a = p.parse_args(); L = Library(a)
    todo = a.names or ['faces', 'shared'] + [f'body-{s}' for s in 'fm'] + [f'{n}-{s}' for s in 'fm' for n in [*cast.SHOES, *cast.WARDROBE] if n[0] != '_' and n not in cast.PATTERNS] + [f'hair-{h}' for s in 'fm' for h in cast.HAIR[s]]
    for n in todo:
        if n == 'faces': L.faces()
        elif n in ('shared', 'skins'):
            T = f'{a.makehuman}/skins/textures/'
            for s in 'fm': k = 'female' if s == 'f' else 'male'; face.skins(f'{T}young_lightskinned_{k}_diffuse3.png', f'{T}old_lightskinned_{k}_diffuse.png', a.out, s)
            if n == 'skins': continue          # the quick part, while working on skin
            t, c = hair.strand_atlas(); Image.fromarray(np.dstack([t * 255] * 3 + [c * 255]).clip(0, 255).astype('u1'), 'RGBA').save(f'{a.out}/strand.webp', quality=90, method=4, exact=True)          # exact keeps the tone between strands, or small copies get dark rims
            marks.sheet(L.figure('m'), L.base, a.out); face.hairs(a.out); face.eye(f'{a.makehuman}/eyes/materials/brown_eye.png', f'{a.out}/eye.webp')
            for k in weave.SIZE: Image.fromarray(weave.texture(k)).save(f'{a.out}/weave-{k}.webp', quality=90)
        elif n == 'marks': marks.sheet(L.figure('m'), L.base, a.out)
        elif n[:5] == 'body-': L.body(n[5:])
        elif n[:5] == 'hair-': k = n[5:]; L.hair(next(s for s in 'fm' if k in cast.HAIR[s]), k)
        else: k, s = n.rsplit('-', 1); L.clothing(s, k)


if __name__ == '__main__': main()
