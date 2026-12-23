"""
scripts/blender/gen_palaces.py, Blender 4.x 헤드리스 궁궐 전각 생성기 (MIT License)

입력: build/palaces/<id>.json (scripts/palaces/prepare_palaces.py, Overture/OSM footprint 기반)
출력: public/models/heroes/palace-<id>.glb + build/palaces/<id>.meta.json (충돌, 원거리 실루엣)

한국 궁궐 건축 문법 (치수는 footprint 비례 추정, 실측 아님):
  - 기단(장대석), 월대(근정전 2단, 중화전 등), 초석과 붉은 기둥(석간주), 창방과 공포 단청 띠,
  - 정면 분합문, 측면 회벽, 대문 판문, 행각은 복랑 가운데 벽, 정자와 누각은 개방 + 계자난간,
  - 지붕: 팔작, 우진각, 맞배, 모임. 오목한 지붕 물매, 안허리곡, 추녀 앙곡, 양성 바른 흰 용마루,
    내림, 추녀마루와 잡상, 합각벽, 서까래 단청 처마 밑면, 막새 줄. 무량각(강녕전 등)은 용마루 없음,
  - 중층(근정전, 근정문, 흥례문 등)은 아래 차양 지붕 + 위층 몸체 + 위 지붕, 경회루는 돌기둥 위 누마루,
  - 백골집(건청궁, 낙선재, 연경당 등)은 단청 없이 나무색, 선정전은 청기와,
  - 궁장(city_wall)과 내부 담: 장대석 하단, 회벽 상단, 기와 지붕 담장.
재질 3종 (그리기 3회): Palace_Atlas(단청, 문살, 석재 아틀라스 + 정점색), Palace_Giwa(반복 기와 텍스처 + 정점색),
  Night_Emissive(야간 처마 조명, A25 TOD 연동). LOD: 근거리 GLB + landmarks-meta farShapes 원거리 실루엣.

사용: blender --background --python-exit-code 1 --python scripts/blender/gen_palaces.py -- gyeongbokgung [...]
     또는 python(bpy 모듈) scripts/blender/gen_palaces.py gyeongbokgung
"""
import json
import math
import os
import sys

import bpy
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'scripts', 'blender'))
BUILD = os.path.join(ROOT, 'build', 'palaces')
OUT = os.path.join(ROOT, 'public', 'models', 'heroes')
# Standalone Blender models and their collision shapes are maintained together.
with open(os.path.join(ROOT, 'scripts/palaces/standalone.txt')) as f:
    STANDALONE = frozenset(f.read().split())

# ── 색 (sRGB hex) ─────────────────────────────────────────────────────────────
C_STONE = 0xcfc8bb
C_STONE_D = 0xb3ab9d
C_STONE_TOP = 0xd9d3c7
C_COLUMN = 0x8c3626      # 석간주 기둥
C_COLUMN_PLAIN = 0x8a6748
C_BASE = 0xc9c2b4        # 초석
C_WHITE = 0xffffff
C_RIDGE_W = 0xe9e5dc     # 양성 바름
C_RIDGE_T = 0x3e4348
C_GIWA = 0x8f949a        # 기와 텍스처 곱 (텍스처 자체가 어두움)
C_GIWA_BLUE = 0x6fa0a8
C_WALL_UP = 0xd9cdb6
C_WALL_TOP = 0x8b8f94
C_RAIL = 0x7c2c20
C_RAIL_PLAIN = 0x7a5d42
C_JAPSANG = 0x5e646b
C_FLOOR = 0x9c7a58       # 마루
C_GLOW = 0xffd08a
BLUE_V = 0x2c4f8a


def lin(h):
    c = [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]
    return tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (1.0,)


# ── 띠 아틀라스 (1024², 아래가 v=0): 띠마다 가로 전체 폭, u는 반복(REPEAT)이라 긴 면도 사각형 하나 ──
AT = 1024
STRIPS = [  # 이름, 높이(px), u 1회 = 실제 길이(m) 의미
    ('white', 16), ('plaster', 32), ('floorwood', 32), ('plainband', 32), ('tileend', 48), ('ashlar', 80),
    ('band', 96), ('gongpo', 160), ('rafter', 96), ('wall', 128), ('gate', 96), ('gable', 48), ('doors', 160),
]
REG = {}
_y = 0
for _n, _h in STRIPS:
    REG[_n] = (0, _y, AT, _y + _h)
    _y += _h
assert _y <= AT

# Precincts with the taller royal atlas (tex/palace-royal.jpg, painted by palace_textures.py):
# green lattice doors, real bracket shapes, name boards, ramp and rank stones, and a night map
# of the same layout (tex/palace-royal-glow.jpg). The landmark manager only lights it after dark.
ROYAL_PIDS = {'gyeongbokgung'}
from palace_textures import MISC, ROYAL as ROYAL_STRIPS, SPAN  # noqa: E402
LEGACY = dict(REG=REG, AT=AT, STONE=(C_STONE, C_STONE_D, C_STONE_TOP), COLUMN=C_COLUMN, RIDGE=C_RIDGE_W)
ROYAL_MODE = False


def set_layout(royal):
    global REG, AT, ROYAL_MODE, C_STONE, C_STONE_D, C_STONE_TOP, C_COLUMN, C_RIDGE_W
    ROYAL_MODE = royal
    if not royal:
        REG, AT = LEGACY['REG'], LEGACY['AT']
        C_STONE, C_STONE_D, C_STONE_TOP = LEGACY['STONE']
        C_COLUMN, C_RIDGE_W = LEGACY['COLUMN'], LEGACY['RIDGE']
        return
    AT, y, REG = 2048, 0, {}
    for n, h in ROYAL_STRIPS:
        REG[n] = (0, y, AT, y + h)
        y += h
    # Grey granite, and darker red-brown lacquer than the older palette (compared with the KHS survey models)
    C_STONE, C_STONE_D, C_STONE_TOP = 0xc9c6bf, 0xaeaba4, 0xbdbab3
    C_COLUMN, C_RIDGE_W = 0x7c2f24, 0xc9c3b6


# Main halls with measured proportions: metres read off the Korea Heritage Service survey models in
# public/models/khs, moved to the heights they stand at in src/landmarks/palace-detail.js (yaw and centre
# already agree). The simple model then has the outline of the survey that replaces it nearby.
# board: name, width, foot, head, distance from the wall line, lean.
SURVEY = {
    '근정전': dict(Wc=30.0, Dc=21.0, W=39.8, D=31.2, floor=1.74, hc=4.37, band=.72, eave=8.53, lift=1.3,
                Wu=26.9, Du=17.9, pent_top=10.95, y2=12.48, band2=.6, eave2=14.63, lift2=1.5, W2=38.0, D2=28.6,
                ridge=21.5, jap=7, nu=5, nv=5, board=('勤政殿', 4.4, 13.2, 14.75, 2.0, .75)),
    '근정문': dict(Wc=14.6, Dc=7.3, W=21.4, D=14.1, floor=.33, hc=4.17, band=.45, eave=6.1, lift=1.0,
                Wu=12.9, Du=5.6, pent_top=7.9, y2=9.0, band2=.42, eave2=10.75, lift2=.95, W2=20.6, D2=13.1,
                ridge=14.2, jap=7, nu=3, nv=2, board=('勤政門', 3.9, 9.35, 10.7, .55, .75)),
    '경회루': dict(Wc=33.8, Dc=28.2, W=42.1, D=36.6, hc=2.88, band=.62, eave=8.4, lift=1.5, ridge=19.8, jap=11,
                xg=14.9, tg=.32, nu=7, nv=5, board=('慶會樓', 4.2, 6.75, 8.2, .5, .7)),
}


def make_atlas():
    rng = np.random.default_rng(7)
    img = np.ones((AT, AT, 3), np.float32)

    def rect(x0, y0, x1, y1, col):
        img[max(0, int(y0)):int(y1), max(0, int(x0)):int(x1)] = np.array(col, np.float32) / 255

    def fill(name, col):
        x0, y0, x1, y1 = REG[name]
        rect(x0, y0, x1, y1, col)

    def noise(name, amp):
        x0, y0, x1, y1 = REG[name]
        img[y0:y1, x0:x1] *= (1 + amp * (rng.random((y1 - y0, x1 - x0, 1)) - 0.5)).astype(np.float32)

    def disk(cx, cy, rr, col, clip):
        x0, y0, x1, y1 = clip
        yy, xx = np.ogrid[y0:y1, x0:x1]
        m = (xx - cx) ** 2 + (yy - cy) ** 2 <= rr * rr
        sub = img[y0:y1, x0:x1]
        sub[m] = np.array(col, np.float32) / 255

    GREEN = (64, 124, 98); DGREEN = (38, 86, 70); BLUE = (44, 78, 128); RED = (164, 52, 38)
    YEL = (214, 168, 70); WHITE = (236, 232, 220); BLACK = (34, 34, 36); PINK = (204, 120, 112)
    fill('white', (255, 255, 255))
    fill('plaster', (238, 232, 218)); noise('plaster', 0.06)
    fill('floorwood', (168, 132, 96)); noise('floorwood', 0.12)
    for gx in range(0, AT, 128): rect(gx, REG['floorwood'][1], gx + 3, REG['floorwood'][3], (120, 92, 66))
    fill('plainband', (156, 120, 84)); noise('plainband', 0.15)
    # 막새 줄 (1024 px = 4 m, 수막새 원 32개)
    x0, y0, x1, y1 = REG['tileend']
    fill('tileend', (70, 74, 78))
    for gx in range(0, AT, 32):
        disk(gx + 16, y0 + 30, 12, (118, 122, 126), REG['tileend'])
        disk(gx + 16, y0 + 30, 5, (88, 92, 96), REG['tileend'])
    rect(0, y0, AT, y0 + 12, (52, 56, 60))
    # 장대석 2켜 (1024 px = 4 m)
    x0, y0, x1, y1 = REG['ashlar']
    fill('ashlar', (206, 200, 188))
    mid = (y0 + y1) // 2
    rect(0, mid - 2, AT, mid + 2, (150, 144, 134)); rect(0, y1 - 3, AT, y1, (150, 144, 134))
    for gx in range(0, AT, 256): rect(gx, y0, gx + 3, mid, (150, 144, 134))
    for gx in range(128, AT, 256): rect(gx, mid, gx + 3, y1, (150, 144, 134))
    noise('ashlar', 0.12)
    # 창방 단청 (1024 px = 한 칸): 녹색 바탕, 양끝 머리초, 가운데 금문
    x0, y0, x1, y1 = REG['band']
    fill('band', GREEN)
    rect(0, y0, AT, y0 + 7, DGREEN); rect(0, y1 - 7, AT, y1, DGREEN)
    cy = (y0 + y1) // 2
    for ex in (0, AT - 230):
        rect(ex, y0 + 7, ex + 230, y1 - 7, BLUE)
        for k, col in enumerate((WHITE, RED, YEL, WHITE, BLUE)):
            disk(ex + 115, cy, 38 - k * 8, col, (ex, y0, ex + 230, y1))
        for k in range(5):
            rect(ex + 10 + k * 45, y0 + 10, ex + 24 + k * 45, y0 + 22, PINK)
            rect(ex + 10 + k * 45, y1 - 22, ex + 24 + k * 45, y1 - 10, PINK)
    for k in range(260, AT - 260, 44): rect(k, cy - 9, k + 26, cy + 9, YEL)
    rect(0, y0, 6, y1, BLACK); rect(AT - 6, y0, AT, y1, BLACK)
    # 다포 공포대 (1024 px = 한 칸, 공포 3조)
    x0, y0, x1, y1 = REG['gongpo']
    fill('gongpo', (30, 58, 50))
    cw = AT // 3
    for i in range(3):
        bx = i * cw + cw // 2
        for lvl, (hw, col) in enumerate(((120, GREEN), (92, BLUE), (66, GREEN), (40, RED))):
            yb = y0 + 10 + lvl * 36
            rect(bx - hw, yb, bx + hw, yb + 26, col)
            rect(bx - hw, yb, bx + hw, yb + 5, DGREEN)
            rect(bx - hw - 10, yb + 5, bx - hw, yb + 22, (200, 180, 120))
            rect(bx + hw, yb + 5, bx + hw + 10, yb + 22, (200, 180, 120))
        rect(bx - 22, y0 + 2, bx + 22, y0 + 10, YEL)
    rect(0, y1 - 12, AT, y1, DGREEN)
    noise('gongpo', 0.08)
    # 서까래 밑면 (1024 px = 4 m, 서까래 0.32 m 간격)
    x0, y0, x1, y1 = REG['rafter']
    fill('rafter', (204, 196, 176))
    for gx in range(0, AT, 80):
        rect(gx + 10, y0, gx + 58, y1, GREEN)
        rect(gx + 10, y0, gx + 58, y0 + 18, BLUE)
        rect(gx + 16, y0 + 4, gx + 52, y0 + 13, YEL)
        rect(gx + 10, y0 + 18, gx + 58, y0 + 24, RED)
    noise('rafter', 0.06)
    # 회벽 칸 (1024 px = 한 칸): 붉은 기둥선, 인방, 흰 벽, 아래 화방
    x0, y0, x1, y1 = REG['wall']
    fill('wall', (128, 46, 34))
    rect(40, y0 + 34, AT - 40, y1 - 26, (236, 230, 214))
    rect(40, y0 + 6, AT - 40, y0 + 28, (190, 174, 150))
    rect(40, (y0 + y1) // 2 + 4, AT - 40, (y0 + y1) // 2 + 12, (128, 46, 34))
    noise('wall', 0.05)
    # 판문 (1024 px = 한 칸, 두 짝)
    x0, y0, x1, y1 = REG['gate']
    fill('gate', (150, 48, 34))
    for gx in range(0, AT, 64): rect(gx, y0, gx + 4, y1, (110, 34, 26))
    for gy in (y0 + 16, y0 + 48, y0 + 80):
        for gx in range(24, AT - 16, 60): rect(gx, gy, gx + 10, gy + 6, (210, 176, 96))
    rect(AT // 2 - 5, y0, AT // 2 + 5, y1, (60, 24, 20))
    noise('gate', 0.06)
    # 합각 (1024 px = 4 m)
    x0, y0, x1, y1 = REG['gable']
    # 합각 널판: 짙은 석간주 바탕에 세로 널 이음, 아래쪽 띠만 밝은 테 (화려한 무늬 대신 실제 합각처럼 차분하게)
    fill('gable', (112, 42, 32))
    for gx in range(0, AT, 26): rect(gx, y0, gx + 2, y1, (78, 28, 22))
    rect(0, y0, AT, y0 + 4, (196, 184, 156))
    noise('gable', 0.04)
    # 분합문 (1024 px = 한 칸, 4짝 띠살 + 궁판)
    x0, y0, x1, y1 = REG['doors']
    fill('doors', (128, 46, 34))
    lw = AT // 4
    for i in range(4):
        lx0, lx1 = i * lw + 14, (i + 1) * lw - 14
        rect(lx0, y0 + 40, lx1, y1 - 8, (226, 214, 190))
        for gx in range(lx0 + 6, lx1, 14): rect(gx, y0 + 40, gx + 3, y1 - 8, (120, 44, 32))
        for gy in (y0 + 58, y0 + 64, y0 + 98, y0 + 104, y1 - 32, y1 - 26): rect(lx0, gy, lx1, gy + 3, (120, 44, 32))
        rect(lx0, y0 + 6, lx1, y0 + 34, (112, 40, 30))
        rect(lx0 + 12, y0 + 12, lx1 - 12, y0 + 28, (140, 56, 40))
    rect(0, y0, AT, y0 + 4, (70, 30, 24))
    rect(0, y0, 10, y1, (90, 34, 26)); rect(AT - 10, y0, AT, y1, (90, 34, 26))
    noise('doors', 0.05)
    a = np.ones((AT, AT, 4), np.float32)
    a[:, :, :3] = np.clip(img, 0, 1)
    return a


def make_giwa():
    """반복 기와 (256², u: 골 4줄, v: 경사 방향 4켜)."""
    S = 256
    u = (np.arange(S) + 0.5) / S
    v = (np.arange(S) + 0.5) / S
    U, V = np.meshgrid(u, v)
    ph = (U * 4) % 1.0
    ridge = np.clip(np.cos((ph - 0.5) * math.pi) ** 0.7, 0, 1)        # 수키와 볼록
    gut = np.clip(1 - np.abs(ph - 0.0) * 8, 0, 1) + np.clip(1 - np.abs(ph - 1.0) * 8, 0, 1)
    course = (V * 4) % 1.0
    lap = np.clip((course - 0.86) * 10, 0, 1)                          # 켜 이음 그림자
    base = 0.34 + 0.30 * ridge - 0.16 * gut - 0.10 * lap
    rng = np.random.default_rng(3)
    base *= 1 + 0.06 * (rng.random((S, S)) - 0.5)
    a = np.ones((S, S, 4), np.float32)
    for k, t in enumerate((1.0, 1.02, 1.06)):
        a[:, :, k] = np.clip(base * t, 0, 1)
    return a


def save_png(name, arr):
    h, w = arr.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=False)
    img.pixels.foreach_set(arr.ravel())
    p = os.path.join(BUILD, name + '.png')
    img.filepath_raw = p
    img.file_format = 'PNG'
    img.save()
    return img


def uvr(name, u, v):
    """u: 반복 좌표(1 = 띠 한 벌), v: 0..1 띠 안 (가장자리 2 px 여백)."""
    x0, y0, x1, y1 = REG[name]
    m = 2.0
    if ROYAL_MODE:
        if name in ('white', 'lacquer'): u, v = .5, .5   # flat colour: one texel, no bleeding from the strip beside it
        u /= SPAN.get(name, 1)                           # several bays are painted side by side
    return (u, (y0 + m + (y1 - y0 - 2 * m) * min(1, max(0, v))) / AT)


def quad_uv(name, u0, u1):
    return [uvr(name, u0, 0), uvr(name, u1, 0), uvr(name, u1, 1), uvr(name, u0, 1)]


# ── 지오메트리 누적기 (three 좌표: X 동, Y 위, Z 남) ───────────────────────────
class Acc:
    def __init__(self):
        self.v, self.f, self.c, self.uv, self.sm = [], [], [], [], []

    def poly(self, pts, col, uvs=None, hint=None, smooth=False):
        pts = [tuple(map(float, p)) for p in pts]
        if hint is not None and len(pts) >= 3:
            n = None
            for i in range(1, len(pts) - 1):
                a = np.subtract(pts[i], pts[0]); b = np.subtract(pts[i + 1], pts[0])
                cr = np.cross(a, b)
                if np.linalg.norm(cr) > 1e-9: n = cr; break
            if n is None: return
            if np.dot(n, hint) < 0:
                pts = pts[::-1]
                if uvs: uvs = uvs[::-1]
        b = len(self.v)
        self.v.extend(pts)
        self.f.append(tuple(range(b, b + len(pts))))
        self.sm.append(smooth)
        cc = lin(col) if isinstance(col, int) else col
        self.c.extend([cc] * len(pts))
        self.uv.extend(uvs if uvs else [((0.03, 8 / 2048) if ROYAL_MODE else (0.03, 0.03))] * len(pts))


ATL, GIWA, GLOW = Acc(), Acc(), Acc()
COLL = []
FAR = []


class Frame:
    """직사각형 로컬 프레임: u 주축(용마루 방향), v 깊이, 원점 (x, z), 각 a."""

    def __init__(self, x, z, a):
        self.x, self.z, self.ca, self.sa = x, z, math.cos(a), math.sin(a)

    def p(self, u, y, v):
        return (self.x + u * self.ca - v * self.sa, y, self.z + u * self.sa + v * self.ca)

    def d(self, du, dv):
        return (du * self.ca - dv * self.sa, 0.0, du * self.sa + dv * self.ca)


def box(F, u0, u1, v0, v1, y0, y1, col, reg='white', top=True, sides=(1, 1, 1, 1), tile=0.0, topcol=None, topreg=None, bottom=False):
    """프레임 정렬 상자. tile>0이면 옆면을 tile m마다 나눠 아틀라스 영역을 반복."""
    def side(pa, pb, n):  # pa, pb: (u, v)
        L = math.hypot(pb[0] - pa[0], pb[1] - pa[1])
        ku = L / tile if tile > 0 else 1
        ATL.poly([F.p(pa[0], y0, pa[1]), F.p(pb[0], y0, pb[1]), F.p(pb[0], y1, pb[1]), F.p(pa[0], y1, pa[1])], col,
                 quad_uv(reg, 0, ku), F.d(*n))
    if sides[0]: side((u0, v1), (u1, v1), (0, 1))
    if sides[1]: side((u1, v0), (u0, v0), (0, -1))
    if sides[2]: side((u1, v1), (u1, v0), (1, 0))
    if sides[3]: side((u0, v0), (u0, v1), (-1, 0))
    if top:
        tr = topreg or 'white'
        ATL.poly([F.p(u0, y1, v0), F.p(u1, y1, v0), F.p(u1, y1, v1), F.p(u0, y1, v1)], topcol or col,
                 [uvr(tr, 0, 0), uvr(tr, 1, 0), uvr(tr, 1, 1), uvr(tr, 0, 1)], (0, 1, 0))
    if bottom:
        ATL.poly([F.p(u0, y0, v0), F.p(u1, y0, v0), F.p(u1, y0, v1), F.p(u0, y0, v1)], col, None, (0, -1, 0))


def column(F, u, v, y0, y1, r, col, n=8):
    pts = [(u + r * math.cos(2 * math.pi * (i + 0.5) / n), v + r * math.sin(2 * math.pi * (i + 0.5) / n)) for i in range(n)]
    lac = [uvr('lacquer', .5, .5)] * 4 if ROYAL_MODE and isinstance(col, int) and col == C_COLUMN else None
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]
        nm = ((a[0] + b[0]) / 2 - u, (a[1] + b[1]) / 2 - v)
        ATL.poly([F.p(a[0], y0, a[1]), F.p(b[0], y0, b[1]), F.p(b[0], y1, b[1]), F.p(a[0], y1, a[1])], col, lac, F.d(*nm), smooth=True)


def taper(F, u, v, y0, y1, a0, b0, a1, b1, col, top=True):
    # a, b: half sizes along u and v at the foot and at the head
    lo = [(-a0, b0), (a0, b0), (a0, -b0), (-a0, -b0)]; hi = [(-a1, b1), (a1, b1), (a1, -b1), (-a1, -b1)]
    for i, n in enumerate(((0, 1), (1, 0), (0, -1), (-1, 0))):
        j = (i + 1) % 4
        ATL.poly([F.p(u + lo[i][0], y0, v + lo[i][1]), F.p(u + lo[j][0], y0, v + lo[j][1]),
                  F.p(u + hi[j][0], y1, v + hi[j][1]), F.p(u + hi[i][0], y1, v + hi[i][1])], col, None, F.d(*n))
    if top: ATL.poly([F.p(u + a, y1, v + b) for a, b in hi], col, None, (0, 1, 0))


def slope_bar(F, u0, u1, v0, y0, v1, y1, h, col, uvs=None):
    # Stone bar lying on a flight of steps, from (v0, y0) down to (v1, y1), h above that line
    q = [F.p(u0, y1 + h, v1), F.p(u1, y1 + h, v1), F.p(u1, y0 + h, v0), F.p(u0, y0 + h, v0)]
    ATL.poly(q, col, uvs, (0, 1, 0))
    for u, n in ((u0, -1), (u1, 1)):
        ATL.poly([F.p(u, y0 + h, v0), F.p(u, y1 + h, v1), F.p(u, y1 - .4, v1), F.p(u, y0 - .4, v0)], col, None, F.d(n, 0))
    ATL.poly([F.p(u0, y1 - .4, v1), F.p(u1, y1 - .4, v1), F.p(u1, y1 + h, v1), F.p(u0, y1 + h, v1)], col, None, F.d(0, 1))


def lump(F, u, v, y0, ru, rv, h, col, n=6):
    # Rounded stone beast part: a domed barrel
    rings = [(1, 0), (1.06, .5), (.62, .9)]
    P = lambda r, t, i: F.p(u + ru * r * math.cos(2 * math.pi * i / n), y0 + h * t, v + rv * r * math.sin(2 * math.pi * i / n))
    for (r0, t0), (r1, t1) in zip(rings, rings[1:]):
        for i in range(n):
            a = 2 * math.pi * (i + .5) / n; d = F.d(math.cos(a), math.sin(a))
            ATL.poly([P(r0, t0, i), P(r0, t0, i + 1), P(r1, t1, i + 1), P(r1, t1, i)], col, None, (d[0], .3, d[2]), smooth=True)
    ATL.poly([P(.62, .9, i) for i in range(n)], col, None, (0, 1, 0), smooth=True)


def misc_uv(name, v0=0, v1=1):
    a, b = MISC[name]
    return [uvr('misc', (a + 2) / AT, v0), uvr('misc', (b - 2) / AT, v0), uvr('misc', (b - 2) / AT, v1), uvr('misc', (a + 2) / AT, v1)]


def brackets(F, W, D, y0, y1, out, nu, nv, relief=False):
    # Bracket course leaning out from the lintel to the eave, so no sky shows between wall and roof
    a, b, A, B = W / 2 + .12, D / 2 + .12, W / 2 + out, D / 2 + out
    for (p0, p1, q1, q0, n, k) in (((-a, b), (a, b), (A, B), (-A, B), (0, 1), nu), ((a, -b), (-a, -b), (-A, -B), (A, -B), (0, -1), nu),
                                ((a, b), (a, -b), (A, -B), (A, B), (1, 0), nv), ((-a, -b), (-a, b), (-A, B), (-A, -B), (-1, 0), nv)):
        P = lambda p, y: F.p(p[0], y, p[1])
        g = (out - .12) / math.dist(p0, p1)          # the pattern keeps its scale, the corners are cut
        ATL.poly([P(p0, y0), P(p1, y0), P(q1, y1), P(q0, y1)], C_WHITE,
                 [uvr('gongpo', 0, 0), uvr('gongpo', k, 0), uvr('gongpo', k * (1 + g), 1), uvr('gongpo', -k * g, 1)], F.d(*n))
        if not relief: continue
        m = 3 * k                                    # stacked tongue ends, one column to each painted set
        for i in range(m):
            t = (i + .5) / m
            for f, col in ((.36, 0x6f9c80), (.66, 0x3f6d8c), (.92, 0x7fae8e)):
                c = [(p0[j] + (p1[j] - p0[j]) * t) * (1 - f) + (q0[j] + (q1[j] - q0[j]) * t) * f for j in (0, 1)]
                y = y0 + (y1 - y0) * f; r = .34
                u0, u1 = (c[0] - .11, c[0] + .11) if n[1] else sorted((c[0], c[0] + n[0] * r))
                v0, v1 = (c[1] - .11, c[1] + .11) if n[0] else sorted((c[1], c[1] + n[1] * r))
                box(F, u0, u1, v0, v1, y - .19, y, col, top=False, bottom=True,
                    sides=(n[1] > 0, n[1] < 0, n[0] > 0, n[0] < 0))


def name_board(F, key, width, y0, y1, v, lean):
    # Painted board leaning out under the eave
    a = width / 2; q = [(-a, y0, v), (a, y0, v), (a, y1, v + lean), (-a, y1, v + lean)]
    ATL.poly([F.p(*p) for p in q], C_WHITE, misc_uv(key), F.d(0, 1))
    ATL.poly([F.p(u, y, w - .12) for u, y, w in q], 0x3a2a22, None, F.d(0, -1))
    for (i, j, n) in ((0, 1, (0, -1, 0)), (1, 2, F.d(1, 0)), (2, 3, (0, 1, 0)), (3, 0, F.d(-1, 0))):
        (a0, b0, c0), (a1, b1, c1) = q[i], q[j]
        ATL.poly([F.p(a0, b0, c0), F.p(a1, b1, c1), F.p(a1, b1, c1 - .12), F.p(a0, b0, c0 - .12)], 0x4d7560, None, n)


def grid_columns(W, D, bay_u, bay_v):
    nu = max(1, round(W / bay_u))
    nv = max(1, round(D / bay_v))
    us = [-W / 2 + W * i / nu for i in range(nu + 1)]
    vs = [-D / 2 + D * j / nv for j in range(nv + 1)]
    return us, vs


# ── 지붕 ──────────────────────────────────────────────────────────────────────
def g_prof(t):
    return 0.52 * t + 0.48 * t * t


def roof(F, W, D, ye, yr, kind, tint=C_GIWA, ridge=True, thick=0.32, soffit_to=0.3, japsang=0, plain=False, gable_inset=0.4, lift=None, royal_tomb=False, fascia=None, shape=None, fascia_reg='band'):
    """W×D 처마 외곽, ye 처마 높이(가운데), yr 용마루 높이. kind: paljak, ujingak, matbae, pyramid."""
    # lift: 추녀 끝 솟음(m). 주지 않으면 궁궐 비례, 민가(minga)는 낮게 준다
    if lift is None: lift = min(1.6, 0.045 * W + 0.15) if kind != 'matbae' else 0.12
    bowL = 0.02 * W if kind != 'matbae' else 0.0
    bowS = 0.02 * D
    if kind == 'paljak':
        tg = 0.58; xg = max(0.8, W / 2 - D * 0.5 * 0.7)
    elif kind == 'ujingak':
        tg = 1.0; xg = max(0.4, W / 2 - D / 2 * 0.9)
    elif kind == 'pyramid':
        tg = 1.0; xg = 0.0
    else:
        tg = 0.0; xg = W / 2
    if shape: xg, tg = shape
    zg = D / 2 * (1 - tg)
    H = yr - ye

    def Y(s, t, lifted=True):
        L = lift * abs(s) ** 2.6 * max(0.0, 1 - t / (tg if tg > 0 else 1)) ** 2 if lifted else 0
        return ye + H * g_prof(t) + L

    gcol = lin(tint)
    nsL = 1 if kind == 'matbae' else max(3, min(8, round(W / 5.5)))
    nsS = max(2, min(5, round(D / 5.0)))
    NT = 4 if kind != 'matbae' else 2
    under = lin(0xffffff)

    def emit_face(P, ns, nt, t0, t1, outward, uscale, vlen, soff=True, sreg='rafter'):
        # P(s, t) -> point; 그리드
        rows = []
        for j in range(nt + 1):
            t = t0 + (t1 - t0) * j / nt
            rows.append([P(-1 + 2 * i / ns, t) for i in range(ns + 1)])
        for j in range(nt):
            for i in range(ns):
                a, b, c, d = rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]
                ta = t0 + (t1 - t0) * j / nt; tb = t0 + (t1 - t0) * (j + 1) / nt
                sa = -1 + 2 * i / ns; sb = -1 + 2 * (i + 1) / ns
                uvs = [(sa * uscale, ta * vlen), (sb * uscale, ta * vlen), (sb * uscale, tb * vlen), (sa * uscale, tb * vlen)]
                n = np.cross(np.subtract(b, a), np.subtract(d, a))
                if np.linalg.norm(n) < 1e-8:
                    n = np.cross(np.subtract(c, b), np.subtract(a, b))
                hint = (n[0], abs(n[1]) + 1e-3, n[2])
                GIWA.poly([a, b, c, d], gcol, uvs, (outward[0] * 0.3 + hint[0] * 0, 1.0, outward[2] * 0.3))
        if soff and soffit_to > 0:
            # 처마 밑면 (서까래)
            r0 = rows[0]
            tw = t0 + (t1 - t0) * min(1, soffit_to / max(1e-3, (t1 - t0)))
            r1 = [P(-1 + 2 * i / ns, tw) for i in range(ns + 1)]
            for i in range(ns):
                a, b = r0[i], r0[i + 1]
                c, d = r1[i + 1], r1[i]
                q = [(a[0], a[1] - thick, a[2]), (b[0], b[1] - thick, b[2]), (c[0], c[1] - thick, c[2]), (d[0], d[1] - thick, d[2])]
                wl = math.dist((a[0], a[2]), (b[0], b[2])) / 4.0
                ATL.poly(q, under if not plain else lin(0xc8b49a), quad_uv(sreg, 0, wl), (0, -1, 0))
                if fascia is not None:
                    # Finish the inner ends of the raised rafters against the
                    # upper frame, so no strip of sky shows beneath the roof.
                    a0, a1 = q[3], q[2]
                    ATL.poly([a0, a1, (a1[0], fascia, a1[2]), (a0[0], fascia, a0[2])],
                             C_WHITE, quad_uv(fascia_reg, 0, 1), outward)
                # 막새 (처마 끝 세움면)
                f = [a, b, (b[0], b[1] - thick, b[2]), (a[0], a[1] - thick, a[2])]
                ATL.poly(f, C_WHITE, [uvr('tileend', 0, 1), uvr('tileend', wl, 1), uvr('tileend', wl, 0), uvr('tileend', 0, 0)], outward)

    for sg in (1, -1):  # 앞(+v), 뒤(-v) 긴 면
        out = F.d(0, sg)

        def PL(s, t, sg=sg):
            if tg > 0 and t <= tg:
                k = t / tg
                eu, ev = s * W / 2, sg * (D / 2 - bowL * (1 - s * s))
                tu, tv = s * xg, sg * zg
                u = eu + (tu - eu) * k; v = ev + (tv - ev) * k
            else:
                k = (t - tg) / (1 - tg) if tg < 1 else 1
                u = s * (xg if tg > 0 else W / 2); v = sg * zg * (1 - k) if tg > 0 else sg * (D / 2) * (1 - t)
            return F.p(u, Y(s, t), v)
        slope = math.hypot(D / 2, H)
        if kind == 'matbae':
            emit_face(PL, nsL, NT, 0, 1, out, W / 2 / 1.35, slope / 1.35)
        else:
            emit_face(PL, nsL, max(2, round(NT * tg)) if tg < 1 else NT, 0, tg, out, W / 2 / 1.35, slope * tg / 1.35)
            if tg < 1:
                emit_face(PL, max(2, round(nsL * xg / (W / 2))), max(2, NT - round(NT * tg)), tg, 1, out, xg / 1.35, slope * (1 - tg) / 1.35, soff=False)
    if kind != 'matbae':
        for sg in (1, -1):  # 좌우 합각/추녀 면
            out = F.d(sg, 0)

            def PS(s, t, sg=sg):
                k = t / tg
                eu, ev = sg * (W / 2 - bowS * (1 - s * s)), s * D / 2
                tu, tv = sg * xg, s * zg
                return F.p(eu + (tu - eu) * k, Y(s, t), ev + (tv - ev) * k)
            emit_face(PS, nsS, NT if tg >= 1 else max(2, round(NT * tg)), 0, tg, out, D / 2 / 1.35, math.hypot(W / 2 - xg, H * g_prof(tg)) / 1.35)
    # 합각벽 / 맞배 박공
    if kind in ('paljak', 'matbae'):
        for sg in (1, -1):
            gu = sg * (xg - gable_inset) if kind == 'paljak' else sg * (W / 2 - 0.55)
            t0 = tg
            steps = 4
            pts_l, pts_r = [], []
            for j in range(steps + 1):
                t = t0 + (1 - t0) * j / steps
                vz = zg * (1 - (t - t0) / (1 - t0)) if kind == 'paljak' else D / 2 * (1 - t)
                y = Y(1, t, False) - 0.15
                pts_l.append(F.p(gu, y, -vz)); pts_r.append(F.p(gu, y, vz))
            for j in range(steps):
                quad = [pts_l[j], pts_r[j], pts_r[j + 1], pts_l[j + 1]]
                gw = 2 * zg / 4.0 if kind == 'paljak' else D / 4.0
                vv = [(0, j / steps), (gw, j / steps), (gw, (j + 1) / steps), (0, (j + 1) / steps)]
                ATL.poly(quad, C_WHITE if not plain else lin(0xa98a68), [uvr('gable' if not plain else 'plainband', a, b) for a, b in vv], F.d(sg, 0))
    # 용마루
    hr = min(1.1, 0.35 + 0.025 * D) * (.8 if ROYAL_MODE else 1)
    if ridge and kind != 'pyramid':
        ru = (xg if tg > 0 else W / 2) + 0.15
        wr = 0.30 + 0.01 * D
        box(F, -ru, ru, -wr, wr, yr - 0.25, yr + hr, C_RIDGE_W, topcol=C_RIDGE_T)
        for sg in ((1, -1) if japsang else ()):  # 취두: 기와색, 아래 넓고 위로 좁아지며 바깥으로 살짝 들린 2단
            th = 0.28 + 0.012 * D
            ch_y0 = (yr + hr) if royal_tomb else (yr + hr - 0.1)
            box(F, sg * ru - 0.28, sg * ru + 0.28, -wr, wr, ch_y0, yr + hr + th, C_JAPSANG)
            box(F, sg * (ru + 0.06) - 0.17, sg * (ru + 0.06) + 0.17, -wr * 0.7, wr * 0.7, yr + hr + th, yr + hr + th * 1.7, C_JAPSANG)
    elif kind == 'pyramid':
        box(F, -0.35, 0.35, -0.35, 0.35, yr - 0.1, yr + 0.9, C_RIDGE_T)
    elif not ridge and kind != 'matbae':
        # 무량각: 둥근 마루 대신 낮은 회색 덮개
        ru = xg + 0.1
        box(F, -ru, ru, -0.4, 0.4, yr - 0.2, yr + 0.18, 0x6b7076)
    # 추녀마루 (+ 잡상)
    if kind in ('paljak', 'ujingak', 'pyramid'):
        for su in (1, -1):
            for sv in (1, -1):
                tt = tg if kind == 'paljak' else 1.0
                path = []
                nseg_h = 2 if japsang else 1
                for j in range(nseg_h + 1):
                    t = tt * j / nseg_h
                    k = t / tg if tg > 0 else 0
                    u = su * (W / 2 + (xg - W / 2) * k)
                    v = sv * (D / 2 + (zg - D / 2) * k)
                    path.append((u, Y(1, t), v))
                ridge_strip(F, path, 0.22, 0.32)
                if japsang:
                    for m in range(japsang):
                        k = (m + 1.3) / (japsang + 3) * 0.55
                        tj = tt * k
                        kj = tj / tg if tg > 0 else 0
                        u = su * (W / 2 + (xg - W / 2) * kj)
                        v = sv * (D / 2 + (zg - D / 2) * kj)
                        y = Y(1, tj)
                        if japsang == 11 and not ROYAL_MODE:  # 경회루: 꺾인 추녀마루 위에 몸통과 머리 실루엣
                            box(F, u - 0.14, u + 0.14, v - 0.14, v + 0.14, y + 0.18, y + 0.56, C_JAPSANG)
                            box(F, u - 0.11, u + 0.11, v - 0.11, v + 0.11, y + 0.56, y + 0.76, C_JAPSANG)
                        elif ROYAL_MODE:
                            taper(F, u, v, y + .2, y + .72, .13, .13, .05, .05, 0x3c4044, top=False)
                        else:
                            box(F, u - 0.10, u + 0.10, v - 0.10, v + 0.10, y + 0.16, y + 0.48, C_JAPSANG, top=False)
        if kind == 'paljak':  # 내림마루 (합각 위 박공선)
            for su in (1, -1):
                for sv in (1, -1):
                    ng = 2 if japsang else 1
                    path = [(su * xg, Y(1, tg + (1 - tg) * j / ng, False), sv * zg * (1 - j / ng)) for j in range(ng + 1)]
                    ridge_strip(F, path, 0.2, 0.3)
    return xg, tg


def ridge_strip(F, path, hw, h):
    for j in range(len(path) - 1):
        (u0, y0, v0), (u1, y1, v1) = path[j], path[j + 1]
        du, dv = u1 - u0, v1 - v0
        L = math.hypot(du, dv) or 1
        nu, nv = -dv / L * hw, du / L * hw
        a0, a1 = F.p(u0 + nu, y0 + 0.05, v0 + nv), F.p(u1 + nu, y1 + 0.05, v1 + nv)
        b0, b1 = F.p(u0 - nu, y0 + 0.05, v0 - nv), F.p(u1 - nu, y1 + 0.05, v1 - nv)
        t0, t1 = F.p(u0, y0 + h, v0), F.p(u1, y1 + h, v1)
        ATL.poly([a0, a1, t1, t0], C_RIDGE_W, None, F.d(nu, nv))
        ATL.poly([b1, b0, t0, t1], C_RIDGE_W, None, F.d(-nu, -nv))


# ── 몸체 ──────────────────────────────────────────────────────────────────────
def bays_panels(F, us, vs, y0, y1, r, front, kind, plain, leaves=False):
    """둘레 기둥선 안쪽 벽, 문 (면마다 사각형 하나, u = 칸 수만큼 반복)."""
    if kind in ('pavilion', 'raised', 'corridor'): return
    inset = r * 0.4
    col = C_WHITE if not plain else 0xd9c8b0
    nb = len(us) - 1
    for sg in (1, -1):
        pv = (vs[-1] if sg > 0 else vs[0]) - sg * inset
        dr = 'doorswood' if ROYAL_MODE and plain else 'doors'
        reg = dr if kind == 'hall' or (kind == 'annex' and sg == front and not (ROYAL_MODE and us[-1] - us[0] > 5 * (vs[-1] - vs[0]))) else 'wall'  # long galleries are walled
        spans = [(0, nb)]
        if kind == 'gate':
            reg = 'gate' if leaves else 'wall'
            m0 = nb // 2 if nb % 2 else nb // 2 - 1
            m1 = nb // 2 + 1
            spans = [(0, m0), (m1, nb)]
        for i0, i1 in spans:
            if i1 <= i0: continue
            if leaves and kind == 'gate':             # studded leaves, the strip repeated at timber scale
                for j in range(4):
                    a, b = y0 + (y1 - y0) * j / 4, y0 + (y1 - y0) * (j + 1) / 4
                    ATL.poly([F.p(us[i0], a, pv), F.p(us[i1], a, pv), F.p(us[i1], b, pv), F.p(us[i0], b, pv)], col, quad_uv(reg, 0, i1 - i0), F.d(0, sg))
                continue
            ATL.poly([F.p(us[i0], y0, pv), F.p(us[i1], y0, pv), F.p(us[i1], y1, pv), F.p(us[i0], y1, pv)], col, quad_uv(reg, 0, i1 - i0), F.d(0, sg))
    for sg in (1, -1):
        pu = (us[-1] if sg > 0 else us[0]) - sg * inset
        ATL.poly([F.p(pu, y0, vs[0]), F.p(pu, y0, vs[-1]), F.p(pu, y1, vs[-1]), F.p(pu, y1, vs[0])], col, quad_uv('doors' if leaves and kind == 'hall' else 'wall', 0, len(vs) - 1), F.d(sg, 0))


def band(F, us, vs, y0, y1, reg, out=0.12):
    """기둥 위 창방, 공포 띠 (면마다 사각형 하나, 칸마다 무늬 한 벌)."""
    u0, u1, v0, v1 = us[0] - out, us[-1] + out, vs[0] - out, vs[-1] + out
    nu, nv = len(us) - 1, len(vs) - 1
    for sg in (1, -1):
        vv = v1 if sg > 0 else v0
        ATL.poly([F.p(u0, y0, vv), F.p(u1, y0, vv), F.p(u1, y1, vv), F.p(u0, y1, vv)], C_WHITE, quad_uv(reg, 0, nu), F.d(0, sg))
        uu = u1 if sg > 0 else u0
        ATL.poly([F.p(uu, y0, v0), F.p(uu, y0, v1), F.p(uu, y1, v1), F.p(uu, y1, v0)], C_WHITE, quad_uv(reg, 0, max(1, nv)), F.d(sg, 0))
    ATL.poly([F.p(u0, y0, v0), F.p(u1, y0, v0), F.p(u1, y0, v1), F.p(u0, y0, v1)], lin(0x2f4f44), None, (0, -1, 0))


def railing(F, us, vs, y, plain, gap_front=None):
    col = C_RAIL if not plain else C_RAIL_PLAIN
    u0, u1, v0, v1 = us[0], us[-1], vs[0], vs[-1]
    edges = [((u0, v1), (u1, v1)), ((u1, v0), (u0, v0)), ((u1, v1), (u1, v0)), ((u0, v0), (u0, v1))]
    for (a, b) in edges:
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        n = max(1, round(L / 0.9))
        du, dv = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        for k in range(n + 1):
            pu, pv = a[0] + du * L * k / n, a[1] + dv * L * k / n
            box(F, pu - 0.05, pu + 0.05, pv - 0.05, pv + 0.05, y, y + 0.8, col, top=False)
        # 난간대
        for hh in (0.78, 0.3):
            pa, pb = (a[0], a[1]), (b[0], b[1])
            nu, nv = -dv * 0.06, du * 0.06
            ATL.poly([F.p(pa[0] + nu, y + hh, pa[1] + nv), F.p(pb[0] + nu, y + hh, pb[1] + nv), F.p(pb[0] + nu, y + hh + 0.1, pb[1] + nv), F.p(pa[0] + nu, y + hh + 0.1, pa[1] + nv)], col, None, F.d(nu, nv))
            ATL.poly([F.p(pa[0] - nu, y + hh, pa[1] - nv), F.p(pb[0] - nu, y + hh, pb[1] - nv), F.p(pb[0] - nu, y + hh + 0.1, pb[1] - nv), F.p(pa[0] - nu, y + hh + 0.1, pa[1] - nv)], col, None, F.d(-nu, -nv))


def stone_rail(F, u0, u1, v0, v1, y, gap=None):
    """Terrace balustrade: capped posts, one long rounded rail, a lotus-leaf baluster between posts. gap: front opening half width."""
    runs = [((u1, v0), (u0, v0)), ((u1, v1), (u1, v0)), ((u0, v0), (u0, v1))]
    runs += [((u0, v1), (-gap, v1)), ((gap, v1), (u1, v1))] if gap else [((u0, v1), (u1, v1))]
    col, seen = 0xb5b2aa, set()
    for a, b in runs:
        L = math.hypot(b[0] - a[0], b[1] - a[1]); k = max(1, round(L / 3.3)); d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
        for i in range(k + 1):
            u, v = a[0] + d[0] * L * i / k, a[1] + d[1] * L * i / k
            if (round(u, 1), round(v, 1)) not in seen:
                seen.add((round(u, 1), round(v, 1)))
                taper(F, u, v, y, y + .82, .15, .15, .13, .13, col, top=False)
                taper(F, u, v, y + .82, y + 1.12, .19, .19, .07, .07, 0xaaa79f)
            if i < k:
                u, v = u + d[0] * L / k / 2, v + d[1] * L / k / 2
                taper(F, u, v, y, y + .56, .11, .11, .2, .2, 0xa3a098, top=False)
        n = (-d[1], d[0]); sec = [(.105 * math.cos(t), .105 * math.sin(t)) for t in (math.pi * (2 * j + 1) / 6 for j in range(6))]
        for j in range(6):
            (p, q), (P, Q) = sec[j], sec[(j + 1) % 6]
            w = F.d(n[0] * (p + P), n[1] * (p + P))
            ATL.poly([F.p(e[0] + n[0] * r, y + .67 + h, e[1] + n[1] * r) for e, r, h in ((a, p, q), (b, p, q), (b, P, Q), (a, P, Q))],
                     col, None, (w[0], q + Q, w[2]), smooth=True)


def add_coll(F, u0, u1, v0, v1, top):
    COLL.append({'pts': [list(map(lambda q: round(q, 2), (F.p(u, 0, v)[0], F.p(u, 0, v)[2]))) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))], 'h': round(top, 2)})


def glow_strip(F, u0, u1, v, y):
    GLOW.poly([F.p(u0, y, v), F.p(u1, y, v), F.p(u1, y + 0.16, v), F.p(u0, y + 0.16, v)], lin(C_GLOW), None, F.d(0, 1 if v > 0 else -1))


# Named two-storey gate and the low envelope + separate roof polygons
# describing the same place, from data/palaces/overture-palaces.json.
# Keep the insert local to the Gyeongbokgung record. Never drop an
# anonymous courtyard elsewhere just because its centre is under a roof.
HEUNG_GATE = 'ef361d38-3a71-409a-9caa-cc142d3f06a9'
HEUNG_PARTS = {
    '6e78fbad-4774-4ae6-b5be-810372fc2a5b', '1c843049-a554-415a-9838-7fa84cf3517e',
    'efa55c65-716a-407f-8cc1-a64e0497b2fa', 'e5112a67-c42e-4355-b8af-34d75c33de5c',
    '081156fe-8ef0-4361-b3b9-840a98f83574',
}


def heung_records(data):
    gates = [b for b in data['buildings'] if b.get('osm') == HEUNG_GATE]
    if not gates:
        return None
    gate = gates[0]
    if (len(gates) != 1 or gate['name'] != '흥례문' or gate['kind'] != 'gate' or not gate['double'] or
            gate['woldae'] or gate['raise'] or len(gate['rects']) != 1):
        raise ValueError('review changed Heungnyemun source')
    r = gate['rects'][0]
    if not (abs(r['x'] - 12) < .2 and abs(r['z'] - 335) < .2 and
            19.3 < r['w'] < 19.6 and 11.5 < r['d'] < 11.8 and abs(math.sin(r['a'])) < .05):
        raise ValueError('review changed Heungnyemun axis')
    for b in data['buildings']:
        if b.get('osm') in HEUNG_PARTS:
            if (b['name'] or len(b['poly']) < 3 or
                    any(abs(x - r['x']) > 11.5 or abs(z - r['z']) > 8 for x, z in b['poly'])):
                raise ValueError('review changed Heungnyemun roof part')
    return gate


def heung_threshold(F, floor, ws, ds, plat):
    # Same opening, columns and lower roof profile as the named gate.
    # The gallery colliders start at 11.5 m, their wall faces at 12.4 m.
    # Two tiers and galleries: Wikimedia Commons, File:경복궁 광화문 내부 (1).jpg.
    # Stair runs, door detailing and window light are approximations for the game.
    def walk(half, z0, z1, level):
        pts = [F.p(u, 0, v) for u, v in ((-half, z0), (half, z0), (half, z1), (-half, z1))]
        plat.append({'pts': [[round(x, 3), round(z, 3)] for x, _, z in pts],
                     'h': round(level, 3), 'slope': [round(level, 3), 0, 0]})

    for j in range(6):
        z0, z1 = -ds + ds * j / 3, -ds + ds * (j + 1) / 3
        ATL.poly([F.p(-ws, floor, z0), F.p(ws, floor, z0), F.p(ws, floor, z1), F.p(-ws, floor, z1)],
                 C_WHITE, quad_uv('ashlar', 0, ws / 2), (0, 1, 0))
    walk(1.62, -ds, ds, floor)
    # The north-west corner is 1.44 m below the landing in the game.
    # Extend the treads around the exposed ends too, so approaching from
    # the side cannot snap the player up to the full height in one frame.
    for side, count, step in ((1, 4, .19), (-1, 7, .186)):
        for j in range(count):
            half = 1.62 + .39 * j
            v0, v1 = sorted((side * ds, side * (ds + .39 * (j + 1))))
            y = floor - step * (j + 1)
            box(F, -half, half, v0, v1, y - step, y, C_STONE_D, topcol=C_STONE_TOP,
                sides=(side > 0, side < 0, 1, 1))
            walk(half, v0, v1, y)

    for sg in (-1, 1):
        u0, u1 = sorted((sg * (ws - .05), sg * 12.72))
        box(F, u0, u1, -3.58, 3.58, floor - 2.15, floor, C_STONE, 'ashlar', topcol=C_STONE_TOP)
        box(F, u0, u1, -3.12, 3.12, floor, floor + 3.05, C_WHITE, 'wall')
        box(F, u0, u1, -3.35, 3.35, floor + 3.05, floor + 3.52, C_WHITE, 'band')
        box(F, u0, u1, -3.55, 3.55, floor + 3.52, floor + 3.68, 0x393d41)
        # Return under the adjoining gallery eaves.
        for end in (-1, 1):
            a = end * 3.64
            ATL.poly([F.p(u0, floor + 3.68, a), F.p(u1, floor + 3.68, a),
                      F.p(u1, floor + 4.72, 0), F.p(u0, floor + 4.72, 0)],
                     C_RIDGE_T, None, (0, 1, 0))
        add_coll(F, u0, u1, -3.58, 3.58, floor + 3.68)
        for v in (-3.12, 3.12):
            column(F, sg * (ws + 1.34), v, floor, floor + 3.15, .15, C_COLUMN)


def heung_panels(F, us, vs, y0, y1):
    # Studded red leaves beside the clear centre bay. The passage has a
    # timber ceiling, and its inner sides share the palace door atlas.
    def leaves(u0, u1, depth, normal, inside=False):
        # Repeat the studded gate strip vertically at timber scale.
        for j in range(6):
            a = y0 + (y1 - y0) * j / 6
            b = y0 + (y1 - y0) * (j + 1) / 6
            pts = [(u0, a), (u1, a), (u1, b), (u0, b)]
            ATL.poly([F.p(depth, h, x) if inside else F.p(x, h, depth) for x, h in pts],
                     C_WHITE, quad_uv('gate', 0, 2 if inside else 1), normal)

    for sg in (-1, 1):
        v = sg * (vs[-1] - .1)
        for i in (1, 3):
            u, w = us[i], us[i + 1]
            leaves(u, w, v, F.d(0, sg))
            for y in (.25, 1.78, 3.55):
                box(F, u, w, v - .055, v + .055, y0 + y, y0 + y + .105,
                    0x713027, sides=(sg > 0, sg < 0, 0, 0), bottom=True)
        depth = vs[-1] - .12
        leaves(-depth, depth, sg * us[3], F.d(-sg, 0), True)
        for i in (0, 4):
            u, w = us[i], us[i + 1]
            ATL.poly([F.p(u, y0, v), F.p(w, y0, v), F.p(w, y1, v), F.p(u, y1, v)],
                     C_WHITE, quad_uv('wall', 0, 1), F.d(0, sg))
            box(F, u, w, v - .09, v + .09, y0 + 1.65, y0 + 1.79, C_COLUMN, bottom=True)
        u = sg * us[-1]
        ATL.poly([F.p(u, y0, -depth), F.p(u, y0, depth), F.p(u, y1, depth), F.p(u, y1, -depth)],
                 C_WHITE, quad_uv('wall', 0, 2), F.d(sg, 0))
        box(F, -1.57, 1.57, v - .14, v + .14, y1 - .32, y1, 0x7f2c23, bottom=True)
    for j in range(4):
        v0, v1 = -4 + j * 2, -2 + j * 2
        ATL.poly([F.p(-1.6, y1 - .03, v0), F.p(1.6, y1 - .03, v0),
                  F.p(1.6, y1 - .03, v1), F.p(-1.6, y1 - .03, v1)],
                 C_WHITE, quad_uv('rafter', 0, 1), (0, -1, 0))
    for vbeam in (-2.65, 0, 2.65):
        box(F, -1.63, 1.63, vbeam - .14, vbeam + .14, y1 - .24, y1 + .08,
            C_WHITE, 'band', top=False, bottom=True)


def palace_bridge(pid, plat):
    """OSM ways 381956900 and 779290371, terrain-relative approach grades.
    Width and carved posts are estimates. Keep the railings off the lane.
    """
    if pid == 'gyeongbokgung':
        F, width, length, base, rise = Frame(13.24,298.78,.024), 9.4, 12.8, -1.83, .017
    elif pid == 'changdeokgung':
        F, width, length, base, rise = Frame(-124,129.99,-1.674), 10.6, 12.45, -7.00, .268
    else:
        return
    a = width/2
    for i in range(16):
        v0 = length*(i/16-.5)
        v1 = v0+length/16
        y = base+rise*(v0+v1)/2
        box(F,-a,a,v0,v1,y-1.1,y,C_STONE,'ashlar',topcol=[0xbbb6aa,0xc7c2b6,0xbfbab2][i%3])
        pts = [F.p(u,0,v) for u,v in [(-a,v0),(a,v0),(a,v1),(-a,v1)]]
        plat.append(dict(pts=[[round(x,3),round(z,3)] for x,_,z in pts],
                         h=round(y,3),slope=[round(y,3),0,0]))
        for side in (-1,1):
            u=side*(a-.25)
            box(F,u-.15,u+.15,v0,v1,y,y+.22,C_STONE_D)
            box(F,u-.10,u+.10,v0,v1,y+.61,y+.78,C_STONE_TOP)
            if not i%2:
                box(F,u-.18,u+.18,v0-.17,v0+.17,y-.12,y+.89,C_STONE)
                column(F,u,v0,y+.89,y+1.01,.23,C_STONE_TOP,8)
            if i%4==0:
                add_coll(F,u-.17,u+.17,v0,v0+length/4,y+1.15)


def royal_tablet(F, name, v, y):
    width = 4.8 if name == '근정전' else 3.8
    box(F,-width/2-.12,width/2+.12,v-.32,v-.12,y-.92,y+.92,0xc0a25e)
    box(F,-width/2,width/2,v-.12,v,y-.80,y+.80,0x1c1a17)
    print('Tablet', name, F.p(0,y,v), F.sa)




def royal_approach(F, b, start, end):
    """Three stone lanes and two rows of markers. Estimated paving modules."""
    grade = b['court']
    def level(z):
        j = int(z)
        return grade[j] + (grade[j+1]-grade[j])*(z-j) + .12
    rows = math.ceil((end-start)/1.5)
    for i in range(rows):
        z0 = start+(end-start)*i/rows
        z1 = start+(end-start)*(i+1)/rows
        for j,(l,r) in enumerate([(-3.2,-2.97),(-2.97,-1.22),(-1.22,1.22),(1.22,2.97),(2.97,3.2)]):
            h = .075 if j % 2 == 0 else 0
            y0,y1 = level(z0)+h,level(z1)+h
            tint = [0xbab5aa,0xadaaa1,0xc5bfb3,0xb5b2ac][(i*3+j)%4]
            if ROYAL_MODE: tint = [0xa19c92, 0x98948b, 0xa8a398, 0x9d9992][(i*3+j)%4]
            ATL.poly([F.p(l,y0,z0),F.p(r,y0,z0),F.p(r,y1,z1),F.p(l,y1,z1)],
                     tint, None, (0,1,0))
            for u in (l,r):
                ATL.poly([F.p(u,y0,z0),F.p(u,y1,z1),F.p(u,y1-.38,z1),F.p(u,y0-.38,z0)],
                         C_STONE_D, None, F.d(1 if u==r else -1,0))
    if ROYAL_MODE:
        # Same places and sizes as the streamed court in public/palaces/grounds.js
        for i, rank in enumerate(k for k in MISC if k.endswith('品')):
            z = 38 + 42*i/11
            y = level(z)
            for x in (-4.6, 4.6):
                box(F, x-.345, x+.345, z-.285, z+.285, y-.6, y+.15, C_STONE_D)
                ATL.poly([F.p(x-.19, y+.15, z+.11), F.p(x+.19, y+.15, z+.11), F.p(x+.19, y+.80, z+.11), F.p(x-.19, y+.80, z+.11)],
                         C_WHITE, misc_uv(rank), F.d(0, 1))
                box(F, x-.19, x+.19, z-.11, z+.11, y+.15, y+.80, C_STONE_TOP, sides=(0, 1, 1, 1), top=False)
                taper(F, x, z, y+.80, y+.87, .19, .11, .12, .06, C_STONE_TOP)
                add_coll(F, x-.24, x+.24, z-.13, z+.13, y+.87)
        return
    for i in range(12):
        z = start+2+(end-start-4)*i/11
        y = level(z)
        for x in (-4.6,4.6):
            box(F,x-.34,x+.34,z-.26,z+.26,y-.85,y+.09,C_STONE_D)
            box(F,x-.24,x+.24,z-.13,z+.13,y+.09,y+.86-.018*i,C_STONE)
            add_coll(F,x-.24,x+.24,z-.13,z+.13,y+.86-.018*i)


def court_steps(F, v, y0, y1, plat, landing):
    # Match every visible tread with a walkable surface, including the
    # landing. The side rails remain solid.
    def surface(a,b,h):
        pts = [F.p(u,0,z) for u,z in [(-2.8,a),(2.8,a),(2.8,b),(-2.8,b)]]
        plat.append(dict(pts=[[round(x,3),round(z,3)] for x,_,z in pts],
                         h=round(h,3),slope=[round(h,3),0,0]))
    surface(landing,v,y1)
    for i in range(6):
        a = v+.38*i
        h = y1-(y1-y0)*(i+1)/7
        box(F,-2.8,2.8,a,a+.38,y0-.36,h,C_STONE_D,topcol=C_STONE_TOP)
        surface(a,a+.38,h)
        for x in (-2.64,2.64):
            box(F,x-.12,x+.12,a,a+.38,h,h+.24,C_STONE)
        box(F,-.92,.92,a,a+.38,h,h+.045,0xc4bdae)




def geunjeong_terrace(F, court, ds, plat):
    """Two-tier terrace of Geunjeongjeon. Tier outlines, heights and stair runs follow the KHS survey (stairs: public/palaces/hall.js)."""
    lane = 3.1                                       # clear half width of the stairs

    def surface(a, b, h):
        pts = [F.p(u, 0, z) for u, z in ((-lane, a), (lane, a), (lane, b), (-lane, b))]
        plat.append(dict(pts=[[round(x, 3), round(z, 3)] for x, _, z in pts], h=round(h, 3), slope=[round(h, 3), 0, 0]))
    low = court[37] + .12
    for hw, v0, v1, y0, y1, foot, n, landing in ((26.0, -21.5, 34.3, low, -.14, 37.2, 9, 30.34), (21.3, -17.2, 28.2, -.14, 1.26, 30.34, 7, ds)):
        for a, c in ((y0 - .8, y0 - .02), (y0 - .02, y1 - .2)):   # four courses above ground
            m = (a + c) / 2 if a > y0 - .5 else c
            box(F, -hw, hw, v0, v1, a, m, C_STONE, 'ashlar', tile=6.0, top=False)
            if m < c: box(F, -hw, hw, v0, v1, m, c, C_STONE, 'ashlar', tile=5.3, top=False)
        box(F, -hw - .13, hw + .13, v0 - .13, v1 + .13, y1 - .2, y1, 0xb7b4ac, top=False, bottom=True)
        nu = 7                                       # paved top
        for i in range(nu):
            a, c = -hw - .13 + (2 * hw + .26) * i / nu, -hw - .13 + (2 * hw + .26) * (i + 1) / nu
            ATL.poly([F.p(a, y1, v0 - .13), F.p(a, y1, v1 + .13), F.p(c, y1, v1 + .13), F.p(c, y1, v0 - .13)], [0xaaa7a0, 0xb4b1aa, 0xa5a29b][i % 3],
                     [uvr('ashlar', t, w) for t, w in ((0, 0), (13, 0), (13, 1), (0, 1))], (0, 1, 0))
        stone_rail(F, -hw + .25, hw - .25, v0 + .25, v1 - .25, y1, gap=lane + .75)
        t = (foot - v1) / n; r = (y1 - y0) / (n + 1)
        surface(landing, v1, y1)
        for i in range(n):
            a, h = v1 + t * i, y1 - r * (i + 1)
            box(F, -lane, lane, a, a + t, h - r - (.5 if i == n - 1 else .02), h, 0x96938c, topcol=0xb9b6ae, sides=(1, 0, 0, 0))
            surface(a, a + t, h)
        slope_bar(F, -.58, .58, v1 - .1, y1 + r * .3, foot - t * .4, y0 + r * 1.2, .05, 0xb9b7b1, misc_uv('ramp'))
        for sg in (-1, 1):
            u0, u1 = sorted((sg * 1.62, sg * 1.9))   # carved beasts beside the ramp, as plain bars with a raised head
            slope_bar(F, u0, u1, v1 + .1, y1, foot - t, y0 + r * 1.6, .24, 0x9b9a96)
            lump(F, sg * 1.76, foot - t * 1.3, y0 + r, .2, .3, .72, 0x85847f)
            u0, u1 = sorted((sg * lane, sg * (lane + .42)))
            slope_bar(F, u0, u1, v1 - .1, y1, foot + .1, y0 + .1, .22, 0xa9a69f)
            lump(F, sg * (lane + .26), foot + .3, y0 - .3, .36, .5, .95, 0x85847f)       # guardian beasts, blocked out
            lump(F, sg * (lane + .26), foot + .52, y0 + .42, .25, .3, .52, 0x8f8e89)
            lump(F, sg * (lane + .3), v1 - .35, y1, .24, .28, .6, 0x85847f)
            lump(F, sg * (lane + .3), v1 - .25, y1 + .45, .17, .2, .42, 0x8f8e89)
        add_coll(F, -hw, -lane, v0, v1, y1)
        add_coll(F, lane, hw, v0, v1, y1)
        add_coll(F, -lane, lane, v0, -ds, y1)


def building(b, r, idx_total, royal_tomb=False, heung=None, plat=None):
    name = b['name']
    kind = b['kind']
    W, D = r['w'], r['d']
    F = Frame(r['x'], r['z'], r['a'])
    front = r.get('f', 1)
    plain = b['plain']
    slender = min(W, D) < 7.2 and max(W, D) >= 2.4 * min(W, D)
    if kind in ('hall', 'annex') and slender and not b['woldae']: kind = 'corridor'
    if kind == 'corridor' and not slender and min(W, D) >= 7.2: kind = 'annex'
    if kind == 'pavilion' and len(b['rects']) > 1: kind = 'pavilion'
    gmin, gmax = b['g0'], b['g1']
    major = b['woldae'] > 0 or b['double'] or (kind == 'hall' and W * D > 260) or kind == 'raised'
    # 처마 내밀기와 기둥 칸
    if kind == 'corridor':
        e = min(1.1, 0.17 * D)
    elif kind in ('pavilion', 'hex'):
        e = min(2.0, max(0.8, 0.2 * min(W, D)))
    else:
        e = min(2.6, max(0.9, 0.15 * D))
    Wc, Dc = max(1.5, W - 2 * e), max(1.2, D - 2 * e)
    sv_ = SURVEY.get(name) if ROYAL_MODE else None
    if sv_ and kind != 'raised':
        W, D, Wc, Dc = (sv_[k] for k in ('W', 'D', 'Wc', 'Dc')); e = (W - Wc) / 2
    # 기단, 월대
    hs = 0.45 if kind == 'corridor' else min(1.1, max(0.55, 0.035 * D + 0.4))
    floor = gmax + (hs if heung is None else .48)
    if sv_ and kind == 'gate': floor = sv_['floor']
    ws, ds = Wc / 2 + 0.9, Dc / 2 + 0.9
    court = b.get('court')
    if court and sv_:
        geunjeong_terrace(F, court, ds, plat)
        royal_approach(F, b, 37.2, 82)
        gmin, floor = 1.26, sv_['floor']
    elif court:
        assert front == 1 and b['woldae'] == 2 and plat is not None
        foot = ds + 5.8*2.2 + 6*.38
        gmax = court[round(foot)] + .18
        gmin = min(gmin,gmax-.45)
        royal_approach(F,b,foot-.02,82 if name=='근정전' else 55)
    if b['woldae'] and not (court and sv_):
        wt = b['woldae']
        for k in range(wt, 0, -1):
            ext = 2.4 * k + 1.0
            fu0, fu1 = -ws - ext * 0.6, ws + ext * 0.6
            fv0, fv1 = (-ds - ext * 0.5, ds + ext * 2.2) if front > 0 else (-ds - ext * 2.2, ds + ext * 0.5)
            ytop = gmax + 1.05 * (wt - k + 1)
            box(F, fu0, fu1, fv0, fv1, gmin - 0.6, ytop, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
            sv = fv1 if front > 0 else fv0
            if court:
                court_steps(F,sv,ytop-1.05,ytop,plat,ds if k==1 else ds+3.4*2.2)
                add_coll(F,fu0,-2.8,fv0,fv1,ytop)
                add_coll(F,2.8,fu1,fv0,fv1,ytop)
                add_coll(F,-2.8,2.8,fv0,-ds,ytop)
                continue
            for s in range(3):  # 계단
                d0 = sv + front * (s * 0.35)
                box(F, -2.8, 2.8, min(d0, d0 + front * 0.35), max(d0, d0 + front * 0.35), gmin - 0.4, ytop - (s + 1) * (ytop - gmin) / 4, C_STONE_D, 'ashlar', tile=4.0)
            add_coll(F, fu0, fu1, fv0, fv1, ytop)
        floor = gmax + 1.05 * wt + hs
    fort = b.get('fort', 0)
    if fort:
        # 도성 문루 석축 (홍예 통로 하나, 위에 여장): 성곽 방향 u, 통로 방향 v
        bu, bv = W / 2 + 4.5, D / 2 + 1.7
        ytop = gmax + fort
        ow = min(2.3, W * 0.18)
        oh = gmin + min(fort - 0.9, ow + 2.6)
        yb = gmin - 3.0
        box(F, -bu, -ow, -bv, bv, yb, ytop, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
        box(F, ow, bu, -bv, bv, yb, ytop, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
        box(F, -ow, ow, -bv, bv, oh, ytop, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP, bottom=True)
        # 홍예 반원 머리: 통로 위를 얇은 조각으로 채워 반지름 ow 반원 (홍예 기석 띠는 어두운 돌)
        nsl = 10
        for i in range(nsl):
            u0, u1 = -ow + 2 * ow * i / nsl, -ow + 2 * ow * (i + 1) / nsl
            uc = (u0 + u1) / 2
            yb0 = oh - ow + math.sqrt(max(0.0, ow * ow - uc * uc))
            box(F, u0, u1, -bv, bv, yb0, oh, C_STONE, 'ashlar', tile=4.0, bottom=True, top=False, sides=(1, 1, 0, 0))
            yr = yb0 + 0.45
            for vv in (-bv - 0.04, bv - 0.01):
                box(F, u0, u1, vv, vv + 0.05, yb0, min(oh, yr), C_STONE_D, 'ashlar', tile=4.0, top=False)
        FAR.append(('b', r['x'], gmin - 0.5, r['z'], 2 * bu, ytop + 1.1 - gmin + 0.5, 2 * bv, -r['a']))
        add_coll(F, -bu, -ow, -bv, bv, ytop)
        add_coll(F, ow, bu, -bv, bv, ytop)
        # 여장 (석축 위 낮은 담): 네 변, 문루 바로 앞뒤는 비운다
        pt, ph = 0.6, 1.1
        for v0, v1 in ((-bv, -bv + pt), (bv - pt, bv)):
            box(F, -bu, -W / 2 - 0.4, v0, v1, ytop, ytop + ph, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
            box(F, W / 2 + 0.4, bu, v0, v1, ytop, ytop + ph, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
        for u0, u1 in ((-bu, -bu + pt), (bu - pt, bu)):
            box(F, u0, u1, -bv, bv, ytop, ytop + ph, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
        floor = ytop + 0.35
        box(F, -ws, ws, -ds, ds, ytop - 0.1, floor, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
    else:
        drop = floor - gmin
        if heung is not None:
            box(F, -ws, ws, -ds, ds, gmin - .6, floor, C_STONE, 'ashlar', tile=4, top=False)
        elif drop > 1.8 and kind != 'corridor' and not royal_tomb:
            # 비탈: 높은 석축 한 덩어리 대신 계단식 축대 여러 단 (아랫단일수록 넓게, 단 높이 1.2 m 안팎)
            nt = min(4, math.ceil(drop / 1.25))
            for k in range(nt):
                m = (nt - 1 - k) * 0.7
                y1 = floor if k == nt - 1 else gmin + drop * (k + 1) / nt
                box(F, -ws - m, ws + m, -ds - m, ds + m, gmin - 0.6, y1, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
        else:
            box(F, -ws, ws, -ds, ds, gmin - 0.6, floor, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
    if heung is not None:
        heung_threshold(F, floor, ws, ds, heung)
    elif kind not in ('corridor',) and not fort:
        sv = ds if front > 0 else -ds
        nst = max(2, round((floor - gmin) / 0.22))
        sw = min(2.6, Wc / 6 + 0.8)
        nst = min(nst, 4)
        for s in range(nst):
            d0 = sv + front * s * 0.34
            st_sides = ((1, 0, 1, 1) if front > 0 else (0, 1, 1, 1)) if (s > 0 or royal_tomb) else (1, 1, 1, 1)
            box(F, -sw, sw, min(d0, d0 + front * 0.34), max(d0, d0 + front * 0.34), gmin - 0.3, floor - (s + 1) * (floor - gmin) / (nst + 0.5), C_STONE_D, 'ashlar', tile=4.0, sides=st_sides)
    # 기둥
    colc = C_COLUMN if not plain else C_COLUMN_PLAIN
    base_frame = F
    if kind == 'raised':
        # 경회루: 돌기둥 위 누마루 (바깥 네모 기둥 + 안쪽 둥근 기둥)
        # Overture 윤곽에는 남북으로 긴 석축도 포함된다. 석축/동쪽 계단은
        # 원래대로 두고 누각만 동서 장축으로 정렬. 7×5칸 및 48주, 3단 마루는
        # 국가유산포털 ‘경복궁 경회루’ 기준. 개별 부재 치수는 비례 추정.
        F = Frame(r['x'], r['z'], r['a'] + math.pi / 2)
        front = 1
        Wc, Dc = D - 3.6, (D - 3.6) * 5 / 7
        W, D = Wc + 2 * e, Dc + 2 * e
        if sv_:
            W, D, Wc, Dc = (sv_[k] for k in ('W', 'D', 'Wc', 'Dc')); e = (W - Wc) / 2
            floor = -.36                             # top of the stone base under the pillars
        us, vs = grid_columns(Wc, Dc, Wc / 7, Dc / 5)
        ytop = floor + b['raise']
        for u in us:
            for v in vs:
                if u in (us[0], us[-1]) or v in (vs[0], vs[-1]):
                    box(F, u - 0.42, u + 0.42, v - 0.42, v + 0.42, floor, ytop, 0xd2cbbd, top=False)
                else:
                    column(F, u, v, floor, ytop, 0.46, 0xd2cbbd, 10)
        # 기둥머리를 잇는 가로, 세로 보와 단청을 두른 마루 끝.
        for v in vs:
            box(F, us[0] - 0.6, us[-1] + 0.6, v - 0.21, v + 0.21, ytop - 0.32, ytop, 0x654331, bottom=True, top=False)
        for u in us:
            box(F, u - 0.18, u + 0.18, vs[0] - 0.6, vs[-1] + 0.6, ytop - 0.27, ytop, 0x764c32, bottom=True, top=False)
        floor = ytop + 0.55
        for i in range(3):
            y = floor + i * 0.21
            edge = 0.6 if i == 0 else 0
            box(F, us[i] - edge, -us[i] + edge, vs[i] - edge, -vs[i] + edge,
                ytop if i == 0 else y - 0.21, y, C_WHITE if i == 0 else C_FLOOR,
                'band' if i == 0 else 'white', tile=4.6, topreg='floorwood', topcol=C_WHITE, bottom=i == 0)
        railing(F, [us[0] - 0.5, us[-1] + 0.5], [vs[0] - 0.5, vs[-1] + 0.5], floor, plain)
    r_col = 0.2 if kind == 'corridor' else min(0.38, 0.16 + 0.012 * Dc)
    bay_u = 3.8 if kind == 'corridor' else (3.6 if kind != 'gate' else Wc / 3)
    bay_v = Dc if kind == 'corridor' else 3.3
    if name == '근정전':
        bay_u, bay_v = Wc / 5, Dc / 5
        r_col = .38
    if name == '중화전':
        bay_u, bay_v = Wc / 5, Dc / 4
    if kind != 'raised':
        us, vs = grid_columns(Wc, Dc, bay_u, bay_v)
    if kind == 'gate':
        nb = 3 if Wc < 14 or sv_ else 5
        us = [-Wc / 2 + Wc * i / nb for i in range(nb + 1)]
        vs = [-Dc / 2, 0, Dc / 2] if Dc > 4.5 else [-Dc / 2, Dc / 2]
    hc = 2.6 if kind == 'corridor' else min(5.6, max(3.0, 0.24 * Dc + 2.0))
    if kind in ('pavilion', 'hex', 'raised'): hc = min(3.8, max(2.8, 0.2 * Dc + 2.2))
    if kind == 'pavilion' and not b['raise']:
        floor += 0.0
    if sv_: hc = sv_['hc']
    y_band0 = floor + hc
    bandh = 0.5 if kind in ('corridor', 'annex') or plain else min(1.5, 0.45 + 0.07 * Dc)
    dapo = ROYAL_MODE and major and not plain and kind != 'corridor' and heung is None   # lintel, then a leaning bracket course
    if dapo: bandh = sv_['band'] if sv_ else bandh * .42
    y_band1 = y_band0 + bandh
    perim = [(u, v) for u in us for v in vs if u in (us[0], us[-1]) or v in (vs[0], vs[-1])]
    if kind == 'raised':
        # 누마루 안쪽에도 아래 석주와 같은 축으로 목주를 세운다.
        for u in us[1:-1]:
            for v in vs[1:-1]:
                column(F, u, v, floor, y_band0, 0.32, colc)
        box(F, us[0], us[-1], vs[0], vs[-1], y_band0 - 0.03, y_band0, 0x345b4b, top=False, bottom=True)
    if kind == 'corridor':  # 단랑: 마당 쪽 기둥열 + 바깥 쪽 벽
        bv = vs[0] if front > 0 else vs[-1]
        perim = [(u, v) for (u, v) in perim if v != bv or u in (us[0], us[-1])]
    elif kind in ('hall', 'annex') and not major:  # 뒷면, 옆면은 벽 (기둥은 벽 무늬), 정면 기둥열 + 모서리만
        fv = vs[-1] if front > 0 else vs[0]
        perim = [(u, v) for (u, v) in perim if v == fv or (u in (us[0], us[-1]) and v in (vs[0], vs[-1]))]
    nseg = 8 if major else 5 if ROYAL_MODE else 6
    if sv_ and kind != 'raised': nseg = 10
    for (u, v) in perim:
        if major:
            box(F, u - r_col - 0.12, u + r_col + 0.12, v - r_col - 0.12, v + r_col + 0.12, floor - 0.05, floor + 0.12, C_BASE, top=True)
        column(F, u, v, floor + (0.12 if major else 0), y_band0 + 0.05, r_col, colc, nseg)
    if kind == 'corridor':
        # 바깥 벽 (칸마다 회벽 + 인방, 양면)
        for sg in (1, -1):
            pv = bv + sg * 0.14
            pts = [F.p(us[0], floor - 0.05, pv), F.p(us[-1], floor - 0.05, pv), F.p(us[-1], y_band0, pv), F.p(us[0], y_band0, pv)]
            ATL.poly(pts, C_WHITE if not plain else 0xd9c8b0, quad_uv('wall', 0, len(us) - 1), F.d(0, sg))
    if heung is not None:
        heung_panels(F, us, vs, floor, y_band0)
    else:
        bays_panels(F, us, vs, floor, y_band0, r_col, front, kind, plain, leaves=bool(sv_))
    if kind in ('pavilion',) and not b['raise']:
        box(F, us[0] - 0.3, us[-1] + 0.3, vs[0] - 0.3, vs[-1] + 0.3, floor, floor + 0.45, C_FLOOR, 'white', topreg='floorwood', topcol=C_WHITE)
        railing(F, us, vs, floor + 0.45, plain)
    breg = 'plainband' if plain else 'band' if dapo else ('gongpo' if major and kind != 'corridor' else 'band')
    band(F, us, vs, y_band0, y_band1, breg)
    if sv_ and court:                                # door posts between the four leaves of every bay
        for i, (L, H2) in enumerate(((Wc, Dc), (Dc, Wc))):
            for j in range(20):
                if j % 4 == 0: continue
                q = -L / 2 + L * j / 20
                for sg in (-1, 1):
                    d = sorted((sg * (H2 / 2 - .16), sg * (H2 / 2 - .07)))
                    pu, pv = ((q - .05, q + .05), d) if i == 0 else (d, (q - .05, q + .05))
                    box(F, *pu, *pv, floor, floor + hc * .81, 0x4c7a62, top=False, sides=(i or sg > 0, i or sg < 0, not i or sg > 0, not i or sg < 0))
    elif court:
        # Recessed folding door leaves and painted bracket ends.
        for side in [-1,1]:
            v = side*(Dc/2-.04)
            for u0,u1 in zip(us,us[1:]):
                for j in range(1,6):
                    u = u0+(u1-u0)*j/6
                    box(F,u-.05,u+.05,v-.06,v+.06,floor,y_band0,0x772e22)
                for h in [.92, hc*.72, hc*.89]:
                    box(F,u0,u1,v-.065,v+.065,floor+h,floor+h+.085,0x732d20)
            for u in us:
                for j,col in enumerate([0x24584a,0x9e4432,0x438174]):
                    d = side*(Dc/2+.38+.22*j)
                    box(F,u-.42,u+.42,d-.20,d+.20,y_band0+j*.30,y_band0+j*.30+.29,col)
    # 지붕
    if kind == 'corridor':
        rk = 'matbae'
    elif kind == 'gate':
        rk = 'ujingak' if b['ujingak'] else ('matbae' if Wc < 9 and not b['double'] else 'paljak')
    elif kind == 'pavilion' and max(W, D) < 1.25 * min(W, D):
        rk = 'pyramid'
    elif kind == 'annex':
        rk = 'matbae' if W > 1.4 * D else 'paljak'
    else:
        rk = 'paljak'
    tint = C_GIWA_BLUE if b['blue'] else C_GIWA
    jap = 4 if (major and not plain) else (3 if kind == 'gate' and not plain else 0)
    if kind == 'raised':
        jap = 11
    if sv_: jap = sv_['jap']
    top = y_band1
    y_glow = y_band0
    rw, rd = W, D
    if b['double'] and kind in ('hall', 'gate'):
        # 아래 차양 지붕
        inset = max(1.6, 0.17 * Dc)
        Wu, Du = Wc - 2 * inset, Dc - 2 * inset
        y_pent = y_band1 + 0.35 - e * 0.35
        y_pent_top = y_pent + (e + inset) * 0.55
        lift = min(1.2, 0.04 * W)
        if sv_:
            Wu, Du, y_pent, y_pent_top, lift = (sv_[k] for k in ('Wu', 'Du', 'eave', 'pent_top', 'lift'))
        soffit = .82 if heung is not None else .45
        if dapo:
            run = (D - Du) / 2
            under = lambda d: y_pent + (y_pent_top - y_pent) * g_prof(d / run) - .3
            soffit = min(.96, (e + .1) / run)
            brackets(F, Wc, Dc, y_band1, under(e * .5) + .22, e * .5, len(us) - 1, len(vs) - 1, relief=bool(sv_))
        # 차양: 바깥 처마 → 위층 벽선
        # Use the existing 21.68 x 14.15 m outer envelope once for the lower eaves.
        skirt = (W, D) if heung is None else (21.68, 14.15)
        pent_skirt(F, *skirt, Wu, Du, y_pent, y_pent_top, lift, plain, soffit, fascia=y_band1 if dapo else None, japsang=jap if ROYAL_MODE and heung is None else 0)
        if heung is not None:
            band(F, us, vs, y_band1, y_band1 + .6, 'band', .05)
        # 위층
        us2, vs2 = grid_columns(Wu, Du, Wu / sv_['nu'], Du / sv_['nv']) if sv_ else grid_columns(Wu, Du, Wu / 5, Du / 5) if name == '근정전' else grid_columns(Wu, Du, 3.6, 3.3)
        hc2 = max(2.4, hc * 0.62)
        f2 = y_pent_top - 0.2
        if sv_: hc2 = sv_['y2'] - f2
        low = .795 if sv_ else 0                     # upper storey: a red rail and one row of lattice windows
        win = lambda n: [uvr('doors', u, v) for u, v in ((0, low), (n, low), (n, 1), (0, 1))]
        for (u, v) in [(u, v) for u in us2 for v in vs2 if u in (us2[0], us2[-1]) or v in (vs2[0], vs2[-1])]:
            column(F, u, v, f2 - 0.3, f2 + hc2, r_col * 0.85, colc, 6)
        for sg in (1, -1):
            for i in range(len(us2) - 1):
                pv = sg * (Du / 2 - 0.12)
                if i == 0:
                    ATL.poly([F.p(us2[0], f2 - 0.3, pv), F.p(us2[-1], f2 - 0.3, pv), F.p(us2[-1], f2 + hc2, pv), F.p(us2[0], f2 + hc2, pv)], C_WHITE,
                             win(len(us2) - 1), F.d(0, sg))
            for j in range(len(vs2) - 1):
                pu = sg * (Wu / 2 - 0.12)
                if j == 0:
                    ATL.poly([F.p(pu, f2 - 0.3, vs2[0]), F.p(pu, f2 - 0.3, vs2[-1]), F.p(pu, f2 + hc2, vs2[-1]), F.p(pu, f2 + hc2, vs2[0])], C_WHITE,
                             win(len(vs2) - 1) if sv_ else quad_uv('wall', 0, len(vs2) - 1), F.d(sg, 0))
        y2b0 = f2 + hc2
        y2b1 = y2b0 + (sv_['band2'] if sv_ else bandh * 0.9)
        y_glow = y2b0
        band(F, us2, vs2, y2b0, y2b1, breg)
        top = y2b1
        e2 = min(2.4, max(1.2, 0.18 * Du + 0.6))
        rw, rd = Wu + 2 * e2, Du + 2 * e2
        if sv_: rw, rd = sv_['W2'], sv_['D2']
        if kind == 'hall' and not court and not ROYAL_MODE:
            glow_strip(F, -Wc / 2, Wc / 2, front * (Dc / 2 + 0.25), y_band1 - 0.15)
    if sv_:
        k, w, y0, y1, v, lean = sv_['board']
        name_board(F, k, w, y0, y1, (Du if b['double'] and kind != 'raised' else Dc) / 2 + v, lean)
    elif court:
        if b['double']:
            royal_tablet(F,name,Du/2+.65,y2b0-.68)
        else:
            royal_tablet(F,name,Dc/2+.98,y_band0-.68)
    ye = top + 0.35 - min(rd, D) * 0.16 * 0.42 - 0.2
    yr = ye + (0.44 if kind != 'corridor' else 0.42) * rd
    # 경회루의 깊은 팔작지붕에서 공포 띠가 기와 위로 삐져나오지 않게
    # 중앙 처마만 올리고 용마루 높이는 보존한다.
    if kind == 'raised':
        ye = top - 0.5
    if sv_: ye, yr = sv_['eave' if kind == 'raised' else 'eave2'], sv_['ridge']
    if rk == 'pyramid': yr = ye + 0.55 * rd
    soff = min(0.45, (min(e, 2.2) + 0.4) / (rd / 2))
    if dapo:
        # The course rises to the underside of the eave, wherever the roof was placed
        two = b['double'] and kind in ('hall', 'gate')
        ov = (rd - (Du if two else Dc)) / 2; at = max(.3, ov * .5)
        y = ye + (yr - ye) * g_prof((ov - at) / (rd / 2)) - .08
        if y - top < .35:
            ye, yr, y = ye + .35 - (y - top), yr + .35 - (y - top), top + .35
        brackets(F, *((Wu, Du) if two else (Wc, Dc)), top, y, at, *((len(us2) - 1, len(vs2) - 1) if two else (len(us) - 1, len(vs) - 1)), relief=bool(sv_))
        soff = min(.9, (ov + .25) / (rd / 2))
    roof(F, rw, rd, ye, yr, rk, lift=(sv_.get('lift2') or sv_['lift']) if sv_ else None,
         shape=(sv_['xg'], sv_['tg']) if sv_ and 'xg' in sv_ else None, tint=tint, ridge=not b['noRidge'], soffit_to=soff, japsang=jap, plain=plain,
         royal_tomb=royal_tomb, fascia=y2b1 - .08 if heung is not None else top if dapo else None, fascia_reg='gable' if dapo else 'band')
    if heung is not None:
        # Recessed light in each upper door bay, not a strip in mid-air
        # on the lower gate's wider footprint.
        for v in (Du / 2 - .08, -Du / 2 + .08):
            for a, b2 in zip(us2, us2[1:]):
                for t in (3/8, 5/8):
                    u, y = a + (b2 - a) * t, y2b0 - .85
                    GLOW.poly([F.p(u + w, y + h, v) for w, h in
                               ((-.025, 0), (.025, 0), (.025, .42), (-.025, .42))], C_GLOW, None, F.d(0, v))
    elif major and not ROYAL_MODE:
        glow_strip(F, -Wc / 2, Wc / 2, front * (Dc / 2 + 0.25), y_glow + 0.05)
    # 충돌
    if kind == 'gate':
        mid_w = (us[1] - us[0]) * (1 if len(us) <= 4 else 1) / 2
        if heung is not None:
            mid_w -= r_col + .10
        add_coll(F, -ws, -mid_w, -ds, ds, yr)
        add_coll(F, mid_w, ws, -ds, ds, yr)
    else:
        add_coll(base_frame, -ws, ws, -ds, ds, yr)
    if (major or W * D > 150) and kind != 'corridor':
        far_angle = -r['a'] - (math.pi / 2 if kind == 'raised' else 0)
        FAR.append(('b', r['x'], gmin, r['z'], Wc, top - gmin, Dc, far_angle))
        FAR.append(('f', r['x'], ye, r['z'], W / 2 * 1.4142, D / 2 * 1.4142, (xg_of(rk, W, D)) * 1.4142 + 0.3, 0.6, yr - ye, far_angle))
    return yr


# ── 민가(초가, 기와 민가): 민속 마을(prepare_palaces FOLK_VILLAGE, 안동 하회) 집. 궁궐 부속채(장대석 기단, 계단, 석간주 기둥, 살창 문,
# 단청 띠, 높은 팔작) 대신 낮은 토석 기단, 댓돌 하나, 칠 안 한 네모 기둥, 흙벽(기와집은 회벽), 종이 바른 작은 문,창,
# 둥근 초가지붕(볏짚 이엉, 우진각 둥근 꼴) 또는 낮은 민가 기와지붕. 초가,기와 가름과 모든 치수는 일반 민가 비례 추정(실측 아님)
C_THATCH = 0x9f8b63     # 묵은 볏짚 이엉
C_THATCH_R = 0x7d6a48   # 용마름(용구새)
C_EARTH_W = 0xa98d66    # 흙벽
C_LIME_W = 0xddd3c0     # 회벽(기와 민가)
C_POST = 0x6e5a44       # 칠 안 한 기둥,도리
C_PAPER = 0xe6dfcc      # 창호지
C_FRAME = 0x4f3f30      # 문살,문틀
C_PLINTH = 0x8a8072     # 토석 기단 옆(막돌)
C_PLINTH_T = 0x96836a   # 기단 윗면(다진 흙)
C_STEP = 0x6f6b64       # 댓돌


def folk_tiled(b):
    """기와 민가 여부(추정): 큰 집(본채 100 m² 이상)은 기와, 55 m² 이상은 osm id 해시로 4채 중 1채, 나머지 초가."""
    a = b['area']
    hsh = (sum(ord(c) * (i + 7) for i, c in enumerate(str(b['osm']))) % 997) / 997
    return a >= 100 or (a >= 55 and hsh < 0.25)


def thatch_roof(F, A, B, ye, H, seed):
    """초가지붕(우진각, 둥근 모서리): 처마 반폭 A(u, 긴 쪽) x B(v). 용마루 반길이 Lr = max(A - B, 0.42 A) (네모난 집에도 용마루가 보임:
    용마루 없이 사방으로 모이던 앞 꼴은 반구(버섯, 이글루)로 보였음, gpu-a shots-1215-c 하회 hh0, hh1). 고리 s(1 처마 -> 0 용마루)마다
    둘레(초타원 p=4, 모서리만 둥근 네모): u = Lr + (A - Lr) s, v = B s, 높이 ye + H (1 - s^1.2)(거의 곧은 물매, 처마 약 35도: 처마가 수직으로 떨어지던 돔 꼴이 아님,
    용마루 쪽만 조금 둥긂). 처마 끝은 0.32 m 두께로 자르고 밑면은 벽선까지. 이엉 결: 둘레 칸마다 색 조금씩 다르게(경사 따라 줄).
    용마름(용구새): 용마루 따라 볏짚 띠(폭 0.44 m)와 양끝 덮개. 치수는 일반 초가 비례 추정(실측 아님)"""
    Lr = min(max(0.0, A - B, 0.42 * A), A - 0.6)
    M, p = 12, 4.0
    def ring(s):
        a, bb = Lr + (A - Lr) * s, B * s
        out = []
        for m in range(M):
            th = 2 * math.pi * (m + 0.5) / M
            c, sn = math.cos(th), math.sin(th)
            out.append((a * math.copysign(abs(c) ** (2 / p), c), bb * math.copysign(abs(sn) ** (2 / p), sn)))
        return out
    ss = [1.0, 0.72, 0.46, 0.24, 0.07]
    K = len(ss) - 1
    rings = [(ring(s), ye + H * (1 - s ** 1.2)) for s in ss]
    def col(m, k):
        t = 0.9 + 0.16 * (((m * 37 + seed) % 11) / 10) - 0.03 * k / K
        c = lin(C_THATCH)
        return (c[0] * t, c[1] * t, c[2] * t, 1.0)
    for k in range(len(rings) - 1):
        (r0, y0), (r1, y1) = rings[k], rings[k + 1]
        for m in range(M):
            n = (m + 1) % M
            ATL.poly([F.p(r0[m][0], y0, r0[m][1]), F.p(r0[n][0], y0, r0[n][1]), F.p(r1[n][0], y1, r1[n][1]), F.p(r1[m][0], y1, r1[m][1])],
                     col(m, k), None, (0, 1, 0), smooth=True)
    # 꼭대기 덮개(마지막 고리 안, 용마름이 덮음)
    rt, yt = rings[-1]
    ATL.poly([F.p(u, yt, v) for u, v in rt], col(0, K), None, (0, 1, 0), smooth=True)
    # 처마 두께(바깥 고리 아래로 0.32 m)와 밑면(바깥 고리 다각형 하나)
    r0, y0 = rings[0]
    edge = tuple(c * 0.72 for c in lin(C_THATCH)[:3]) + (1.0,)
    for m in range(M):
        n = (m + 1) % M
        nu, nv = (r0[m][0] + r0[n][0]) / 2, (r0[m][1] + r0[n][1]) / 2
        ATL.poly([F.p(r0[m][0], y0 - 0.32, r0[m][1]), F.p(r0[n][0], y0 - 0.32, r0[n][1]), F.p(r0[n][0], y0, r0[n][1]), F.p(r0[m][0], y0, r0[m][1])],
                 edge, None, F.d(nu, nv), smooth=True)
    ATL.poly([F.p(u, y0 - 0.32, v) for u, v in r0], tuple(c * 0.55 for c in lin(C_THATCH)[:3]) + (1.0,), None, (0, -1, 0))
    # 용마름: 용마루 따라 볏짚 띠(꼭대기 고리 위로 0.16 m), 양끝은 비탈 따라 조금 내려온 덮개
    top = ye + H
    box(F, -Lr - 0.12, Lr + 0.12, -0.22, 0.22, yt - 0.06, top + 0.16, C_THATCH_R, top=True)
    for su in (-1, 1):
        box(F, su * (Lr + 0.12) - 0.18, su * (Lr + 0.12) + 0.18, -0.16, 0.16, yt - 0.25, top + 0.06, C_THATCH_R, top=True)
    return top + 0.16


def minga(b, r):
    W, D = r['w'], r['d']
    # 여러 사각형으로 나뉜 외곽(ㄱ, ㄷ자 집, 33채): 사각형마다 기단, 댓돌, 지붕을 따로 지어서 좁은 조각(깊이 3.2 m 미만, 7개: 복도나 담 같은 띠)의
    # 기단과 댓돌이 큰 채 기단을 비껴 가로지름(gpu-a shots-1215-c 하회 hh2 270도: 기단이 계단과 어긋나 검은 판이 나옴). 좁은 조각은 짓지 않고,
    # 댓돌과 디딤돌은 가장 큰 사각형(본채)에만 놓음
    main = max(b['rects'], key=lambda q: q['w'] * q['d']) is r
    if not main and min(W, D) < 3.2:
        return 0.0
    F = Frame(r['x'], r['z'], r['a'])
    front = r.get('f', 1)
    gmin, gmax = b['g0'], b['g1']
    tiled = folk_tiled(b)
    # 벽선: 외곽(지붕 처마 끝 근사)에서 처마만큼 안쪽, 아주 작은 헛간도 2 x 1.6 m 이상
    e = 0.75 if not tiled else min(1.1, max(0.8, 0.13 * D))
    Wc, Dc = max(2.0, W - 2 * e), max(1.6, D - 2 * e)
    # 토석 기단: 낮고 벽선 밖 0.45 m, 비탈이면 막돌 축대가 아래까지(위가 다진 흙)
    hp = 0.32 if not tiled else 0.5
    floor = gmax + hp
    ws, ds = Wc / 2 + 0.45, Dc / 2 + 0.45
    box(F, -ws, ws, -ds, ds, gmin - 0.6, floor, C_PLINTH, 'plaster', tile=3.0, topcol=C_PLINTH_T, topreg='plaster')
    # 댓돌: 앞쪽 가운데 기단 위 넓적한 돌 하나(본채만)
    sv = front * (Dc / 2 + 0.24)
    if main:
        box(F, -0.55, 0.55, sv - 0.2, sv + 0.2, floor, floor + 0.14, C_STEP, sides=(1, 0, 1, 1) if front > 0 else (0, 1, 1, 1))
    # 기단이 높으면(땅에서 0.4 m 넘게: 비탈, 기와집 0.5 m 기단) 앞 가운데에 막돌 계단(댓돌 아래로 곧게 이어짐, 한 단 0.3 m 이하, 디딤 0.3 m,
    # 기단 앞면에 붙음). 앞 꼴은 기단 중간 높이 상자 하나라 위 댓돌과 이어지지 않고 어긋나 보였음(gpu-a shots-1215-c 하회 hh2 270도). 본채만
    rise = floor - gmin
    if main and rise > 0.4:
        ns = math.ceil(rise / 0.3)
        for k in range(1, ns):
            va, vb = ds + (k - 1) * 0.3, ds + k * 0.3
            v0, v1 = (va, vb) if front > 0 else (-vb, -va)
            box(F, -0.6, 0.6, v0, v1, gmin - 0.3, floor - rise * k / ns, C_PLINTH, 'plaster', tile=2.0, topcol=C_PLINTH_T, topreg='plaster')
    # 벽: 기단 위 벽높이(초가 2.0 m, 기와 2.4 m), 흙벽 또는 회벽. 기와집은 앞에 툇마루(깊이 0.9 m, 기둥은 앞선)
    hw = 2.0 if not tiled else min(2.6, 2.3 + 0.03 * Dc)
    porch = 0.9 if tiled and Dc >= 4.6 else 0.0
    wv0, wv1 = -Dc / 2, Dc / 2
    if porch:
        if front > 0: wv1 -= porch
        else: wv0 += porch
    wall_c = C_LIME_W if tiled else C_EARTH_W
    box(F, -Wc / 2, Wc / 2, wv0, wv1, floor, floor + hw, wall_c, 'plaster', tile=2.5, top=False)
    # 기와집 화방벽: 옆,뒷벽 아래 0.8 m 막돌 띠(벽에서 0.03 m 나옴, 앞벽 없음): 흰 벽 한 덩이가 막사 벽처럼 보이지 않게(일반 한옥 꼴 추정)
    if tiled:
        bv0, bv1 = (wv0 - 0.03, wv1 - 0.4) if front > 0 else (wv0 + 0.4, wv1 + 0.03)
        box(F, -Wc / 2 - 0.03, Wc / 2 + 0.03, bv0, bv1, floor, floor + 0.8, C_PLINTH, 'plaster', tile=2.0, top=False)
    if porch:  # 툇마루 마루판
        pv0, pv1 = (wv1, Dc / 2) if front > 0 else (-Dc / 2, wv0)
        box(F, -Wc / 2, Wc / 2, pv0, pv1, floor, floor + 0.42, C_FLOOR, 'white', topreg='floorwood', topcol=C_WHITE)
    # 기둥(네모, 칠 안 함): 칸 2.4 m 안팎, 앞,뒤 줄 + 양 옆 끝. 벽면에서 0.04 m 나옴
    nb = max(1, round(Wc / 2.4))
    us = [-Wc / 2 + Wc * i / nb for i in range(nb + 1)]
    pr = 0.1 if not tiled else 0.12
    fv = Dc / 2 if front > 0 else -Dc / 2
    bvv = -fv
    # 기둥은 벽에서 0.04 m 나온 면(가운데 기둥 바깥면 하나, 모서리 기둥 두 면)
    for u in us:
        for v in (fv, bvv):
            sv_ = 1 if v > 0 else -1
            vo = v + sv_ * 0.04
            ATL.poly([F.p(u - pr, floor, vo), F.p(u + pr, floor, vo), F.p(u + pr, floor + hw, vo), F.p(u - pr, floor + hw, vo)], C_POST, None, F.d(0, sv_))
            if u in (us[0], us[-1]):
                su = 1 if u > 0 else -1
                uo = u + su * 0.04
                ATL.poly([F.p(uo, floor, v - pr), F.p(uo, floor, v + pr), F.p(uo, floor + hw, v + pr), F.p(uo, floor + hw, v - pr)], C_POST, None, F.d(su, 0))
    # 도리,인방: 벽 위 둘레 띠, 문 높이 아래 인방(앞면)
    box(F, -Wc / 2 - 0.06, Wc / 2 + 0.06, -Dc / 2 - 0.06, Dc / 2 + 0.06, floor + hw - 0.2, floor + hw, C_POST, top=False)
    # 창호: 앞 벽(툇마루면 안쪽 벽) 칸마다 가운데 칸들은 외여닫이 종이문, 양끝 칸은 작은 봉창. 뒤 벽은 두 칸에 하나 작은 창
    wf = (wv1 if front > 0 else wv0) + front * 0.03
    for i in range(nb):
        uc = (us[i] + us[i + 1]) / 2
        bw = us[i + 1] - us[i]
        door = 0 < i < nb - 1 or nb <= 2
        # 기와집은 칸마다 같은 문이 줄지어(막사 창 줄) 보이지 않게: 가운데 칸 셋 중 하나는 봉창, 열 칸 중 둘은 막힌 벽(집,칸 해시, 추정)
        if tiled and door and nb > 2:
            hb = (sum(ord(c) for c in str(b['osm'])) * 31 + i * 17) % 10
            if hb < 2: continue
            if hb < 5: door = False
        if door:
            dw, y0, y1 = min(0.85, bw * 0.45), floor + (0.42 if porch else 0.05), floor + min(hw - 0.3, 1.75)
        else:
            dw, y0, y1 = min(0.6, bw * 0.35), floor + 0.8, floor + 1.35
        # 문틀(어두운 판, 종이보다 0.06 m 크게) + 창호지 + 가운데 가로 살 하나(띠살 근사), 모두 벽에서 조금씩 나온 판
        def fq(x0, x1, ya, yb, off, c):
            ATL.poly([F.p(x0, ya, wf + front * off), F.p(x1, ya, wf + front * off), F.p(x1, yb, wf + front * off), F.p(x0, yb, wf + front * off)], c, None, F.d(0, front))
        fq(uc - dw / 2 - 0.06, uc + dw / 2 + 0.06, y0 - 0.06, y1 + 0.06, 0.02, C_FRAME)
        fq(uc - dw / 2, uc + dw / 2, y0, y1, 0.035, C_PAPER)
        ym = (y0 + y1) / 2
        fq(uc - dw / 2, uc + dw / 2, ym - 0.025, ym + 0.025, 0.045, C_FRAME)
    wb = (-Dc / 2 if front > 0 else Dc / 2) - front * 0.03
    for i in range(0, nb, 2):
        uc = (us[i] + us[i + 1]) / 2
        y0, y1 = floor + 0.9, floor + 1.4
        ATL.poly([F.p(uc - 0.3, y0, wb - front * 0.01), F.p(uc + 0.3, y0, wb - front * 0.01), F.p(uc + 0.3, y1, wb - front * 0.01), F.p(uc - 0.3, y1, wb - front * 0.01)],
                 C_PAPER, None, F.d(0, -front))
    # 지붕
    yw = floor + hw
    if tiled:
        rw, rd = Wc + 2 * e, Dc + 2 * e
        # 팔작(합각, 처마 끝 들림)이 기본, 맞배는 본채 아닌 좁은 날개(깊이 4.2 m 미만: 행랑,부속채)만. 전엔 길이 1.3 배 넘는 채가 모두 곧은 맞배라
        # 긴 회색 막사처럼 읽힘(gpu-a shots-1215-k 하회 hh2 270도, hh3 90도, hh4 90도). 하회 기와 민가 본채,사랑채 팔작 + 행랑 맞배(일반 비례 추정)
        rk = 'matbae' if not main and rd < 4.2 else 'paljak'
        ye = yw + 0.15
        # 지붕 높이 상한 2.6 m: 넓은 덩어리 외곽(ㅁ자 집 한 조각 등, 하회 hh4)에 0.36 rd 를 그대로 주면 궁궐처럼 높고 가파른 팔작이 됨
        yr = ye + min(2.6, 0.36 * rd)
        soff = min(0.45, (e + 0.4) / (rd / 2))
        roof(F, rw, rd, ye, yr, rk, tint=C_GIWA, ridge=True, soffit_to=soff, japsang=0, plain=True, lift=0.35 if rk == 'paljak' else None)
        top = yr
    else:
        A, B = Wc / 2 + 0.7, Dc / 2 + 0.7
        # 물매 약 30 ~ 35도(초가 일반 추정): 앞 0.5 B(약 27도, 처마가 수직인 돔 꼴과 겹쳐 낮고 둥근 반구로 보임)보다 높게
        H = min(2.6, max(1.5, 0.62 * B))
        top = thatch_roof(F, A, B, yw - 0.1, H, sum(ord(c) for c in str(b['osm'])) % 11)
    add_coll(F, -ws, ws, -ds, ds, top)
    if W * D > 150:
        FAR.append(('b', r['x'], gmin, r['z'], Wc, yw - gmin, Dc, -r['a']))
    return top


def xg_of(kind, W, D):
    return {'paljak': max(0.8, W / 2 - D * 0.5 * 0.62), 'ujingak': max(0.4, W / 2 - D / 2 * 0.9), 'pyramid': 0.2}.get(kind, W / 2)


def pent_skirt(F, W, D, Wu, Du, y0, y1, lift, plain, soffit=.45, fascia=None, japsang=0):
    gcol = lin(C_GIWA)
    ns_l, ns_s, nt = 8, 6, 3

    def ring(s, side, t):
        # side 0:+v,1:-v,2:+u,3:-u ; s in [-1,1]
        if side in (0, 1):
            sg = 1 if side == 0 else -1
            eu, ev = s * W / 2, sg * (D / 2 - 0.02 * W * (1 - s * s))
            iu, iv = s * Wu / 2, sg * Du / 2
        else:
            sg = 1 if side == 2 else -1
            eu, ev = sg * (W / 2 - 0.02 * D * (1 - s * s)), s * D / 2
            iu, iv = sg * Wu / 2, s * Du / 2
        y = y0 + (y1 - y0) * g_prof(t) + lift * abs(s) ** 2.6 * (1 - t) ** 2
        return F.p(eu + (iu - eu) * t, y, ev + (iv - ev) * t)
    for side in range(4):
        ns = ns_l if side < 2 else ns_s
        out = F.d(0, 1) if side == 0 else F.d(0, -1) if side == 1 else F.d(1, 0) if side == 2 else F.d(-1, 0)
        for j in range(nt):
            for i in range(ns):
                sa, sb = -1 + 2 * i / ns, -1 + 2 * (i + 1) / ns
                ta, tb = j / nt, (j + 1) / nt
                q = [ring(sa, side, ta), ring(sb, side, ta), ring(sb, side, tb), ring(sa, side, tb)]
                GIWA.poly(q, gcol, [(sa * 3, ta * 2), (sb * 3, ta * 2), (sb * 3, tb * 2), (sa * 3, tb * 2)], (out[0] * 0.3, 1, out[2] * 0.3))
            if True:
                a, b = ring(sa if False else -1 + 2 * 0 / ns, side, 0), None
        for i in range(ns):
            sa, sb = -1 + 2 * i / ns, -1 + 2 * (i + 1) / ns
            a, b = ring(sa, side, 0), ring(sb, side, 0)
            c, d = ring(sb, side, soffit), ring(sa, side, soffit)
            q = [(p[0], p[1] - 0.3, p[2]) for p in (a, b, c, d)]
            wl = math.dist((a[0], a[2]), (b[0], b[2])) / 4.0
            ATL.poly(q, C_WHITE if not plain else 0xc8b49a, quad_uv('rafter', 0, wl), (0, -1, 0))
            if fascia is not None:
                ATL.poly([q[3], q[2], (q[2][0], fascia, q[2][2]), (q[3][0], fascia, q[3][2])], C_WHITE, quad_uv('gable', 0, wl), out)
            ATL.poly([a, b, (b[0], b[1] - 0.3, b[2]), (a[0], a[1] - 0.3, a[2])], C_WHITE, [uvr('tileend', 0, 1), uvr('tileend', wl, 1), uvr('tileend', wl, 0), uvr('tileend', 0, 0)], out)
    if japsang:                                      # hip ridges of the lower roof with their figures
        def hip(su, sv, t):
            return (su * (W / 2 + (Wu / 2 - W / 2) * t), y0 + (y1 - y0) * g_prof(t) + lift * (1 - t) ** 2, sv * (D / 2 + (Du / 2 - D / 2) * t))
        for su in (1, -1):
            for sv in (1, -1):
                ridge_strip(F, [hip(su, sv, t) for t in (0, .3, .62, 1)], .22, .36)
                for m in range(japsang):
                    u, y, v = hip(su, sv, .07 + .56 * m / japsang)
                    taper(F, u, v, y + .22, y + .74, .13, .13, .05, .05, 0x3c4044, top=False)
    # 차양 위 마루 (흰 띠)
    for side, (pa, pb) in enumerate((((-Wu / 2, Du / 2), (Wu / 2, Du / 2)), ((Wu / 2, -Du / 2), (-Wu / 2, -Du / 2)), ((Wu / 2, Du / 2), (Wu / 2, -Du / 2)), ((-Wu / 2, -Du / 2), (-Wu / 2, Du / 2)))):
        ridge_strip(F, [(pa[0], y1, pa[1]), (pb[0], y1, pb[1])], 0.22, 0.4)


def hex_pavilion(b):
    """향원정, 존덕정 등 다각 정자 (모임지붕, 중층 가능)."""
    pts = b['poly']
    cx = sum(p[0] for p in pts) / len(pts)
    cz = sum(p[1] for p in pts) / len(pts)
    R = max(math.hypot(p[0] - cx, p[1] - cz) for p in pts)
    n = b['hex']
    F = Frame(cx, cz, 0)
    gmin, gmax = b['g0'], b['g1']
    floor = gmax + 0.8
    Rs = R * 0.72
    poly_n = lambda rr: [(rr * math.cos(2 * math.pi * i / n + math.pi / n), rr * math.sin(2 * math.pi * i / n + math.pi / n)) for i in range(n)]
    base = poly_n(Rs + 0.4)
    for i in range(n):
        a, c = base[i], base[(i + 1) % n]
        ATL.poly([F.p(a[0], gmin - 0.5, a[1]), F.p(c[0], gmin - 0.5, c[1]), F.p(c[0], floor, c[1]), F.p(a[0], floor, a[1])], C_STONE,
                 [uvr('ashlar', 0, 0), uvr('ashlar', 1, 0), uvr('ashlar', 1, 1), uvr('ashlar', 0, 1)], ((a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2))
    ATL.poly([F.p(p[0], floor, p[1]) for p in base], C_STONE_TOP, None, (0, 1, 0))
    colc = C_COLUMN_PLAIN if b['plain'] else C_COLUMN
    cols = poly_n(Rs - 0.5)
    hc = 3.0
    y = floor
    for story in range(2 if b['double'] else 1):
        rr = Rs - 0.5 - story * 0.25
        cs = poly_n(rr)
        for (u, v) in cs:
            column(F, u, v, y, y + hc, 0.2, colc)
        # 난간
        for i in range(n):
            a, c = cs[i], cs[(i + 1) % n]
            for hh in (0.75,):
                ATL.poly([F.p(a[0], y + hh, a[1]), F.p(c[0], y + hh, c[1]), F.p(c[0], y + hh + 0.1, c[1]), F.p(a[0], y + hh + 0.1, a[1])], C_RAIL, None, ((a[0] + c[0]), 0, (a[1] + c[1])))
            mu, mv = (a[0] + c[0]) / 2, (a[1] + c[1]) / 2
            ATL.poly([F.p(a[0], y + hc - 0.6, a[1]), F.p(c[0], y + hc - 0.6, c[1]), F.p(c[0], y + hc, c[1]), F.p(a[0], y + hc, a[1])], C_WHITE,
                     [uvr('band' if not b['plain'] else 'plainband', 0, 0), uvr('band' if not b['plain'] else 'plainband', 1, 0), uvr('band' if not b['plain'] else 'plainband', 1, 1), uvr('band' if not b['plain'] else 'plainband', 0, 1)], (mu, 0, mv))
        ATL.poly([F.p(p[0], y + 0.02, p[1]) for p in cs], lin(C_FLOOR), None, (0, 1, 0))
        y += hc
        # 지붕 (아래층은 차양, 위층은 모임)
        Re = rr + 1.3
        last = story == (1 if b['double'] else 0)
        ytop = y + (Re * 0.95 if last else 0.9)
        er = poly_n(Re)
        tr = poly_n(0.35 if last else rr - 0.35)
        for i in range(n):
            a, c = er[i], er[(i + 1) % n]
            ta, tc = tr[i], tr[(i + 1) % n]
            ye = y - 0.1
            for j in range(3):
                k0, k1 = j / 3, (j + 1) / 3
                p = lambda e, t, k: F.p(e[0] + (t[0] - e[0]) * k, ye + (ytop - ye) * g_prof(k) + (0.45 * (1 - k) ** 2 if True else 0), e[1] + (t[1] - e[1]) * k)
                GIWA.poly([p(a, ta, k0), p(c, tc, k0), p(c, tc, k1), p(a, ta, k1)], lin(C_GIWA), [(0, k0 * 2), (1.5, k0 * 2), (1.5, k1 * 2), (0, k1 * 2)], ((a[0] + c[0]), 1, (a[1] + c[1])))
            q = [F.p(a[0], ye + 0.45, a[1]), F.p(c[0], ye + 0.45, c[1]), F.p(c[0], ye + 0.15, c[1]), F.p(a[0], ye + 0.15, a[1])]
            ATL.poly(q, C_WHITE, [uvr('tileend', 0, 1), uvr('tileend', 1, 1), uvr('tileend', 1, 0), uvr('tileend', 0, 0)], ((a[0] + c[0]), 0, (a[1] + c[1])))
            ridge_strip(F, [(a[0], ye + 0.45, a[1]), (ta[0], ytop, ta[1])], 0.15, 0.25)
        if last:
            box(F, -0.25, 0.25, -0.25, 0.25, ytop - 0.1, ytop + 1.0, C_RIDGE_T)
        y = ytop - 0.2
    COLL.append({'pts': [[round(F.p(p[0], 0, p[1])[0], 2), round(F.p(p[0], 0, p[1])[2], 2)] for p in base], 'h': round(y + 1, 2)})
    FAR.append(('f', cx, gmin, cz, Rs, Rs, Rs, Rs, floor + hc - gmin, 0.0))
    return y


def simplify3(pts, tol):
    """더글러스 포커 (평면 + 높이), 담장 정점 수 축소."""
    if len(pts) < 3: return pts
    a, b = np.array(pts[0], float), np.array(pts[-1], float)
    ab = b - a
    L2 = float(np.dot(ab, ab)) or 1e-9
    best, bi = -1, -1
    for i in range(1, len(pts) - 1):
        p = np.array(pts[i], float)
        t = max(0, min(1, float(np.dot(p - a, ab)) / L2))
        d = float(np.linalg.norm(p - (a + ab * t)))
        if d > best: best, bi = d, i
    if best <= tol and math.hypot(ab[0], ab[1]) < 40: return [pts[0], pts[-1]]
    if best <= tol: bi = len(pts) // 2
    return simplify3(pts[:bi + 1], tol)[:-1] + simplify3(pts[bi:], tol)


# == 창덕궁 후원(비원) 유네스코 전용 건축, 수경 빌더 (ATL, GIWA, GLOW 3드로우콜 유지) ==
C_WATER_DEEP = 0x1c4a42
C_WATER_EDGE = 0x2e6859
C_POND_BED = 0x15352d
C_LOTUS_A = 0x3b743a
C_LOTUS_B = 0x4c8745
C_LOTUS_PINK = 0xe8a0b2
C_LOTUS_CREAM = 0xf4e3e8
C_PINE_BARK = 0x764530
C_PINE_DARK = 0x5c3626
C_PINE_N1 = 0x2a5230
C_PINE_N2 = 0x37663a
C_PINE_N3 = 0x457842
C_MOSS = 0x4e6c38
C_MOSS_D = 0x3f582e
C_FINIAL = 0x484e54
C_FINIAL_GOLD = 0xc5a255
C_WOOD_DARK = 0x543828
C_ROCK = 0x868178
UV_W = uvr('white', 0.5, 0.5)


def _wpoly(acc, pts, col, hint=None, smooth=False):
    acc.poly(pts, col, [UV_W] * len(pts), hint, smooth=smooth)


def _lathe(F, u, v, profile, n, col, smooth=True, cap_top=True, cap_bot=False):
    """profile: [(y, r), ...] 회전체."""
    rings = [[F.p(u + r * math.cos(2 * math.pi * i / n), y, v + r * math.sin(2 * math.pi * i / n)) for i in range(n)] for y, r in profile]
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        for i in range(n):
            j = (i + 1) % n
            ang = 2 * math.pi * (i + 0.5) / n
            _wpoly(ATL, [r0[i], r0[j], r1[j], r1[i]], col, F.d(math.cos(ang), math.sin(ang)), smooth=smooth)
    if cap_top and profile[-1][1] > 1e-4:
        ct = F.p(u, profile[-1][0], v)
        rt = rings[-1]
        for i in range(n):
            j = (i + 1) % n
            _wpoly(ATL, [ct, rt[i], rt[j]], col, (0, 1, 0), smooth=False)
    if cap_bot and profile[0][1] > 1e-4:
        cb = F.p(u, profile[0][0], v)
        rb = rings[0]
        for i in range(n):
            j = (i + 1) % n
            _wpoly(ATL, [cb, rb[j], rb[i]], col, (0, -1, 0), smooth=False)


def oct_pier(F, u, v, y0, y1, r_bot=0.34, r_top=0.27, col=C_STONE):
    """연못 속 장초석 팔각 돌기둥 (하부 받침 + 팔각 몸통 + 상부 주두)."""
    h_foot = min(0.45, max(0.15, (y1 - y0) * 0.2))
    h_cap = 0.22
    box(F, u - r_bot - 0.14, u + r_bot + 0.14, v - r_bot - 0.14, v + r_bot + 0.14, y0, y0 + h_foot, C_STONE_D, 'ashlar', tile=2.0, topcol=C_STONE_TOP)
    _lathe(F, u, v, [(y0 + h_foot - 0.02, r_bot), (y1 - h_cap + 0.02, r_top)], 8, col, smooth=False, cap_top=False)
    box(F, u - r_top - 0.10, u + r_top + 0.10, v - r_top - 0.10, v + r_top + 0.10, y1 - h_cap, y1, C_STONE_TOP)


def turned_col(F, u, v, y0, y1, r=0.18, col=C_COLUMN, n=10, base=True):
    """배흘림 원기둥 + 초석 + 주두."""
    yb = y0
    if base:
        box(F, u - r - 0.12, u + r + 0.12, v - r - 0.12, v + r + 0.12, y0 - 0.04, y0 + 0.10, C_BASE, topcol=C_STONE_TOP)
        _lathe(F, u, v, [(y0 + 0.08, r * 1.25), (y0 + 0.20, r * 1.06)], 8, C_STONE_TOP, smooth=False, cap_top=True)
        yb = y0 + 0.18
    H = max(0.3, y1 - yb)
    _lathe(F, u, v, [(yb, r * 1.00), (yb + H * 0.35, r * 1.07), (yb + H * 0.85, r * 0.96), (y1, r * 0.92)], n, col, smooth=True, cap_top=False)
    box(F, u - r * 1.35, u + r * 1.35, v - r * 1.35, v + r * 1.35, y1 - 0.12, y1 + 0.06, C_WOOD_DARK)


def gyejanangan_seg(F, p0, p1, y, out_dir, col=C_RAIL):
    """한국 전통 계자난간 구간 (하엽, 계자각, 동자주, 돌란대, 두겁대)."""
    u0, v0 = p0
    u1, v1 = p1
    du, dv = u1 - u0, v1 - v0
    L = math.hypot(du, dv)
    if L < 0.25: return
    tx, tz = du / L, dv / L
    # 바깥 법선 정렬
    nx, nz = -tz, tx
    if nx * out_dir[0] + nz * out_dir[1] < 0:
        nx, nz = -nx, -nz

    def rail_bar(off_n, y_lo, y_hi, half_t, c):
        for sg in (1, -1):
            a = F.p(u0 + nx * (off_n + sg * half_t), y_lo, v0 + nz * (off_n + sg * half_t))
            b = F.p(u1 + nx * (off_n + sg * half_t), y_lo, v1 + nz * (off_n + sg * half_t))
            c1 = F.p(u1 + nx * (off_n + sg * half_t), y_hi, v1 + nz * (off_n + sg * half_t))
            d = F.p(u0 + nx * (off_n + sg * half_t), y_hi, v0 + nz * (off_n + sg * half_t))
            _wpoly(ATL, [a, b, c1, d], c, F.d(sg * nx, sg * nz))
        t0 = F.p(u0 + nx * (off_n - half_t), y_hi, v0 + nz * (off_n - half_t))
        t1 = F.p(u1 + nx * (off_n - half_t), y_hi, v1 + nz * (off_n - half_t))
        t2 = F.p(u1 + nx * (off_n + half_t), y_hi, v1 + nz * (off_n + half_t))
        t3 = F.p(u0 + nx * (off_n + half_t), y_hi, v0 + nz * (off_n + half_t))
        _wpoly(ATL, [t0, t1, t2, t3], c, (0, 1, 0))

    rail_bar(0.0, y + 0.14, y + 0.22, 0.065, col)
    rail_bar(0.04, y + 0.46, y + 0.56, 0.065, col)
    rail_bar(0.09, y + 0.72, y + 0.82, 0.075, C_WOOD_DARK)
    n_post = max(2, int(round(L / 1.05)) + 1)
    for k in range(n_post):
        t = k / (n_post - 1)
        pu, pv = u0 + du * t, v0 + dv * t
        # 바깥으로 살짝 젖힌 계자각
        for s_lo, s_hi, y_a, y_b in ((0.0, 0.04, y, y + 0.42), (0.04, 0.09, y + 0.42, y + 0.74)):
            p_a = (pu + nx * s_lo, pv + nz * s_lo)
            p_b = (pu + nx * s_hi, pv + nz * s_hi)
            w_p = 0.05
            _wpoly(ATL, [F.p(p_a[0] - tx * w_p, y_a, p_a[1] - tz * w_p), F.p(p_a[0] + tx * w_p, y_a, p_a[1] + tz * w_p),
                         F.p(p_b[0] + tx * w_p, y_b, p_b[1] + tz * w_p), F.p(p_b[0] - tx * w_p, y_b, p_b[1] - tz * w_p)], col, F.d(nx, nz))
            _wpoly(ATL, [F.p(p_a[0] + tx * w_p, y_a, p_a[1] + tz * w_p), F.p(p_a[0] - tx * w_p, y_a, p_a[1] - tz * w_p),
                         F.p(p_b[0] - tx * w_p, y_b, p_b[1] - tz * w_p), F.p(p_b[0] + tx * w_p, y_b, p_b[1] + tz * w_p)], col, F.d(-nx, -nz))
        if k < n_post - 1:
            mu, mv = u0 + du * (t + 0.5 / (n_post - 1)), v0 + dv * (t + 0.5 / (n_post - 1))
            box(F, mu - 0.045, mu + 0.045, mv - 0.045, mv + 0.045, y + 0.22, y + 0.72, col, top=False)


def finial_jeolbyeongtong(F, u, v, y0, sc=1.0):
    """정자 지붕 꼭대기 절병통."""
    _lathe(F, u, v, [
        (y0, 0.34 * sc), (y0 + 0.16 * sc, 0.28 * sc), (y0 + 0.28 * sc, 0.18 * sc),
        (y0 + 0.44 * sc, 0.30 * sc), (y0 + 0.62 * sc, 0.28 * sc), (y0 + 0.78 * sc, 0.15 * sc),
    ], 8, C_FINIAL, smooth=True, cap_top=True)
    _lathe(F, u, v, [
        (y0 + 0.78 * sc, 0.17 * sc), (y0 + 0.90 * sc, 0.13 * sc),
    ], 8, C_FINIAL_GOLD, smooth=True, cap_top=False)
    n = 8
    r_cone = 0.13 * sc
    y_cone = y0 + 0.90 * sc
    apex = F.p(u, y0 + 1.18 * sc, v)
    ring = [F.p(u + r_cone * math.cos(2 * math.pi * i / n), y_cone, v + r_cone * math.sin(2 * math.pi * i / n)) for i in range(n)]
    for i in range(n):
        j = (i + 1) % n
        ang = 2 * math.pi * (i + 0.5) / n
        _wpoly(ATL, [ring[i], ring[j], apex], C_FINIAL_GOLD, F.d(math.cos(ang), math.sin(ang)), smooth=True)


def hanging_lantern(F, u, v, y_top, drop=0.42):
    """전통 초롱등 (목재 틀 ATL + 온백색 내부 등불 GLOW)."""
    yc = y_top - drop
    box(F, u - 0.04, u + 0.04, v - 0.04, v + 0.04, yc + 0.18, y_top + 0.06, C_WOOD_DARK, top=False)
    _lathe(F, u, v, [(yc + 0.14, 0.24), (yc + 0.22, 0.08)], 6, C_WOOD_DARK, smooth=False, cap_top=True)
    _lathe(F, u, v, [(yc - 0.18, 0.14), (yc - 0.14, 0.20)], 6, C_WOOD_DARK, smooth=False, cap_top=False)
    n = 6
    r = 0.17
    r0 = [F.p(u + r * math.cos(2 * math.pi * i / n), yc - 0.14, v + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
    r1 = [F.p(u + r * math.cos(2 * math.pi * i / n), yc + 0.14, v + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
    for i in range(n):
        j = (i + 1) % n
        ang = 2 * math.pi * (i + 0.5) / n
        GLOW.poly([r0[i], r0[j], r1[j], r1[i]], lin(C_GLOW), None, F.d(math.cos(ang), math.sin(ang)), smooth=True)
    GLOW.poly(r0[::-1], lin(C_GLOW), None, (0, -1, 0))


def _tube_seg(F, p0, p1, r0, r1, col, n=6):
    a = np.array(F.p(*p0), float)
    b = np.array(F.p(*p1), float)
    d = b - a
    L = float(np.linalg.norm(d))
    if L < 1e-4: return
    ax = d / L
    ref = np.array([0.0, 1.0, 0.0]) if abs(ax[1]) < 0.9 else np.array([1.0, 0.0, 0.0])
    e1 = np.cross(ax, ref); e1 /= np.linalg.norm(e1)
    e2 = np.cross(ax, e1)
    ring0 = [tuple(a + r0 * (math.cos(2 * math.pi * i / n) * e1 + math.sin(2 * math.pi * i / n) * e2)) for i in range(n)]
    ring1 = [tuple(b + r1 * (math.cos(2 * math.pi * i / n) * e1 + math.sin(2 * math.pi * i / n) * e2)) for i in range(n)]
    for i in range(n):
        j = (i + 1) % n
        nm = tuple(math.cos(2 * math.pi * (i + 0.5) / n) * e1 + math.sin(2 * math.pi * (i + 0.5) / n) * e2)
        _wpoly(ATL, [ring0[i], ring0[j], ring1[j], ring1[i]], col, nm, smooth=True)


def _needle_pad(F, u, y, v, rx, ry, rz, col, n=8):
    """소나무 솔잎 구름 덩어리 (가지 끝과 밀착된 납작한 돔)."""
    r_bot = [F.p(u + rx * 0.72 * math.cos(2 * math.pi * i / n), y - ry * 0.25, v + rz * 0.72 * math.sin(2 * math.pi * i / n)) for i in range(n)]
    r_mid = [F.p(u + rx * math.cos(2 * math.pi * i / n), y + ry * 0.15, v + rz * math.sin(2 * math.pi * i / n)) for i in range(n)]
    r_top = [F.p(u + rx * 0.52 * math.cos(2 * math.pi * i / n), y + ry * 0.72, v + rz * 0.52 * math.sin(2 * math.pi * i / n)) for i in range(n)]
    apex = F.p(u, y + ry, v)
    col_d = C_PINE_N1 if col != C_PINE_N1 else 0x224428
    for i in range(n):
        j = (i + 1) % n
        ang = 2 * math.pi * (i + 0.5) / n
        nm = F.d(math.cos(ang), math.sin(ang))
        _wpoly(ATL, [r_bot[i], r_bot[j], r_mid[j], r_mid[i]], col_d, (nm[0], -0.3, nm[2]), smooth=True)
        _wpoly(ATL, [r_mid[i], r_mid[j], r_top[j], r_top[i]], col, (nm[0], 0.5, nm[2]), smooth=True)
        _wpoly(ATL, [r_top[i], r_top[j], apex], col, (nm[0] * 0.3, 1.0, nm[2] * 0.3), smooth=True)
    _wpoly(ATL, r_bot[::-1], col_d, (0, -1, 0))


def sculpted_pine(F, u0, v0, y0, sc=1.0):
    """부용지 원도 한국 적송(소나무): 굽은 줄기, 뻗은 가지, 다층 솔잎 구름, 괴석."""
    trunk = [
        (u0, y0 - 0.15, v0, 0.42 * sc),
        (u0 + 0.25 * sc, y0 + 1.0 * sc, v0 + 0.18 * sc, 0.31 * sc),
        (u0 + 0.75 * sc, y0 + 2.15 * sc, v0 + 0.45 * sc, 0.26 * sc),
        (u0 + 0.45 * sc, y0 + 3.35 * sc, v0 + 0.25 * sc, 0.22 * sc),
        (u0 - 0.15 * sc, y0 + 4.45 * sc, v0 - 0.15 * sc, 0.17 * sc),
        (u0 + 0.15 * sc, y0 + 5.25 * sc, v0 + 0.05 * sc, 0.10 * sc),
    ]
    for i in range(len(trunk) - 1):
        p0, p1 = trunk[i], trunk[i + 1]
        _tube_seg(F, p0[:3], p1[:3], p0[3], p1[3], C_PINE_BARK if i > 0 else C_PINE_DARK, n=7)
    # 4개 주가지 + 가지 끝 밀착 솔잎 구름
    branches = [
        ([(trunk[2][:3]), (u0 + 2.0 * sc, y0 + 2.45 * sc, v0 + 1.15 * sc), (u0 + 3.2 * sc, y0 + 2.35 * sc, v0 + 1.65 * sc)], 0.17 * sc,
         [(2.1, 2.55, 1.2, 1.4, 0.62, 1.2, C_PINE_N2), (3.25, 2.45, 1.7, 1.5, 0.58, 1.25, C_PINE_N3), (2.7, 2.85, 1.4, 1.2, 0.52, 1.0, C_PINE_N2)]),
        ([(trunk[2][:3]), (u0 - 1.15 * sc, y0 + 2.8 * sc, v0 + 1.45 * sc), (u0 - 2.3 * sc, y0 + 2.95 * sc, v0 + 2.1 * sc)], 0.16 * sc,
         [(-1.25, 2.95, 1.5, 1.35, 0.58, 1.15, C_PINE_N1), (-2.35, 3.05, 2.15, 1.45, 0.55, 1.25, C_PINE_N2), (-1.75, 3.35, 1.85, 1.15, 0.50, 1.0, C_PINE_N3)]),
        ([(trunk[3][:3]), (u0 + 1.65 * sc, y0 + 3.75 * sc, v0 - 1.35 * sc), (u0 + 2.55 * sc, y0 + 3.85 * sc, v0 - 2.15 * sc)], 0.15 * sc,
         [(1.7, 3.9, -1.4, 1.35, 0.56, 1.15, C_PINE_N2), (2.6, 3.95, -2.15, 1.35, 0.54, 1.2, C_PINE_N3), (2.05, 4.25, -1.75, 1.1, 0.48, 0.95, C_PINE_N2)]),
        ([(trunk[4][:3]), (u0 - 1.55 * sc, y0 + 4.65 * sc, v0 - 1.15 * sc), (u0 - 2.45 * sc, y0 + 4.7 * sc, v0 - 1.55 * sc)], 0.14 * sc,
         [(-1.6, 4.75, -1.2, 1.3, 0.55, 1.1, C_PINE_N2), (-2.45, 4.8, -1.55, 1.35, 0.52, 1.15, C_PINE_N3), (-1.05, 5.1, -0.75, 1.2, 0.52, 1.05, C_PINE_N2)]),
    ]
    for pts, r_start, pads in branches:
        for i in range(len(pts) - 1):
            _tube_seg(F, pts[i], pts[i + 1], r_start * (0.65 ** i), r_start * (0.65 ** (i + 1)), C_PINE_BARK, n=6)
        for du, dy, dv, rx, ry, rz, col in pads:
            _needle_pad(F, u0 + du * sc, y0 + dy * sc, v0 + dv * sc, rx * sc, ry * sc, rz * sc, col, n=8)
    # 정상부 솔잎 구름
    for du, dy, dv, rx, ry, rz, col in (
        (0.15, 5.25, 0.05, 1.75, 0.72, 1.55, C_PINE_N2),
        (0.75, 5.05, 0.55, 1.25, 0.55, 1.15, C_PINE_N3),
        (-0.55, 5.15, -0.35, 1.30, 0.55, 1.15, C_PINE_N1),
        (0.20, 5.65, 0.10, 1.15, 0.52, 1.05, C_PINE_N3),
    ):
        _needle_pad(F, u0 + du * sc, y0 + dy * sc, v0 + dv * sc, rx * sc, ry * sc, rz * sc, col, n=8)
    # 뿌리 주변 괴석 3개
    for du, dv, rx, ry, rz in ((-0.95, 0.65, 0.65, 0.55, 0.50), (0.95, -0.85, 0.75, 0.68, 0.58), (-0.55, -1.15, 0.55, 0.45, 0.48)):
        _needle_pad(F, u0 + du * sc, y0 + 0.05 * sc, v0 + dv * sc, rx * sc, ry * sc, rz * sc, C_ROCK, n=6)


def _lotus_pad(F, u, v, y_w, r, bloom=False, idx=0):
    n = 7
    col = C_LOTUS_A if idx % 2 == 0 else C_LOTUS_B
    # -vp 14 양자화 격자(약 4.15 cm) 이상 띄워 수면과 Z-fighting 방지
    pts = [F.p(u + r * math.cos(2 * math.pi * i / n + idx * 0.4), y_w + 0.095, v + r * math.sin(2 * math.pi * i / n + idx * 0.4)) for i in range(n)]
    _wpoly(ATL, pts, col, (0, 1, 0))
    if bloom:
        pcol = C_LOTUS_PINK if idx % 3 != 0 else C_LOTUS_CREAM
        for k in range(5):
            a = 2 * math.pi * k / 5 + idx * 0.3
            a1 = a + 0.55
            p0 = F.p(u, y_w + 0.12, v)
            p1 = F.p(u + r * 0.55 * math.cos(a), y_w + 0.25, v + r * 0.55 * math.sin(a))
            p2 = F.p(u + r * 0.55 * math.cos(a1), y_w + 0.25, v + r * 0.55 * math.sin(a1))
            _wpoly(ATL, [p0, p1, p2], pcol, (0, 1, 0))


def huwon_pond(f):
    """부용지(원도+적송) 및 애련지: 다단 장대석 호안, 갑석, 옹벽 스커트, 비취색 수면, 연잎/연꽃."""
    F = Frame(f['x'], f['z'], f['a'])
    W, D = f['w'], f['d']
    hw, hd = W / 2, D / 2
    g = f.get('g', 0)
    if 'bankY' in f:
        y_bank = f['bankY']
        y_water = f['waterY']
        y_skirt = f['skirtY']
    else:
        y_bank = g + f.get('bankOffset', 0.30)
        y_water = y_bank - f.get('waterDrop', 0.55)
        y_skirt = g - f.get('skirtDepth', 2.4)
    y_bed = y_water - 0.90
    wt = 1.25  # 석축 호안 두께
    # 4면 장대석 석축 호안 + 상부 갑석 (모서리 비겹침 분할로 Z-fighting 제거)
    walls_spec = [
        (-hw - wt, hw + wt, -hd - wt, -hd, -hw - wt - 0.12, hw + wt + 0.12, -hd - wt - 0.12, -hd + 0.12),
        (-hw - wt, hw + wt, hd, hd + wt, -hw - wt - 0.12, hw + wt + 0.12, hd - 0.12, hd + wt + 0.12),
        (-hw - wt, -hw, -hd, hd, -hw - wt - 0.12, -hw + 0.12, -hd + 0.12, hd - 0.12),
        (hw, hw + wt, -hd, hd, hw - 0.12, hw + wt + 0.12, -hd + 0.12, hd - 0.12),
    ]
    for u0, u1, v0, v1, cu0, cu1, cv0, cv1 in walls_spec:
        box(F, u0, u1, v0, v1, y_skirt, y_bank - 0.18, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_D)
        box(F, cu0, cu1, cv0, cv1, y_bank - 0.18, y_bank, C_STONE_TOP, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
    # 외곽 옹벽 하부 보강턱 (경사지 안정)
    box(F, -hw - wt - 0.25, hw + wt + 0.25, -hd - wt - 0.25, hd + wt + 0.25, y_skirt, min(y_bank - 0.9, y_skirt + 1.4), C_STONE_D, 'ashlar', tile=4.0, top=True)
    # 북측 어정 입수구 석조 수로
    box(F, -1.1, 1.1, -hd - wt - 0.5, -hd + 0.55, y_water - 0.2, y_bank + 0.12, C_STONE_TOP, 'ashlar', tile=2.0)
    box(F, -0.55, 0.55, -hd - wt - 0.55, -hd + 0.65, y_water + 0.08, y_bank - 0.16, C_WATER_EDGE)
    # 연못 바닥 (깊이감)
    _wpoly(ATL, [F.p(-hw, y_bed, -hd), F.p(hw, y_bed, -hd), F.p(hw, y_bed, hd), F.p(-hw, y_bed, hd)], C_POND_BED, (0, 1, 0))
    # 비취색 수면 (10x8 분할, 중앙 짙은 에메랄드 -> 가장자리 맑은 옥빛)
    nu, nv = 10, 8
    c_deep = lin(C_WATER_DEEP)
    c_edge = lin(C_WATER_EDGE)
    isl_r = f.get('islandR', 0.0)
    for j in range(nv):
        va, vb = -hd + D * j / nv, -hd + D * (j + 1) / nv
        for i in range(nu):
            ua, ub = -hw + W * i / nu, -hw + W * (i + 1) / nu
            um, vm = (ua + ub) / 2, (va + vb) / 2
            de = min(hw - abs(um), hd - abs(vm))
            if isl_r > 0:
                de = min(de, max(0.0, math.hypot(um, vm) - isl_r))
            t = max(0.0, min(1.0, de / 4.2))
            col = tuple(c_edge[k] * (1 - t) + c_deep[k] * t for k in range(3)) + (1.0,)
            _wpoly(ATL, [F.p(ua, y_water, va), F.p(ub, y_water, va), F.p(ub, y_water, vb), F.p(ua, y_water, vb)], col, (0, 1, 0))
    # 연잎, 연꽃
    if f.get('lotus'):
        for idx in range(28):
            ang = idx * 2.39996 + 0.4
            rad_u = (0.35 + 0.55 * ((idx * 37) % 19) / 18) * (hw - 1.8)
            rad_v = (0.35 + 0.55 * ((idx * 53) % 17) / 16) * (hd - 1.8)
            lu = math.cos(ang) * rad_u
            lv = math.sin(ang) * rad_v
            if isl_r > 0 and math.hypot(lu, lv) < isl_r + 1.6:
                continue
            # 부용정/애련정 기둥 진입부 비우기
            if isl_r > 0 and abs(lu) < 4.5 and lv > hd - 4.0:
                continue
            if isl_r == 0 and abs(lu) < 4.5 and lv < -hd + 3.8:
                continue
            _lotus_pad(F, lu, lv, y_water, 0.28 + 0.14 * (idx % 3), bloom=(idx % 3 == 0), idx=idx)
    # 부용지 원도(둥근 돌섬) + 소나무
    if isl_r > 0:
        ni = 24
        yi_top = y_bank + 0.16
        for i in range(ni):
            a0, a1 = 2 * math.pi * i / ni, 2 * math.pi * (i + 1) / ni
            p0, p1 = (isl_r * math.cos(a0), isl_r * math.sin(a0)), (isl_r * math.cos(a1), isl_r * math.sin(a1))
            ATL.poly([F.p(p0[0], y_bed, p0[1]), F.p(p1[0], y_bed, p1[1]), F.p(p1[0], yi_top, p1[1]), F.p(p0[0], yi_top, p0[1])],
                     C_STONE, quad_uv('ashlar', 0, 2 * math.pi * isl_r / ni / 3.2), F.d(math.cos((a0 + a1) / 2), math.sin((a0 + a1) / 2)))
            # 갑석 원형 링
            ro = isl_r + 0.18
            ri = isl_r - 0.62
            po0, po1 = (ro * math.cos(a0), ro * math.sin(a0)), (ro * math.cos(a1), ro * math.sin(a1))
            pi0, pi1 = (ri * math.cos(a0), ri * math.sin(a0)), (ri * math.cos(a1), ri * math.sin(a1))
            ATL.poly([F.p(po0[0], yi_top, po0[1]), F.p(po1[0], yi_top, po1[1]), F.p(po1[0], yi_top + 0.18, po1[1]), F.p(po0[0], yi_top + 0.18, po0[1])],
                     C_STONE_TOP, quad_uv('ashlar', 0, 0.4), F.d(math.cos((a0 + a1) / 2), math.sin((a0 + a1) / 2)))
            _wpoly(ATL, [F.p(po0[0], yi_top + 0.18, po0[1]), F.p(po1[0], yi_top + 0.18, po1[1]), F.p(pi1[0], yi_top + 0.18, pi1[1]), F.p(pi0[0], yi_top + 0.18, pi0[1])],
                   C_STONE_TOP, (0, 1, 0))
        # 섬 중앙 이끼/잔디 마운드
        r_m = [isl_r - 0.58, (isl_r - 0.58) * 0.55, 0.0]
        y_m = [yi_top + 0.14, yi_top + 0.68, yi_top + 0.92]
        for k in range(2):
            for i in range(ni):
                a0, a1 = 2 * math.pi * i / ni, 2 * math.pi * (i + 1) / ni
                q0 = F.p(r_m[k] * math.cos(a0), y_m[k], r_m[k] * math.sin(a0))
                q1 = F.p(r_m[k] * math.cos(a1), y_m[k], r_m[k] * math.sin(a1))
                col_m = C_MOSS if k == 1 else C_MOSS_D
                if k == 1:
                    _wpoly(ATL, [q0, q1, F.p(0, y_m[2], 0)], col_m, (0, 1, 0), smooth=True)
                else:
                    q2 = F.p(r_m[k + 1] * math.cos(a1), y_m[k + 1], r_m[k + 1] * math.sin(a1))
                    q3 = F.p(r_m[k + 1] * math.cos(a0), y_m[k + 1], r_m[k + 1] * math.sin(a0))
                    _wpoly(ATL, [q0, q1, q2, q3], col_m, (0, 1, 0), smooth=True)
        if f.get('pine'):
            sculpted_pine(F, 0.15, -0.20, yi_top + 0.85, sc=1.12)
        add_coll(F, -isl_r, isl_r, -isl_r, isl_r, yi_top + 1.0)
        FAR.append(('b', f['x'], yi_top, f['z'], 5.0, 6.2, 5.0, 0.0))
    return y_bank + (7.0 if f.get('pine') else 0.5)


def huwon_bandoji(f):
    """관람정 앞 반도지: 곡선 자연석 호안, 깊은 경사 옹벽 스커트, 비취색 수면, 연잎."""
    F = Frame(f['x'], f['z'], f.get('a', 0.0))
    rx, rz = f.get('rx', 7.2), f.get('rz', 6.4)
    y_bank = f.get('bankY', f.get('g', 0) + 0.25)
    y_water = f.get('waterY', y_bank - 0.50)
    y_skirt = f.get('skirtY', y_water - 3.4)
    y_bed = y_water - 0.90
    N = 28
    # 북쪽 관람정 외곽 기둥 아래로 자연스럽게 감싸는 곡선 호안
    inner = []
    outer = []
    for i in range(N):
        th = 2 * math.pi * i / N
        lobe = 1.0 + 0.10 * math.cos(2 * th + 0.5) + 0.08 * math.sin(3 * th - 0.3)
        # 북북서(관람정 외곽 기둥 아래, th ~ -1.65 rad) 완만한 만곡 확장
        d_n = math.atan2(math.sin(th + 1.65), math.cos(th + 1.65))
        lobe += 0.16 * math.exp(-(d_n / 0.60) ** 2)
        ru, rv = rx * lobe, rz * lobe
        inner.append((ru * math.cos(th), rv * math.sin(th)))
        outer.append(((ru + 1.15) * math.cos(th), (rv + 1.15) * math.sin(th)))
    # 곡선 장대석 호안벽 + 갑석 + 깊은 경사 스커트
    for i in range(N):
        j = (i + 1) % N
        pi0, pi1 = inner[i], inner[j]
        po0, po1 = outer[i], outer[j]
        L_in = math.hypot(pi1[0] - pi0[0], pi1[1] - pi0[1])
        L_out = math.hypot(po1[0] - po0[0], po1[1] - po0[1])
        nx_in, nz_in = -(pi1[1] - pi0[1]), (pi1[0] - pi0[0])
        if nx_in * pi0[0] + nz_in * pi0[1] > 0:
            nx_in, nz_in = -nx_in, -nz_in
        ATL.poly([F.p(pi0[0], y_bed, pi0[1]), F.p(pi1[0], y_bed, pi1[1]), F.p(pi1[0], y_bank - 0.16, pi1[1]), F.p(pi0[0], y_bank - 0.16, pi0[1])],
                 C_STONE, quad_uv('ashlar', 0, L_in / 3.5), F.d(nx_in, nz_in))
        ATL.poly([F.p(po0[0], y_skirt, po0[1]), F.p(po1[0], y_skirt, po1[1]), F.p(po1[0], y_bank - 0.16, po1[1]), F.p(po0[0], y_bank - 0.16, po0[1])],
                 C_STONE_D, quad_uv('ashlar', 0, L_out / 3.5), F.d(-nx_in, -nz_in))
        ATL.poly([F.p(po0[0], y_bank - 0.16, po0[1]), F.p(po1[0], y_bank - 0.16, po1[1]), F.p(po1[0], y_bank, po1[1]), F.p(po0[0], y_bank, po0[1])],
                 C_STONE_TOP, quad_uv('ashlar', 0, L_out / 3.5), F.d(-nx_in, -nz_in))
        ATL.poly([F.p(pi0[0], y_bank - 0.16, pi0[1]), F.p(pi1[0], y_bank - 0.16, pi1[1]), F.p(pi1[0], y_bank, pi1[1]), F.p(pi0[0], y_bank, pi0[1])],
                 C_STONE_TOP, quad_uv('ashlar', 0, L_in / 3.5), F.d(nx_in, nz_in))
        _wpoly(ATL, [F.p(pi0[0], y_bank, pi0[1]), F.p(pi1[0], y_bank, pi1[1]), F.p(po1[0], y_bank, po1[1]), F.p(po0[0], y_bank, po0[1])], C_STONE_TOP, (0, 1, 0))
    # 동심원 비취색 수면 (중앙 짙은 비취 -> 중간 -> 가장자리 맑은 옥빛, 줄무늬 없음)
    c_deep = lin(C_WATER_DEEP)
    c_edge = lin(C_WATER_EDGE)
    c_mid = tuple(c_deep[k] * 0.55 + c_edge[k] * 0.45 for k in range(3)) + (1.0,)
    ring_m1 = [(p[0] * 0.48, p[1] * 0.48) for p in inner]
    ring_m2 = [(p[0] * 0.78, p[1] * 0.78) for p in inner]
    ctr = F.p(0, y_water, 0)
    for i in range(N):
        j = (i + 1) % N
        _wpoly(ATL, [ctr, F.p(ring_m1[i][0], y_water, ring_m1[i][1]), F.p(ring_m1[j][0], y_water, ring_m1[j][1])], c_deep, (0, 1, 0))
        _wpoly(ATL, [F.p(ring_m1[i][0], y_water, ring_m1[i][1]), F.p(ring_m2[i][0], y_water, ring_m2[i][1]), F.p(ring_m2[j][0], y_water, ring_m2[j][1]), F.p(ring_m1[j][0], y_water, ring_m1[j][1])], c_mid, (0, 1, 0))
        _wpoly(ATL, [F.p(ring_m2[i][0], y_water, ring_m2[i][1]), F.p(inner[i][0], y_water, inner[i][1]), F.p(inner[j][0], y_water, inner[j][1]), F.p(ring_m2[j][0], y_water, ring_m2[j][1])], c_edge, (0, 1, 0))
        _wpoly(ATL, [F.p(0, y_bed, 0), F.p(inner[i][0], y_bed, inner[i][1]), F.p(inner[j][0], y_bed, inner[j][1])], C_POND_BED, (0, 1, 0))
    if f.get('lotus'):
        for idx in range(14):
            a = idx * 2.39996 + 0.9
            frac = 0.25 + 0.45 * ((idx * 29) % 11) / 10
            lu, lv = rx * frac * math.cos(a), rz * frac * math.sin(a)
            if lv < -3.2: continue  # 관람정 기둥 근처 비움
            _lotus_pad(F, lu, lv, y_water, 0.26 + 0.10 * (idx % 3), bloom=(idx % 3 == 0), idx=idx)
    return y_bank + 0.4


def buyongjeong_pavilion(b):
    """부용정 (보물): 십자형(十) 평면, 부용지 수면 위 팔각 장초석 두 기둥, 계자난간, 4방향 교차 팔작지붕."""
    pts = b['poly']
    cx = sum(p[0] for p in pts) / len(pts)
    cz = sum(p[1] for p in pts) / len(pts)
    # 부용지 남안과 정확히 직교하도록 실제 외곽선 변 방향(-0.4406 rad) 정렬
    a = -0.4406
    F = Frame(cx, cz, a)
    F90 = Frame(cx, cz, a + math.pi / 2)
    y_bank = -24.22
    y_water = -24.72
    y_skirt = -26.80
    y_floor = -23.02  # 호안 위 1.20 m, 수면 위 1.70 m
    # 1. 남/동/서 육지측 십자 기단 (비겹침 3조각) + 남측 진입 돌계단과 소맷돌
    box(F, -1.95, 1.95, -1.35, 3.65, y_skirt, y_bank + 0.22, C_STONE, 'ashlar', tile=3.0, topcol=C_STONE_TOP)
    box(F, -3.65, -1.95, -1.35, 1.95, y_skirt, y_bank + 0.22, C_STONE, 'ashlar', tile=3.0, topcol=C_STONE_TOP)
    box(F, 1.95, 3.65, -1.35, 1.95, y_skirt, y_bank + 0.22, C_STONE, 'ashlar', tile=3.0, topcol=C_STONE_TOP)
    # 남측(+v) 5단 화강석 계단 + 양옆 소맷돌
    for s in range(5):
        ys = y_floor - 0.12 - (s + 1) * (y_floor - 0.12 - (y_bank - 0.65)) / 5.5
        box(F, -1.15, 1.15, 3.55 + s * 0.30, 3.55 + (s + 1) * 0.30, y_skirt, ys, C_STONE_D, 'ashlar', tile=2.5, topcol=C_STONE_TOP)
    for su in (-1, 1):
        _wpoly(ATL, [F.p(su * 1.28, y_bank - 0.8, 5.15), F.p(su * 1.28, y_bank - 0.8, 3.45),
                     F.p(su * 1.28, y_floor + 0.22, 3.45), F.p(su * 1.28, y_bank + 0.15, 5.15)], C_STONE_TOP, F.d(su, 0))
        box(F, su * 1.15, su * 1.40, 3.45, 5.15, y_skirt, y_bank + 0.10, C_STONE, topcol=C_STONE_TOP)
    # 2. 북측(-v) 부용지 수면 속 상징 팔각 장초석 돌기둥 2기 + 육지측 누하주 석주
    for su in (-1, 1):
        oct_pier(F, su * 1.42, -3.22, y_skirt, y_floor - 0.16, r_bot=0.36, r_top=0.28, col=C_STONE)
        oct_pier(F, su * 1.42, -1.55, y_skirt, y_floor - 0.16, r_bot=0.30, r_top=0.25, col=C_STONE_D)
        oct_pier(F, su * 3.22, -1.42, y_bank - 0.2, y_floor - 0.16, r_bot=0.26, r_top=0.22, col=C_STONE_D)
        oct_pier(F, su * 3.22, 1.42, y_bank - 0.2, y_floor - 0.16, r_bot=0.26, r_top=0.22, col=C_STONE_D)
        oct_pier(F, su * 1.42, 3.22, y_bank - 0.2, y_floor - 0.16, r_bot=0.26, r_top=0.22, col=C_STONE_D)
    # 3. 십자형 누마루(비겹침 3조각으로 Z-fighting 완전 제거)
    box(F, -1.72, 1.72, -3.48, 3.48, y_floor - 0.28, y_floor, C_WOOD_DARK, topreg='floorwood', topcol=C_WHITE, bottom=True)
    box(F, -3.48, -1.72, -1.72, 1.72, y_floor - 0.28, y_floor, C_WOOD_DARK, topreg='floorwood', topcol=C_WHITE, bottom=True)
    box(F, 1.72, 3.48, -1.72, 1.72, y_floor - 0.28, y_floor, C_WOOD_DARK, topreg='floorwood', topcol=C_WHITE, bottom=True)
    # 4. 십자 둘레 계자난간 (남측 계단 진입구 개방)
    rail_segs = [
        ((-1.62, -3.40), (1.62, -3.40), (0, -1)),
        ((1.62, -3.40), (1.62, -1.62), (1, 0)),
        ((1.62, -1.62), (3.40, -1.62), (0, -1)),
        ((3.40, -1.62), (3.40, 1.62), (1, 0)),
        ((3.40, 1.62), (1.62, 1.62), (0, 1)),
        ((1.62, 1.62), (1.62, 3.40), (1, 0)),
        ((-1.62, 3.40), (-1.62, 1.62), (-1, 0)),
        ((-1.62, 1.62), (-3.40, 1.62), (0, 1)),
        ((-3.40, 1.62), (-3.40, -1.62), (-1, 0)),
        ((-3.40, -1.62), (-1.62, -1.62), (0, -1)),
        ((-1.62, -1.62), (-1.62, -3.40), (-1, 0)),
    ]
    for p0, p1, od in rail_segs:
        gyejanangan_seg(F, p0, p1, y_floor, od, C_RAIL)
    # 5. 배흘림 석간주 기둥 (십자 둘레 12주 + 내부 4주) + 단청 창방/공포대
    hc = 2.95
    yb0 = y_floor + hc
    yb1 = yb0 + 0.72
    cross_cols = [
        (-1.42, -3.22), (1.42, -3.22), (-1.42, 3.22), (1.42, 3.22),
        (-3.22, -1.42), (-3.22, 1.42), (3.22, -1.42), (3.22, 1.42),
        (-1.42, -1.42), (1.42, -1.42), (-1.42, 1.42), (1.42, 1.42),
    ]
    for cu, cv in cross_cols:
        turned_col(F, cu, cv, y_floor, yb0, r=0.17, col=C_COLUMN, n=10, base=True)
    band(F, [-1.52, 1.52], [-3.32, 3.32], yb0, yb0 + 0.34, 'band', out=0.10)
    band(F, [-3.32, 3.32], [-1.52, 1.52], yb0, yb0 + 0.34, 'band', out=0.10)
    band(F, [-1.58, 1.58], [-3.38, 3.38], yb0 + 0.34, yb1, 'gongpo', out=0.14)
    band(F, [-3.38, 3.38], [-1.58, 1.58], yb0 + 0.34, yb1, 'gongpo', out=0.14)
    # 6. 4방향 교차 팔작지붕 (동서 + 남북 직교) + 중앙 절병통
    ye = yb1 - 0.12
    yr = ye + 2.38
    roof(F, 9.6, 5.2, ye, yr, 'paljak', tint=C_GIWA, ridge=True, soffit_to=0.42, japsang=3, plain=False, lift=0.45)
    roof(F90, 9.6, 5.2, ye, yr + 0.018, 'paljak', tint=C_GIWA, ridge=True, soffit_to=0.42, japsang=3, plain=False, lift=0.45)
    finial_jeolbyeongtong(F, 0.0, 0.0, yr + 0.42, sc=0.85)
    # 7. 야간 등불 (Night_Emissive)
    for lu, lv in ((0.0, -2.35), (0.0, 2.35), (-2.35, 0.0), (2.35, 0.0)):
        hanging_lantern(F, lu, lv, yb0 - 0.02, drop=0.46)
    glow_strip(F, -1.4, 1.4, -3.45, yb0 + 0.15)
    glow_strip(F, -1.4, 1.4, 3.45, yb0 + 0.15)
    add_coll(F, -3.5, 3.5, -1.7, 1.7, yr + 1.0)
    add_coll(F, -1.7, 1.7, -3.5, 3.5, yr + 1.0)
    FAR.append(('b', cx, y_bank, cz, 7.2, yr - y_bank + 1.0, 7.2, -a))
    return yr + 1.5


def eosumun_gate(b):
    """어수문 (보물): 높은 중앙 어문 + 양옆 낮은 협문 2칸, 화강석 다단 기단과 남측 계단, 팔작지붕."""
    r = b['rects'][0]
    F = Frame(r['x'], r['z'], r['a'])
    gmin, gmax = b['g0'], b['g1']
    y_base = gmax + 0.55
    y_skirt = gmin - 2.2
    # 1. 다단 장대석 축대 기단 + 남측(+v, 부용지 방향) 넓은 돌계단 + 북측(-v, 주합루 방향) 계단
    box(F, -5.8, 5.8, -2.55, 2.55, y_skirt, y_base, C_STONE, 'ashlar', tile=3.5, topcol=C_STONE_TOP)
    for s in range(6):
        ys = y_base - (s + 1) * (y_base - gmin + 0.3) / 6.5
        box(F, -2.05, 2.05, 2.55 + s * 0.36, 2.55 + (s + 1) * 0.36, y_skirt, ys, C_STONE_D, 'ashlar', tile=3.0, topcol=C_STONE_TOP)
    for su in (-1, 1):
        box(F, su * 2.05, su * 2.42, 2.55, 4.75, y_skirt, y_base - 0.15, C_STONE_TOP, 'ashlar', tile=2.5)
    for s in range(3):
        ys = y_base - (s + 1) * 0.25
        box(F, -1.85, 1.85, -2.55 - (s + 1) * 0.36, -2.55 - s * 0.36, y_skirt, ys, C_STONE_D, 'ashlar', tile=3.0, topcol=C_STONE_TOP)
    # 2. 중앙 높은 어문 (1칸 웅장한 통로 + 높은 팔각 화강석 주초석 + 판문 + 상부 홍살/공포)
    hc_mid = 3.85
    ym0 = y_base + hc_mid
    ym1 = ym0 + 0.85
    for su in (-2.05, 2.05):
        for sv in (-1.35, 1.35):
            # 어수문 특유의 높은 화강석 받침주초
            box(F, su - 0.36, su + 0.36, sv - 0.36, sv + 0.36, y_base - 0.05, y_base + 0.62, C_STONE_TOP, 'ashlar', tile=1.5)
            turned_col(F, su, sv, y_base + 0.60, ym0, r=0.22, col=C_COLUMN, n=10, base=False)
    # 중앙 판문 (반쯤 열린 쌍문)
    for su in (-1, 1):
        F_door = Frame(*F.p(su * 1.88, 0, 0)[::2], r['a'] + su * 0.95)
        box(F_door, -0.04, 0.04, -1.45, 0.0, y_base + 0.10, y_base + 2.95, C_WHITE, 'gate', tile=1.45)
    # 상부 홍살(창방 아래 붉은 살) + 단청 공포대
    box(F, -2.10, 2.10, -0.14, 0.14, y_base + 3.05, y_base + 3.28, C_COLUMN)
    for k in range(11):
        uk = -1.75 + 3.50 * k / 10
        box(F, uk - 0.04, uk + 0.04, -0.04, 0.04, y_base + 3.28, ym0, C_COLUMN, top=False)
    band(F, [-2.12, 2.12], [-1.42, 1.42], ym0, ym0 + 0.38, 'band', out=0.14)
    band(F, [-2.18, 2.18], [-1.48, 1.48], ym0 + 0.38, ym1, 'gongpo', out=0.18)
    # 중앙 팔작지붕
    ye_m = ym1 - 0.10
    yr_m = ye_m + 2.45
    roof(F, 7.6, 5.6, ye_m, yr_m, 'paljak', tint=C_GIWA, ridge=True, soffit_to=0.42, japsang=3, plain=False, lift=0.45)
    # 3. 좌우 낮은 협문 2기 + 연결 궁장 날개벽
    hc_s = 2.40
    ys0 = y_base + hc_s
    ys1 = ys0 + 0.45
    for sg in (-1, 1):
        uc = sg * 3.85
        Fs = Frame(*F.p(uc, 0, 0)[::2], r['a'])
        for su in (-1.10, 1.10):
            for sv in (-0.95, 0.95):
                turned_col(Fs, su, sv, y_base, ys0, r=0.14, col=C_COLUMN, n=8, base=True)
        # 협문 판문 + 문턱
        box(Fs, -1.02, 1.02, -0.12, 0.12, y_base, y_base + 0.18, C_STONE_D)
        ATL.poly([Fs.p(-1.02, y_base + 0.18, 0.05), Fs.p(1.02, y_base + 0.18, 0.05), Fs.p(1.02, y_base + 2.10, 0.05), Fs.p(-1.02, y_base + 2.10, 0.05)], C_WHITE, quad_uv('gate', 0, 1), Fs.d(0, 1))
        ATL.poly([Fs.p(1.02, y_base + 0.18, -0.05), Fs.p(-1.02, y_base + 0.18, -0.05), Fs.p(-1.02, y_base + 2.10, -0.05), Fs.p(1.02, y_base + 2.10, -0.05)], C_WHITE, quad_uv('gate', 0, 1), Fs.d(0, -1))
        band(Fs, [-1.15, 1.15], [-1.00, 1.00], ys0, ys1, 'band', out=0.08)
        roof(Fs, 3.6, 3.2, ys1 - 0.08, ys1 + 1.15, 'matbae', tint=C_GIWA, ridge=True, soffit_to=0.35, japsang=0, plain=False)
        # 양끝 궁장 날개벽
        w0, w1 = (4.95, 6.45) if sg > 0 else (-6.45, -4.95)
        box(F, w0, w1, -0.35, 0.35, y_skirt, y_base + 0.75, C_STONE, 'ashlar', tile=2.5)
        box(F, w0, w1, -0.32, 0.32, y_base + 0.75, y_base + 1.95, C_WALL_UP, 'plaster', tile=2.5)
        box(F, w0 - 0.15, w1 + 0.15, -0.58, 0.58, y_base + 1.95, y_base + 2.28, C_WALL_TOP)
    # 4. 야간 등불
    hanging_lantern(F, 0.0, 0.0, ym0 - 0.05, drop=0.45)
    glow_strip(F, -2.1, 2.1, 1.55, ym0 + 0.20)
    add_coll(F, -5.8, -1.65, -2.2, 2.2, yr_m)
    add_coll(F, 1.65, 5.8, -2.2, 2.2, yr_m)
    FAR.append(('b', r['x'], gmin, r['z'], 11.2, yr_m - gmin + 0.8, 4.8, -r['a']))
    return yr_m + 1.0


def aeryeonjeong_pavilion(b):
    """애련정: 애련지 북안에서 연못 속 두 장초석 기둥으로 내민 사각 정자, 사모지붕 + 절병통."""
    pts = b['poly']
    cx = sum(p[0] for p in pts) / len(pts)
    cz = sum(p[1] for p in pts) / len(pts)
    a = -0.0181  # +v = 남쪽(애련지 수면), -v = 북쪽(육지 진입)
    F = Frame(cx, cz, a)
    y_bank = -21.35
    y_water = -21.85
    y_skirt = -26.20
    y_floor = -20.32
    # 1. 북측(-v) 육지 화강석 기단 + 진입 계단
    box(F, -3.35, 3.35, -3.35, 1.25, y_skirt, y_bank + 0.18, C_STONE, 'ashlar', tile=3.2, topcol=C_STONE_TOP)
    for s in range(5):
        ys = y_floor - 0.12 - (s + 1) * (y_floor - 0.12 - (y_bank - 0.85)) / 5.5
        box(F, -1.05, 1.05, -3.35 - (s + 1) * 0.30, -3.35 - s * 0.30, y_skirt, ys, C_STONE_D, 'ashlar', tile=2.0, topcol=C_STONE_TOP)
    # 2. 남측(+v) 애련지 수면 속 팔각 장초석 2기 + 중간/북측 주초석
    for su in (-2.42, 2.42):
        oct_pier(F, su, 2.62, y_water - 1.25, y_floor - 0.14, r_bot=0.35, r_top=0.28, col=C_STONE)
        oct_pier(F, su, 0.0, y_bank - 0.15, y_floor - 0.14, r_bot=0.26, r_top=0.22, col=C_STONE_D)
        oct_pier(F, su, -2.42, y_bank - 0.15, y_floor - 0.14, r_bot=0.26, r_top=0.22, col=C_STONE_D)
    # 3. 사각 누마루 데크 + 계자난간 (동, 남, 서 3면; 북측 계단 개방)
    box(F, -2.85, 2.85, -2.85, 2.85, y_floor - 0.26, y_floor, C_WOOD_DARK, topreg='floorwood', topcol=C_WHITE, bottom=True)
    gyejanangan_seg(F, (-2.75, 2.75), (2.75, 2.75), y_floor, (0, 1), C_RAIL)
    gyejanangan_seg(F, (2.75, -2.75), (2.75, 2.75), y_floor, (1, 0), C_RAIL)
    gyejanangan_seg(F, (-2.75, 2.75), (-2.75, -2.75), y_floor, (-1, 0), C_RAIL)
    # 4. 8개 배흘림 원기둥 + 단청 창방/공포
    hc = 3.05
    yb0 = y_floor + hc
    yb1 = yb0 + 0.68
    for cu in (-2.42, 0.0, 2.42):
        for cv in (-2.42, 0.0, 2.42):
            if cu == 0.0 and cv == 0.0: continue
            turned_col(F, cu, cv, y_floor, yb0, r=0.17, col=C_COLUMN, n=10, base=True)
    band(F, [-2.52, 0.0, 2.52], [-2.52, 0.0, 2.52], yb0, yb0 + 0.32, 'band', out=0.10)
    band(F, [-2.58, 0.0, 2.58], [-2.58, 0.0, 2.58], yb0 + 0.32, yb1, 'gongpo', out=0.14)
    # 5. 사모지붕(모임지붕) + 절병통
    ye = yb1 - 0.14
    yr = ye + 3.45
    roof(F, 8.8, 8.8, ye, yr, 'pyramid', tint=C_GIWA, ridge=True, soffit_to=0.45, japsang=3, plain=False, lift=0.48)
    finial_jeolbyeongtong(F, 0.0, 0.0, yr + 0.65, sc=0.95)
    # 6. 야간 등불
    hanging_lantern(F, 0.0, 0.0, yb0 - 0.04, drop=0.48)
    glow_strip(F, -2.2, 2.2, 2.62, yb0 + 0.15)
    add_coll(F, -2.9, 2.9, -2.9, 2.9, yr + 1.0)
    FAR.append(('b', cx, y_bank, cz, 6.2, yr - y_bank + 1.0, 6.2, -a))
    return yr + 1.5


def jondeokjeong_pavilion(b):
    """존덕정: 한국 유일 육각 겹지붕 정자 (내부 6주 + 외부 12쌍주, 2단 육각 기단, 이중 육각 모임지붕, 절병통)."""
    pts = b['poly']
    cx = sum(p[0] for p in pts) / len(pts)
    cz = sum(p[1] for p in pts) / len(pts)
    F = Frame(cx, cz, 0.0)
    gmin, gmax = b['g0'], b['g1']
    y_skirt = min(gmin - 3.6, -11.5)
    y_t1 = gmax + 0.45
    y_t2 = gmax + 0.92
    y_floor = y_t2 + 0.40
    n = 6
    hex_pts = lambda r: [(r * math.cos(2 * math.pi * i / n + math.pi / 6), r * math.sin(2 * math.pi * i / n + math.pi / 6)) for i in range(n)]

    # 1. 2단 육각 장대석 기단 + 남측 진입 계단
    for r_tier, y_lo, y_hi in ((3.95, y_skirt, y_t1), (3.25, y_t1 - 0.05, y_t2)):
        hp = hex_pts(r_tier)
        for i in range(n):
            p0, p1 = hp[i], hp[(i + 1) % n]
            nm = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)
            L = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
            ATL.poly([F.p(p0[0], y_lo, p0[1]), F.p(p1[0], y_lo, p1[1]), F.p(p1[0], y_hi - 0.14, p1[1]), F.p(p0[0], y_hi - 0.14, p0[1])],
                     C_STONE, quad_uv('ashlar', 0, L / 3.0), F.d(*nm))
            ATL.poly([F.p(p0[0] * 1.02, y_hi - 0.14, p0[1] * 1.02), F.p(p1[0] * 1.02, y_hi - 0.14, p1[1] * 1.02),
                      F.p(p1[0] * 1.02, y_hi, p1[1] * 1.02), F.p(p0[0] * 1.02, y_hi, p0[1] * 1.02)], C_STONE_TOP, quad_uv('ashlar', 0, L / 3.0), F.d(*nm))
        _wpoly(ATL, [F.p(p[0] * 1.02, y_hi, p[1] * 1.02) for p in hp], C_STONE_TOP, (0, 1, 0))
    # 남측 육각 변(v = 2.81..3.42)에 딱 맞춘 5단 돌계단
    for s in range(5):
        ys = y_floor - 0.06 - (s + 1) * (y_floor - gmax) / 5.4
        box(F, -0.82, 0.82, 2.75 + s * 0.34, 2.75 + (s + 1) * 0.34, y_skirt, ys, C_STONE_D, 'ashlar', tile=2.0, topcol=C_STONE_TOP)
    # 2. 육각 누마루 + 계자난간 (남측 1변 진입구 개방)
    dk = hex_pts(2.96)
    for i in range(n):
        p0, p1 = dk[i], dk[(i + 1) % n]
        nm = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)
        _wpoly(ATL, [F.p(p0[0], y_t2, p0[1]), F.p(p1[0], y_t2, p1[1]), F.p(p1[0], y_floor, p1[1]), F.p(p0[0], y_floor, p0[1])], C_WOOD_DARK, F.d(*nm))
        if nm[1] < 1.8:  # 남측 계단 방향 제외
            gyejanangan_seg(F, p0, p1, y_floor, nm, C_RAIL)
    ATL.poly([F.p(p[0], y_floor, p[1]) for p in dk], C_WHITE, [uvr('floorwood', p[0] / 3.0, (p[1] + 3.0) / 6.0) for p in dk], (0, 1, 0))
    # 3. 이중 동심 육각 열주 (내부 6주 + 외부 12쌍주) + 단청 창방/공포
    y_low0 = y_floor + 2.72
    y_low1 = y_low0 + 0.56
    y_up0 = y_floor + 4.25
    y_up1 = y_up0 + 0.60
    h_in = hex_pts(1.58)
    h_out = hex_pts(2.74)
    for pu, pv in h_in:
        turned_col(F, pu, pv, y_floor, y_up0, r=0.16, col=C_COLUMN, n=10, base=True)
    for i in range(n):
        pu, pv = h_out[i]
        # 존덕정 특유의 바깥 모서리 쌍기둥 (원기둥 + 보조 기둥)
        ang = 2 * math.pi * i / n + math.pi / 6
        tx, tz = -math.sin(ang), math.cos(ang)
        turned_col(F, pu - tx * 0.19, pv - tz * 0.19, y_floor, y_low0, r=0.11, col=C_COLUMN, n=8, base=True)
        turned_col(F, pu + tx * 0.19, pv + tz * 0.19, y_floor, y_low0, r=0.11, col=C_COLUMN, n=8, base=True)
    # 하부/상부 육각 단청 띠
    for r_b, yb_a, yb_b, reg in ((2.82, y_low0, y_low0 + 0.26, 'band'), (2.86, y_low0 + 0.26, y_low1, 'gongpo'),
                                 (1.66, y_up0 - 0.55, y_up0, 'wall'), (1.72, y_up0, y_up1, 'gongpo')):
        bp = hex_pts(r_b)
        for i in range(n):
            p0, p1 = bp[i], bp[(i + 1) % n]
            nm = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)
            ATL.poly([F.p(p0[0], yb_a, p0[1]), F.p(p1[0], yb_a, p1[1]), F.p(p1[0], yb_b, p1[1]), F.p(p0[0], yb_b, p0[1])],
                     C_WHITE, quad_uv(reg, 0, 1.0), F.d(*nm))

    # 4. 이중 육각 겹지붕 (하층 차양 육각 + 상층 우산 육각 모임지붕)
    def hex_roof_tier(r_eave, r_top, y_e, y_t, lift, japsang_n):
        er = hex_pts(r_eave)
        tr = hex_pts(r_top)
        ns = 4
        for i in range(n):
            a0, c0 = er[i], er[(i + 1) % n]
            ta, tc = tr[i], tr[(i + 1) % n]
            nm_out = ((a0[0] + c0[0]) / 2, (a0[1] + c0[1]) / 2)
            for j in range(ns):
                k0, k1 = j / ns, (j + 1) / ns
                def hp(e, t, k, is_corner):
                    y_val = y_e + (y_t - y_e) * g_prof(k) + (lift * (1 - k) ** 2.2 if is_corner else lift * 0.25 * (1 - k) ** 2.2)
                    return F.p(e[0] + (t[0] - e[0]) * k, y_val, e[1] + (t[1] - e[1]) * k)
                # 2등분 가로 분할로 처마 앙곡(안허리곡) 표현
                ma, mc = ((a0[0] + c0[0]) * 0.485, (a0[1] + c0[1]) * 0.485), ((ta[0] + tc[0]) * 0.5, (ta[1] + tc[1]) * 0.5)
                for eL, eR, tL, tR, cL, cR, u0, u1 in (
                    (a0, ma, ta, mc, True, False, 0.0, 1.1),
                    (ma, c0, mc, tc, False, True, 1.1, 2.2),
                ):
                    GIWA.poly([hp(eL, tL, k0, cL), hp(eR, tR, k0, cR), hp(eR, tR, k1, cR), hp(eL, tL, k1, cL)],
                              lin(C_GIWA), [(u0, k0 * 2.2), (u1, k0 * 2.2), (u1, k1 * 2.2), (u0, k1 * 2.2)], (nm_out[0] * 0.4, 1.0, nm_out[1] * 0.4))
            # 막새 + 서까래 밑면
            eA = F.p(a0[0], y_e + lift, a0[1]); eC = F.p(c0[0], y_e + lift, c0[1])
            eM = F.p((a0[0] + c0[0]) * 0.485, y_e + lift * 0.25, (a0[1] + c0[1]) * 0.485)
            inA = F.p(a0[0] * 0.72 + ta[0] * 0.28, y_e + (y_t - y_e) * 0.18 - 0.18, a0[1] * 0.72 + ta[1] * 0.28)
            inC = F.p(c0[0] * 0.72 + tc[0] * 0.28, y_e + (y_t - y_e) * 0.18 - 0.18, c0[1] * 0.72 + tc[1] * 0.28)
            inM = F.p(((a0[0] + c0[0]) * 0.485) * 0.72 + ((ta[0] + tc[0]) * 0.5) * 0.28,
                      y_e + (y_t - y_e) * 0.18 - 0.20,
                      ((a0[1] + c0[1]) * 0.485) * 0.72 + ((ta[1] + tc[1]) * 0.5) * 0.28)
            for pL, pR in ((eA, eM), (eM, eC)):
                ATL.poly([pL, pR, (pR[0], pR[1] - 0.22, pR[2]), (pL[0], pL[1] - 0.22, pL[2])], C_WHITE,
                         [uvr('tileend', 0, 1), uvr('tileend', 0.65, 1), uvr('tileend', 0.65, 0), uvr('tileend', 0, 0)], F.d(*nm_out))
            eAb = (eA[0], eA[1] - 0.22, eA[2])
            eMb = (eM[0], eM[1] - 0.22, eM[2])
            eCb = (eC[0], eC[1] - 0.22, eC[2])
            ATL.poly([eAb, eMb, inM, inA], C_WHITE, quad_uv('rafter', 0, 1.0), (0, -1, 0))
            ATL.poly([eMb, eCb, inC, inM], C_WHITE, quad_uv('rafter', 0, 1.0), (0, -1, 0))
            # 육각 추녀마루 (기와 곡면과 밀착) + 잡상
            rpath = [(a0[0] + (ta[0] - a0[0]) * (m / 4), y_e + (y_t - y_e) * g_prof(m / 4) + lift * (1 - m / 4) ** 2.2 - 0.04, a0[1] + (ta[1] - a0[1]) * (m / 4)) for m in range(5)]
            ridge_strip(F, rpath, 0.13, 0.21)
            for jm in range(japsang_n):
                kk = 0.16 + 0.16 * jm
                ju = a0[0] + (ta[0] - a0[0]) * kk
                jv = a0[1] + (ta[1] - a0[1]) * kk
                jy = y_e + (y_t - y_e) * g_prof(kk) + lift * (1 - kk) ** 2.2
                box(F, ju - 0.08, ju + 0.08, jv - 0.08, jv + 0.08, jy + 0.14, jy + 0.38, C_JAPSANG, top=False)

    hex_roof_tier(4.25, 1.72, y_low1 - 0.10, y_up0 - 0.10, 0.36, 0)
    y_peak = y_up1 + 2.55
    hex_roof_tier(3.35, 0.18, y_up1 - 0.08, y_peak, 0.42, 2)
    finial_jeolbyeongtong(F, 0.0, 0.0, y_peak - 0.02, sc=0.92)
    # 5. 야간 등불 (육각 내부 초롱등 + 상부 처마 안쪽 육각 등불)
    hanging_lantern(F, 0.0, 0.0, y_low0 + 0.10, drop=0.52)
    hanging_lantern(F, 0.0, 0.0, y_up0 - 0.10, drop=0.35)
    COLL.append({'pts': [[round(F.p(p[0], 0, p[1])[0], 2), round(F.p(p[0], 0, p[1])[2], 2)] for p in hex_pts(3.6)], 'h': round(y_peak + 1.0, 2)})
    FAR.append(('f', cx, gmin, cz, 3.6, 3.6, 0.4, 0.4, y_peak - gmin, 0.0))
    return y_peak + 1.2


def gwallamjeong_pavilion(b):
    """관람정: 한국 유일 부채꼴 정자. 실제 Overture 호 중심(203.85, 65.15)에 맞춘 곡선 기단, 반도지 수면 위 곡선 장초석 4기, 부채꼴 기와지붕."""
    # 실제 Overture 12정점 부채꼴(cf00aa0f)에서 맞춘 호 중심과 각도 범위
    cx_arc, cz_arc = 203.85, 65.15
    F = Frame(cx_arc, cz_arc, 0.0)
    R_in, R_out = 1.88, 3.86
    th0, th1 = 1.46, 2.96  # ~83.6 deg .. 169.6 deg (남 -> 서남서, 반도지 위로 돌출)
    y_bank = -12.80
    y_water = -13.30
    y_skirt = -18.50
    y_floor = -11.80
    N = 12
    pt_r = lambda r, th: (r * math.cos(th), r * math.sin(th))
    # 1. 북동 안쪽 곡선 호안 기단 (R=1.25..2.45) + 진입 돌계단
    for i in range(N):
        ta = th0 + (th1 - th0) * i / N
        tb = th0 + (th1 - th0) * (i + 1) / N
        tm = (ta + tb) / 2
        pi0, pi1 = pt_r(1.25, ta), pt_r(1.25, tb)
        po0, po1 = pt_r(2.45, ta), pt_r(2.45, tb)
        ATL.poly([F.p(pi0[0], y_skirt, pi0[1]), F.p(pi1[0], y_skirt, pi1[1]), F.p(pi1[0], y_bank, pi1[1]), F.p(pi0[0], y_bank, pi0[1])],
                 C_STONE, quad_uv('ashlar', 0, 0.4), F.d(-math.cos(tm), -math.sin(tm)))
        ATL.poly([F.p(po0[0], y_skirt, po0[1]), F.p(po1[0], y_skirt, po1[1]), F.p(po1[0], y_bank, po1[1]), F.p(po0[0], y_bank, po0[1])],
                 C_STONE_D, quad_uv('ashlar', 0, 0.5), F.d(math.cos(tm), math.sin(tm)))
        _wpoly(ATL, [F.p(pi0[0], y_bank, pi0[1]), F.p(pi1[0], y_bank, pi1[1]), F.p(po1[0], y_bank, po1[1]), F.p(po0[0], y_bank, po0[1])], C_STONE_TOP, (0, 1, 0))
    # 2. 외곽 호(반도지 수면 속) 팔각 장초석 4기 + 안쪽 호 받침 석주 3기
    th_out = [th0 + (th1 - th0) * (0.06 + 0.88 * i / 3) for i in range(4)]
    th_in = [th0 + (th1 - th0) * (0.08 + 0.84 * i / 2) for i in range(3)]
    for th in th_out:
        pu, pv = pt_r(3.68, th)
        oct_pier(F, pu, pv, y_skirt, y_floor - 0.14, r_bot=0.33, r_top=0.25, col=C_STONE)
    for th in th_in:
        pu, pv = pt_r(2.02, th)
        oct_pier(F, pu, pv, y_bank - 0.2, y_floor - 0.14, r_bot=0.25, r_top=0.20, col=C_STONE_D)
    # 3. 부채꼴 곡선 목재 마루 데크
    for i in range(N):
        ta = th0 + (th1 - th0) * i / N
        tb = th0 + (th1 - th0) * (i + 1) / N
        tm = (ta + tb) / 2
        pi0, pi1 = pt_r(R_in, ta), pt_r(R_in, tb)
        po0, po1 = pt_r(R_out, ta), pt_r(R_out, tb)
        ATL.poly([F.p(pi0[0], y_floor, pi0[1]), F.p(pi1[0], y_floor, pi1[1]), F.p(po1[0], y_floor, po1[1]), F.p(po0[0], y_floor, po0[1])],
                 C_WHITE, [uvr('floorwood', i / N * 2, 0), uvr('floorwood', (i + 1) / N * 2, 0), uvr('floorwood', (i + 1) / N * 2, 1), uvr('floorwood', i / N * 2, 1)], (0, 1, 0))
        _wpoly(ATL, [F.p(pi0[0], y_floor - 0.24, pi0[1]), F.p(po0[0], y_floor - 0.24, po0[1]), F.p(po1[0], y_floor - 0.24, po1[1]), F.p(pi1[0], y_floor - 0.24, pi1[1])], C_WOOD_DARK, (0, -1, 0))
        _wpoly(ATL, [F.p(po0[0], y_floor - 0.24, po0[1]), F.p(po1[0], y_floor - 0.24, po1[1]), F.p(po1[0], y_floor, po1[1]), F.p(po0[0], y_floor, po0[1])], C_WOOD_DARK, F.d(math.cos(tm), math.sin(tm)))
        _wpoly(ATL, [F.p(pi1[0], y_floor - 0.24, pi1[1]), F.p(pi0[0], y_floor - 0.24, pi0[1]), F.p(pi0[0], y_floor, pi0[1]), F.p(pi1[0], y_floor, pi1[1])], C_WOOD_DARK, F.d(-math.cos(tm), -math.sin(tm)))
    # 양 방사형 끝면 마루 마감 + 곡선 계자난간 (외곽 호 + 양 끝변)
    for idx_e, th in enumerate((th0, th1)):
        pi, po = pt_r(R_in, th), pt_r(R_out, th)
        sg = -1 if idx_e == 0 else 1
        nd = (-sg * math.sin(th), sg * math.cos(th))
        _wpoly(ATL, [F.p(pi[0], y_floor - 0.24, pi[1]), F.p(po[0], y_floor - 0.24, po[1]), F.p(po[0], y_floor, po[1]), F.p(pi[0], y_floor, pi[1])], C_WOOD_DARK, F.d(*nd))
        gyejanangan_seg(F, pt_r(R_in + 0.10, th), pt_r(R_out - 0.08, th), y_floor, nd, C_RAIL)
    for i in range(6):
        ta = th0 + (th1 - th0) * i / 6
        tb = th0 + (th1 - th0) * (i + 1) / 6
        tm = (ta + tb) / 2
        gyejanangan_seg(F, pt_r(R_out - 0.08, ta), pt_r(R_out - 0.08, tb), y_floor, (math.cos(tm), math.sin(tm)), C_RAIL)
    # 4. 곡선 배흘림 원기둥 (외곽 4주 + 안쪽 3주) + 곡선 단청 창방/공포대
    hc = 2.85
    yb0 = y_floor + hc
    yb1 = yb0 + 0.58
    for th in th_out:
        pu, pv = pt_r(3.68, th)
        turned_col(F, pu, pv, y_floor, yb0, r=0.145, col=C_COLUMN, n=10, base=True)
    for th in th_in:
        pu, pv = pt_r(2.02, th)
        turned_col(F, pu, pv, y_floor, yb0, r=0.145, col=C_COLUMN, n=10, base=True)
    for r_b, out_sg in ((3.76, 1), (1.94, -1)):
        for i in range(N):
            ta = th0 + (th1 - th0) * i / N
            tb = th0 + (th1 - th0) * (i + 1) / N
            tm = (ta + tb) / 2
            p0, p1 = pt_r(r_b, ta), pt_r(r_b, tb)
            ATL.poly([F.p(p0[0], yb0, p0[1]), F.p(p1[0], yb0, p1[1]), F.p(p1[0], yb0 + 0.26, p1[1]), F.p(p0[0], yb0 + 0.26, p0[1])],
                     C_WHITE, quad_uv('band', i / 4, (i + 1) / 4), F.d(out_sg * math.cos(tm), out_sg * math.sin(tm)))
            ATL.poly([F.p(p0[0], yb0 + 0.26, p0[1]), F.p(p1[0], yb0 + 0.26, p1[1]), F.p(p1[0], yb1, p1[1]), F.p(p0[0], yb1, p0[1])],
                     C_WHITE, quad_uv('gongpo', i / 4, (i + 1) / 4), F.d(out_sg * math.cos(tm), out_sg * math.sin(tm)))
    for idx_e, th in enumerate((th0, th1)):
        sg = -1 if idx_e == 0 else 1
        nd = (-sg * math.sin(th), sg * math.cos(th))
        p0, p1 = pt_r(1.94, th), pt_r(3.76, th)
        ATL.poly([F.p(p0[0], yb0, p0[1]), F.p(p1[0], yb0, p1[1]), F.p(p1[0], yb1, p1[1]), F.p(p0[0], yb1, p0[1])], C_WHITE, quad_uv('gongpo', 0, 1.0), F.d(*nd))
    # 5. 부채꼴 곡면 기와지붕 (방사형 골 기와 + 곡선 용마루 + 4 추녀마루 + 단청 서까래)
    Rr_in, Rr_mid, Rr_out = 1.02, 2.88, 4.78
    tr0, tr1 = th0 - 0.14, th1 + 0.14
    ye = yb1 - 0.10
    yr = ye + 1.82
    NA, NR = 14, 4

    def fan_pt(r_val, th_val, side_t):
        # side_t: 0(처마) -> 1(중앙 용마루), 양끝(s=+-1)에서 우아하게 치켜올림
        s = -1.0 + 2.0 * (th_val - tr0) / (tr1 - tr0)
        lift = 0.34 * (abs(s) ** 2.4) * ((1.0 - side_t) ** 1.8) + 0.16 * (abs(s) ** 2.2) * side_t
        y_val = ye + (yr - ye) * g_prof(side_t) + lift
        return F.p(r_val * math.cos(th_val), y_val, r_val * math.sin(th_val))

    for r_eave, out_sg in ((Rr_out, 1), (Rr_in, -1)):
        for j in range(NR):
            k0, k1 = j / NR, (j + 1) / NR
            ra = r_eave + (Rr_mid - r_eave) * k0
            rb = r_eave + (Rr_mid - r_eave) * k1
            for i in range(NA):
                ta = tr0 + (tr1 - tr0) * i / NA
                tb = tr0 + (tr1 - tr0) * (i + 1) / NA
                tm = (ta + tb) / 2
                qa, qb, qc, qd = fan_pt(ra, ta, k0), fan_pt(ra, tb, k0), fan_pt(rb, tb, k1), fan_pt(rb, ta, k1)
                u0, u1 = i * 0.42, (i + 1) * 0.42
                GIWA.poly([qa, qb, qc, qd], lin(C_GIWA), [(u0, k0 * 1.8), (u1, k0 * 1.8), (u1, k1 * 1.8), (u0, k1 * 1.8)],
                          (out_sg * math.cos(tm) * 0.35, 1.0, out_sg * math.sin(tm) * 0.35))
        # 처마 막새 + 서까래 밑면
        for i in range(NA):
            ta = tr0 + (tr1 - tr0) * i / NA
            tb = tr0 + (tr1 - tr0) * (i + 1) / NA
            tm = (ta + tb) / 2
            e0, e1 = fan_pt(r_eave, ta, 0.0), fan_pt(r_eave, tb, 0.0)
            in0, in1 = fan_pt(r_eave + (Rr_mid - r_eave) * 0.45, ta, 0.45), fan_pt(r_eave + (Rr_mid - r_eave) * 0.45, tb, 0.45)
            ATL.poly([e0, e1, (e1[0], e1[1] - 0.22, e1[2]), (e0[0], e0[1] - 0.22, e0[2])], C_WHITE,
                     [uvr('tileend', 0, 1), uvr('tileend', 0.35, 1), uvr('tileend', 0.35, 0), uvr('tileend', 0, 0)], F.d(out_sg * math.cos(tm), out_sg * math.sin(tm)))
            ATL.poly([(e0[0], e0[1] - 0.22, e0[2]), (e1[0], e1[1] - 0.22, e1[2]), (in1[0], in1[1] - 0.22, in1[2]), (in0[0], in0[1] - 0.22, in0[2])],
                     C_WHITE, quad_uv('rafter', 0, 0.35), (0, -1, 0))
    # 곡선 주 용마루 (R = Rr_mid)
    r_main = []
    for i in range(NA + 1):
        th = tr0 + (tr1 - tr0) * i / NA
        s = -1.0 + 2.0 * i / NA
        y_val = yr + 0.16 * (abs(s) ** 2.2)
        r_main.append((Rr_mid * math.cos(th), y_val, Rr_mid * math.sin(th)))
    ridge_strip(F, r_main, 0.16, 0.30)
    # 양끝 박공 합각벽 + 방사형 내림마루 4줄
    for idx_e, th in enumerate((tr0, tr1)):
        sg = -1 if idx_e == 0 else 1
        nd = (-sg * math.sin(th), sg * math.cos(th))
        p_in = fan_pt(Rr_in, th, 0.0)
        p_out = fan_pt(Rr_out, th, 0.0)
        p_top = fan_pt(Rr_mid, th, 1.0)
        ATL.poly([p_in, p_out, p_top], C_WHITE, [uvr('gable', 0, 0), uvr('gable', 1, 0), uvr('gable', 0.5, 1)], F.d(*nd))
        for r_eave in (Rr_in, Rr_out):
            path_e = []
            for j in range(4):
                k = j / 3
                rv = r_eave + (Rr_mid - r_eave) * k
                p = fan_pt(rv, th, k)
                path_e.append((p[0] - cx_arc, p[1], p[2] - cz_arc))
            ridge_strip(F, path_e, 0.12, 0.22)
    # 6. 야간 등불 2기
    for th in (th0 + (th1 - th0) * 0.30, th0 + (th1 - th0) * 0.70):
        lu, lv = pt_r(2.86, th)
        hanging_lantern(F, lu, lv, yb0 - 0.02, drop=0.45)
    # 충돌 및 원거리 실루엣
    cpts = [pt_r(R_out, th0 + (th1 - th0) * i / 4) for i in range(5)] + [pt_r(R_in, th1 - (th1 - th0) * i / 4) for i in range(5)]
    COLL.append({'pts': [[round(F.p(p[0], 0, p[1])[0], 2), round(F.p(p[0], 0, p[1])[2], 2)] for p in cpts], 'h': round(yr + 0.8, 2)})
    mc = pt_r(2.88, (th0 + th1) / 2)
    FAR.append(('b', cx_arc + mc[0], y_bank, cz_arc + mc[1], 4.5, yr - y_bank + 0.5, 2.8, -(th0 + th1) / 2))
    return yr + 0.8


# == 서울 유네스코 조선왕릉 6개 능역 전용 초고정밀 빌더 (ATL, GIWA, GLOW 3드로우콜 유지) ==
ROYAL_TOMB_PIDS = {
    'seonjeongneung',
    'heoninneung',
    'uireung',
    'taereung',
    'gangneung',
    'jeongneung',
}
RT_Y_CLAMP = -19.5

C_RT_STONE_L = 0xd6d0c4
C_RT_STONE_M = 0xc1bab0
C_RT_STONE_D = 0xa39c90
C_RT_STATUE_L = 0xcfc9bc
C_RT_STATUE_M = 0xb8b1a3
C_RT_STATUE_D = 0x989184
C_RT_TURF_TOP = 0x738e42
C_RT_TURF_MID = 0x617b37
C_RT_TURF_LOW = 0x50682e
C_RT_TER_TURF = 0x5c7536
C_RT_HONG = 0x9e2c22
C_RT_HONG_D = 0x762018
C_RT_TG_RED = 0xb82b24
C_RT_TG_BLUE = 0x264b8a
C_RT_TG_YEL = 0xd4a438
C_RT_GOK_LIME = 0xdcd5c7
C_RT_STELE = 0x585b60
C_RT_ASH = 0x454340


def _rt_clamp_y(y):
    return max(RT_Y_CLAMP, y)


def _rt_box(F, u0, u1, v0, v1, y0, y1, col, reg='white', top=True, sides=(1, 1, 1, 1), tile=0.0, topcol=None, topreg=None, bottom=False):
    if u0 > u1:
        u0, u1 = u1, u0
    if v0 > v1:
        v0, v1 = v1, v0
    if y0 > y1:
        y0, y1 = y1, y0
    if u1 - u0 < 0.09:
        um = 0.5 * (u0 + u1)
        u0, u1 = um - 0.045, um + 0.045
    if v1 - v0 < 0.09:
        vm = 0.5 * (v0 + v1)
        v0, v1 = vm - 0.045, vm + 0.045
    if y1 - y0 < 0.09:
        ym = 0.5 * (y0 + y1)
        y0, y1 = ym - 0.045, ym + 0.045
    box(F, u0, u1, v0, v1, y0, y1, col, reg=reg, top=top, sides=sides, tile=tile, topcol=topcol, topreg=topreg, bottom=bottom)


def _rt_lathe(F, u, v, profile, n, col, smooth=True, cap_top=True, cap_bot=False, rot=0.0, acc=None):
    target = acc if acc is not None else ATL
    rings = []
    for y, r in profile:
        rr = max(0.06, float(r))
        rings.append([
            F.p(u + rr * math.cos(2 * math.pi * i / n + rot), y, v + rr * math.sin(2 * math.pi * i / n + rot))
            for i in range(n)
        ])
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        for i in range(n):
            j = (i + 1) % n
            ang = 2 * math.pi * (i + 0.5) / n + rot
            _wpoly(target, [r0[i], r0[j], r1[j], r1[i]], col, F.d(math.cos(ang), math.sin(ang)), smooth=smooth)
    if cap_top:
        rt = rings[-1]
        if n <= 6:
            _wpoly(target, rt, col, (0, 1, 0), smooth=False)
        else:
            ct = F.p(u, profile[-1][0], v)
            for i in range(n):
                j = (i + 1) % n
                _wpoly(target, [ct, rt[i], rt[j]], col, (0, 1, 0), smooth=False)
    if cap_bot:
        rb = rings[0]
        if n <= 6:
            _wpoly(target, rb[::-1], col, (0, -1, 0), smooth=False)
        else:
            cb = F.p(u, profile[0][0], v)
            for i in range(n):
                j = (i + 1) % n
                _wpoly(target, [cb, rb[j], rb[i]], col, (0, -1, 0), smooth=False)


def _rt_cone_cap(F, u, v, y0, y1, r, n, col, rot=0.0, smooth=True):
    rr = max(0.08, float(r))
    if y1 - y0 < 0.10:
        y1 = y0 + 0.10
    ring = [F.p(u + rr * math.cos(2 * math.pi * i / n + rot), y0, v + rr * math.sin(2 * math.pi * i / n + rot)) for i in range(n)]
    apex = F.p(u, y1, v)
    for i in range(n):
        j = (i + 1) % n
        ang = 2 * math.pi * (i + 0.5) / n + rot
        nm = F.d(math.cos(ang), math.sin(ang))
        _wpoly(ATL, [ring[i], ring[j], apex], col, (nm[0], 0.45, nm[2]), smooth=smooth)


def _rt_loft_u(F_loc, sections, col, n=8, smooth=True, cap_start=True, cap_end=True):
    """Lofted organic sculpture body along local +u axis. sections: [(u, yc, ry, rv), ...]."""
    rings = []
    for u_val, yc, ry, rv in sections:
        ry_c = max(0.06, ry)
        rv_c = max(0.06, rv)
        ring = []
        for i in range(n):
            th = 2 * math.pi * i / n
            ring.append(F_loc.p(u_val, yc + ry_c * math.sin(th), rv_c * math.cos(th)))
        rings.append(ring)
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        um = 0.5 * (sections[k][0] + sections[k + 1][0])
        ym = 0.5 * (sections[k][1] + sections[k + 1][1])
        ctr = F_loc.p(um, ym, 0.0)
        for i in range(n):
            j = (i + 1) % n
            q = [r0[i], r1[i], r1[j], r0[j]]
            qx = 0.25 * sum(p[0] for p in q)
            qy = 0.25 * sum(p[1] for p in q)
            qz = 0.25 * sum(p[2] for p in q)
            hint = (qx - ctr[0], qy - ctr[1], qz - ctr[2])
            _wpoly(ATL, q, col, hint, smooth=smooth)
    if cap_start:
        c0 = F_loc.p(sections[0][0], sections[0][1], 0.0)
        h0 = F_loc.d(-1.0, 0.0)
        for i in range(n):
            j = (i + 1) % n
            _wpoly(ATL, [c0, rings[0][j], rings[0][i]], col, h0, smooth=False)
    if cap_end:
        ce = F_loc.p(sections[-1][0], sections[-1][1], 0.0)
        he = F_loc.d(1.0, 0.0)
        for i in range(n):
            j = (i + 1) % n
            _wpoly(ATL, [ce, rings[-1][i], rings[-1][j]], col, he, smooth=False)


def _rt_dem_sampler(grid, fallback_g):
    if not grid:
        return lambda u, v: fallback_g
    u0, du, nu = float(grid['u0']), float(grid['uStep']), int(grid['nu'])
    v0, dv, nv = float(grid['v0']), float(grid['vStep']), int(grid['nv'])
    h = grid['h']

    def sample(u, v):
        fu = max(0.0, min(nu - 1.0001, (u - u0) / du))
        fv = max(0.0, min(nv - 1.0001, (v - v0) / dv))
        iu, iv = int(fu), int(fv)
        tu, tv = fu - iu, fv - iv
        h00 = h[iu * nv + iv]
        h01 = h[iu * nv + iv + 1]
        h10 = h[(iu + 1) * nv + iv]
        h11 = h[(iu + 1) * nv + iv + 1]
        return (h00 * (1 - tv) + h01 * tv) * (1 - tu) + (h10 * (1 - tv) + h11 * tv) * tu

    return sample


def _rt_local_frame(F, u, v, da=0.0):
    px, _, pz = F.p(u, 0.0, v)
    base_a = math.atan2(F.sa, F.ca)
    return Frame(px, pz, base_a + da)


def _rt_turned_col(F, u, v, y0, y1, r=0.18, col=C_COLUMN, n=10):
    """Entasis vermilion column on carved granite juchoseok, stopping cleanly at y1 with zero overlap into ikgong."""
    _rt_box(F, u - r - 0.12, u + r + 0.12, v - r - 0.12, v + r + 0.12, y0 - 0.06, y0 + 0.09, C_BASE, topcol=C_RT_STONE_L)
    _rt_lathe(F, u, v, [(y0 + 0.09, r * 1.20), (y0 + 0.19, r * 1.04)], 8, C_RT_STONE_L, smooth=False, cap_top=True)
    yb = y0 + 0.19
    H = max(0.4, y1 - yb)
    _rt_lathe(
        F, u, v,
        [(yb, r * 1.00), (yb + H * 0.35, r * 1.07), (yb + H * 0.85, r * 0.96), (y1, r * 0.92)],
        n, col, smooth=True, cap_top=False, cap_bot=False,
    )


def _rt_somaetdol(F, u_mid, v_start, v_end, y_start, y_end, y_skirt, hw=0.22, skip_end=None):
    """Carved sloped granite stair balustrade (somaetdol) with guaranteed positive height above skirt."""
    if v_end < v_start:
        v_start, v_end = v_end, v_start
        y_start, y_end = y_end, y_start
        if skip_end == 'start':
            skip_end = 'end'
        elif skip_end == 'end':
            skip_end = 'start'
    hw = max(0.14, hw)
    u0, u1 = u_mid - hw, u_mid + hw
    ys = _rt_clamp_y(min(y_start, y_end, y_skirt) - 0.32)
    y_start = max(y_start, ys + 0.16)
    y_end = max(y_end, ys + 0.16)
    for sg, uu in ((-1, u0), (1, u1)):
        ATL.poly(
            [F.p(uu, ys, v_start), F.p(uu, ys, v_end), F.p(uu, y_end, v_end), F.p(uu, y_start, v_start)],
            C_RT_STONE_M,
            quad_uv('ashlar', 0, max(0.5, (v_end - v_start) / 3.0)),
            F.d(sg, 0),
        )
    dy = y_end - y_start
    dv = max(0.1, v_end - v_start)
    nt = F.d(0, -dy / dv)
    _wpoly(
        ATL,
        [F.p(u0, y_start, v_start), F.p(u1, y_start, v_start), F.p(u1, y_end, v_end), F.p(u0, y_end, v_end)],
        C_RT_STONE_L,
        (nt[0], 1.0, nt[2]),
    )
    if skip_end != 'start':
        ATL.poly(
            [F.p(u0, ys, v_start), F.p(u1, ys, v_start), F.p(u1, y_start, v_start), F.p(u0, y_start, v_start)],
            C_RT_STONE_D,
            quad_uv('ashlar', 0, 0.4),
            F.d(0, -1),
        )
    if skip_end != 'end':
        ATL.poly(
            [F.p(u0, ys, v_end), F.p(u1, ys, v_end), F.p(u1, y_end, v_end), F.p(u0, y_end, v_end)],
            C_RT_STONE_D,
            quad_uv('ashlar', 0, 0.4),
            F.d(0, 1),
        )


def _rt_stair_v(F, u_ctr, w_clear, v_top, v_bot, y_top, y_bot, y_skirt, n_steps, somaet=True):
    """Stepped granite staircase descending from v_top (y_top) to v_bot (y_bot) along v, zero coplanar overlap."""
    n_steps = max(2, int(n_steps))
    if y_bot > y_top - 0.30:
        y_bot = y_top - 0.30
    ys = _rt_clamp_y(min(y_top, y_bot, y_skirt) - 0.35)
    hw = w_clear * 0.5
    dv = (v_bot - v_top) / n_steps
    dy = (y_top - y_bot) / n_steps
    out_sg = 1 if v_bot > v_top else -1
    for s in range(n_steps):
        va = v_top + s * dv
        vb = v_top + (s + 1) * dv
        yt = max(ys + 0.16, y_top - (s + 0.82) * dy)
        v_lo, v_hi = (va, vb) if va < vb else (vb, va)
        sides = (1 if out_sg > 0 else 0, 1 if out_sg < 0 else 0, 0 if somaet else 1, 0 if somaet else 1)
        _rt_box(F, u_ctr - hw, u_ctr + hw, v_lo, v_hi, ys, yt, C_RT_STONE_M, 'ashlar', tile=3.0, topcol=C_RT_STONE_L, sides=sides)
    if somaet:
        sw = 0.24
        for su in (-1, 1):
            _rt_somaetdol(
                F,
                u_ctr + su * (hw + sw + 0.02),
                v_top,
                v_bot,
                y_top + 0.26,
                y_bot + 0.32,
                ys,
                hw=sw,
                skip_end='start',
            )


def _rt_stair_u(F, v_ctr, w_clear, u_top, u_bot, y_top, y_bot, y_skirt, n_steps, somaet=True):
    """Stepped granite staircase descending from u_top (y_top) to u_bot (y_bot) along u."""
    F90 = _rt_local_frame(F, 0.0, 0.0, -math.pi / 2.0)
    _rt_stair_v(F90, -v_ctr, w_clear, u_top, u_bot, y_top, y_bot, y_skirt, n_steps, somaet=somaet)


def _rt_rafters(F, u0, u1, v_wall, v_eave, y_wall, y_eave, spacing=0.52, double_tier=True):
    """Visibly exposed 3D Korean double-tier eaves rafters (seokkarae + buyeon) cleanly below roof fascia."""
    L = abs(u1 - u0)
    n = max(3, int(round(L / spacing)) + 1)
    sg = 1 if v_eave > v_wall else -1
    rw = 0.055
    rh = 0.11
    for k in range(n):
        u = u0 + (u1 - u0) * k / (n - 1)
        ya0, ya1 = y_wall - rh, y_wall
        yb0, yb1 = y_eave - rh, y_eave
        for su in (-1, 1):
            uu = u + su * rw
            _wpoly(ATL, [F.p(uu, ya0, v_wall), F.p(uu, yb0, v_eave), F.p(uu, yb1, v_eave), F.p(uu, ya1, v_wall)], C_WOOD_DARK, F.d(su, 0))
        _wpoly(ATL, [F.p(u - rw, ya0, v_wall), F.p(u + rw, ya0, v_wall), F.p(u + rw, yb0, v_eave), F.p(u - rw, yb0, v_eave)], 0x4b6e56, (0, -1, 0))
        _wpoly(ATL, [F.p(u - rw, yb0, v_eave), F.p(u + rw, yb0, v_eave), F.p(u + rw, yb1, v_eave), F.p(u - rw, yb1, v_eave)], 0xc9b88a, F.d(0, sg))
        if double_tier:
            v_b0 = v_wall + (v_eave - v_wall) * 0.58
            v_b1 = v_eave + sg * 0.24
            yb_u0 = y_wall + (y_eave - y_wall) * 0.58 + 0.02
            yb_u1 = y_eave + 0.02
            for su in (-1, 1):
                uu = u + su * 0.048
                _wpoly(ATL, [F.p(uu, yb_u0, v_b0), F.p(uu, yb_u1, v_b1), F.p(uu, yb_u1 + 0.09, v_b1), F.p(uu, yb_u0 + 0.09, v_b0)], 0x6b4530, F.d(su, 0))
            _wpoly(ATL, [F.p(u - 0.048, yb_u1, v_b1), F.p(u + 0.048, yb_u1, v_b1), F.p(u + 0.048, yb_u1 + 0.09, v_b1), F.p(u - 0.048, yb_u1 + 0.09, v_b1)], 0x3b6e5c, F.d(0, sg))


def _rt_giwa_ribs(F, u0, u1, v_eave, v_ridge, y_eave, y_ridge, spacing=0.68, nt=4):
    """Sculpted 3D convex sukiwa roof tile ribs rising cleanly proud of gabled roof surface (zero Z-fighting)."""
    L = abs(u1 - u0)
    n = max(3, int(round(L / spacing)))
    sg = 1 if v_eave > v_ridge else -1
    H = y_ridge - y_eave
    hw = 0.055
    hr = 0.11
    for k in range(n):
        u = u0 + (u1 - u0) * (k + 0.5) / n
        for j in range(nt):
            t0, t1 = j / nt, (j + 1) / nt
            va = v_eave + (v_ridge - v_eave) * t0
            vb = v_eave + (v_ridge - v_eave) * t1
            ya = y_eave + H * g_prof(t0) + 0.02
            yb = y_eave + H * g_prof(t1) + 0.02
            GIWA.poly([F.p(u - hw, ya, va), F.p(u - hw, yb, vb), F.p(u, yb + hr, vb), F.p(u, ya + hr, va)], lin(C_GIWA), [(0, t0 * 2), (0, t1 * 2), (0.3, t1 * 2), (0.3, t0 * 2)], (F.d(-1, 0)[0] * 0.7, 0.7, F.d(-1, 0)[2] * 0.7))
            GIWA.poly([F.p(u, ya + hr, va), F.p(u, yb + hr, vb), F.p(u + hw, yb, vb), F.p(u + hw, ya, va)], lin(C_GIWA), [(0.3, t0 * 2), (0.3, t1 * 2), (0.6, t1 * 2), (0.6, t0 * 2)], (F.d(1, 0)[0] * 0.7, 0.7, F.d(1, 0)[2] * 0.7))
        _wpoly(ATL, [F.p(u - hw, y_eave + 0.02, v_eave), F.p(u + hw, y_eave + 0.02, v_eave), F.p(u, y_eave + 0.02 + hr, v_eave)], 0x7b8086, F.d(0, sg))


def _rt_pyramid_ribs(F, rw, rd, ye, yr, lift=0.38, spacing=0.58):
    """Tapered 3D sukiwa roof tile ribs strictly hugging each triangular hip plane of a pyramidal Bigak roof (zero spikes)."""
    H = yr - ye
    hw = 0.05
    hr = 0.095
    nt = 3
    for side in range(4):
        Fs = _rt_local_frame(F, 0.0, 0.0, side * math.pi * 0.5)
        span_u = rw if side % 2 == 0 else rd
        half_v = (rd if side % 2 == 0 else rw) * 0.5
        half_u = span_u * 0.5
        n = max(4, int(round(span_u * 0.72 / spacing)))
        for k in range(n):
            frac = -0.74 + 1.48 * (k + 0.5) / n  # stay strictly inside hip ridges (|frac| <= 0.74)
            u_e = frac * half_u
            # Each rib runs straight up along constant u_e until it meets the hip ridge at t_max = 1 - |frac|!
            t_max = max(0.22, 1.0 - abs(frac) - 0.06)
            for j in range(nt):
                t0 = t_max * j / nt
                t1 = t_max * (j + 1) / nt
                va = half_v * (1.0 - t0)
                vb = half_v * (1.0 - t1)
                # Exact match to roof()'s lift formula: lift * (|u|/half_u)^2.5 * (1-t)^2
                la = lift * (abs(frac) ** 2.5) * ((1.0 - t0) ** 2.0)
                lb = lift * (abs(frac) ** 2.5) * ((1.0 - t1) ** 2.0)
                ya = ye + H * g_prof(t0) + la + 0.02
                yb = ye + H * g_prof(t1) + lb + 0.02
                GIWA.poly([Fs.p(u_e - hw, ya, va), Fs.p(u_e - hw, yb, vb), Fs.p(u_e, yb + hr, vb), Fs.p(u_e, ya + hr, va)], lin(C_GIWA), [(0, t0 * 2), (0, t1 * 2), (0.3, t1 * 2), (0.3, t0 * 2)], (Fs.d(-1, 0)[0] * 0.7, 0.7, Fs.d(-1, 0)[2] * 0.7))
                GIWA.poly([Fs.p(u_e, ya + hr, va), Fs.p(u_e, yb + hr, vb), Fs.p(u_e + hw, yb, vb), Fs.p(u_e + hw, ya, va)], lin(C_GIWA), [(0.3, t0 * 2), (0.3, t1 * 2), (0.6, t1 * 2), (0.6, t0 * 2)], (Fs.d(1, 0)[0] * 0.7, 0.7, Fs.d(1, 0)[2] * 0.7))
            la0 = lift * (abs(frac) ** 2.5)
            _wpoly(ATL, [Fs.p(u_e - hw, ye + la0 + 0.02, half_v), Fs.p(u_e + hw, ye + la0 + 0.02, half_v), Fs.p(u_e, ye + la0 + 0.02 + hr, half_v)], 0x7b8086, Fs.d(0, 1))


def _rt_ikgong(F, u, v, y_top, out_du, out_dv):
    """Sculpted Korean Ikgong bracket set sitting cleanly on [y_top, y_top + 0.24] strictly below band() with zero corner overlap."""
    _rt_box(F, u - 0.22, u + 0.22, v - 0.22, v + 0.22, y_top, y_top + 0.14, 0x3b6a56, bottom=True)
    if abs(out_du) > 0.1 or abs(out_dv) > 0.1:
        L = math.hypot(out_du, out_dv)
        nu, nv = out_du / L, out_dv / L
        tu, tv = -nv, nu
        # Seat wing solidly into the 0.22 m judu (zero air gap, zero coplanar overlap)
        start_r = 0.26 if (abs(out_du) > 0.1 and abs(out_dv) > 0.1) else 0.18
        p0u, p0v = u + nu * start_r, v + nv * start_r
        p1u, p1v = u + nu * (start_r + 0.48), v + nv * (start_r + 0.48)
        hw = 0.055
        for sg in (-1, 1):
            _wpoly(
                ATL,
                [
                    F.p(p0u + tu * sg * hw, y_top + 0.05, p0v + tv * sg * hw),
                    F.p(p1u + tu * sg * hw, y_top + 0.11, p1v + tv * sg * hw),
                    F.p(p1u + tu * sg * hw, y_top + 0.23, p1v + tv * sg * hw),
                    F.p(p0u + tu * sg * hw, y_top + 0.23, p0v + tv * sg * hw),
                ],
                0x8e3326,
                F.d(sg * tu, sg * tv),
            )
        _wpoly(
            ATL,
            [
                F.p(p0u - tu * hw, y_top + 0.05, p0v - tv * hw),
                F.p(p0u + tu * hw, y_top + 0.05, p0v + tv * hw),
                F.p(p1u + tu * hw, y_top + 0.11, p1v + tv * hw),
                F.p(p1u - tu * hw, y_top + 0.11, p1v - tv * hw),
            ],
            0x2e5848,
            (0, -1, 0),
        )
        _wpoly(
            ATL,
            [
                F.p(p1u - tu * hw, y_top + 0.11, p1v - tv * hw),
                F.p(p1u + tu * hw, y_top + 0.11, p1v + tv * hw),
                F.p(p1u + tu * hw, y_top + 0.23, p1v + tv * hw),
                F.p(p1u - tu * hw, y_top + 0.23, p1v - tv * hw),
            ],
            0xd4a438,
            F.d(nu, nv),
        )
    _rt_box(F, u - 0.16, u + 0.16, v - 0.16, v + 0.16, y_top + 0.14, y_top + 0.24, 0x2d5446, top=False, bottom=False)


def _rt_lattice_doors(F, u0, u1, v_face, y0, y1, out_sg=1):
    """3D carved Korean saboohap lattice door muntins cleanly proud of wall face with non-coplanar crossings."""
    vf_h = v_face + out_sg * 0.13
    vf_v = v_face + out_sg * 0.07
    w = u1 - u0
    if w < 1.0:
        return
    # Horizontal muntins sit 0.03 m proud of vertical stiles -> zero coplanar crossing overlap!
    for yf in (y0 + 0.72, y0 + 1.48, y1 - 0.22):
        _rt_box(F, u0 + 0.16, u1 - 0.16, vf_h - 0.045, vf_h + 0.045, yf - 0.045, yf + 0.045, C_COLUMN)
    for k in range(5):
        uk = u0 + 0.24 + (w - 0.48) * k / 4.0
        _rt_box(F, uk - 0.045, uk + 0.045, vf_v - 0.045, vf_v + 0.045, y0 + 0.10, y1 - 0.12, 0x72281c, top=False)


def royal_hongsal(f, lod='high'):
    """Museum-grade Hongsalmun (vermilion gate) + sculpted Taegeuk/trident + beveled granite Panwi platform."""
    F = Frame(f['x'], f['z'], f['a'])
    hw = f.get('w', 4.4) * 0.5
    H = f.get('h', 6.6)
    g = f.get('g', 0.0)
    g0 = f.get('g0', g)
    y_sk = _rt_clamp_y(g0 - 1.15)
    n_col = 16 if lod == 'high' else 8

    # 1. Two-tier carved granite pedestals + diagonal stone buttresses + turned vermilion pillars
    for su in (-1, 1):
        pu = su * hw
        _rt_box(F, pu - 0.52, pu + 0.52, -0.52, 0.52, y_sk, g + 0.30, C_RT_STONE_M, 'ashlar', tile=2.0, topcol=C_RT_STONE_L)
        _rt_box(F, pu - 0.36, pu + 0.36, -0.36, 0.36, g + 0.30, g + 0.68, C_RT_STONE_L, 'ashlar', tile=1.5, topcol=C_RT_STONE_L)
        for sv in (-1, 1):
            _rt_somaetdol(F, pu, sv * 0.38, sv * 0.98, g + 1.05, g + 0.24, y_sk, hw=0.14)
        yb = g + 0.68
        Hp = H - 0.68
        _rt_lathe(
            F, pu, 0.0,
            [(yb, 0.215), (yb + Hp * 0.35, 0.228), (yb + Hp * 0.85, 0.195), (g + H, 0.185)],
            n_col, C_RT_HONG, smooth=True, cap_top=True, cap_bot=False,
        )
        _rt_lathe(F, pu, 0.0, [(g + H, 0.23), (g + H + 0.14, 0.19)], n_col, C_RT_HONG_D, smooth=False, cap_top=True)
        add_coll(F, pu - 0.35, pu + 0.35, -0.35, 0.35, g + H)

    # 2. Double crossbeams (lower & upper lintels with extended end caps)
    yb1 = g + H - 1.68
    yb2 = g + H - 0.62
    _rt_box(F, -hw - 0.62, hw + 0.62, -0.15, 0.15, yb1, yb1 + 0.28, C_RT_HONG)
    _rt_box(F, -hw - 0.42, hw + 0.42, -0.13, 0.13, yb2, yb2 + 0.22, C_RT_HONG)
    for su in (-1, 1):
        _rt_box(F, su * (hw + 0.62) - 0.09, su * (hw + 0.62) + 0.09, -0.18, 0.18, yb1 - 0.04, yb1 + 0.32, C_RT_HONG_D)

    # 3. 13 pointed red arrows (sal) with pyramidal spear tips
    n_sal = 13
    for k in range(n_sal):
        u_s = -hw + 0.38 + (2 * hw - 0.76) * k / (n_sal - 1)
        if abs(u_s) < 0.50:
            continue
        h_tip = g + H + 0.24 + (0.14 if k % 2 == 0 else 0.0)
        _rt_box(F, u_s - 0.05, u_s + 0.05, -0.05, 0.05, yb1 + 0.28, h_tip - 0.22, C_RT_HONG, top=False)
        _rt_cone_cap(F, u_s, 0.0, h_tip - 0.22, h_tip, 0.085, 4, C_RT_HONG_D, rot=math.pi / 4, smooth=False)

    # 4. Sculpted circular Taegeuk medallion + 3-prong Samjichang trident
    yc_tg = yb1 + 0.72
    r_tg = 0.46
    nt = 24 if lod == 'high' else 12
    for sg in (-1, 1):
        vf = sg * 0.17
        ctr = F.p(0.0, yc_tg, vf)
        ring = [F.p(r_tg * math.cos(2 * math.pi * i / nt), yc_tg + r_tg * math.sin(2 * math.pi * i / nt), vf) for i in range(nt)]
        for i in range(nt):
            j = (i + 1) % nt
            ang = 2 * math.pi * (i + 0.5) / nt
            if math.sin(ang) > 0.15:
                col_t = C_RT_TG_RED
            elif math.sin(ang) < -0.15:
                col_t = C_RT_TG_BLUE
            else:
                col_t = C_RT_TG_YEL
            _wpoly(ATL, [ctr, ring[i], ring[j]], col_t, F.d(0, sg))
    r_f = [F.p(r_tg * math.cos(2 * math.pi * i / nt), yc_tg + r_tg * math.sin(2 * math.pi * i / nt), 0.17) for i in range(nt)]
    r_b = [F.p(r_tg * math.cos(2 * math.pi * i / nt), yc_tg + r_tg * math.sin(2 * math.pi * i / nt), -0.17) for i in range(nt)]
    for i in range(nt):
        j = (i + 1) % nt
        ang = 2 * math.pi * (i + 0.5) / nt
        nm = F.d(math.cos(ang), 0.0)
        _wpoly(ATL, [r_b[i], r_f[i], r_f[j], r_b[j]], C_RT_TG_YEL, (nm[0], math.sin(ang), nm[2]))

    y_tr0 = yb2 + 0.22
    _rt_box(F, -0.065, 0.065, -0.070, 0.070, y_tr0, y_tr0 + 0.85, C_RT_HONG, top=False)
    _rt_cone_cap(F, 0.0, 0.0, y_tr0 + 0.85, y_tr0 + 1.18, 0.10, 4, C_RT_TG_YEL, rot=math.pi / 4, smooth=False)
    _rt_box(F, -0.42, 0.42, -0.045, 0.045, y_tr0 + 0.24, y_tr0 + 0.36, C_RT_HONG)
    for su in (-1, 1):
        _rt_box(F, su * 0.38 - 0.045, su * 0.38 + 0.045, -0.045, 0.045, y_tr0 + 0.36, y_tr0 + 0.72, C_RT_HONG, top=False)
        _rt_cone_cap(F, su * 0.38, 0.0, y_tr0 + 0.72, y_tr0 + 0.96, 0.085, 4, C_RT_TG_YEL, rot=math.pi / 4, smooth=False)

    # 5. Beveled Granite Panwi / Baewi (Royal Bowing Platform) with mitered coping (zero T-junctions!) + 3x3 Bakseok flagstones
    gp = f.get('gPanwi', g)
    gp0 = f.get('gPanwi0', gp)
    yp_sk = _rt_clamp_y(gp0 - 0.95)
    yp_top = gp + 0.32
    yp_in = yp_top - 0.10
    pu, pv = 3.8, -3.4
    ph = 2.05
    cb = 0.38
    pi_h = ph - cb
    # Solid outer granite plinth wall + 4 mitered top coping trapezoids + inner lip (zero T-junctions!)
    _rt_box(F, pu - ph, pu + ph, pv - ph, pv + ph, yp_sk, yp_top, C_RT_STONE_M, 'ashlar', tile=2.5, top=False)
    o_c = [(pu - ph, pv - ph), (pu + ph, pv - ph), (pu + ph, pv + ph), (pu - ph, pv + ph)]
    i_c = [(pu - pi_h, pv - pi_h), (pu + pi_h, pv - pi_h), (pu + pi_h, pv + pi_h), (pu - pi_h, pv + pi_h)]
    in_n = [(0, 1), (-1, 0), (0, -1), (1, 0)]
    for e_i in range(4):
        e_n = (e_i + 1) % 4
        _wpoly(ATL, [F.p(o_c[e_i][0], yp_top, o_c[e_i][1]), F.p(o_c[e_n][0], yp_top, o_c[e_n][1]), F.p(i_c[e_n][0], yp_top, i_c[e_n][1]), F.p(i_c[e_i][0], yp_top, i_c[e_i][1])], C_RT_STONE_L, (0, 1, 0))
        _wpoly(ATL, [F.p(i_c[e_i][0], yp_in, i_c[e_i][1]), F.p(i_c[e_n][0], yp_in, i_c[e_n][1]), F.p(i_c[e_n][0], yp_top, i_c[e_n][1]), F.p(i_c[e_i][0], yp_top, i_c[e_i][1])], C_RT_STONE_D, F.d(*in_n[e_i]))
    in_span = 2 * pi_h
    n_slab = 3 if lod == 'high' else 1
    for si in range(n_slab):
        for sj in range(n_slab):
            ua = pu - pi_h + in_span * si / n_slab
            ub = pu - pi_h + in_span * (si + 1) / n_slab
            va = pv - pi_h + in_span * sj / n_slab
            vb = pv - pi_h + in_span * (sj + 1) / n_slab
            scol = C_RT_STONE_D if (si + sj) % 2 == 0 else C_RT_STONE_M
            _wpoly(ATL, [F.p(ua, yp_in, va), F.p(ub, yp_in, va), F.p(ub, yp_in, vb), F.p(ua, yp_in, vb)], scol, (0, 1, 0))
    return g + H + 1.2


def royal_chamdo(f, lod='high'):
    """DEM-following raised twin granite walkway: higher left Sindo (Spirit) + lower right Eodo (King) + curbs + East stair turn."""
    pts = f.get('pts', [])
    if len(pts) < 2:
        return 0.0

    def emit_ribbon(station_list, lane_profile):
        """Continuous non-overlapping cross-section ribbon along sampled DEM stations.
        lane_profile: list of (v_offset, dy_from_dem, col_top, is_skirt_edge).
        """
        n_st = len(station_list)
        # Compute local right normal (vx, vz) at each station
        frames = []
        for k in range(n_st):
            p_prev = station_list[max(0, k - 1)]
            p_next = station_list[min(n_st - 1, k + 1)]
            dx, dz = p_next[0] - p_prev[0], p_next[1] - p_prev[1]
            L = math.hypot(dx, dz) or 1.0
            ux, uz = dx / L, dz / L
            # Right normal (+v when walking along +u)
            vx, vz = -uz, ux
            frames.append((station_list[k][0], station_list[k][1], station_list[k][2], station_list[k][3], vx, vz, ux, uz))

        top_y = -1e9
        for k in range(n_st - 1):
            x0, z0, gc0, gm0, vx0, vz0, ux0, uz0 = frames[k]
            x1, z1, gc1, gm1, vx1, vz1, ux1, uz1 = frames[k + 1]
            ys0 = _rt_clamp_y(gm0 - 0.95)
            ys1 = _rt_clamp_y(gm1 - 0.95)
            seg_L = math.hypot(x1 - x0, z1 - z0)
            if seg_L < 0.12:
                continue
            # Emit each horizontal top strip and vertical step riser cleanly without overlap
            for li, (v_a, v_b, dy_val, col_top) in enumerate(lane_profile):
                p0a = (x0 + vx0 * v_a, gc0 + dy_val, z0 + vz0 * v_a)
                p0b = (x0 + vx0 * v_b, gc0 + dy_val, z0 + vz0 * v_b)
                p1b = (x1 + vx1 * v_b, gc1 + dy_val, z1 + vz1 * v_b)
                p1a = (x1 + vx1 * v_a, gc1 + dy_val, z1 + vz1 * v_a)
                top_y = max(top_y, p0a[1], p1a[1])
                ATL.poly([p0a, p0b, p1b, p1a], col_top, quad_uv('ashlar', 0, seg_L / 3.2), (0, 1, 0))
                # Step risers between adjacent lanes
                if li < len(lane_profile) - 1:
                    _, _, dy_next, _ = lane_profile[li + 1]
                    if abs(dy_val - dy_next) >= 0.08:
                        n_dir = (vx0, 0.0, vz0) if dy_val > dy_next else (-vx0, 0.0, -vz0)
                        qa = (x0 + vx0 * v_b, gc0 + min(dy_val, dy_next), z0 + vz0 * v_b)
                        qb = (x1 + vx1 * v_b, gc1 + min(dy_val, dy_next), z1 + vz1 * v_b)
                        qc = (x1 + vx1 * v_b, gc1 + max(dy_val, dy_next), z1 + vz1 * v_b)
                        qd = (x0 + vx0 * v_b, gc0 + max(dy_val, dy_next), z0 + vz0 * v_b)
                        ATL.poly([qa, qb, qc, qd], C_RT_STONE_D, quad_uv('ashlar', 0, seg_L / 3.2), n_dir)
            # Outer left & right grounded skirts
            v_left = lane_profile[0][0]
            dy_left = lane_profile[0][2]
            v_right = lane_profile[-1][1]
            dy_right = lane_profile[-1][2]
            ATL.poly(
                [
                    (x0 + vx0 * v_left, ys0, z0 + vz0 * v_left),
                    (x1 + vx1 * v_left, ys1, z1 + vz1 * v_left),
                    (x1 + vx1 * v_left, gc1 + dy_left, z1 + vz1 * v_left),
                    (x0 + vx0 * v_left, gc0 + dy_left, z0 + vz0 * v_left),
                ],
                C_RT_STONE_D, quad_uv('ashlar', 0, seg_L / 3.2), (-vx0, 0.0, -vz0),
            )
            ATL.poly(
                [
                    (x0 + vx0 * v_right, ys0, z0 + vz0 * v_right),
                    (x1 + vx1 * v_right, ys1, z1 + vz1 * v_right),
                    (x1 + vx1 * v_right, gc1 + dy_right, z1 + vz1 * v_right),
                    (x0 + vx0 * v_right, gc0 + dy_right, z0 + vz0 * v_right),
                ],
                C_RT_STONE_D, quad_uv('ashlar', 0, seg_L / 3.2), (vx0, 0.0, vz0),
            )
        # End caps at k=0 and k=n_st-1
        for end_i, sg_u in ((0, -1.0), (n_st - 1, 1.0)):
            xe, ze, gce, gme, vxe, vze, uxe, uze = frames[end_i]
            yse = _rt_clamp_y(gme - 0.95)
            for v_a, v_b, dy_val, _ in lane_profile:
                ATL.poly(
                    [
                        (xe + vxe * v_a, yse, ze + vze * v_a),
                        (xe + vxe * v_b, yse, ze + vze * v_b),
                        (xe + vxe * v_b, gce + dy_val, ze + vze * v_b),
                        (xe + vxe * v_a, gce + dy_val, ze + vze * v_a),
                    ],
                    C_RT_STONE_D, quad_uv('ashlar', 0, 0.6), (sg_u * uxe, 0.0, sg_u * uze),
                )
        return top_y

    # Main Chamdo cross-section (v < 0 = Left/West Sindo, v > 0 = Right/East Eodo)
    main_profile = [
        (-1.75, -1.48, 0.46, C_RT_STONE_L),
        (-1.48, -0.10, 0.36, 0xd9d3c8),
        (-0.10, 1.26, 0.20, C_RT_STONE_M),
        (1.26, 1.53, 0.30, C_RT_STONE_L),
    ]
    top = emit_ribbon(pts, main_profile)

    # Graceful East Eodo flagstone L-turn spur routed cleanly around Woldae SE corner to East Donggye stair
    spur = f.get('spur', [])
    if len(spur) >= 2:
        spur_profile = [
            (-0.78, -0.58, 0.26, C_RT_STONE_L),
            (-0.58, 0.58, 0.18, C_RT_STONE_M),
            (0.58, 0.78, 0.26, C_RT_STONE_L),
        ]
        top = max(top, emit_ribbon(spur, spur_profile))
    return top


def _rt_stele_monument(F, u, v, y_floor, scale=1.0, lod='high'):
    """Sculpted royal stele: Gwibu (tortoise pedestal) + Stele tablet + Isu (intertwined dragon cap)."""
    s = scale
    # Local frame where +u_loc faces front (+v of Bigak)
    Fs = _rt_local_frame(F, u, v, math.pi / 2.0)
    # 1. Grounded granite base slab
    _rt_box(Fs, -0.95 * s, 0.95 * s, -0.68 * s, 0.68 * s, y_floor - 0.04, y_floor + 0.18 * s, C_RT_STONE_D, 'ashlar', tile=2.0, topcol=C_RT_STONE_L)
    yt = y_floor + 0.18 * s
    # 2. Gwibu (sculpted stone tortoise carapace, head, 4 feet, lotus socket)
    n_t = 10 if lod == 'high' else 8
    _rt_loft_u(
        Fs,
        [
            (-0.76 * s, yt + 0.22 * s, 0.16 * s, 0.28 * s),
            (-0.48 * s, yt + 0.32 * s, 0.28 * s, 0.52 * s),
            (0.0, yt + 0.36 * s, 0.32 * s, 0.56 * s),
            (0.46 * s, yt + 0.30 * s, 0.26 * s, 0.48 * s),
            (0.68 * s, yt + 0.22 * s, 0.15 * s, 0.24 * s),
        ],
        C_RT_STATUE_M, n=n_t, smooth=True,
    )
    # Tortoise dragon head & arched neck projecting forward (+u_loc)
    _rt_loft_u(
        Fs,
        [
            (0.58 * s, yt + 0.24 * s, 0.14 * s, 0.16 * s),
            (0.84 * s, yt + 0.34 * s, 0.16 * s, 0.18 * s),
            (1.06 * s, yt + 0.38 * s, 0.14 * s, 0.16 * s),
            (1.18 * s, yt + 0.33 * s, 0.10 * s, 0.11 * s),
        ],
        C_RT_STATUE_L, n=8, smooth=True,
    )
    # 4 carved tortoise feet
    for fu in (-0.42 * s, 0.42 * s):
        for fv in (-0.46 * s, 0.46 * s):
            _rt_box(Fs, fu - 0.14 * s, fu + 0.14 * s, fv - 0.14 * s, fv + 0.14 * s, yt, yt + 0.22 * s, C_RT_STATUE_D)
    # Carved lotus pedestal (bijwa) atop carapace
    y_bj = yt + 0.56 * s
    _rt_box(Fs, -0.28 * s, 0.28 * s, -0.56 * s, 0.56 * s, y_bj - 0.08 * s, y_bj + 0.18 * s, C_RT_STATUE_L)
    # 3. Monolithic honed stele body (sindobi / pyoseok)
    y_st0 = y_bj + 0.18 * s
    y_st1 = y_st0 + 1.95 * s
    _rt_box(Fs, -0.17 * s, 0.17 * s, -0.46 * s, 0.46 * s, y_st0, y_st1, C_RT_STELE, topcol=C_RT_STATUE_M)
    # 4. Sculpted Isu (intertwined dragon capstone)
    _rt_box(Fs, -0.26 * s, 0.26 * s, -0.56 * s, 0.56 * s, y_st1, y_st1 + 0.18 * s, C_RT_STATUE_L)
    _rt_loft_u(
        _rt_local_frame(Fs, 0.0, 0.0, math.pi / 2.0),
        [
            (-0.56 * s, y_st1 + 0.36 * s, 0.22 * s, 0.22 * s),
            (-0.28 * s, y_st1 + 0.48 * s, 0.30 * s, 0.28 * s),
            (0.0, y_st1 + 0.54 * s, 0.34 * s, 0.30 * s),
            (0.28 * s, y_st1 + 0.48 * s, 0.30 * s, 0.28 * s),
            (0.56 * s, y_st1 + 0.36 * s, 0.22 * s, 0.22 * s),
        ],
        C_RT_STATUE_M, n=8, smooth=True,
    )


def royal_bigak(spec, lod='high'):
    """Royal Stele Pavilion (Bigak) with red protective lattice enclosing sculpted Gwibu + Stele + Isu."""
    cx, cz = spec['x'], spec['z']
    a = spec['a']
    W = max(4.6, spec.get('w', 5.2))
    D = max(4.4, spec.get('d', 4.8))
    g0 = spec.get('g0', spec.get('g', 0.0))
    g1 = spec.get('g1', spec.get('g', 0.0))
    double_stele = bool(spec.get('doubleStele', False))
    monumental = bool(spec.get('monumental', False))
    if monumental:
        W = max(W, 8.2)
        D = max(D, 7.2)
    elif double_stele:
        W = max(W, 5.8)

    F = Frame(cx, cz, a)
    y_sk = _rt_clamp_y(g0 - 1.35)
    y_floor = g1 + 0.68
    hw, hd = W * 0.5, D * 0.5

    # 1. Granite podium with beveled coping + front entry stair (+v, cleanly 0.08 m outside coping lip)
    _rt_box(F, -hw - 0.55, hw + 0.55, -hd - 0.55, hd + 0.55, y_sk, y_floor - 0.16, C_RT_STONE_M, 'ashlar', tile=3.0, topcol=C_RT_STONE_D)
    _rt_box(F, -hw - 0.66, hw + 0.66, -hd - 0.66, hd + 0.66, y_floor - 0.16, y_floor, C_RT_STONE_L, 'ashlar', tile=3.0, topcol=C_RT_STONE_L)
    _rt_stair_v(F, 0.0, min(2.0, W * 0.36), hd + 0.74, hd + 2.02, y_floor, g0, y_sk, 3, somaet=True)

    # 2. Turned vermilion columns on granite juchoseok + lower wainscot + open red hongsal protective lattice
    hc = 3.55 if monumental else 2.85
    yb0 = y_floor + hc
    yb_band0 = yb0 + 0.24
    yb1 = yb_band0 + 0.42
    cu_list = [-hw + 0.42, 0.0, hw - 0.42] if W >= 6.8 else [-hw + 0.42, hw - 0.42]
    cv_list = [-hd + 0.42, 0.0, hd - 0.42] if D >= 6.4 else [-hd + 0.42, hd - 0.42]
    n_col = 12 if lod == 'high' else 8
    for cu in cu_list:
        for cv in cv_list:
            if cu not in (cu_list[0], cu_list[-1]) and cv not in (cv_list[0], cv_list[-1]):
                continue
            _rt_turned_col(F, cu, cv, y_floor, yb0, r=0.17 if monumental else 0.145, col=C_COLUMN, n=n_col)
            ou = 1 if cu == cu_list[-1] else (-1 if cu == cu_list[0] else 0)
            ov = 1 if cv == cv_list[-1] else (-1 if cv == cv_list[0] else 0)
            _rt_ikgong(F, cu, cv, yb0, ou, ov)

    # Lower brick/stone wainscot (hwabangbyeok, 0.72 m tall) + open vermilion protective bars (hongsal lattice)
    u_in0, u_in1 = cu_list[0] + 0.22, cu_list[-1] - 0.22
    v_in0, v_in1 = cv_list[0] + 0.22, cv_list[-1] - 0.22
    y_wn = y_floor + 0.72
    for sv in (-1, 1):
        vv = cv_list[-1] if sv > 0 else cv_list[0]
        _rt_box(F, u_in0, u_in1, vv - 0.10, vv + 0.10, y_floor, y_wn, C_RT_STONE_M, 'ashlar', tile=2.5, topcol=C_RT_STONE_L)
        _rt_box(F, u_in0, u_in1, vv - 0.06, vv + 0.06, yb0 - 0.24, yb0 - 0.10, C_RT_HONG)
        nb = max(4, int(round((u_in1 - u_in0) / 0.44)))
        for k in range(1, nb):
            ub = u_in0 + (u_in1 - u_in0) * k / nb
            if abs(ub) < 0.22 and len(cu_list) == 3:
                continue
            _rt_box(F, ub - 0.048, ub + 0.048, vv - 0.048, vv + 0.048, y_wn, yb0 - 0.24, C_RT_HONG, top=False)
    for su in (-1, 1):
        uu = cu_list[-1] if su > 0 else cu_list[0]
        _rt_box(F, uu - 0.10, uu + 0.10, v_in0, v_in1, y_floor, y_wn, C_RT_STONE_M, 'ashlar', tile=2.5, topcol=C_RT_STONE_L)
        _rt_box(F, uu - 0.06, uu + 0.06, v_in0, v_in1, yb0 - 0.24, yb0 - 0.10, C_RT_HONG)
        nb = max(4, int(round((v_in1 - v_in0) / 0.44)))
        for k in range(1, nb):
            vb = v_in0 + (v_in1 - v_in0) * k / nb
            if abs(vb) < 0.22 and len(cv_list) == 3:
                continue
            _rt_box(F, uu - 0.048, uu + 0.048, vb - 0.048, vb + 0.048, y_wn, yb0 - 0.24, C_RT_HONG, top=False)

    # Dancheong lintel band (strictly above ikgong -> zero overlap!) + exposed double-tier eaves rafters on all 4 sides
    band(F, cu_list, cv_list, yb_band0, yb1, 'band', out=0.14)
    eave_p = 1.25 if monumental else 1.05
    rw, rd = (cu_list[-1] - cu_list[0]) + 2 * eave_p, (cv_list[-1] - cv_list[0]) + 2 * eave_p
    ye = yb1 + 0.08
    yr = ye + (0.48 * rd if monumental else 0.52 * rd)
    dt_raf = (lod == 'high')
    raf_sp = 0.50 if lod == 'high' else 0.65
    _rt_rafters(F, -rw * 0.44, rw * 0.44, cv_list[-1] + 0.14, rd * 0.47, ye - 0.04, ye - 0.24, spacing=raf_sp, double_tier=dt_raf)
    _rt_rafters(F, -rw * 0.44, rw * 0.44, cv_list[0] - 0.14, -rd * 0.47, ye - 0.04, ye - 0.24, spacing=raf_sp, double_tier=dt_raf)
    F90_b = _rt_local_frame(F, 0.0, 0.0, -math.pi / 2.0)
    _rt_rafters(F90_b, -rd * 0.42, rd * 0.42, cu_list[-1] + 0.14, rw * 0.47, ye - 0.04, ye - 0.24, spacing=raf_sp, double_tier=dt_raf)
    _rt_rafters(F90_b, -rd * 0.42, rd * 0.42, cu_list[0] - 0.14, -rw * 0.47, ye - 0.04, ye - 0.24, spacing=raf_sp, double_tier=dt_raf)

    rk = 'paljak' if (monumental or W > D * 1.12) else 'pyramid'
    roof(F, rw, rd, ye, yr, rk, tint=C_GIWA, ridge=True, thick=0.16, soffit_to=0.16, japsang=3, plain=False, lift=0.38, royal_tomb=True)
    if lod == 'high':
        if rk == 'pyramid':
            _rt_pyramid_ribs(F, rw, rd, ye, yr, lift=0.38, spacing=0.52)
        else:
            # Paljak hip-and-gable: straight ribs only along central non-hip span
            _rt_giwa_ribs(F, -rw * 0.22, rw * 0.22, rd * 0.48, 0.32, ye + 0.04, yr - 0.05, spacing=0.52, nt=3)
            _rt_giwa_ribs(F, -rw * 0.22, rw * 0.22, -rd * 0.48, -0.32, ye + 0.04, yr - 0.05, spacing=0.52, nt=3)
    if rk == 'pyramid':
        finial_jeolbyeongtong(F, 0.0, 0.0, yr + 0.55, sc=0.68)

    # 3. Sculpted Stele(s) inside Bigak
    if double_stele:
        _rt_stele_monument(F, -1.08, 0.0, y_floor, scale=0.80, lod=lod)
        _rt_stele_monument(F, 1.08, 0.0, y_floor, scale=0.80, lod=lod)
    else:
        _rt_stele_monument(F, 0.0, 0.0, y_floor, scale=1.22 if monumental else 0.88, lod=lod)

    # 4. Warm unobstructed interior lantern glow (Night_Emissive)
    hanging_lantern(F, 0.0, cv_list[-1] - 0.65, yb0 - 0.04, drop=0.42)
    add_coll(F, -hw - 0.5, hw + 0.5, -hd - 0.5, hd + 0.5, yr + 0.8)
    FAR.append(('b', cx, g0, cz, W, yr - g0 + 0.5, D, -a))
    return yr + 1.0


def royal_jeongjagak(b, lod='high'):
    """Museum-grade T-shaped Korean Royal Tomb Jeongjagak (Jeongjeon + Baewicheong) + Woldae + Dongip-Seochul stairs + Yegam."""
    pts = b['poly']
    cx = sum(p[0] for p in pts) / len(pts)
    cz = sum(p[1] for p in pts) / len(pts)
    a_up = b.get('tombAxis', 0.0)
    a_tr = a_up + math.pi / 2.0
    F = Frame(cx, cz, a_tr)
    ca, sa = math.cos(a_tr), math.sin(a_tr)
    us_p = [(p[0] - cx) * ca + (p[1] - cz) * sa for p in pts]
    vs_p = [-(p[0] - cx) * sa + (p[1] - cz) * ca for p in pts]
    span_u = max(us_p) - min(us_p)
    span_v = max(vs_p) - min(vs_p)

    W_m = max(10.2, min(14.8, span_u * 0.86))
    D_m = max(5.4, min(7.2, span_v * 0.42))
    W_p = max(4.6, min(6.2, W_m * 0.46))
    D_p = max(4.4, min(6.0, span_v * 0.36))
    v_m_ctr = -D_p * 0.35
    v_m0, v_m1 = v_m_ctr - D_m * 0.5, v_m_ctr + D_m * 0.5
    v_p1 = v_m1 + D_p

    g0 = b.get('gMin', b['g0'])
    g1 = b.get('gMax', b['g1'])
    g_ctr = b.get('gCtr', 0.5 * (g0 + g1))
    y_sk = _rt_clamp_y(g0 - 1.35)
    y_wol = max(g_ctr + 0.92, g1 + 0.38)
    y_floor = y_wol + 0.36

    # 1. Monumental Multi-Course Granite Woldae
    wu = W_m * 0.5 + 2.35
    wv0 = v_m0 - 1.65
    wv1 = v_p1 + 2.05
    _rt_box(F, -wu, wu, wv0, wv1, y_sk, y_wol - 0.18, C_RT_STONE_M, 'ashlar', tile=4.0, topcol=C_RT_STONE_D)
    _rt_box(F, -wu - 0.14, wu + 0.14, wv0 - 0.14, wv1 + 0.14, y_wol - 0.18, y_wol, C_RT_STONE_L, 'ashlar', tile=4.0, topcol=C_RT_STONE_L)

    # 2. Dongip-Seochul (East Entry + West Exit) + Front Spirit Stair (Singye) + Rear Mound Stair (Bukgye)
    n_st = max(3, min(6, int(round((y_wol - g0) / 0.30))))
    _rt_stair_v(F, -0.55, 2.3, wv1 + 0.22, wv1 + 0.22 + n_st * 0.38, y_wol, g0, y_sk, n_st, somaet=True)
    _rt_stair_u(F, v_m1 + D_p * 0.45, 2.2, wu + 0.22, wu + 0.22 + n_st * 0.38, y_wol, g0, y_sk, n_st, somaet=True)
    _rt_stair_u(F, v_m1 + D_p * 0.45, 2.2, -wu - 0.22, -wu - 0.22 - n_st * 0.38, y_wol, g0, y_sk, n_st, somaet=True)
    _rt_stair_v(F, 0.0, 2.0, wv0 - 0.22, wv0 - 0.22 - max(2, n_st - 1) * 0.36, y_wol, g_ctr, y_sk, max(2, n_st - 1), somaet=True)

    # 3. T-shaped Timber Floor Deck (stepped sanctuary vs portico -> authentic step-up & zero coplanar seam!)
    y_floor_p = y_floor - 0.04
    _rt_box(F, -W_m * 0.5 - 0.25, W_m * 0.5 + 0.25, v_m0 - 0.20, v_m1 + 0.05, y_wol, y_floor, C_WOOD_DARK, topreg='floorwood', topcol=C_WHITE)
    _rt_box(F, -W_p * 0.5 - 0.20, W_p * 0.5 + 0.20, v_m1 + 0.05, v_p1 + 0.20, y_wol, y_floor_p, C_WOOD_DARK, topreg='floorwood', topcol=C_WHITE, sides=(1, 0, 1, 1))

    # 4. Turned Vermilion Columns (3x2 bay main sanctuary + 1x2 bay front portico) + non-overlapping Ikgong Brackets
    hc = 3.15
    yb0 = y_floor + hc
    yb_band0 = yb0 + 0.24
    yb1 = yb_band0 + 0.44
    us_m = [-W_m * 0.5 + W_m * i / 3.0 for i in range(4)]
    vs_m = [v_m0, v_m_ctr, v_m1]
    us_p = [-W_p * 0.5, W_p * 0.5]
    v_mid_p = v_m1 + D_p * 0.5
    vs_p = [v_mid_p, v_p1]
    n_col = 12 if lod == 'high' else 8

    for cu in us_m:
        for cv in vs_m:
            if cu not in (us_m[0], us_m[-1]) and cv not in (vs_m[0], vs_m[-1]):
                continue
            _rt_turned_col(F, cu, cv, y_floor, yb0, r=0.18, col=C_COLUMN, n=n_col)
            ou = 1 if cu == us_m[-1] else (-1 if cu == us_m[0] else 0)
            ov = 1 if cv == vs_m[-1] else (-1 if cv == vs_m[0] else 0)
            _rt_ikgong(F, cu, cv, yb0, ou, ov)

    p_col_top = yb0 - 0.22
    for cu in us_p:
        for cv in vs_p:
            _rt_turned_col(F, cu, cv, y_floor_p, p_col_top, r=0.165, col=C_COLUMN, n=n_col)
            ou = 1 if cu > 0 else -1
            ov = 1 if cv == vs_p[-1] else 0
            _rt_ikgong(F, cu, cv, p_col_top, ou, ov)

    # Wooden Gyejanangan balustrade split cleanly around mid-portico column (zero column impaling!)
    for su in (-1, 1):
        u_rail = su * (W_p * 0.5 + 0.14)
        gyejanangan_seg(F, (u_rail, v_m1 + 0.36), (u_rail, v_mid_p - 0.34), y_floor_p, (su, 0), C_RAIL)
        gyejanangan_seg(F, (u_rail, v_mid_p + 0.34), (u_rail, v_p1 - 0.34), y_floor_p, (su, 0), C_RAIL)

    # 5. Main Sanctuary Walls + 3D Carved Saboohap Lattice Doors + Grounded Framed Sanctuary Altar Glow
    ins = 0.14
    ATL.poly([F.p(us_m[0], y_floor, v_m0 + ins), F.p(us_m[-1], y_floor, v_m0 + ins), F.p(us_m[-1], yb0, v_m0 + ins), F.p(us_m[0], yb0, v_m0 + ins)], C_WHITE, quad_uv('wall', 0, 3), F.d(0, -1))
    for sg, pu in ((-1, us_m[0] + ins), (1, us_m[-1] - ins)):
        ATL.poly([F.p(pu, y_floor, v_m0), F.p(pu, y_floor, v_m1), F.p(pu, yb0, v_m1), F.p(pu, yb0, v_m0)], C_WHITE, quad_uv('wall', 0, 2), F.d(sg, 0))
    ATL.poly([F.p(us_m[0], y_floor, v_m1 - ins), F.p(-W_p * 0.5, y_floor, v_m1 - ins), F.p(-W_p * 0.5, yb0, v_m1 - ins), F.p(us_m[0], yb0, v_m1 - ins)], C_WHITE, quad_uv('doors', 0, 1), F.d(0, 1))
    ATL.poly([F.p(W_p * 0.5, y_floor, v_m1 - ins), F.p(us_m[-1], y_floor, v_m1 - ins), F.p(us_m[-1], yb0, v_m1 - ins), F.p(W_p * 0.5, yb0, v_m1 - ins)], C_WHITE, quad_uv('doors', 0, 1), F.d(0, 1))
    _rt_lattice_doors(F, us_m[0], -W_p * 0.5, v_m1 - ins, y_floor, yb0, out_sg=1)
    _rt_lattice_doors(F, W_p * 0.5, us_m[-1], v_m1 - ins, y_floor, yb0, out_sg=1)

    # Grounded dark-timber sanctuary altar screen frame resting directly on y_floor, holding recessed unobstructed Night_Emissive hanji panel
    v_scr = v_m1 - 0.24
    u_f = min(W_p * 0.36, W_m / 6.0 - 0.36)
    u_g = max(0.85, u_f - 0.24)
    y_g0 = y_floor + 0.56
    y_g1 = yb0 - 0.44
    _rt_box(F, -u_f, u_f, v_scr - 0.12, v_scr + 0.04, y_floor, y_g0, C_WOOD_DARK)
    _rt_box(F, -u_f, u_f, v_scr - 0.12, v_scr + 0.04, y_g1, yb0, C_WOOD_DARK)
    _rt_box(F, -u_f, -u_g, v_scr - 0.12, v_scr + 0.04, y_g0, y_g1, C_WOOD_DARK, top=False)
    _rt_box(F, u_g, u_f, v_scr - 0.12, v_scr + 0.04, y_g0, y_g1, C_WOOD_DARK, top=False)
    _wpoly(
        GLOW,
        [
            F.p(-u_g, y_g0, v_scr - 0.02),
            F.p(u_g, y_g0, v_scr - 0.02),
            F.p(u_g, y_g1, v_scr - 0.02),
            F.p(-u_g, y_g1, v_scr - 0.02),
        ],
        lin(C_GLOW),
        F.d(0, 1),
    )

    # Dancheong lintel bands (strictly above ikgong!)
    band(F, us_m, vs_m, yb_band0, yb1, 'gongpo', out=0.14)
    p_b0, p_b1 = p_col_top + 0.24, p_col_top + 0.62
    for su in (-1, 1):
        pu = su * (W_p * 0.5 + 0.12)
        ATL.poly([F.p(pu, p_b0, v_m1 + 0.18), F.p(pu, p_b0, v_p1 + 0.12), F.p(pu, p_b1, v_p1 + 0.12), F.p(pu, p_b1, v_m1 + 0.18)], C_WHITE, quad_uv('band', 0, 2), F.d(su, 0))
    ATL.poly([F.p(-W_p * 0.5 - 0.12, p_b0, v_p1 + 0.12), F.p(W_p * 0.5 + 0.12, p_b0, v_p1 + 0.12), F.p(W_p * 0.5 + 0.12, p_b1, v_p1 + 0.12), F.p(-W_p * 0.5 - 0.12, p_b1, v_p1 + 0.12)], C_WHITE, quad_uv('band', 0, 2), F.d(0, 1))

    # 6. T-Shaped Intersecting Matbae (Gabled) Ribbed Giwa Roof + 3D Sukiwa Tile Ribs + Double-Tier Exposed Rafters
    eave_m = 1.45
    eave_p = 1.15
    rw_m = W_m + 2 * eave_m
    rd_m = D_m + 2 * eave_m
    ye_m = yb1 + 0.10
    H_m = 0.44 * rd_m
    yr_m = ye_m + H_m
    F_main = _rt_local_frame(F, 0.0, v_m_ctr, 0.0)

    dt_raf = (lod == 'high')
    raf_sp = 0.40 if lod == 'high' else 0.62
    _rt_rafters(F_main, -rw_m * 0.47, rw_m * 0.47, -D_m * 0.5 - 0.12, -rd_m * 0.48, ye_m - 0.04, ye_m - 0.26, spacing=raf_sp, double_tier=dt_raf)
    _rt_rafters(F_main, -rw_m * 0.47, -W_p * 0.5 - eave_p - 0.12, D_m * 0.5 + 0.12, rd_m * 0.48, ye_m - 0.04, ye_m - 0.26, spacing=raf_sp, double_tier=dt_raf)
    _rt_rafters(F_main, W_p * 0.5 + eave_p + 0.12, rw_m * 0.47, D_m * 0.5 + 0.12, rd_m * 0.48, ye_m - 0.04, ye_m - 0.26, spacing=raf_sp, double_tier=dt_raf)

    roof(F_main, rw_m, rd_m, ye_m, yr_m, 'matbae', tint=C_GIWA, ridge=True, thick=0.16, soffit_to=0.16, japsang=3, plain=False, lift=0.22, royal_tomb=True)
    # Sculpted 3D convex sukiwa roof tile ribs on main hall slopes
    rib_sp = 0.44 if lod == 'high' else 0.92
    _rt_giwa_ribs(F_main, -rw_m * 0.46, rw_m * 0.46, -rd_m * 0.5, -0.35, ye_m, yr_m - 0.05, spacing=rib_sp, nt=5 if lod == 'high' else 4)
    _rt_giwa_ribs(F_main, -rw_m * 0.46, -W_p * 0.5 - eave_p - 0.18, rd_m * 0.5, 0.35, ye_m, yr_m - 0.05, spacing=rib_sp, nt=5 if lod == 'high' else 4)
    _rt_giwa_ribs(F_main, W_p * 0.5 + eave_p + 0.18, rw_m * 0.46, rd_m * 0.5, 0.35, ye_m, yr_m - 0.05, spacing=rib_sp, nt=5 if lod == 'high' else 4)

    # Carved gable verge ridges (stopping cleanly at t=0.84 before ridge box -> ZERO coplanar overlap!) + japsang
    for su in (-1, 1):
        u_g = su * (rw_m * 0.5 - 0.18)
        for sv in (-1, 1):
            r_path = [(u_g, ye_m + H_m * g_prof(0.84 * j / 4.0) + 0.06, sv * rd_m * 0.5 * (1.0 - 0.84 * j / 4.0)) for j in range(5)]
            ridge_strip(F_main, r_path, 0.14, 0.22)
            for jm in range(3):
                kj = 0.14 + 0.14 * jm
                _rt_box(F_main, u_g - 0.09, u_g + 0.09, sv * rd_m * 0.5 * (1.0 - kj) - 0.09, sv * rd_m * 0.5 * (1.0 - kj) + 0.09, ye_m + H_m * g_prof(kj) + 0.26, ye_m + H_m * g_prof(kj) + 0.56, C_JAPSANG)

    # Front Portico Gabled Roof analytically trimmed to main roof slope
    R_dm = rd_m * 0.5
    R_wp = W_p * 0.5 + eave_p
    ye_p = p_b1 + 0.08
    H_p = H_m * 0.72
    yr_p = ye_p + H_p
    v_front_p = v_p1 + eave_p - v_m_ctr

    def v_join_at(tp):
        y_t = ye_p + H_p * g_prof(tp)
        val = max(0.0, min(0.99, (y_t - ye_m) / max(0.1, H_m)))
        tm = (-0.52 + math.sqrt(0.52 * 0.52 + 4.0 * 0.48 * val)) / (2.0 * 0.48)
        return R_dm * (1.0 - tm)

    nt_p = 4
    nv_p = 4
    for su in (-1, 1):
        for j in range(nt_p):
            t0, t1 = j / nt_p, (j + 1) / nt_p
            u0_p, u1_p = su * R_wp * (1.0 - t0), su * R_wp * (1.0 - t1)
            y0_p, y1_p = ye_p + H_p * g_prof(t0), ye_p + H_p * g_prof(t1)
            vs0, vs1 = v_join_at(t0) + 0.05, v_join_at(t1) + 0.05
            for i in range(nv_p):
                k0, k1 = i / nv_p, (i + 1) / nv_p
                va0 = vs0 + (v_front_p - vs0) * k0
                vb0 = vs0 + (v_front_p - vs0) * k1
                va1 = vs1 + (v_front_p - vs1) * k0
                vb1 = vs1 + (v_front_p - vs1) * k1
                GIWA.poly(
                    [F_main.p(u0_p, y0_p, va0), F_main.p(u0_p, y0_p, vb0), F_main.p(u1_p, y1_p, vb1), F_main.p(u1_p, y1_p, va1)],
                    lin(C_GIWA),
                    [(k0 * 2.5, t0 * 2.2), (k1 * 2.5, t0 * 2.2), (k1 * 2.5, t1 * 2.2), (k0 * 2.5, t1 * 2.2)],
                    (F_main.d(su, 0)[0] * 0.4, 1.0, F_main.d(su, 0)[2] * 0.4),
                )
        vs_e = v_join_at(0.0) + 0.05
        ue_p = su * R_wp
        ATL.poly(
            [F_main.p(ue_p, ye_p, vs_e), F_main.p(ue_p, ye_p, v_front_p), F_main.p(ue_p, ye_p - 0.16, v_front_p), F_main.p(ue_p, ye_p - 0.16, vs_e)],
            C_WHITE,
            [uvr('tileend', 0, 1), uvr('tileend', (v_front_p - vs_e) / 4.0, 1), uvr('tileend', (v_front_p - vs_e) / 4.0, 0), uvr('tileend', 0, 0)],
            F_main.d(su, 0),
        )
        F_p_side = _rt_local_frame(F_main, 0.0, 0.0, -math.pi / 2.0)
        _rt_rafters(F_p_side, -v_front_p + 0.3, -vs_e - 0.3, su * (W_p * 0.5 + 0.10), su * (R_wp - 0.06), ye_p - 0.04, ye_p - 0.24, spacing=raf_sp, double_tier=dt_raf)
        # 3D sukiwa ribs along portico slopes
        _rt_giwa_ribs(F_p_side, -v_front_p + 0.35, -v_join_at(0.8) - 0.15, su * R_wp, su * 0.28, ye_p, yr_p - 0.05, spacing=rib_sp, nt=3)

    v_r0 = v_join_at(1.0)
    _rt_box(F_main, -0.24, 0.24, v_r0, v_front_p + 0.12, yr_p - 0.12, yr_p + 0.38, C_RIDGE_W, topcol=C_RIDGE_T)
    _rt_box(F_main, -0.20, 0.20, v_front_p - 0.14, v_front_p + 0.24, yr_p + 0.38, yr_p + 0.72, C_JAPSANG)
    for su in (-1, 1):
        g_path = [(su * R_wp * (1.0 - 0.88 * j / 4.0), ye_p + H_p * g_prof(0.88 * j / 4.0) + 0.06, v_front_p - 0.12) for j in range(5)]
        ridge_strip(F_main, g_path, 0.14, 0.22)
    ATL.poly(
        [F_main.p(-R_wp + 0.25, ye_p - 0.05, v_front_p - 0.35), F_main.p(R_wp - 0.25, ye_p - 0.05, v_front_p - 0.35), F_main.p(0.0, yr_p - 0.08, v_front_p - 0.35)],
        C_WHITE,
        [uvr('gable', 0, 0), uvr('gable', 1.4, 0), uvr('gable', 0.7, 1)],
        F_main.d(0, 1),
    )

    # 7. Hanging Traditional Lanterns (unobstructed warm Night_Emissive)
    hanging_lantern(F, 0.0, v_m1 + D_p * 0.48, p_col_top - 0.02, drop=0.45)
    for su in (-1, 1):
        hanging_lantern(F, su * (W_m * 0.36), v_m1 + 0.65, yb0 - 0.04, drop=0.44)

    # 8. Yegam (Sunken Granite Ritual Paper Burning Pit)
    yu, yv = -wu - 2.35, wv0 - 1.15
    gy = b.get('gYegam', g_ctr)
    yy_sk = _rt_clamp_y(gy - 1.0)
    yy_top = gy + 0.36
    yh = 0.92
    yt_wall = 0.26
    _rt_box(F, yu - yh, yu + yh, yv - yh, yv - yh + yt_wall, yy_sk, yy_top, C_RT_STONE_M, 'ashlar', tile=2.0, topcol=C_RT_STONE_L)
    _rt_box(F, yu - yh, yu + yh, yv + yh - yt_wall, yv + yh, yy_sk, yy_top, C_RT_STONE_M, 'ashlar', tile=2.0, topcol=C_RT_STONE_L)
    _rt_box(F, yu - yh, yu - yh + yt_wall, yv - yh + yt_wall, yv + yh - yt_wall, yy_sk, yy_top, C_RT_STONE_M, 'ashlar', tile=2.0, topcol=C_RT_STONE_L, sides=(0, 0, 1, 1))
    _rt_box(F, yu + yh - yt_wall, yu + yh, yv - yh + yt_wall, yv + yh - yt_wall, yy_sk, yy_top, C_RT_STONE_M, 'ashlar', tile=2.0, topcol=C_RT_STONE_L, sides=(0, 0, 1, 1))
    _wpoly(
        ATL,
        [
            F.p(yu - yh + yt_wall, yy_top - 0.26, yv - yh + yt_wall),
            F.p(yu + yh - yt_wall, yy_top - 0.26, yv - yh + yt_wall),
            F.p(yu + yh - yt_wall, yy_top - 0.26, yv + yh - yt_wall),
            F.p(yu - yh + yt_wall, yy_top - 0.26, yv + yh - yt_wall),
        ],
        C_RT_ASH,
        (0, 1, 0),
    )

    add_coll(F, -wu, wu, wv0, wv1, yr_m + 0.6)
    FAR.append(('b', cx, g0, cz, W_m, yr_m - g0 + 0.5, D_m + D_p * 0.5, -a_tr))
    return yr_m + 1.0


def _rt_honyuseok(F, u, v, y_ter, sc=1.0, lod='high'):
    """Hon-yuseok monolithic granite spirit altar resting on 4 lathed Goseok drum stones with carved goblin-mask medallions."""
    s = sc
    _rt_box(F, u - 1.04 * s, u + 1.04 * s, v - 1.74 * s, v + 1.74 * s, y_ter - 0.14, y_ter + 0.14 * s, C_RT_STONE_D, 'ashlar', tile=2.5, topcol=C_RT_STONE_M)
    yb = y_ter + 0.14 * s
    n_g = 12 if lod == 'high' else 8
    for du in (-0.54 * s, 0.54 * s):
        for dv in (-1.08 * s, 1.08 * s):
            _rt_lathe(
                F, u + du, v + dv,
                [
                    (yb, 0.25 * s),
                    (yb + 0.14 * s, 0.31 * s),
                    (yb + 0.34 * s, 0.34 * s),
                    (yb + 0.50 * s, 0.29 * s),
                    (yb + 0.60 * s, 0.24 * s),
                ],
                n_g, C_RT_STATUE_M, smooth=True, cap_top=False, cap_bot=False,
            )
            if lod == 'high':
                # Carved goblin-mask boss medallions on front/back of each Goseok drum
                for sg in (-1, 1):
                    _rt_box(F, u + du + sg * 0.28 * s - 0.05 * s, u + du + sg * 0.28 * s + 0.05 * s, v + dv - 0.11 * s, v + dv + 0.11 * s, yb + 0.20 * s, yb + 0.44 * s, C_RT_STATUE_L)
    y_sl0 = yb + 0.58 * s
    y_sl1 = y_sl0 + 0.42 * s
    _rt_box(F, u - 0.92 * s, u + 0.92 * s, v - 1.62 * s, v + 1.62 * s, y_sl0, y_sl1 - 0.09 * s, C_RT_STONE_M, 'ashlar', tile=3.0, top=True, bottom=True)
    _rt_box(F, u - 0.84 * s, u + 0.84 * s, v - 1.54 * s, v + 1.54 * s, y_sl1 - 0.09 * s, y_sl1, C_RT_STONE_L, topcol=0xdcd7cc)


def _rt_seokyang(F, u, v, y_ter, face_da=0.0, sc=1.0, lod='high'):
    """Sculpted seated Stone Sheep (Seokyang) with plinth, woolly torso, tucked legs, curled 2-stage ram horns, tail."""
    s = sc
    Fl = _rt_local_frame(F, u, v, face_da)
    _rt_box(Fl, -0.74 * s, 0.74 * s, -0.38 * s, 0.38 * s, y_ter - 0.18, y_ter + 0.28 * s, C_RT_STONE_D, topcol=C_RT_STONE_M)
    yb = y_ter + 0.28 * s
    n_s = 10 if lod == 'high' else 6
    _rt_loft_u(
        Fl,
        [
            (-0.62 * s, yb + 0.25 * s, 0.19 * s, 0.21 * s),
            (-0.36 * s, yb + 0.36 * s, 0.30 * s, 0.32 * s),
            (0.06 * s, yb + 0.38 * s, 0.31 * s, 0.31 * s),
            (0.42 * s, yb + 0.35 * s, 0.26 * s, 0.26 * s),
            (0.56 * s, yb + 0.28 * s, 0.16 * s, 0.18 * s),
        ],
        C_RT_STATUE_L, n=n_s, smooth=True,
    )
    # Tucked folded stone legs along lower flanks
    for sv in (-1, 1):
        _rt_box(Fl, -0.44 * s, 0.42 * s, sv * 0.24 * s, sv * 0.34 * s, yb, yb + 0.18 * s, C_RT_STATUE_M)
    # Upright neck + ram head
    _rt_loft_u(
        Fl,
        [
            (0.36 * s, yb + 0.56 * s, 0.17 * s, 0.17 * s),
            (0.56 * s, yb + 0.69 * s, 0.18 * s, 0.18 * s),
            (0.76 * s, yb + 0.66 * s, 0.14 * s, 0.13 * s),
            (0.90 * s, yb + 0.60 * s, 0.09 * s, 0.09 * s),
        ],
        C_RT_STATUE_L, n=8 if lod == 'high' else 6, smooth=True,
    )
    # Curled 2-segment ram horns + rear wool tail
    for sv in (-1, 1):
        _rt_box(Fl, 0.46 * s, 0.68 * s, sv * 0.17 * s, sv * 0.29 * s, yb + 0.64 * s, yb + 0.79 * s, C_RT_STATUE_D)
        _rt_box(Fl, 0.34 * s, 0.48 * s, sv * 0.21 * s, sv * 0.32 * s, yb + 0.52 * s, yb + 0.68 * s, C_RT_STATUE_D)
    _rt_box(Fl, -0.72 * s, -0.56 * s, -0.09 * s, 0.09 * s, yb + 0.14 * s, yb + 0.34 * s, C_RT_STATUE_M)


def _rt_seokho(F, u, v, y_ter, face_da=0.0, sc=1.0, lod='high'):
    """Sculpted seated Stone Tiger (Seokho) with plinth, muscular haunches, forelegs/paws, mane ruff, broad head, ears, sweeping tail."""
    s = sc
    Fl = _rt_local_frame(F, u, v, face_da)
    _rt_box(Fl, -0.82 * s, 0.82 * s, -0.40 * s, 0.40 * s, y_ter - 0.18, y_ter + 0.28 * s, C_RT_STONE_D, topcol=C_RT_STONE_M)
    yb = y_ter + 0.28 * s
    n_s = 10 if lod == 'high' else 6
    _rt_loft_u(
        Fl,
        [
            (-0.68 * s, yb + 0.24 * s, 0.18 * s, 0.24 * s),
            (-0.36 * s, yb + 0.34 * s, 0.28 * s, 0.32 * s),
            (0.05 * s, yb + 0.44 * s, 0.27 * s, 0.29 * s),
            (0.42 * s, yb + 0.57 * s, 0.30 * s, 0.31 * s),
            (0.60 * s, yb + 0.59 * s, 0.20 * s, 0.22 * s),
        ],
        C_RT_STATUE_M, n=n_s, smooth=True,
    )
    # Muscular planted forelegs + paws + crouched hind haunches
    for sv in (-1, 1):
        _rt_lathe(Fl, 0.46 * s, sv * 0.20 * s, [(yb, 0.135 * s), (yb + 0.45 * s, 0.11 * s)], 8 if lod == 'high' else 6, C_RT_STATUE_M, smooth=True, cap_top=False)
        _rt_box(Fl, 0.48 * s, 0.68 * s, sv * 0.12 * s, sv * 0.28 * s, yb, yb + 0.12 * s, C_RT_STATUE_L)
        _rt_box(Fl, -0.56 * s, -0.18 * s, sv * 0.22 * s, sv * 0.36 * s, yb, yb + 0.24 * s, C_RT_STATUE_D)
    # Broad tiger head + muzzle + mane ruff + rounded ears
    _rt_loft_u(
        Fl,
        [
            (0.44 * s, yb + 0.78 * s, 0.21 * s, 0.23 * s),
            (0.68 * s, yb + 0.85 * s, 0.22 * s, 0.24 * s),
            (0.86 * s, yb + 0.79 * s, 0.15 * s, 0.16 * s),
            (0.98 * s, yb + 0.74 * s, 0.10 * s, 0.11 * s),
        ],
        C_RT_STATUE_L, n=8 if lod == 'high' else 6, smooth=True,
    )
    for sv in (-1, 1):
        _rt_box(Fl, 0.52 * s, 0.64 * s, sv * 0.14 * s, sv * 0.24 * s, yb + 0.95 * s, yb + 1.08 * s, C_RT_STATUE_D)
    _rt_box(Fl, -0.74 * s, -0.22 * s, 0.18 * s, 0.33 * s, yb + 0.26 * s, yb + 0.45 * s, C_RT_STATUE_D)


def _rt_mangjuseok(F, u, v, y_ter, sc=1.0, lod='high', seho_side=1):
    """Octagonal Mangjuseok stone pillar with 2-tier pedestal, lotus collar, jewel finial, and multi-part sculpted Seho."""
    s = sc
    _rt_box(F, u - 0.54 * s, u + 0.54 * s, v - 0.54 * s, v + 0.54 * s, y_ter - 0.22, y_ter + 0.26 * s, C_RT_STONE_D, topcol=C_RT_STONE_M)
    _rt_lathe(F, u, v, [(y_ter + 0.26 * s, 0.46 * s), (y_ter + 0.42 * s, 0.42 * s), (y_ter + 0.58 * s, 0.34 * s)], 8, C_RT_STONE_M, smooth=False, cap_top=True)
    y0 = y_ter + 0.58 * s
    y1 = y0 + 2.48 * s
    _rt_lathe(F, u, v, [(y0, 0.235 * s), (y1, 0.175 * s)], 8, C_RT_STATUE_L, smooth=False, cap_top=False)
    _rt_lathe(
        F, u, v,
        [
            (y1, 0.18 * s),
            (y1 + 0.14 * s, 0.35 * s),
            (y1 + 0.28 * s, 0.33 * s),
            (y1 + 0.38 * s, 0.20 * s),
            (y1 + 0.56 * s, 0.25 * s),
            (y1 + 0.72 * s, 0.14 * s),
        ],
        8, C_RT_STATUE_M, smooth=True, cap_top=False,
    )
    _rt_cone_cap(F, u, v, y1 + 0.72 * s, y1 + 0.92 * s, 0.14 * s, 8, C_RT_STATUE_L, smooth=True)
    # Multi-part sculpted Seho clinging visibly to shaft (body + head + curled tail)
    y_sh = y0 + 1.28 * s
    _rt_box(F, u - 0.10 * s, u + 0.10 * s, v + seho_side * 0.16 * s, v + seho_side * 0.32 * s, y_sh - 0.20 * s, y_sh + 0.22 * s, C_RT_STATUE_D)
    _rt_box(F, u - 0.08 * s, u + 0.08 * s, v + seho_side * 0.20 * s, v + seho_side * 0.36 * s, y_sh + 0.22 * s, y_sh + 0.38 * s, C_RT_STATUE_L)
    _rt_box(F, u - 0.07 * s, u + 0.07 * s, v + seho_side * 0.16 * s, v + seho_side * 0.28 * s, y_sh - 0.38 * s, y_sh - 0.20 * s, C_RT_STATUE_M)


def _rt_jangmyeongdeung(F, u, v, y_ter, shape='octagonal', sc=1.0, lod='high'):
    """Royal Stone Lantern (Octagonal or Queen Sindeok Square) with carved lotus tiers & UNOBSTRUCTED golden Night_Emissive core."""
    s = sc
    if shape == 'square':
        _rt_box(F, u - 0.88 * s, u + 0.88 * s, v - 0.88 * s, v + 0.88 * s, y_ter - 0.24, y_ter + 0.28 * s, C_RT_STONE_D, topcol=C_RT_STONE_M)
        _rt_box(F, u - 0.66 * s, u + 0.66 * s, v - 0.66 * s, v + 0.66 * s, y_ter + 0.28 * s, y_ter + 0.62 * s, C_RT_STONE_M, topcol=C_RT_STONE_L)
        _rt_box(F, u - 0.38 * s, u + 0.38 * s, v - 0.38 * s, v + 0.38 * s, y_ter + 0.62 * s, y_ter + 1.26 * s, C_RT_STATUE_M, top=False)
        _rt_box(F, u - 0.78 * s, u + 0.78 * s, v - 0.78 * s, v + 0.78 * s, y_ter + 1.26 * s, y_ter + 1.54 * s, C_RT_STATUE_L, bottom=True)
        y_c0, y_c1 = y_ter + 1.54 * s, y_ter + 2.28 * s
        for su in (-1, 1):
            for sv in (-1, 1):
                _rt_box(F, u + su * 0.54 * s - 0.08 * s, u + su * 0.54 * s + 0.08 * s, v + sv * 0.54 * s - 0.08 * s, v + sv * 0.54 * s + 0.08 * s, y_c0, y_c1, C_RT_STATUE_M, top=False)
        # Grounded stone candle base pad seating Night_Emissive core (0.00 m floating gap, 4 unobstructed faces)
        _rt_box(F, u - 0.36 * s, u + 0.36 * s, v - 0.36 * s, v + 0.36 * s, y_c0, y_c0 + 0.10 * s, C_RT_STONE_D, topcol=C_RT_STONE_M)
        cg = 0.28 * s
        for sg in (-1, 1):
            _wpoly(GLOW, [F.p(u - cg, y_c0 + 0.09 * s, v + sg * cg), F.p(u + cg, y_c0 + 0.09 * s, v + sg * cg), F.p(u + cg, y_c1 - 0.06 * s, v + sg * cg), F.p(u - cg, y_c1 - 0.06 * s, v + sg * cg)], lin(C_GLOW), F.d(0, sg))
            _wpoly(GLOW, [F.p(u + sg * cg, y_c0 + 0.09 * s, v - cg), F.p(u + sg * cg, y_c0 + 0.09 * s, v + cg), F.p(u + sg * cg, y_c1 - 0.06 * s, v + cg), F.p(u + sg * cg, y_c1 - 0.06 * s, v - cg)], lin(C_GLOW), F.d(sg, 0))
        _rt_box(F, u - 1.00 * s, u + 1.00 * s, v - 1.00 * s, v + 1.00 * s, y_c1, y_c1 + 0.22 * s, C_RT_STATUE_L, bottom=True)
        _rt_lathe(F, u, v, [(y_c1 + 0.22 * s, 1.34 * s), (y_c1 + 0.56 * s, 0.70 * s), (y_c1 + 0.86 * s, 0.28 * s)], 4, C_RT_STATUE_M, smooth=False, cap_top=True, rot=math.pi / 4)
        # Upturned corner eave tips (gwi-kkot) on square roof
        for su in (-1, 1):
            for sv in (-1, 1):
                _rt_box(F, u + su * 0.88 * s - 0.11 * s, u + su * 0.88 * s + 0.11 * s, v + sv * 0.88 * s - 0.11 * s, v + sv * 0.88 * s + 0.11 * s, y_c1 + 0.22 * s, y_c1 + 0.42 * s, C_RT_STATUE_L)
        _rt_cone_cap(F, u, v, y_c1 + 0.86 * s, y_c1 + 1.28 * s, 0.22 * s, 8, C_RT_STATUE_L, smooth=True)
    else:
        _rt_lathe(F, u, v, [(y_ter - 0.24, 0.98 * s), (y_ter + 0.26 * s, 0.94 * s), (y_ter + 0.44 * s, 0.80 * s), (y_ter + 0.56 * s, 0.62 * s)], 8, C_RT_STONE_M, smooth=False, cap_top=True)
        _rt_lathe(F, u, v, [(y_ter + 0.56 * s, 0.42 * s), (y_ter + 1.22 * s, 0.36 * s)], 8, C_RT_STATUE_M, smooth=False, cap_top=False)
        _rt_lathe(F, u, v, [(y_ter + 1.22 * s, 0.42 * s), (y_ter + 1.44 * s, 0.80 * s), (y_ter + 1.58 * s, 0.80 * s)], 8, C_RT_STATUE_L, smooth=False, cap_top=True)
        y_c0, y_c1 = y_ter + 1.58 * s, y_ter + 2.28 * s
        for k in range(4):
            ang = math.pi / 4 + k * math.pi / 2
            pu = u + 0.58 * s * math.cos(ang)
            pv = v + 0.58 * s * math.sin(ang)
            _rt_box(F, pu - 0.08 * s, pu + 0.08 * s, pv - 0.08 * s, pv + 0.08 * s, y_c0, y_c1, C_RT_STATUE_M, top=False)
        # Grounded octagonal stone candle base pad seating Night_Emissive core (0.00 m floating gap, 8 unobstructed faces)
        _rt_lathe(F, u, v, [(y_c0, 0.39 * s), (y_c0 + 0.10 * s, 0.36 * s)], 8, C_RT_STONE_D, smooth=False, cap_top=True, cap_bot=False)
        _rt_lathe(F, u, v, [(y_c0 + 0.09 * s, 0.30 * s), (y_c1 - 0.06 * s, 0.30 * s)], 8, lin(C_GLOW), smooth=True, cap_top=False, cap_bot=False, acc=GLOW)
        _rt_lathe(
            F, u, v,
            [
                (y_c1, 0.78 * s),
                (y_c1 + 0.14 * s, 1.06 * s),
                (y_c1 + 0.34 * s, 0.96 * s),
                (y_c1 + 0.66 * s, 0.48 * s),
                (y_c1 + 0.86 * s, 0.24 * s),
            ],
            8, C_RT_STATUE_L, smooth=False, cap_top=True, cap_bot=True,
        )
        _rt_cone_cap(F, u, v, y_c1 + 0.86 * s, y_c1 + 1.28 * s, 0.22 * s, 8, C_RT_STATUE_M, smooth=True)


def _rt_muninseok(F, u, v, y_ter, face_da=0.0, sc=1.0, lod='high'):
    """Sculpted Civil Official (Muninseok) in layered court robes, sash belt, wide sleeves, clasping Hol tablet, stepped Geumgwan."""
    s = sc
    Fl = _rt_local_frame(F, u, v, face_da)
    _rt_box(Fl, -0.54 * s, 0.54 * s, -0.54 * s, 0.54 * s, y_ter - 0.22, y_ter + 0.30 * s, C_RT_STONE_D, topcol=C_RT_STONE_M)
    yb = y_ter + 0.30 * s
    n_r = 10 if lod == 'high' else 8
    _rt_lathe(
        Fl, 0.0, 0.0,
        [
            (yb, 0.43 * s),
            (yb + 0.65 * s, 0.39 * s),
            (yb + 1.12 * s, 0.36 * s),
            (yb + 1.24 * s, 0.41 * s),
            (yb + 1.64 * s, 0.46 * s),
            (yb + 1.88 * s, 0.36 * s),
            (yb + 1.98 * s, 0.18 * s),
        ],
        n_r, C_RT_STATUE_L, smooth=True, cap_top=True,
    )
    # Wide court sleeves + draped sash fold + hands + tall vertical Hol tablet
    for sv in (-1, 1):
        _rt_box(Fl, -0.18 * s, 0.26 * s, sv * 0.33 * s, sv * 0.50 * s, yb + 0.90 * s, yb + 1.74 * s, C_RT_STATUE_M)
    _rt_box(Fl, 0.24 * s, 0.46 * s, -0.24 * s, 0.24 * s, yb + 1.24 * s, yb + 1.48 * s, C_RT_STATUE_M)
    _rt_box(Fl, 0.38 * s, 0.50 * s, -0.11 * s, 0.11 * s, yb + 1.18 * s, yb + 1.98 * s, C_RT_STONE_L)
    # Sculpted neck + serene oval face + brow/beard relief
    _rt_lathe(
        Fl, 0.0, 0.0,
        [(yb + 1.96 * s, 0.17 * s), (yb + 2.18 * s, 0.24 * s), (yb + 2.40 * s, 0.22 * s), (yb + 2.48 * s, 0.19 * s)],
        n_r, C_RT_STATUE_L, smooth=True, cap_top=True,
    )
    _rt_box(Fl, 0.16 * s, 0.28 * s, -0.10 * s, 0.10 * s, yb + 1.94 * s, yb + 2.16 * s, C_RT_STATUE_M)
    # Stepped Geumgwan crown hat
    _rt_box(Fl, -0.24 * s, 0.26 * s, -0.22 * s, 0.22 * s, yb + 2.46 * s, yb + 2.66 * s, C_RT_STATUE_D)
    _rt_box(Fl, -0.22 * s, 0.16 * s, -0.17 * s, 0.17 * s, yb + 2.66 * s, yb + 2.92 * s, C_RT_STATUE_M)


def _rt_muinseok(F, u, v, y_ter, face_da=0.0, sc=1.0, lod='high'):
    """Sculpted Military General (Muinseok) in lamellar armor, shoulder pauldrons, crested domed helmet, holding planted longsword."""
    s = sc
    Fl = _rt_local_frame(F, u, v, face_da)
    _rt_box(Fl, -0.58 * s, 0.58 * s, -0.58 * s, 0.58 * s, y_ter - 0.22, y_ter + 0.32 * s, C_RT_STONE_D, topcol=C_RT_STONE_M)
    yb = y_ter + 0.32 * s
    n_r = 10 if lod == 'high' else 8
    _rt_lathe(
        Fl, 0.0, 0.0,
        [
            (yb, 0.46 * s),
            (yb + 0.72 * s, 0.43 * s),
            (yb + 1.08 * s, 0.36 * s),
            (yb + 1.24 * s, 0.43 * s),
            (yb + 1.72 * s, 0.49 * s),
            (yb + 2.00 * s, 0.38 * s),
            (yb + 2.12 * s, 0.20 * s),
        ],
        n_r, C_RT_STATUE_M, smooth=True, cap_top=True,
    )
    for sv in (-1, 1):
        _rt_box(Fl, -0.24 * s, 0.28 * s, sv * 0.38 * s, sv * 0.58 * s, yb + 1.56 * s, yb + 1.98 * s, C_RT_STATUE_D)
        _rt_box(Fl, -0.10 * s, 0.34 * s, sv * 0.30 * s, sv * 0.48 * s, yb + 1.18 * s, yb + 1.58 * s, C_RT_STATUE_M)
    _rt_box(Fl, 0.34 * s, 0.50 * s, -0.10 * s, 0.10 * s, yb, yb + 1.38 * s, C_RT_STONE_L)
    _rt_box(Fl, 0.30 * s, 0.52 * s, -0.25 * s, 0.25 * s, yb + 1.38 * s, yb + 1.54 * s, C_RT_STATUE_D)
    _rt_box(Fl, 0.34 * s, 0.48 * s, -0.10 * s, 0.10 * s, yb + 1.54 * s, yb + 1.82 * s, C_RT_STATUE_L)
    _rt_lathe(
        Fl, 0.0, 0.0,
        [(yb + 2.10 * s, 0.19 * s), (yb + 2.34 * s, 0.26 * s), (yb + 2.54 * s, 0.24 * s)],
        n_r, C_RT_STATUE_L, smooth=True, cap_top=False,
    )
    _rt_lathe(
        Fl, 0.0, 0.0,
        [(yb + 2.52 * s, 0.31 * s), (yb + 2.74 * s, 0.27 * s), (yb + 2.94 * s, 0.15 * s)],
        n_r, C_RT_STATUE_D, smooth=True, cap_top=False,
    )
    _rt_cone_cap(Fl, 0.0, 0.0, yb + 2.94 * s, yb + 3.16 * s, 0.14 * s, n_r, C_RT_STATUE_L, smooth=True)
    for sv in (-1, 1):
        _rt_box(Fl, -0.22 * s, 0.08 * s, sv * 0.21 * s, sv * 0.33 * s, yb + 2.18 * s, yb + 2.56 * s, C_RT_STATUE_D)


def _rt_seokma(F, u, v, y_ter, face_da=0.0, sc=1.0, lod='high'):
    """Sculpted saddled Stone Horse (Seokma) with 4 legs, barrel torso, pommel/cantle saddle, stirrups, mane crest, ears, tail."""
    s = sc
    Fl = _rt_local_frame(F, u, v, face_da)
    _rt_box(Fl, -0.96 * s, 0.96 * s, -0.40 * s, 0.40 * s, y_ter - 0.22, y_ter + 0.22 * s, C_RT_STONE_D, topcol=C_RT_STONE_M)
    yb = y_ter + 0.22 * s
    n_leg = 8 if lod == 'high' else 6
    for fu in (-0.54 * s, 0.50 * s):
        for fv in (-0.21 * s, 0.21 * s):
            _rt_lathe(Fl, fu, fv, [(yb, 0.12 * s), (yb + 0.34 * s, 0.105 * s), (yb + 0.74 * s, 0.13 * s)], n_leg, C_RT_STATUE_M, smooth=True, cap_top=False)
    n_h = 10 if lod == 'high' else 6
    _rt_loft_u(
        Fl,
        [
            (-0.76 * s, yb + 0.88 * s, 0.22 * s, 0.24 * s),
            (-0.46 * s, yb + 0.96 * s, 0.32 * s, 0.33 * s),
            (0.0, yb + 0.94 * s, 0.30 * s, 0.31 * s),
            (0.46 * s, yb + 0.98 * s, 0.32 * s, 0.32 * s),
            (0.72 * s, yb + 0.94 * s, 0.21 * s, 0.22 * s),
        ],
        C_RT_STATUE_L, n=n_h, smooth=True,
    )
    # Sculpted saddlecloth cleanly proud of horse spine loft (>= 0.05 m clearance, zero Z-fighting) + pommel/cantle + stirrups
    _rt_box(Fl, -0.26 * s, 0.24 * s, -0.37 * s, 0.37 * s, yb + 0.70 * s, yb + 1.32 * s, C_RT_STATUE_D)
    _rt_box(Fl, 0.10 * s, 0.24 * s, -0.24 * s, 0.24 * s, yb + 1.32 * s, yb + 1.48 * s, C_RT_STATUE_M)
    _rt_box(Fl, -0.26 * s, -0.12 * s, -0.24 * s, 0.24 * s, yb + 1.32 * s, yb + 1.46 * s, C_RT_STATUE_M)
    if lod == 'high':
        for sv in (-1, 1):
            _rt_box(Fl, -0.08 * s, 0.08 * s, sv * 0.37 * s, sv * 0.45 * s, yb + 0.46 * s, yb + 0.70 * s, C_RT_STATUE_M)
    _rt_loft_u(
        Fl,
        [
            (0.50 * s, yb + 1.06 * s, 0.22 * s, 0.20 * s),
            (0.70 * s, yb + 1.34 * s, 0.19 * s, 0.17 * s),
            (0.84 * s, yb + 1.56 * s, 0.16 * s, 0.15 * s),
            (1.06 * s, yb + 1.46 * s, 0.14 * s, 0.14 * s),
            (1.24 * s, yb + 1.34 * s, 0.095 * s, 0.10 * s),
        ],
        C_RT_STATUE_L, n=8 if lod == 'high' else 6, smooth=True,
    )
    for sv in (-1, 1):
        _rt_box(Fl, 0.74 * s, 0.86 * s, sv * 0.08 * s, sv * 0.18 * s, yb + 1.66 * s, yb + 1.82 * s, C_RT_STATUE_D)
    _rt_box(Fl, -0.92 * s, -0.70 * s, -0.10 * s, 0.10 * s, yb + 0.32 * s, yb + 0.94 * s, C_RT_STATUE_D)


def _rt_bongbun_assembly(F, mu, mv, R, Hm, y_base, byeongpung, nangan, lod, twin_skip_fn=None):
    """Smooth royal grass Bongbun + optional 12-sided carved Byeongpungseok + 12-sided Nanganseok with lotus-bud seokju & rails."""
    nseg = 26 if lod == 'medium' else 36
    nring = 8 if lod == 'medium' else 11
    c_top = lin(C_RT_TURF_TOP)
    c_mid = lin(C_RT_TURF_MID)
    c_low = lin(C_RT_TURF_LOW)
    y_m0 = y_base + (1.16 if byeongpung else 0.28)

    rings = []
    for k in range(nring):
        phi = (math.pi * 0.5) * k / nring
        rk = R * math.cos(phi)
        yk = y_m0 + Hm * math.sin(phi)
        rings.append([F.p(mu + rk * math.cos(2 * math.pi * j / nseg), yk, mv + rk * math.sin(2 * math.pi * j / nseg)) for j in range(nseg)])
    apex = F.p(mu, y_m0 + Hm, mv)
    for k in range(nring):
        t_h = (k + 0.5) / nring
        if t_h < 0.5:
            f_c = t_h * 2.0
            col_k = tuple(c_low[i] * (1 - f_c) + c_mid[i] * f_c for i in range(3)) + (1.0,)
        else:
            f_c = (t_h - 0.5) * 2.0
            col_k = tuple(c_mid[i] * (1 - f_c) + c_top[i] * f_c for i in range(3)) + (1.0,)
        for j in range(nseg):
            jn = (j + 1) % nseg
            ang = 2 * math.pi * (j + 0.5) / nseg
            nm = F.d(math.cos(ang), math.sin(ang))
            if k < nring - 1:
                _wpoly(ATL, [rings[k][j], rings[k][jn], rings[k + 1][jn], rings[k + 1][j]], col_k, (nm[0], 0.55, nm[2]), smooth=True)
            else:
                _wpoly(ATL, [rings[k][j], rings[k][jn], apex], col_k, (nm[0] * 0.3, 1.0, nm[2] * 0.3), smooth=True)

    n_bp = 12
    if byeongpung:
        rb = R + 0.14
        for j in range(n_bp):
            a0 = 2 * math.pi * j / n_bp + math.pi / n_bp
            a1 = 2 * math.pi * (j + 1) / n_bp + math.pi / n_bp
            am = 0.5 * (a0 + a1)
            nm = F.d(math.cos(am), math.sin(am))
            for r_out, y_lo, y_hi, col_p, reg_p in (
                (rb + 0.22, y_base - 0.25, y_base + 0.28, C_RT_STONE_D, 'ashlar'),
                (rb + 0.04, y_base + 0.28, y_base + 0.96, C_RT_STATUE_L, 'ashlar'),
                (rb + 0.28, y_base + 0.96, y_base + 1.22, C_RT_STONE_L, 'ashlar'),
            ):
                p0 = (mu + r_out * math.cos(a0), mv + r_out * math.sin(a0))
                p1 = (mu + r_out * math.cos(a1), mv + r_out * math.sin(a1))
                ATL.poly([F.p(p0[0], y_lo, p0[1]), F.p(p1[0], y_lo, p1[1]), F.p(p1[0], y_hi, p1[1]), F.p(p0[0], y_hi, p0[1])], col_p, quad_uv(reg_p, 0, 1.0), nm)
            po0, po1 = (mu + (rb + 0.28) * math.cos(a0), mv + (rb + 0.28) * math.sin(a0)), (mu + (rb + 0.28) * math.cos(a1), mv + (rb + 0.28) * math.sin(a1))
            pi0, pi1 = (mu + (R - 0.05) * math.cos(a0), mv + (R - 0.05) * math.sin(a0)), (mu + (R - 0.05) * math.cos(a1), mv + (R - 0.05) * math.sin(a1))
            _wpoly(ATL, [F.p(po0[0], y_base + 1.22, po0[1]), F.p(po1[0], y_base + 1.22, po1[1]), F.p(pi1[0], y_base + 1.22, pi1[1]), F.p(pi0[0], y_base + 1.22, pi0[1])], C_RT_STONE_L, (0, 1, 0))
            pb0, pb1 = (mu + (rb + 0.04) * math.cos(a0), mv + (rb + 0.04) * math.sin(a0)), (mu + (rb + 0.04) * math.cos(a1), mv + (rb + 0.04) * math.sin(a1))
            _wpoly(ATL, [F.p(pb0[0], y_base + 0.96, pb0[1]), F.p(pb1[0], y_base + 0.96, pb1[1]), F.p(po1[0], y_base + 0.96, po1[1]), F.p(po0[0], y_base + 0.96, po0[1])], C_RT_STONE_D, (0, -1, 0))
            pl0, pl1 = (mu + (rb + 0.22) * math.cos(a0), mv + (rb + 0.22) * math.sin(a0)), (mu + (rb + 0.22) * math.cos(a1), mv + (rb + 0.22) * math.sin(a1))
            _wpoly(ATL, [F.p(pl0[0], y_base + 0.28, pl0[1]), F.p(pl1[0], y_base + 0.28, pl1[1]), F.p(pb1[0], y_base + 0.28, pb1[1]), F.p(pb0[0], y_base + 0.28, pb0[1])], C_RT_STONE_M, (0, 1, 0))
            # Corner pilaster (useok) seated solidly into panels, lower ledge, and upper cornice (zero air gap)
            pu_c, pv_c = mu + (rb + 0.14) * math.cos(a0), mv + (rb + 0.14) * math.sin(a0)
            Fp = _rt_local_frame(F, pu_c, pv_c, a0)
            _rt_box(Fp, -0.12, 0.10, -0.16, 0.16, y_base + 0.28, y_base + 0.96, C_RT_STONE_L, top=False)
            # Carved zodiac relief boss seated directly into flat dodecagon panel midpoint apothem
            if lod == 'high':
                r_mid = (rb + 0.04) * math.cos(math.pi / n_bp)
                pm_u, pm_v = mu + r_mid * math.cos(am), mv + r_mid * math.sin(am)
                Fm = _rt_local_frame(F, pm_u, pm_v, am)
                _rt_box(Fm, -0.04, 0.08, -0.22, 0.22, y_base + 0.42, y_base + 0.82, C_RT_STATUE_M)
    else:
        rb = R + 0.10
        for j in range(n_bp):
            a0 = 2 * math.pi * j / n_bp + math.pi / n_bp
            a1 = 2 * math.pi * (j + 1) / n_bp + math.pi / n_bp
            am = 0.5 * (a0 + a1)
            p0, p1 = (mu + rb * math.cos(a0), mv + rb * math.sin(a0)), (mu + rb * math.cos(a1), mv + rb * math.sin(a1))
            ATL.poly([F.p(p0[0], y_base - 0.22, p0[1]), F.p(p1[0], y_base - 0.22, p1[1]), F.p(p1[0], y_base + 0.34, p1[1]), F.p(p0[0], y_base + 0.34, p0[1])], C_RT_STONE_M, quad_uv('ashlar', 0, 1.0), F.d(math.cos(am), math.sin(am)))
            pi0, pi1 = (mu + (R - 0.18) * math.cos(a0), mv + (R - 0.18) * math.sin(a0)), (mu + (R - 0.18) * math.cos(a1), mv + (R - 0.18) * math.sin(a1))
            _wpoly(ATL, [F.p(p0[0], y_base + 0.34, p0[1]), F.p(p1[0], y_base + 0.34, p1[1]), F.p(pi1[0], y_base + 0.34, pi1[1]), F.p(pi0[0], y_base + 0.34, pi0[1])], C_RT_STONE_L, (0, 1, 0))

    if nangan:
        rn = R + 1.85
        pts_n = [(mu + rn * math.cos(2 * math.pi * j / 12 + math.pi / 12), mv + rn * math.sin(2 * math.pi * j / 12 + math.pi / 12)) for j in range(12)]
        keep_v = [not (twin_skip_fn and twin_skip_fn(p[0], p[1])) for p in pts_n]
        n_post = 8 if lod == 'high' else 6
        for j in range(12):
            if not keep_v[j]:
                continue
            pu, pv = pts_n[j]
            _rt_box(F, pu - 0.19, pu + 0.19, pv - 0.19, pv + 0.19, y_base - 0.22, y_base + 0.26, C_RT_STONE_D, topcol=C_RT_STONE_M)
            _rt_lathe(F, pu, pv, [(y_base + 0.26, 0.16), (y_base + 1.04, 0.145), (y_base + 1.18, 0.20), (y_base + 1.28, 0.14)], n_post, C_RT_STONE_L, smooth=False, cap_top=False)
            _rt_cone_cap(F, pu, pv, y_base + 1.28, y_base + 1.48, 0.14, n_post, C_RT_STATUE_L, smooth=True)
        for j in range(12):
            jn = (j + 1) % 12
            if not (keep_v[j] and keep_v[jn]):
                continue
            p0, p1 = pts_n[j], pts_n[jn]
            dx, dv_ = p1[0] - p0[0], p1[1] - p0[1]
            L = math.hypot(dx, dv_)
            if L < 0.6:
                continue
            ang_s = math.atan2(dv_, dx)
            Fs = _rt_local_frame(F, 0.5 * (p0[0] + p1[0]), 0.5 * (p0[1] + p1[1]), ang_s)
            hl = L * 0.5 - 0.19
            if hl > 0.12:
                _rt_box(Fs, -hl, hl, -0.14, 0.14, y_base - 0.20, y_base + 0.18, C_RT_STONE_M, 'ashlar', tile=2.0, topcol=C_RT_STONE_L, sides=(1, 1, 0, 0))
                _rt_box(Fs, -hl, hl, -0.075, 0.075, y_base + 0.80, y_base + 0.96, C_RT_STONE_L, bottom=True, sides=(1, 1, 0, 0))
                _rt_lathe(Fs, 0.0, 0.0, [(y_base + 0.18, 0.12), (y_base + 0.48, 0.10), (y_base + 0.80, 0.13)], n_post, C_RT_STATUE_M, smooth=False, cap_top=False)


def _rt_gokjang(F, arc_pts, dem_at, y_base_fn):
    """Curved stone-and-lime Gokjang protective wall with Palace_Giwa tile coping embracing mound rear."""
    n = len(arc_pts)
    if n < 3:
        return 0.0
    norms = []
    for i in range(n):
        pa = arc_pts[max(0, i - 1)]
        pb = arc_pts[min(n - 1, i + 1)]
        dx, dz = pb[0] - pa[0], pb[1] - pa[1]
        L = math.hypot(dx, dz) or 1.0
        nu, nv = -dz / L, dx / L
        if nu * arc_pts[i][0] + nv * arc_pts[i][1] < 0:
            nu, nv = -nu, -nv
        norms.append((nu, nv))

    H_stone = 0.78
    H_wall = 1.92
    t_st = 0.38
    t_wl = 0.30
    t_rf = 0.62
    H_rf = 0.42
    top_y = -1e9

    for i in range(n - 1):
        u0, v0 = arc_pts[i]
        u1, v1 = arc_pts[i + 1]
        nu0, nv0 = norms[i]
        nu1, nv1 = norms[i + 1]
        seg_L = math.hypot(u1 - u0, v1 - v0)
        if seg_L < 0.15:
            continue
        yb0 = y_base_fn(u0, v0)
        yb1 = y_base_fn(u1, v1)
        ys0 = _rt_clamp_y(min(yb0 - 0.60, dem_at(u0, v0) - 1.25))
        ys1 = _rt_clamp_y(min(yb1 - 0.60, dem_at(u1, v1) - 1.25))
        top_y = max(top_y, yb0 + H_wall + H_rf + 0.25, yb1 + H_wall + H_rf + 0.25)

        for sg in (1, -1):
            n_out = F.d(sg * (nu0 + nu1) * 0.5, sg * (nv0 + nv1) * 0.5)
            ATL.poly(
                [
                    F.p(u0 + sg * t_st * nu0, ys0, v0 + sg * t_st * nv0),
                    F.p(u1 + sg * t_st * nu1, ys1, v1 + sg * t_st * nv1),
                    F.p(u1 + sg * t_st * nu1, yb1 + H_stone, v1 + sg * t_st * nv1),
                    F.p(u0 + sg * t_st * nu0, yb0 + H_stone, v0 + sg * t_st * nv0),
                ],
                C_RT_STONE_M, quad_uv('ashlar', 0, seg_L / 3.0), n_out,
            )
            _wpoly(
                ATL,
                [
                    F.p(u0 + sg * t_st * nu0, yb0 + H_stone, v0 + sg * t_st * nv0),
                    F.p(u1 + sg * t_st * nu1, yb1 + H_stone, v1 + sg * t_st * nv1),
                    F.p(u1 + sg * t_wl * nu1, yb1 + H_stone, v1 + sg * t_wl * nv1),
                    F.p(u0 + sg * t_wl * nu0, yb0 + H_stone, v0 + sg * t_wl * nv0),
                ],
                C_RT_STONE_L, (0, 1, 0),
            )
            ATL.poly(
                [
                    F.p(u0 + sg * t_wl * nu0, yb0 + H_stone, v0 + sg * t_wl * nv0),
                    F.p(u1 + sg * t_wl * nu1, yb1 + H_stone, v1 + sg * t_wl * nv1),
                    F.p(u1 + sg * t_wl * nu1, yb1 + H_wall, v1 + sg * t_wl * nv1),
                    F.p(u0 + sg * t_wl * nu0, yb0 + H_wall, v0 + sg * t_wl * nv0),
                ],
                C_RT_GOK_LIME, quad_uv('plaster', 0, seg_L / 3.0), n_out,
            )
            _wpoly(
                ATL,
                [
                    F.p(u0 + sg * t_wl * nu0, yb0 + H_wall, v0 + sg * t_wl * nv0),
                    F.p(u1 + sg * t_wl * nu1, yb1 + H_wall, v1 + sg * t_wl * nv1),
                    F.p(u1 + sg * t_rf * nu1, yb1 + H_wall - 0.10, v1 + sg * t_rf * nv1),
                    F.p(u0 + sg * t_rf * nu0, yb0 + H_wall - 0.10, v0 + sg * t_rf * nv0),
                ],
                0x5a5e62, (0, -1, 0),
            )
            ATL.poly(
                [
                    F.p(u0 + sg * t_rf * nu0, yb0 + H_wall - 0.10, v0 + sg * t_rf * nv0),
                    F.p(u1 + sg * t_rf * nu1, yb1 + H_wall - 0.10, v1 + sg * t_rf * nv1),
                    F.p(u1 + sg * t_rf * nu1, yb1 + H_wall + 0.06, v1 + sg * t_rf * nv1),
                    F.p(u0 + sg * t_rf * nu0, yb0 + H_wall + 0.06, v0 + sg * t_rf * nv0),
                ],
                C_WHITE,
                [uvr('tileend', 0, 0), uvr('tileend', seg_L / 3.5, 0), uvr('tileend', seg_L / 3.5, 1), uvr('tileend', 0, 1)],
                n_out,
            )
            GIWA.poly(
                [
                    F.p(u0 + sg * t_rf * nu0, yb0 + H_wall + 0.06, v0 + sg * t_rf * nv0),
                    F.p(u1 + sg * t_rf * nu1, yb1 + H_wall + 0.06, v1 + sg * t_rf * nv1),
                    F.p(u1 + sg * 0.12 * nu1, yb1 + H_wall + H_rf, v1 + sg * 0.12 * nv1),
                    F.p(u0 + sg * 0.12 * nu0, yb0 + H_wall + H_rf, v0 + sg * 0.12 * nv0),
                ],
                lin(C_GIWA),
                [(0, 0), (seg_L / 1.3, 0), (seg_L / 1.3, 0.7), (0, 0.7)],
                (n_out[0] * 0.45, 1.0, n_out[2] * 0.45),
            )
            _wpoly(
                ATL,
                [
                    F.p(u0 + sg * 0.12 * nu0, yb0 + H_wall + H_rf, v0 + sg * 0.12 * nv0),
                    F.p(u1 + sg * 0.12 * nu1, yb1 + H_wall + H_rf, v1 + sg * 0.12 * nv1),
                    F.p(u1, yb1 + H_wall + H_rf + 0.22, v1),
                    F.p(u0, yb0 + H_wall + H_rf + 0.22, v0),
                ],
                C_RIDGE_W,
                (n_out[0] * 0.6, 0.8, n_out[2] * 0.6),
            )

    for idx_e, sg_t in ((0, -1), (n - 1, 1)):
        ue, ve = arc_pts[idx_e]
        ne_u, ne_v = norms[idx_e]
        pa = arc_pts[0 if idx_e == 0 else n - 2]
        pb = arc_pts[1 if idx_e == 0 else n - 1]
        tu, tv = pb[0] - pa[0], pb[1] - pa[1]
        L_t = math.hypot(tu, tv) or 1.0
        hint_e = F.d(sg_t * tu / L_t, sg_t * tv / L_t)
        yb = y_base_fn(ue, ve)
        ys = _rt_clamp_y(min(yb - 0.60, dem_at(ue, ve) - 1.25))
        ATL.poly(
            [
                F.p(ue - t_st * ne_u, ys, ve - t_st * ne_v),
                F.p(ue + t_st * ne_u, ys, ve + t_st * ne_v),
                F.p(ue + t_st * ne_u, yb + H_stone, ve + t_st * ne_v),
                F.p(ue - t_st * ne_u, yb + H_stone, ve - t_st * ne_v),
            ],
            C_RT_STONE_M, quad_uv('ashlar', 0, 0.4), hint_e,
        )
        ATL.poly(
            [
                F.p(ue - t_wl * ne_u, yb + H_stone, ve - t_wl * ne_v),
                F.p(ue + t_wl * ne_u, yb + H_stone, ve + t_wl * ne_v),
                F.p(ue + t_wl * ne_u, yb + H_wall, ve + t_wl * ne_v),
                F.p(ue - t_wl * ne_u, yb + H_wall, ve - t_wl * ne_v),
            ],
            C_RT_GOK_LIME, quad_uv('plaster', 0, 0.4), hint_e,
        )
        _wpoly(
            ATL,
            [
                F.p(ue - t_rf * ne_u, yb + H_wall + 0.06, ve - t_rf * ne_v),
                F.p(ue + t_rf * ne_u, yb + H_wall + 0.06, ve + t_rf * ne_v),
                F.p(ue, yb + H_wall + H_rf + 0.22, ve),
            ],
            C_RIDGE_W, hint_e,
        )
    return top_y


def _rt_terrace_deck(F, u0, u1, v0, v1, y_top, dem_at, front_drop_to=None, rear_open=False, stair_gap=0.0):
    """Granite-retained royal tomb terrace tier with turf deck, beveled coping, and guaranteed-below-top DEM skirts."""
    nu = max(3, int(round((u1 - u0) / 5.0)))
    nv = max(4, int(round((v1 - v0) / 5.5)))
    cb = 0.44

    u_t0 = u0 + cb
    v_t0, v_t1 = v0 + cb, v1 - cb
    for i in range(nu):
        ua = u_t0 + (u1 - u_t0) * i / nu
        ub = u_t0 + (u1 - u_t0) * (i + 1) / nu
        for j in range(nv):
            va = v_t0 + (v_t1 - v_t0) * j / nv
            vb = v_t0 + (v_t1 - v_t0) * (j + 1) / nv
            _wpoly(ATL, [F.p(ua, y_top, va), F.p(ub, y_top, va), F.p(ub, y_top, vb), F.p(ua, y_top, vb)], C_RT_TER_TURF, (0, 1, 0))

    # Explicit front corner coping blocks [u0..u_t0] x [v0..v_t0] and [v_t1..v1] -> zero T-junction overlap!
    for sv, va_c, vb_c in ((-1, v0, v_t0), (1, v_t1, v1)):
        ya_sk = _rt_clamp_y(min(y_top - 0.50, front_drop_to if front_drop_to is not None else y_top - 1.5, dem_at(u0, va_c) - 1.25))
        yb_sk = _rt_clamp_y(min(y_top - 0.50, front_drop_to if front_drop_to is not None else y_top - 1.5, dem_at(u0, vb_c) - 1.25))
        _wpoly(ATL, [F.p(u0, y_top + 0.12, va_c), F.p(u_t0, y_top + 0.12, va_c), F.p(u_t0, y_top + 0.12, vb_c), F.p(u0, y_top + 0.12, vb_c)], C_RT_STONE_L, (0, 1, 0))
        ATL.poly([F.p(u0, ya_sk, va_c), F.p(u0, yb_sk, vb_c), F.p(u0, y_top + 0.12, vb_c), F.p(u0, y_top + 0.12, va_c)], C_RT_STONE_M, quad_uv('ashlar', 0, (vb_c - va_c) / 3.6), F.d(-1, 0))
        vv_o = v0 if sv < 0 else v1
        y_sk_s = _rt_clamp_y(min(y_top - 0.50, dem_at(u0, vv_o) - 1.35))
        y_sk_e = _rt_clamp_y(min(y_top - 0.50, dem_at(u_t0, vv_o) - 1.35))
        ATL.poly([F.p(u0, y_sk_s, vv_o), F.p(u_t0, y_sk_e, vv_o), F.p(u_t0, y_top + 0.12, vv_o), F.p(u0, y_top + 0.12, vv_o)], C_RT_STONE_M, quad_uv('ashlar', 0, cb / 3.6), F.d(0, sv))

    spans_v = [(v_t0, -stair_gap), (stair_gap, v_t1)] if stair_gap > 0.1 else [(v_t0, v_t1)]
    for va, vb in spans_v:
        if vb - va < 0.25:
            continue
        n_seg = max(2, int(round((vb - va) / 4.5)))
        for k in range(n_seg):
            sa = va + (vb - va) * k / n_seg
            sb = va + (vb - va) * (k + 1) / n_seg
            ya_sk = _rt_clamp_y(min(y_top - 0.50, front_drop_to if front_drop_to is not None else y_top - 1.5, dem_at(u0, sa) - 1.25))
            yb_sk = _rt_clamp_y(min(y_top - 0.50, front_drop_to if front_drop_to is not None else y_top - 1.5, dem_at(u0, sb) - 1.25))
            _wpoly(ATL, [F.p(u0, y_top + 0.12, sa), F.p(u_t0, y_top + 0.12, sa), F.p(u_t0, y_top + 0.12, sb), F.p(u0, y_top + 0.12, sb)], C_RT_STONE_L, (0, 1, 0))
            _wpoly(ATL, [F.p(u_t0, y_top, sa), F.p(u_t0, y_top, sb), F.p(u_t0, y_top + 0.12, sb), F.p(u_t0, y_top + 0.12, sa)], C_RT_STONE_M, F.d(1, 0))
            ATL.poly([F.p(u0, ya_sk, sa), F.p(u0, yb_sk, sb), F.p(u0, y_top + 0.12, sb), F.p(u0, y_top + 0.12, sa)], C_RT_STONE_M, quad_uv('ashlar', 0, (sb - sa) / 3.6), F.d(-1, 0))
    if stair_gap > 0.1:
        # Raised 6 cm dressed stone threshold sill (>= 1.5 quant steps even on 648 m parks -> zero area & zero Z-fighting!)
        y_th = y_top + 0.06
        y_th_sk = _rt_clamp_y(min(y_top - 0.50, front_drop_to if front_drop_to is not None else y_top - 1.5, dem_at(u0, 0.0) - 1.25))
        _wpoly(ATL, [F.p(u0, y_th, -stair_gap), F.p(u_t0, y_th, -stair_gap), F.p(u_t0, y_th, stair_gap), F.p(u0, y_th, stair_gap)], C_RT_STONE_L, (0, 1, 0))
        _wpoly(ATL, [F.p(u_t0, y_top, -stair_gap), F.p(u_t0, y_top, stair_gap), F.p(u_t0, y_th, stair_gap), F.p(u_t0, y_th, -stair_gap)], C_RT_STONE_M, F.d(1, 0))
        ATL.poly([F.p(u0, y_th_sk, -stair_gap), F.p(u0, y_th_sk, stair_gap), F.p(u0, y_th, stair_gap), F.p(u0, y_th, -stair_gap)], C_RT_STONE_M, quad_uv('ashlar', 0, (2 * stair_gap) / 3.6), F.d(-1, 0))

    for sv, vv, v_in in ((-1, v0, v_t0), (1, v1, v_t1)):
        n_seg = max(2, int(round((u1 - u_t0) / 4.5)))
        for k in range(n_seg):
            ua = u_t0 + (u1 - u_t0) * k / n_seg
            ub = u_t0 + (u1 - u_t0) * (k + 1) / n_seg
            ya_sk = _rt_clamp_y(min(y_top - 0.50, dem_at(ua, vv) - 1.35))
            yb_sk = _rt_clamp_y(min(y_top - 0.50, dem_at(ub, vv) - 1.35))
            v_lo, v_hi = (vv, v_in) if vv < v_in else (v_in, vv)
            _wpoly(ATL, [F.p(ua, y_top + 0.12, v_lo), F.p(ub, y_top + 0.12, v_lo), F.p(ub, y_top + 0.12, v_hi), F.p(ua, y_top + 0.12, v_hi)], C_RT_STONE_L, (0, 1, 0))
            _wpoly(ATL, [F.p(ua, y_top, v_in), F.p(ub, y_top, v_in), F.p(ub, y_top + 0.12, v_in), F.p(ua, y_top + 0.12, v_in)], C_RT_STONE_M, F.d(0, -sv))
            ATL.poly([F.p(ua, ya_sk, vv), F.p(ub, yb_sk, vv), F.p(ub, y_top + 0.12, vv), F.p(ua, y_top + 0.12, vv)], C_RT_STONE_M, quad_uv('ashlar', 0, (ub - ua) / 3.6), F.d(0, sv))

    if not rear_open:
        n_seg = max(2, int(round((v1 - v0) / 5.0)))
        for k in range(n_seg):
            sa = v0 + (v1 - v0) * k / n_seg
            sb = v0 + (v1 - v0) * (k + 1) / n_seg
            ya_sk = _rt_clamp_y(min(y_top - 0.50, dem_at(u1, sa) - 1.25))
            yb_sk = _rt_clamp_y(min(y_top - 0.50, dem_at(u1, sb) - 1.25))
            ATL.poly([F.p(u1, ya_sk, sa), F.p(u1, yb_sk, sb), F.p(u1, y_top + 0.12, sb), F.p(u1, y_top + 0.12, sa)], C_RT_STONE_D, quad_uv('ashlar', 0, (sb - sa) / 3.6), F.d(1, 0))


def royal_neungchim(f, lod='high'):
    """Complete UNESCO Joseon Royal Tomb Neungchim Sanctuary: 3-tier terraces, Gokjang, Bongbun (single/twin/tandem),
    Byeongpungseok, Nanganseok, Hon-yuseok/Goseok, Seokyang, Seokho, Mangjuseok/Seho, Jangmyeongdeung (oct/sq + Night_Emissive),
    Muninseok, Muinseok, and Seokma."""
    F = Frame(f['x'], f['z'], f['a'])
    R = float(f.get('r', 8.5))
    Hm = float(f.get('h', 4.0))
    kind = f.get('kind', 'single')
    byeongpung = bool(f.get('byeongpung', True))
    nangan = bool(f.get('nangan', True))
    extra_statues = bool(f.get('extraStatues', False))
    lantern_shape = f.get('lantern', 'octagonal')
    steep = bool(f.get('steep', False))
    sc = float(f.get('scale', 1.0))
    sep = float(f.get('sep', 8.6))
    tandem_gap = float(f.get('tandemGap', 20.0))

    g_ctr = float(f.get('g', 0.0))
    dem_at = _rt_dem_sampler(f.get('demGrid'), g_ctr)

    if kind == 'twin':
        W_ter = sep + R + 7.2
        u_sang_front = -(R + 5.0)
        u_sang_back = R + 5.6
    elif kind == 'tandem':
        W_ter = R + 7.5
        u_sang_front = -(R + 4.9)
        u_sang_back = tandem_gap + R + 6.0
    else:
        W_ter = R + 7.5
        u_sang_front = -(R + 4.9)
        u_sang_back = R + 5.6

    u_jung_front = u_sang_front - (8.8 if extra_statues else 7.6)
    u_ha_front = u_jung_front - (9.2 if extra_statues else 8.0)
    W_jung = W_ter - 1.2
    W_ha = W_ter - 2.0

    # Precompute statue corridor coordinates so bottom-up DEM anchoring guarantees ZERO underground burial!
    v_stat = min(W_jung - 3.6, 5.4 if kind == 'twin' else 4.5)
    v_horse = v_stat + 2.25
    mun_us = [u_jung_front + 2.6, u_jung_front + 5.6] if extra_statues else [0.5 * (u_sang_front + u_jung_front) - 0.6]
    v_mstat = min(W_ha - 3.5, 5.6 if kind == 'twin' else 4.7)
    v_mhorse = v_mstat + 2.25
    mui_us = [u_ha_front + 2.6, u_ha_front + 5.8] if extra_statues else [0.5 * (u_jung_front + u_ha_front) - 0.4]

    dem_ha_max = max(
        dem_at(u, v)
        for u in [u_ha_front + 1.5, *mui_us, u_jung_front - 1.0]
        for v in (-v_mhorse, -v_mstat, 0.0, v_mstat, v_mhorse)
    )
    dem_jung_max = max(
        dem_at(u, v)
        for u in [u_jung_front + 1.5, *mun_us, u_sang_front - 2.2, u_sang_front - 3.5]
        for v in (-v_horse, -v_stat, 0.0, v_stat, v_horse)
    )
    drop_sj = 1.45 if steep else 0.70
    drop_jh = 1.55 if steep else 0.65
    y_ha = dem_ha_max + 0.22
    y_jung = max(y_ha + drop_jh, dem_jung_max + 0.22)
    y_sang = max(y_jung + drop_sj, dem_at(0.0, 0.0) + 0.28)
    y_ap = min(y_ha - 1.05, dem_at(u_ha_front - 3.2, 0.0))

    if kind == 'tandem':
        dem_hi_max = max(
            dem_at(tandem_gap + du, dv)
            for du in (-3.6, 0.0, 1.5)
            for dv in (-(R + 3.2), 0.0, R + 3.2)
        )
        y_sang_hi = max(y_sang + 1.45, dem_hi_max + 0.36)
    else:
        y_sang_hi = y_sang

    # 1. Three-Tier Granite Retaining Terraces (Sanggye / Junggye / Hagye) + Central Stairs (stair_gap > somaetdol outer edge!)
    u_mid_t = max(R + 4.65, tandem_gap * 0.486) if kind == 'tandem' else 0.0
    if kind == 'tandem':
        # u_mid_t >= R + 4.65 (12.15 m for R=7.5, tandemGap=25.0) -> stair bottom at 10.30 m gives 0.76 m clear of lower Nanganseok (9.54 m)!
        _rt_terrace_deck(F, u_mid_t, u_sang_back, -W_ter, W_ter, y_sang_hi, dem_at, front_drop_to=y_sang - 0.5, rear_open=False, stair_gap=1.98)
        _rt_stair_u(F, 0.0, 2.8, u_mid_t, u_mid_t - 1.85, y_sang_hi, y_sang, y_sang - 0.6, 5, somaet=True)
        _rt_terrace_deck(F, u_sang_front, u_mid_t, -W_ter, W_ter, y_sang, dem_at, front_drop_to=y_jung - 0.5, rear_open=True, stair_gap=1.98)
    else:
        _rt_terrace_deck(F, u_sang_front, u_sang_back, -W_ter, W_ter, y_sang, dem_at, front_drop_to=y_jung - 0.5, rear_open=False, stair_gap=1.98)

    n_st_sj = max(3, min(6, int(round((y_sang - y_jung) / 0.28))))
    _rt_stair_u(F, 0.0, 2.8, u_sang_front, u_sang_front - n_st_sj * 0.38, y_sang, y_jung, y_jung - 0.6, n_st_sj, somaet=True)

    _rt_terrace_deck(F, u_jung_front, u_sang_front, -W_jung, W_jung, y_jung, dem_at, front_drop_to=y_ha - 0.5, rear_open=True, stair_gap=1.98)
    n_st_jh = max(3, min(6, int(round((y_jung - y_ha) / 0.28))))
    _rt_stair_u(F, 0.0, 2.8, u_jung_front, u_jung_front - n_st_jh * 0.38, y_jung, y_ha, y_ha - 0.6, n_st_jh, somaet=True)

    _rt_terrace_deck(F, u_ha_front, u_jung_front, -W_ha, W_ha, y_ha, dem_at, front_drop_to=y_ap - 1.2, rear_open=True, stair_gap=2.18)
    n_st_ha = max(4, min(8, int(round(max(1.2, y_ha - y_ap) / 0.28))))
    _rt_stair_u(F, 0.0, 3.2, u_ha_front, u_ha_front - n_st_ha * 0.38, y_ha, y_ap, y_ap - 1.4, n_st_ha, somaet=True)

    # 2. Curved Stone-and-Lime Gokjang Wall with Palace_Giwa Tile Coping (clean >= 0.15 m clearance outside Seokho/Seokyang!)
    r_gok = (R + 0.4 if kind == 'tandem' else R) + 4.35
    n_arc = 26 if lod == 'high' else 18
    if kind == 'twin':
        arc_pts = []
        for i in range(n_arc // 2 + 1):
            ang = -math.pi * 0.60 + (math.pi * 0.60) * i / (n_arc // 2)
            arc_pts.append((r_gok * math.cos(ang), -sep + r_gok * math.sin(ang)))
        for k in range(1, 6):
            arc_pts.append((r_gok, -sep + (2 * sep) * k / 6.0))
        for i in range(n_arc // 2 + 1):
            ang = (math.pi * 0.60) * i / (n_arc // 2)
            arc_pts.append((r_gok * math.cos(ang), sep + r_gok * math.sin(ang)))
        y_gok_fn = lambda u, v: y_sang
    elif kind == 'tandem':
        arc_pts = []
        for k in range(5):
            arc_pts.append((-2.2 + (tandem_gap + 2.2) * k / 5.0, -r_gok))
        for i in range(n_arc + 1):
            ang = -math.pi * 0.5 + math.pi * i / n_arc
            arc_pts.append((tandem_gap + r_gok * math.cos(ang), r_gok * math.sin(ang)))
        for k in range(1, 6):
            arc_pts.append((tandem_gap - (tandem_gap + 2.2) * k / 5.0, r_gok))
        def y_gok_fn(u, v):
            if u <= u_mid_t - 1.5:
                return y_sang
            if u >= u_mid_t + 1.5:
                return y_sang_hi
            t = (u - (u_mid_t - 1.5)) / 3.0
            return y_sang * (1 - t) + y_sang_hi * t
    else:
        arc_pts = []
        for i in range(n_arc + 1):
            ang = -math.pi * 0.60 + (math.pi * 1.20) * i / n_arc
            arc_pts.append((r_gok * math.cos(ang), r_gok * math.sin(ang)))
        y_gok_fn = lambda u, v: y_sang

    top = _rt_gokjang(F, arc_pts, dem_at, y_gok_fn)

    # 3. Bongbun Mound(s) + 12-sided Byeongpungseok + 12-sided (or figure-8 connected) Nanganseok + Hon-yuseok
    if kind == 'twin':
        rn = R + 1.85
        _rt_bongbun_assembly(
            F, 0.0, -sep, R, Hm, y_sang, byeongpung, nangan, lod,
            twin_skip_fn=lambda u, v: math.hypot(u, v - sep) < rn - 0.35,
        )
        _rt_bongbun_assembly(
            F, 0.0, sep, R, Hm, y_sang, byeongpung, nangan, lod,
            twin_skip_fn=lambda u, v: math.hypot(u, v + sep) < rn - 0.35,
        )
        _rt_honyuseok(F, -(R + 3.25), -sep, y_sang, sc=sc, lod=lod)
        _rt_honyuseok(F, -(R + 3.25), sep, y_sang, sc=sc, lod=lod)
        top = max(top, y_sang + 1.2 + Hm)
        # Clean radial clearance (>= 0.15 m outside Nanganseok R+2.04 and inside Gokjang R+3.97)
        for sv in (-1, 1):
            _rt_seokho(F, 2.2, sv * (sep + R + 2.95), y_sang, face_da=sv * math.pi * 0.5, sc=sc, lod=lod)
            _rt_seokyang(F, -2.6, sv * (sep + R + 2.95), y_sang, face_da=sv * math.pi * 0.5, sc=sc, lod=lod)
            _rt_seokho(F, -(R + 3.4), sv * (sep + R + 2.1), y_sang, face_da=math.pi + sv * 0.35, sc=sc, lod=lod)
            _rt_seokyang(F, -(R + 3.4), sv * (sep - R * 0.52), y_sang, face_da=math.pi, sc=sc, lod=lod)
        add_coll(F, -R - 2, R + 2, -sep - R - 2, sep + R + 2, y_sang + 1.2 + Hm * 0.8)
        FAR.append(('b', f['x'], y_sang, f['z'], 2 * R, Hm + 1.2, 2 * (sep + R), -f['a']))
    elif kind == 'tandem':
        _rt_bongbun_assembly(F, 0.0, 0.0, R, Hm, y_sang, byeongpung, nangan, lod)
        _rt_honyuseok(F, -(R + 3.2), 0.0, y_sang, sc=sc, lod=lod)
        R_hi, H_hi = R + 0.4, Hm + 0.3
        _rt_bongbun_assembly(F, tandem_gap, 0.0, R_hi, H_hi, y_sang_hi, byeongpung, nangan, lod)
        _rt_honyuseok(F, tandem_gap - (R_hi + 3.25), 0.0, y_sang_hi, sc=sc, lod=lod)
        top = max(top, y_sang_hi + 1.2 + H_hi)
        for sv in (-1, 1):
            _rt_seokho(F, 1.5, sv * (R + 2.95), y_sang, face_da=sv * math.pi * 0.5, sc=sc, lod=lod)
            _rt_seokyang(F, -3.5, sv * (R + 2.95), y_sang, face_da=sv * math.pi * 0.5, sc=sc, lod=lod)
            _rt_seokho(F, tandem_gap + 1.5, sv * (R_hi + 2.95), y_sang_hi, face_da=sv * math.pi * 0.5, sc=sc, lod=lod)
            _rt_seokyang(F, tandem_gap - 3.6, sv * (R_hi + 2.95), y_sang_hi, face_da=sv * math.pi * 0.5, sc=sc, lod=lod)
        add_coll(F, -R - 2, tandem_gap + R_hi + 2, -R_hi - 2, R_hi + 2, y_sang_hi + 1.2 + H_hi * 0.8)
        FAR.append(('b', f['x'], y_sang, f['z'], tandem_gap + 2 * R_hi, H_hi + 2.5, 2 * R_hi, -f['a']))
    else:
        _rt_bongbun_assembly(F, 0.0, 0.0, R, Hm, y_sang, byeongpung, nangan, lod)
        _rt_honyuseok(F, -(R + 3.25), 0.0, y_sang, sc=sc, lod=lod)
        top = max(top, y_sang + 1.2 + Hm)
        for sv in (-1, 1):
            _rt_seokho(F, 2.2, sv * (R + 2.95), y_sang, face_da=sv * math.pi * 0.5, sc=sc, lod=lod)
            _rt_seokyang(F, -1.8, sv * (R + 2.95), y_sang, face_da=sv * math.pi * 0.5, sc=sc, lod=lod)
            _rt_seokho(F, -(R + 2.1), sv * (R + 2.15), y_sang, face_da=math.pi + sv * 0.45, sc=sc, lod=lod)
            _rt_seokyang(F, -(R + 3.6), sv * (R * 0.68), y_sang, face_da=math.pi, sc=sc, lod=lod)
        add_coll(F, -R - 2, R + 2, -R - 2, R + 2, y_sang + 1.2 + Hm * 0.8)
        FAR.append(('b', f['x'], y_sang, f['z'], 2 * R, Hm + 1.2, 2 * R, -f['a']))

    # 4. Twin Octagonal Mangjuseok Pillars with Lotus Capitals & Seho
    v_mang = W_ter - 2.35
    u_mang = u_sang_front + 2.2
    for sv in (-1, 1):
        _rt_mangjuseok(F, u_mang, sv * v_mang, y_sang, sc=sc, lod=lod, seho_side=-sv)

    # 5. Central Jangmyeongdeung Royal Stone Lantern (Octagonal or Square) with UNOBSTRUCTED golden Night_Emissive
    u_lan = u_sang_front - (n_st_sj * 0.38 + 1.45)
    _rt_jangmyeongdeung(F, u_lan, 0.0, y_jung, shape=lantern_shape, sc=sc, lod=lod)

    # 6. Muninseok (Civil Officials) + Seokma (Stone Horses) on Junggye
    for um in mun_us:
        for sv in (-1, 1):
            _rt_muninseok(F, um, sv * v_stat, y_jung, face_da=-sv * math.pi * 0.5, sc=sc, lod=lod)
            _rt_seokma(F, um, sv * v_horse, y_jung, face_da=-sv * math.pi * 0.5, sc=sc, lod=lod)

    # 7. Muinseok (Military Generals) + Seokma (Stone Horses) on Hagye
    for um in mui_us:
        for sv in (-1, 1):
            _rt_muinseok(F, um, sv * v_mstat, y_ha, face_da=-sv * math.pi * 0.5, sc=sc, lod=lod)
            _rt_seokma(F, um, sv * v_mhorse, y_ha, face_da=-sv * math.pi * 0.5, sc=sc, lod=lod)

    return top


def features(data, royal_tomb=False, tomb_lod='high'):
    """제단(altar), 홍살문(hongsal), 후원 연못(pond, pond_bandoji), 조선왕릉 능침/참도/비각 등 건물 외 시설."""
    top = 0
    ga = max([f.get('g', 0) for f in data.get('features', []) if f['t'] == 'altar'] or [0])
    for f in data.get('features', []):
        if f['t'] == 'pond':
            top = max(top, huwon_pond(f))
            continue
        if f['t'] == 'pond_bandoji':
            top = max(top, huwon_bandoji(f))
            continue
        if royal_tomb:
            if f['t'] == 'hongsal':
                top = max(top, royal_hongsal(f, lod=tomb_lod))
                continue
            if f['t'] == 'chamdo':
                top = max(top, royal_chamdo(f, lod=tomb_lod))
                continue
            if f['t'] == 'bigak':
                top = max(top, royal_bigak(f, lod=tomb_lod))
                continue
            if f['t'] == 'mound':
                top = max(top, royal_neungchim(f, lod=tomb_lod))
                continue
        F = Frame(f['x'], f['z'], f['a'])
        g = ga if f['t'] == 'altar' else f.get('g', 0)
        if f['t'] == 'altar':
            hs, h = f['s'] / 2, f['h']
            box(F, -hs, hs, -hs, hs, g - 0.6, g + h, C_STONE, 'ashlar', tile=3.0, topcol=lin(0xb59b6a))
            for k in range(3):  # 사방 3단 돌계단 (폭 2.4 m)
                y1 = g + h * (k + 1) / 4
                o = hs + 0.35 * (3 - k)
                for su, sv in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                    if sv: box(F, -1.2, 1.2, *sorted((sv * hs, sv * o)), g - 0.3, y1, C_STONE_D)
                    else: box(F, *sorted((su * hs, su * o)), -1.2, 1.2, g - 0.3, y1, C_STONE_D)
            add_coll(F, -hs, hs, -hs, hs, g + h)
            FAR.append(('b', f['x'], g, f['z'], f['s'], h, f['s'], -f['a']))
            top = max(top, g + h)
        elif f['t'] == 'mound':  # 왕릉 봉분: 잔디 반구 + 병풍석 띠 + 난간석 (위치, 크기 추정)
            R, Hm = f['r'], f['h']
            nseg, nring = 20, 5
            gr = lin(0x6f8a3c)
            ring = lambda k: [(R * math.cos(math.pi / 2 * k / nring) * math.cos(2 * math.pi * j / nseg), g + 1.0 + Hm * math.sin(math.pi / 2 * k / nring), R * math.cos(math.pi / 2 * k / nring) * math.sin(2 * math.pi * j / nseg)) for j in range(nseg)]
            rings = [ring(k) for k in range(nring + 1)]
            for k in range(nring):
                for j in range(nseg):
                    q = [rings[k][j], rings[k][(j + 1) % nseg], rings[k + 1][(j + 1) % nseg], rings[k + 1][j]]
                    q = [F.p(p[0], p[1], p[2]) for p in q]
                    mid = (sum(p[0] for p in q) / 4 - f['x'], 0.6, sum(p[2] for p in q) / 4 - f['z'])
                    ATL.poly(q, gr, None, mid, smooth=True)
            for j in range(nseg):  # 병풍석 (봉분 아래 1 m 돌 띠)
                a0, a1 = 2 * math.pi * j / nseg, 2 * math.pi * (j + 1) / nseg
                p0, p1 = (R * math.cos(a0), R * math.sin(a0)), (R * math.cos(a1), R * math.sin(a1))
                ATL.poly([F.p(p0[0], g - 0.6, p0[1]), F.p(p1[0], g - 0.6, p1[1]), F.p(p1[0], g + 1.0, p1[1]), F.p(p0[0], g + 1.0, p0[1])], C_STONE,
                         quad_uv('ashlar', 0, 2 * math.pi * R / nseg / 4.0), F.d(math.cos((a0 + a1) / 2), math.sin((a0 + a1) / 2)))
            for j in range(12):  # 난간석 기둥 (반지름 R + 2)
                a = 2 * math.pi * j / 12
                u, v = (R + 2) * math.cos(a), (R + 2) * math.sin(a)
                box(F, u - 0.15, u + 0.15, v - 0.15, v + 0.15, g - 0.3, g + 1.1, C_STONE_TOP)
            for sv in (1, -1):  # 문인석, 무인석 (앞쪽 좌우, 사각 기둥으로 단순화)
                for du in (5.0, 8.0):
                    box(F, -R - du - 0.35, -R - du + 0.35, sv * 4.5 - 0.3, sv * 4.5 + 0.3, g - 0.3, g + 2.4, C_STONE_D)
            add_coll(F, -R, R, -R, R, g + 1.0 + Hm * 0.7)
            FAR.append(('b', f['x'], g, f['z'], 2 * R, Hm + 1.0, 2 * R, -f['a']))
            top = max(top, g + 1 + Hm)
        elif f['t'] == 'hongsal':
            hw, H = f['w'] / 2, f['h']
            for su in (1, -1):
                column(F, su * hw, 0, g - 0.3, g + H, 0.17, C_COLUMN, n=8)
                box(F, su * hw - 0.3, su * hw + 0.3, -0.3, 0.3, g - 0.3, g + 0.35, C_BASE)  # 받침돌
                add_coll(F, su * hw - 0.2, su * hw + 0.2, -0.2, 0.2, g + H)
            yb = g + H - 1.55
            box(F, -hw - 0.35, hw + 0.35, -0.12, 0.12, yb, yb + 0.26, C_COLUMN)
            box(F, -hw, hw, -0.1, 0.1, yb + 0.95, yb + 1.12, C_COLUMN)
            n = 11
            for k in range(n):  # 붉은 살
                u = -hw + 0.3 + (2 * hw - 0.6) * k / (n - 1)
                box(F, u - 0.035, u + 0.035, -0.035, 0.035, yb + 0.26, yb + 1.45 + (0.12 if k % 2 == 0 else 0), C_COLUMN, top=False)
            # 가운데 태극 판 (빨강, 파랑 반원 대신 두 색 판)
            box(F, -0.3, 0, -0.13, 0.13, yb + 0.35, yb + 0.85, lin(0xb8302a))
            box(F, 0, 0.3, -0.13, 0.13, yb + 0.35, yb + 0.85, BLUE_V)
            top = max(top, g + H)
    return top


def walls(data, no_overlap=False):
    mounds = [f for f in data.get('features', []) if f.get('t') == 'mound'] if no_overlap else []
    for wl in data['walls']:
        if no_overlap and mounds:
            wpts = wl['pts']
            wcx = sum(p[0] for p in wpts) / len(wpts)
            wcz = sum(p[1] for p in wpts) / len(wpts)
            # Skip stray OSM Gokjang horseshoe walls that duplicate or cut through our new royal tomb sanctuaries
            if any(math.hypot(wcx - m['x'], wcz - m['z']) < 65.0 for m in mounds):
                continue
            if data.get('id') == 'seonjeongneung' and wcz < 50.0:
                continue
        city = wl['cls'] == 'city_wall'
        H = 4.2 if city else (data.get('wallH') or 2.9)
        T = 1.1 if city else 0.6
        ST = 1.5 if city else min(0.9, H * 0.35)
        CW = T / 2 + (0.45 if city else 0.32)
        pts = simplify3(wl['pts'], 0.45)
        # 직선 구간 병합 (충돌용)
        seg_start = 0
        for i in range(len(pts) - 1):
            (x0, z0, g0), (x1, z1, g1) = pts[i], pts[i + 1]
            L = math.hypot(x1 - x0, z1 - z0)
            if L < 0.3: continue
            a = math.atan2(z1 - z0, x1 - x0)
            F = Frame((x0 + x1) / 2, (z0 + z1) / 2, a)
            hl = L / 2 if no_overlap else (L / 2 + T * 0.25)
            # 지형 따라 기울어진 벽: 양끝 높이 다름 → 사각형 4점 직접
            def wp(u, y_rel, v):
                g = g0 + (g1 - g0) * (u + hl) / (2 * hl)
                yy = _rt_clamp_y(g + y_rel) if no_overlap else (g + y_rel)
                return F.p(u, yy, v)
            for sg in (1, -1):
                v = sg * T / 2
                ATL.poly([wp(-hl, -0.6, v), wp(hl, -0.6, v), wp(hl, ST, v), wp(-hl, ST, v)], C_STONE, quad_uv('ashlar', 0, 2 * hl / 4.0), F.d(0, sg))
                ATL.poly([wp(-hl, ST, v), wp(hl, ST, v), wp(hl, H - 0.45, v), wp(-hl, H - 0.45, v)], C_WALL_UP, quad_uv('plaster', 0, 2 * hl / 4.0), F.d(0, sg))
                # 기와 덮개
                q = [wp(-hl, H - 0.5, sg * CW), wp(hl, H - 0.5, sg * CW), wp(hl, H + 0.05, 0), wp(-hl, H + 0.05, 0)]
                GIWA.poly(q, lin(C_GIWA), [(0, 0), (L / 1.3, 0), (L / 1.3, 0.6), (0, 0.6)], (F.d(0, sg)[0] * 0.4, 1, F.d(0, sg)[2] * 0.4))
                tl = 2 * hl / 4.0
                ATL.poly([wp(-hl, H - 0.5, sg * CW), wp(hl, H - 0.5, sg * CW), wp(hl, H - 0.68, sg * CW), wp(-hl, H - 0.68, sg * CW)], C_WHITE, [uvr('tileend', 0, 1), uvr('tileend', tl, 1), uvr('tileend', tl, 0), uvr('tileend', 0, 0)], F.d(0, sg))
                ATL.poly([wp(-hl, H - 0.68, sg * CW), wp(hl, H - 0.68, sg * CW), wp(hl, H - 0.45, sg * T / 2), wp(-hl, H - 0.45, sg * T / 2)], lin(0x5a5e62), None, (0, -1, 0))
            ATL.poly([wp(-hl, H + 0.02, -0.2), wp(hl, H + 0.02, -0.2), wp(hl, H + 0.3, 0), wp(-hl, H + 0.3, 0)], C_RIDGE_W, None, F.d(0, -1))
            ATL.poly([wp(-hl, H + 0.02, 0.2), wp(hl, H + 0.02, 0.2), wp(hl, H + 0.3, 0), wp(-hl, H + 0.3, 0)], C_RIDGE_W, None, F.d(0, 1))
        # 충돌: 거의 곧은 구간끼리 묶음
        i0 = 0
        while i0 < len(pts) - 1:
            i1 = i0 + 1
            a0 = math.atan2(pts[i1][1] - pts[i0][1], pts[i1][0] - pts[i0][0])
            while i1 + 1 < len(pts):
                a1 = math.atan2(pts[i1 + 1][1] - pts[i1][1], pts[i1 + 1][0] - pts[i1][0])
                if abs((a1 - a0 + math.pi) % (2 * math.pi) - math.pi) > 0.12: break
                i1 += 1
            (x0, z0, _), (x1, z1, _) = pts[i0], pts[i1]
            L = math.hypot(x1 - x0, z1 - z0)
            if L > 0.5:
                F = Frame((x0 + x1) / 2, (z0 + z1) / 2, math.atan2(z1 - z0, x1 - x0))
                add_coll(F, -L / 2, L / 2, -T / 2, T / 2, max(p[2] for p in pts[i0:i1 + 1]) + H)
            i0 = i1


# ── 사찰, 사당, 고택 전각의 가까이 보는 디테일 (RICH) ───────────────────────────
# Temples, shrines and old houses share building() above with the palaces. The sites listed here are drawn by
# rich_building() instead: the same footprints, floor heights, ridge heights, colliders and far shapes, but with
# door leaves, plaster bays framed in timber, brackets, rafters, gables, ridges and stone platforms made as parts.
# How much is made depends on the hall: plan_levels() gives each hall level 1 to 3 so that the site stays
# under its triangle cap (largest halls first). Bay widths, member sizes and heights are estimates in proportion to the footprint.
# style: 'temple' painted (금단청), 'shrine' plain red and green (가칠단청, 뇌록), 'house' unpainted timber (백골집).
# cap = triangles of the file this replaced + 17,500.
RICH_SITES = {
    'munmyo': ('shrine', 28700), 'chilgung': ('shrine', 20800), 'jongmyo': ('shrine', 34100),
    'house-honggeonik': ('house', 18700), 'house-leejungu': ('house', 17900), 'unhyeongung': ('house', 25700),
    'bongeunsa': ('temple', 27700), 'temple-hwagyesa': ('temple', 18700), 'temple-doseonsa': ('temple', 20300),
    'temple-bongwonsa': ('temple', 23800), 'temple-jingwansa': ('temple', 23700), 'temple-mitasa': ('temple', 18300),
    'temple-cheongnyangsa': ('temple', 21700), 'temple-samcheonsa': ('temple', 22900), 'temple-jeonggaksa': ('temple', 18300),
    'temple-cheongaesa': ('temple', 18200), 'temple-gwaneumsa-gwanak': ('temple', 20000), 'temple-mitasa-gangseo': ('temple', 18900),
    'temple-yaksasa': ('temple', 17800), 'temple-bodeoksa': ('temple', 18800), 'temple-yeoraesa': ('temple', 18900),
    'temple-seollimsa': ('temple', 19500), 'temple-yeonhwasa': ('temple', 19300), 'temple-yaksusa': ('temple', 19700),
    'temple-gwaneumsa-eunpyeong': ('temple', 19800), 'temple-bongeunsa-eunpyeong': ('temple', 18500), 'temple-naewonsa': ('temple', 18500),
    'temple-yeongchwisa': ('temple', 18900), 'temple-baekhwasa': ('temple', 19800), 'temple-wontongsa': ('temple', 19500),
    'temple-seungnaksa': ('temple', 19200), 'temple-hangnimsa': ('temple', 19300), 'temple-songamsa': ('temple', 18800),
    'temple-doseonsa-nowon': ('temple', 18500),
}
# Ground heights (lowest, highest corner, metres from the site origin) of the halls as they stand in the published
# files. The terrain tiles were refined after those were made; without this table a rebuild would lift or drop these halls by up to 2.5 m.
SHIPPED_GROUND = {
    'bongeunsa': {
        '34f52a6f-fdc1-478c-bd4d-a383cf8aeba4': (0.43, 3.46), '99d6599b-b5ca-425e-bfb2-b3252ef06801': (3.93, 7.88),
        '0129155e-2b82-4b2c-b5f7-0fb402543cde': (-4.39, 1.35), '330895fc-b848-459c-bb09-4ccd0def9927': (-4.92, -2.57),
        '29af5b80-f788-4f71-9fcb-c04b1cf2f34c': (0.87, 8.59), '26c956c5-540f-45be-bcdc-c0e46916b615': (-2.05, 3.37),
        '7239f4c7-cb14-4493-a1db-736381bc167e': (1.13, 6.37), '2f9c5f35-e11e-49b6-a5da-a8ef5ab9190a': (9.89, 11.62),
        '34f6b61b-2028-4a66-9aad-915e9c9ebfb9': (10.57, 10.64), 'af2ee575-063c-4d48-adff-9ec1888ec5a1': (6.5, 10.3),
        '55661ab4-4a43-43f5-8356-ed0193697f0a': (10.61, 11.97), '8b4893be-e75c-4272-87bd-4fcd5063c2f4': (10.54, 11.58),
        '7758e7b5-b947-4777-9881-c44e8295bf37': (10.54, 10.7), 'aecb7ac3-46a0-4444-a125-10fca7847fde': (10.31, 10.54),
        'dd683ba5-30f7-46c5-8f80-98c5664d941d': (10.54, 10.54),
    },
    'house-honggeonik': {
        'chunk:-2,-3:749': (-0.06, 0.22),
    },
    'jongmyo': {
        '88c788c0-db8a-44fc-9830-96d4af99d678': (6.04, 6.7), 'f593397f-7c19-4942-9c11-6e7e2cbfd375': (6.93, 7.83),
        'a2568dd3-a0f2-42f5-bbac-ff349e8a5ffd': (-1.11, 1.96), '3016d5e5-ec68-4687-b986-44163ac5787d': (-1.0, -0.18),
        '04be38f5-b034-4488-96d0-a9906b07aa9c': (-1.0, -0.75),
    },
    'munmyo': {
        'b5ff3124-5a64-4487-9b48-80b816fb3635': (-3.11, -1.31),
    },
    'temple-baekhwasa': {
        'chunk:-6,-19:32': (-2.63, -2.17),
    },
    'temple-bodeoksa': {
        '72134f13-ea91-4a4d-b25a-30f8bb06800e': (-3.09, -0.61),
    },
    'temple-bongwonsa': {
        '8cdb26a4-2002-4208-b101-56ff45d0a274': (-5.2, 2.57), 'f83801f0-3327-4dbe-98e2-b78dbcf5ac69': (3.11, 4.86),
        '0c3b2758-8096-4c0b-80ac-7fa302e3e042': (-4.31, 0.13), 'aeec79c2-0351-4660-8b86-ffd527567380': (-7.57, -0.55),
        '75c777b1-862b-407b-b831-7a39be533637': (4.19, 7.86), 'e76546ee-3fff-4fbe-b0b4-b4d66fcce589': (7.49, 11.81),
    },
    'temple-cheongnyangsa': {
        'ce21149f-f5f8-44a0-b9c6-465f14b93306': (1.18, 1.3),
    },
    'temple-gwaneumsa-gwanak': {
        'chunk:-1,21:1': (3.0, 9.78), 'chunk:-1,21:2': (9.93, 11.05),
        'chunk:-1,21:3': (5.89, 9.11), 'chunk:-1,21:4': (6.33, 11.21),
        'chunk:-1,21:30': (7.01, 10.38), 'chunk:-1,21:33': (-0.54, 1.93),
        'chunk:-1,22:0': (1.42, 2.96), 'chunk:-1,22:1': (2.74, 5.49),
        'chunk:-1,22:2': (0.16, 2.1), 'chunk:-1,22:3': (0.59, 2.31),
    },
    'temple-hangnimsa': {
        'chunk:17,-26:6': (-2.49, -0.53),
    },
    'temple-jingwansa': {
        '3daa28af-5a51-4e7c-a4df-17ae5d4170dd': (12.46, 14.02), '0b10aceb-7b4b-49de-b73d-22db4c5eae5a': (4.63, 17.36),
    },
    'temple-samcheonsa': {
        'cf9465ab-9cfc-4abb-93e6-ca61edcc0014': (1.88, 6.25), '17e9b3d4-265f-484f-bc5c-cb35b3cedcd0': (1.93, 6.32),
    },
    'temple-songamsa': {
        '62f1c6b2-36a8-4d09-9342-0a1ebc8c4580': (-3.56, -0.48), 'chunk:19,-26:3': (1.97, 4.13),
        'chunk:19,-26:4': (-0.83, 0.97), 'chunk:19,-26:5': (1.82, 3.38),
        'chunk:19,-26:8': (0.37, 3.49),
    },
    'temple-wontongsa': {
        'chunk:5,-26:2': (-8.4, -5.71),
    },
    'temple-yaksasa': {
        'chunk:-31,-4:0': (-2.22, -0.66), 'chunk:-31,-4:1': (-2.04, -0.37),
    },
    'temple-yaksusa': {
        '956ccf5f-5f1a-4135-992e-4b52996b6eb3': (3.09, 11.06), '1314d7af-fb04-423f-8ec6-30737d75d360': (-15.52, -8.71),
    },
    'temple-yeongchwisa': {
        'chunk:0,-14:3': (-12.03, -8.46), 'chunk:0,-14:4': (-8.2, -5.69),
    },
    'temple-yeoraesa': {
        'chunk:1,-10:9': (-6.22, -1.77),
    },
    'unhyeongung': {
        '8e88aae9-0acd-4123-9ce6-ee23e3ba797a': (-0.46, -0.19),
    },
}
# The same for walls: kept points (index in the wall, ground height) of every wall of the site.
SHIPPED_WALLS = {
    'jongmyo': [
        [(0, -3.25), (1, -3.71), (2, -2.61), (4, -1.89), (6, -1.79), (7, -0.93), (8, -0.79), (9, -1.04), (11, -1.68), (14, -1.86), (15, -1.57), (16, 0.1), (17, 0.63), (21, 1.35),
         (25, 1.31), (29, 1.2), (32, 1.24), (36, 1.17), (39, 0.95), (41, 0.67), (42, 1.99), (43, 2.06), (48, 0.56), (53, 2.56), (58, 7.82), (59, 6.47), (60, 6.04), (62, 6.86),
         (65, 6.37), (66, 6.08), (68, 6.47), (69, 6.19), (72, 5.26), (75, 7.72), (76, 6.54), (77, 6.69), (79, 7.26), (81, 8.04), (84, 8.04), (86, 9.46), (88, 8.29), (89, 8.96)],
        [(0, 6.04), (4, 6.04), (5, 6.19), (7, 9.71), (8, 8.96), (9, 7.75), (14, 7.75), (18, 7.97), (19, 9.93), (20, 10.71)],
        [(0, 8.96), (1, 8.29), (3, 9.46), (5, 8.04), (8, 8.04), (10, 7.26), (12, 6.69), (13, 6.54), (14, 7.72), (17, 5.26), (20, 6.19), (21, 6.47), (23, 6.08), (24, 6.37),
         (27, 6.86), (29, 6.04), (30, 6.47), (31, 7.82), (36, 2.56), (41, 0.56), (46, 2.06), (47, 1.99), (48, 0.67), (50, 0.95), (54, 1.2), (57, 1.24), (61, 1.17), (64, 1.31),
         (68, 1.35), (72, 0.63), (73, 0.1), (74, -1.57), (75, -1.86), (78, -1.68), (80, -1.04), (81, -0.79), (82, -0.93), (83, -1.79), (85, -1.89), (87, -2.61), (88, -3.71), (89, -3.25)],
        [(0, 6.22), (3, 6.26), (6, 6.08), (7, 6.04), (11, 6.04), (14, 6.04), (16, 7.22), (17, 6.26), (21, 6.15), (25, 6.15), (26, 6.15), (30, 6.26), (34, 6.04), (35, 6.04)],
        [(0, 6.12), (1, 7.11), (2, 6.44), (6, 6.04), (8, 7.65), (9, 7.4), (10, 6.04), (11, 6.12), (13, 6.19), (14, 6.22), (16, 5.72), (17, 4.58), (19, 3.98), (20, 4.12),
         (25, 4.23), (26, 4.26), (30, 4.41), (31, 4.44), (35, 4.55), (39, 4.44), (42, 4.23)],
        [(0, 0.42), (4, 0.99), (7, -0.58), (8, -0.36), (9, 0.38), (10, 1.52), (12, 2.45), (16, 1.7), (17, 1.77), (20, 4.87), (23, 7.01), (24, 7.82), (25, 8.07), (26, 7.36),
         (27, 8.18), (28, 7.22), (30, 7.79), (34, 7.86), (36, 6.04), (39, 7.04), (40, 5.58), (42, 6.12), (43, 4.98), (44, 4.84), (47, 6.15), (48, 6.04), (50, 5.62), (51, 5.3),
         (53, 4.51), (56, 0.92), (58, 1.77), (59, 2.27), (61, 1.1), (62, 0.6), (63, 0.46), (66, 2.06), (67, 0.6), (68, 0.42)],
        [(0, 7.47), (1, 6.04), (6, 6.04), (7, 6.19), (9, 9.75), (10, 8.75), (11, 7.75), (16, 7.75), (20, 7.97), (21, 9.96), (22, 10.71)],
        [(0, 8.96), (1, 8.29), (3, 9.43), (5, 8.04), (8, 8.04), (10, 7.22), (11, 7.08), (12, 6.65), (13, 6.61), (14, 7.75), (17, 5.26), (20, 6.22), (21, 6.47), (23, 6.08),
         (24, 6.44), (27, 6.83), (29, 6.04), (31, 7.72), (36, 2.45), (39, 0.88), (41, 0.56), (46, 2.13), (47, 1.77), (48, 0.42), (50, 0.95), (54, 1.24), (57, 1.24), (61, 1.2),
         (64, 1.35), (68, 1.35), (71, 0.38), (72, 0.74), (74, -1.68), (78, -1.68), (80, -1.11), (81, -0.5), (82, -1.32), (83, -1.79), (84, -1.89), (86, -1.89), (87, -3.03), (88, -3.53),
         (89, -2.71), (90, -1.86), (91, -3.03), (92, -3.35), (93, -3.42), (94, -2.82), (95, -1.75), (96, -1.64), (101, -0.65), (102, -0.5), (104, -0.58), (105, -1.47), (107, -1.32), (109, -1.18),
         (111, -1.15), (114, -0.93), (118, -0.79), (119, -0.83), (121, -1.04), (123, -0.01), (126, -0.93), (130, -0.97), (132, -0.26), (134, -0.76), (137, 0.56), (142, -0.54), (147, -0.5), (148, -0.19),
         (151, 1.13), (154, 4.02), (155, 4.62), (159, 4.09), (163, 2.52), (165, 4.69), (169, 4.09), (172, 4.09), (174, 4.91), (175, 6.15), (176, 6.12), (177, 6.08), (179, 6.04), (180, 6.04),
         (182, 7.47)],
        [(0, 1.77), (3, 0.49), (6, 2.27), (8, 0.38), (9, 0.38), (13, 1.2), (14, -0.26), (16, -0.5), (18, 1.42), (20, 2.31), (24, 1.67), (25, 1.74), (26, 2.16), (29, 5.48),
         (32, 7.58), (33, 8.07), (34, 7.36), (35, 8.15), (36, 7.29), (37, 7.47), (42, 7.86), (44, 6.04), (47, 7.29), (48, 5.48), (50, 6.44), (51, 4.98), (52, 5.01), (53, 4.44),
         (54, 3.34)],
        [(0, 0.46), (4, 0.35), (5, 0.35), (7, 0.38), (8, 0.42), (10, 0.42), (12, 0.46), (13, 0.46), (14, 0.46), (15, 0.46), (16, 0.46)],
        [(0, 0.46), (1, 0.46), (2, 0.46), (5, 0.35), (6, 0.35), (9, 0.42), (10, 0.42), (13, 0.46), (14, 0.46)],
        [(0, 4.05), (4, 4.34), (7, 4.69), (9, 2.48), (13, 4.05), (17, 4.62), (18, 4.05), (21, 1.13), (24, -0.15), (25, -0.5), (30, -0.54), (35, 0.56), (38, -0.76), (40, -0.36),
         (42, -1.0), (47, -0.93), (50, -0.01), (51, -1.11), (53, -0.83), (54, -0.79), (58, -0.93), (59, -0.93), (61, -1.15), (64, -1.18), (66, -1.32), (68, -0.9), (70, -0.47), (71, -0.61),
         (76, -1.86), (77, -1.47), (78, -2.68), (80, -3.53)],
        [(0, -3.53), (2, -2.68), (3, -1.47), (4, -1.86), (9, -0.61), (10, -0.47), (12, -0.9), (14, -1.32), (16, -1.18), (19, -1.15), (21, -0.93), (22, -0.93), (26, -0.79), (27, -0.83),
         (29, -1.08), (30, -0.04), (33, -0.93), (38, -0.97), (40, -0.33), (42, -0.76), (45, 0.56), (50, -0.54), (55, -0.5), (56, -0.19), (59, 1.1), (60, 1.74), (61, 3.27), (63, 4.62),
         (67, 4.02), (71, 2.52), (73, 4.62), (75, 4.84), (77, 4.09), (80, 4.05), (84, 6.12), (85, 6.08), (87, 6.04), (88, 6.04), (89, 6.44), (90, 7.82), (91, 6.04), (92, 6.04)],
    ],
}
# East and west side halls of the Confucian shrine and the long shrine halls are gabled (맞배), not hip and gable.
RICH_ROOF = {('munmyo', '동무'): 'matbae', ('munmyo', '서무'): 'matbae', ('munmyo', '동재'): 'matbae', ('munmyo', '서재'): 'matbae',
             ('jongmyo', '영녕전'): 'matbae', ('jongmyo', '칠사당'): 'matbae', ('jongmyo', '향대청'): 'matbae'}
# Name boards, written right to left as on the originals. Only names that are certain.
RICH_BOARD = {'대성전': '大成殿', '명륜당': '明倫堂', '대웅전': '大雄殿', '극락전': '極樂殿', '명부전': '冥府殿', '칠성각': '七星閣', '미륵전': '彌勒殿',
              '봉은사 판전': '板殿', '봉은사 미륵전': '彌勒殿', '봉은사 지장전': '地藏殿', '봉은사 북극보전': '北極寶殿', '봉은사 영각': '影閣'}
RICH_PAL = {
    'temple': dict(col=0x7f3427, frame=0x6f2f24, bar=0x4d7a64, panel=0x7f3b2c, paper=0xe9e1cc, wall=0xf2ead9, rail=0x6c2c22, beam='band', beamc=0xffffff,
                   arm=(0x4b8069, 0x3d5f8c, 0x5c9077), tip=0xb9533a, back=0x41695a, rafter=0x477a63, raftend=0xd9cda6, board=0x9d4a36, gable=0xb0503a, barge=0x6a2c22, brick=False),
    'shrine': dict(col=0x7c2f24, frame=0x6d2c22, bar=0x6d2c22, panel=0x79352a, paper=0xe6dcc4, wall=0xe2d8c0, rail=0x6c2c22, beam='white', beamc=0x4c7762,
                   arm=(0x4c7762, 0x4c7762, 0x567f6b), tip=0x8c4030, back=0xd8ceb4, rafter=0x4c7762, raftend=0x86a08a, board=0xcabfa2, gable=0xa04a38, barge=0x6a2c22, brick=True),
    'house': dict(col=0x75614e, frame=0x635141, bar=0x635141, panel=0x7a6653, paper=0xebe3d0, wall=0xe6ddcb, rail=0x6b5340, beam='plainband', beamc=0xb3a18a,
                  arm=(0x86694e, 0x86694e, 0x86694e), tip=0x7d6148, back=0xe2d9c6, rafter=0x846850, raftend=0xa88e70, board=0xd9ceb8, gable=0x8a6e54, barge=0x6b5340, brick=False),
}
C_TILE_D, C_TILE_M, C_TILE_L = 0x474c51, 0x5b6066, 0x6d7277
RICH = {}          # style, palette, ground sampler and current level while a RICH site is built


class RoofShape:
    """Surface of roof() as a function, so that rafters, brackets and wall heads can meet its underside."""

    def __init__(s, W, D, ye, yr, kind, thick=.32):
        s.W, s.D, s.ye, s.yr, s.kind, s.H, s.thick = W, D, ye, yr, kind, yr - ye, thick
        s.lift = min(1.6, .045 * W + .15) if kind != 'matbae' else .12
        s.bowL, s.bowS = (.02 * W, .02 * D) if kind != 'matbae' else (0, 0)
        s.tg, s.xg = {'paljak': (.58, max(.8, W / 2 - D * .35)), 'ujingak': (1.0, max(.4, W / 2 - D * .45)), 'pyramid': (1.0, 0.0)}.get(kind, (0.0, W / 2))
        s.zg = D / 2 * (1 - s.tg)

    def y(s, q, t, lifted=True):
        return s.ye + s.H * g_prof(t) + (s.lift * abs(q) ** 2.6 * max(0, 1 - t / (s.tg or 1)) ** 2 if lifted else 0)

    def long(s, q, t, sg=1):
        if s.tg == 0: return q * s.W / 2, s.y(q, t), sg * s.D / 2 * (1 - t)
        if t > s.tg: return q * s.xg, s.y(q, t, False), sg * s.zg * (1 - (t - s.tg) / (1 - s.tg))
        k = t / s.tg; ev = s.D / 2 - s.bowL * (1 - q * q)
        return q * (s.W / 2 + (s.xg - s.W / 2) * k), s.y(q, t), sg * (ev + (s.zg - ev) * k)

    def short(s, q, t, sg=1):
        k = t / s.tg; eu = s.W / 2 - s.bowS * (1 - q * q)
        return sg * (eu + (s.xg - eu) * k), s.y(q, t), q * (s.D / 2 + (s.zg - s.D / 2) * k)

    def at(s, u, v, side):
        """Height of the tiles above a point, on the long ('l') or short ('s') slope."""
        a, b = (abs(u), abs(v)) if side == 'l' else (abs(v), abs(u))
        A, B, bow, i = (s.W / 2, s.D / 2, s.bowL, s.xg) if side == 'l' else (s.D / 2, s.W / 2, s.bowS, s.zg)
        if s.tg == 0: return s.y(min(1, a / A), max(0, 1 - b / B))
        o = s.zg if side == 'l' else s.xg
        q = min(1, a / A); k = 0
        for _ in range(6):
            e = B - bow * (1 - q * q); k = (e - b) / max(1e-6, e - o); q = min(1, a / max(.05, A + (i - A) * k))
        if k > 1 and side == 'l': return s.y(q, min(1, s.tg + (1 - s.tg) * (1 - b / max(.05, s.zg))), False)
        return s.y(q, max(0, min(1, k)) * s.tg)

    def under(s, u, v, side):
        return s.at(u, v, side) - s.thick

    def eave(s, a, side):
        """Distance of the eave line from the middle, at the place a along it."""
        A, B, bow = (s.W / 2, s.D / 2, s.bowL) if side == 'l' else (s.D / 2, s.W / 2, s.bowS)
        q = min(1, abs(a) / A)
        return B - bow * (1 - q * q)


class Side:
    """One wall of a hall: a runs along it (left to right for someone looking at it), n points out from the column line."""

    def __init__(s, r_x, r_z, ang, which, Wc, Dc):
        s.which, s.kind = which, 'l' if which in ('front', 'back') else 's'
        s.half, off = (Wc / 2, Dc / 2) if s.kind == 'l' else (Dc / 2, Wc / 2)
        a = ang + {'front': 0, 'back': math.pi, 'right': -math.pi / 2, 'left': math.pi / 2}[which]
        s.off = off
        s.F = Frame(r_x - math.sin(a) * off, r_z + math.cos(a) * off, a)

    def uv(s, a, n):                                 # place in the hall's own axes, for RoofShape
        return (a, s.off + n) if s.kind == 'l' else (s.off + n, a)


def rq(F, u0, u1, y0, y1, v, col, reg=None, ru=(0, 1), rv=(0, 1), acc=None):
    """Upright rectangle facing out (+v)."""
    if u1 - u0 < .01 or y1 - y0 < .01: return
    uvs = [uvr(reg, ru[0], rv[0]), uvr(reg, ru[1], rv[0]), uvr(reg, ru[1], rv[1]), uvr(reg, ru[0], rv[1])] if reg else None
    (acc or ATL).poly([F.p(u0, y0, v), F.p(u1, y0, v), F.p(u1, y1, v), F.p(u0, y1, v)], col, uvs, F.d(0, 1))


def beam(F, u0, u1, y0, y1, v0, v1, col, top=False, bot=False, ends=False, reg='white', tile=0):
    box(F, u0, u1, v0, v1, y0, y1, col, reg, top=top, sides=(1, 0, ends, ends), bottom=bot, tile=tile, topreg='white')


def extrude(F, prof, w0, w1, col, axis='v', acc=None, caps=True, colside=None):
    """Solid with a closed outline: (u, y) points swept from v=w0 to w1, or (v, y) points swept along u."""
    P = (lambda a, y, w: F.p(a, y, w)) if axis == 'v' else (lambda a, y, w: F.p(w, y, a))
    D = (lambda da, dw: F.d(da, dw)) if axis == 'v' else (lambda da, dw: F.d(dw, da))
    n = len(prof); area = sum(prof[i][0] * prof[(i + 1) % n][1] - prof[(i + 1) % n][0] * prof[i][1] for i in range(n))
    A = acc or ATL
    if caps:
        for w, s in ((w0, -1), (w1, 1)): A.poly([P(a, y, w) for a, y in prof], col, None, D(0, s))
    for i in range(n):
        (a0, b0), (a1, b1) = prof[i], prof[(i + 1) % n]
        na, ny = (b1 - b0, a0 - a1) if area > 0 else (b0 - b1, a1 - a0)
        d = D(na, 0)
        A.poly([P(a0, b0, w0), P(a1, b1, w0), P(a1, b1, w1), P(a0, b0, w1)], colside or col, None, (d[0], ny, d[2]))


def coursed(F, u0, u1, v0, v1, y0, y1, col, step=.9, tile=4.0, sides=(1, 1, 1, 1)):
    """Ashlar faces with the painted courses kept at their real height (two courses to 0.9 m), counted from the top."""
    for a, b, w, n, on in (((u0, v1), (u1, v1), u1 - u0, (0, 1), sides[0]), ((u1, v0), (u0, v0), u1 - u0, (0, -1), sides[1]),
                           ((u1, v1), (u1, v0), v1 - v0, (1, 0), sides[2]), ((u0, v0), (u0, v1), v1 - v0, (-1, 0), sides[3])):
        if not on or w < .02: continue
        top, k = y1, 0
        while top > y0 + .01:
            lo = max(y0, top - step); o = .37 * (k % 3); vb = 1 - (top - lo) / step
            ATL.poly([F.p(a[0], lo, a[1]), F.p(b[0], lo, b[1]), F.p(b[0], top, b[1]), F.p(a[0], top, a[1])], col,
                     [uvr('ashlar', o, vb), uvr('ashlar', o + w / tile, vb), uvr('ashlar', o + w / tile, 1), uvr('ashlar', o, 1)], F.d(*n))
            top, k = lo, k + 1


def paving(F, u0, u1, v0, v1, y, col, w=.95):
    n = max(1, round((v1 - v0) / w))
    for i in range(n):
        a, b = v0 + (v1 - v0) * i / n, v0 + (v1 - v0) * (i + 1) / n
        o = .29 * (i % 4)
        ATL.poly([F.p(u0, y, b), F.p(u1, y, b), F.p(u1, y, a), F.p(u0, y, a)], col,
                 [uvr('ashlar', o, 0), uvr('ashlar', o + (u1 - u0) / 4, 0), uvr('ashlar', o + (u1 - u0) / 4, 1), uvr('ashlar', o, 1)], (0, 1, 0))


def platform(F, hu, v0, v1, y0, y1, lv, hole=None, col=C_STONE):
    """Stone platform: coursed sides, a coping slab standing 6 cm proud, paved margin round the hall (hole = hall half width, back, front)."""
    cop = min(.2, (y1 - y0) * .4)
    coursed(F, -hu, hu, v0, v1, y0, y1 - cop, col)
    box(F, -hu - .06, hu + .06, v0 - .06, v1 + .06, y1 - cop, y1, C_STONE_TOP, 'ashlar', top=False, bottom=lv > 1, tile=4)
    cu, c0, c1 = hu + .06, v0 - .06, v1 + .06
    if hole:
        a, b0, b1 = hole
        for q in ((-cu, cu, b1, c1), (-cu, cu, c0, b0), (-cu, -a, b0, b1), (a, cu, b0, b1)): paving(F, *q, y1, C_STONE_TOP)
    else: paving(F, -cu, cu, c0, c1, y1, C_STONE_TOP)


def flight(F, u, w, v, y_top, foot, y_skirt, lv, most=14):
    """Steps down from (v, y_top) along +v with a sloping side stone each side. foot(v) gives the ground there."""
    g = foot(v + .6)
    for _ in range(3):
        rise = y_top - g
        n = min(most, max(1, math.ceil(rise / .2)))
        g = foot(v + n * .3)
    rise = y_top - g
    if rise < .12 or rise / most > .3: return
    n = min(most, max(1, math.ceil(rise / (.2 if lv > 1 else .25) - .05))); h = rise / n; t = .3
    lo = max(y_skirt, g - .5)
    for i in range(1, n):
        a = v + (i - 1) * t; y = y_top - i * h
        box(F, u - w, u + w, a, a + t, y - h if i < n - 1 else lo, y, C_STONE_D if i % 2 else 0xaaa396, top=True, sides=(1, 0, 0, 0), topcol=0xcdc6b8)
    if n < 2: return
    e = v + (n - 1) * t; s = .26
    prof = [(v, lo), (e + .25, lo), (e + .25, y_top - (n - 1) * h + .02), (v + .02, y_top + .02), (v, y_top + .02)]
    for q in (u - w - s, u + w): extrude(F, prof, q, q + s, 0xc4bdaf, axis='u')


def door_leaf(S, x0, x1, y0, y1, lv, pal, glow):
    F, w, h = S, x1 - x0, y1 - y0
    st = min(.09, w * .12); ph = min(.62, h * .24)            # stile, height of the lower panel
    py0, py1, a, b = y0 + ph + .1, y1 - .1, x0 + st, x1 - st
    acc = GLOW if glow else ATL
    if lv >= 3:
        for u0, u1, s in ((x0, a, (0, 1)), (b, x1, (1, 0))): box(F, u0, u1, -.1, -.03, y0, y1, pal['frame'], top=False, sides=(1, 0, s[1] and u0 == x0, s[0] and u1 == x1))
        for p, q in ((y0, y0 + .1), (y0 + ph, py0), (py1, y1)): box(F, a, b, -.1, -.03, p, q, pal['frame'], top=q < y1, sides=(1, 0, 0, 0))
        rq(F, a, b, y0 + .1, y0 + ph, -.075, pal['panel']); rq(F, a, b, py0, py1, -.09, pal['paper'], acc=acc)
        z, m = -.055, .011
        nv = max(4, round((b - a) / .085))
    else:
        rq(F, x0 + .012, x1 - .012, y0, y1, -.09, pal['frame']); rq(F, a, b, y0 + .1, y0 + ph, -.07, pal['panel']); rq(F, a, b, py0, py1, -.07, pal['paper'], acc=acc)
        z, m = -.045, .015
        nv = max(3, round((b - a) / .13))
    for i in range(1, nv): c = a + (b - a) * i / nv; rq(F, c - m, c + m, py0, py1, z, pal['bar'])
    H = py1 - py0
    for g in ((.14, .5, .86) if lv < 3 else (.1, .13, .16, .47, .5, .53, .84, .87, .9)):
        c = py0 + H * g; rq(F, a, b, c - m, c + m, z + .004, pal['bar'])


def door_bay(S, a, b, y0, y1, lv, pal, glow, transom=True):
    """Doors of one bay between the column faces a and b: sill, head, jambs, two or four leaves, lattice light above."""
    F, w = S.F, b - a
    if w < .5: return wall_bay(S, a, b, y0, y1, lv, pal)
    h = y1 - y0
    yh = y0 + min(h - .14, max(2.25, h * .7))
    beam(F, a, b, y0 - .02, y0 + .16, -.12, .05, pal['frame'], top=True)
    beam(F, a, b, yh, yh + .15, -.12, .05, pal['frame'], bot=lv > 1, top=lv > 1 and y1 - yh > .5)
    j = .11
    for u, s in ((a, (0, 0, 1, 0)), (b - j, (0, 0, 0, 1))): box(F, u, u + j, -.12, .02, y0 + .16, yh, pal['frame'], top=False, sides=(1, 0, s[2], s[3]))
    n = 4 if w > 2.9 else 3 if w > 2.3 else 2 if w > .95 else 1
    x0, lw = a + j, (w - 2 * j) / n
    if lv == 1 and pal['beam'] != 'plainband':
        rq(F, x0, b - j, y0 + .16, yh + .12, -.08, C_WHITE, 'doors', ru=(0, n / 4), rv=(.03, .97))
    elif lv == 1:
        rq(F, x0, b - j, y0 + .16, yh + .12, -.09, pal['frame'])
        for i in range(n): rq(F, x0 + i * lw + .09, x0 + (i + 1) * lw - .09, y0 + .75, yh - .1, -.06, pal['paper'], acc=GLOW if glow else None)
        for i in range(n):
            for k in (1, 2): c = x0 + i * lw + .09 + (lw - .18) * k / 3; rq(F, c - .015, c + .015, y0 + .75, yh - .1, -.035, pal['bar'])
    else:
        for i in range(n): door_leaf(F, x0 + i * lw, x0 + (i + 1) * lw, y0 + .16, yh, lv, pal, glow)
    if lv > 1: rq(F, x0, b - j, y0 + .16, yh, -.115, 0x2a1d18)            # no light through the joints between the leaves
    top = yh + .15
    if .01 < y1 - top <= .3: rq(F, a, b, top - .01, y1, -.05, pal['frame'])
    if y1 - top > .3:                                # 교창: lattice light between the head and the tie beam
        rq(F, a, b, top - .06, y1, -.09, pal['paper'] if transom else pal['wall'], acc=GLOW if glow and transom else None)
        if transom:
            hh = y1 - top; k = max(3, round(w / (hh * .55))) if lv < 3 else max(5, round(w / (hh * .33)))
            m, sp = .016 if lv > 2 else .02, w / k
            for i in range(-int(hh / sp) - 1, k + 1):            # slanted bars both ways (빗살), clipped to the light
                c = a + sp * (i + .5)
                for s in ((1, -1) if lv > 1 else (0,)):
                    x0, x1 = (c, c + hh) if s else (c, c)         # u at the foot and at the head, before the mirror
                    f0, f1 = 0, 1
                    if s:
                        f0, f1 = max(0, (a + m - x0) / hh), min(1, (b - m - x0) / hh)
                    elif not a < c < b: continue
                    if f1 - f0 < .05: continue
                    p = [(x0 + (x1 - x0) * f, top + hh * f) for f in (f0, f1)]
                    if s < 0: p = [(a + b - u, y) for u, y in p]
                    ATL.poly([F.p(p[0][0] - m, p[0][1], -.06 + .006 * s), F.p(p[0][0] + m, p[0][1], -.06 + .006 * s), F.p(p[1][0] + m, p[1][1], -.06 + .006 * s), F.p(p[1][0] - m, p[1][1], -.06 + .006 * s)], pal['bar'], None, F.d(0, 1))
            beam(F, a, b, top, top + .07, -.09, -.02, pal['frame']); beam(F, a, b, y1 - .07, y1, -.09, -.02, pal['frame'])


def wall_bay(S, a, b, y0, y1, lv, pal, opening=None):
    """Plaster bay in a timber frame: sill, middle rail, studs. opening: 'window' (two lattice leaves) or 'door' (one leaf). Shrines have a brick apron (화방벽)."""
    F, w, h = S.F, b - a, y1 - y0
    fr = pal['frame']
    if lv == 1 and pal['beam'] != 'plainband' and not pal['brick'] and not opening:
        rq(F, a, b, y0, y1, -.06, C_WHITE, 'wall', ru=(.03, .97), rv=(.02, .98)); return
    ym = y0 + (1.15 if opening != 'door' else max(2.05, h * .56))
    rq(F, a, b, y0, y1, -.09, pal['wall'], 'plaster', ru=(0, w / 4), rv=(0, 1))
    beam(F, a, b, y0 - .02, y0 + .15, -.1, .04, fr, top=lv > 1)
    beam(F, a, b, ym, ym + .13, -.1, .03, fr, top=lv > 1, bot=lv > 2)
    beam(F, a, b, y1 - .13, y1, -.1, .03, fr, bot=lv > 1)
    if h > 3.6 and lv > 1: beam(F, a, b, ym + (y1 - ym) * .56, ym + (y1 - ym) * .56 + .12, -.1, .03, fr, top=lv > 2)
    c = (a + b) / 2
    if pal['brick'] and opening != 'door':           # grey brick up to the middle rail, a little proud of the timber
        coursed(F, a, b, -.09, .05, y0, ym, 0x9c978d, step=.5, tile=2.2, sides=(1, 0, 0, 0))
        rq(F, a, b, ym - .001, ym + .13, .031, fr)
    elif lv > 1 and w > 2.2 and not opening: box(F, c - .06, c + .06, -.1, .015, y0 + .15, ym, fr, top=False, sides=(1, 0, 1, 1))
    if opening == 'door' and w > 1.1:
        d = min(.55, w * .3)
        for u in (c - d - .1, c + d): box(F, u, u + .1, -.1, .02, y0 + .15, ym, fr, top=False, sides=(1, 0, lv > 1, lv > 1))
        door_leaf(F, c - d, c + d, y0 + .15, ym, max(lv, 1), pal, False)
    elif opening == 'window' and w > 1.2:
        ht = min(1.0, y1 - ym - .45); d = min(.62, w * .3)
        if ht > .4:
            y = ym + .13
            for u in (c - d - .1, c + d): box(F, u, u + .1, -.1, .035, y, y + ht, fr, top=False, sides=(1, 0, lv > 1, lv > 1))
            beam(F, c - d - .16, c + d + .16, y + ht, y + ht + .1, -.1, .05, fr, top=lv > 1, bot=lv > 1, ends=lv > 1)
            for k in (-1, 0):
                x0, x1 = c + k * d, c + (k + 1) * d
                rq(F, x0 + .01, x1 - .01, y, y + ht, -.075, fr); rq(F, x0 + .06, x1 - .06, y + .06, y + ht - .06, -.05, pal['paper'])
                for i in range(1, 4 if lv < 3 else 7): q = x0 + .06 + (d - .12) * i / (4 if lv < 3 else 7); rq(F, q - .011, q + .011, y + .06, y + ht - .06, -.028, pal['bar'])
                for i in (1, 2): q = y + ht * i / 3; rq(F, x0 + .06, x1 - .06, q - .011, q + .011, -.024, pal['bar'])


def plank_bay(S, a, b, y0, y1, lv, pal):             # 판벽: boarded bay of a gate
    F = S.F
    rq(F, a, b, y0, y1, -.06, 0xa3937e if pal['beam'] == 'plainband' else C_WHITE, 'plainband' if pal['beam'] == 'plainband' else 'gable', ru=(0, (b - a) / 4), rv=(.12, .95))
    for q in (y0, y0 + (y1 - y0) * .5, y1 - .16): beam(F, a, b, q, q + .16, -.06, .05, pal['frame'], top=lv > 1, bot=lv > 1 and q > y0)


def bracket(S, x, y0, y1, out, tiers, lv, pal, col0=0, wide=1.0):
    """Bracket set on the tie beam at x: tongues reaching out, cross arms above each, widening upwards."""
    F, h = S.F, (y1 - y0) / tiers
    if h < .07: return
    t = .06 if lv > 1 else .075
    box(F, x - .17, x + .17, -.17, .17, y0 - .02, y0 + min(.12, h * .4), pal['arm'][0], top=False, sides=(1, 0, 1, 1), bottom=False)
    for j in range(tiers):
        o = out * (j + 1) / tiers; ya, yb = y0 + h * (j + .22), y0 + h * (j + .82)
        c = pal['arm'][(j + col0) % 3]
        tip = [(0, ya), (o + .02, ya), (o + .2, ya + (yb - ya) * .62), (o + .13, yb), (0, yb)]
        for s in (-1, 1): ATL.poly([F.p(x + s * t, y, v) for v, y in tip], c, None, F.d(s, 0))
        ATL.poly([F.p(x - t, ya, 0), F.p(x + t, ya, 0), F.p(x + t, ya, o + .02), F.p(x - t, ya, o + .02)], pal['tip'], None, (0, -1, 0))
        ATL.poly([F.p(x - t, ya, o + .02), F.p(x + t, ya, o + .02), F.p(x + t, tip[2][1], o + .2), F.p(x - t, tip[2][1], o + .2)], pal['tip'], None, F.d(0, 1))
        if tiers == 1: break
        L = (.34 + .13 * j) * wide; v = o * .86 if j else .06; e = L * .72                        # boat-shaped arm (첨차)
        ca = pal['arm'][(j + 1 + col0) % 3]; yc = yb - (yb - ya) * .15; yd = yb + h * .16
        ATL.poly([F.p(x - e, ya + .02, v + .06), F.p(x + e, ya + .02, v + .06), F.p(x + L, yc, v + .06), F.p(x + L, yd, v + .06), F.p(x - L, yd, v + .06), F.p(x - L, yc, v + .06)], ca, None, F.d(0, 1))
        ATL.poly([F.p(x - e, ya + .02, v - .06), F.p(x + e, ya + .02, v - .06), F.p(x + e, ya + .02, v + .06), F.p(x - e, ya + .02, v + .06)], pal['back'], None, (0, -1, 0))
        if lv > 2:
            for s in (-1, 1):
                ATL.poly([F.p(x + s * L, yc, v + .06), F.p(x + s * L, yd, v + .06), F.p(x + s * L, yd, v - .06), F.p(x + s * L, yc, v - .06)], pal['tip'], None, F.d(s, 0))
                ATL.poly([F.p(x + s * e, ya + .02, v + .06), F.p(x + s * L, yc, v + .06), F.p(x + s * L, yc, v - .06), F.p(x + s * e, ya + .02, v - .06)], pal['tip'], None, (0, -1, 0))


def rich_ridge(F, path, hw, h, white, lv, cap=True):
    """Tile ridge along a path of (u, y, v) at its middle line: stacked tile courses and a round top, or lime plaster (양성)."""
    lo, hi = (C_RIDGE_W, C_RIDGE_W) if white else (C_TILE_M, C_TILE_D)
    sec = [(1, -.6, .22, 0x60666b), (.9, .22, .52, lo), (.86, .52, .8, hi if not white else lo)] if lv > 1 else [(1, -.7, .8, lo)]
    n = []
    for i, p in enumerate(path):
        a, b = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]
        L = math.hypot(b[0] - a[0], b[2] - a[2]) or 1; n.append((-(b[2] - a[2]) / L, (b[0] - a[0]) / L))
    P = lambda i, k, y: F.p(path[i][0] + n[i][0] * hw * k, path[i][1] + h * y, path[i][2] + n[i][1] * hw * k)
    for i in range(len(path) - 1):
        for s in (1, -1):
            d = F.d(n[i][0] * s, n[i][1] * s)
            for k, a, b, c in sec: ATL.poly([P(i, s * k, a), P(i + 1, s * k, a), P(i + 1, s * k, b), P(i, s * k, b)], c, None, d)
            ATL.poly([P(i, s * .92, .8), P(i + 1, s * .92, .8), P(i + 1, 0, 1), P(i, 0, 1)], C_TILE_L, None, (d[0], .8, d[2]), smooth=True)
    if cap:
        for i, s in ((0, -1), (len(path) - 1, 1)):
            j = 1 if i == 0 else i - 1
            q = F.d(path[i][0] - path[j][0], path[i][2] - path[j][2])
            ATL.poly([P(i, -1, -.25), P(i, 1, -.25), P(i, .9, .8), P(i, 0, 1), P(i, -.9, .8)], C_TILE_D, None, q)


def ridge_tail(F, u, y, v, du, dv, hw, h, lv):
    """망와: end tile of a ridge, tilted up and out."""
    L = math.hypot(du, dv) or 1; du, dv = du / L, dv / L; t = (-dv, du)
    P = lambda s, a, o: F.p(u + du * o + t[0] * s, y + a, v + dv * o + t[1] * s)
    face = [(-hw, -.1 * h, 0), (hw, -.1 * h, 0), (hw * 1.15, .8 * h, .1), (hw * .6, 1.3 * h, .16), (-hw * .6, 1.3 * h, .16), (-hw * 1.15, .8 * h, .1)]
    ATL.poly([P(*q) for q in face], C_TILE_L, None, F.d(du, dv))
    ATL.poly([P(s, a, o - .08) for s, a, o in face], C_TILE_D, None, F.d(-du, -dv))
    if lv > 1:
        for i in (2, 3, 4): p, q = face[i], face[(i + 1) % 6]; ATL.poly([P(*p), P(*q), P(q[0], q[1], q[2] - .08), P(p[0], p[1], p[2] - .08)], C_TILE_M, None, (0, 1, 0))


CHWIDU = [(-.75, 0), (.2, 0), (.3, .4), (.26, .85), (.05, 1.22), (-.22, 1.3), (-.36, 1.12), (-.16, .98), (-.2, .72), (-.5, .55), (-.78, .5)]


def figure(F, u, y, v, lv):                          # 잡상: seated clay figure on a hip ridge
    taper(F, u, v, y, y + .3, .11, .11, .07, .07, C_JAPSANG, top=False)
    taper(F, u, v, y + .28, y + .46, .085, .085, .05, .06, 0x6c7278)


def rich_roof(F, R, lv, pal, white, ridge=True, figures=0, tint=C_GIWA, wall=(1, 1), e=1.0):
    W, D, kind, tg, th = R.W, R.D, R.kind, R.tg, R.thick
    plain = pal['beam'] == 'plainband'
    gc = lin(tint)
    ns_l = {1: max(3, min(8, round(W / 5.5))), 2: max(6, min(12, round(W / 3))), 3: max(8, min(18, round(W / 2)))}[lv]
    ns_s = {1: max(2, min(5, round(D / 5))), 2: max(4, min(8, round(D / 2.6))), 3: max(6, min(12, round(D / 1.8)))}[lv]
    if kind == 'matbae' and lv == 1: ns_l = max(2, ns_l // 2)
    nt = 3 if lv < 3 else 4

    def slope(fn, ns, m, t0, t1, out, us, vs, side, soff):
        # tiles from a grid of points, then the eave edge and the boards under it
        rows = [[fn(-1 + 2 * i / ns, t0 + (t1 - t0) * j / m) for i in range(ns + 1)] for j in range(m + 1)]
        for j in range(m):
            for i in range(ns):
                q = (rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i])
                ax = (0 if side == 'l' else 2)
                uv = [(p[ax] / 1.35, vs * (t0 + (t1 - t0) * (j + (k > 1)) / m) / 1.35) for k, p in enumerate(q)]
                GIWA.poly([F.p(*p) for p in q], gc, uv, (out[0] * .3, 1, out[2] * .3), smooth=True)
        if not soff: return
        ed = rows[0]; reach = (R.D / 2 - wall[1] / 2 if side == 'l' else R.W / 2 - wall[0] / 2) + .25
        span = (R.D / 2 if side == 'l' else (R.W / 2 - R.xg)) / (tg or 1)
        tw = min(t1, reach / span) if side == 'l' else min(t1, reach / max(.1, R.W / 2 - R.xg) * tg)
        mid = [fn(-1 + 2 * i / ns, tw) for i in range(ns + 1)]
        for i in range(ns):
            a, b, c, d = ed[i], ed[i + 1], mid[i + 1], mid[i]
            dn = lambda p, k: F.p(p[0], p[1] - k, p[2])
            wl = math.dist((a[0], a[2]), (b[0], b[2])) / 4
            if lv == 3 or plain: ATL.poly([dn(p, th) for p in (a, b, c, d)], pal['board'], [uvr('plaster', q, r) for q, r in ((0, 0), (wl, 0), (wl, 1), (0, 1))], (0, -1, 0))
            else: ATL.poly([dn(p, th) for p in (a, b, c, d)], C_WHITE, quad_uv('rafter', 0, wl), (0, -1, 0))
            ATL.poly([dn(a, 0), dn(b, 0), dn(b, .21), dn(a, .21)], C_WHITE, [uvr('tileend', 0, 1), uvr('tileend', wl, 1), uvr('tileend', wl, 0), uvr('tileend', 0, 0)], out)
            ATL.poly([dn(a, .21), dn(b, .21), dn(b, th), dn(a, th)], pal['barge'], None, out)
        if lv == 3:                                  # 수막새: round tile caps on every tile row, in step with the tile picture
            half = W / 2 if side == 'l' else D / 2
            k = int(half / .3375) - 1
            for i in range(-k, k):
                x = (i + .5) * .3375; p = fn(x / half, t0); r = .085
                cs = [(r * math.cos(2 * math.pi * (g + .5) / 6), r * math.sin(2 * math.pi * (g + .5) / 6)) for g in range(6)]
                q = [(p[0] + (c if side == 'l' else 0) + (.05 * np.sign(p[0]) if side == 's' else 0), p[1] - .075 + s, p[2] + (c if side == 's' else 0) + (.05 * np.sign(p[2]) if side == 'l' else 0)) for c, s in cs]
                ATL.poly([F.p(*w) for w in q], C_TILE_L, None, out)

    sl = math.hypot(D / 2, R.H)
    for sg in (1, -1):
        out = F.d(0, sg)
        if tg == 0: slope(lambda q, t: R.long(q, t, sg), ns_l, nt, 0, 1, out, 0, sl, 'l', True)
        else:
            slope(lambda q, t: R.long(q, t, sg), ns_l, nt, 0, tg, out, 0, sl, 'l', True)
            if tg < 1: slope(lambda q, t: R.long(q, t, sg), max(2, ns_l // 2), 2, tg, 1, out, 0, sl, 'l', False)
            slope(lambda q, t: R.short(q, t, sg), ns_s, nt, 0, tg, F.d(sg, 0), 0, math.hypot(W / 2 - R.xg, R.H * g_prof(tg)) / tg, 's', True)
    rafters(F, R, lv, pal, wall)
    # ridges
    hr = min(1.1, .35 + .025 * D); wr = .2 + .008 * D
    ru = (R.xg if tg else W / 2) + .12
    if kind == 'pyramid':
        _lathe(F, 0, 0, [(R.yr - .15, .42), (R.yr + .12, .42), (R.yr + .2, .24), (R.yr + .45, .3), (R.yr + .62, .16), (R.yr + .9, .03)], 6 + 2 * lv, C_FINIAL, cap_top=False)
    elif ridge:
        n = {1: 2, 2: 4, 3: 8}[lv]
        rich_ridge(F, [(ru * q, R.yr - .02 + hr * (.0 + .16 * q * q), 0) for q in [-1 + 2 * i / n for i in range(n + 1)]], wr, hr * .84, white, lv)
        for sg in (1, -1):
            if figures or white and D > 12:          # 취두
                s = .55 + .035 * D
                extrude(F, [(sg * (ru - .1 + a * s), R.yr + hr * .55 + b * s * .8) for a, b in CHWIDU], -wr * .62, wr * .62, C_JAPSANG, colside=0x4e5459)
            else: ridge_tail(F, sg * ru, R.yr + hr * .55, 0, sg, 0, wr * 1.05, hr * .55, lv)
    else:
        rich_ridge(F, [(-ru, R.yr - .05, 0), (ru, R.yr - .05, 0)], .4, .24, False, 1)
    hw, hh = .17, .34
    if tg:
        for su in (1, -1):
            for sv in (1, -1):
                n = {1: 2, 2: 3, 3: 5}[lv]
                path = [(lambda p: (p[0], p[1] + .02, p[2]))(R.long(su, tg * (1 - .985 * j / n), sv)) for j in range(n + 1)]
                rich_ridge(F, path, hw, hh, white, lv)
                (u1, _, v1), (u0, _, v0) = path[-1], path[-2]
                ridge_tail(F, u1, path[-1][1], v1, u1 - u0, v1 - v0, hw * 1.05, hh, lv)
                for m in range(figures):
                    u, y, v = R.long(su, tg * (.09 + .1 * m), sv); figure(F, u, y + hh * .95, v, lv)
    if kind in ('paljak', 'matbae'): gables(F, R, lv, pal, white, hw, hh, wall)


def rafters(F, R, lv, pal, wall):
    """Rafters: round ones from the wall, square flying rafters on their outer ends. Unpainted halls get flat strips at the lower levels."""
    plain = pal['beam'] == 'plainband'
    if lv < 3 and not (plain and lv == 2): return
    sp = .42 if lv == 3 else .5
    for sg in (1, -1):
        for side in (('l', 's') if R.tg else ('l',)):
            half, w = (R.W / 2, wall[1] / 2) if side == 'l' else (R.D / 2, wall[0] / 2)
            reach = half - .25; n = max(1, round(2 * reach / sp))
            put = (lambda a, y, b: F.p(a, y, sg * b)) if side == 'l' else (lambda a, y, b: F.p(sg * b, y, a))
            dr = (lambda da, db: F.d(da, sg * db)) if side == 'l' else (lambda da, db: F.d(sg * db, da))
            for i in range(n + 1):
                a = -reach + 2 * reach * i / n
                b1 = R.eave(a, side); b0 = w - .1
                if R.tg:                              # stop at the hip
                    A, i_, o = (R.W / 2, R.xg, R.zg) if side == 'l' else (R.D / 2, R.zg, R.xg)
                    k = (A - abs(a)) / max(.05, A - i_); B = R.D / 2 if side == 'l' else R.W / 2
                    b0 = max(b0, B + (o - B) * k)
                if b1 - b0 < .25: continue
                un = lambda b: R.under(*((a, b) if side == 'l' else (b, a)), side)
                if lv == 2:
                    y0, y1 = un(b0) - .03, un(b1 - .04) - .03; m = .06
                    ATL.poly([put(a - m, y0, b0), put(a + m, y0, b0), put(a + m, y1, b1 - .04), put(a - m, y1, b1 - .04)], pal['rafter'], None, (0, -1, 0)); continue
                runs = [(b0, b0 + (b1 - b0) * .72, .15, .055, pal['rafter']), (b0 + (b1 - b0) * .55, b1 - .05, .07, .045, pal['rafter'] if plain else 0x5d8a74)]
                for p, q, dep, m, c in runs:
                    if q - p < .15: continue
                    yp, yq = un(p), un(q)
                    lo = [put(a - m, yp - dep, p), put(a + m, yp - dep, p), put(a + m, yq - dep, q), put(a - m, yq - dep, q)]
                    hi = [put(a - m, yp + .03, p), put(a + m, yp + .03, p), put(a + m, yq + .01, q), put(a - m, yq + .01, q)]
                    ATL.poly(lo, c, None, (0, -1, 0))
                    ATL.poly([lo[0], lo[3], hi[3], hi[0]], c, None, dr(-1, 0)); ATL.poly([lo[1], lo[2], hi[2], hi[1]], c, None, dr(1, 0))
                    ATL.poly([lo[3], lo[2], hi[2], hi[3]], pal['raftend'], None, dr(0, 1))
    if R.tg:                                          # 추녀: corner rafter from the wall corner to the tip
        for su in (1, -1):
            for sv in (1, -1):
                p0 = R.long(su, min(R.tg, R.tg * (R.D / 2 - wall[1] / 2 + .2) / max(.1, R.D / 2 - R.zg)), sv); p1 = R.long(su, .02 * R.tg, sv)
                L = math.hypot(p1[0] - p0[0], p1[2] - p0[2]); nu, nv = -(p1[2] - p0[2]) / L * .1, (p1[0] - p0[0]) / L * .1; h = .3
                lo = [(p0[0] - nu, p0[1] - R.thick - h, p0[2] - nv), (p0[0] + nu, p0[1] - R.thick - h, p0[2] + nv), (p1[0] + nu, p1[1] - R.thick - h * .7, p1[2] + nv), (p1[0] - nu, p1[1] - R.thick - h * .7, p1[2] - nv)]
                up = [(a, y + h, b) for a, y, b in lo]
                ATL.poly([F.p(*q) for q in lo], pal['rafter'], None, (0, -1, 0))
                ATL.poly([F.p(*q) for q in (lo[0], lo[3], up[3], up[0])], pal['rafter'], None, F.d(-nu, -nv)); ATL.poly([F.p(*q) for q in (lo[1], lo[2], up[2], up[1])], pal['rafter'], None, F.d(nu, nv))
                ATL.poly([F.p(*q) for q in (lo[3], lo[2], up[2], up[3])], pal['raftend'], None, F.d(p1[0] - p0[0], p1[2] - p0[2]))


def gables(F, R, lv, pal, white, hw, hh, wall):
    """Gable ends: boards (합각) or framed plaster, bargeboards (박공널), the turned edge of the tiles, descending ridges."""
    plain = pal['beam'] == 'plainband'
    tg, n = R.tg, {1: 2, 2: 4, 3: 6}[lv]
    pal_gab = R.kind == 'paljak'
    ts = [tg + (1 - tg) * j / n for j in range(n + 1)]
    line = [((R.zg * (1 - (t - tg) / (1 - tg)) if pal_gab else R.D / 2 * (1 - t)), R.y(1, t, not pal_gab)) for t in ts]    # (v, y) up one rake
    greg = 'plainband' if plain else 'gable'
    for sg in (1, -1):
        x = sg * (R.xg if pal_gab else R.W / 2)
        G = lambda d, y, v: F.p(x - sg * d, y, v)      # d metres in from the tile edge
        out = F.d(sg, 0)
        for sv in (1, -1):
            for (v0, y0), (v1, y1) in zip(line, line[1:]):
                q = lambda d0, d1, a, b, c, reg=None, wd=out: ATL.poly([G(d0, y0 + a, sv * v0), G(d0, y1 + a, sv * v1), G(d1, y1 + b, sv * v1), G(d1, y0 + b, sv * v0)], c,
                                                                      [uvr(reg, 0, 1), uvr(reg, abs(v1 - v0) / 4, 1), uvr(reg, abs(v1 - v0) / 4, 0), uvr(reg, 0, 0)] if reg else None, wd)
                q(0, 0, .0, -.2, C_WHITE, 'tileend')           # edge tiles
                bd = .34 if pal_gab else .42
                q(.07, .07, -.18, -.2 - bd, pal['barge'])      # bargeboard
                q(.0, .07, -.2, -.2, 0x3a3f44, None, (0, -1, 0))
                q(.07, .16, -.2 - bd, -.2 - bd, pal['barge'], None, (0, -1, 0))
                if lv > 1: q(.045, .045, -.2 - bd * .42, -.2 - bd * .58, pal['tip'])
                if pal_gab: q(.14, .36, -.24, -.24, pal['frame'], None, (0, -1, 0))
                if not pal_gab:                                # underside of the overhang between the bargeboard and the gable wall
                    q(.1, (R.W - wall[0]) / 2 + .1, -R.thick, -R.thick, pal['board'], None, (0, -1, 0))
        ap = R.y(1, 1, False)
        if pal_gab:
            d = .34; rows = [(v, y - .3) for v, y in line]
            for (v0, y0), (v1, y1) in zip(rows, rows[1:]):
                ATL.poly([G(d, y0, -v0), G(d, y0, v0), G(d, y1, v1), G(d, y1, -v1)], 0xc4b4a8 if not plain else 0xa3937e,
                         [uvr(greg, a, b) for a, b in ((-v0 / 4, .4), (v0 / 4, .4), (v1 / 4, .8), (-v1 / 4, .8))], out)
            v0, y0 = rows[0]                                   # sill flashing over the lower slope
            ATL.poly([G(d, y0 + .22, -v0), G(d, y0 + .22, v0), G(-.28, y0 + .1, v0), G(-.28, y0 + .1, -v0)], C_TILE_M, None, (0, 1, 0))
            ATL.poly([G(-.28, y0 + .1, -v0), G(-.28, y0 + .1, v0), G(-.28, y0 - .25, v0), G(-.28, y0 - .25, -v0)], C_WHITE,
                     [uvr('tileend', 0, 1), uvr('tileend', v0 / 2, 1), uvr('tileend', v0 / 2, 0), uvr('tileend', 0, 0)], out)
        else:
            # wall of the gable: plaster, tie beam, post and purlin ends over the side wall
            d = (R.W - wall[0]) / 2 + .02; yb = R.wall_top
            k = wall[1] / 2; rows = []
            for j in range(n + 1): v = k * (1 - j / n); rows.append((v, R.y(1, 1 - v / (R.D / 2), False) - R.thick + .06))
            pts = [(-k, yb), (k, yb)] + rows + [(-v, y) for v, y in rows[::-1][1:]]
            ATL.poly([G(d, y, v) for v, y in pts], pal['wall'], [uvr('plaster', v / 4, .5) for v, y in pts], out)
            f = pal['col'] if plain else pal['arm'][0]
            B = lambda v0, v1, y0, y1, o0, o1, c: box(F, *sorted((x - sg * o0, x - sg * o1)), v0, v1, y0, y1, c, sides=(1, 1, sg > 0, sg < 0), bottom=True, top=False)
            yt = yb + (ap - yb) * .38
            hv = R.D / 2 * (1 - next((q / 40 for q in range(40) if R.y(1, q / 40, False) - R.thick > yt + .28), .7))
            B(-hv, hv, yt, yt + .24, d - .1, d, f); B(-.13, .13, yt + .24, ap - R.thick - .1, d - .08, d, f)
            if lv > 1:
                for v in (-k, 0, k): y = R.y(1, 1 - abs(v) / (R.D / 2), False) - R.thick - .02; B(v - .11, v + .11, y - .24, y, .1, d, f)
            if pal['brick'] and R.W > 8:                       # 풍판: hanging wind boards of shrine halls
                foot = lambda v: R.y(1, 0, False) - .55 - .35 * math.cos(math.pi * v / R.D)
                m = 2 * n
                vs = [-R.D / 2 + .25 + (R.D - .5) * j / m for j in range(m + 1)]
                for v0, v1 in zip(vs, vs[1:]):
                    top = [R.y(1, 1 - abs(v) / (R.D / 2)) - .5 for v in (v0, v1)]
                    for o, s in ((.13, 1), (.19, -1)):
                        ATL.poly([G(o, foot(v0), v0), G(o, foot(v1), v1), G(o, top[1], v1), G(o, top[0], v0)], C_WHITE,
                                 [uvr('gable', a, b) for a, b in ((v0 / 4, .4), (v1 / 4, .4), (v1 / 4, .8), (v0 / 4, .8))], F.d(sg * s, 0))
        if not pal_gab and lv < 2: continue
        for sv in (1, -1):                                     # 내림마루
            path = [(x - sg * .16, y, sv * max(0, v)) for v, y in line[::-1]]
            if not pal_gab: path = path[:-1] + [(path[-1][0], path[-1][1], path[-1][2] * .97)]
            rich_ridge(F, path, hw, hh * .95, white, min(lv, 2 if not pal_gab else lv))
            (a0, b0, c0), (a1, b1, c1) = path[-2], path[-1]
            if lv > 1: ridge_tail(F, a1, b1, c1, a1 - a0, c1 - c0, hw * 1.05, hh, lv)


def rich_board(F, text, y, v, width=None):
    """Name board: dark panel, painted rim, raised letters from a system CJK font (no font, no board)."""
    font = next((p for p in ('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc') if os.path.exists(p)), None)
    if not font: return
    n = len(text); H = .62; W = width or n * .62 + .3; lean = .16
    P = lambda a, b, o=0.0: F.p(a, y + b, v + lean * b / H + o)
    a, b = W / 2, H
    ATL.poly([P(-a, 0), P(a, 0), P(a, b), P(-a, b)], 0x2a2320, None, F.d(0, 1))
    r = .07
    for u0, u1, b0, b1 in ((-a - r, a + r, -r, 0), (-a - r, a + r, b, b + r), (-a - r, -a, 0, b), (a, a + r, 0, b)):
        ATL.poly([P(u0, b0, .04), P(u1, b0, .04), P(u1, b1, .04), P(u0, b1, .04)], 0x4f7a64, None, F.d(0, 1))
    ATL.poly([P(-a - r, -r, .04), P(a + r, -r, .04), P(a + r, -r, -.06), P(-a - r, -r, -.06)], 0x3d5f4e, None, (0, -1, 0))
    for s in (-1, 1): ATL.poly([P(s * (a + r), -r, .04), P(s * (a + r), b + r, .04), P(s * (a + r), b + r, -.06), P(s * (a + r), -r, -.06)], 0x3d5f4e, None, F.d(s, 0))
    f = bpy.data.fonts.load(font, check_existing=True)
    for i, ch in enumerate(text[::-1]):              # right to left
        c = bpy.data.curves.new('t', 'FONT'); c.font = f; c.body = ch; c.size = .5; c.resolution_u = 1; c.offset = .008; c.align_x = 'CENTER'
        o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o)
        me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        xs, ys = [q.co.x for q in me.vertices], [q.co.y for q in me.vertices]
        if xs:
            mx, my = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2; cx = (i - (n - 1) / 2) * .62
            for p in me.polygons: ATL.poly([P(me.vertices[k].co.x - mx + cx, me.vertices[k].co.y - my + H / 2, .025) for k in p.vertices], 0xe8dcc0, None, F.d(0, 1))
        o.to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.curves.remove(c)


def rich_dims(b, r):
    """Proportions of building(), so that floors, ridges and colliders stay where they are."""
    kind = b['kind']; W, D = r['w'], r['d']
    slender = min(W, D) < 7.2 and max(W, D) >= 2.4 * min(W, D)
    if kind in ('hall', 'annex') and slender and not b['woldae']: kind = 'corridor'
    if kind == 'corridor' and not slender and min(W, D) >= 7.2: kind = 'annex'
    major = b['woldae'] > 0 or (kind == 'hall' and W * D > 260)
    e = min(1.1, .17 * D) if kind == 'corridor' else min(2.0, max(.8, .2 * min(W, D))) if kind == 'pavilion' else min(2.6, max(.9, .15 * D))
    return kind, W, D, max(1.5, W - 2 * e), max(1.2, D - 2 * e), e, major


def rich_building(b, r, lv):
    pal, style, ground = RICH['pal'], RICH['style'], RICH['ground']
    kind, W, D, Wc, Dc, e, major = rich_dims(b, r)
    name, plain, gmin, gmax = b['name'], b['plain'], b['g0'], b['g1']
    F0 = Frame(r['x'], r['z'], r['a'])
    ang = r['a'] + (math.pi if r.get('f', 1) < 0 else 0)             # +v is always the front here
    F = Frame(r['x'], r['z'], ang)
    hs = .45 if kind == 'corridor' else min(1.1, max(.55, .035 * D + .4))
    ws, ds = Wc / 2 + .9, Dc / 2 + .9
    def most(v0, u=0, f=F):                                         # steps that fit before another hall's platform
        for n in range(1, 15):
            x, _, z = f.p(u, 0, v0 + n * .3 + .5)
            for q in RICH['rects']:
                if q is r: continue
                dx, dz = x - q['x'], z - q['z']; ca, sa = math.cos(q['a']), math.sin(q['a'])
                if abs(dx * ca + dz * sa) < q['w'] / 2 and abs(dz * ca - dx * sa) < q['d'] / 2: return max(2, n - 1)
        return 14
    foot = lambda u: lambda v: min(gmax, max(gmin - .1, ground(*F.p(u, 0, v)[::2], gmin)))
    skirt = gmin - .6
    floor = gmax + hs
    wt = b['woldae']
    hole = (Wc / 2 - .3, -Dc / 2 + .3, Dc / 2 - .3) if kind in ('hall', 'annex') else None
    if wt:
        for k in range(wt, 0, -1):
            ext = 2.4 * k + 1.0; hu, v0, v1, yt = ws + ext * .6, -ds - ext * .5, ds + ext * 2.2, gmax + 1.05 * (wt - k + 1)
            platform(F, hu, v0, v1, skirt, yt, lv, (ws - .3, -ds + .3, ds - .3))
            for u in ((0,) if Wc < 20 or name == '명륜당' else (0, -hu * .62, hu * .62)):
                flight(F, u, 1.5 if u else 1.7, v1 + .06, yt, foot(u) if k == wt else lambda v: gmax + 1.05 * (wt - k), skirt, lv, most(v1, u))
            a = r.get('f', 1); add_coll(F0, -hu, hu, *((v0, v1) if a > 0 else (-v1, -v0)), yt)
        floor = gmax + 1.05 * wt + hs
    drop = floor - gmin
    sw = min(2.2, Wc / 6 + .7) if Wc > 4 else .8
    if not wt and drop > 1.8 and kind != 'corridor':                 # hillside: one retaining wall, the hall's own platform on it
        yt = floor - hs
        platform(F, ws + 1.1, -ds - .8, ds + 1.9, skirt, yt, lv, (ws - .3, -ds + .3, ds - .3), col=0xbdb5a7)
        flight(F, 0, sw + .3, ds + 1.96, yt, foot(0), skirt, lv, most(ds + 1.96))
        base, low = yt - .1, lambda v: yt
    elif wt: base, low = floor - hs - .1, lambda v: floor - hs
    else: base, low = skirt, foot(0)
    platform(F, ws, -ds, ds, base, floor, lv, hole)
    if kind != 'corridor':
        flight(F, 0, sw, ds + .06, floor, low, base - .2, lv, most(ds))
        if kind == 'gate':
            B = Frame(r['x'], r['z'], ang + math.pi)
            flight(B, 0, sw, ds + .06, floor, lambda v: min(gmax, max(gmin - .1, ground(*B.p(0, 0, v)[::2], gmin))), skirt, lv, most(ds, 0, B))
    # frame
    r_col = .2 if kind == 'corridor' else min(.38, .16 + .012 * Dc)
    us, vs = grid_columns(Wc, Dc, 3.8 if kind == 'corridor' else 3.6, Dc if kind == 'corridor' else 3.3)
    if kind == 'gate':
        nb = 3 if Wc < 14 else 5
        us = [-Wc / 2 + Wc * i / nb for i in range(nb + 1)]; vs = [-Dc / 2, 0, Dc / 2] if Dc > 4.5 else [-Dc / 2, Dc / 2]
    hc = 2.6 if kind == 'corridor' else min(5.6, max(3.0, .24 * Dc + 2.0))
    if kind == 'pavilion': hc = min(3.8, max(2.8, .2 * Dc + 2.2))
    y0b = floor + hc
    bandh = .5 if kind in ('corridor', 'annex') or plain else min(1.5, .45 + .07 * Dc)
    top = y0b + bandh
    # roof
    if kind == 'corridor': rk = 'matbae'
    elif kind == 'gate': rk = 'ujingak' if b['ujingak'] else 'matbae' if Wc < 9 else 'paljak'
    elif kind == 'pavilion' and max(W, D) < 1.25 * min(W, D): rk = 'pyramid'
    elif kind == 'annex': rk = 'matbae' if W > 1.4 * D else 'paljak'
    else: rk = 'paljak'
    rk = RICH_ROOF.get((RICH['pid'], name), rk)
    ye = top + .15 - D * .16 * .42
    yr = ye + (.44 if kind != 'corridor' else .42) * D
    if rk == 'pyramid': yr = ye + .55 * D
    R = RoofShape(W, D, ye, yr, rk)
    white = style == 'shrine' and (kind == 'hall' and (major or RICH['pid'] == 'chilgung') or kind == 'gate')
    if (RICH['pid'], name) in RICH_ROOF and name != '영녕전': white = False
    figs = 0 if style != 'shrine' or name not in ('대성전', '명륜당', '영녕전', '신삼문', '남신문') else {1: 0, 2: 3, 3: 5}[lv]
    # tie beam, then brackets up to the underside of the roof
    yw = min(R.under(0, Dc / 2, 'l'), R.under(Wc / 2, 0, 's') if R.tg else 99)
    y0b = max(floor + 2.25, min(y0b, yw - ((.95 if major else .62) if style == 'house' else 1.75 if major else .95 if kind in ('hall', 'gate', 'pavilion') else .6)))    # room for the brackets
    zone = yw - y0b
    h1 = min(.42 if major else .34, max(.2, zone * .45)); y1b = y0b + h1
    R.wall_top = y0b + h1
    rich_roof(F, R, lv, pal, white, ridge=not b['noRidge'], figures=figs, tint=C_GIWA_BLUE if b['blue'] else C_GIWA, wall=(Wc, Dc), e=e)
    sides = [Side(r['x'], r['z'], ang, w, Wc, Dc) for w in ('front', 'back', 'right', 'left')]
    out = min(e * .5, .95) if major else min(e * .4, .5)
    for S in sides:
        xs = (us if S.kind == 'l' else vs)
        L = S.half; nb = len(xs) - 1
        beam(S.F, -L - .3, L + .3, y0b, y1b, -.13, .13, pal['beamc'], bot=True, ends=True, reg=pal['beam'], tile=2 * L / nb if pal['beam'] == 'band' else 4)
        if major and lv > 1: beam(S.F, -L - .24, L + .24, y1b, y1b + .1, -.2, .2, pal['frame'], bot=True, top=True, ends=True)
        if S.kind == 's' and rk == 'matbae': continue
        painted = style == 'temple' and lv == 1 and major             # far halls: the bracket course is the painted strip
        hd = lambda x: max(y1b + .02, R.under(*S.uv(x, 0), S.kind) + .07)
        for a, c in zip(xs, xs[1:]):                                  # wall between the beam and the roof
            m = 2 if lv > 1 else 1
            for i in range(m):
                p, q = a + (c - a) * i / m, a + (c - a) * (i + 1) / m
                ATL.poly([S.F.p(p, y1b, 0), S.F.p(q, y1b, 0), S.F.p(q, hd(q), 0), S.F.p(p, hd(p), 0)], C_WHITE if painted else pal['back'] if style != 'temple' or major else 0x55806c, [uvr('plaster', u, w) for u, w in ((0, 0), (.4, 0), (.4, 1), (0, 1))] if not painted else quad_uv('gongpo', 0, 1), S.F.d(0, 1))
        purl = lambda n: R.under(*S.uv(0, n), S.kind)
        if yw - y1b < .12: continue
        if major and style != 'house': put, tiers = [a + (c - a) * k / lv for a, c in zip(xs, xs[1:]) for k in range(lv)] + [xs[-1]], 3 if lv > 1 else 1
        elif kind in ('hall', 'pavilion') and style != 'house': put, tiers = xs, 2 if lv > 1 else 1
        else: put, tiers = xs, 1
        if lv == 1 and kind in ('corridor', 'annex') or style == 'house' and not major: put = []     # plain halls: the beams rest on the posts (민도리)
        yb = min(purl(out) - .04, yw - .02) if major else yw - .02
        for i, x in enumerate(put): bracket(S, x, y1b + (.1 if major and lv > 1 else 0), yb, out, tiers if yb - y1b > .5 else min(tiers, 2 if yb - y1b > .3 else 1), lv, pal, i % 2)
        if major and lv > 1: beam(S.F, -L - out, L + out, yb - .02, yb + .16, out * .86 - .08, out * .86 + .08, pal['beamc'] if style != 'temple' else 0x4b8069, bot=True, reg='white')
        elif lv > 1 and kind != 'corridor' and yw - y1b > .25:        # 화반: one strut in the middle of a bay
            for a, c in zip(xs, xs[1:]): taper(S.F, (a + c) / 2, .03, y1b, min(hd((a + c) / 2) - .06, y1b + .5), .22, .05, .12, .05, pal['arm'][1], top=False)
    # columns
    fv = vs[-1]
    per = [(u, v) for u in us for v in vs if u in (us[0], us[-1]) or v in (vs[0], vs[-1])]
    if kind == 'corridor': per = [(u, v) for u, v in per if v == fv or lv > 1 or u in (us[0], us[-1])]
    nc = {1: 5, 2: 8, 3: 12}[lv]
    for u, v in per:
        if lv > 1 or major: taper(F, u, v, floor - .02, floor + .16, r_col + .16, r_col + .16, r_col + .07, r_col + .07, C_BASE)
        column(F, u, v, floor, y0b + .03, r_col, pal['col'], nc)
    # walls and doors
    y0 = floor
    if kind == 'pavilion':
        box(F, us[0] - .3, us[-1] + .3, vs[0] - .3, vs[-1] + .3, floor, floor + .45, 0xd8c8b0, 'plainband', topreg='floorwood', topcol=C_WHITE, tile=4)
        q = [us[0] - .22, us[-1] + .22], [vs[0] - .22, vs[-1] + .22]
        if lv > 1:
            a, c = q; g = min(1.0, (us[-1] - us[0]) / len(us) / 2)
            for p0, p1, n in (((a[0], c[1]), (-g, c[1]), (0, 1)), ((g, c[1]), (a[1], c[1]), (0, 1)), ((a[1], c[0]), (a[0], c[0]), (0, -1)), ((a[1], c[1]), (a[1], c[0]), (1, 0)), ((a[0], c[0]), (a[0], c[1]), (-1, 0))):
                gyejanangan_seg(F, p0, p1, floor + .45, n, pal['rail'])
        else: railing(F, *q, floor + .45, plain)
    for S in sides if kind != 'pavilion' else ():
        xs = us if S.kind == 'l' else vs
        nb = len(xs) - 1
        if kind == 'corridor' and S.which != 'back': continue
        for i, (a, c) in enumerate(zip(xs, xs[1:])):
            a, c = a + r_col * .8, c - r_col * .8
            if kind == 'gate':
                m0 = nb // 2 if nb % 2 else nb // 2 - 1
                if S.kind == 'l' and m0 <= i <= (nb // 2): continue
                plank_bay(S, a, c, y0, y0b, lv, pal) if S.kind == 'l' else wall_bay(S, a, c, y0, y0b, lv, pal)
            elif S.which == 'front': door_bay(S, a, c, y0, y0b, lv, pal, major, transom=y0b - y0 > 3.3)
            elif S.which == 'back': wall_bay(S, a, c, y0, y0b, lv, pal, 'window' if i % 2 == nb // 2 % 2 and not (pal['brick'] and kind != 'annex') and kind != 'corridor' else None)
            else:
                near = i == (0 if S.which == 'right' else nb - 1)      # the bay next to the front has a door
                wall_bay(S, a, c, y0, y0b, lv, pal, 'door' if near and nb > 1 and not pal['brick'] else None)
    if kind == 'corridor' and lv > 0:                                 # other face of the back wall
        T = Side(r['x'], r['z'], ang, 'back', Wc, Dc)
        T.F = Frame(*F.p(0, 0, -Dc / 2)[::2], ang)
        for a, c in zip(us, us[1:]): wall_bay(T, a + r_col * .8, c - r_col * .8, y0, y0b, min(lv, 2), pal)
    if kind == 'gate':                                                # threshold and open leaves
        i = (len(us) - 1) // 2; a, c = us[i] + r_col, us[i + 1] - r_col
        box(F, a, c, -.09, .09, floor, floor + .16, pal['frame'])
        w = min((c - a) / 2, Dc / 2 - .1); hd = min(y0b - .1, floor + 2.9)
        for u in (a + .04, c - .1):
            for uu, n in ((u, (-1, 0)), (u + .06, (1, 0))):
                ATL.poly([F.p(uu, floor + .08, 0), F.p(uu, floor + .08, -w), F.p(uu, hd, -w), F.p(uu, hd, 0)], C_WHITE if not plain else 0xa3937e, quad_uv('gate' if not plain else 'plainband', 0, .5), F.d(*n))
            ATL.poly([F.p(u, floor + .08, -w), F.p(u + .06, floor + .08, -w), F.p(u + .06, hd, -w), F.p(u, hd, -w)], pal['frame'], None, F.d(0, -1))
        box(F, a, c, -.1, .1, hd, hd + .2, pal['frame'], bottom=True)
        for i in range(1, max(2, round((c - a) / .24))):               # 홍살: upright bars over the head
            q = a + (c - a) * i / max(2, round((c - a) / .24))
            if y0b - hd > .4: box(F, q - .03, q + .03, -.03, .03, hd + .2, y0b, pal['frame'], top=False)
    if kind in ('gate', 'pavilion', 'corridor'):                       # ceiling
        ATL.poly([F.p(us[0], y0b + .02, vs[0]), F.p(us[-1], y0b + .02, vs[0]), F.p(us[-1], y0b + .02, vs[-1]), F.p(us[0], y0b + .02, vs[-1])], 0xb59b7c if plain else pal['back'] if style == 'temple' else 0x8a7a62, [uvr('plainband', 0, 0), uvr('plainband', 2, 0), uvr('plainband', 2, 1), uvr('plainband', 0, 1)], (0, -1, 0))
    if name in RICH_BOARD and r is b['rects'][0]: rich_board(F, RICH_BOARD[name], y0b - .3, Dc / 2 + r_col + .06)
    # colliders and far shapes: as building()
    if kind == 'gate':
        mid = (us[1] - us[0]) / 2
        add_coll(F0, -ws, -mid, -ds, ds, yr); add_coll(F0, mid, ws, -ds, ds, yr)
    else: add_coll(F0, -ws, ws, -ds, ds, yr)
    if (major or W * D > 150) and kind != 'corridor':
        FAR.append(('b', r['x'], gmin, r['z'], Wc, top - gmin, Dc, -r['a']))
        FAR.append(('f', r['x'], ye, r['z'], W / 2 * 1.4142, D / 2 * 1.4142, (xg_of(rk, W, D)) * 1.4142 + .3, .6, yr - ye, -r['a']))
    return yr


def site_ground(data):
    """Terrain heights of the game round the site, metres from the site origin. Without node the lowest corner of the hall is used."""
    import subprocess
    O = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
    cx, cz = (data['lon'] - O['lon']) * O['kx'], (O['lat'] - data['lat']) * O['kz']
    step, pts = 2.0, {}
    for b in data['buildings']:
        for r in b['rects']:
            m = int((max(r['w'], r['d']) / 2 + 12) / step) + 1
            i0, j0 = round(r['x'] / step), round(r['z'] / step)
            for i in range(i0 - m, i0 + m + 1):
                for j in range(j0 - m, j0 + m + 1): pts[(i, j)] = None
    keys = sorted(pts)
    try:
        q = [[cx + i * step, cz + j * step] for i, j in keys]
        h = json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/sample-dem.mjs')], input=json.dumps(q), capture_output=True, text=True, check=True).stdout)
        pts = {k: (None if v is None else v - data['demY']) for k, v in zip(keys, h)}
    except (OSError, ValueError, subprocess.CalledProcessError) as ex: print('no terrain samples:', ex)
    return lambda x, z, d: (lambda v: d if v is None else v)(pts.get((round(x / step), round(z / step))))


def plan_levels(data, cap):
    """Detail level of every hall: all at 1, then the largest first to 2, then to 3, while the site stays under cap triangles."""
    global ATL, GIWA, GLOW, COLL, FAR
    keep = (ATL, GIWA, GLOW, COLL, FAR)
    cost, jobs = {}, []
    for i, b in enumerate(data['buildings']):
        for j, r in enumerate(b['rects']):
            for lv in (1, 2, 3):
                ATL, GIWA, GLOW, COLL, FAR = Acc(), Acc(), Acc(), [], []
                rich_building(b, r, lv)
                cost[i, j, lv] = sum(len(f) - 2 for a in (ATL, GIWA, GLOW) for f in a.f)
            jobs.append((-(r['w'] * r['d'] * (2 if b['name'] else 1) * (1.5 if b['kind'] in ('hall', 'gate') else 1)), i, j))
    ATL, GIWA, GLOW, COLL, FAR = Acc(), Acc(), Acc(), [], []
    walls(data); features(data)
    used = sum(len(f) - 2 for a in (ATL, GIWA, GLOW) for f in a.f)
    ATL, GIWA, GLOW, COLL, FAR = keep
    lev = {(i, j): 1 for _, i, j in jobs}
    used += sum(cost[i, j, 1] for i, j in lev)
    for want in (2, 3):
        for _, i, j in sorted(jobs):
            d = cost[i, j, want] - cost[i, j, want - 1]
            if lev[i, j] == want - 1 and used + d <= cap: lev[i, j] = want; used += d
    print(data['id'], 'levels', [sum(v == k for v in lev.values()) for k in (1, 2, 3)], 'triangles', used)
    return lev


def rich_site(pid, data):
    """Halls of a RICH site. Called from run() in place of building()."""
    style, cap = RICH_SITES[pid]
    for b in data['buildings']:
        if b['osm'] in SHIPPED_GROUND.get(pid, {}): b['g0'], b['g1'] = SHIPPED_GROUND[pid][b['osm']]
    for w, keep in zip(data['walls'], SHIPPED_WALLS.get(pid, ())): w['pts'] = [[w['pts'][i][0], w['pts'][i][1], g] for i, g in keep]
    RICH.clear(); RICH.update(pid=pid, style=style, pal=RICH_PAL[style], ground=site_ground(data), rects=[r for b in data['buildings'] for r in b['rects']])
    lev, top = plan_levels(data, cap), 0
    for i, b in enumerate(data['buildings']):
        for j, r in enumerate(b['rects']): top = max(top, rich_building(b, r, lev[i, j]))
    return top


# ── Blender 조립, 내보내기 ─────────────────────────────────────────────────────
def to_b(p):
    return (p[0], -p[2], p[1])


def make_obj(name, acc, mat, smooth=False):
    if not acc.f: return None
    me = bpy.data.meshes.new(name)
    me.from_pydata([to_b(p) for p in acc.v], [], acc.f)
    me.update()
    col = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
    uv = me.uv_layers.new(name='UVMap')
    loops_v = np.zeros(len(me.loops), np.int64)
    me.loops.foreach_get('vertex_index', loops_v)
    C = np.array(acc.c, np.float32)[loops_v]
    U = np.array(acc.uv, np.float32)[loops_v]
    col.data.foreach_set('color', C.ravel())
    uv.data.foreach_set('uv', U.ravel())
    me.polygons.foreach_set('use_smooth', [bool(smooth or q) for q in acc.sm])
    me.materials.append(mat)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def material(name, img=None, rough=0.8, emissive=None, repeat=True, glow=None, normal=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = 0.0
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
    if img is not None:
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img
        tx.extension = 'REPEAT' if repeat else 'EXTEND'
        mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1.0
        nt.links.new(tx.outputs['Color'], mix.inputs[6])
        nt.links.new(vc.outputs['Color'], mix.inputs[7])
        nt.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
    else:
        nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color'])
    if glow is not None:
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = glow
        nt.links.new(tx.outputs['Color'], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = 1.0
    if normal is not None:
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = normal; normal.colorspace_settings.name = 'Non-Color'
        nm = nt.nodes.new('ShaderNodeNormalMap')
        nt.links.new(tx.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    if emissive:
        bsdf.inputs['Emission Color'].default_value = lin(emissive)
        bsdf.inputs['Emission Strength'].default_value = 1.0
    return m


SPECIAL_BUILDERS = {
    'buyongjeong': buyongjeong_pavilion,
    'eosumun': eosumun_gate,
    'aeryeonjeong': aeryeonjeong_pavilion,
    'jondeokjeong': jondeokjeong_pavilion,
    'gwallamjeong': gwallamjeong_pavilion,
}


def load_canonical_tex(name, fallback_fn):
    """공유 JPEG(tex/palace-*.jpg)를 그대로 읽어 MD5를 유지한다. 없을 때만 새로 생성."""
    for base_dir in (OUT, os.path.join(ROOT, 'public', 'models', 'heroes')):
        p = os.path.join(base_dir, 'tex', name + '.jpg')
        if os.path.exists(p):
            img = bpy.data.images.load(p, check_existing=True)
            img.name = name
            return img, True
    return save_png(name, fallback_fn()), False


def run(pid, atlas_img, giwa_img, use_auto_img=False):
    global ATL, GIWA, GLOW, COLL, FAR, RT_Y_CLAMP
    ATL, GIWA, GLOW, COLL, FAR = Acc(), Acc(), Acc(), [], []
    set_layout(pid in ROYAL_PIDS)
    is_royal = pid in ROYAL_TOMB_PIDS
    tomb_lod = 'medium' if pid in ('seonjeongneung', 'heoninneung') else 'high'
    RT_Y_CLAMP = -19.18 if pid == 'seonjeongneung' else -19.5
    data = json.load(open(os.path.join(BUILD, pid + '.json')))
    top = 0
    gate = heung_records(data) if pid == 'gyeongbokgung' else None
    plat = []
    if pid in RICH_SITES: top = rich_site(pid, data)
    for b in data['buildings'] if pid not in RICH_SITES else ():
        if gate and b.get('osm') in HEUNG_PARTS:
            continue
        if b is gate:
            r = dict(b['rects'][0])
            if math.cos(r['a']) < 0:
                r['a'] += math.pi
            r['f'] = 1
            top = max(top, building(b, r, 1, heung=plat))
            continue
        try:
            if is_royal and b.get('royalRole') == 'jeongjagak':
                top = max(top, royal_jeongjagak(b, lod=tomb_lod))
                continue
            if is_royal and b.get('royalRole') == 'bigak':
                pts = b['poly']
                cx = sum(p[0] for p in pts) / len(pts)
                cz = sum(p[1] for p in pts) / len(pts)
                r0 = b['rects'][0]
                bspec = {
                    'x': cx, 'z': cz, 'a': b.get('tombAxis', r0['a']),
                    'w': r0['w'], 'd': r0['d'],
                    'g0': b['g0'], 'g1': b['g1'],
                    'monumental': b.get('monumental', False),
                    'doubleStele': False,
                }
                top = max(top, royal_bigak(bspec, lod=tomb_lod))
                continue
            k = b['kind']
            if k in SPECIAL_BUILDERS:
                top = max(top, SPECIAL_BUILDERS[k](b))
                continue
            if k == 'hex':
                top = max(top, hex_pavilion(b))
                continue
            rects = b['rects']
            if k == 'raised':
                rects = [max(rects, key=lambda r: r['w'] * r['d'])]
            if is_royal and len(rects) > 1:
                # Non-tomb multi-rect service buildings (e.g., Seonjeongneung park corridors): keep largest non-overlapping wing cleanly
                rects = [max(rects, key=lambda r: r['w'] * r['d'])]
            for r in rects:
                if b.get('court'):
                    top = max(top, building(b, r, len(rects), royal_tomb=is_royal, plat=plat))
                else:
                    top = max(top, minga(b, r) if b.get('folk') else building(b, r, len(rects), royal_tomb=is_royal))
        except Exception as ex:  # 한 동 실패가 전체를 막지 않게
            print('skip', b['name'], ex)
    palace_bridge(pid,plat)
    walls(data, no_overlap=is_royal)
    top = max(top, features(data, royal_tomb=is_royal, tomb_lod=tomb_lod))
    for ob in list(bpy.context.scene.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for me in list(bpy.data.meshes):
        if me.users == 0:
            bpy.data.meshes.remove(me)
    for ma in list(bpy.data.materials):
        if ma.users == 0:
            bpy.data.materials.remove(ma)
    extra = {}
    if ROYAL_MODE:
        tex = lambda n: load_canonical_tex(n, None)[0]
        atlas_img, extra = tex('palace-royal'), dict(glow=tex('palace-royal-glow'))
    mA = material('Palace_Atlas', atlas_img, 0.78, repeat=True, **extra)
    mG = material('Palace_Giwa', giwa_img, 0.72, normal=tex('palace-giwa-n') if ROYAL_MODE else None)
    mE = material('Night_Emissive', None, 0.4, emissive=C_GLOW)
    obs = [make_obj('palace_atlas', ATL, mA), make_obj('palace_giwa', GIWA, mG, smooth=True), make_obj('palace_glow', GLOW, mE)]
    out = os.path.join(OUT, f'palace-{pid}.glb')
    bpy.ops.object.select_all(action='DESELECT')
    for ob in obs:
        if ob: ob.select_set(True)
    props = bpy.ops.export_scene.gltf.get_rna_type().properties
    ex_kw = dict(
        filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
        export_normals=True, export_texcoords=True, export_materials='EXPORT',
    )
    if use_auto_img:
        ex_kw['export_image_format'] = 'AUTO'
    else:
        ex_kw['export_image_format'] = 'JPEG'
        if 'export_jpeg_quality' in props:
            ex_kw['export_jpeg_quality'] = 86
        if 'export_image_quality' in props:
            ex_kw['export_image_quality'] = 86
    if 'export_vertex_color' in props:
        ex_kw['export_vertex_color'] = 'ACTIVE'
        if 'export_all_vertex_colors' in props:
            ex_kw['export_all_vertex_colors'] = False
    elif 'export_colors' in props:
        ex_kw['export_colors'] = True
    bpy.ops.export_scene.gltf(**ex_kw)
    tri = sum(len(a.f) for a in (ATL, GIWA, GLOW))
    meta = {'id': pid, 'coll': COLL, 'far': FAR, 'top': round(top, 2), 'faces': tri, 'verts': len(ATL.v) + len(GIWA.v) + len(GLOW.v)}
    if plat:
        meta['plat'] = plat
    json.dump(meta, open(os.path.join(BUILD, pid + '.meta.json'), 'w'))
    print(pid, 'faces', tri, 'verts', meta['verts'], 'coll', len(COLL), 'far', len(FAR), '->', out)


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    ids = []
    i_arg = 0
    while i_arg < len(argv):
        if argv[i_arg] == '--in-dir' and i_arg + 1 < len(argv):
            BUILD = os.path.abspath(argv[i_arg + 1])
            i_arg += 2
        elif argv[i_arg] == '--out-dir' and i_arg + 1 < len(argv):
            OUT = os.path.abspath(argv[i_arg + 1])
            i_arg += 2
        else:
            ids.append(argv[i_arg])
            i_arg += 1
    ids = ids or [f[:-5] for f in sorted(os.listdir(BUILD)) if f.endswith('.json') and not f.endswith('.meta.json')]
    os.makedirs(OUT, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    atlas, auto_a = load_canonical_tex('palace-atlas', make_atlas)
    giwa, auto_g = load_canonical_tex('palace-giwa', make_giwa)
    for pid in ids:
        if 'palace-' + pid in STANDALONE and os.path.samefile(OUT, os.path.join(ROOT, 'public/models/heroes')):
            continue
        run(pid, atlas, giwa, use_auto_img=(auto_a and auto_g))
