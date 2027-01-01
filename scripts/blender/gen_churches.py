"""
scripts/blender/gen_churches.py, Blender 4.x 헤드리스 근대 성당 히어로 생성기 (MIT License)

입력: build/churches/<id>.json (scripts/palaces/prepare_churches.py, Overture footprint + DEM)
출력: public/models/heroes/<id>.glb + build/churches/<id>.meta.json (충돌, 원거리 실루엣)

문법 (치수 추정): 직사각형마다 벽 + 맞배지붕(긴 변 방향 용마루), 박공 삼각벽, 긴 벽 칸마다 부축벽.
gothic: 붉은 벽돌, 뾰족 아치 창, 회색 슬레이트 지붕, 정면 가운데 종탑과 팔각 첨탑, 십자가.
romanesque: 화강석 벽과 붉은 벽돌 띠, 반원 아치 창, 붉은 기와 지붕, 정면 작은 종 박공.
재질 1종 (아틀라스 + 정점색, 그리기 1회). gen_palaces.py의 누적기, 프레임, 재질, 내보내기 도구를 재사용.
사용: python(bpy 모듈) scripts/blender/gen_churches.py [id ...]
"""
import json
import math
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import gen_palaces as gp  # noqa: E402

ROOT = gp.ROOT
BUILD = os.path.join(ROOT, 'build', 'churches')
OUT = gp.OUT
AT = 1024
STRIPS = [('white', 16), ('brickwin', 256), ('brick', 128), ('stonewin', 256), ('stone', 128), ('slate', 128), ('tile', 128)]
REG = {}
_y = 0
for _n, _h in STRIPS:
    REG[_n] = (_y, _y + _h)
    _y += _h
BAY = 4.0  # 창 한 칸 (m), 아틀라스 가로 1024 px = 한 칸


