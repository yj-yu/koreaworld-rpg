"""
scripts/blender/gen_arch_models.py — [ARCH-2] 건물 아키타입 정규화 GLB (ARCH-1 군집 ID 1~20 전체)

규격 (ARCH-3 인스턴싱 엔진 계약):
  - 노드 'body': 바닥 1×1(x,z ∈ [-0.5, 0.5], 중심 원점), 높이 1(y ∈ [0, 1]), +Y 위.
    인스턴스는 (w, h, d)로 비균등 스케일. 외벽은 평면 + 얕은 디테일(돌출 ≤ 0.012 정규화 단위), 지오메트리 창 없음.
    UV: 각 벽면 u ∈ [0,1](벽 가로), v ∈ [0,1](높이) — 셰이더가 w*d,h(m)를 곱해 창 격자를 만든다.
  - 노드 'roof': translation y = 1(몸체 상단). 가로(x,z)는 정규화, 세로(y)는 미터 고정 —
    엔진은 (w, 1, d)로만 스케일하고 y = h에 놓는다. extras.roofH = 지붕 최고 높이(m), extras.scaleY = false.
  - 머티리얼 1개(정점색, 선형 RGB) 공유: 몸체는 밝은 중성색(인스턴스 외벽 팔레트 곱셈용), 기단,상가,지붕은 고정 톤.
  - 아키타입당 삼각형 ≤ 300.
  - [ARCH-2c] 커버리지 상위 5개(ID 1~5)에 main 변형(_v1,_v2, gen-arch-variants.mjs)과 겹치지 않는 고유 변형을
    `<id>_v3`부터 내고(같은 아틀라스,머티리얼,계약), building-archetypes.json에 정수 `variants`(엔진용 변형 수),
    `variantList`(v별 출처),최상위 `variantSelect`를 기록한다.
  - [ARCH-2b] 공용 창 패턴 아틀라스 `atlas.png`(1024², 4×4 셀) 1장을 20종이 공유한다. RGB = 주간 색(창틀,유리,
    벽은 흰색이라 정점색을 곱함), A = 야간 발광 마스크(0 = 벽, 0.5~1 = 창 유리, (A−0.5)×2 = 창별 난수).
    TEXCOORD_0은 패턴 셀 선택용: 면 네 모서리를 해당 셀의 안쪽 영역에 펼친다(미리보기,폴백).
    월드 스케일 타일링은 ARCH-3 셰이더가 cell = floor(uv × 4)로 셀을 고르고 fract(월드 좌표 / 타일 m)로 반복한다.
    셀 배치,타일 실치수(m),안쪽 영역은 `atlas.json`에 기록한다. GLB는 `atlas.png`를 외부 URI로 참조한다.
치수,지붕형은 ARCH-1 군집 중앙값과 서울 저층 주거 일반 형태의 절차적 추정(실측 아님).

Usage:
  blender --background --factory-startup --python scripts/blender/gen_arch_models.py [-- --render out.png [--ids 1-8|9-20|3,5] [--variants] [--night]]
  blender --background --factory-startup --python-exit-code 1 --python scripts/blender/gen_arch_models.py -- --arch7
"""
import json
import math
import os
import struct
import sys
import zlib
import bpy
import bmesh
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.environ.get("ARCH_OUT") or os.path.join(ROOT, "public", "models", "arch")
TRI_MAX = 300

# 정점색 (선형 RGB 근사) — 몸체는 인스턴스 팔레트를 곱할 수 있게 밝게
WALL = (0.86, 0.85, 0.82)
PLINTH = (0.42, 0.41, 0.40)
TRIM = (0.93, 0.93, 0.91)
SHOP = (0.10, 0.12, 0.14)
FASCIA = (0.78, 0.76, 0.72)
SLAB = (0.70, 0.70, 0.68)
ROOF_FLAT = (0.46, 0.50, 0.47)     # 녹색 방수 도장 옥상
PARAPET = (0.80, 0.79, 0.76)
PENT = (0.82, 0.81, 0.78)
TANK = (0.20, 0.36, 0.62)
TILE = (0.20, 0.23, 0.27)          # 회청 기와/금속 기와
TILE_RED = (0.42, 0.16, 0.11)
METAL_ROOF = (0.36, 0.42, 0.48)     # 공장 칼라강판
CORE = (0.84, 0.83, 0.80)          # 승강기,계단 코어
CANOPY = (0.62, 0.64, 0.66)
DOOR_IND = (0.48, 0.50, 0.52)      # 셔터,화물 문
CROSS = (0.95, 0.95, 0.93)


# ── [ARCH-2b] 공용 창 패턴 아틀라스 ─────────────────────────────
ATLAS_PX, GRID = 1024, 4
CELL = ATLAS_PX // GRID          # 256
PAD = 8                          # 셀 가장자리 랩 패딩(밉맵 번짐 방지) — 안쪽 240px가 반복 단위
INNER = CELL - 2 * PAD
GLASS = (0.26, 0.31, 0.37)
GLASS_SHOP = (0.16, 0.20, 0.24)
FRAME = (0.93, 0.93, 0.92)
FRAME_DK = (0.34, 0.35, 0.37)
SILL = (0.78, 0.78, 0.76)
BAND = (0.84, 0.84, 0.82)


class Canvas:
    """타일 하나의 안쪽(INNER²) RGBA 캔버스. 좌표는 미터, 원점 = 층 상단 왼쪽(이미지 방향)."""

    def __init__(self, w_m, h_m):
        import numpy as np
        self.np = np
        self.w, self.h = w_m, h_m
        self.a = np.zeros((INNER, INNER, 4), dtype=np.float32)
        self.a[..., :3] = 1.0  # 흰 벽(정점색이 곱해짐), A = 0
        self.k = 0

    def night_rand(self):
        """창별 야간 값: 0.5 + 0.5 × 황금비 수열(결정적, 고르게 분산)."""
        return (128 + int(((self.k * 0.6180339887 + 0.29) % 1.0) * 127)) / 255.0

    def px(self, x, y):
        return int(round(x / self.w * INNER)), int(round(y / self.h * INNER))

    def rect(self, x0, y0, x1, y1, col, night=None):
        (i0, j0), (i1, j1) = self.px(x0, y0), self.px(x1, y1)
        self.a[j0:j1, i0:i1, :3] = col
        if night is not None:
            self.a[j0:j1, i0:i1, 3] = night

    def window(self, x0, y0, x1, y1, frame=0.06, mull_x=(), mull_y=(), glass=GLASS, fcol=FRAME, lit=True):
        """창: 틀 + 유리(창마다 다른 야간 난수 A ∈ [0.5, 1]) + 멀리언."""
        self.rect(x0, y0, x1, y1, fcol, 0.0)
        self.k += 1
        a = self.night_rand() if lit else 0.0
        self.rect(x0 + frame, y0 + frame, x1 - frame, y1 - frame, glass, a)
        for mx in mull_x:
            self.rect(mx - frame / 2, y0, mx + frame / 2, y1, fcol, 0.0)
        for my in mull_y:
            self.rect(x0, my - frame / 2, x1, my + frame / 2, fcol, 0.0)

    def arch_window(self, cx, wdt, y_top, y1, glass, fcol=FRAME):
        np = self.np
        r = wdt / 2
        self.window(cx - r, y_top + r, cx + r, y1, glass=glass, fcol=fcol, mull_y=(y_top + r + (y1 - y_top - r) * 0.5,))
        a = self.night_rand()
        (i0, j0), (i1, j1) = self.px(cx - r, y_top), self.px(cx + r, y_top + r)
        ii, jj = np.meshgrid(np.arange(i0, i1), np.arange(j0, j1 + 1))
        ccx, ccy = (i0 + i1) / 2, j1
        d = np.hypot(ii - ccx, ccy - jj)
        rr = (i1 - i0) / 2
        sel_f = d <= rr
        sel_g = d <= rr - 0.06 / self.w * INNER
        sub = self.a[j0:j1 + 1, i0:i1]
        sub[sel_f, :3] = fcol; sub[sel_f, 3] = 0.0
        sub[sel_g, :3] = glass; sub[sel_g, 3] = a


def t_res_a(c):   # 다세대 표준창: 슬래브 띠 + 1.4m 창 + 창대
    c.rect(0, 0, c.w, 0.22, BAND)
    c.window(0.8, 0.75, 2.2, 1.95, mull_x=(1.5,))
    c.rect(0.72, 1.95, 2.28, 2.03, SILL)

def t_res_b(c):   # 빌라 와이드창 + 난간
    c.rect(0, 0, c.w, 0.22, BAND)
    c.window(0.4, 0.6, 3.0, 2.0, mull_x=(1.27, 2.13))
    for i in range(14):
        x = 0.45 + i * 0.18
        c.rect(x, 1.55, x + 0.03, 2.0, FRAME_DK)
    c.rect(0.4, 1.52, 3.0, 1.57, FRAME_DK)

def t_apt(c):     # 아파트 발코니 전면 유리 + 발코니 벽
    c.rect(0, 0, c.w, 0.18, BAND)
    c.window(0.15, 0.35, 2.85, 2.3, frame=0.05, mull_x=(1.05, 1.95), mull_y=(1.3,))
    c.rect(0, 2.3, c.w, 2.36, SILL)

