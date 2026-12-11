"""
scripts/blender/gen_citywall.py, Blender 4.x 헤드리스 한양도성 성곽 구간 생성기 (MIT License)

입력: build/citywall/<id>.json (scripts/palaces/prepare_citywall.py, Overture city_wall 선 + DEM)
출력: public/models/heroes/<id>.glb + build/citywall/<id>.meta.json (충돌, 원거리 실루엣)

성곽 문법 (치수 추정, 실측 아님): 지형을 따라가는 성벽 몸체(높이 5 m, 폭 2.4 m), 바깥 면 성돌 켜,
윗면 박석 길, 바깥쪽 여장(낮은 띠 + 타 단위 3 m마다 0.4 m 타구 틈, 총안 대신 단순 틈).
재질 1종 (그리기 1회): 성돌 반복 텍스처(256 px, 2 m) x 정점색. gen_palaces.py의 누적기와 프레임을 재사용.
사용: python(bpy 모듈) scripts/blender/gen_citywall.py [id ...]
"""
import json
import math
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import gen_palaces as gp  # noqa: E402
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'palaces'))
from walls import W  # noqa: E402  WALL=hwaseong: 수원 화성

ROOT = gp.ROOT
BUILD = os.path.join(ROOT, W['build'])
OUT = gp.OUT
H, T, PH, UNIT, GAP = 5.0, 2.4, 1.35, 3.0, 0.4
C_FACE, C_TOP, C_PARA, C_CAP = 0xd8d2c4, 0xc4bcae, 0xd2ccbe, 0xa59e92


def make_stone():
    """성돌 켜: 256 px = 2 m, 켜 높이 0.5 m (4켜), 돌 길이 0.6~1.2 m, 이음 줄눈."""
    S = 256
    rng = np.random.default_rng(11)
    a = np.ones((S, S, 4), np.float32)
    base = np.zeros((S, S), np.float32)
    course = S // 4
    for c in range(4):
        y0, y1 = c * course, (c + 1) * course
        x = int(rng.integers(0, 60))
        while x < S + 160:
            w = int(rng.integers(76, 154))
            tone = 0.80 + 0.16 * rng.random()
            xs = np.arange(x, x + w) % S
            base[y0:y1, xs] = tone
            base[y0:y1, x % S] *= 0.55          # 세로 줄눈
            x += w
        base[y0:y0 + 2, :] *= 0.5               # 가로 줄눈
    base *= 1 + 0.10 * (rng.random((S, S)) - 0.5)
    for k, t in enumerate((1.0, 0.985, 0.95)):
        a[:, :, k] = np.clip(base * t, 0, 1)
    return a


