"""
scripts/blender/gen_arch_models.py — [ARCH-2] 건물 아키타입 정규화 GLB (ARCH-1 군집 ID 1~20 전체)

규격 (ARCH-3 인스턴싱 엔진 계약):
  - 노드 'body': 바닥 1×1(x,z ∈ [-0.5, 0.5], 중심 원점), 높이 1(y ∈ [0, 1]), +Y 위.
    인스턴스는 (w, h, d)로 비균등 스케일. 외벽은 평면 + 얕은 디테일(돌출 ≤ 0.012 정규화 단위), 지오메트리 창 없음.
    UV: 각 벽면 u ∈ [0,1](벽 가로), v ∈ [0,1](높이) — 셰이더가 w·d·h(m)를 곱해 창 격자를 만든다.
  - 노드 'roof': translation y = 1(몸체 상단). 가로(x,z)는 정규화, 세로(y)는 미터 고정 —
    엔진은 (w, 1, d)로만 스케일하고 y = h에 놓는다. extras.roofH = 지붕 최고 높이(m), extras.scaleY = false.
  - 머티리얼 1개(정점색, 선형 RGB) 공유: 몸체는 밝은 중성색(인스턴스 외벽 팔레트 곱셈용), 기단·상가·지붕은 고정 톤.
  - 아키타입당 삼각형 ≤ 300.
치수·지붕형은 ARCH-1 군집 중앙값과 서울 저층 주거 일반 형태의 절차적 추정(실측 아님).

Usage:
  blender --background --factory-startup --python scripts/blender/gen_arch_models.py [-- --render out.png [--ids 1-8|9-20|3,5]]
"""
import math
import os
import sys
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


class Mesh:
    """얼굴 단위 색·UV를 쌓는 경량 빌더 (bmesh로 최종 변환)."""

    def __init__(self):
        self.v, self.f = [], []  # f: (indices, color, uvs|None)

    def quad(self, a, b, c, d, col, uv=None):
        i = len(self.v)
        self.v += [a, b, c, d]
        self.f.append(((i, i + 1, i + 2, i + 3), col, uv))

    def tri(self, a, b, c, col):
        i = len(self.v)
        self.v += [a, b, c]
        self.f.append(((i, i + 1, i + 2), col, None))

    def box(self, x0, x1, y0, y1, z0, z1, col, top=True, bottom=False, sides="nesw"):
        # Blender 좌표: x 동, y 북(앞면 = -y), z 위
        if "s" in sides: self.quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), col)
        if "n" in sides: self.quad((x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1), col)
        if "w" in sides: self.quad((x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1), col)
        if "e" in sides: self.quad((x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1), col)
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
        return sum(len(ix) - 2 for ix, _, _ in self.f)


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
    m.quad((x - wdt * 0.35, -0.5005, 0.0), (x + wdt * 0.35, -0.5005, 0.0), (x + wdt * 0.35, -0.5005, z), (x - wdt * 0.35, -0.5005, z), SHOP)


def shopfront(m, z1=0.27):
    # 1층 상가 띠(앞면·좌우 면): 어두운 유리 면 + 간판 페시아(색은 셰이더/간판 시스템이 덮음)
    for sides in ("s", "w", "e"):
        m.box(-0.5005, 0.5005, -0.5005, 0.5005, 0.0, z1, SHOP, top=False, sides=sides)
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
        m.quad((x - 0.32 / n, -0.5005, 0.0), (x + 0.32 / n, -0.5005, 0.0), (x + 0.32 / n, -0.5005, z1), (x - 0.32 / n, -0.5005, z1), col)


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
    b.quad((-0.05, -0.5005, 0.0), (0.05, -0.5005, 0.0), (0.05, -0.5005, 0.2), (-0.05, -0.5005, 0.2), SHOP)
    return roof_flat(r, parapet=1.1, pent=[(-0.46, -0.38, -0.1, 0.4, 3.2), (0.38, 0.46, -0.1, 0.4, 3.2)])

def a18(b, r):  # 직사각형 공공·교통 3층형 (19×12.3×10.5) — 주민센터·역사형: 대형 캐노피 + 두꺼운 파라펫
    body_common(b, plinth=0.03); canopy(b, -0.3, 0.3, 0.3, depth=0.09)
    b.quad((-0.2, -0.5005, 0.0), (0.2, -0.5005, 0.0), (0.2, -0.5005, 0.3), (-0.2, -0.5005, 0.3), SHOP)
    return roof_flat(r, parapet=1.4, t=0.04, pent=[(0.1, 0.4, 0.0, 0.4, 3.0)])

def a19(b, r):  # 장방형 산업 2층형 (20.7×11.3×7) — 공장·창고: 화물 셔터 3 + 저경사 칼라강판 박공
    body_common(b, plinth=0.03); cargo_doors(b, 3)
    return roof_gable(r, 1.4, over=0.02, col=METAL_ROOF)