def t_office_ribbon(c):  # 띠창(업무,상가 상층): 스팬드럴 + 수평 유리 띠
    c.rect(0, 0, c.w, 1.0, BAND)
    c.window(0.0, 1.0, c.w, 3.0, frame=0.05, mull_x=(1.2, 2.4), fcol=FRAME_DK)
    c.rect(0, 3.0, c.w, c.h, BAND)

def t_office_grid(c):    # 커튼월 격자
    c.window(0.0, 0.0, c.w, 3.2, frame=0.06, mull_x=(1.5,), mull_y=(0.9,), fcol=FRAME_DK)
    c.rect(0, 3.2, c.w, c.h, (0.30, 0.33, 0.37), 0.0)

def t_shop(c):    # 1층 상가: 간판 페시아 + 전면 유리 + 걸레받이
    c.rect(0, 0, c.w, 0.9, FRAME, 0.0)
    c.window(0.0, 0.9, c.w, 3.8, frame=0.07, mull_x=(1.33, 2.67), glass=GLASS_SHOP, fcol=FRAME_DK)
    c.a[c.px(0, 0.9)[1]:c.px(0, 3.8)[1], :, 3] = np_max(c.a[c.px(0, 0.9)[1]:c.px(0, 3.8)[1], :, 3], 0.9)
    c.rect(0, 3.8, c.w, c.h, (0.28, 0.28, 0.29), 0.0)

def t_res_side(c):  # 측벽 소형창(욕실,계단실)
    c.rect(0, 0, c.w, 0.22, BAND)
    c.window(1.2, 0.9, 1.8, 1.5, frame=0.05)

def t_school(c):  # 학교 교실창: 3분할 + 창대 띠
    c.rect(0, 0, c.w, 0.5, BAND)
    c.window(0.2, 0.9, 3.4, 2.9, frame=0.06, mull_x=(1.27, 2.33), mull_y=(1.5,))
    c.rect(0, 2.9, c.w, 3.05, SILL)

def t_industrial(c):  # 공장: 골강판 세로 줄 + 상부 띠창
    for i in range(int(c.w / 0.2)):
        x = i * 0.2
        c.rect(x, 0, x + 0.04, c.h, (0.86, 0.87, 0.88))
    c.window(0.4, 0.3, 3.6, 0.9, frame=0.05, mull_x=(1.47, 2.53), fcol=FRAME_DK)

def t_church(c):  # 종교: 세장 아치창(색유리 톤)
    c.arch_window(1.5, 1.0, 1.0, 3.8, glass=(0.30, 0.27, 0.42))

def t_door(c):    # 유리 현관문(양여닫이)
    c.rect(0, 0, c.w, c.h, FRAME_DK, 0.0)
    c.window(0.1, 0.1, c.w - 0.1, c.h, frame=0.08, mull_x=(c.w / 2,), glass=GLASS_SHOP, fcol=FRAME_DK)

def t_shutter(c): # 셔터: 수평 슬랫
    c.rect(0, 0, c.w, c.h, (0.80, 0.81, 0.82), 0.0)
    for i in range(int(c.h / 0.12)):
        y = i * 0.12
        c.rect(0, y, c.w, y + 0.025, (0.62, 0.63, 0.65))

def t_solid(c):   # 무늬 없음(지붕,기단,파라펫,부속): 정점색 그대로, 야간 0
    pass


def np_max(a, v):
    import numpy as np
    return np.where(a > 0, np.maximum(a, v), a)


# (이름, 셀 열, 셀 행[이미지 위→아래], 타일 실치수 w×h m, 그리기)
TILES = [
    ("res-a", 0, 0, 3.0, 2.8, t_res_a), ("res-b", 1, 0, 3.4, 2.8, t_res_b),
    ("apt", 2, 0, 3.0, 2.8, t_apt), ("res-side", 3, 0, 3.0, 2.8, t_res_side),
    ("office-ribbon", 0, 1, 3.6, 3.6, t_office_ribbon), ("office-grid", 1, 1, 3.0, 3.6, t_office_grid),
    ("school", 2, 1, 3.6, 3.6, t_school), ("industrial", 3, 1, 4.0, 3.5, t_industrial),
    ("shop", 0, 2, 4.0, 4.0, t_shop), ("door", 1, 2, 2.4, 2.6, t_door),
    ("shutter", 2, 2, 3.0, 3.0, t_shutter), ("church", 3, 2, 3.0, 4.5, t_church),
    ("solid", 0, 3, 1.0, 1.0, t_solid), ("reserved-13", 1, 3, 1.0, 1.0, t_solid),
    ("reserved-14", 2, 3, 1.0, 1.0, t_solid), ("reserved-15", 3, 3, 1.0, 1.0, t_solid),
]
TILE_BY_NAME = {t[0]: t for t in TILES}

# 아키타입별 벽면 패턴 (상층 외벽). 상가 띠,현관,셔터 면은 부품이 직접 지정, 나머지는 solid.
ARCH_WALL_TILE = {
    1: "res-a", 2: "res-b", 3: "office-ribbon", 4: "res-a", 5: "res-b", 6: "res-a", 7: "res-b", 8: "res-b",
    9: "res-a", 10: "office-ribbon", 11: "office-ribbon", 12: "office-grid", 13: "office-ribbon", 14: "apt",
    15: "apt", 16: "apt", 17: "school", 18: "office-grid", 19: "industrial", 20: "church",
}
RESIDUAL_WALL_TILE = {
    21: "res-a", 22: "res-b", 23: "office-grid", 24: "res-b", 25: "office-grid",
    26: "apt", 27: "school", 28: "office-ribbon", 29: "industrial", 30: "church",
}


def build_atlas(out_dir):
    """아틀라스 PNG(RGBA8, 직선 알파) + atlas.json을 결정적으로 생성."""
    import numpy as np
    img = np.zeros((ATLAS_PX, ATLAS_PX, 4), dtype=np.float32)
    meta = []
    for name, cx, cy, wm, hm, fn in TILES:
        c = Canvas(wm, hm)
        fn(c)
        tile = np.pad(c.a, ((PAD, PAD), (PAD, PAD), (0, 0)), mode="wrap")  # 랩 패딩 = 반복 이음매 연속
        img[cy * CELL:(cy + 1) * CELL, cx * CELL:(cx + 1) * CELL] = tile
        u0, v0 = (cx * CELL + PAD) / ATLAS_PX, (cy * CELL + PAD) / ATLAS_PX
        meta.append({"name": name, "cell": [cx, cy], "inner": [round(u0, 6), round(v0, 6), round(u0 + INNER / ATLAS_PX, 6), round(v0 + INNER / ATLAS_PX, 6)],
                     "meters": [wm, hm], "night": bool((c.a[..., 3] > 0).any())})
    raw8 = np.clip(np.round(img * 255), 0, 255).astype(np.uint8)
    rows = b"".join(b"\x00" + raw8[y].tobytes() for y in range(ATLAS_PX))
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xffffffff)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", ATLAS_PX, ATLAS_PX, 8, 6, 0, 0, 0)) \
        + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b"")
    with open(os.path.join(out_dir, "atlas.png"), "wb") as f:
        f.write(png)
    catalogue_path = os.path.join(ROOT, "public", "data", "building-archetypes.json")
    with open(catalogue_path, encoding="utf-8") as f:
        extra_tiles = {a["id"]: ("res-b" if a["id"] >= 39 else tall_wall_tile(a))
                       for a in json.load(f)["archetypes"] if 31 <= a["id"] <= 46}
    doc = {
        "image": "atlas.png", "size": ATLAS_PX, "grid": GRID, "cellPx": CELL, "padPx": PAD,
        "uvOrigin": "top-left (glTF)",
        "channels": {"rgb": "주간 색(sRGB). 벽 = 흰색 → 정점색,인스턴스 팔레트 곱", "a": "야간 발광 마스크: 0 = 비발광, ≥0.5 = 창 유리, (a−0.5)×2 = 창별 난수(점등 임계값용). 머티리얼 alphaMode는 OPAQUE"},
        "shader": "(cx, cy) = floor(uv0 × grid); s = fract(벽 가로 m / meters[0]); t = fract(지면 위 높이 m / meters[1]) (아래→위); inner = cellPx − 2,padPx; atlasUV = ((cx,cellPx + padPx + s,inner) / size, (cy,cellPx + padPx + (1 − t),inner) / size) — glTF 위→아래 v",
        "tiles": meta, "archWall": {**ARCH_WALL_TILE, **{
            aid: tile for aid, tile in {**RESIDUAL_WALL_TILE, **extra_tiles}.items()
            if os.path.isfile(os.path.join(out_dir, f"{aid}.glb"))
        }},
    }
    with open(os.path.join(out_dir, "atlas.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(doc, f, ensure_ascii=False, indent=1)
        f.write("\n")
    return len(png)


def tile_uv(name, s, t):
    """셀 안쪽 영역 위 (s 왼→오, t 아래→위) → Blender UV(원점 왼쪽 아래; glTF 내보내기에서 v 뒤집힘)."""
    _, cx, cy, _, _, _ = TILE_BY_NAME[name]
    u = (cx * CELL + PAD + s * INNER) / ATLAS_PX
    v_img = (cy * CELL + PAD + (1.0 - t) * INNER) / ATLAS_PX
    return (u, 1.0 - v_img)


class Mesh:
    """얼굴 단위 색,UV를 쌓는 경량 빌더 (bmesh로 최종 변환)."""

    def __init__(self):
        self.v, self.f = [], []  # f: (indices, color, uvs|None, tile|None)

    def quad(self, a, b, c, d, col, uv=None, tile=None):
        i = len(self.v)
        self.v += [a, b, c, d]
        self.f.append(((i, i + 1, i + 2, i + 3), col, uv, tile))

    def tri(self, a, b, c, col):
        i = len(self.v)
        self.v += [a, b, c]
        self.f.append(((i, i + 1, i + 2), col, None, None))

    def box(self, x0, x1, y0, y1, z0, z1, col, top=True, bottom=False, sides="nesw", tile=None):
        # Blender 좌표: x 동, y 북(앞면 = -y), z 위. tile은 옆면에만 적용(상,하판은 solid)
        if "s" in sides: self.quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), col, tile=tile)
        if "n" in sides: self.quad((x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1), col, tile=tile)
        if "w" in sides: self.quad((x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1), col, tile=tile)
        if "e" in sides: self.quad((x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1), col, tile=tile)
        if top: self.quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), col)
        if bottom: self.quad((x0, y1, z0), (x1, y1, z0), (x1, y0, z0), (x0, y0, z0), col)

    def walls(self, z0, z1, col, inset=0.0):
        """정규화 몸체 4면(UV: 벽 가로 u, 높이 v)."""
        a, b = -0.5 + inset, 0.5 - inset
        uv = lambda: [(0, z0), (1, z0), (1, z1), (0, z1)]
        self.quad((a, a, z0), (b, a, z0), (b, a, z1), (a, a, z1), col, uv())
        self.quad((b, a, z0), (b, b, z0), (b, b, z1), (b, a, z1), col, uv())
        self.quad((b, b, z0), (a, b, z0), (a, b, z1), (b, b, z1), col, uv())
        self.quad((a, b, z0), (a, a, z0), (a, a, z1), (a, b, z1), col, uv())

    def cyl(self, cx, cy, r, z0, z1, segs, col):
        pts = [(cx + r * math.cos(2 * math.pi * i / segs), cy + r * math.sin(2 * math.pi * i / segs)) for i in range(segs)]
        for i in range(segs):
            (ax, ay), (bx, by) = pts[i], pts[(i + 1) % segs]
            self.quad((ax, ay, z0), (bx, by, z0), (bx, by, z1), (ax, ay, z1), col)
        for i in range(1, segs - 1):
            self.tri((pts[0][0], pts[0][1], z1), (pts[i][0], pts[i][1], z1), (pts[i + 1][0], pts[i + 1][1], z1), col)

    def tris(self):
        return sum(len(f[0]) - 2 for f in self.f)


