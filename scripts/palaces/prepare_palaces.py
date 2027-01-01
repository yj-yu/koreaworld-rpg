"""궁궐 전용 에셋 준비: Overture/OSM 전각 footprint → Blender 입력 JSON + 히어로 메타.

입력: data/palaces/overture-palaces.json (fetch_overture_palaces.py), data/palaces/regions.json (궁역 경계),
      public/data/world-static.json (기존 히어로 배제 영역), public/chunks/height_*.bin (DEM, sample-dem.mjs)
출력: build/palaces/<id>.json (gen_palaces.py 입력), --meta 시 landmarks-meta.json, world-static.json 갱신

처리:
  1. 궁역 안 footprint 선택, 기존 히어로(광화문, 인정전, 돈화문, 창경궁, 종묘, 대한문 등) 배제 영역 안은 건너뜀 (고품질 유지)
  2. 주축 회전 후 격자 분해로 ㄱ, ㄷ, ㅁ자 행각 고리를 직사각형 띠로 쪼갬 (최소 외접 사각형이 마당을 덮는 문제 방지)
  3. 이름과 비례로 전각 종류(정전, 문, 정자, 누, 행각)와 지붕(팔작, 우진각, 맞배), 중층, 무량각, 백골집 판정
  4. 높이는 실측 자료가 없어 비례 추정 (estimated 플래그)
사용: python3 scripts/palaces/prepare_palaces.py [--meta]
"""
import json, math, os, subprocess, sys

try:
    from shapely.geometry import Polygon, Point, LineString, MultiPoint
    from shapely import affinity
    from shapely.ops import unary_union, nearest_points
    HAS_SHAPELY = True