def make_atlas():
    rng = np.random.default_rng(5)
    img = np.ones((AT, AT, 3), np.float32)

    def bricks(y0, y1, base, mortar, course=8, brick=32):
        for y in range(y0, y1, course):
            off = (brick // 2) if ((y - y0) // course) % 2 else 0
            for x in range(-off, AT, brick):
                t = 0.86 + 0.22 * rng.random()
                img[y:min(y1, y + course), max(0, x):min(AT, x + brick)] = np.array(base) / 255 * t
                img[y:min(y1, y + course), max(0, x):max(0, x) + 2] = np.array(mortar) / 255
            img[y:y + 1, :] = np.array(mortar) / 255

    def ashlar(y0, y1, base, joint, course=32, block=96):
        for y in range(y0, y1, course):
            off = (block // 2) if ((y - y0) // course) % 2 else 0
            for x in range(-off, AT, block):
                t = 0.9 + 0.14 * rng.random()
                img[y:min(y1, y + course), max(0, x):min(AT, x + block)] = np.array(base) / 255 * t
                img[y:min(y1, y + course), max(0, x):max(0, x) + 2] = np.array(joint) / 255
            img[y:y + 2, :] = np.array(joint) / 255

    def window(y0, y1, pointed, glass=(48, 62, 84), trim=(214, 206, 190)):
        # 칸 가운데 창: 폭 28%, 높이 띠의 18%~78% (벽 높이 비율), 머리 아치
        H = y1 - y0
        cx, hw = AT // 2, int(AT * 0.14)
        ya, yb = y0 + int(H * 0.18), y0 + int(H * 0.66)
        yy, xx = np.mgrid[y0:y1, 0:AT]
        body = (abs(xx - cx) <= hw) & (yy >= ya) & (yy <= yb)
        if pointed:
            # 뾰족 아치: 두 원의 교집합 (반지름 = 창 폭)
            r = 2 * hw
            arch = (yy > yb) & ((xx - (cx - hw)) ** 2 + (yy - yb) ** 2 <= r * r) & ((xx - (cx + hw)) ** 2 + (yy - yb) ** 2 <= r * r)
        else:
            arch = (yy > yb) & ((xx - cx) ** 2 + (yy - yb) ** 2 <= hw * hw)
        m = body | arch
        # 테두리
        k = 10
        bodyT = (abs(xx - cx) <= hw + k) & (yy >= ya - k) & (yy <= yb)
        if pointed:
            r2 = 2 * hw + k
            archT = (yy > yb) & ((xx - (cx - hw)) ** 2 + (yy - yb) ** 2 <= r2 * r2) & ((xx - (cx + hw)) ** 2 + (yy - yb) ** 2 <= r2 * r2)
        else:
            archT = (yy > yb) & ((xx - cx) ** 2 + (yy - yb) ** 2 <= (hw + k) ** 2)
        sub = img[y0:y1]
        sub[(bodyT | archT)] = np.array(trim) / 255
        g = np.array(glass) / 255 * (0.9 + 0.2 * rng.random((y1 - y0, AT, 1)))
        sub[m] = g[m]
        # 창살 (세로 가운데, 가로 하나)
        sub[m & (abs(xx - cx) <= 2)] = np.array(trim) / 255 * 0.8
        sub[m & (abs(yy - (ya + yb) // 2) <= 2)] = np.array(trim) / 255 * 0.8

    y0, y1 = REG['white']; img[y0:y1] = 1.0
    RED, MORTAR = (150, 66, 48), (196, 184, 168)
    y0, y1 = REG['brickwin']; bricks(y0, y1, RED, MORTAR); window(y0, y1, True)
    img[y0 + int((y1 - y0) * 0.08):y0 + int((y1 - y0) * 0.11), :] = np.array((178, 170, 156)) / 255  # 회색 돌 띠
    y0, y1 = REG['brick']; bricks(y0, y1, RED, MORTAR)
    GR, JT = (178, 172, 160), (132, 126, 116)
    y0, y1 = REG['stonewin']; ashlar(y0, y1, GR, JT); window(y0, y1, False, trim=(160, 74, 56))
    img[y0 + int((y1 - y0) * 0.86):y0 + int((y1 - y0) * 0.9), :] = np.array((150, 66, 48)) / 255  # 붉은 벽돌 띠
    y0, y1 = REG['stone']; ashlar(y0, y1, GR, JT)
    img[y0 + int((y1 - y0) * 0.45):y0 + int((y1 - y0) * 0.52), :] = np.array((150, 66, 48)) / 255
    for name, base, line in (('slate', (78, 84, 92), (52, 56, 62)), ('tile', (150, 70, 52), (104, 46, 36))):
        y0, y1 = REG[name]
        for y in range(y0, y1, 16):
            for x in range(0, AT, 24):
                t = 0.88 + 0.2 * rng.random()
                img[y:y + 16, x:x + 24] = np.array(base) / 255 * t
            img[y:y + 3, :] = np.array(line) / 255
    return img


def uv(name, u, v):
    y0, y1 = REG[name]
    return (u, (y0 + 2 + (y1 - y0 - 4) * min(1, max(0, v))) / AT)


def quad(acc, F, pa, pb, ya, yb, col, reg, n, vmax=1.0, vmin=0.0):
    L = math.hypot(pb[0] - pa[0], pb[1] - pa[1])
    acc.poly([F.p(pa[0], ya, pa[1]), F.p(pb[0], ya, pb[1]), F.p(pb[0], yb, pb[1]), F.p(pa[0], yb, pa[1])], col,
             [uv(reg, 0, vmin), uv(reg, L / BAY, vmin), uv(reg, L / BAY, vmax), uv(reg, 0, vmax)], F.d(*n))


def box(acc, F, u0, u1, v0, v1, y0, y1, col, reg='white', top=True, tile=BAY):
    for pa, pb, n in (((u0, v1), (u1, v1), (0, 1)), ((u1, v0), (u0, v0), (0, -1)), ((u1, v1), (u1, v0), (1, 0)), ((u0, v0), (u0, v1), (-1, 0))):
        L = math.hypot(pb[0] - pa[0], pb[1] - pa[1])
        acc.poly([F.p(pa[0], y0, pa[1]), F.p(pb[0], y0, pb[1]), F.p(pb[0], y1, pb[1]), F.p(pa[0], y1, pa[1])], col,
                 [uv(reg, 0, 0), uv(reg, L / tile, 0), uv(reg, L / tile, 1), uv(reg, 0, 1)], F.d(*n))
    if top:
        acc.poly([F.p(u0, y1, v0), F.p(u1, y1, v0), F.p(u1, y1, v1), F.p(u0, y1, v1)], col, [uv('white', 0, 0.5)] * 4, (0, 1, 0))


def block(acc, F, W, D, y0, eave, ridge, wall_win, wall_plain, roof_reg, coll, far, gable_u=True, buttress=True, col=0xffffff):
    """직사각형 W(u) x D(v), 맞배지붕 용마루 u 방향."""
    hu, hv = W / 2, D / 2
    # 긴 벽 (창), 짧은 벽 (창 + 박공)
    quad(acc, F, (-hu, hv), (hu, hv), y0, eave, col, wall_win, (0, 1))
    quad(acc, F, (hu, -hv), (-hu, -hv), y0, eave, col, wall_win, (0, -1))
    quad(acc, F, (hu, hv), (hu, -hv), y0, eave, col, wall_win, (1, 0))
    quad(acc, F, (-hu, -hv), (-hu, hv), y0, eave, col, wall_win, (-1, 0))
    for s in (1, -1):  # 박공 삼각벽
        acc.poly([F.p(s * hu, eave, s * hv), F.p(s * hu, eave, -s * hv), F.p(s * hu, ridge, 0)], col,
                 [uv(wall_plain, 0, 0), uv(wall_plain, D / BAY, 0), uv(wall_plain, D / BAY / 2, 1)], F.d(s, 0))
    # 지붕 (처마 0.5 m 내밀기)
    o, e = 0.5, 0.45
    for s in (1, -1):
        a = F.p(-hu - e, eave - 0.25, s * (hv + o)); b = F.p(hu + e, eave - 0.25, s * (hv + o))
        c = F.p(hu + e, ridge + 0.1, 0); d = F.p(-hu - e, ridge + 0.1, 0)
        sl = math.hypot(hv + o, ridge - eave)
        acc.poly([a, b, c, d], 0xffffff, [uv(roof_reg, 0, 0), uv(roof_reg, (W + 2 * e) / BAY, 0), uv(roof_reg, (W + 2 * e) / BAY, min(1, sl / 6)), uv(roof_reg, 0, min(1, sl / 6))],
                 (0, 1, 0) if False else F.d(0, s * 0.5)[:1] + (1.0,) + F.d(0, s * 0.5)[2:])
        acc.poly([d, c, b, a], 0x7a7a7a, None, (0, -1, 0))  # 처마 밑면
    # 부축벽: 긴 벽 칸마다
    if buttress:
        n = max(1, round(W / BAY))
        for k in range(n + 1):
            u = -hu + W * k / n
            for s in (1, -1):
                box(acc, F, u - 0.3, u + 0.3, s * hv - (0.0 if s > 0 else 0.7), s * hv + (0.7 if s > 0 else 0.0), y0, eave * 0.8, 0xffffff, 'white', top=True)
    coll.append({'pts': [[round(p[0], 2), round(p[2], 2)] for p in (F.p(-hu, 0, -hv), F.p(hu, 0, -hv), F.p(hu, 0, hv), F.p(-hu, 0, hv))], 'h': round(ridge, 2)})
    far.append(('b', round(F.x, 2), round(y0, 2), round(F.z, 2), round(W, 2), round(eave - y0, 2), round(D, 2), round(-math.atan2(F.sa, F.ca), 5)))
    far.append(('f', round(F.x, 2), round(eave, 2), round(F.z, 2), round(hu * 1.4142, 2), round(hv * 1.4142, 2), round(hu * 1.4142, 2), 0.3, round(ridge - eave, 2), round(-math.atan2(F.sa, F.ca), 5)))


def tower(acc, F, u_c, tw, y0, th, sh, coll, far, v_c=0.0, n=8):
    """정면 종탑: 사각 몸통(벽돌), 종 창, 팔각 첨탑(슬레이트), 십자가."""
    h = tw / 2
    v = v_c
    for (pa, pb, nn) in (((u_c - h, v + h), (u_c + h, v + h), (0, 1)), ((u_c + h, v - h), (u_c - h, v - h), (0, -1)), ((u_c + h, v + h), (u_c + h, v - h), (1, 0)), ((u_c - h, v - h), (u_c - h, v + h), (-1, 0))):
        quad(acc, F, pa, pb, y0, th * 0.62, 0xffffff, 'brick', nn)
        quad(acc, F, pa, pb, th * 0.62, th, 0xffffff, 'brickwin', nn, vmin=0.0, vmax=1.0)
    box(acc, F, u_c - h - 0.25, u_c + h + 0.25, v - h - 0.25, v + h + 0.25, th, th + 0.5, 0xd2cabb, 'white')
    # 첨탑 (n=8 팔각, n=4 사각뿔)
    R = h * 1.02 if n == 8 else (h + 0.35) * 1.4142
    off = math.pi / n
    tip = F.p(u_c, th + 0.5 + sh, v)
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n + off, 2 * math.pi * (i + 1) / n + off
        p0 = F.p(u_c + R * math.cos(a0), th + 0.5, v + R * math.sin(a0)); p1 = F.p(u_c + R * math.cos(a1), th + 0.5, v + R * math.sin(a1))
        mid = ((p0[0] + p1[0]) / 2 - tip[0], 0.0, (p0[2] + p1[2]) / 2 - tip[2])
        acc.poly([p0, p1, tip], 0xffffff, [uv('slate', 0, 0), uv('slate', 0.4, 0), uv('slate', 0.2, 1)], (mid[0], 0.4, mid[2]))
    # 십자가
    ct = th + 0.5 + sh
    box(acc, F, u_c - 0.08, u_c + 0.08, v - 0.08, v + 0.08, ct - 0.2, ct + 1.6, 0x3a3a3a, 'white')
    box(acc, F, u_c - 0.08, u_c + 0.08, v - 0.55, v + 0.55, ct + 0.9, ct + 1.08, 0x3a3a3a, 'white')
    coll.append({'pts': [[round(p[0], 2), round(p[2], 2)] for p in (F.p(u_c - h, 0, v - h), F.p(u_c + h, 0, v - h), F.p(u_c + h, 0, v + h), F.p(u_c - h, 0, v + h))], 'h': round(th, 2)})
    c = F.p(u_c, 0, v)
    far.append(('b', round(c[0], 2), round(y0, 2), round(c[2], 2), round(tw, 2), round(th - y0, 2), round(tw, 2), round(-math.atan2(F.sa, F.ca), 5)))
    far.append(('f', round(c[0], 2), round(th, 2), round(c[2], 2), round(h * 1.41, 2), round(h * 1.41, 2), 0.1, 0.1, round(sh + 0.5, 2), round(-math.atan2(F.sa, F.ca), 5)))
    return ct + 1.6


def church(data):
    acc = gp.Acc(); gp.ATL = acc
    coll, far = [], []
    y0 = data['gmin'] - 0.8
    gtop = data['gmax']
    style = data['style']
    win, plain, roof = ('brickwin', 'brick', 'slate') if style == 'gothic' else ('stonewin', 'stone', 'tile')
    top = 0
    for i, r in enumerate(data['rects']):
        F = gp.Frame(r['x'], r['z'], r['a'])
        main = i == 0
        eave = gtop + (data['eave'] if main else data['eave'] * 0.72)
        ridge = eave + r['d'] * data.get('pitch', 0.42 if style == 'gothic' else 0.32)
        # 기단 (지면 차 흡수)
        box(acc, F, -r['w'] / 2 - 0.3, r['w'] / 2 + 0.3, -r['d'] / 2 - 0.3, r['d'] / 2 + 0.3, y0, gtop + 0.45, 0xc8c0b2, 'stone', top=True)
        block(acc, F, r['w'], r['d'], gtop + 0.45, eave, ridge, win, plain, roof, coll, far, buttress=style == 'gothic')
        top = max(top, ridge)
        if main and data['tower'] > 0:
            tw = min(r['d'] * 0.5, 5.2)
            u_c = data['front'] * (r['w'] / 2 - tw / 2 + 0.6)
            v_c = data.get('towerV', 0) * (r['d'] / 2 - tw / 2 + 0.4)
            top = max(top, tower(acc, F, u_c, tw, gtop + 0.45, gtop + data['tower'], data['spire'], coll, far, v_c, data.get('capSides', 8)))
        if main and style == 'romanesque':
            # 정면 종 박공 (작은 종루)
            u_c = data['front'] * (r['w'] / 2)
            box(acc, F, u_c - 0.5 * data['front'] - 0.6, u_c - 0.5 * data['front'] + 0.6, -1.2, 1.2, ridge - 0.5, ridge + 2.6, 0xffffff, 'stone')
            top = max(top, ridge + 2.6)
    return acc, coll, far, top


def run(cid, img):
    data = json.load(open(os.path.join(BUILD, cid + '.json')))
    acc, coll, far, top = church(data)
    for ob in list(bpy.context.scene.objects): bpy.data.objects.remove(ob)
    m = gp.material('Church_Atlas', img, 0.82, repeat=True)
    ob = gp.make_obj('church', acc, m)
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    out = os.path.join(OUT, cid + '.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
                              export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='JPEG',
                              export_jpeg_quality=84, export_image_quality=84, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    meta = {'id': cid, 'coll': coll, 'far': far, 'top': round(top, 2), 'faces': len(acc.f)}
    json.dump(meta, open(os.path.join(BUILD, cid + '.meta.json'), 'w'))
    print(cid, 'faces', len(acc.f), 'coll', len(coll), 'far', len(far), '->', out)


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    ids = argv or sorted(f[:-5] for f in os.listdir(BUILD) if f.endswith('.json') and not f.endswith('.meta.json'))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    gp.BUILD = BUILD
    img = gp.save_png('church-atlas', np.concatenate([make_atlas(), np.ones((AT, AT, 1), np.float32)], axis=2))
    for cid in ids:
        if cid not in gp.STANDALONE:
            run(cid, img)