def poly_walls(m, pts, z0, z1, col, uv=True):
    """직교 다각형(반시계, Blender xy) 외벽. u = 벽 축 방향 정규화 좌표(+0.5) → 셰이더 창 격자가 w*d 비율 유지."""
    n = len(pts)
    for i in range(n):
        (ax, ay), (bx, by) = pts[i], pts[(i + 1) % n]
        ua, ub = (ax + 0.5, bx + 0.5) if abs(bx - ax) > abs(by - ay) else (ay + 0.5, by + 0.5)
        if ub < ua: ua, ub = 1 - ua, 1 - ub
        m.quad((ax, ay, z0), (bx, by, z0), (bx, by, z1), (ax, ay, z1), col, [(ua, z0), (ub, z0), (ub, z1), (ua, z1)] if uv else None)


def poly_inset(pts, t):
    """직교 다각형 안쪽 오프셋(반시계) — 각 정점에서 인접 두 변의 내향 법선 합만큼 이동."""
    n, out = len(pts), []
    for i in range(n):
        (px, py), (cx, cy), (nx_, ny_) = pts[i - 1], pts[i], pts[(i + 1) % n]
        def nrm(ax, ay, bx, by):
            dx, dy = bx - ax, by - ay; L = math.hypot(dx, dy); return (-dy / L, dx / L)
        n1, n2 = nrm(px, py, cx, cy), nrm(cx, cy, nx_, ny_)
        out.append((cx + t * (n1[0] + n2[0]), cy + t * (n1[1] + n2[1])))
    return out


def poly_cap(m, pts, z, col, down=False):
    """직교 다각형 상판: 볼록 분해 없이 x 슬랩 분할(축 정렬 사각형 띠)로 채운다."""
    xs = sorted(set(round(p[0], 6) for p in pts))
    for x0, x1 in zip(xs, xs[1:]):
        xm = (x0 + x1) / 2
        ys = []
        n = len(pts)
        for i in range(n):
            (ax, ay), (bx, by) = pts[i], pts[(i + 1) % n]
            if abs(ax - bx) < 1e-9 and False: continue
            if (ay == by) and min(ax, bx) < xm < max(ax, bx): ys.append(ay)
        ys.sort()
        for y0, y1 in zip(ys[0::2], ys[1::2]):
            if down: m.quad((x0, y1, z), (x1, y1, z), (x1, y0, z), (x0, y0, z), col)
            else: m.quad((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), col)


# ㄱ자(복합형) 평면: 앞면(-y) 전폭, 뒤 오른쪽 날개만 깊게 — 바닥 1×1 안
L_PLAN = [(-0.5, -0.5), (0.5, -0.5), (0.5, 0.5), (0.05, 0.5), (0.05, 0.0), (-0.5, 0.0)]


# ── 몸체 부품 ────────────────────────────────────────────────
def body_common(m, plinth=0.06):
    m.walls(plinth, 1.0, WALL)
    m.walls(0.0, plinth, PLINTH, inset=-0.006)  # 기단 0.6% 돌출
    m.box(-0.5, 0.5, -0.5, 0.5, 0.999, 1.0, SLAB, top=True, sides="")  # 상부 마감(지붕 아래 틈 방지)


def entrance(m, x=0.0, wdt=0.22, z=0.30):
    # 앞면(-y) 공동현관 캔틸레버 캐노피(얕음) + 문 면
    m.box(x - wdt / 2, x + wdt / 2, -0.512, -0.5, z, z + 0.02, TRIM, top=True, bottom=True)
    m.quad((x - wdt * 0.35, -0.5005, 0.0), (x + wdt * 0.35, -0.5005, 0.0), (x + wdt * 0.35, -0.5005, z), (x - wdt * 0.35, -0.5005, z), SHOP, tile="door")


def shopfront(m, z1=0.27, faces=("s", "w", "e")):
    # 1층 상가 띠(앞면,좌우 면): 어두운 유리 면 + 간판 페시아(색은 셰이더/간판 시스템이 덮음)
    for sides in faces:
        m.box(-0.5005, 0.5005, -0.5005, 0.5005, 0.0, z1, SHOP, top=False, sides=sides, tile="shop")
        m.box(-0.508, 0.508, -0.508, 0.508, z1, z1 + 0.05, FASCIA, top=False, bottom=True, sides=sides)


def balcony_bands(m, floors, side="s", x0=-0.46, x1=0.46, t=0.012):
    for f in range(1, floors):
        z = f / floors
        if side == "s":
            m.box(x0, x1, -0.5 - t, -0.5, z - t, z + t, TRIM, top=True, bottom=True, sides="sew")
        else:  # 뒷면(+y)
            m.box(x0, x1, 0.5, 0.5 + t, z - t, z + t, TRIM, top=True, bottom=True, sides="new")


def floor_bands(m, floors, t=0.006, hgt=0.010, col=TRIM):
    """층 슬래브 띠(4면, 얕음) — 학교,업무 건물 수평 스팬드럴."""
    for f in range(1, floors):
        z = f / floors
        m.box(-0.5 - t, 0.5 + t, -0.5 - t, 0.5 + t, z - hgt, z + hgt, col, top=True, bottom=True)


def canopy(m, x0, x1, z, depth=0.06, col=CANOPY, cols=True):
    """앞면 대형 캐노피(공공,교통) + 기둥 2."""
    m.box(x0, x1, -0.5 - depth, -0.5, z, z + 0.025, col, top=True, bottom=True)
    if cols:
        for x in (x0 + 0.02, x1 - 0.03):
            m.box(x, x + 0.012, -0.5 - depth, -0.5 - depth + 0.01, 0.0, z, col, top=False, sides="sewn")


def cargo_doors(m, n, z1=0.55, col=DOOR_IND):
    for i in range(n):
        x = -0.5 + (i + 0.5) / n
        m.quad((x - 0.32 / n, -0.5005, 0.0), (x + 0.32 / n, -0.5005, 0.0), (x + 0.32 / n, -0.5005, z1), (x - 0.32 / n, -0.5005, z1), col, tile="shutter")