except ImportError:
    HAS_SHAPELY = False

    def _close_ring(pts):
        pts = [(float(p[0]), float(p[1])) for p in pts]
        if len(pts) >= 2 and pts[0] != pts[-1]:
            pts.append(pts[0])
        return pts

    def _ring_signed_area_centroid(pts):
        n = len(pts)
        if n < 4:
            if not pts:
                return 0.0, 0.0, 0.0
            return 0.0, sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n
        a2 = 0.0
        cx = 0.0
        cy = 0.0
        for i in range(n - 1):
            x0, y0 = pts[i]
            x1, y1 = pts[i + 1]
            c = x0 * y1 - x1 * y0
            a2 += c
            cx += (x0 + x1) * c
            cy += (y0 + y1) * c
        if abs(a2) < 1e-12:
            return 0.0, sum(p[0] for p in pts[:-1]) / (n - 1), sum(p[1] for p in pts[:-1]) / (n - 1)
        return 0.5 * a2, cx / (3.0 * a2), cy / (3.0 * a2)

    def _pip(x, y, ring):
        inside = False
        n = len(ring)
        if n < 3:
            return False
        j = n - 1
        for i in range(n):
            xi, yi = ring[i]
            xj, yj = ring[j]
            if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi) + xi):
                inside = not inside
            j = i
        return inside

    def _seg_intersect(a, b, c, d):
        def ccw(p1, p2, p3):
            return (p3[1] - p1[1]) * (p2[0] - p1[0]) - (p2[1] - p1[1]) * (p3[0] - p1[0])
        d1, d2 = ccw(a, b, c), ccw(a, b, d)
        d3, d4 = ccw(c, d, a), ccw(c, d, b)
        return ((d1 > 0 and d2 < 0) or (d1 < 0 and d2 > 0)) and ((d3 > 0 and d4 < 0) or (d3 < 0 and d4 > 0))

    def _convex_hull(pts):
        pts = sorted(set(pts))
        if len(pts) <= 2:
            return pts
        def cross(o, a, b):
            return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
        lower = []
        for p in pts:
            while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
                lower.pop()
            lower.append(p)
        upper = []
        for p in reversed(pts):
            while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
                upper.pop()
            upper.append(p)
        return lower[:-1] + upper[:-1]

    class _Ring:
        def __init__(self, coords):
            self.coords = _close_ring(coords)

    class Point:
        def __init__(self, x, y=None):
            if y is None:
                self.x, self.y = float(x[0]), float(x[1])
            else:
                self.x, self.y = float(x), float(y)
            self.geom_type = 'Point'

        def buffer(self, r, quad_segs=24):
            n = max(12, int(quad_segs) * 2)
            pts = [(self.x + r * math.cos(2 * math.pi * i / n), self.y + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
            return Polygon(pts)

    class _AreaBox:
        def __init__(self, area):
            self.area = area

    class Polygon:
        def __init__(self, shell=None, holes=None):
            self.geom_type = 'Polygon'
            if not shell or len(shell) < 3:
                self.exterior = _Ring([])
                self.interiors = []
                self.is_empty = True
                self.area = 0.0
                self.bounds = (0.0, 0.0, 0.0, 0.0)
                self.centroid = Point(0.0, 0.0)
                return
            self.exterior = _Ring(shell)
            self.interiors = [_Ring(h) for h in (holes or []) if len(h) >= 3]
            sa, cx, cy = _ring_signed_area_centroid(self.exterior.coords)
            tot_a = abs(sa)
            wx, wy = cx * tot_a, cy * tot_a
            for h in self.interiors:
                ha, hcx, hcy = _ring_signed_area_centroid(h.coords)
                haa = abs(ha)
                tot_a = max(0.0, tot_a - haa)
                wx -= hcx * haa
                wy -= hcy * haa
            self.area = tot_a
            self.is_empty = self.area < 1e-9
            xs = [p[0] for p in self.exterior.coords]
            ys = [p[1] for p in self.exterior.coords]
            self.bounds = (min(xs), min(ys), max(xs), max(ys))
            self.centroid = Point(wx / tot_a, wy / tot_a) if tot_a > 1e-9 else Point(cx, cy)

        def contains(self, pt):
            if self.is_empty:
                return False
            x, y = pt.x, pt.y
            x0, y0, x1, y1 = self.bounds
            if x < x0 - 1e-9 or x > x1 + 1e-9 or y < y0 - 1e-9 or y > y1 + 1e-9:
                return False
            if not _pip(x, y, self.exterior.coords[:-1]):
                return False
            for h in self.interiors:
                if _pip(x, y, h.coords[:-1]):
                    return False
            return True

        def buffer(self, dist, cap_style=1):
            if self.is_empty or abs(dist) < 1e-9:
                return self
            cx, cy = self.centroid.x, self.centroid.y
            pts = self.exterior.coords[:-1]
            sa, _, _ = _ring_signed_area_centroid(self.exterior.coords)
            ccw = sa >= 0
            out = []
            n = len(pts)
            for i in range(n):
                p_prev = pts[(i - 1) % n]
                p_cur = pts[i]
                p_next = pts[(i + 1) % n]
                e1x, e1y = p_cur[0] - p_prev[0], p_cur[1] - p_prev[1]
                e2x, e2y = p_next[0] - p_cur[0], p_next[1] - p_cur[1]
                l1 = math.hypot(e1x, e1y) or 1.0
                l2 = math.hypot(e2x, e2y) or 1.0
                if ccw:
                    n1 = (e1y / l1, -e1x / l1)
                    n2 = (e2y / l2, -e2x / l2)
                else:
                    n1 = (-e1y / l1, e1x / l1)
                    n2 = (-e2y / l2, e2x / l2)
                nx, ny = n1[0] + n2[0], n1[1] + n2[1]
                nl = math.hypot(nx, ny)
                if nl < 1e-6:
                    vx, vy = p_cur[0] - cx, p_cur[1] - cy
                    vl = math.hypot(vx, vy) or 1.0
                    nx, ny = vx / vl, vy / vl
                else:
                    nx, ny = nx / nl, ny / nl
                    denom = max(0.5, nx * n1[0] + ny * n1[1])
                    nx, ny = nx / denom, ny / denom
                out.append((p_cur[0] + nx * dist, p_cur[1] + ny * dist))
            return Polygon(out)

        def simplify(self, tol):
            return self

        def intersects(self, other):
            if self.is_empty or other.is_empty:
                return False
            if isinstance(other, _MultiPoly):
                return any(self.intersects(g) for g in other.geoms)
            ax0, ay0, ax1, ay1 = self.bounds
            bx0, by0, bx1, by1 = other.bounds
            if ax1 < bx0 or bx1 < ax0 or ay1 < by0 or by1 < ay0:
                return False
            if other.contains(self.centroid) or self.contains(other.centroid):
                return True
            ap = self.exterior.coords
            bp = other.exterior.coords
            if any(other.contains(Point(p)) for p in ap[:-1]) or any(self.contains(Point(p)) for p in bp[:-1]):
                return True
            for i in range(len(ap) - 1):
                for j in range(len(bp) - 1):
                    if _seg_intersect(ap[i], ap[i + 1], bp[j], bp[j + 1]):
                        return True
            return False

        def intersection(self, other):
            if not self.intersects(other):
                return _AreaBox(0.0)
            ax0, ay0, ax1, ay1 = self.bounds
            bx0, by0, bx1, by1 = other.bounds
            x0, y0 = max(ax0, bx0), max(ay0, by0)
            x1, y1 = min(ax1, bx1), min(ay1, by1)
            if x1 <= x0 or y1 <= y0:
                return _AreaBox(0.0)
            N = 20
            dx, dy = (x1 - x0) / N, (y1 - y0) / N
            hits = 0
            for j in range(N):
                py = y0 + (j + 0.5) * dy
                for i in range(N):
                    px = x0 + (i + 0.5) * dx
                    pt = Point(px, py)
                    if self.contains(pt) and other.contains(pt):
                        hits += 1
            return _AreaBox(hits * dx * dy)

        def difference(self, other):
            return self

        @property
        def minimum_rotated_rectangle(self):
            hull = _convex_hull(self.exterior.coords[:-1])
            if len(hull) < 3:
                x0, y0, x1, y1 = self.bounds
                return Polygon([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
            best = None
            nh = len(hull)
            for i in range(nh):
                p0, p1 = hull[i], hull[(i + 1) % nh]
                dx, dy = p1[0] - p0[0], p1[1] - p0[1]
                L = math.hypot(dx, dy)
                if L < 1e-9:
                    continue
                ux, uy = dx / L, dy / L
                vx, vy = -uy, ux
                us = [p[0] * ux + p[1] * uy for p in hull]
                vs = [p[0] * vx + p[1] * vy for p in hull]
                u0, u1 = min(us), max(us)
                v0, v1 = min(vs), max(vs)
                area = (u1 - u0) * (v1 - v0)
                if best is None or area < best[0]:
                    best = (area, ux, uy, vx, vy, u0, u1, v0, v1)
            _, ux, uy, vx, vy, u0, u1, v0, v1 = best
            corners = [
                (u0 * ux + v0 * vx, u0 * uy + v0 * vy),
                (u1 * ux + v0 * vx, u1 * uy + v0 * vy),
                (u1 * ux + v1 * vx, u1 * uy + v1 * vy),
                (u0 * ux + v1 * vx, u0 * uy + v1 * vy),
            ]
            return Polygon(corners)

    class _MultiPoly:
        def __init__(self, geoms):
            self.geoms = [g for g in geoms if g and not g.is_empty]
            self.is_empty = not self.geoms
            self.geom_type = 'MultiPolygon'
            if self.geoms:
                self.bounds = (
                    min(g.bounds[0] for g in self.geoms),
                    min(g.bounds[1] for g in self.geoms),
                    max(g.bounds[2] for g in self.geoms),
                    max(g.bounds[3] for g in self.geoms),
                )
            else:
                self.bounds = (0.0, 0.0, 0.0, 0.0)

        def contains(self, pt):
            if self.is_empty:
                return False
            x0, y0, x1, y1 = self.bounds
            if pt.x < x0 or pt.x > x1 or pt.y < y0 or pt.y > y1:
                return False
            return any(g.contains(pt) for g in self.geoms)

        def intersects(self, other):
            return any(g.intersects(other) for g in self.geoms)

        def buffer(self, dist):
            return _MultiPoly([g.buffer(dist) for g in self.geoms])

    class _MultiLine:
        def __init__(self, lines):
            self.geoms = lines
            self.is_empty = not lines
            self.geom_type = 'MultiLineString'

        def difference(self, poly):
            out = []
            for ln in self.geoms:
                res = ln.difference(poly)
                out.extend(res.geoms if hasattr(res, 'geoms') else ([res] if not res.is_empty else []))
            return _MultiLine(out)

    class LineString:
        def __init__(self, coords):
            self.coords = [(float(p[0]), float(p[1])) for p in coords]
            self.geom_type = 'LineString'
            self.is_empty = len(self.coords) < 2
            self._cum = [0.0]
            for i in range(1, len(self.coords)):
                self._cum.append(self._cum[-1] + math.dist(self.coords[i - 1], self.coords[i]))
            self.length = self._cum[-1] if self._cum else 0.0

        def interpolate(self, dist):
            if not self.coords:
                return Point(0.0, 0.0)
            if dist <= 0:
                return Point(self.coords[0])
            if dist >= self.length:
                return Point(self.coords[-1])
            for i in range(1, len(self._cum)):
                if self._cum[i] >= dist:
                    seg = self._cum[i] - self._cum[i - 1]
                    t = (dist - self._cum[i - 1]) / seg if seg > 1e-9 else 0.0
                    a, b = self.coords[i - 1], self.coords[i]
                    return Point(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
            return Point(self.coords[-1])

        def _clip(self, keep_fn):
            if self.is_empty:
                return _MultiLine([])
            runs = []
            cur = []
            for i in range(len(self.coords) - 1):
                a, b = self.coords[i], self.coords[i + 1]
                L = math.dist(a, b)
                steps = max(1, int(math.ceil(L / 1.5)))
                for s in range(steps + (1 if i == len(self.coords) - 2 else 0)):
                    t = s / steps
                    px, py = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
                    if keep_fn(Point(px, py)):
                        cur.append((px, py))
                    else:
                        if len(cur) >= 2:
                            runs.append(LineString(cur))
                        cur = []
            if len(cur) >= 2:
                runs.append(LineString(cur))
            return _MultiLine(runs)

        def intersection(self, poly):
            if self.is_empty or poly.is_empty:
                return _MultiLine([])
            xs = [p[0] for p in self.coords]
            ys = [p[1] for p in self.coords]
            px0, py0, px1, py1 = poly.bounds
            if max(xs) < px0 or min(xs) > px1 or max(ys) < py0 or min(ys) > py1:
                return _MultiLine([])
            return self._clip(lambda pt: poly.contains(pt))

        def difference(self, poly):
            if self.is_empty or poly.is_empty:
                return self
            return self._clip(lambda pt: not poly.contains(pt))

    class affinity:
        @staticmethod
        def rotate(poly, ang, origin=None, use_radians=True):
            if not use_radians:
                ang = math.radians(ang)
            ox, oy = (origin.x, origin.y) if origin is not None else (poly.centroid.x, poly.centroid.y)
            ca, sa = math.cos(ang), math.sin(ang)
            def rot_ring(coords):
                out = []
                for x, y in coords[:-1]:
                    dx, dy = x - ox, y - oy
                    out.append((ox + dx * ca - dy * sa, oy + dx * sa + dy * ca))
                return out
            return Polygon(rot_ring(poly.exterior.coords), [rot_ring(h.coords) for h in poly.interiors])

    def unary_union(polys):
        flat = []
        for p in polys:
            if not p or p.is_empty:
                continue
            if isinstance(p, _MultiPoly):
                flat.extend(p.geoms)
            else:
                flat.append(p)
        return _MultiPoly(flat)

    def nearest_points(ring_a, ring_b):
        best = (1e18, ring_a.coords[0], ring_b.coords[0])
        for pa in ring_a.coords:
            for pb in ring_b.coords:
                d = (pa[0] - pb[0]) ** 2 + (pa[1] - pb[1]) ** 2
                if d < best[0]:
                    best = (d, pa, pb)
        return Point(best[1]), Point(best[2])


ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = json.load(open(os.path.join(ROOT, 'data/palaces/overture-palaces.json')))
# 서울 밖 문화유산 (kr- 접두, fetch_overture_korea.py): 같은 형식이라 건물, 담장 목록을 이어 붙인다
_KR = json.load(open(os.path.join(ROOT, 'data/palaces/overture-korea.json')))
SRC = {**SRC, 'buildings': SRC['buildings'] + _KR['buildings'], 'walls': SRC['walls'] + _KR['walls']}
REG = json.load(open(os.path.join(ROOT, 'data/palaces/regions.json')))
WS_PATH = os.path.join(ROOT, 'public/data/world-static.json')
LM_PATH = os.path.join(ROOT, 'public/data/landmarks-meta.json')
WS = json.load(open(WS_PATH))
O = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
toX = lambda lon: (lon - O['lon']) * O['kx']
toZ = lambda lat: (O['lat'] - lat) * O['kz']
OUT_DIR = os.path.join(ROOT, 'build/palaces')
os.makedirs(OUT_DIR, exist_ok=True)

PALACES = {
    'gyeongbokgung': ('경복궁 전각', '종로구'),
    'changdeokgung': ('창덕궁 전각', '종로구'),
    'huwon': ('창덕궁 후원', '종로구'),
    'changgyeonggung': ('창경궁 전각', '종로구'),
    'jongmyo': ('종묘 영녕전, 부속 건물', '종로구'),
    'deoksugung': ('덕수궁 전각', '중구'),
    'unhyeongung': ('운현궁', '종로구'),
    'sajikdan': ('사직단', '종로구'),
    'bongeunsa': ('봉은사', '강남구'),
    'jogyesa-gate': ('조계사 일주문', '종로구'),
    'ujeongchongguk': ('우정총국', '종로구'),
    'seonjeongneung': ('선정릉', '강남구'),
    'munmyo': ('성균관 문묘', '종로구'),
    'hwangudan': ('환구단', '중구'),
    'tapgol': ('탑골공원', '종로구'),
    'dongmyo': ('동관왕묘', '종로구'),
    'bugak-palgakjeong': ('북악 팔각정', '종로구'),
    'sayuksinmyo': ('사육신묘', '동작구'),
    'yeonsangunmyo': ('연산군묘', '도봉구'),
    'hwanghakjeong': ('황학정', '종로구'),
    'house-honggeonik': ('홍건익 가옥', '종로구'),
    'house-leejungu': ('가회동 이준구 가옥', '종로구'),
    'chilgung': ('칠궁', '종로구'),
    'gate-hyehwamun': ('혜화문', '성북구'),
    'gate-gwanghuimun': ('광희문', '중구'),
    'gate-changuimun': ('창의문', '종로구'),
    'gate-sukjeongmun': ('숙정문', '종로구'),
    'jeongneung': ('정릉', '성북구'),
    'uireung': ('의릉', '성북구'),
    'taereung': ('태릉', '노원구'),
    'gangneung': ('강릉', '노원구'),
    'heoninneung': ('헌릉, 인릉', '서초구'),
    'hongneung': ('홍릉 영휘원, 숭인원', '동대문구'),
    'temple-hwagyesa': ('화계사', '강북구'),
    'temple-doseonsa': ('도선사', '강북구'),
    'temple-bongwonsa': ('봉원사', '서대문구'),
    'temple-jingwansa': ('진관사', '은평구'),
    'temple-mitasa': ('미타사', '성동구'),
    'temple-cheongnyangsa': ('청량사', '동대문구'),
    'temple-samcheonsa': ('삼천사', '은평구'),
    'temple-jeonggaksa': ('정각사', '서초구'),
    'temple-cheongaesa': ('천개사', '서초구'),
    'temple-gwaneumsa-gwanak': ('관음사', '관악구'),
    'temple-mitasa-gangseo': ('미타사', '강서구'),
    'temple-yaksasa': ('약사사', '강서구'),
    'temple-bodeoksa': ('보덕사', '은평구'),
    'temple-yeoraesa': ('여래사', '성북구'),
    'temple-seollimsa': ('선림사', '은평구'),
    'temple-yeonhwasa': ('연화사', '은평구'),
    'temple-yaksusa': ('약수사', '은평구'),
    'temple-gwaneumsa-eunpyeong': ('관음사', '은평구'),
    'temple-bongeunsa-eunpyeong': ('봉은사', '은평구'),
    'temple-naewonsa': ('내원사', '성북구'),
    'temple-yeongchwisa': ('영취사', '성북구'),
    'temple-baekhwasa': ('백화사', '은평구'),
    'temple-wontongsa': ('원통사', '도봉구'),
    'temple-seungnaksa': ('승락사', '도봉구'),
    'temple-hangnimsa': ('학림사', '노원구'),
    'temple-songamsa': ('송암사', '노원구'),
    'temple-doseonsa-nowon': ('도선사', '노원구'),
    # 서울 밖 (gu 자리에 시군구, 런타임 전국 청크는 korea-stream이 히어로 배제 구역 건물을 뺀다)
    'kr-bulguksa': ('경주 불국사', '경북 경주시'),
    'kr-hwaseong-haenggung': ('수원 화성행궁', '경기 수원시'),
    'kr-gyeonggijeon': ('전주 경기전', '전북 전주시'),
    'kr-beomeosa': ('부산 범어사', '부산 금정구'),
    'kr-dosanseowon': ('안동 도산서원', '경북 안동시'),
    'kr-gate-janganmun': ('수원 화성 장안문', '경기 수원시'),
    'kr-gate-paldalmun': ('수원 화성 팔달문', '경기 수원시'),
    'kr-gate-hwaseomun': ('수원 화성 화서문', '경기 수원시'),
    'kr-gate-changnyongmun': ('수원 화성 창룡문', '경기 수원시'),
    'kr-jangdae-seo': ('수원 화성 서장대', '경기 수원시'),
    'kr-jangdae-dong': ('수원 화성 동장대', '경기 수원시'),
}
# 한옥마을 구역 (kr_regions.py HANOK, kr-hanok-<마을>-<n>): 매크로 건물만 백골집 한옥 부속채로 (Overture 전각, 담장 안 씀)
HANOK_VILLAGE = {'kr-hanok-jeonju': ('전주 한옥마을', '전북 전주시'), 'kr-hanok-gyochon': ('경주 교촌마을', '경북 경주시'),
                 'kr-hanok-hwangnam': ('경주 황남동 한옥지구', '경북 경주시'), 'kr-hanok-hahoe': ('안동 하회마을', '경북 안동시'),
                 'hanok-bukchon': ('북촌 한옥마을', '서울 종로구')}
# 마을별 한옥 전환 높이 상한: 하회마을은 다층 현대 건물이 없는 보존 마을이라 매크로 기본 높이(10.5 m 등 추정치)도 모두 한옥으로
VILLAGE_MAXH = {'kr-hanok-hahoe': 99.0, 'hanok-bukchon': 5.5}  # 북촌: 서울 건물 자료 높이로 단층만
# 민속 마을: 궁궐 부속채 대신 민가(초가, 기와 민가, gen_palaces.py minga)로 짓는 마을. 하회는 양반 기와집과 초가가 섞인 민속 마을(추정 비례)
FOLK_VILLAGE = ('kr-hanok-hahoe',)
for _k in REG:
    _v = next((v for p, v in HANOK_VILLAGE.items() if _k.startswith(p + '-')), None)
    if _v: PALACES[_k] = (f'{_v[0]} {_k.rsplit("-", 1)[1]}구역', _v[1])
SITES = json.load(open(os.path.join(ROOT, 'data/palaces/sites.json')))
MODERN_CLS = ('school', 'university', 'apartments', 'commercial', 'office', 'hotel', 'retail', 'kindergarten', 'hospital', 'parking')
MODERN = ('양관', '박물관', '미술관', '석조전', '돈덕전', '정관헌', '대온실', '화장실', '매표', '관리소', '안내', '경찰', '카페', '유림회관', '진사식당', '영빈관', '원각사비', '지킴터')
# 이름별 특수 규칙 (문화재청 공개 설명 기준, 치수는 비례 추정)
DOUBLE = {'장안문', '팔달문', '서장대', '환구단', '북악 팔각정', '근정전', '근정문', '흥례문', '경회루', '향원정', '주합루', '석어당', '존덕정', '승화루', '취규정'}
NO_RIDGE = {'강녕전', '교태전', '대조전', '통명전', '경춘전', '환경전', '함원전'}
PLAIN = {'장안당', '곤녕합', '복수당', '정화당', '녹금당', '옥호루', '추수부용루', '연경당', '선향재', '농수정', '낙선재', '석복헌',
         '수강재', '취운정', '한정당', '석어당', '영춘헌', '집복헌', '관물헌', '의두합', '기오헌', '운경거'}
BLUE_ROOF = {'선정전'}
WOLDAE = {'근정전': 2, '중화전': 2, '사정전': 1, '강녕전': 1, '교태전': 1, '자경전': 1, '문정전': 1, '선정전': 1, '희정당': 1,
          '대조전': 1, '통명전': 1, '영녕전': 1, '수정전': 1, '함화당': 0, '대성전': 1, '명륜당': 1}
RAISED = {'경회루': 3.6}  # 돌기둥 위 마루 (m)
HEX = {'향원정': 6, '육각정': 6, '존덕정': 6, '취규정': 4, '환구단': 8, '탑골공원 팔각정': 8, '북악 팔각정': 8}
# 한양도성 문루 석축 높이 (m, 성곽 높이 5 m에 맞춘 추정)
FORT = {'혜화문': 5.0, '광희문': 4.8, '창의문': 5.0, '숙정문': 4.6,
        # 수원 화성 (성벽 4~6 m, 홍예 석축 높이는 비례 추정)
        '장안문': 5.6, '팔달문': 5.6, '화서문': 4.8, '창룡문': 4.8}
UJINGAK_GATES = {'근정문', '흥례문', '광명문', '중화문', '인정문', '홍화문', '건춘문', '영추문', '신무문', '돈화문'}
# 이름 누락된 주요 문화재 Overture ID 보정 및 전용 건축 유형
OVERTURE_NAMES = {'f51ce8ce-9ad7-46b2-9b5f-d54a46dce052': '어수문'}
SPECIAL_KINDS = {
    '부용정': 'buyongjeong',
    '어수문': 'eosumun',
    '애련정': 'aeryeonjeong',
    '존덕정': 'jondeokjeong',
    '관람정': 'gwallamjeong',
}


def dem(points):
    r = subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/sample-dem.mjs')], input=json.dumps(points),
                       capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def hero_exclusions():
    out = []
    for l in WS['heroLandmarks']:
        x, z = toX(l['lon']), toZ(l['lat'])
        if isinstance(l.get('exclusionPoly'), list):
            p = Polygon([(toX(lo), toZ(la)) for la, lo in l['exclusionPoly']])
        elif isinstance(l.get('exclusionOutline'), list):
            k = l.get('exclusionScale', 1)
            p = Polygon([(x + dx * k, z + dz * k) for dx, dz in l['exclusionOutline']])
        else:
            p = Point(x, z).buffer(l.get('exclusionRadius', 52), 24)
        out.append((l['id'], p.buffer(l.get('exclusionMargin', 0) or 0)))
    return out


def principal_angle(poly):
    r = poly.minimum_rotated_rectangle
    c = list(r.exterior.coords)
    e = [(c[i + 1][0] - c[i][0], c[i + 1][1] - c[i][1]) for i in range(2)]
    e.sort(key=lambda v: -math.hypot(*v))
    return math.atan2(e[0][1], e[0][0])


def cluster(vals, tol=0.7):
    vals = sorted(vals)
    out = [vals[0]]
    for v in vals[1:]:
        if v - out[-1] > tol: out.append(v)
        else: out[-1] = (out[-1] + v) / 2
    return out


def decompose(poly):
    """다각형을 주축 프레임의 직사각형 목록 [(cx, cz, w, d, ang)]로 분해 (w: 주축 방향 길이)."""
    ang = principal_angle(poly)
    c = poly.centroid
    rp = affinity.rotate(poly, -ang, origin=c, use_radians=True)
    mrr_ratio = poly.area / poly.minimum_rotated_rectangle.area
    if mrr_ratio > 0.86:
        x0, z0, x1, z1 = rp.bounds
        lx, lz = (x0 + x1) / 2 - c.x, (z0 + z1) / 2 - c.y
        wx = c.x + lx * math.cos(ang) - lz * math.sin(ang)
        wz = c.y + lx * math.sin(ang) + lz * math.cos(ang)
        return [(wx, wz, x1 - x0, z1 - z0, ang, lx, lz)], ang, c, mrr_ratio
    allc = list(rp.exterior.coords) + [q for h in rp.interiors for q in h.coords]
    xs = cluster([p[0] for p in allc])
    zs = cluster([p[1] for p in allc])
    nx, nz = len(xs) - 1, len(zs) - 1
    inside = [[rp.contains(Point((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) for i in range(nx)] for j in range(nz)]
    used = [[False] * nx for _ in range(nz)]
    rects = []
    # 가장 긴 띠부터: 행, 열 방향으로 최대 직사각형을 탐욕적으로 뽑는다
    while True:
        best = None
        for j in range(nz):
            for i in range(nx):
                if not inside[j][i] or used[j][i]: continue
                # 가로 확장
                i2 = i
                while i2 + 1 < nx and inside[j][i2 + 1] and not used[j][i2 + 1]: i2 += 1
                j2 = j
                while j2 + 1 < nz and all(inside[j2 + 1][k] and not used[j2 + 1][k] for k in range(i, i2 + 1)): j2 += 1
                a = (xs[i2 + 1] - xs[i]) * (zs[j2 + 1] - zs[j])
                # 세로 확장 우선 후보
                j3 = j
                while j3 + 1 < nz and inside[j3 + 1][i] and not used[j3 + 1][i]: j3 += 1
                i3 = i
                while i3 + 1 < nx and all(inside[k][i3 + 1] and not used[k][i3 + 1] for k in range(j, j3 + 1)): i3 += 1
                b = (xs[i3 + 1] - xs[i]) * (zs[j3 + 1] - zs[j])
                for (ii, jj, area) in ((i2, j2, a), (i3, j3, b)):
                    if best is None or area > best[0]: best = (area, i, j, ii, jj)
        if best is None: break
        _, i, j, i2, j2 = best
        for jj in range(j, j2 + 1):
            for ii in range(i, i2 + 1): used[jj][ii] = True
        x0, x1, z0, z1 = xs[i], xs[i2 + 1], zs[j], zs[j2 + 1]
        if min(x1 - x0, z1 - z0) < 2.2 or (x1 - x0) * (z1 - z0) < 10: continue
        lx, lz = (x0 + x1) / 2 - c.x, (z0 + z1) / 2 - c.y
        # 회전 프레임 → 월드
        wx = c.x + lx * math.cos(ang) - lz * math.sin(ang)
        wz = c.y + lx * math.sin(ang) + lz * math.cos(ang)
        rects.append((wx, wz, x1 - x0, z1 - z0, ang, lx, lz))
    return rects, ang, c, mrr_ratio


def kind_of(name, w, d, n_rects):
    n = name or ''
    short, long_ = min(w, d), max(w, d)
    if '행각' in n or (n_rects > 1 and short < 7.5) or (short < 6.2 and long_ > 3.2 * short and not n.endswith('문')):
        return 'corridor'
    if n.endswith('문') or n.endswith('門'):
        return 'gate'
    if n.endswith('정') and not n.endswith('전정') or n.endswith('루') or n.endswith('대') and short < 8:
        return 'pavilion'
    if not n and short < 5.5 and long_ < 9:
        return 'annex'
    return 'hall'


def rect_world_pts(r):
    wx, wz, w, d, ang = r[:5]
    ca, sa = math.cos(ang), math.sin(ang)
    return [(wx + sx * w / 2 * ca - sz * d / 2 * sa, wz + sx * w / 2 * sa + sz * d / 2 * ca) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


CACHE_PATH = os.path.join(ROOT, 'data/palaces/chunk-cache.json')
CACHE = json.load(open(CACHE_PATH)) if os.path.exists(CACHE_PATH) else {}


def chunk_buildings(pid, reg):
    """궁역에 걸리는 청크 건물. 궁역 정리(audit-conflicts --fix)가 청크에서 지운 뒤에도 같은 결과가 나오게
    처음 읽은 목록을 data/palaces/chunk-cache.json에 고정한다 (없으면 그 GLB가 처음 들어오기 전 커밋 청크에서 읽음)."""
    if pid in CACHE: return CACHE[pid]
    x0, z0, x1, z1 = reg.bounds
    if pid.startswith('kr-'):  # 서울 밖: 전국 매크로 건물 (public/korea/m_*.bin)
        cb = json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/dump-korea-buildings.mjs'), str(x0 - 200), str(z0 - 200), str(x1 + 200), str(z1 + 200)],
                                       capture_output=True, text=True, check=True).stdout)
        near = reg.buffer(1)
        CACHE[pid] = [c for c in cb if Polygon([(c['pts'][i], c['pts'][i + 1]) for i in range(0, len(c['pts']), 2)]).buffer(0).intersects(near)]
        json.dump(dict(sorted(CACHE.items())), open(CACHE_PATH, 'w'), ensure_ascii=False, separators=(',', ':'))
        return CACHE[pid]
    ref = subprocess.run(['git', 'log', '--format=%h', '--diff-filter=A', '--', f'public/models/heroes/palace-{pid}.glb'], cwd=ROOT, capture_output=True, text=True).stdout.split()
    env = dict(os.environ, CHUNK_REF=ref[-1] + '^') if ref and not os.environ.get('CHUNK_CACHE_NOREF') else os.environ
    cb = json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/dump-chunk-buildings.mjs'), str(x0 - 200), str(z0 - 200), str(x1 + 200), str(z1 + 200)],
                                   capture_output=True, text=True, check=True, env=env).stdout)
    near = reg.buffer(1)
    cb = [c for c in cb if Polygon([(c['pts'][i], c['pts'][i + 1]) for i in range(0, len(c['pts']), 2)]).buffer(0).intersects(near)]
    CACHE[pid] = cb
    json.dump(dict(sorted(CACHE.items())), open(CACHE_PATH, 'w'), ensure_ascii=False, separators=(',', ':'))
    return cb


SURVEYED = {k: v['halls'] for k, v in json.load(open(os.path.join(ROOT, 'data/palaces/surveyed-halls.json'))).items() if k[0] != '_'}


def surveyed(pid, cx, cz, samples):
    """Halls of a site listed by hand in data/palaces/surveyed-halls.json, in the form build() gives the others."""
    out = []
    for i, h in enumerate(SURVEYED[pid]):
        a = math.radians(h['a'])
        pts = rect_world_pts((h['x'] + cx, h['z'] + cz, h['w'], h['d'], a))
        out.append({'name': h.get('name', ''), 'kind': h['kind'], 'osm': f'survey:{i}', 'area': round(h['w'] * h['d'], 1), 'ratio': 1.0,
                    'double': False, 'noRidge': False, 'plain': False, 'blue': False, 'woldae': 0, 'raise': 0, 'hex': 0, 'ujingak': False,
                    **{k: h[k] for k in ('slate', 'storeys', 'roof', 'head', 'arcade', 'wall') if k in h},
                    'rects': [{'x': h['x'], 'z': h['z'], 'w': h['w'], 'd': h['d'], 'a': round(a, 5), 'f': h['f']}],
                    'poly': [[round(x - cx, 2), round(z - cz, 2)] for x, z in pts]})
        samples += [(i, *p) for p in pts + [(h['x'] + cx, h['z'] + cz)]]
    return out


def build(pid, heroes, report):
    reg = Polygon([(toX(lo), toZ(la)) for la, lo in REG[pid]])
    cx, cz = reg.centroid.x, reg.centroid.y
    rx0, rz0, rx1, rz1 = reg.bounds
    heroes = [(hid, hp) for hid, hp in heroes if hp.bounds[2] >= rx0 - 60 and hp.bounds[0] <= rx1 + 60 and hp.bounds[3] >= rz0 - 60 and hp.bounds[1] <= rz1 + 60]
    blds = []
    skipped = {'hero': [], 'modern': []}
    modern_polys = []
    village = pid.startswith(('kr-hanok-', 'hanok-'))
    for b in ([] if village else SRC['buildings']):
        if not b['ring']: continue
        fx0, fz0 = toX(b['ring'][0][1]), toZ(b['ring'][0][0])
        if fx0 < rx0 - 150 or fx0 > rx1 + 150 or fz0 < rz0 - 150 or fz0 > rz1 + 150: continue
        poly = Polygon([(toX(lo), toZ(la)) for la, lo in b['ring']], [[(toX(lo), toZ(la)) for la, lo in h] for h in b.get('holes', [])]).buffer(0)
        if poly.is_empty or poly.area < 6: continue
        if not reg.contains(poly.centroid): continue
        name = b['name'] or OVERTURE_NAMES.get(b['id'], '')
        hit = next((hid for hid, hp in heroes if hp.contains(poly.centroid) or hp.intersection(poly).area > 0.4 * poly.area), None)
        if hit:
            skipped['hero'].append((name, hit)); continue
        if any(m in name for m in MODERN) or b.get('cls') in MODERN_CLS or (b.get('h') or 0) > 12 or (SITES.get(pid, {}).get('namedOnly') and not name):
            skipped['modern'].append(name); modern_polys.append(poly); continue
        blds.append((b, poly))
    # Overture contains both the named monument and parts of it as
    # standalone footprints. Rendering the parts closes Geunjeongmun
    # and puts a second roof through Junghwajeon. Keep adjacent wings.
    if pid in ('gyeongbokgung', 'deoksugung'):
        monuments = [p for b, p in blds if b['name'] in ('근정문', '중화전')]
        blds = [(b, p) for b, p in blds if b['name'] or b['id'] in OVERTURE_NAMES
                or not any(m.intersection(p).area > .70 * p.area for m in monuments)]
    out = []
    samples = []
    others = unary_union([pl for _, pl in blds])
    for b, poly in blds:
        name = b['name'] or OVERTURE_NAMES.get(b['id'], '')
        rects, ang, c, ratio = decompose(poly)
        if name in SPECIAL_KINDS or (not rects and name in HEX):
            rp = affinity.rotate(poly, -ang, origin=c, use_radians=True)
            x0, z0, x1, z1 = rp.bounds
            lx, lz = (x0 + x1) / 2 - c.x, (z0 + z1) / 2 - c.y
            wx = c.x + lx * math.cos(ang) - lz * math.sin(ang)
            wz = c.y + lx * math.sin(ang) + lz * math.cos(ang)
            rects = [(wx, wz, x1 - x0, z1 - z0, ang, lx, lz)]
        if not rects: continue
        bigw = max(max(r[2], r[3]) for r in rects)
        mr = poly.minimum_rotated_rectangle
        mc = list(mr.exterior.coords)
        e1, e2 = math.dist(mc[0], mc[1]), math.dist(mc[1], mc[2])
        k = kind_of(name, e1, e2, len(rects)) if (len(rects) == 1 or name) else 'corridor'
        if name in HEX: k = 'hex'
        if name in RAISED: k = 'raised'
        if len(rects) > 1 and name.endswith('문') and len(rects) <= 3: k = 'gate'
        if name in SPECIAL_KINDS: k = SPECIAL_KINDS[name]
        rec = {'name': name, 'kind': k, 'osm': b['id'], 'area': round(poly.area, 1), 'ratio': round(ratio, 2),
               'double': name in DOUBLE, 'noRidge': name in NO_RIDGE, 'plain': name in PLAIN, 'blue': name in BLUE_ROOF,
               'woldae': WOLDAE.get(name, 0), 'raise': RAISED.get(name, 0), 'hex': HEX.get(name, 0),
               'ujingak': name in UJINGAK_GATES, 'rects': [], 'poly': [[round(x - cx, 2), round(z - cz, 2)] for x, z in poly.exterior.coords][:-1]}
        for r in rects:
            wx, wz, w, d, a = r[:5]
            # 긴 변을 w로
            if d > w: w, d, a = d, w, a + math.pi / 2
            # 정면: 앞쪽 6~14 m가 비어 있는 쪽 (마당), 같으면 남향 (z+)
            vx, vz = -math.sin(a), math.cos(a)
            score = []
            for sg in (1, -1):
                hits = 0
                for dist in (d / 2 + 4, d / 2 + 8, d / 2 + 13):
                    for off in (-w / 4, 0, w / 4):
                        px = wx + sg * vx * dist + off * math.cos(a); pz = wz + sg * vz * dist + off * math.sin(a)
                        if others.contains(Point(px, pz)) or not reg.contains(Point(px, pz)): hits += 1
                score.append(hits - (0.5 if sg * vz > 0.3 else 0))
            front = 1 if score[0] <= score[1] else -1
            rec['rects'].append({'x': round(wx - cx, 2), 'z': round(wz - cz, 2), 'w': round(w, 2), 'd': round(d, 2), 'a': round(a, 5), 'f': front})
            for px, pz in rect_world_pts((wx, wz, w, d, a)) + [(wx, wz)]:
                samples.append((len(out), px, pz))
        if name in FORT and pid.startswith(('gate-', 'kr-gate-')):
            # 도성 문루: 성곽 방향으로 석축 위 문루 하나 (gate_regions.py와 같은 프레임)
            import gate_regions as GR
            gx, gz, a, w, d, _ = GR.gate_frame(name)
            rec.update(kind='gate', fort=FORT[name], double=name in DOUBLE,
                       rects=[{'x': round(gx - cx, 2), 'z': round(gz - cz, 2), 'w': round(w, 2), 'd': round(d, 2), 'a': round(a, 5), 'f': 1}])
            for px, pz in rect_world_pts((gx, gz, w + 9, d + 3.4, a)):
                samples.append((len(out), px, pz))
        out.append(rec)
    if pid in SURVEYED:
        samples = []
        out = surveyed(pid, cx, cz, samples)
    # 청크 건물 대조: 궁역에 걸리는 청크 건물 중 OSM 전각과 안 겹치는 것
    #  - 대부분 궁역 안: 부속 건물로 다시 만든다 (높이 9 m 이하 한옥 부속채, 그보다 높으면 현대식 상자)
    #  - 대부분 궁역 밖(담장 걸침): 배제 다각형에서 빼서 청크 건물 그대로 둔다
    mine = unary_union([Polygon([(x + cx, z + cz) for x, z in r['poly']]).buffer(0) for r in out])
    x0, z0, x1, z1 = reg.bounds
    cb = chunk_buildings(pid, reg)
    keep_out = []
    extra = 0
    modern_u = unary_union(modern_polys) if modern_polys else Polygon()
    for c in cb:
        P = Polygon([(c['pts'][i], c['pts'][i + 1]) for i in range(0, len(c['pts']), 2)]).buffer(0)
        if P.is_empty or not P.intersects(reg): continue
        if any(hp.contains(P.centroid) for _, hp in heroes): continue
        if P.intersection(mine).area > 0.3 * P.area: continue
        if pid in SURVEYED and P.intersection(reg).area > 0.5 * P.area and P.area < 30: continue
        if 'chunk:' + c['c'] + ':' + str(c['i']) in SITES.get(pid, {}).get('skipChunk', []): continue  # 제단처럼 시설로 따로 만드는 것
        inside = P.intersection(reg).area / P.area
        # 담장 걸침, 현대 건물(박물관, 관리소 등 OSM 이름 또는 9.5 m 넘는 높이)은 청크 건물 그대로
        if inside < 0.5 or c['h'] > next((h for p, h in VILLAGE_MAXH.items() if pid.startswith(p + '-')), 9.5) or SITES.get(pid, {}).get('namedOnly') or P.intersection(modern_u).area > 0.3 * P.area:
            keep_out.append(P.buffer(1.0)); continue
        rects, ang, cc, ratio = decompose(P)
        if not rects: continue
        rec = {'name': '', 'kind': 'annex', 'osm': 'chunk:' + c['c'] + ':' + str(c['i']), 'area': round(P.area, 1), 'ratio': round(ratio, 2),
               'double': False, 'noRidge': False, 'plain': False, 'blue': False, 'woldae': 0, 'raise': 0, 'hex': 0, 'ujingak': False, 'h': c['h'],
               'rects': [], 'poly': [[round(x - cx, 2), round(z - cz, 2)] for x, z in P.exterior.coords][:-1]}
        for r in rects:
            wx, wz, w, d, a = r[:5]
            if d > w: w, d, a = d, w, a + math.pi / 2
            rec['rects'].append({'x': round(wx - cx, 2), 'z': round(wz - cz, 2), 'w': round(w, 2), 'd': round(d, 2), 'a': round(a, 5), 'f': 1})
            for px, pz in rect_world_pts((wx, wz, w, d, a)) + [(wx, wz)]:
                samples.append((len(out), px, pz))
        out.append(rec)
        extra += 1
    if pid.startswith('kr-'):  # 서울 밖은 런타임 OSM(MVT) 건물도 배제되므로 현대 건물(박물관 등)을 배제 구역에서 뺀다
        keep_out += [p.buffer(1.0) for p in modern_polys]
    existing_excl = next((l.get('exclusionPoly') for l in WS['heroLandmarks'] if l.get('id') == f'palace-{pid}' and isinstance(l.get('exclusionPoly'), list)), None)
    if not HAS_SHAPELY and existing_excl:
        excl = Polygon([(toX(lo), toZ(la)) for la, lo in existing_excl])
    else:
        excl = reg.difference(unary_union(keep_out)) if keep_out else reg
        if excl.geom_type != 'Polygon': excl = max(excl.geoms, key=lambda g: g.area)
        excl = excl.simplify(0.8)
        # 히어로 배제는 고리 하나만 받으므로 구멍(남길 청크 건물)은 가장 가까운 바깥 경계로 0.3 m 틈을 내 열어 준다
        while excl.interiors:
            hole = Polygon(excl.interiors[0])
            p1, p2 = nearest_points(hole.exterior, excl.exterior)
            d = (p2.x - p1.x, p2.y - p1.y); L = math.hypot(*d) or 1
            cut = LineString([(p1.x - d[0] / L * 0.5, p1.y - d[1] / L * 0.5), (p2.x + d[0] / L * 0.5, p2.y + d[1] / L * 0.5)]).buffer(0.15, cap_style=2)
            e2 = excl.difference(cut)
            excl = max(e2.geoms, key=lambda g: g.area) if e2.geom_type != 'Polygon' else e2
    # 담장 (궁장 city_wall, 내부 담 wall): 궁역 버퍼 안, 히어로 배제 밖 구간만
    walls = []
    regb = reg.buffer(10)
    hero_union = unary_union([hp for _, hp in heroes])
    for wl in ([] if SITES.get(pid, {}).get('noWalls') or village else SRC['walls']):
        line = LineString([(toX(lo), toZ(la)) for la, lo in wl['line']])
        g = line.intersection(regb).difference(hero_union.buffer(1.5))
        for seg in (g.geoms if hasattr(g, 'geoms') else [g]):
            if seg.is_empty or seg.geom_type != 'LineString' or seg.length < 4: continue
            pts = [seg.interpolate(t * seg.length / max(1, math.ceil(seg.length / 8))) for t in range(math.ceil(seg.length / 8) + 1)]
            walls.append({'cls': wl['cls'], 'pts': [[p.x, p.y] for p in pts]})
    # DEM
    hs = dem([[x, z] for _, x, z in samples] + [[cx, cz]] + [[x, z] for w in walls for x, z in w['pts']])
    y0 = hs[len(samples)]
    gmin = {}
    gmax = {}
    for (i, _, _), h in zip(samples, hs):
        if h is None: continue
        gmin[i] = min(gmin.get(i, 1e9), h)
        gmax[i] = max(gmax.get(i, -1e9), h)
    for i, rec in enumerate(out):
        rec['g0'] = round(gmin.get(i, y0) - y0, 2)
        rec['g1'] = round(gmax.get(i, y0) - y0, 2)
        if village and rec['g1'] - rec['g0'] > 2.5:  # 마을 집: 강가, 절벽 DEM 표본 하나로 생기는 높은 기단을 2.5 m로 자른다
            rec['g0'] = round(rec['g1'] - 2.5, 2)
    k = len(samples) + 1
    for w in walls:
        for p in w['pts']:
            h = hs[k]; k += 1
            p[0] = round(p[0] - cx, 2); p[1] = round(p[1] - cz, 2); p.append(round((h if h is not None else y0) - y0, 2))
    site = SITES.get(pid, {})
    feats = []
    for f in site.get('features', []):
        fx, fz = toX(f['lon']), toZ(f['lat'])
        feats.append({**{k: v for k, v in f.items() if k not in ('lat', 'lon')}, 'x': round(fx - cx, 2), 'z': round(fz - cz, 2)})
    if feats:
        fh = dem([[f['x'] + cx, f['z'] + cz] for f in feats])
        for f, h in zip(feats, fh): f['g'] = round((h if h is not None else y0) - y0, 2)
    if village:  # 배제 다각형이 쪼개져 큰 조각만 남으면 그 밖 집은 원래 건물이 남으므로 한옥을 만들지 않는다 (겹침 방지)
        EX = excl.buffer(0)
        out = [r for r in out if EX.contains(Polygon([(x + cx, z + cz) for x, z in r['poly']]).buffer(0).centroid)]
    if site.get('plain') or village:
        for r in out: r['plain'] = True
    if pid.startswith(tuple(p + '-' for p in FOLK_VILLAGE)):
        for r in out: r['folk'] = True
    lat = O['lat'] - cz / O['kz']
    lon = O['lon'] + cx / O['kx']
    report[pid] = {'n': len(out), 'extra': extra, 'keepOut': len(keep_out), 'walls': len(walls), 'skipHero': skipped['hero'], 'skipModern': skipped['modern'],
                   'kinds': {kk: sum(1 for r in out if r['kind'] == kk) for kk in {r['kind'] for r in out}}}
    data = {'id': pid, 'lat': round(lat, 6), 'lon': round(lon, 6), 'demY': round(y0, 2), 'buildings': out, 'walls': walls,
            'features': feats, 'wallH': site.get('wallH'),
            'region': [[round(x - cx, 2), round(z - cz, 2)] for x, z in reg.exterior.coords][:-1],
            'excl': [[round(x - cx, 2), round(z - cz, 2)] for x, z in excl.exterior.coords][:-1]}
    # Sample the centre of each ceremonial approach at metre intervals.
    for hall in out:
        if hall['name'] not in ('근정전', '중화전'): continue
        r = hall['rects'][0]
        samples = [[cx + r['x'] - math.sin(r['a'])*v, cz + r['z'] + math.cos(r['a'])*v]
                   for v in range(93)]
        hall['court'] = [round(h - y0, 3) for h in dem(samples)]
    json.dump(data, open(os.path.join(OUT_DIR, pid + '.json'), 'w'), ensure_ascii=False)
    return data


if __name__ == '__main__':
    heroes = [(i, p) for i, p in hero_exclusions() if not i.startswith('palace-')]
    report = {}
    only = [a for a in sys.argv[1:] if not a.startswith('--')]
    for pid in PALACES:
        if only and pid not in only: continue
        build(pid, heroes, report)
    for pid, r in report.items():
        print(pid, r['n'], 'extra', r['extra'], 'keepOut', r['keepOut'], 'walls', r['walls'], r['kinds'])
        print('   skip hero:', sorted({f'{n}@{h}' for n, h in r['skipHero']})[:30])
        print('   skip modern:', r['skipModern'])