def wall(data):
    pts = gp.simplify3([tuple(p) for p in data['pts']], 0.3)
    side = data['out']
    acc = gp.Acc()
    gp.ATL = acc
    uv = lambda u, v: (u / 2.0, v / 2.0)
    ytop = 0
    for i in range(len(pts) - 1):
        (x0, z0, g0), (x1, z1, g1) = pts[i], pts[i + 1]
        L = math.hypot(x1 - x0, z1 - z0)
        if L < 0.2: continue
        a = math.atan2(z1 - z0, x1 - x0)
        F = gp.Frame((x0 + x1) / 2, (z0 + z1) / 2, a)
        hl = L / 2 + 0.35

        def wp(u, y, v):
            g = g0 + (g1 - g0) * min(1, max(0, (u + L / 2) / L))
            return F.p(u, g + y, v)
        vo, vi = side * T / 2, -side * T / 2
        # 몸체 두 면
        for v, sg in ((vo, side), (vi, -side)):
            acc.poly([wp(-hl, -1.5, v), wp(hl, -1.5, v), wp(hl, H, v), wp(-hl, H, v)], C_FACE,
                     [uv(0, 0), uv(2 * hl, 0), uv(2 * hl, H + 1.5), uv(0, H + 1.5)], F.d(0, sg))
        # 윗면 박석 길
        acc.poly([wp(-hl, H, vi), wp(hl, H, vi), wp(hl, H, vo), wp(-hl, H, vo)], C_TOP,
                 [uv(0, 0), uv(2 * hl, 0), uv(2 * hl, T), uv(0, T)], (0, 1, 0))
        # 여장 띠 (바깥 끝 0.6 m 폭, 0.55 m 높이) + 타 단위
        vp = vo - side * 0.6
        for v, sg in ((vo, side), (vp, -side)):
            acc.poly([wp(-hl, H, v), wp(hl, H, v), wp(hl, H + 0.55, v), wp(-hl, H + 0.55, v)], C_PARA,
                     [uv(0, 0), uv(2 * hl, 0), uv(2 * hl, 0.55), uv(0, 0.55)], F.d(0, sg))
        acc.poly([wp(-hl, H + 0.55, vp), wp(hl, H + 0.55, vp), wp(hl, H + 0.55, vo), wp(-hl, H + 0.55, vo)], C_CAP, None, (0, 1, 0))
        n = max(1, round(L / UNIT))
        for k in range(n):
            u0 = -L / 2 + L * k / n + GAP / 2
            u1 = -L / 2 + L * (k + 1) / n - GAP / 2
            if u1 - u0 < 0.5: continue
            for v, sg in ((vo, side), (vp, -side)):
                acc.poly([wp(u0, H + 0.55, v), wp(u1, H + 0.55, v), wp(u1, H + PH, v), wp(u0, H + PH, v)], C_PARA,
                         [uv(u0, 0.55), uv(u1, 0.55), uv(u1, PH), uv(u0, PH)], F.d(0, sg))
            for u, sg in ((u0, -1), (u1, 1)):
                acc.poly([wp(u, H + 0.55, vp), wp(u, H + 0.55, vo), wp(u, H + PH, vo), wp(u, H + PH, vp)], C_PARA, None, F.d(sg, 0))
            acc.poly([wp(u0, H + PH, vp), wp(u1, H + PH, vp), wp(u1, H + PH + 0.08, (vp + vo) / 2), wp(u0, H + PH + 0.08, (vp + vo) / 2)], C_CAP, None, F.d(0, -side * 0.3))
            acc.poly([wp(u0, H + PH + 0.08, (vp + vo) / 2), wp(u1, H + PH + 0.08, (vp + vo) / 2), wp(u1, H + PH, vo), wp(u0, H + PH, vo)], C_CAP, None, F.d(0, side * 0.3))
        ytop = max(ytop, g0 + H + PH, g1 + H + PH)
    # 충돌 (곧은 구간 묶음) + 원거리 실루엣
    coll, far = [], []
    i0 = 0
    while i0 < len(pts) - 1:
        i1 = i0 + 1
        a0 = math.atan2(pts[i1][1] - pts[i0][1], pts[i1][0] - pts[i0][0])
        while i1 + 1 < len(pts):
            a1 = math.atan2(pts[i1 + 1][1] - pts[i1][1], pts[i1 + 1][0] - pts[i1][0])
            if abs((a1 - a0 + math.pi) % (2 * math.pi) - math.pi) > 0.12 or math.dist(pts[i0][:2], pts[i1 + 1][:2]) > 60: break
            i1 += 1
        (x0, z0, g0), (x1, z1, g1) = pts[i0], pts[i1]
        L = math.hypot(x1 - x0, z1 - z0)
        if L > 0.5:
            a = math.atan2(z1 - z0, x1 - x0)
            F = gp.Frame((x0 + x1) / 2, (z0 + z1) / 2, a)
            gmax = max(p[2] for p in pts[i0:i1 + 1])
            gmin = min(p[2] for p in pts[i0:i1 + 1])
            q = [F.p(u, 0, v) for u, v in ((-L / 2 - 0.3, -T / 2), (L / 2 + 0.3, -T / 2), (L / 2 + 0.3, T / 2), (-L / 2 - 0.3, T / 2))]
            coll.append({'pts': [[round(p[0], 2), round(p[2], 2)] for p in q], 'h': round(gmax + H + PH, 2)})
            if L > 8: far.append(('b', round((x0 + x1) / 2, 2), round(gmin - 0.5, 2), round((z0 + z1) / 2, 2), round(L, 2), round(gmax - gmin + H + 1.2, 2), T, round(-a, 5)))
        i0 = i1
    return acc, coll, far, ytop


def run(pid, img):
    data = json.load(open(os.path.join(BUILD, pid + '.json')))
    acc, coll, far, top = wall(data)
    for ob in list(bpy.context.scene.objects): bpy.data.objects.remove(ob)
    m = gp.material('Hanyang_Wall_Stone', img, 0.86, repeat=True)
    ob = gp.make_obj('hanyang_wall', acc, m)
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    out = os.path.join(OUT, pid + '.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
                              export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='JPEG',
                              export_jpeg_quality=82, export_image_quality=82, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    meta = {'id': pid, 'coll': coll, 'far': far, 'top': round(top, 2), 'faces': len(acc.f)}
    json.dump(meta, open(os.path.join(BUILD, pid + '.meta.json'), 'w'))
    print(pid, 'faces', len(acc.f), 'coll', len(coll), 'far', len(far), '->', out)


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    ids = argv or sorted(f[:-5] for f in os.listdir(BUILD) if f.endswith('.json') and not f.endswith('.meta.json'))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    gp.BUILD = BUILD
    if not argv:  # 구간 수가 줄면 남는 옛 번호 GLB를 지운다
        for f in os.listdir(OUT):
            if f.startswith(W['prefix']) and f.endswith('.glb') and f[:-4] not in ids: os.remove(os.path.join(OUT, f))
    img = gp.save_png(W['stone'], make_stone())
    for pid in ids:
        run(pid, img)