# ── 지붕 (x,y 정규화, z 미터) ────────────────────────────────
def roof_flat(m, parapet=0.9, t=0.03, pent=None, tank=None):
    m.box(-0.5, 0.5, -0.5, 0.5, 0.0, 0.08, ROOF_FLAT, top=True, sides="")
    a, b = -0.5, 0.5
    # 파라펫 (외면 + 내면 + 상판)
    m.box(a, b, a, a + t, 0.0, parapet, PARAPET)
    m.box(a, b, b - t, b, 0.0, parapet, PARAPET)
    m.box(a, a + t, a + t, b - t, 0.0, parapet, PARAPET, sides="we")
    m.box(b - t, b, a + t, b - t, 0.0, parapet, PARAPET, sides="we")
    for (x0, x1, y0, y1, h) in (pent or []):
        m.box(x0, x1, y0, y1, 0.0, h, PENT)
    for (cx, cy, r, h) in (tank or []):
        m.box(cx - r * 1.1, cx + r * 1.1, cy - r * 1.1, cy + r * 1.1, 0.0, 0.3, PLINTH, top=True)
        m.cyl(cx, cy, r, 0.3, 0.3 + h, 8, TANK)
    return max([parapet] + [p[4] for p in (pent or [])] + [0.3 + t_[3] for t_ in (tank or [])])


def roof_flat_poly(m, pts, parapet=1.2, t=0.025, cores=()):
    """직교 다각형 평지붕: 슬래브 + 파라펫(외벽,내벽,상판) + 코어(옥탑)."""
    inn = poly_inset(pts, t)
    poly_cap(m, inn, 0.08, ROOF_FLAT)
    poly_walls(m, pts, 0.0, parapet, PARAPET, uv=False)
    rev = list(reversed(inn))
    poly_walls(m, rev, 0.08, parapet, PARAPET, uv=False)
    n = len(pts)
    for i in range(n):
        (ax, ay), (bx, by) = pts[i], pts[(i + 1) % n]
        (cx, cy), (dx, dy) = inn[(i + 1) % n], inn[i]
        m.quad((ax, ay, parapet), (bx, by, parapet), (cx, cy, parapet), (dx, dy, parapet), PARAPET)
    for (x0, x1, y0, y1, h) in cores:
        m.box(x0, x1, y0, y1, 0.0, h, CORE)
    return max([parapet] + [c[4] for c in cores])


def roof_gable(m, rise, over=0.04, col=TILE, base=0.0):
    a, b = -0.5 - over, 0.5 + over
    zr = base + rise
    # 처마 밑면 + 경사면 2 + 박공벽 2 (용마루 x축 = 긴 변 w)
    m.quad((a, a, base), (a, b, base), (b, b, base), (b, a, base), PLINTH)
    m.quad((a, a, base), (b, a, base), (b, 0, zr), (a, 0, zr), col)
    m.quad((b, b, base), (a, b, base), (a, 0, zr), (b, 0, zr), col)
    m.tri((-0.5, -0.5, base), (-0.5, 0.5, base), (-0.5, 0.0, zr - rise * over * 2), WALL)
    m.tri((0.5, 0.5, base), (0.5, -0.5, base), (0.5, 0.0, zr - rise * over * 2), WALL)
    m.box(a, b, -0.008, 0.008, zr - 0.02, zr + 0.12, TILE, top=True)  # 용마루
    return zr + 0.12


def roof_hip(m, rise, over=0.04, col=TILE):
    a, b = -0.5 - over, 0.5 + over
    r0, r1 = -0.22, 0.22  # 용마루 x 범위
    m.quad((a, a, 0), (a, b, 0), (b, b, 0), (b, a, 0), PLINTH)
    m.quad((a, a, 0), (b, a, 0), (r1, 0, rise), (r0, 0, rise), col)
    m.quad((b, b, 0), (a, b, 0), (r0, 0, rise), (r1, 0, rise), col)
    m.tri((a, b, 0), (a, a, 0), (r0, 0, rise), col)
    m.tri((b, a, 0), (b, b, 0), (r1, 0, rise), col)
    return rise


def spire(m, cx, cy, half, z0, z1, top, col=PENT, cap=TILE):
    """정방형 종탑(상자) + 첨탑(사각뿔). half는 정규화, 높이는 미터."""
    m.box(cx - half, cx + half, cy - half, cy + half, z0, z1, col)
    a, b, c, d = (cx - half, cy - half, z1), (cx + half, cy - half, z1), (cx + half, cy + half, z1), (cx - half, cy + half, z1)
    apex = (cx, cy, top)
    m.tri(a, b, apex, cap); m.tri(b, c, apex, cap); m.tri(c, d, apex, cap); m.tri(d, a, apex, cap)
    m.box(cx - 0.004, cx + 0.004, cy - 0.004, cy + 0.004, top, top + 1.4, CROSS, top=True)
    return top + 1.4


# ── 아키타입 정의 (ARCH-1 ID → 몸체,지붕) ───────────────────────
def a1(b, r):  # 직사각형 저층 주거 3층형 (11.4×9.1×7.5) — 평지붕 파라펫 + 계단 옥탑
    body_common(b); entrance(b)
    return roof_flat(r, pent=[(0.12, 0.42, -0.1, 0.3, 2.6)])

def a2(b, r):  # 직사각형 저층 주거 3층형 (11.7×8.8×9.5) — 필로티 다세대: 옥탑 + 물탱크
    body_common(b, plinth=0.04)
    b.quad((-0.42, -0.5006, 0.04), (0.42, -0.5006, 0.04), (0.42, -0.5006, 0.26), (-0.42, -0.5006, 0.26), SHOP)  # 1층 필로티 음영 면
    entrance(b, x=0.3, wdt=0.16, z=0.26)
    return roof_flat(r, pent=[(-0.42, -0.12, 0.05, 0.42, 2.6)], tank=[(0.3, 0.25, 0.07, 1.3)])

def a3(b, r):  # 직사각형 상업,미분류 4층형 (13.8×10.1×14) — 1층 상가 + 평지붕 설비
    body_common(b, plinth=0.02); shopfront(b, z1=0.24)
    return roof_flat(r, parapet=1.1, pent=[(-0.1, 0.25, 0.0, 0.38, 3.0)])

def a4(b, r):  # 직사각형 저층 주거 4층형 (15.5×10.7×10.5) — 평지붕 + 옥탑 2
    body_common(b); entrance(b, x=-0.2); entrance(b, x=0.25)
    return roof_flat(r, pent=[(-0.38, -0.12, -0.05, 0.35, 2.6), (0.15, 0.4, -0.05, 0.35, 2.6)])

def a5(b, r):  # 복합형 저층 주거 3층형 (10.6×7.8×8.5) — 모임지붕(경사 슬래브)
    body_common(b); entrance(b, x=-0.15)
    return roof_hip(r, 2.0)

def a6(b, r):  # 직사각형 저층 주거 3층형 소형 (6.1×4.8×8.5) — 협소 다세대 평지붕 + 계단실 옥탑
    # [ARCH-QA] 박공(1.8m) → 평지붕: 카탈로그 roofType=flat, 폭 6m 3층 박공은 거리 시점에서 단독주택처럼 보임
    body_common(b); entrance(b, wdt=0.3, z=0.28)
    return roof_flat(r, t=0.05, pent=[(-0.45, -0.1, -0.38, 0.38, 2.4)])

def a7(b, r):  # 직사각형 저층 주거 1층형 (10.7×8.3×3.5) — 단독 주택 기와 박공
    body_common(b, plinth=0.12); entrance(b, wdt=0.2, z=0.7)
    return roof_gable(r, 1.5, over=0.06)  # [ARCH-QA] 2.2 → 1.5m: 3.5m 단층 위 지붕이 원 높이의 63% → 43%(경사 약 20°, 추정)

def a8(b, r):  # 장방형 저층 주거 3층형 (18.3×8.0×9.9) — 연립 발코니 띠 + 평지붕 옥탑 2
    body_common(b); balcony_bands(b, 3); entrance(b, x=-0.25, wdt=0.12); entrance(b, x=0.25, wdt=0.12)
    return roof_flat(r, pent=[(-0.32, -0.18, -0.1, 0.38, 2.6), (0.18, 0.32, -0.1, 0.38, 2.6)])

def a9(b, r):  # 장방형 저층 주거 3층형 (9.5×3.9×8.5) — 세장형 다세대: 측면 현관 + 소형 옥탑
    body_common(b); entrance(b, x=0.32, wdt=0.18, z=0.28)
    return roof_flat(r, t=0.04, pent=[(-0.45, -0.2, -0.38, 0.38, 2.4)])

def a10(b, r):  # 직사각형 상업,미분류 2층형 (11.2×7.8×6.7) — 근린상가: 1층 상가 + 평지붕 물탱크
    body_common(b, plinth=0.02); shopfront(b, z1=0.42)
    return roof_flat(r, tank=[(0.28, 0.22, 0.08, 1.2)])

def a11(b, r):  # 복합형 상업,미분류 3층형 (14.6×10.6×9) — 모서리 상가 + 뒤쪽 계단실 옥탑
    body_common(b, plinth=0.02); shopfront(b, z1=0.33); entrance(b, x=0.38, wdt=0.12, z=0.3)
    return roof_flat(r, pent=[(-0.45, -0.15, 0.1, 0.45, 2.8)], tank=[(0.3, 0.3, 0.06, 1.2)])