def a20(b, r):  # 직사각형 종교 4층형 (24.6×15.5×13.3) — 교회: 박공 + 앞쪽 종탑·첨탑
    body_common(b, plinth=0.04); entrance(b, x=0.0, wdt=0.2, z=0.25)
    gab = roof_gable(r, 3.0, over=0.02)
    return max(gab, spire(r, 0.36, -0.36, 0.07, 0.0, 6.0, 10.0))

ARCHES = [
    (1, a1, "flat-parapet"), (2, a2, "flat-parapet"), (3, a3, "flat-parapet"), (4, a4, "flat-parapet"),
    (5, a5, "hip"), (6, a6, "gable"), (7, a7, "gable"), (8, a8, "flat-parapet"),
    (9, a9, "flat-parapet"), (10, a10, "flat-parapet"), (11, a11, "flat-parapet"), (12, a12, "flat-parapet"),
    (13, a13, "flat-parapet"), (14, a14, "flat-parapet"), (15, a15, "flat-parapet"), (16, a16, "flat-parapet-L"),
    (17, a17, "flat-parapet"), (18, a18, "flat-parapet"), (19, a19, "gable"), (20, a20, "gable-spire"),
]


def to_object(name, m, mat):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in m.v]
    faces = []
    for ix, col, uv in m.f:
        try:
            faces.append((bm.faces.new([vs[i] for i in ix]), col, uv))
        except ValueError:
            pass
    uvl = bm.loops.layers.uv.new("UVMap")
    for f, col, uv in faces:
        for k, loop in enumerate(f.loops):
            loop[uvl].uv = uv[k] if uv else (0.03, 0.03)
    bm.to_mesh(me)
    col_attr = me.color_attributes.new(name="Color", type='BYTE_COLOR', domain='CORNER')
    for p, (_, col, _) in zip(me.polygons, faces):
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


def build(aid, fn, kind):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat = make_material()
    b, r = Mesh(), Mesh()
    roof_h = fn(b, r)
    tris = b.tris() + r.tris()
    assert tris <= TRI_MAX, f"arch {aid}: {tris} tris > {TRI_MAX}"
    ob_b = to_object("body", b, mat)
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
    return {"id": aid, "tris": tris, "bodyTris": b.tris(), "roofTris": r.tris(), "roofH": round(roof_h, 3),
            "roofType": kind, "bytes": os.path.getsize(path)}


def render(out_png, stats, dims):
    """내보낸 GLB를 다시 불러 ARCH-1 중앙 치수(w×d×h, 지붕 y 미스케일)로 배치해 Workbench 렌더."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cols = 4
    rows = (len(stats) + cols - 1) // cols
    cell = max(26.0, 1.3 * max(max(dims[s["id"]][0], dims[s["id"]][1]) for s in stats))
    for i, s in enumerate(stats):
        w, d, h = dims[s["id"]]
        gx, gy = (i % cols) * cell, (i // cols) * cell  # rows×4 격자, 각 칸 중심에 배치
        bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_DIR, f"{s['id']}.glb"))
        for ob in list(bpy.context.selected_objects):
            if ob.type != 'MESH':
                continue
            if ob.name.startswith("roof"):
                ob.scale = (w, d, 1.0); ob.location = (gx, gy, h)  # 지붕: 가로만 스케일, 미터 고정 높이
            else:
                ob.scale = (w, d, h); ob.location = (gx, gy, 0)
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.color_type = 'VERTEX'
    sc.display.shading.light = 'STUDIO'
    sc.display.shading.show_cavity = True
    sc.render.resolution_x, sc.render.resolution_y = 1600, 900
    cam_d = bpy.data.cameras.new("cam"); cam_d.lens = 28
    cam = bpy.data.objects.new("cam", cam_d); bpy.context.collection.objects.link(cam)
    cx, cy = (cols - 1) * cell / 2, (rows - 1) * cell / 2
    pitch = math.radians(32.5 if rows <= 2 else 50.0)  # 3단 격자는 고층에 가리지 않게 더 내려다봄
    dist = 1.04 * cols * cell
    cam.location = (cx, cy - dist * math.cos(pitch), dist * math.sin(pitch))
    cam.rotation_euler = (Vector((cx, cy, 4 * cell / 26)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    world = bpy.data.worlds.new("w"); sc.world = world
    sc.render.filepath = out_png
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    os.makedirs(OUT_DIR, exist_ok=True)
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    stats = [build(aid, fn, kind) for aid, fn, kind in ARCHES]
    for s in stats:
        print("ARCH", s)
    if "--render" in argv:
        import json
        cat = json.load(open(os.path.join(ROOT, "public", "data", "building-archetypes.json"), encoding="utf-8"))
        dims = {a["id"]: (a["stats"]["w"]["p50"], a["stats"]["d"]["p50"], a["stats"]["h"]["p50"]) for a in cat["archetypes"]}
        ids = set(range(1, 21))
        if "--ids" in argv:
            spec = argv[argv.index("--ids") + 1]
            ids = set(range(int(spec.split("-")[0]), int(spec.split("-")[1]) + 1)) if "-" in spec else {int(x) for x in spec.split(",")}
        render(os.path.abspath(argv[argv.index("--render") + 1]), [s for s in stats if s["id"] in ids], dims)
