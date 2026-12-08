"""
scripts/blender/gen_arch_models.py — [ARCH-2 / ARCH-6] 건물 아키타입 정규화 GLB (ID 1~30)

규격 (ARCH-3 인스턴싱 엔진 계약):
  - 노드 'body': 바닥 1×1(x,z ∈ [-0.5, 0.5], 중심 원점), 높이 1(y ∈ [0, 1]), +Y 위.
    인스턴스는 (w, h, d)로 비균등 스케일. 외벽은 평면 + 얕은 디테일(ID 21~30은 maxFootprintOverhang = 0 엄수), 지오메트리 창 없음.
    UV: 각 벽면 u ∈ [0,1](벽 가로), v ∈ [0,1](높이) — 셰이더가 w·d·h(m)를 곱해 창 격자를 만든다.
  - 노드 'roof': translation y = 1(몸체 상단). 가로(x,z)는 정규화, 세로(y)는 미터 고정 —
    엔진은 (w, 1, d)로만 스케일하고 y = h에 놓는다. extras.roofH = 지붕 최고 높이(m), extras.scaleY = false.
  - 머티리얼 1개(정점색, 선형 RGB) 공유: 몸체는 밝은 중성색(인스턴스 외벽 팔레트 곱셈용), 기단·상가·지붕은 고정 톤.
  - 아키타입당 삼각형 ≤ 300.
  - [ARCH-2b] 공용 창 패턴 아틀라스 `atlas.png`(1024², 4×4 셀) 1장을 전 종이 공유한다. RGB = 주간 색(창틀·유리,
    벽은 흰색이라 정점색을 곱함), A = 야간 발광 마스크(0 = 벽, 0.5~1 = 창 유리, (A−0.5)×2 = 창별 난수).
    TEXCOORD_0은 패턴 셀 선택용: 면 네 모서리를 해당 셀의 안쪽 영역에 펼친다(미리보기·폴백).
    월드 스케일 타일링은 ARCH-3 셰이더가 cell = floor(uv × 4)로 셀을 고르고 fract(월드 좌표 / 타일 m)로 반복한다.
    셀 배치·타일 실치수(m)·안쪽 영역은 `atlas.json`에 기록한다. GLB는 `atlas.png`를 외부 URI로 참조한다.
치수·지붕형은 ARCH-1/ARCH-6 군집 중앙값과 서울 건물 일반 형태의 절차적 추정(실측 아님).

Usage:
  blender --background --factory-startup --python scripts/blender/gen_arch_models.py [-- --ids 21-30 --render out.png [--night]]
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
CORE = (0.84, 0.83, 0.80)          # 승강기·계단 코어
CANOPY = (0.62, 0.64, 0.66)
DOOR_IND = (0.48, 0.50, 0.52)      # 셔터·화물 문
CROSS = (0.95, 0.95, 0.93)

# [ARCH-6] ID 21~30 추가 건축 톤 (기존 1~20 상수 무변경)
COPING = (0.62, 0.62, 0.60)        # 파라펫 두겁(아연·화강석)
RECESS_WALL = (0.70, 0.69, 0.66)   # 후퇴 현관·발코니 음영 벽
PILOTI_DARK = (0.14, 0.15, 0.17)   # 1층 필로티 주차장 깊은 음영
SHOP_GLASS = (0.22, 0.26, 0.30)    # 1층 상가 프레임 유리 톤
DOOR_GLASS = (0.20, 0.23, 0.27)    # 공동현관 유리문 톤
LOUVER = (0.26, 0.29, 0.33)        # 옥상 설비·기계실 루버
SOLAR = (0.09, 0.15, 0.27)         # 학교·공공 옥상 태양광 패널
ROOF_PAD = (0.56, 0.55, 0.52)      # 옥상 설비 패드·보행로
TERRACOTTA_ROOF = (0.38, 0.19, 0.13)  # 외곽 주택 적갈 기와·슁글
WARM_STONE = (0.76, 0.73, 0.67)    # 공공·종교 화강석 필라스터
SKYLIGHT = (0.22, 0.30, 0.38)      # 천창 유리
BRONZE = (0.24, 0.19, 0.15)        # 종교시설 청동 십자·금속 부조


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

def t_office_ribbon(c):  # 띠창(업무·상가 상층): 스팬드럴 + 수평 유리 띠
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

def t_res_side(c):  # 측벽 소형창(욕실·계단실)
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

def t_solid(c):   # 무늬 없음(지붕·기단·파라펫·부속): 정점색 그대로, 야간 0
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

# 아키타입별 벽면 패턴 (상층 외벽). 상가 띠·현관·셔터 면은 부품이 직접 지정, 나머지는 solid.
ARCH_WALL_TILE = {
    1: "res-a", 2: "res-b", 3: "office-ribbon", 4: "res-a", 5: "res-b", 6: "res-a", 7: "res-b", 8: "res-b",
    9: "res-a", 10: "office-ribbon", 11: "office-ribbon", 12: "office-grid", 13: "office-ribbon", 14: "apt",
    15: "apt", 16: "apt", 17: "school", 18: "office-grid", 19: "industrial", 20: "church",
    21: "res-a", 22: "res-b", 23: "office-ribbon", 24: "res-b", 25: "office-grid",
    26: "apt", 27: "school", 28: "office-grid", 29: "industrial", 30: "church",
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
    doc = {
        "image": "atlas.png", "size": ATLAS_PX, "grid": GRID, "cellPx": CELL, "padPx": PAD,
        "uvOrigin": "top-left (glTF)",
        "channels": {"rgb": "주간 색(sRGB). 벽 = 흰색 → 정점색·인스턴스 팔레트 곱", "a": "야간 발광 마스크: 0 = 비발광, ≥0.5 = 창 유리, (a−0.5)×2 = 창별 난수(점등 임계값용). 머티리얼 alphaMode는 OPAQUE"},
        "shader": "(cx, cy) = floor(uv0 × grid); s = fract(벽 가로 m / meters[0]); t = fract(지면 위 높이 m / meters[1]) (아래→위); inner = cellPx − 2·padPx; atlasUV = ((cx·cellPx + padPx + s·inner) / size, (cy·cellPx + padPx + (1 − t)·inner) / size) — glTF 위→아래 v",
        "tiles": meta, "archWall": ARCH_WALL_TILE,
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
    """얼굴 단위 색·UV를 쌓는 경량 빌더 (bmesh로 최종 변환)."""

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
        # Blender 좌표: x 동, y 북(앞면 = -y), z 위. tile은 옆면에만 적용(상·하판은 solid)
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
    """직교 다각형(반시계, Blender xy) 외벽. u = 벽 축 방향 정규화 좌표(+0.5) → 셰이더 창 격자가 w·d 비율 유지."""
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


def shopfront(m, z1=0.27):
    # 1층 상가 띠(앞면·좌우 면): 어두운 유리 면 + 간판 페시아(색은 셰이더/간판 시스템이 덮음)
    for sides in ("s", "w", "e"):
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
    """층 슬래브 띠(4면, 얕음) — 학교·업무 건물 수평 스팬드럴."""
    for f in range(1, floors):
        z = f / floors
        m.box(-0.5 - t, 0.5 + t, -0.5 - t, 0.5 + t, z - hgt, z + hgt, col, top=True, bottom=True)


def canopy(m, x0, x1, z, depth=0.06, col=CANOPY, cols=True):
    """앞면 대형 캐노피(공공·교통) + 기둥 2."""
    m.box(x0, x1, -0.5 - depth, -0.5, z, z + 0.025, col, top=True, bottom=True)
    if cols:
        for x in (x0 + 0.02, x1 - 0.03):
            m.box(x, x + 0.012, -0.5 - depth, -0.5 - depth + 0.01, 0.0, z, col, top=False, sides="sewn")


def cargo_doors(m, n, z1=0.55, col=DOOR_IND):
    for i in range(n):
        x = -0.5 + (i + 0.5) / n
        m.quad((x - 0.32 / n, -0.5005, 0.0), (x + 0.32 / n, -0.5005, 0.0), (x + 0.32 / n, -0.5005, z1), (x - 0.32 / n, -0.5005, z1), col, tile="shutter")


# ── 지붕 (x,y 정규화 · z 미터) ────────────────────────────────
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
    """직교 다각형 평지붕: 슬래브 + 파라펫(외벽·내벽·상판) + 코어(옥탑)."""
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


# ── 아키타입 정의 (ARCH-1 ID → 몸체·지붕) ───────────────────────
def a1(b, r):  # 직사각형 저층 주거 3층형 (11.4×9.1×7.5) — 평지붕 파라펫 + 계단 옥탑
    body_common(b); entrance(b)
    return roof_flat(r, pent=[(0.12, 0.42, -0.1, 0.3, 2.6)])

def a2(b, r):  # 직사각형 저층 주거 3층형 (11.7×8.8×9.5) — 필로티 다세대: 옥탑 + 물탱크
    body_common(b, plinth=0.04)
    b.quad((-0.42, -0.5006, 0.04), (0.42, -0.5006, 0.04), (0.42, -0.5006, 0.26), (-0.42, -0.5006, 0.26), SHOP)  # 1층 필로티 음영 면
    entrance(b, x=0.3, wdt=0.16, z=0.26)
    return roof_flat(r, pent=[(-0.42, -0.12, 0.05, 0.42, 2.6)], tank=[(0.3, 0.25, 0.07, 1.3)])

def a3(b, r):  # 직사각형 상업·미분류 4층형 (13.8×10.1×14) — 1층 상가 + 평지붕 설비
    body_common(b, plinth=0.02); shopfront(b, z1=0.24)
    return roof_flat(r, parapet=1.1, pent=[(-0.1, 0.25, 0.0, 0.38, 3.0)])

def a4(b, r):  # 직사각형 저층 주거 4층형 (15.5×10.7×10.5) — 평지붕 + 옥탑 2
    body_common(b); entrance(b, x=-0.2); entrance(b, x=0.25)
    return roof_flat(r, pent=[(-0.38, -0.12, -0.05, 0.35, 2.6), (0.15, 0.4, -0.05, 0.35, 2.6)])

def a5(b, r):  # 복합형 저층 주거 3층형 (10.6×7.8×8.5) — 모임지붕(경사 슬래브)
    body_common(b); entrance(b, x=-0.15)
    return roof_hip(r, 2.0)

def a6(b, r):  # 직사각형 저층 주거 3층형 소형 (6.1×4.8×8.5) — 협소 주택 박공
    body_common(b); entrance(b, wdt=0.3, z=0.28)
    return roof_gable(r, 1.8, col=TILE_RED)

def a7(b, r):  # 직사각형 저층 주거 1층형 (10.7×8.3×3.5) — 단독 주택 기와 박공
    body_common(b, plinth=0.12); entrance(b, wdt=0.2, z=0.7)
    return roof_gable(r, 2.2, over=0.06)

def a8(b, r):  # 장방형 저층 주거 3층형 (18.3×8.0×9.9) — 연립 발코니 띠 + 평지붕 옥탑 2
    body_common(b); balcony_bands(b, 3); entrance(b, x=-0.25, wdt=0.12); entrance(b, x=0.25, wdt=0.12)
    return roof_flat(r, pent=[(-0.32, -0.18, -0.1, 0.38, 2.6), (0.18, 0.32, -0.1, 0.38, 2.6)])

def a9(b, r):  # 장방형 저층 주거 3층형 (9.5×3.9×8.5) — 세장형 다세대: 측면 현관 + 소형 옥탑
    body_common(b); entrance(b, x=0.32, wdt=0.18, z=0.28)
    return roof_flat(r, t=0.04, pent=[(-0.45, -0.2, -0.38, 0.38, 2.4)])

def a10(b, r):  # 직사각형 상업·미분류 2층형 (11.2×7.8×6.7) — 근린상가: 1층 상가 + 평지붕 물탱크
    body_common(b, plinth=0.02); shopfront(b, z1=0.42)
    return roof_flat(r, tank=[(0.28, 0.22, 0.08, 1.2)])

def a11(b, r):  # 복합형 상업·미분류 3층형 (14.6×10.6×9) — 모서리 상가 + 뒤쪽 계단실 옥탑
    body_common(b, plinth=0.02); shopfront(b, z1=0.33); entrance(b, x=0.38, wdt=0.12, z=0.3)
    return roof_flat(r, pent=[(-0.45, -0.15, 0.1, 0.45, 2.8)], tank=[(0.3, 0.3, 0.06, 1.2)])

def a12(b, r):  # 직사각형 상업·미분류 5층형 (27.4×17.4×18.3) — 업무·상가: 층 띠 + 옥상 냉각탑
    body_common(b, plinth=0.02); shopfront(b, z1=0.2); floor_bands(b, 5)
    return roof_flat(r, parapet=1.2, pent=[(-0.15, 0.15, -0.1, 0.35, 3.4)], tank=[(0.3, 0.15, 0.06, 2.2), (-0.32, 0.18, 0.05, 1.8)])

def a13(b, r):  # 장방형 상업·미분류 3층형 (27.2×9.2×10.5) — 연도형 상가 블록: 상가 띠 + 옥탑 2
    body_common(b, plinth=0.02); shopfront(b, z1=0.32)
    return roof_flat(r, pent=[(-0.36, -0.26, -0.05, 0.38, 2.8), (0.22, 0.32, -0.05, 0.38, 2.8)])

def a14(b, r):  # 직사각형 공동주택 6층형 (17.9×11.2×18.1) — 중층 아파트·도시형생활주택: 발코니 6단 + 승강기 옥탑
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

def a16(b, r):  # 복합형 공동주택 15층형 (42.9×27.1×46) — 탑상·ㄱ자 아파트: ㄱ자 몸체 + 코어 옥탑 2
    poly_walls(b, L_PLAN, 0.03, 1.0, WALL)
    poly_walls(b, L_PLAN, 0.0, 0.03, PLINTH)
    poly_cap(b, L_PLAN, 1.0, SLAB)
    cores = [(-0.25, -0.15, -0.3, -0.1, 4.5), (0.2, 0.32, 0.1, 0.3, 4.5)]
    return roof_flat_poly(r, L_PLAN, parapet=1.3, cores=cores)

def a17(b, r):  # 장방형 교육 4층형 (32.9×16.6×14.8) — 학교 교사동: 층 띠 + 중앙 현관 캐노피 + 양끝 계단실 옥탑
    body_common(b, plinth=0.04); floor_bands(b, 4); canopy(b, -0.1, 0.1, 0.2, depth=0.05)
    b.quad((-0.05, -0.5005, 0.0), (0.05, -0.5005, 0.0), (0.05, -0.5005, 0.2), (-0.05, -0.5005, 0.2), SHOP, tile="door")
    return roof_flat(r, parapet=1.1, pent=[(-0.46, -0.38, -0.1, 0.4, 3.2), (0.38, 0.46, -0.1, 0.4, 3.2)])

def a18(b, r):  # 직사각형 공공·교통 3층형 (19×12.3×10.5) — 주민센터·역사형: 대형 캐노피 + 두꺼운 파라펫
    body_common(b, plinth=0.03); canopy(b, -0.3, 0.3, 0.3, depth=0.09)
    b.quad((-0.2, -0.5005, 0.0), (0.2, -0.5005, 0.0), (0.2, -0.5005, 0.3), (-0.2, -0.5005, 0.3), SHOP, tile="door")
    return roof_flat(r, parapet=1.4, t=0.04, pent=[(0.1, 0.4, 0.0, 0.4, 3.0)])

def a19(b, r):  # 장방형 산업 2층형 (20.7×11.3×7) — 공장·창고: 화물 셔터 3 + 저경사 칼라강판 박공
    body_common(b, plinth=0.03); cargo_doors(b, 3)
    return roof_gable(r, 1.4, over=0.02, col=METAL_ROOF)

def a20(b, r):  # 직사각형 종교 4층형 (24.6×15.5×13.3) — 교회: 박공 + 앞쪽 종탑·첨탑
    body_common(b, plinth=0.04); entrance(b, x=0.0, wdt=0.2, z=0.25)
    gab = roof_gable(r, 3.0, over=0.02)
    return max(gab, spire(r, 0.36, -0.36, 0.07, 0.0, 6.0, 10.0))

# ── [ARCH-6] ID 21~30 전용 무돌출(maxFootprintOverhang=0) 부품 ──────
def z_wall_quad(m, side, a, b, coord, z0, z1, col=WALL, tile=None):
    """축 정렬 외벽 한 장(UV: 벽 축 정규화 좌표 +0.5, 높이 z). 모든 좌표는 [-0.5, 0.5] 엄수."""
    if side == "s":  # 앞면(-y), x: a->b
        uv = [(a + 0.5, z0), (b + 0.5, z0), (b + 0.5, z1), (a + 0.5, z1)]
        m.quad((a, coord, z0), (b, coord, z0), (b, coord, z1), (a, coord, z1), col, uv if tile is None else None, tile=tile)
    elif side == "n":  # 뒷면(+y), x: b->a
        uv = [(0.5 - b, z0), (0.5 - a, z0), (0.5 - a, z1), (0.5 - b, z1)]
        m.quad((b, coord, z0), (a, coord, z0), (a, coord, z1), (b, coord, z1), col, uv if tile is None else None, tile=tile)
    elif side == "w":  # 좌측(-x), y: b->a
        uv = [(0.5 - b, z0), (0.5 - a, z0), (0.5 - a, z1), (0.5 - b, z1)]
        m.quad((coord, b, z0), (coord, a, z0), (coord, a, z1), (coord, b, z1), col, uv if tile is None else None, tile=tile)
    elif side == "e":  # 우측(+x), y: a->b
        uv = [(a + 0.5, z0), (b + 0.5, z0), (b + 0.5, z1), (a + 0.5, z1)]
        m.quad((coord, a, z0), (coord, b, z0), (coord, b, z1), (coord, a, z1), col, uv if tile is None else None, tile=tile)


def z_walls(m, z0, z1, inset=0.008, col=WALL, sides="snew"):
    """정규화 몸체 4면(inset ≥ 0 → [-0.5, 0.5] 안쪽, 띠·필라스터와 z-fighting 없음)."""
    a, b = -0.5 + inset, 0.5 - inset
    if "s" in sides: z_wall_quad(m, "s", a, b, a, z0, z1, col)
    if "e" in sides: z_wall_quad(m, "e", a, b, b, z0, z1, col)
    if "n" in sides: z_wall_quad(m, "n", a, b, b, z0, z1, col)
    if "w" in sides: z_wall_quad(m, "w", a, b, a, z0, z1, col)


def z_front_split(m, inset, z0, z1, openings, col=WALL):
    """앞면(-y)을 개구부(openings: [(x0, x1, oz0, oz1)]) 주위로 분할해 겹침·z-fighting 제거."""
    a, b = -0.5 + inset, 0.5 - inset
    y = a
    ops = sorted(openings, key=lambda o: o[0])
    # 개구부 상단 연속대(모든 개구부가 같은 상단 oz1을 공유하거나 최고 oz1 위)
    top_z = max(o[3] for o in ops)
    if top_z < z1:
        z_wall_quad(m, "s", a, b, y, top_z, z1, col)
    cur = a
    for x0, x1, oz0, oz1 in ops:
        if x0 > cur + 1e-5:
            z_wall_quad(m, "s", cur, x0, y, z0, top_z, col)
        if oz0 > z0 + 1e-5:
            z_wall_quad(m, "s", x0, x1, y, z0, oz0, col)
        if oz1 < top_z - 1e-5:
            z_wall_quad(m, "s", x0, x1, y, oz1, top_z, col)
        cur = x1
    if cur < b - 1e-5:
        z_wall_quad(m, "s", cur, b, y, z0, top_z, col)


def z_recess(m, x0, x1, y_out, y_in, z0, z1, back_col, jamb_col=RECESS_WALL, back_tile=None, floor_col=None):
    """앞면(-y) 진짜 3D 후퇴 공간(현관·상가·필로티·하역장): 좌우 잼 + 상단 소핏 + 후퇴 배면."""
    # 배면(앞 -y 향함)
    m.quad((x0, y_in, z0), (x1, y_in, z0), (x1, y_in, z1), (x0, y_in, z1), back_col, tile=back_tile)
    # 좌측 잼(+x 향함)
    m.quad((x0, y_out, z0), (x0, y_in, z0), (x0, y_in, z1), (x0, y_out, z1), jamb_col)
    # 우측 잼(-x 향함)
    m.quad((x1, y_in, z0), (x1, y_out, z0), (x1, y_out, z1), (x1, y_in, z1), jamb_col)
    # 상단 소핏(-z 향함)
    m.quad((x0, y_in, z1), (x1, y_in, z1), (x1, y_out, z1), (x0, y_out, z1), jamb_col)
    if floor_col is not None:
        m.quad((x0, y_out, z0), (x1, y_out, z0), (x1, y_in, z0), (x0, y_in, z0), floor_col)


def z_belt(m, z0, z1, inset=0.0, col=TRIM):
    """4면 수평 슬래브/코니스 띠(기본 inset=0 → ±0.500 경계 정합, 무돌출)."""
    a, b = -0.5 + inset, 0.5 - inset
    m.box(a, b, a, b, z0, z1, col, top=True, bottom=True)


def z_top_cap(m, inset=0.0):
    """몸체 상단 마감판(지붕 아래 틈 차단)."""
    a, b = -0.5 + inset, 0.5 - inset
    m.quad((a, a, 1.0), (b, a, 1.0), (b, b, 1.0), (a, b, 1.0), SLAB)


def z_roof_flat(m, parapet=0.82, coping=0.90, t=0.032, deck_col=ROOF_FLAT, p_col=PARAPET, c_col=COPING):
    """평지붕 + 파라펫 + 두겁(coping) — 모든 정점 [-0.5, 0.5] 엄수, 최고 높이 = coping(m)."""
    a, b = -0.5, 0.5
    # 방수 옥상 바닥(상판만)
    m.quad((a + t, a + t, 0.08), (b - t, a + t, 0.08), (b - t, b - t, 0.08), (a + t, b - t, 0.08), deck_col)
    # 파라펫 벽체(0..parapet)
    m.box(a, b, a, a + t, 0.0, parapet, p_col, top=False)
    m.box(a, b, b - t, b, 0.0, parapet, p_col, top=False)
    m.box(a, a + t, a + t, b - t, 0.0, parapet, p_col, top=False, sides="we")
    m.box(b - t, b, a + t, b - t, 0.0, parapet, p_col, top=False, sides="we")
    # 두겁 캡(parapet..coping)
    m.box(a, b, a, a + t, parapet, coping, c_col, top=True)
    m.box(a, b, b - t, b, parapet, coping, c_col, top=True)
    m.box(a, a + t, a + t, b - t, parapet, coping, c_col, top=True, sides="we")
    m.box(b - t, b, a + t, b - t, parapet, coping, c_col, top=True, sides="we")
    return coping


def z_hvac(m, x0, x1, y0, y1, z0, z1, col=PENT, louv=LOUVER):
    """옥상 실외기/기계실 유닛(앞면 루버 밴드 포함)."""
    m.box(x0, x1, y0, y1, z0, z1, col, top=True)
    # 상단 배기 그릴
    dx, dy = (x1 - x0) * 0.14, (y1 - y0) * 0.14
    m.quad((x0 + dx, y0 + dy, z1 + 0.015), (x1 - dx, y0 + dy, z1 + 0.015),
           (x1 - dx, y1 - dy, z1 + 0.015), (x0 + dx, y1 - dy, z1 + 0.015), louv)


def z_solar_row(m, x0, x1, y0, y1, z_low=0.22, z_high=0.78):
    """남향(-y) 경사 태양광 패널 열(양면 + 지지대)."""
    # 상부 패널(남향 경사, 외향 법선 -y/+z)
    m.quad((x0, y0, z_low), (x1, y0, z_low), (x1, y1, z_high), (x0, y1, z_high), SOLAR)
    # 후면 지지 수직면(+y 향함)
    m.quad((x1, y1, 0.08), (x0, y1, 0.08), (x0, y1, z_high), (x1, y1, z_high), LOUVER)
    # 좌우 측면 삼각 지지
    m.tri((x0, y1, 0.08), (x0, y0, 0.08), (x0, y1, z_high), LOUVER)
    m.tri((x1, y0, 0.08), (x1, y1, 0.08), (x1, y1, z_high), LOUVER)


def z_roof_gable(m, rise=1.88, cap_h=0.12, wall_inset=0.035, col=TERRACOTTA_ROOF, ridge_col=TILE, monitor=False):
    """무돌출 박공 지붕(처마 [-0.5, 0.5], 몸체 후퇴로 실제 처마 깊이 표현, 전 면 외향 법선)."""
    a, b = -0.5, 0.5
    wa, wb = -0.5 + wall_inset, 0.5 - wall_inset
    zr = rise
    # 처마 밑면(-z 외향)
    m.quad((a, b, 0.0), (b, b, 0.0), (b, a, 0.0), (a, a, 0.0), PLINTH)
    # 앞·뒤 경사면
    m.quad((a, a, 0.0), (b, a, 0.0), (b, 0.0, zr), (a, 0.0, zr), col)
    m.quad((b, b, 0.0), (a, b, 0.0), (a, 0.0, zr), (b, 0.0, zr), col)
    # 좌(-x)·우(+x) 박공 삼각벽 — 몸체 벽면(wa, wb)에 정합, 외향 법선
    z_g = zr * (1.0 - wall_inset / 0.5)
    m.tri((wa, wb, 0.0), (wa, wa, 0.0), (wa, 0.0, z_g), WALL)
    m.tri((wb, wa, 0.0), (wb, wb, 0.0), (wb, 0.0, z_g), WALL)
    if monitor:
        # 산업용 용마루 환기 모니터(rise -> rise + cap_h = 2.0m)
        mx0, mx1, my = -0.38, 0.38, 0.08
        z_m0 = zr * (1.0 - my / 0.5)
        z_m1 = zr + cap_h - 0.14
        m.box(mx0, mx1, -my, my, z_m0, z_m1, LOUVER, top=False)
        m.quad((mx0 - 0.02, -my - 0.02, z_m1), (mx1 + 0.02, -my - 0.02, z_m1), (mx1 + 0.02, 0.0, zr + cap_h), (mx0 - 0.02, 0.0, zr + cap_h), ridge_col)
        m.quad((mx1 + 0.02, my + 0.02, z_m1), (mx0 - 0.02, my + 0.02, z_m1), (mx0 - 0.02, 0.0, zr + cap_h), (mx1 + 0.02, 0.0, zr + cap_h), ridge_col)
        m.tri((mx0 - 0.02, my + 0.02, z_m1), (mx0 - 0.02, -my - 0.02, z_m1), (mx0 - 0.02, 0.0, zr + cap_h), ridge_col)
        m.tri((mx1 + 0.02, -my - 0.02, z_m1), (mx1 + 0.02, my + 0.02, z_m1), (mx1 + 0.02, 0.0, zr + cap_h), ridge_col)
        return zr + cap_h
    # 용마루 마루대(최고 높이 = rise + cap_h)
    m.box(a, b, -0.012, 0.012, zr - 0.02, zr + cap_h, ridge_col, top=True)
    return zr + cap_h


# ── [ARCH-6] 잔여 아키타입 정의 (ID 21~30, maxFootprintOverhang=0) ──
def a21(b, r):  # 직사각 외곽군 저층 주거 3층형 (12.8×9.6×8.5, flat 0.9m) — 서울 외곽 3층 다가구·다세대
    ins = 0.010
    b.box(-0.5, 0.5, -0.5, 0.5, 0.0, 0.075, PLINTH, top=True)
    z_walls(b, 0.075, 0.965, inset=ins, sides="enw")
    z_front_split(b, ins, 0.075, 0.965, [(0.12, 0.36, 0.075, 0.32)])
    z_recess(b, 0.12, 0.36, -0.5 + ins, -0.435, 0.075, 0.32, DOOR_GLASS, RECESS_WALL, back_tile="door", floor_col=PLINTH)
    # 현관 위 수평 캐노피 + 좌우 석재 필라스터(±0.500 경계 정합)
    b.box(0.09, 0.39, -0.5, -0.5 + ins, 0.32, 0.355, WARM_STONE, top=True, bottom=True, sides="sew")
    b.box(0.09, 0.12, -0.5, -0.5 + ins, 0.075, 0.32, WARM_STONE, top=False, sides="sew")
    b.box(0.36, 0.39, -0.5, -0.5 + ins, 0.075, 0.32, WARM_STONE, top=False, sides="sew")
    # 2·3층 석재 허리띠 + 상부 코니스
    z_belt(b, 0.345, 0.365, 0.0, TRIM)
    z_belt(b, 0.660, 0.680, 0.0, TRIM)
    b.box(-0.5, 0.5, -0.5, 0.5, 0.965, 1.0, PARAPET, top=True, bottom=True)
    # 지붕: 0.90m 파라펫·두겁 + 저층 계단 해치(0.86m, 측면 출입문) + 실외기 2기
    h = z_roof_flat(r, parapet=0.82, coping=0.90, t=0.034)
    r.box(-0.41, -0.14, 0.04, 0.38, 0.08, 0.86, PENT, top=False)
    r.box(-0.42, -0.13, 0.03, 0.39, 0.86, 0.90, COPING, top=True)
    r.quad((-0.138, 0.11, 0.10), (-0.138, 0.29, 0.10), (-0.138, 0.29, 0.78), (-0.138, 0.11, 0.78), LOUVER)
    r.quad((0.06, -0.10, 0.11), (0.40, -0.10, 0.11), (0.40, 0.34, 0.11), (0.06, 0.34, 0.11), ROOF_PAD)
    z_hvac(r, 0.10, 0.24, 0.12, 0.30, 0.11, 0.66)
    z_hvac(r, 0.27, 0.39, 0.12, 0.30, 0.11, 0.62)
    return h


def a22(b, r):  # 직사각 외곽군 저층 주거 3층형 (10.8×7.3×8.5, flat 0.9m) — 협폭 신축 필로티 빌라
    ins = 0.009
    # 1층 후퇴 필로티 주차장(앞면 깊은 음영 + 3열 기둥) + 우측 계단실 현관
    b.box(-0.5, 0.5, -0.5, 0.5, 0.0, 0.035, PLINTH, top=True)
    z_walls(b, 0.035, 0.31, inset=ins, sides="enw")
    # 필로티 좌·중·우 기둥(±0.500 정합) + 우측 현관
    z_recess(b, -0.41, 0.14, -0.5, -0.35, 0.035, 0.30, PILOTI_DARK, RECESS_WALL, floor_col=PLINTH)
    z_recess(b, 0.22, 0.42, -0.5, -0.43, 0.035, 0.30, DOOR_GLASS, RECESS_WALL, back_tile="door", floor_col=PLINTH)
    b.box(-0.5, -0.41, -0.5, -0.41, 0.035, 0.31, WARM_STONE, top=False, sides="sew")
    b.box(-0.17, -0.10, -0.5, -0.42, 0.035, 0.30, WARM_STONE, top=False, sides="sew")
    b.box(0.14, 0.22, -0.5, -0.42, 0.035, 0.31, WARM_STONE, top=False, sides="sew")
    b.box(0.42, 0.5, -0.5, -0.41, 0.035, 0.31, WARM_STONE, top=False, sides="sew")
    # 2~3층 상부 매스(res-b 와이드창) + 층별 발코니 눈썹 띠
    z_belt(b, 0.30, 0.335, 0.0, SLAB)
    z_walls(b, 0.335, 0.965, inset=ins, sides="snew")
    b.box(-0.46, 0.46, -0.5, -0.5 + ins, 0.645, 0.675, TRIM, top=True, bottom=True, sides="sew")
    b.box(-0.46, 0.46, 0.5 - ins, 0.5, 0.645, 0.675, TRIM, top=True, bottom=True, sides="new")
    b.box(-0.5, 0.5, -0.5, 0.5, 0.965, 1.0, PARAPET, top=True, bottom=True)
    # 지붕: 0.90m 파라펫 + 천창 채광 박스 + 설비 클러스터
    h = z_roof_flat(r, parapet=0.82, coping=0.90, t=0.036)
    r.box(-0.34, -0.02, -0.22, 0.14, 0.08, 0.72, PENT, top=False)
    r.quad((-0.34, -0.22, 0.72), (-0.02, -0.22, 0.72), (-0.02, 0.14, 0.86), (-0.34, 0.14, 0.86), SKYLIGHT)
    r.quad((-0.02, 0.14, 0.72), (-0.34, 0.14, 0.72), (-0.34, 0.14, 0.86), (-0.02, 0.14, 0.86), COPING)
    r.tri((-0.34, 0.14, 0.72), (-0.34, -0.22, 0.72), (-0.34, 0.14, 0.86), COPING)
    r.tri((-0.02, -0.22, 0.72), (-0.02, 0.14, 0.72), (-0.02, 0.14, 0.86), COPING)
    z_hvac(r, 0.14, 0.38, 0.08, 0.34, 0.08, 0.68)
    return h


def a23(b, r):  # 직사각 외곽군 상업·미분류 3층형 (13.1×9.4×10.5, flat 0.9m) — 1층 후퇴 상가 + 2·3층 띠창 근린상가
    ins = 0.010
    b.box(-0.5, 0.5, -0.5, 0.5, 0.0, 0.025, PLINTH, top=False)
    # 1층 후퇴 전면 상가(앞면 2베이 + 좌우 측면 리턴 쇼윈도) + 모서리 기둥
    z_recess(b, -0.42, 0.18, -0.5, -0.455, 0.025, 0.31, SHOP_GLASS, RECESS_WALL, back_tile="shop", floor_col=PLINTH)
    z_recess(b, 0.26, 0.43, -0.5, -0.455, 0.025, 0.31, DOOR_GLASS, RECESS_WALL, back_tile="door", floor_col=PLINTH)
    b.box(-0.5, -0.42, -0.5, -0.42, 0.025, 0.31, WARM_STONE, top=False, sides="sew")
    b.box(0.18, 0.26, -0.5, -0.43, 0.025, 0.31, WARM_STONE, top=False, sides="sew")
    b.box(0.43, 0.5, -0.5, -0.42, 0.025, 0.31, WARM_STONE, top=False, sides="sew")
    # 좌·우 1층 상가 리턴 + 뒷면 벽
    z_wall_quad(b, "w", -0.42, 0.42, -0.465, 0.025, 0.31, SHOP_GLASS, tile="shop")
    z_wall_quad(b, "e", -0.42, 0.42, 0.465, 0.025, 0.31, SHOP_GLASS, tile="shop")
    b.box(-0.5, -0.42, 0.42, 0.5, 0.025, 0.31, WARM_STONE, top=False, sides="wn")
    b.box(0.42, 0.5, 0.42, 0.5, 0.025, 0.31, WARM_STONE, top=False, sides="en")
    z_wall_quad(b, "n", -0.42, 0.42, 0.5 - ins, 0.025, 0.31, RECESS_WALL)
    # 연속 간판 페시아 띠(±0.500 정합)
    z_belt(b, 0.31, 0.375, 0.0, FASCIA)
    # 2~3층 상업 띠창 + 모서리 세로 필라스터 + 코니스
    z_walls(b, 0.375, 0.965, inset=ins, sides="snew")
    for sx in (-0.5, 0.455):
        b.box(sx, sx + 0.045, -0.5, -0.5 + ins, 0.375, 0.965, WARM_STONE, top=False, sides="sew")
        b.box(sx, sx + 0.045, 0.5 - ins, 0.5, 0.375, 0.965, WARM_STONE, top=False, sides="new")
    z_belt(b, 0.66, 0.685, 0.0, TRIM)
    b.box(-0.5, 0.5, -0.5, 0.5, 0.965, 1.0, PARAPET, top=True, bottom=True)
    # 지붕: 0.90m 파라펫 + 후면 기계 루버 박스 + 점검 보행로 + 실외기 2기
    h = z_roof_flat(r, parapet=0.82, coping=0.90, t=0.034)
    r.quad((-0.38, -0.24, 0.10), (0.12, -0.24, 0.10), (0.12, 0.08, 0.10), (-0.38, 0.08, 0.10), ROOF_PAD)
    r.box(-0.38, 0.10, 0.14, 0.40, 0.08, 0.84, LOUVER, top=False)
    r.box(-0.39, 0.11, 0.13, 0.41, 0.84, 0.89, COPING, top=True)
    z_hvac(r, 0.18, 0.38, -0.26, -0.04, 0.08, 0.66)
    z_hvac(r, 0.18, 0.38, 0.04, 0.28, 0.08, 0.66)
    return h


def a24(b, r):  # 복합 외곽군 저층 주거 2층형 (9.9×7.6×3.5~7.0, gable 2.0m) — 구릉지 단독·박공 주택
    # 몸체를 3.5% 후퇴(±0.465) → 박공 처마가 ±0.500에서 무돌출 상태로 진짜 처마 깊이 형성
    wi = 0.035
    pi = 0.022
    b.box(-0.5 + pi, 0.5 - pi, -0.5 + pi, 0.5 - pi, 0.0, 0.11, PLINTH, top=True)
    z_walls(b, 0.11, 1.0, inset=wi, sides="enw")
    z_front_split(b, wi, 0.11, 1.0, [(-0.17, 0.17, 0.11, 0.57)])
    z_recess(b, -0.17, 0.17, -0.5 + wi, -0.40, 0.11, 0.57, DOOR_GLASS, RECESS_WALL, back_tile="door", floor_col=PLINTH)
    # 포치 상인방 & 좌우 석재 기둥(기단선 ±0.478 정합)
    b.box(-0.21, 0.21, -0.5 + pi, -0.5 + wi, 0.57, 0.63, WARM_STONE, top=True, bottom=True, sides="sew")
    b.box(-0.21, -0.17, -0.5 + pi, -0.5 + wi, 0.11, 0.57, WARM_STONE, top=False, sides="sew")
    b.box(0.17, 0.21, -0.5 + pi, -0.5 + wi, 0.11, 0.57, WARM_STONE, top=False, sides="sew")
    # 상단 처마 몰딩
    b.box(-0.5 + wi - 0.008, 0.5 - wi + 0.008, -0.5 + wi - 0.008, 0.5 - wi + 0.008, 0.955, 1.0, TRIM, top=True, bottom=True)
    # 지붕: 적갈 박공(처마 ±0.500, 용마루 2.00m) + 처마 페시아 + 후면 경사 굴뚝
    h = z_roof_gable(r, rise=1.88, cap_h=0.12, wall_inset=wi, col=TERRACOTTA_ROOF, ridge_col=TILE)
    r.box(-0.5, 0.5, -0.5, -0.488, 0.0, 0.12, TILE, top=False, sides="sew")
    r.box(-0.5, 0.5, 0.488, 0.5, 0.0, 0.12, TILE, top=False, sides="new")
    r.box(0.20, 0.32, 0.14, 0.26, 0.95, 1.88, WARM_STONE, top=False)
    r.box(0.19, 0.33, 0.13, 0.27, 1.88, 1.96, COPING, top=True)
    return h


def a25(b, r):  # 직사각 외곽군 상업·미분류 4층형 (23.0×13.1×13.8, flat 0.9m) — 간선변 4층 근린업무 빌딩
    ins = 0.012
    b.box(-0.5, 0.5, -0.5, 0.5, 0.0, 0.025, PLINTH, top=False)
    # 1층 3베이 후퇴 아케이드 상가(앞면 3베이 + 4개 화강석 기둥)
    z_recess(b, -0.43, -0.18, -0.5, -0.45, 0.025, 0.25, SHOP_GLASS, RECESS_WALL, back_tile="shop", floor_col=PLINTH)
    z_recess(b, -0.12, 0.12, -0.5, -0.45, 0.025, 0.25, DOOR_GLASS, RECESS_WALL, back_tile="door", floor_col=PLINTH)
    z_recess(b, 0.18, 0.43, -0.5, -0.45, 0.025, 0.25, SHOP_GLASS, RECESS_WALL, back_tile="shop", floor_col=PLINTH)
    for x0, x1 in ((-0.5, -0.43), (-0.18, -0.12), (0.12, 0.18), (0.43, 0.5)):
        b.box(x0, x1, -0.5, -0.44, 0.025, 0.25, WARM_STONE, top=False, sides="sew")
    # 좌우·후면 1층
    z_wall_quad(b, "w", -0.44, 0.44, -0.46, 0.025, 0.25, SHOP_GLASS, tile="shop")
    z_wall_quad(b, "e", -0.44, 0.44, 0.46, 0.025, 0.25, SHOP_GLASS, tile="shop")
    b.box(-0.5, -0.44, 0.44, 0.5, 0.025, 0.25, WARM_STONE, top=False, sides="wn")
    b.box(0.44, 0.5, 0.44, 0.5, 0.025, 0.25, WARM_STONE, top=False, sides="en")
    z_wall_quad(b, "n", -0.44, 0.44, 0.5 - ins, 0.025, 0.25, RECESS_WALL)
    # 1층 상가 페시아
    z_belt(b, 0.25, 0.30, 0.0, FASCIA)
    # 2~4층 커튼월 격자 + 수평 스팬드럴 띠 2단 + 수직 필라스터 리듬
    z_walls(b, 0.30, 0.965, inset=ins, sides="snew")
    for z in (0.52, 0.74):
        z_belt(b, z, z + 0.022, 0.0, TRIM)
    for x0, x1 in ((-0.5, -0.465), (-0.165, -0.135), (0.135, 0.165), (0.465, 0.5)):
        b.box(x0, x1, -0.5, -0.5 + ins, 0.30, 0.965, WARM_STONE, top=False, sides="sew")
    b.box(-0.5, 0.5, -0.5, 0.5, 0.965, 1.0, PARAPET, top=True, bottom=True)
    # 지붕: 0.90m 이중 파라펫 + 냉각/공조 루버 인클로저 2기 + 점검 보행로
    h = z_roof_flat(r, parapet=0.82, coping=0.90, t=0.030)
    r.quad((-0.40, -0.05, 0.10), (0.40, -0.05, 0.10), (0.40, 0.08, 0.10), (-0.40, 0.08, 0.10), ROOF_PAD)
    z_hvac(r, -0.36, -0.08, 0.12, 0.38, 0.08, 0.86, col=PENT, louv=LOUVER)
    z_hvac(r, 0.08, 0.36, 0.12, 0.38, 0.08, 0.86, col=PENT, louv=LOUVER)
    return h


def a26(b, r):  # 장방형군 공동주택 13층형 (적합 18.2×11.1×17.5, rooftopPenthouse 2.6m) — 판상형 중·고층 아파트
    ins = 0.012
    # 1층 필로티 주차장 + 중앙 로비 공동현관
    b.box(-0.5, 0.5, -0.5, 0.5, 0.0, 0.02, PLINTH, top=False)
    z_recess(b, -0.43, -0.14, -0.5, -0.42, 0.02, 0.12, PILOTI_DARK, RECESS_WALL)
    z_recess(b, -0.09, 0.09, -0.5, -0.43, 0.02, 0.12, DOOR_GLASS, RECESS_WALL, back_tile="door", floor_col=PLINTH)
    z_recess(b, 0.14, 0.43, -0.5, -0.42, 0.02, 0.12, PILOTI_DARK, RECESS_WALL)
    for x0, x1 in ((-0.5, -0.43), (-0.14, -0.09), (0.09, 0.14), (0.43, 0.5)):
        b.box(x0, x1, -0.5, -0.42, 0.02, 0.12, CORE, top=False, sides="sew")
    z_walls(b, 0.02, 0.12, inset=ins, sides="enw")
    z_belt(b, 0.12, 0.145, 0.0, SLAB)
    # 상층 공동주택 발코니 외벽(apt, 앞·뒤만 — 좌우는 측벽 전단벽) + 앞뒤 4단 발코니 슬래브
    z_walls(b, 0.145, 0.97, inset=ins, sides="sn")
    for z in (0.30, 0.47, 0.64, 0.81):
        b.box(-0.46, 0.46, -0.5, -0.5 + ins, z, z + 0.020, TRIM, top=True, bottom=True, sides="s")
        b.box(-0.46, 0.46, 0.5 - ins, 0.5, z, z + 0.020, TRIM, top=True, bottom=False, sides="n")
    b.box(-0.5, -0.46, -0.5, 0.5, 0.145, 0.97, CORE, top=False, sides="swn")
    b.box(0.46, 0.5, -0.5, 0.5, 0.145, 0.97, CORE, top=False, sides="sen")
    b.box(-0.5, 0.5, -0.5, 0.5, 0.97, 1.0, PARAPET, top=True, bottom=False)
    # 지붕: 안전 파라펫(1.18m) + 승강기·계단 코어 옥탑 2동(정확히 2.60m) + 중앙 설비 박스
    z_roof_flat(r, parapet=1.10, coping=1.18, t=0.028)
    for x0, x1 in ((-0.35, -0.14), (0.14, 0.35)):
        r.box(x0, x1, 0.02, 0.38, 0.08, 2.48, CORE, top=False)
        r.box(x0 - 0.012, x1 + 0.012, 0.008, 0.392, 2.48, 2.60, COPING, top=True, bottom=False)
        # 옥탑 앞면 환기 루버
        r.quad((x0 + 0.03, 0.018, 1.65), (x1 - 0.03, 0.018, 1.65), (x1 - 0.03, 0.018, 2.15), (x0 + 0.03, 0.018, 2.15), LOUVER)
    r.box(-0.08, 0.08, 0.14, 0.34, 0.08, 0.92, PENT, top=True)
    return 2.60


def a27(b, r):  # 장방형군 교육 5층형 (적합 30.4×14.9×13.8, flat 0.9m) — 5층 학교 교사동 + 옥상 태양광
    ins = 0.011
    b.box(-0.5, 0.5, -0.5, 0.5, 0.0, 0.045, PLINTH, top=True)
    z_walls(b, 0.045, 0.965, inset=ins, sides="enw")
    z_front_split(b, ins, 0.045, 0.965, [(-0.11, 0.11, 0.045, 0.24)])
    z_recess(b, -0.11, 0.11, -0.5 + ins, -0.43, 0.045, 0.24, DOOR_GLASS, RECESS_WALL, back_tile="door", floor_col=PLINTH)
    # 중앙 현관 포털 기둥·캐노피 + 양끝 계단실 수직 프레임
    b.box(-0.14, 0.14, -0.5, -0.5 + ins, 0.24, 0.275, WARM_STONE, top=True, bottom=True, sides="sew")
    b.box(-0.14, -0.11, -0.5, -0.5 + ins, 0.045, 0.24, WARM_STONE, top=False, sides="sew")
    b.box(0.11, 0.14, -0.5, -0.5 + ins, 0.045, 0.24, WARM_STONE, top=False, sides="sew")
    b.box(-0.5, -0.465, -0.5, -0.5 + ins, 0.045, 0.965, WARM_STONE, top=False, sides="sew")
    b.box(0.465, 0.5, -0.5, -0.5 + ins, 0.045, 0.965, WARM_STONE, top=False, sides="sew")
    # 교실 수평 차양 슬래브 띠(4단)
    for z in (0.24, 0.48, 0.72):
        z_belt(b, z, z + 0.020, 0.0, TRIM)
    b.box(-0.5, 0.5, -0.5, 0.5, 0.965, 1.0, PARAPET, top=True, bottom=True)
    # 지붕: 0.90m 파라펫 + 서울 학교 특징 태양광 패널 2열 + 양끝 저층 계단 해치
    h = z_roof_flat(r, parapet=0.82, coping=0.90, t=0.026)
    z_solar_row(r, -0.34, -0.04, -0.26, -0.04, 0.20, 0.78)
    z_solar_row(r, 0.04, 0.34, -0.26, -0.04, 0.20, 0.78)
    z_solar_row(r, -0.34, -0.04, 0.08, 0.30, 0.20, 0.78)
    z_solar_row(r, 0.04, 0.34, 0.08, 0.30, 0.20, 0.78)
    r.box(-0.45, -0.37, 0.12, 0.38, 0.08, 0.86, PENT, top=True)
    r.box(0.37, 0.45, 0.12, 0.38, 0.08, 0.86, PENT, top=True)
    return h


def a28(b, r):  # 직사각 외곽군 공공·교통 3층형 (17.3×11.7×9.6, flat 0.9m) — 주민센터·공공청사·역사
    ins = 0.012
    b.box(-0.5, 0.5, -0.5, 0.5, 0.0, 0.055, PLINTH, top=False)
    # 1층 깊은 공공 열주(콜로네이드) 포치 + 중앙 유리 로비
    z_recess(b, -0.42, -0.24, -0.5, -0.42, 0.055, 0.35, SHOP_GLASS, RECESS_WALL, back_tile="shop", floor_col=PLINTH)
    z_recess(b, -0.18, 0.18, -0.5, -0.41, 0.055, 0.35, DOOR_GLASS, RECESS_WALL, back_tile="door", floor_col=PLINTH)
    z_recess(b, 0.24, 0.42, -0.5, -0.42, 0.055, 0.35, SHOP_GLASS, RECESS_WALL, back_tile="shop", floor_col=PLINTH)
    for x0, x1 in ((-0.5, -0.42), (-0.24, -0.18), (0.18, 0.24), (0.42, 0.5)):
        b.box(x0, x1, -0.5, -0.41, 0.055, 0.35, WARM_STONE, top=False, sides="sew")
    z_walls(b, 0.055, 0.35, inset=ins, sides="enw")
    # 두꺼운 공공 캐노피 엔태블러처 + 2~3층 격자 유리 + 연속 수직 필라스터 + 상부 석재 코니스
    z_belt(b, 0.35, 0.405, 0.0, WARM_STONE)
    z_walls(b, 0.405, 0.945, inset=ins, sides="snew")
    for x0, x1 in ((-0.5, -0.46), (-0.23, -0.19), (0.19, 0.23), (0.46, 0.5)):
        b.box(x0, x1, -0.5, -0.5 + ins, 0.405, 0.945, WARM_STONE, top=False, sides="sew")
    z_belt(b, 0.67, 0.695, 0.0, TRIM)
    b.box(-0.5, 0.5, -0.5, 0.5, 0.945, 1.0, WARM_STONE, top=True, bottom=True)
    # 지붕: 0.90m 파라펫 + 중앙 아트리움 채광 천창 + 후면 루버 기계실
    h = z_roof_flat(r, parapet=0.82, coping=0.90, t=0.036, c_col=WARM_STONE)
    # 중앙 채광 사각뿔형 아트리움 천창(0.08..0.88m)
    sx0, sx1, sy0, sy1, sz0, sz1 = -0.18, 0.18, -0.20, 0.08, 0.08, 0.42
    r.box(sx0, sx1, sy0, sy1, sz0, sz1, COPING, top=False)
    apex = (0.0, -0.06, 0.88)
    r.tri((sx0, sy0, sz1), (sx1, sy0, sz1), apex, SKYLIGHT)
    r.tri((sx1, sy0, sz1), (sx1, sy1, sz1), apex, SKYLIGHT)
    r.tri((sx1, sy1, sz1), (sx0, sy1, sz1), apex, SKYLIGHT)
    r.tri((sx0, sy1, sz1), (sx0, sy0, sz1), apex, SKYLIGHT)
    z_hvac(r, -0.32, 0.32, 0.18, 0.38, 0.08, 0.78, col=PENT, louv=LOUVER)
    return h


def a29(b, r):  # 직사각 외곽군 산업 2층형 (20.7×11.0×7.0, gable 2.0m) — 2층 경공업 공장·물류창고
    wi = 0.025
    b.box(-0.5 + 0.015, 0.5 - 0.015, -0.5 + 0.015, 0.5 - 0.015, 0.0, 0.06, PLINTH, top=True)
    z_walls(b, 0.06, 1.0, inset=wi, sides="enw")
    # 앞면 2개 대형 하역 셔터 베이 + 우측 사무실 출입문
    z_front_split(b, wi, 0.06, 1.0, [(-0.41, -0.10, 0.06, 0.56), (-0.02, 0.27, 0.06, 0.56), (0.33, 0.43, 0.06, 0.38)])
    z_recess(b, -0.41, -0.10, -0.5 + wi, -0.44, 0.06, 0.56, DOOR_IND, PLINTH, back_tile="shutter", floor_col=PLINTH)
    z_recess(b, -0.02, 0.27, -0.5 + wi, -0.44, 0.06, 0.56, DOOR_IND, PLINTH, back_tile="shutter", floor_col=PLINTH)
    z_recess(b, 0.33, 0.43, -0.5 + wi, -0.44, 0.06, 0.38, DOOR_GLASS, RECESS_WALL, back_tile="door", floor_col=PLINTH)
    # 철골 수직 기둥 프레임(하역장 양옆·중앙) + 연속 금속 차양(±0.500 경계 정합, 무돌출)
    for x0, x1 in ((-0.44, -0.41), (-0.08, -0.04), (0.27, 0.30)):
        b.box(x0, x1, -0.5 + 0.015, -0.5 + wi, 0.06, 0.56, LOUVER, top=False, sides="sew")
    b.box(-0.44, 0.30, -0.5, -0.5 + wi, 0.56, 0.61, METAL_ROOF, top=True, bottom=True, sides="sew")
    b.box(0.31, 0.45, -0.5, -0.5 + wi, 0.38, 0.42, CANOPY, top=True, bottom=True, sides="sew")
    z_top_cap(b, wi)
    # 지붕: 칼라강판 저경사 박공 + 용마루 환기 모니터(정확히 2.00m)
    return z_roof_gable(r, rise=1.42, cap_h=0.58, wall_inset=wi, col=METAL_ROOF, ridge_col=COPING, monitor=True)


def a30(b, r):  # 직사각 외곽군 종교 4층형 (23.8×14.5×12.0, flat 0.9m) — 현대 도심 평지붕 종교시설·예배당
    ins = 0.012
    b.box(-0.5, 0.5, -0.5, 0.5, 0.0, 0.06, PLINTH, top=False)
    z_walls(b, 0.06, 0.94, inset=ins, sides="enw")
    # 앞면 2층고 중앙 예배당 포털(후퇴 현관) + 좌우 아치창 외벽
    z_front_split(b, ins, 0.06, 0.94, [(-0.14, 0.14, 0.06, 0.44)])
    z_recess(b, -0.14, 0.14, -0.5 + ins, -0.42, 0.06, 0.44, DOOR_GLASS, WARM_STONE, back_tile="door", floor_col=PLINTH)
    b.box(-0.18, 0.18, -0.5, -0.5 + ins, 0.44, 0.485, WARM_STONE, top=True, bottom=True, sides="sew")
    # 정면·측면 수직 석재 버트레스(기둥 리듬, ±0.500 정합)
    for x0, x1 in ((-0.5, -0.46), (-0.21, -0.175), (0.175, 0.21), (0.46, 0.5)):
        b.box(x0, x1, -0.5, -0.5 + ins, 0.06, 0.94, WARM_STONE, top=False, sides="sew")
    for y0, y1 in ((-0.18, -0.14), (0.14, 0.18)):
        b.box(-0.5, -0.5 + ins, y0, y1, 0.06, 0.94, WARM_STONE, top=False, sides="swn")
        b.box(0.5 - ins, 0.5, y0, y1, 0.06, 0.94, WARM_STONE, top=False, sides="sen")
    # 중앙 상부 입면 청동 십자 부조(±0.500 안쪽, 무돌출, 고대비 실루엣)
    b.box(-0.018, 0.018, -0.499, -0.5 + ins, 0.52, 0.89, BRONZE, top=True, bottom=True, sides="sew")
    b.box(-0.075, 0.075, -0.499, -0.5 + ins, 0.74, 0.785, BRONZE, top=True, bottom=True, sides="sew")
    # 상단 석재 프리즈 코니스
    b.box(-0.5, 0.5, -0.5, 0.5, 0.94, 1.0, WARM_STONE, top=True, bottom=True)
    # 지붕: 0.90m 석재 파라펫 + 중앙 예배당 채광 랜턴(0.89m) + 후면 설비
    h = z_roof_flat(r, parapet=0.82, coping=0.90, t=0.036, c_col=WARM_STONE)
    r.box(-0.20, 0.20, -0.16, 0.16, 0.08, 0.46, WARM_STONE, top=False)
    r.box(-0.18, 0.18, -0.14, 0.14, 0.46, 0.82, SKYLIGHT, top=False)
    r.box(-0.21, 0.21, -0.17, 0.17, 0.82, 0.89, COPING, top=True, bottom=False)
    z_hvac(r, 0.26, 0.40, 0.18, 0.36, 0.08, 0.68)
    return h


ARCHES = [
    (1, a1, "flat-parapet"), (2, a2, "flat-parapet"), (3, a3, "flat-parapet"), (4, a4, "flat-parapet"),
    (5, a5, "hip"), (6, a6, "gable"), (7, a7, "gable"), (8, a8, "flat-parapet"),
    (9, a9, "flat-parapet"), (10, a10, "flat-parapet"), (11, a11, "flat-parapet"), (12, a12, "flat-parapet"),
    (13, a13, "flat-parapet"), (14, a14, "flat-parapet"), (15, a15, "flat-parapet"), (16, a16, "flat-parapet-L"),
    (17, a17, "flat-parapet"), (18, a18, "flat-parapet"), (19, a19, "gable"), (20, a20, "gable-spire"),
    (21, a21, "flat"), (22, a22, "flat"), (23, a23, "flat"), (24, a24, "gable"), (25, a25, "flat"),
    (26, a26, "rooftopPenthouse"), (27, a27, "flat"), (28, a28, "flat"), (29, a29, "gable"), (30, a30, "flat"),
]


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


def build(aid, fn, kind):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat = make_material()
    b, r = Mesh(), Mesh()
    roof_h = fn(b, r)
    tris = b.tris() + r.tris()
    assert tris <= TRI_MAX, f"arch {aid}: {tris} tris > {TRI_MAX}"
    if aid >= 21:
        for tag, mesh_ in (("body", b), ("roof", r)):
            mx = max(abs(p[0]) for p in mesh_.v)
            my = max(abs(p[1]) for p in mesh_.v)
            assert mx <= 0.5 + 1e-6 and my <= 0.5 + 1e-6, f"arch {aid} {tag} overhang: x={mx:.6f}, y={my:.6f}"
        assert min(p[2] for p in b.v) >= -1e-6 and max(p[2] for p in b.v) <= 1.0 + 1e-6, f"arch {aid} body z out of [0,1]"
        assert min(p[2] for p in r.v) >= -1e-6 and max(p[2] for p in r.v) <= roof_h + 1e-6, f"arch {aid} roof z out of [0,{roof_h}]"
    ob_b = to_object("body", b, mat, ARCH_WALL_TILE[aid])
    ob_r = to_object("roof", r, mat)
    ob_r.location = (0, 0, 1.0)  # 몸체 상단 (export_yup → glTF y = 1)
    ob_r["roofH"] = round(roof_h, 3)
    ob_r["scaleY"] = False
    ob_r["roofType"] = kind
    ob_b["archetype"] = aid
    path = os.path.join(OUT_DIR, f"{aid}.glb")
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', use_selection=True, export_yup=True,
        export_texcoords=True, export_normals=True, export_attributes=True,
        export_materials='EXPORT', export_extras=True, export_cameras=False,
        export_lights=False, export_animations=False, export_apply=False,
    )
    attach_atlas(path, ARCH_WALL_TILE[aid])
    return {"id": aid, "wallTile": ARCH_WALL_TILE[aid], "tris": tris, "bodyTris": b.tris(), "roofTris": r.tris(), "roofH": round(roof_h, 3),
            "roofType": kind, "bytes": os.path.getsize(path)}


def preview_material(night):
    """ARCH-3 셰이더 계약 흉내(확인 렌더 전용): cell = floor(uv×4), 벽 가로·높이(m)를 타일 실치수로 fract 반복,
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
        rep_ = N.new("ShaderNodeCombineXYZ")  # 반복 칸 정수 좌표 → 백색 잡음(ARCH-3 셰이더의 인스턴스·칸 해시 역할)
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
    """면마다 UV 평균으로 셀을 찾아 aCell(셀 열, Blender 셀 행) · aMet(타일 m) 면 속성을 기록(미리보기 셰이더 입력)."""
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
    """내보낸 GLB를 다시 불러 ARCH-1/ARCH-6 중앙 치수(w×d×h, 지붕 y 미스케일)로 배치하고, 아틀라스를 월드 스케일로 반복해 EEVEE 렌더."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat = preview_material(night)
    cols = 5 if len(stats) == 10 else 4
    rows = (len(stats) + cols - 1) // cols
    cell = max(26.0, (1.16 if cols == 5 else 1.3) * max(max(dims[s["id"]][0], dims[s["id"]][1]) for s in stats))
    for i, s in enumerate(stats):
        w, d, h = dims[s["id"]]
        gx, gy = (i % cols) * cell, (i // cols) * cell  # rows×cols 격자, 각 칸 중심에 배치
        bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_DIR, f"{s['id']}.glb"))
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
    sc.render.resolution_x, sc.render.resolution_y = (1920, 1080) if cols == 5 else (1600, 900)
    cam_d = bpy.data.cameras.new("cam"); cam_d.lens = 30 if cols == 5 else 28
    cam = bpy.data.objects.new("cam", cam_d); bpy.context.collection.objects.link(cam)
    cx, cy = (cols - 1) * cell / 2, (rows - 1) * cell / 2
    pitch = math.radians(33.5 if rows <= 2 else 50.0)  # 3단 격자는 고층에 가리지 않게 더 내려다봄
    dist = (0.92 if cols == 5 else 1.04) * cols * cell
    az = math.radians(-10.0) if cols == 5 else 0.0
    cam.location = (cx + dist * math.cos(pitch) * math.sin(az), cy - dist * math.cos(pitch) * math.cos(az), dist * math.sin(pitch))
    cam.rotation_euler = (Vector((cx, cy, 4.5 * cell / 26)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    world = bpy.data.worlds.new("w"); sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.004, 0.006, 0.014, 1) if night else (0.42, 0.45, 0.50, 1)
    bg.inputs["Strength"].default_value = 1.0
    sun_d = bpy.data.lights.new("sun", 'SUN'); sun_d.energy = 0.05 if night else 3.2
    sun = bpy.data.objects.new("sun", sun_d); bpy.context.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(-35))
    os.makedirs(os.path.dirname(out_png) or ".", exist_ok=True)
    sc.render.filepath = out_png
    bpy.ops.render.render(write_still=True)


def parse_ids(spec):
    out = set()
    for part in spec.split(","):
        if "-" in part:
            a, b = part.split("-", 1)
            out.update(range(int(a), int(b) + 1))
        else:
            out.add(int(part))
    return out


if __name__ == "__main__":
    os.makedirs(OUT_DIR, exist_ok=True)
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ids = parse_ids(argv[argv.index("--ids") + 1]) if "--ids" in argv else None
    if ids is None or not os.path.exists(os.path.join(OUT_DIR, "atlas.png")) or "--atlas" in argv:
        print("ATLAS bytes", build_atlas(OUT_DIR))
    targets = [t for t in ARCHES if ids is None or t[0] in ids]
    stats = [build(aid, fn, kind) for aid, fn, kind in targets]
    for s in stats:
        print("ARCH", s)
    if "--render" in argv:
        cat = json.load(open(os.path.join(ROOT, "public", "data", "building-archetypes.json"), encoding="utf-8"))
        dims = {}
        for a in cat["archetypes"]:
            src = a.get("fittedDimensions") or a["stats"]
            dims[a["id"]] = (src["w"]["p50"], src["d"]["p50"], src["h"]["p50"])
        render(os.path.abspath(argv[argv.index("--render") + 1]), stats, dims, night="--night" in argv)