def a12(b, r):  # 직사각형 상업,미분류 5층형 (27.4×17.4×18.3) — 업무,상가: 층 띠 + 옥상 냉각탑
    body_common(b, plinth=0.02); shopfront(b, z1=0.2); floor_bands(b, 5)
    return roof_flat(r, parapet=1.2, pent=[(-0.15, 0.15, -0.1, 0.35, 3.4)], tank=[(0.3, 0.15, 0.06, 2.2), (-0.32, 0.18, 0.05, 1.8)])

def a13(b, r):  # 장방형 상업,미분류 3층형 (27.2×9.2×10.5) — 연도형 상가 블록: 상가 띠 + 옥탑 2
    body_common(b, plinth=0.02); shopfront(b, z1=0.32)
    return roof_flat(r, pent=[(-0.36, -0.26, -0.05, 0.38, 2.8), (0.22, 0.32, -0.05, 0.38, 2.8)])

def a14(b, r):  # 직사각형 공동주택 6층형 (17.9×11.2×18.1) — 중층 아파트,도시형생활주택: 발코니 6단 + 승강기 옥탑
    body_common(b); balcony_bands(b, 6); entrance(b, x=0.0, wdt=0.18, z=0.14)
    return roof_flat(r, parapet=1.2, pent=[(-0.12, 0.12, 0.05, 0.42, 3.8)], tank=[(0.32, 0.25, 0.06, 1.4)])

def a15(b, r):  # 판상형 공동주택 15층형 (50.5×13.1×45.5) — 판상형 아파트: 앞뒤 발코니 + 코어 옥탑 3 + 1층 필로티 음영
    b.walls(0.035, 1.0, WALL)
    b.walls(0.0, 0.035, SHOP, inset=0.02)  # 필로티 들임
    b.box(-0.5, 0.5, -0.5, 0.5, 0.999, 1.0, SLAB, top=True, sides="")
    b.box(-0.5, 0.5, -0.5, 0.5, 0.034, 0.035, SLAB, top=False, bottom=True, sides="")
    balcony_bands(b, 15, x0=-0.48, x1=0.48, t=0.008)
    cores = [(-0.36, -0.30, -0.25, 0.25, 4.5), (-0.03, 0.03, -0.25, 0.25, 4.5), (0.30, 0.36, -0.25, 0.25, 4.5)]
    return roof_flat_poly(r, [(-0.5, -0.5), (0.5, -0.5), (0.5, 0.5), (-0.5, 0.5)], parapet=1.3, cores=cores)

def a16(b, r):  # 복합형 공동주택 15층형 (42.9×27.1×46) — 탑상,ㄱ자 아파트: ㄱ자 몸체 + 코어 옥탑 2
    poly_walls(b, L_PLAN, 0.03, 1.0, WALL)
    poly_walls(b, L_PLAN, 0.0, 0.03, PLINTH)
    poly_cap(b, L_PLAN, 1.0, SLAB)
    cores = [(-0.25, -0.15, -0.3, -0.1, 4.5), (0.2, 0.32, 0.1, 0.3, 4.5)]
    return roof_flat_poly(r, L_PLAN, parapet=1.3, cores=cores)

def a17(b, r):  # 장방형 교육 4층형 (32.9×16.6×14.8) — 학교 교사동: 층 띠 + 중앙 현관 캐노피 + 양끝 계단실 옥탑
    body_common(b, plinth=0.04); floor_bands(b, 4); canopy(b, -0.1, 0.1, 0.2, depth=0.05)
    b.quad((-0.05, -0.5005, 0.0), (0.05, -0.5005, 0.0), (0.05, -0.5005, 0.2), (-0.05, -0.5005, 0.2), SHOP, tile="door")
    return roof_flat(r, parapet=1.1, pent=[(-0.46, -0.38, -0.1, 0.4, 3.2), (0.38, 0.46, -0.1, 0.4, 3.2)])

def a18(b, r):  # 직사각형 공공,교통 3층형 (19×12.3×10.5) — 주민센터,역사형: 대형 캐노피 + 두꺼운 파라펫
    body_common(b, plinth=0.03); canopy(b, -0.3, 0.3, 0.3, depth=0.09)
    b.quad((-0.2, -0.5005, 0.0), (0.2, -0.5005, 0.0), (0.2, -0.5005, 0.3), (-0.2, -0.5005, 0.3), SHOP, tile="door")
    return roof_flat(r, parapet=1.4, t=0.04, pent=[(0.1, 0.4, 0.0, 0.4, 3.0)])

def a19(b, r):  # 장방형 산업 2층형 (20.7×11.3×7) — 공장,창고: 화물 셔터 3 + 저경사 칼라강판 박공
    body_common(b, plinth=0.03); cargo_doors(b, 3)
    return roof_gable(r, 1.4, over=0.02, col=METAL_ROOF)

def a20(b, r):  # 직사각형 종교 4층형 (24.6×15.5×13.3) — 교회: 박공 + 앞쪽 종탑,첨탑
    body_common(b, plinth=0.04); entrance(b, x=0.0, wdt=0.2, z=0.25)
    gab = roof_gable(r, 3.0, over=0.02)
    return max(gab, spire(r, 0.36, -0.36, 0.07, 0.0, 6.0, 10.0))

ARCHES = [
    (1, a1, "flat-parapet"), (2, a2, "flat-parapet"), (3, a3, "flat-parapet"), (4, a4, "flat-parapet"),
    (5, a5, "hip"), (6, a6, "flat-parapet"), (7, a7, "gable"), (8, a8, "flat-parapet"),
    (9, a9, "flat-parapet"), (10, a10, "flat-parapet"), (11, a11, "flat-parapet"), (12, a12, "flat-parapet"),
    (13, a13, "flat-parapet"), (14, a14, "flat-parapet"), (15, a15, "flat-parapet"), (16, a16, "flat-parapet-L"),
    (17, a17, "flat-parapet"), (18, a18, "flat-parapet"), (19, a19, "gable"), (20, a20, "gable-spire"),
]


# ── [ARCH-2c] 반복감 제거 변형 (커버리지 상위 5개 × 3종) ─────────────────
def ac_units(m, spots):
    """옥상 실외기,설비 박스(정규화 x,y 중심, 미터 높이)."""
    for (cx, cy) in spots:
        m.box(cx - 0.04, cx + 0.04, cy - 0.03, cy + 0.03, 0.08, 0.75, PENT)


def billboard(m, x0, x1, y, h=3.2):
    """옥상 간판 프레임(얇은 판 + 기둥 2) — 면 무늬는 solid, 색은 간판 시스템이 덮음."""
    m.box(x0, x1, y - 0.006, y + 0.006, 1.2, h, FASCIA, top=True)
    for x in (x0 + 0.03, x1 - 0.05):
        m.box(x, x + 0.02, y - 0.004, y + 0.004, 0.0, 1.2, FRAME_DK, top=False)


def v1_1(b, r):  # ID1 변형1: 옥탑 왼쪽 뒤 + 물탱크 2, 현관 왼쪽
    body_common(b); entrance(b, x=-0.3)
    return roof_flat(r, pent=[(-0.42, -0.12, 0.05, 0.42, 2.6)], tank=[(0.3, -0.25, 0.06, 1.2), (0.3, 0.25, 0.06, 1.2)])

def v1_2(b, r):  # ID1 변형2: 1층 상가(근린생활) + 옥탑 중앙
    body_common(b, plinth=0.02); shopfront(b, z1=0.36, faces=("s",)); entrance(b, x=0.38, wdt=0.12, z=0.36)
    return roof_flat(r, pent=[(-0.15, 0.15, 0.0, 0.38, 2.6)])

def v1_3(b, r):  # ID1 변형3: 발코니 띠 + 옥탑 없음, 실외기 3
    body_common(b); balcony_bands(b, 3); entrance(b)
    ac_units(r, [(-0.3, 0.3), (0.0, 0.3), (0.3, 0.3)])
    return roof_flat(r)

def v2_1(b, r):  # ID2 변형1: 필로티 대칭(현관 왼쪽, 옥탑 오른쪽, 탱크 왼쪽)
    body_common(b, plinth=0.04)
    b.quad((-0.42, -0.5006, 0.04), (0.42, -0.5006, 0.04), (0.42, -0.5006, 0.26), (-0.42, -0.5006, 0.26), SHOP)
    entrance(b, x=-0.3, wdt=0.16, z=0.26)
    return roof_flat(r, pent=[(0.12, 0.42, 0.05, 0.42, 2.6)], tank=[(-0.3, 0.25, 0.07, 1.3)])

def v2_2(b, r):  # ID2 변형2: 필로티 대신 1층 상가 + 옥탑 중앙 + 탱크
    body_common(b, plinth=0.02); shopfront(b, z1=0.3); entrance(b, x=0.38, wdt=0.12, z=0.3)
    return roof_flat(r, pent=[(-0.15, 0.15, 0.05, 0.42, 2.6)], tank=[(0.32, 0.3, 0.06, 1.2)])

