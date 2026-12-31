"""
scripts/blender/gen_citywall.py, Blender 4.x 헤드리스 한양도성 성곽 구간 생성기 (MIT License)

입력: build/citywall/<id>.json (scripts/palaces/prepare_citywall.py, Overture city_wall 선 + DEM)
출력: public/models/heroes/<id>.glb + build/citywall/<id>.meta.json (충돌, 원거리 실루엣)

성곽 문법 (치수 추정, 실측 아님): 지형을 따라가는 성벽 몸체(높이 5 m, 폭 2.4 m), 바깥 면 성돌 켜,
윗면 박석 길, 바깥쪽 여장(낮은 띠 + 타 단위 3 m마다 0.4 m 타구 틈, 총안 대신 단순 틈).
재질 1종 (그리기 1회): 성돌 반복 텍스처(256 px, 2 m) x 정점색. gen_palaces.py의 누적기와 프레임을 재사용.
사용: python(bpy 모듈) scripts/blender/gen_citywall.py [id ...]

한양도성 (기본, wall_hanyang): 선, 높이 5 m, 폭 2.4 m, 꼭대기 높이, 충돌은 예전 그대로이고 겉만 다르다. 아래 wall()은 수원 화성(WALL=hwaseong)용.
  성벽 선은 각 GLB의 asset.extras.wallPath에 담겨 있어 build/ 없이 다시 만든다. 지금 지형과 히어로로 prepare_citywall.py를 다시 돌리면
  높이가 몇 m씩 달라지고 18번 구간이 빠지므로, 선을 일부러 바꿀 때만 RELINE=1로 build/citywall을 쓴다 (그때는 메타도 함께 고친다).
  그림은 공유 파일 tex/hanyang-wall-courses.jpg 한 장 (512 px, 수식으로 그림, 지우면 다시 만든다). 총안은 그림이고 뚫려 있지 않다.
  근거: 서울 한양도성 누리집(seoulcitywall.seoul.go.kr 도성의 역사, 순성안내)과 한국민족문화대백과: 태조 자연석을 거칠게 다듬음,
  세종 아래 큰 돌과 위 옥수수알 모양 작은 돌, 숙종 40~45 cm 방형, 순조 60 cm 정방형, 타 하나에 총안 셋(가운데 원총안, 양옆 근총안), 옥개석.
  추정: 모든 치수(타 길이 약 3.4 m, 총안 약 0.2 m, 미석, 안쪽 가장자리 돌), 비탈의 층단 0.2 m, 구간 안에서 시기가 바뀌는 자리.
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



# == 한양도성 (WALL=hanyang) ==
# 선, 높이, 두께, 충돌은 예전 그대로 두고 겉만 새로 짓는다.
UNIT_H = 3.4                                  # 타 길이 (추정, 총안 셋)
STONE_H = 'hanyang-wall-courses'              # public/models/heroes/tex/<이름>.jpg, 512 px = 4 m
PXM, TS = 128.0, 512
# 그림 띠: 이름: (위 px, 아래 px). A 큰 장대석, B 세종 옥수수알 돌, C 숙종 방형, D 태조 막돌, P 총안 뚫린 타, K 옥개석
STRIP = {'K': (2, 30), 'P': (34, 108), 'C': (108, 218), 'D': (222, 316), 'B': (320, 428), 'A': (432, 510)}
# 구간마다 남은 성벽의 시기 비율 (태조, 세종, 숙종, 순조, 현대 복원). 근거가 있는 곳: 남산 동쪽 능선의 태조 성벽(19~22, 25, 27),
# 장충체육관 뒷길의 세종 성벽(32, 33), 낙산 가톨릭대 뒷길의 세종, 숙종, 순조 성벽(31, 34), 다시 쌓은 백범광장과 회현(14, 15).
# 나머지 비율과 구간 안에서 바뀌는 자리는 추정이다.
PHASE = {**{n: (5, 2, 1, 0, 2) for n in (19, 20, 21, 22, 25, 27)}, 32: (0, 7, 1, 0, 2), 33: (1, 7, 1, 0, 1),
         31: (0, 4, 3, 2, 1), 34: (0, 4, 3, 2, 1), 14: (0, 0, 0, 0, 1), 15: (0, 1, 0, 0, 4),
         # 낙산길 남쪽 (로드뷰 2026년 7월): 아래는 검게 바랜 옛 장대석과 옥수수알 돌, 위는 방형과 새로 쌓은 돌이 번갈아 나온다
         40: (0, 3, 4, 3, 3), 41: (0, 3, 4, 3, 3), 42: (0, 2, 3, 2, 4)}
PHASE_DEF = (1, 2, 4, 2, 1)
# 시기별: 바깥 면 띠 (아래부터 높이 비율, 띠 이름), 돌 빛
LOOK = {
    0: ([('D', 1.0)] * 7, 0xbbb3a3),
    1: ([('A', 1.05)] * 3 + [('B', .8375)] * 4, 0xcdc4b2),
    2: ([('A', 1.05)] * 2 + [('C', .88)] * 5, 0xd3cab8),
    3: ([('C', 1.3)] * 5, 0xd9d3c6),
    4: ([('A', 1.05)] * 2 + [('C', .88)] * 5, 0xe8e2d3),
}


def make_courses(path):
    """성돌 그림 한 장 (512 x 512, 가로로 이어짐). 사진 없이 모두 수식으로 그린다."""
    from PIL import Image
    SS, N = 3, TS * 3
    rng = np.random.default_rng(1396)

    def noise(h, cells, oct=3):
        """가로로 이어지는 값 잡음 (-1..1)."""
        out = np.zeros((h, N)); amp = 1.0; tot = 0
        for o in range(oct):
            cx = cells * 2 ** o; cy = max(2, int(round(cx * h / N)) + 1)
            g = rng.random((cy + 1, cx)) * 2 - 1
            ys = np.linspace(0, cy - 1e-6, h); xs = np.arange(N) * cx / N
            yi, xi = ys.astype(int), xs.astype(int)
            fy, fx = (ys - yi)[:, None], (xs - xi)[None]
            fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
            a, b = g[yi][:, xi], g[yi][:, (xi + 1) % cx]
            c, d = g[yi + 1][:, xi], g[yi + 1][:, (xi + 1) % cx]
            out += amp * ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy)
            tot += amp; amp *= .55
        return out / tot

    def masonry(h, rows, wmin, wmax, round_, warp, relief, tone, hue=.03, joint=2.2, holes=None):
        """h: 띠 높이(px). rows: 켜 높이 비율. 돌 폭 wmin..wmax(px), round_: 모서리 둥글기, warp: 삐뚤어짐."""
        H_ = h * SS
        X = np.arange(N)[None].repeat(H_, 0).astype(float); Y = np.arange(H_)[:, None].repeat(N, 1).astype(float)
        X = X + noise(H_, 10) * warp * SS * 1.6
        Yw = Y + noise(H_, 8) * warp * SS * np.minimum(1, np.minimum(Y, H_ - Y) / (6 * SS))
        ed = np.cumsum([0] + list(rows)); ed = ed / ed[-1] * H_
        ht = np.zeros((H_, N)); ton = np.ones((H_, N)); hu = np.zeros((H_, N))
        for r in range(len(rows)):
            xs, x = [], float(rng.integers(0, 40))
            while x < TS - wmin * .7:
                xs.append(x); x += rng.uniform(wmin, wmax)
            xs = np.array(xs) * SS
            m = (Yw >= ed[r]) & (Yw < ed[r + 1])
            for i, x0 in enumerate(xs):
                w = (xs[(i + 1) % len(xs)] - x0) % N
                dx = (X - x0) % N
                s = m & (dx < w)
                if not s.any(): continue
                a, b = dx[s], w - dx[s]
                j0, j1 = rng.uniform(0, warp, 2) * SS      # 돌마다 조금씩 덜 채운다
                c, d = Yw[s] - ed[r] - j0, ed[r + 1] - Yw[s] - j1
                q = round_ * SS
                ex, ey = np.maximum(0, q - np.minimum(a, b)), np.maximum(0, q - np.minimum(c, d))
                dist = np.where((ex > 0) & (ey > 0), q - np.hypot(ex, ey), np.minimum(np.minimum(a, b), np.minimum(c, d)))
                ht[s] = np.clip(dist / SS, 0, 9)
                ton[s] = rng.uniform(*tone); hu[s] = np.clip(rng.normal(.3 * hue, hue), -1.1 * hue, 1.8 * hue)
        face = np.clip((ht - joint * .5) / joint, 0, 1)
        z = (1 - np.exp(-np.maximum(0, ht - joint * .5) / 2.6)) * relief * SS
        z += (noise(H_, 60, 2) * .55 + noise(H_, 24, 2) * .8) * SS * face * (.35 + relief * .12)
        gy, gx = np.gradient(z)
        lit = np.clip(1 + (gy * -.62 + gx * -.28) * -.55 * -1, .55, 1.28)       # 위에서 비추는 빛
        col = ton * lit * (1 + .055 * noise(H_, 14)) * (1 + .05 * (rng.random((H_, N)) - .5) * 2)
        speck = rng.random((H_, N)); col = np.where(speck > .985, col * .82, col)
        stain = np.clip(noise(H_, 16, 4) * 1.6 - .2, 0, 1)                 # 물때와 이끼
        col = col * (1 + .10 * noise(H_, 90, 3)) * (1 - .13 * stain)
        gap = .36 + .16 * np.clip(noise(H_, 70, 2) * 1.5, -1, 1)              # 틈에 박힌 잔돌과 흙
        col = col * face + gap * (1 - face)
        rgb = np.stack([col * (1 + hu * .9), col * (.985 + hu * .1), col * (.945 - hu * 1.3)], -1)
        if holes:
            for cx, cy, w, hh, slope in holes:                # 총안: 어두운 구멍, 위와 옆 안벽이 비스듬히 보인다
                cx, cy, w, hh = cx * SS, cy * SS, w * SS, hh * SS
                Xr, Yr = np.arange(N)[None], np.arange(H_)[:, None]
                rx, ry = (Xr - cx) / (w / 2), (Yr - cy) / (hh / 2)
                rim = (np.abs(rx) < 1.22) & (np.abs(ry) < 1.2)
                rgb[rim] *= .95
                ins = (np.abs(rx) < 1) & (np.abs(ry) < 1)
                R, C2 = np.broadcast_to(rx, (H_, N)), np.broadcast_to(ry, (H_, N))
                t = np.maximum(np.abs(R), np.abs(C2))
                v = np.where(t < .66, .045, .10 + .10 * (t - .66))
                sill = ins & (C2 > np.abs(R)) & (C2 > (.30 if slope else .62))
                v = np.where(sill, .34 if slope else .27, v)
                v = np.where(ins & (np.abs(R) > np.abs(C2)) & (t > .7), .19, v)
                rgb[ins] = (np.stack([v, v * .97, v * .92], -1))[ins]
        return rgb

    img = np.full((TS, TS, 3), .7)
    def put(k, a):
        y0, y1 = STRIP[k]
        a = a.reshape(y1 - y0, SS, TS, SS, 3).mean((1, 3))
        img[y0:y1] = a
        if k != 'P': img[max(0, y0 - 2):y0] = a[:1]    # 띠 사이 여백은 가장자리 빛으로 채운다
        img[y1:min(TS, y1 + 2)] = a[-1:]
    ln = lambda k: STRIP[k][1] - STRIP[k][0]
    put('A', masonry(ln('A'), (1,), 92, 168, 7, 1.8, 1.1, (.80, .97), .014, 1.5))
    put('B', masonry(ln('B'), (1.1, .95, 1.05, .9), 30, 54, 8, 2.0, 1.25, (.76, .99), .018, 1.5))
    put('D', masonry(ln('D'), (1.35, .8, 1.15, .75), 38, 96, 4.5, 2.6, 1.2, (.74, .97), .016, 1.6))
    put('C', masonry(ln('C'), (1, 1), 48, 62, 2.5, .6, .8, (.82, .98), .012, 1.2))
    hs = [(TS * u, 41, 32, 26, sl) for u, sl in ((.2, 1), (.5, 0), (.8, 1))]   # 근총안, 원총안, 근총안
    put('P', masonry(ln('P'), (1.05, .95), 54, 92, 2.5, .6, .8, (.84, .98), .012, 1.2, hs))
    put('K', masonry(ln('K'), (1,), 98, 122, 2, .5, .7, (.84, .95), .01, 1.3))
    # 512 px로 그린 뒤 448 px로 저장한다 (비디오 메모리 1.4 MB -> 1.1 MB)
    Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8)).resize((448, 448), Image.LANCZOS).save(path, quality=88, optimize=True)


def sv(k, t):
    """띠 k 안 높이 비율 t (0 아래, 1 위) -> glTF v를 Blender식(아래가 0)으로."""
    y0, y1 = STRIP[k]
    return 1 - (y1 - .5 - (y1 - y0 - 1) * t) / TS


def mul(c, k, warm=0.0):
    r, g, b = gp.lin(c)[:3]
    k *= 1.24                                                           # 평균 돌 빛을 원거리 상자(far_stone)와 맞춘다
    return (min(1, r * k * (1 + warm) * .985), min(1, g * k), min(1, b * k * (1 - warm) * 1.05), 1.0)


def wall_hanyang(data, limit):
    import random
    pts = [tuple(p) for p in data['pts']]
    num = int(data['id'].split('-')[-1])
    side = data['out']
    rnd = random.Random(num * 7919)
    # 긴 곧은 마디는 13 m 안팎으로 나눠 돌 빛과 시기가 바뀔 자리를 만든다
    P = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        L = math.dist(a[:2], b[:2])
        if L < .2: continue
        n = max(1, round(L / 13)) if limit > 1500 else 1
        P += [tuple(a[i] + (b[i] - a[i]) * k / n for i in range(3)) for k in range(1, n + 1)]
    n = len(P) - 1
    D = [((b[0] - a[0]) / math.dist(a[:2], b[:2]), (b[1] - a[1]) / math.dist(a[:2], b[:2])) for a, b in zip(P, P[1:])]
    # 양 끝은 예전처럼 0.35 m 더 나간다
    def ext(p, q, d, s):
        L = math.dist(p[:2], q[:2]); g = (q[2] - p[2]) / L * .35
        return (p[0] + d[0] * .35 * s, p[1] + d[1] * .35 * s, p[2])
    Q = [ext(P[0], P[1], D[0], -1)] + P[1:-1] + [ext(P[-1], P[-2], D[-1], 1)]
    # 꺾임 이음: 마디 끝 단면을 이등분선에 맞춰 두 면이 겹치지 않고 만난다
    M = []
    for i in range(n + 1):
        a, b = D[max(0, i - 1)], D[min(n - 1, i)]
        nx, nz = -(a[1] + b[1]), a[0] + b[0]
        ln = math.hypot(nx, nz)
        if ln < .5: M.append((-b[1], b[0])); continue
        nx, nz = nx / ln, nz / ln
        k = 1 / max(.55, nx * -b[1] + nz * b[0])
        M.append((nx * k, nz * k))
    at = lambda i, y, v: (Q[i][0] + M[i][0] * v, Q[i][2] + y, Q[i][1] + M[i][1] * v)
    acc = gp.Acc()
    vo, vi = side * T / 2, -side * T / 2
    vp = vo - side * .6
    lean = lambda y: .16 * (1 - max(-1.5, y) / H) if y < H else 0      # 바깥 면은 아래로 갈수록 조금 나온다
    # 시기 배치: 25~70 m마다 바뀐다
    w = PHASE.get(num, PHASE_DEF)
    ph, run, cur = [], 0, None
    for i in range(n):
        if run <= 0:
            cur = rnd.choices(range(5), w)[0]; run = rnd.uniform(25, 70)
        ph.append(cur); run -= math.dist(P[i][:2], P[i + 1][:2])
    tone = [rnd.uniform(.88, 1.06) for _ in range(n + 1)]
    ends, run_u = [], {}
    for i in range(n):
        d = D[i]; L = math.dist(Q[i][:2], Q[i + 1][:2])
        out = (-d[1] * side, 0, d[0] * side); inn = (-out[0], 0, -out[2])
        new = ph[i] == 4

        nr = [0]

        def strip(k, ya, yb, va, vb, c0, c1, hint, ta=0.0, tb=1.0, mk=None):
            """마디를 따라 가는 띠 하나 (아래 ya, va에서 위 yb, vb까지). 가로 자리는 켜마다 어긋나게."""
            nr[0] += 1; key = (nr[0], k)                               # 같은 켜는 마디를 넘어 이어진다
            u0 = run_u.get(key, rnd.random()) % 1; u1 = u0 + L / 4 * (mk or 1); run_u[key] = u1
            va0 = (va, va) if not isinstance(va, tuple) else va
            acc.poly([at(i, ya, va0[0]), at(i + 1, ya, va0[1]), at(i + 1, yb, vb), at(i, yb, vb)],
                     c0, [(u0, sv(k, ta)), (u1, sv(k, ta)), (u1, sv(k, tb)), (u0, sv(k, tb))], hint)
            # poly는 한 빛만 받으므로 네 귀 빛을 따로 넣는다 (뒤집힌 순서면 빛도 뒤집는다)
            p0 = acc.v[-4]
            cc = [c0[0], c0[1], c1[1], c1[0]]
            if math.dist(p0, at(i, ya, va0[0])) > 1e-6: cc = cc[::-1]
            acc.c[-4:] = cc

        def shade(y, base, j, up):
            """땅 가까이는 흙과 물때로 어둡고, 여장 바로 밑은 그늘지고 빗물 자국이 있다."""
            k = tone[j]
            if y < 2.4: k *= .62 + .38 * max(0, min(1, (y + .5) / 2.9))
            if y > 4.4: k *= up
            return mul(base, k, .02 if y < 1.2 else 0)
        # 바깥 면
        rows, base = LOOK[ph[i]]
        tot = sum(h for _, h in rows); y = -1.5
        for r, (k, h) in enumerate(rows):
            y1 = y + h * (H + 1.5) / tot
            if y1 > H - .01: y1 = H
            old = 0xbfb7a7 if k == 'A' and ph[i] != 0 else base        # 밑돌은 옛 돌, 위는 그 시기 돌
            strip(k, y, y1, vo + side * lean(y), vo + side * lean(y1), (shade(y, old, i, .84), shade(y, old, i + 1, .84)),
                  (shade(y1, old, i, .84), shade(y1, old, i + 1, .84)), out)
            y = y1
        # 안쪽 면
        ib = 0xcfc6b4 if not new else 0xdcd5c6
        for r in range(4):
            ya, yb = -1.5 + 6.5 * r / 4, -1.5 + 6.5 * (r + 1) / 4
            strip('D' if r < 2 else 'C', ya, yb, vi, vi, (shade(ya, ib, i, .95), shade(ya, ib, i + 1, .95)),
                  (shade(yb, ib, i, .95), shade(yb, ib, i + 1, .95)), inn, mk=.8)
        c = lambda base, k: (mul(base, k * tone[i]), mul(base, k * tone[i + 1]))
        # 미석 (눈썹돌): 체성과 여장 사이에 나온 얇은 돌
        e = side * .11
        strip('K', H - .16, H - .16, vo, vo + e, c(0xb0a592, .62), c(0xb0a592, .62), (0, -1, 0))
        strip('K', H - .16, H, vo + e, vo + e, c(0xd6cfc0, .92), c(0xd6cfc0, 1), out)
        strip('K', H, H, vo + e, vo, c(0xd6cfc0, 1), c(0xd6cfc0, .8), (0, 1, 0))
        # 여장 아랫단과 타구 바닥
        pb = 0xe6e0d2 if new else (0xd0c8b8 if ph[i] else 0xc6bba7)
        strip('C', H, H + .55, vo, vo, c(pb, .82), c(pb, .97), out, .5, 1)
        strip('C', H, H + .55, vp, vp, c(pb, .78), c(pb, .97), inn, .5, 1)
        strip('K', H + .55, H + .55, vp, vo, c(pb, .9), c(pb, .9), (0, 1, 0))
        # 순성길 바닥과 안쪽 가장자리 돌
        vk = vi + side * .34
        strip('C', H, H, vk, vp, c(0xbdb29d, .96), c(0xbdb29d, .74), (0, 1, 0), 0, 1, .8)
        strip('K', H, H + .14, vk, vk, c(0xcdc4b3, .72), c(0xcdc4b3, .95), out)
        strip('K', H + .14, H + .14, vk, vi, c(0xcdc4b3, 1), c(0xcdc4b3, 1), (0, 1, 0))
        strip('K', H, H + .14, vi, vi, c(0xcdc4b3, .85), c(0xcdc4b3, 1), inn)
        ends.append((pb, new))
    # 양 끝 마구리
    for i, s in ((0, -1), (n, 1)):
        d = D[0 if i == 0 else -1]; hint = (d[0] * s, 0, d[1] * s)
        acc.poly([at(i, -1.5, vi), at(i, -1.5, vo + side * lean(-1.5)), at(i, H, vo), at(i, H, vi)], 0xb4aa98,
                 [(0, sv('C', 0)), (.65, sv('C', 0)), (.6, sv('C', 1)), (0, sv('C', 1))], hint)
        acc.poly([at(i, H, vp), at(i, H, vo), at(i, H + .55, vo), at(i, H + .55, vp)], 0xc0b7a6,
                 [(0, sv('C', .4)), (.15, sv('C', .4)), (.15, sv('C', 1)), (0, sv('C', 1))], hint)
    # 여장 타: 마디마다 고르게, 남은 삼각형 안에서 길이를 정한다
    left = limit - tris(acc)
    unit, cnt = UNIT_H, None
    segL = [math.dist(P[i][:2], P[i + 1][:2]) for i in range(n)]
    # 곧게 이어지는 마디는 타를 함께 나눈다
    runs, i = [], 0
    while i < n:
        j = i + 1
        while j < n and D[j][0] * D[j - 1][0] + D[j][1] * D[j - 1][1] > .99995 and abs(slope(P, j) - slope(P, i)) < .002: j += 1
        runs.append((i, j)); i = j
    while True:
        cnt = [max(1, round(sum(segL[a:b]) / unit)) for a, b in runs]
        if sum(cnt) * 26 <= left or unit > 6: break
        unit += .02
    for (a, b), m in zip(runs, cnt):
        L = sum(segL[a:b]); d = D[a]; g0, sl = P[a][2], slope(P, a)
        F = gp.Frame(P[a][0], P[a][1], math.atan2(d[1], d[0]))
        for k in range(m):
            u0, u1 = L * k / m + GAP / 2, L * (k + 1) / m - GAP / 2
            if u1 - u0 < .5: continue
            s = a
            while s < b - 1 and sum(segL[a:s + 1]) < (u0 + u1) / 2: s += 1
            merlon(acc, F, u0, u1, g0, sl, vo, vp, side, ends[s], rnd)
    return acc, unit


def slope(P, i):
    return (P[i + 1][2] - P[i][2]) / math.dist(P[i][:2], P[i + 1][:2])


def tris(acc):
    return sum(len(f) - 2 for f in acc.f)


def merlon(acc, F, u0, u1, g0, sl, vo, vp, side, look, rnd):
    """타 하나: 총안 셋, 비탈에서는 계단처럼 층이 지고 (0.2 m까지), 위에 처마가 나온 경사 옥개석."""
    pb, new = look
    um, hl = (u0 + u1) / 2, (u1 - u0) / 2
    s2 = math.copysign(max(0, abs(sl) - .2 / hl), sl)                  # 덮개 기울기
    bot = lambda u: g0 + sl * u + H + .55
    top = lambda u: g0 + sl * um + s2 * (u - um) + H + 1.12
    k = rnd.uniform(.92, 1.05)
    cw, cd, cc, ce = mul(pb, k), mul(pb, k * .84), mul(0xc9c0b0 if not new else 0xddd6c8, rnd.uniform(.86, 1.0)), mul(0xa89d8a, .72)
    a0 = rnd.random()
    v1, dv = sv('P', 1), PXM / TS
    vv = lambda u, y: v1 - (top(u) - y) * dv
    def quad(p, cols, uv, hint):
        acc.poly(p, cols[0], uv, hint)
        if math.dist(acc.v[-len(p)], tuple(map(float, p[0]))) > 1e-6: cols = cols[::-1]
        acc.c[-len(p):] = cols
    for v, s in ((vo, side), (vp, -side)):                              # 앞뒤 면 (총안 자리가 서로 맞게 u를 같이 쓴다)
        quad([F.p(u0, bot(u0), v), F.p(u1, bot(u1), v), F.p(u1, top(u1), v), F.p(u0, top(u0), v)], [cw, cw, cd, cd],
             [(0, vv(u0, bot(u0))), (1, vv(u1, bot(u1))), (1, v1), (0, v1)], F.d(0, s))
    for u, s in ((u0, -1), (u1, 1)):                                    # 타구 쪽 옆면
        quad([F.p(u, bot(u), vp), F.p(u, bot(u), vo), F.p(u, top(u), vo), F.p(u, top(u), vp)], [cd, cd, cd, cd],
             [(.27, vv(u, bot(u))), (.42, vv(u, bot(u))), (.42, v1), (.27, v1)], F.d(s, 0))
    # 옥개석: 처마 0.09 m, 두께 0.11 m, 용마루 높이는 예전 꼭대기와 같다
    o, q = side * .09, 0
    A, B, vm = vo + o, vp - o, (vo + vp) / 2
    a, b = u0 - q, u1 + q
    C = lambda u, h, v: F.p(u, top(u) + h, v)
    U = a0 + (b - a) / 4
    for v, s in ((A, side), (B, -side)):
        w = vo if v == A else vp
        quad([C(a, 0, v), C(b, 0, v), C(b, .11, v), C(a, .11, v)], [cc] * 4, [(a0, sv('K', 0)), (U, sv('K', 0)), (U, sv('K', .4)), (a0, sv('K', .4))], F.d(0, s))
        quad([C(a, .11, v), C(b, .11, v), C(b, .31, vm), C(a, .31, vm)], [cc] * 4, [(a0, sv('K', 0)), (U, sv('K', 0)), (U, sv('K', 1)), (a0, sv('K', 1))],
             (F.d(0, s)[0], 2, F.d(0, s)[2]))
        quad([C(a, 0, v), C(b, 0, v), C(b, 0, w), C(a, 0, w)], [ce] * 4, None, (0, -1, 0))
        acc.uv[-4:] = [(a0, sv('K', .4)), (U, sv('K', .4)), (U, sv('K', .7)), (a0, sv('K', .7))]
    for u, s in ((a, -1), (b, 1)):
        quad([C(u, 0, B), C(u, 0, A), C(u, .11, A), C(u, .31, vm), C(u, .11, B)], [cc] * 5,
             [(.3, sv('K', .1)), (.45, sv('K', .1)), (.45, sv('K', .5)), (.375, sv('K', .9)), (.3, sv('K', .5))], F.d(s, 0))


def glb_json(path):
    b = open(path, 'rb').read()
    n = int.from_bytes(b[12:16], 'little')
    return json.loads(b[20:20 + n]), b[20 + n:]


def write_glb(path, j, rest):
    s = json.dumps(j, ensure_ascii=False, separators=(',', ':')).encode()
    s += b' ' * (-len(s) % 4)
    u = lambda n: n.to_bytes(4, 'little')
    open(path, 'wb').write(b'glTF' + u(2) + u(20 + len(s) + len(rest)) + u(len(s)) + b'JSON' + s + rest)


def load_hanyang(pid):
    """성벽 선: 지금 GLB의 asset.extras.wallPath (점마다 x, z, 땅 높이). 없거나 RELINE=1이면 build/citywall/<id>.json."""
    p = os.path.join(OUT, pid + '.glb')
    if not os.environ.get('RELINE') and os.path.exists(p):
        w = (glb_json(p)[0]['asset'].get('extras') or {}).get('wallPath')
        if w: return {'id': pid, 'out': w['out'], 'pts': w['pts'], 'limit': w['limit']}
    d = json.load(open(os.path.join(BUILD, pid + '.json')))
    if 'limit' not in d:                                                # prepare_citywall.py의 5 m 간격 점
        d['pts'] = gp.simplify3([tuple(q) for q in d['pts']], .3)
        d['limit'] = int(2.5 * sum(12 + 12 * max(1, round(math.dist(a[:2], b[:2]) / UNIT)) for a, b in zip(d['pts'], d['pts'][1:])))
    return d


def run_hanyang(pid):
    import subprocess
    d = load_hanyang(pid)
    acc, unit = wall_hanyang(d, d['limit'])
    for ob in list(bpy.context.scene.objects): bpy.data.objects.remove(ob)
    img = bpy.data.images.get(STONE_H) or bpy.data.images.load(os.path.join(OUT, 'tex', STONE_H + '.jpg'))
    img.name = STONE_H
    # u를 0..1로 줄여 16비트로 담고, 재질의 KHR_texture_transform이 되돌린다
    lo = min(q[0] for q in acc.uv); span = max(q[0] for q in acc.uv) - lo
    acc.uv = [((q[0] - lo) / span, q[1]) for q in acc.uv]
    ob = gp.make_obj('hanyang_wall', acc, gp.material('Hanyang_Wall_Stone', img, 0.9, repeat=True))
    ob.select_set(True)
    out = os.path.join(OUT, pid + '.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
                              export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='AUTO',
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    # 그림은 공유 파일로 가리킨다 (그림이 버퍼 맨 끝에 있어 그 자리만 잘라 낸다)
    j, rest = glb_json(out)
    im = j['images'][0]; bv = j['bufferViews'][im['bufferView']]
    if im['bufferView'] != len(j['bufferViews']) - 1: raise SystemExit('image is not the last view')
    j['bufferViews'].pop(); del im['bufferView']; im['name'] = STONE_H; im['uri'] = 'tex/' + STONE_H + '.jpg'
    j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['extensions'] = {'KHR_texture_transform': {'offset': [lo, 0], 'scale': [span, 1]}}
    j['extensionsUsed'] = sorted({*j.get('extensionsUsed', []), 'KHR_texture_transform'})
    body = rest[8:8 + bv['byteOffset']]
    j['buffers'][0]['byteLength'] = len(body)
    write_glb(out, j, len(body).to_bytes(4, 'little') + b'BIN\0' + body)
    subprocess.run(['node', os.path.join(ROOT, 'scripts/compress-heroes.mjs'), out], check=True, stdout=subprocess.DEVNULL)
    j, rest = glb_json(out)
    j['asset']['extras'] = {'wallPath': {'out': d['out'], 'limit': d['limit'], 'pts': d['pts']}}
    write_glb(out, j, rest)
    print(pid, 'tris', tris(acc), '/', d['limit'], 'unit', round(unit, 2), os.path.getsize(out) // 1024, 'KB')

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    if W['prefix'] == 'hanyang-wall-':
        tex = os.path.join(OUT, 'tex', STONE_H + '.jpg')
        if not os.path.exists(tex): make_courses(tex)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        for pid in argv or sorted((f[:-4] for f in os.listdir(OUT) if f.startswith(W['prefix']) and f.endswith('.glb')), key=lambda f: int(f.split('-')[-1])):
            run_hanyang(pid)
        sys.exit()
    ids = argv or sorted(f[:-5] for f in os.listdir(BUILD) if f.endswith('.json') and not f.endswith('.meta.json'))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    gp.BUILD = BUILD
    if not argv:  # 구간 수가 줄면 남는 옛 번호 GLB를 지운다
        for f in os.listdir(OUT):
            if f.startswith(W['prefix']) and f.endswith('.glb') and f[:-4] not in ids: os.remove(os.path.join(OUT, f))
    img = gp.save_png(W['stone'], make_stone())
    for pid in ids:
        run(pid, img)