def v2_3(b, r):  # ID2 변형3: 발코니 띠 + 옥탑 2
    body_common(b); balcony_bands(b, 3); entrance(b, x=0.0, wdt=0.16)
    return roof_flat(r, pent=[(-0.42, -0.2, 0.05, 0.42, 2.6), (0.2, 0.42, 0.05, 0.42, 2.6)])

def v3_1(b, r):  # ID3 변형1: 앞면 상가 + 4면 층 띠, 커튼월 상층, 옥상 냉각탑
    body_common(b, plinth=0.02); shopfront(b, z1=0.24, faces=("s",)); floor_bands(b, 4)
    return roof_flat(r, parapet=1.1, tank=[(0.25, 0.2, 0.09, 2.2)], pent=[(-0.4, -0.15, 0.05, 0.4, 3.0)])

def v3_2(b, r):  # ID3 변형2: 주상복합(상가 3면 + 주거 상층) + 옥탑 2 + 탱크
    body_common(b, plinth=0.02); shopfront(b, z1=0.24)
    return roof_flat(r, pent=[(-0.4, -0.2, 0.0, 0.4, 2.8), (0.2, 0.4, 0.0, 0.4, 2.8)], tank=[(0.0, 0.3, 0.06, 1.2)])

def v3_3(b, r):  # ID3 변형3: 상가 없음(업무) + 현관, 두꺼운 파라펫 + 옥상 간판 프레임
    body_common(b, plinth=0.03); entrance(b, x=0.0, wdt=0.2, z=0.2)
    billboard(r, -0.35, 0.35, -0.3)
    return max(roof_flat(r, parapet=1.4, pent=[(0.1, 0.4, 0.05, 0.42, 3.0)]), 3.2)

def v4_1(b, r):  # ID4 변형1: 현관 중앙 1, 옥탑 1 중앙 + 탱크 2
    body_common(b); entrance(b, x=0.0, wdt=0.16)
    return roof_flat(r, pent=[(-0.12, 0.12, 0.0, 0.38, 2.6)], tank=[(-0.35, 0.25, 0.05, 1.2), (0.35, 0.25, 0.05, 1.2)])

def v4_2(b, r):  # ID4 변형2: 발코니 띠 4단 + 옥탑 2 뒤쪽
    body_common(b); balcony_bands(b, 4); entrance(b, x=-0.2, wdt=0.14); entrance(b, x=0.25, wdt=0.14)
    return roof_flat(r, pent=[(-0.4, -0.18, 0.12, 0.45, 2.6), (0.18, 0.4, 0.12, 0.45, 2.6)])

def v4_3(b, r):  # ID4 변형3: 1층 상가 + 옥탑 1 + 실외기
    body_common(b, plinth=0.02); shopfront(b, z1=0.27); entrance(b, x=0.4, wdt=0.1, z=0.27)
    ac_units(r, [(-0.3, -0.3), (-0.15, -0.3)])
    return roof_flat(r, pent=[(0.1, 0.38, 0.0, 0.4, 2.6)])

def v5_1(b, r):  # ID5 변형1: 적갈 박공
    body_common(b); entrance(b, x=0.15)
    return roof_gable(r, 1.8, col=TILE_RED)

def v5_2(b, r):  # ID5 변형2: 평지붕 파라펫 + 옥탑, 발코니 띠
    body_common(b); balcony_bands(b, 3); entrance(b, x=-0.15)
    return roof_flat(r, pent=[(0.1, 0.4, 0.0, 0.4, 2.6)])

def v5_3(b, r):  # ID5 변형3: 낮은 모임지붕 + 1층 상가
    body_common(b, plinth=0.02); shopfront(b, z1=0.36, faces=("s",))
    return roof_hip(r, 1.4)

# [ARCH-2c-merge] main 1a0b2f3a(scripts/gen-arch-variants.mjs)가 전 아키타입 _v1,_v2를 먼저 소유한다.
# 여기서는 그 둘과 겹치지 않는 고유 변형만 _v3부터 이어 번호를 매긴다. 중복이라 버린 것(정의는 보존):
#   1 옥탑+물탱크(main v1 penthouse-villa와 중복), 3 앞면 상가+층 띠+냉각탑(main v1 commercial-crown)
#   3 옥상 간판 프레임(main v2 commercial-sign), 4 옥탑 중앙+탱크(main v1), 5 평지붕+옥탑+발코니(main v1)
# (ID, k, 함수, roofType, 외벽 패턴(None = 기본), 설명)
VARIANTS = [
    (1, 3, v1_2, "flat-parapet", None, "1층 상가 + 옥탑 중앙"),
    (1, 4, v1_3, "flat-parapet", "res-b", "발코니 띠 + 실외기 3(옥탑 없음)"),
    (2, 3, v2_1, "flat-parapet", None, "필로티 대칭 배치"),
    (2, 4, v2_2, "flat-parapet", "res-a", "1층 상가(필로티 없음) + 옥탑 중앙"),
    (2, 5, v2_3, "flat-parapet", "res-a", "발코니 띠 + 평지붕 옥탑 2"),
    (3, 3, v3_2, "flat-parapet", "res-b", "주상복합(상가 3면 + 주거 상층)"),
    (4, 3, v4_2, "flat-parapet", "res-b", "발코니 띠 4단 + 옥탑 2 뒤쪽"),
    (4, 4, v4_3, "flat-parapet", None, "1층 상가 + 옥탑 1 + 실외기"),
    (5, 3, v5_1, "gable", None, "적갈 박공"),
    (5, 4, v5_3, "hip", "res-a", "낮은 모임지붕 + 1층 상가"),
]
MAIN_VARIANTS = 2  # gen-arch-variants.mjs가 만드는 _v1,_v2
VARIANT_SELECT = {
    "count": "archetypes[].variants = 기본형 외 변형 수 n (정수). 모델은 v = 1..n → models/arch/<id>_v<v>.glb, v = 0은 <id>.glb",
    "pick": "src/arch-instancing.js: v = (imul(x,7 + z,13, 2654435761) >>> 16) % (n + 1) — 건물 위치 해시",
    "list": "archetypes[].variantList: v별 출처,설명(v1,v2 = scripts/gen-arch-variants.mjs, v3+ = scripts/blender/gen_arch_models.py)",
}


def write_variants(stats, path):
    """building-archetypes.json: 정수 `variants`(엔진이 읽는 변형 수)를 main 값과 이 스크립트 변형 중 큰 쪽으로,
    `variantList`(v별 출처,설명)와 최상위 `variantSelect`를 기록. 나머지 필드,main 필드는 그대로.
    (정수 값은 JS JSON.stringify와 같게 정수로 기록 — cluster-buildings.mjs --check 바이트 일치)"""
    with open(path, encoding="utf-8") as f:
        cat = json.load(f)
    num = lambda x: int(x) if float(x).is_integer() else x
    mine = {}
    for s in stats:
        if s["k"]:
            mine.setdefault(s["id"], []).append(s)
    for a in cat["archetypes"]:
        if a.get("status") == "proposed":
            continue
        if not isinstance(a.get("variants"), int) and a["id"] not in mine:
            continue  # 변형이 없는 아키타입(예: ARCH-7 잔여 21~30)은 그대로
        base = min(a["variants"], MAIN_VARIANTS) if isinstance(a.get("variants"), int) else 0  # main 변형 수(재실행에도 고정)
        lst = [{"v": v, "model": f"models/arch/{a['id']}_v{v}.glb", "source": "scripts/gen-arch-variants.mjs"} for v in range(1, base + 1)]
        for s in sorted(mine.get(a["id"], []), key=lambda s: s["k"]):
            lst.append({"v": s["k"], "model": "models/arch/" + s["file"], "source": "scripts/blender/gen_arch_models.py",
                        "note": s["note"], "wallTile": s["wallTile"], "roofType": s["roofType"], "roofH": num(s["roofH"]), "tris": s["tris"]})
        a["variants"] = max([base] + [x["v"] for x in lst])
        a["variantList"] = lst
    cat["variantSelect"] = VARIANT_SELECT
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(json.dumps(cat, indent=2, ensure_ascii=False) + "\n")



QUAD_ST = [(0, 0), (1, 0), (1, 1), (0, 1)]
TRI_ST = [(0, 0), (1, 0), (0.5, 1)]


def face_tile(col, uv, tile, wall_tile):
    if tile:
        return tile
    return wall_tile if (uv and col == WALL) else "solid"


def to_object(name, m, mat, wall_tile="solid"):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in m.v]
    faces = []
    for ix, col, uv, tile in m.f:
        try:
            faces.append((bm.faces.new([vs[i] for i in ix]), col, uv, face_tile(col, uv, tile, wall_tile)))
        except ValueError:
            pass
    uvl = bm.loops.layers.uv.new("UVMap")
    for f, col, uv, tile in faces:
        n = len(f.loops)
        for k, loop in enumerate(f.loops):
            if tile == "solid":
                st = (0.5, 0.5)
            elif uv:  # 외벽: 벽 가로 u, 정규화 높이 v → 셀 안쪽에 펼침
                st = (min(max(uv[k][0], 0.0), 1.0), min(max(uv[k][1], 0.0), 1.0))
            else:
                st = (QUAD_ST if n == 4 else TRI_ST)[k]
            loop[uvl].uv = tile_uv(tile, *st)
    bm.to_mesh(me)
    col_attr = me.color_attributes.new(name="Color", type='BYTE_COLOR', domain='CORNER')
    for p, (_, col, _, _) in zip(me.polygons, faces):
        for loop_index in p.loop_indices:
            col_attr.data[loop_index].color = (*col, 1.0)
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return ob


def make_material():
    mat = bpy.data.materials.new("arch_vc")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.85
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Color"
    nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def attach_atlas(path, wall_tile):
    """내보낸 GLB의 단일 머티리얼에 외부 아틀라스(atlas.png)를 baseColorTexture로 연결 — 20종이 한 이미지를 공유."""
    with open(path, "rb") as f:
        data = f.read()
    jlen = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20 + jlen].decode("utf-8"))
    rest = data[20 + jlen:]
    doc["images"] = [{"uri": "atlas.png", "mimeType": "image/png"}]
    doc["samplers"] = [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}]
    doc["textures"] = [{"sampler": 0, "source": 0}]
    assert len(doc["materials"]) == 1
    mat = doc["materials"][0]
    mat.setdefault("pbrMetallicRoughness", {})["baseColorTexture"] = {"index": 0, "texCoord": 0}
    mat["extras"] = {"atlas": "atlas.json", "wallTile": wall_tile, "nightMask": "atlas.a"}
    js = json.dumps(doc, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    js += b" " * ((4 - len(js) % 4) % 4)
    total = 12 + 8 + len(js) + len(rest)
    out = struct.pack("<III", 0x46546C67, 2, total) + struct.pack("<II", len(js), 0x4E4F534A) + js + rest
    with open(path, "wb") as f:
        f.write(out)


def build(aid, fn, kind, vk=0, wall=None, note="기본"):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat = make_material()
    b, r = Mesh(), Mesh()
    roof_h = fn(b, r)
    tris = b.tris() + r.tris()
    assert tris <= TRI_MAX, f"arch {aid} v{vk}: {tris} tris > {TRI_MAX}"
    wall = wall or ARCH_WALL_TILE[aid]
    ob_b = to_object("body", b, mat, wall)
    ob_r = to_object("roof", r, mat)
    ob_r.location = (0, 0, 1.0)  # 몸체 상단 (export_yup → glTF y = 1)
    ob_r["roofH"] = round(roof_h, 3)
    ob_r["scaleY"] = False
    ob_r["roofType"] = kind
    ob_b["archetype"] = aid
    if vk:
        ob_b["variant"] = vk
    fname = f"{aid}.glb" if vk == 0 else f"{aid}_v{vk}.glb"
    path = os.path.join(OUT_DIR, fname)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', use_selection=True, export_yup=True,
        export_texcoords=True, export_normals=True, export_attributes=True,
        export_materials='EXPORT', export_extras=True, export_cameras=False,
        export_lights=False, export_animations=False, export_apply=False,
    )
    attach_atlas(path, wall)
    return {"id": aid, "k": vk, "file": fname, "note": note, "wallTile": wall, "tris": tris, "bodyTris": b.tris(), "roofTris": r.tris(), "roofH": round(roof_h, 3),
            "roofType": kind, "bytes": os.path.getsize(path)}


def tall_wall_tile(arch):
    return "office-grid" if arch["kind"] == 3 else "apt"


def build_residual_models(catalog, tall=False):
    """Keep both the rectilinear body and roof inside the audited perimeter."""
    first, last = (31, 38) if tall else (21, 30)
    residual = [a for a in catalog["archetypes"] if first <= a["id"] <= last]
    assert residual
    for arch in residual:
        aid = arch["id"]
        style, spec = arch["style"], arch["modelSpec"]
        ARCH_WALL_TILE[aid] = tall_wall_tile(arch) if tall else RESIDUAL_WALL_TILE[aid]
        roof = spec["roof"]

        def geometry(body, top):
            size = arch.get("fittedDimensions") or arch["stats"]
            height = size["h"]["p50"]
            band = min(0.45, style["floorHeightM"] / height) if style["groundFloorRetail"] else 0.06
            body.walls(band, 1.0, WALL)
            if style["groundFloorRetail"]:
                body.box(-0.5, 0.5, -0.5, 0.5, 0.0, band, SHOP, top=False, sides="swe", tile="shop")
                body.box(-0.5, 0.5, -0.5, 0.5, 0.0, band, PLINTH, top=False, sides="n")
            else:
                body.walls(0.0, band, PLINTH)
            body.box(-0.5, 0.5, -0.5, 0.5, 0.999, 1.0, SLAB, top=True, sides="")
            height_m = roof["roofH"]
            if roof["type"] == "gable":
                return roof_gable(top, height_m - 0.12, over=0)
            if roof["type"] == "rooftopPenthouse":
                if tall:
                    form = arch["towerForm"]
                    hx = min(0.18, 3.0 / size["w"]["p50"])
                    hz = min(0.26, 3.5 / size["d"]["p50"])
                    centers = (-0.23, 0.23) if form == 0 else (0.0,)
                    cores = [(cx - hx, cx + hx, -hz, hz, height_m) for cx in centers]
                    if form != 0:
                        cores.append((0.23, 0.40, -0.15, 0.15, 1.1 if form == 1 else 1.8))
                    return roof_flat(top, parapet=1.0, pent=cores)
                return roof_flat(top, pent=[(-0.23, 0.10, -0.17, 0.17, height_m)])
            assert roof["type"] == "flat", roof
            return roof_flat(top, parapet=height_m)

        yield build(aid, geometry, roof["type"])


def _arch9_ids():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if "--ids" not in argv:
        return set()
    spec = argv[argv.index("--ids") + 1]
    return set(range(int(spec.split("-")[0]), int(spec.split("-")[1]) + 1)) if "-" in spec else {int(x) for x in spec.split(",")}


ARCH9_IDS = _arch9_ids()


def build_compound_models(catalog):
    for arch in catalog["archetypes"]:
        aid = arch["id"]
        spec = arch.get("modelSpec") or {}
        # [ARCH-COV2b] 복합형은 39 이상이며 평면 윤곽(footprintXZ)을 가진다(47~55 비대칭 ㄱ자 추가)
        if aid < 39 or "footprintXZ" not in spec:
            continue
        if "--ids" in sys.argv and aid not in ARCH9_IDS:
            continue
        # Convert glTF XZ into Blender XY while keeping the polygon counterclockwise.
        points = [(x, -z) for x, z in reversed(spec["footprintXZ"])]

        def geometry(body, roof):
            poly_walls(body, points, 0.0, 0.06, PLINTH, uv=False)
            poly_walls(body, points, 0.06, 1.0, WALL)
            poly_cap(body, points, 1.0, SLAB)
            return roof_flat_poly(roof, points, parapet=spec["roof"]["roofH"])

        yield build(aid, geometry, "flat", wall="res-b")


def preview_material(night):
    """ARCH-3 셰이더 계약 흉내(확인 렌더 전용): cell = floor(uv×4), 벽 가로,높이(m)를 타일 실치수로 fract 반복,
    RGB × 정점색, 야간은 A ≥ 0.5(창 유리)이고 fract(반복 칸 해시 + 창별 난수) > 0.45인 창만 발광."""
    img = bpy.data.images.load(os.path.join(OUT_DIR, "atlas.png"))
    img.alpha_mode = 'CHANNEL_PACKED'
    mat = bpy.data.materials.new("preview")
    mat.use_nodes = True
    nt = mat.node_tree
    N, L = nt.nodes, nt.links
    bsdf = N.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.8

    def math(op, a, b=None):
        n = N.new("ShaderNodeMath"); n.operation = op
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L.new(v, n.inputs[i])
        return n.outputs[0]

    geo = N.new("ShaderNodeNewGeometry")
    pos = N.new("ShaderNodeSeparateXYZ"); L.new(geo.outputs["Position"], pos.inputs[0])
    nor = N.new("ShaderNodeSeparateXYZ"); L.new(geo.outputs["Normal"], nor.inputs[0])
    cellA = N.new("ShaderNodeAttribute"); cellA.attribute_name = "aCell"
    metA = N.new("ShaderNodeAttribute"); metA.attribute_name = "aMet"
    cell = N.new("ShaderNodeSeparateXYZ"); L.new(cellA.outputs["Vector"], cell.inputs[0])
    met = N.new("ShaderNodeSeparateXYZ"); L.new(metA.outputs["Vector"], met.inputs[0])
    hcoord = math("ADD", math("MULTIPLY", pos.outputs["X"], math("ABSOLUTE", nor.outputs["Y"])),
                  math("MULTIPLY", pos.outputs["Y"], math("ABSOLUTE", nor.outputs["X"])))
    fu = math("FRACT", math("DIVIDE", hcoord, met.outputs["X"]))
    fv = math("FRACT", math("DIVIDE", pos.outputs["Z"], met.outputs["Y"]))
    u = math("DIVIDE", math("ADD", math("MULTIPLY", cell.outputs["X"], CELL), math("ADD", math("MULTIPLY", fu, INNER), PAD)), ATLAS_PX)
    v = math("DIVIDE", math("ADD", math("MULTIPLY", cell.outputs["Y"], CELL), math("ADD", math("MULTIPLY", fv, INNER), PAD)), ATLAS_PX)
    comb = N.new("ShaderNodeCombineXYZ"); L.new(u, comb.inputs[0]); L.new(v, comb.inputs[1])
    tex = N.new("ShaderNodeTexImage"); tex.image = img; tex.interpolation = 'Closest'
    L.new(comb.outputs[0], tex.inputs["Vector"])
    vc = N.new("ShaderNodeAttribute"); vc.attribute_name = "Color"
    mul = N.new("ShaderNodeMix"); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'
    mul.inputs["Factor"].default_value = 1.0
    L.new(tex.outputs["Color"], mul.inputs[6]); L.new(vc.outputs["Color"], mul.inputs[7])
    L.new(mul.outputs[2], bsdf.inputs["Base Color"])
    if night:
        a = tex.outputs["Alpha"]
        is_glass = math("GREATER_THAN", a, 0.49)
        rnd = math("MULTIPLY", math("SUBTRACT", a, 0.5), 2.0)
        rep_ = N.new("ShaderNodeCombineXYZ")  # 반복 칸 정수 좌표 → 백색 잡음(ARCH-3 셰이더의 인스턴스,칸 해시 역할)
        L.new(math("FLOOR", math("DIVIDE", hcoord, met.outputs["X"])), rep_.inputs[0])
        L.new(math("FLOOR", math("DIVIDE", pos.outputs["Z"], met.outputs["Y"])), rep_.inputs[1])
        L.new(math("FLOOR", math("DIVIDE", math("ADD", pos.outputs["X"], pos.outputs["Y"]), 97.0)), rep_.inputs[2])
        wn = N.new("ShaderNodeTexWhiteNoise"); wn.noise_dimensions = '3D'
        L.new(rep_.outputs[0], wn.inputs["Vector"])
        lit = math("MULTIPLY", is_glass, math("GREATER_THAN", math("FRACT", math("ADD", wn.outputs["Value"], rnd)), 0.45))
        bsdf.inputs["Emission Color"].default_value = (1.0, 0.74, 0.46, 1.0)
        L.new(math("MULTIPLY", lit, 2.5), bsdf.inputs["Emission Strength"])
    return mat


def tag_cells(ob):
    """면마다 UV 평균으로 셀을 찾아 aCell(셀 열, Blender 셀 행), aMet(타일 m) 면 속성을 기록(미리보기 셰이더 입력)."""
    me = ob.data
    uvd = me.uv_layers[0].data
    a_cell = me.attributes.new("aCell", 'FLOAT_VECTOR', 'FACE')
    a_met = me.attributes.new("aMet", 'FLOAT_VECTOR', 'FACE')
    by_cell = {(t[1], GRID - 1 - t[2]): t for t in TILES}
    for p in me.polygons:
        us = [uvd[li].uv for li in p.loop_indices]
        cu = int(sum(x[0] for x in us) / len(us) * GRID)
        cv = int(sum(x[1] for x in us) / len(us) * GRID)
        t = by_cell[(cu, cv)]
        a_cell.data[p.index].vector = (cu, cv, 0)
        a_met.data[p.index].vector = (t[3], t[4], 0)


def render(out_png, stats, dims, night=False):
    """내보낸 GLB를 다시 불러 ARCH-1 중앙 치수(w×d×h, 지붕 y 미스케일)로 배치하고, 아틀라스를 월드 스케일로 반복해 EEVEE 렌더."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat = preview_material(night)
    cols = 4
    rows = (len(stats) + cols - 1) // cols
    cell = max(26.0, 1.3 * max(max(dims[s["id"]][0], dims[s["id"]][1]) for s in stats if s))
    for i, s in enumerate(stats):
        if s is None:
            continue
        w, d, h = dims[s["id"]]
        gx, gy = (i % cols) * cell, (i // cols) * cell  # rows×4 격자, 각 칸 중심에 배치
        bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_DIR, s["file"]))
        for ob in list(bpy.context.selected_objects):
            if ob.type != 'MESH':
                continue
            tag_cells(ob)
            if ob.data.color_attributes:
                ob.data.color_attributes[0].name = "Color"
            ob.data.materials.clear(); ob.data.materials.append(mat)
            if ob.name.startswith("roof"):
                ob.scale = (w, d, 1.0); ob.location = (gx, gy, h)  # 지붕: 가로만 스케일, 미터 고정 높이
            else:
                ob.scale = (w, d, h); ob.location = (gx, gy, 0)
    sc = bpy.context.scene
    for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try:
            sc.render.engine = eng; break
        except TypeError:
            continue
    try:
        sc.eevee.taa_render_samples = 16
    except AttributeError:
        pass
    sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x, sc.render.resolution_y = 1600, 900
    cam_d = bpy.data.cameras.new("cam"); cam_d.lens = 28
    cam = bpy.data.objects.new("cam", cam_d); bpy.context.collection.objects.link(cam)
    cx, cy = (cols - 1) * cell / 2, (rows - 1) * cell / 2 - (0.45 * cell if rows > 3 else 0.0)
    pitch = math.radians(32.5 if rows <= 2 else 50.0)  # 3단 격자는 고층에 가리지 않게 더 내려다봄
    dist = 1.04 * cols * cell * (1.0 if rows <= 3 else rows / 3.4)  # 5단(변형 격자)은 뒤로 물러남
    cam.location = (cx, cy - dist * math.cos(pitch), dist * math.sin(pitch))
    cam.rotation_euler = (Vector((cx, cy, 4 * cell / 26)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    world = bpy.data.worlds.new("w"); sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.004, 0.006, 0.014, 1) if night else (0.42, 0.45, 0.50, 1)
    bg.inputs["Strength"].default_value = 1.0
    sun_d = bpy.data.lights.new("sun", 'SUN'); sun_d.energy = 0.05 if night else 3.2
    sun = bpy.data.objects.new("sun", sun_d); bpy.context.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(-35))
    sc.render.filepath = out_png
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    os.makedirs(OUT_DIR, exist_ok=True)
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if {"--arch7", "--arch8", "--arch9"}.intersection(argv):
        with open(os.path.join(ROOT, "public", "data", "building-archetypes.json"), encoding="utf-8") as f:
            catalogue = json.load(f)
        stats = list(build_compound_models(catalogue) if "--arch9" in argv else
                     build_residual_models(catalogue, tall="--arch8" in argv))
        vstats = []
        # The shared image and existing GLBs are unchanged. Register the new wall tiles.
        atlas_path = os.path.join(OUT_DIR, "atlas.json")
        with open(atlas_path, encoding="utf-8") as f:
            atlas = json.load(f)
        atlas["archWall"].update({str(s["id"]): s["wallTile"] for s in stats})
        with open(atlas_path, "w", encoding="utf-8", newline="\n") as f:
            json.dump(atlas, f, ensure_ascii=False, indent=1)
            f.write("\n")
    else:
        print("ATLAS bytes", build_atlas(OUT_DIR))
        stats = [build(aid, fn, kind) for aid, fn, kind in ARCHES]
        vstats = [build(aid, fn, kind, vk, wall, note) for aid, vk, fn, kind, wall, note in VARIANTS]
    for s in stats + vstats:
        print("ARCH", s)
    # 저장소 출력일 때만 카탈로그에 기록(ARCH_OUT 재현 검사 때는 출력 폴더에 사본). --arch7은 변형을 건드리지 않음
    cat_path = os.path.join(ROOT, "public", "data", "building-archetypes.json")
    if os.environ.get("ARCH_OUT"):
        import shutil
        shutil.copy(cat_path, os.path.join(OUT_DIR, "building-archetypes.json"))
        cat_path = os.path.join(OUT_DIR, "building-archetypes.json")
    if vstats:
        write_variants(stats + vstats, cat_path)
    if "--render" in argv:
        cat = json.load(open(os.path.join(ROOT, "public", "data", "building-archetypes.json"), encoding="utf-8"))
        dims = {a["id"]: (a["stats"]["w"]["p50"], a["stats"]["d"]["p50"], a["stats"]["h"]["p50"]) for a in cat["archetypes"]}
        ids = set(range(1, 21))
        if "--ids" in argv:
            spec = argv[argv.index("--ids") + 1]
            ids = set(range(int(spec.split("-")[0]), int(spec.split("-")[1]) + 1)) if "-" in spec else {int(x) for x in spec.split(",")}
        pick = [s for s in stats if s["id"] in ids]
        if "--variants" in argv:  # 상위 5개: 행마다 기본 + 변형 3
            pick = []
            for aid in sorted(i for i in ids if i <= 5):  # 행 = ID, 칸 = 기본 + 고유 변형(빈 칸은 None으로 채워 4열 격자 유지)
                row = sorted([s for s in stats + vstats if s["id"] == aid], key=lambda s: s["k"])
                pick += row + [None] * (4 - len(row))
        render(os.path.abspath(argv[argv.index("--render") + 1]), pick, dims, night="--night" in argv)
