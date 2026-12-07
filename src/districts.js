// 서울특별시 25개 자치구 메타데이터 및 대표 스폰/랜드마크 좌표 (T07 전역 확장 기준)
export const SEOUL_ORIGIN = {
  lat: 37.5665,
  lon: 126.9780,
  kx: 111320 * Math.cos(37.5665 * Math.PI / 180),
  kz: 110950,
};

export const SEOUL_DISTRICTS = [
  { code: '11620', name: '관악구', en: 'Gwanak-gu', lat: 37.4784, lon: 126.9516, bbox: [37.432, 126.894, 37.498, 126.993], status: 'enriched' },
  { code: '11680', name: '강남구', en: 'Gangnam-gu', lat: 37.5172, lon: 127.0473, bbox: [37.460, 127.026, 37.535, 127.120], status: 'enriched' },
  { code: '11650', name: '서초구', en: 'Seocho-gu', lat: 37.4837, lon: 127.0324, bbox: [37.425, 126.975, 37.515, 127.058], status: 'enriched' },
  { code: '11710', name: '송파구', en: 'Songpa-gu', lat: 37.5145, lon: 127.1059, bbox: [37.465, 127.065, 37.542, 127.165], status: 'enriched' },
  { code: '11560', name: '영등포구', en: 'Yeongdeungpo-gu', lat: 37.5264, lon: 126.8963, bbox: [37.485, 126.875, 37.555, 126.950], status: 'enriched' },
  { code: '11170', name: '용산구', en: 'Yongsan-gu', lat: 37.5326, lon: 126.9905, bbox: [37.508, 126.945, 37.556, 127.018], status: 'enriched' },
  { code: '11110', name: '종로구', en: 'Jongno-gu', lat: 37.5730, lon: 126.9794, bbox: [37.5688, 126.950, 37.632, 127.022], status: 'enriched' },
  { code: '11140', name: '중구', en: 'Jung-gu', lat: 37.5641, lon: 126.9979, bbox: [37.548, 126.960, 37.569, 127.025], status: 'enriched' },
  { code: '11440', name: '마포구', en: 'Mapo-gu', lat: 37.5663, lon: 126.9018, bbox: [37.535, 126.865, 37.588, 126.965], status: 'enriched' },
  { code: '11200', name: '성동구', en: 'Seongdong-gu', lat: 37.5633, lon: 127.0371, bbox: [37.534, 127.008, 37.575, 127.072], status: 'enriched' },
  { code: '11590', name: '동작구', en: 'Dongjak-gu', lat: 37.5124, lon: 126.9393, bbox: [37.478, 126.905, 37.518, 126.985], status: 'enriched' },
  { code: '11215', name: '광진구', en: 'Gwangjin-gu', lat: 37.5385, lon: 127.0823, bbox: [37.522, 127.055, 37.572, 127.115], status: 'enriched' },
  { code: '11230', name: '동대문구', en: 'Dongdaemun-gu', lat: 37.5744, lon: 127.0396, bbox: [37.560, 127.022, 37.608, 127.078], status: 'enriched' },
  { code: '11350', name: '노원구', en: 'Nowon-gu', lat: 37.6542, lon: 127.0568, bbox: [37.615, 127.042, 37.695, 127.105], status: 'enriched' },
  { code: '11410', name: '서대문구', en: 'Seodaemun-gu', lat: 37.5791, lon: 126.9368, bbox: [37.555, 126.905, 37.605, 126.970], status: 'enriched' },
  { code: '11290', name: '성북구', en: 'Seongbuk-gu', lat: 37.5894, lon: 127.0167, bbox: [37.575, 126.980, 37.628, 127.068], status: 'enriched' },
  { code: '11500', name: '강서구', en: 'Gangseo-gu', lat: 37.5510, lon: 126.8495, bbox: [37.528, 126.765, 37.595, 126.885], status: 'enriched' },
  { code: '11530', name: '구로구', en: 'Guro-gu', lat: 37.4954, lon: 126.8874, bbox: [37.475, 126.820, 37.515, 126.905], status: 'enriched' },
  { code: '11545', name: '금천구', en: 'Geumcheon-gu', lat: 37.4569, lon: 126.8955, bbox: [37.435, 126.875, 37.488, 126.925], status: 'enriched' },
  { code: '11470', name: '양천구', en: 'Yangcheon-gu', lat: 37.5169, lon: 126.8664, bbox: [37.500, 126.825, 37.548, 126.888], status: 'enriched' },
  { code: '11380', name: '은평구', en: 'Eunpyeong-gu', lat: 37.6027, lon: 126.9291, bbox: [37.578, 126.888, 37.652, 126.968], status: 'enriched' },
  { code: '11305', name: '강북구', en: 'Gangbuk-gu', lat: 37.6396, lon: 127.0257, bbox: [37.610, 126.982, 37.668, 127.050], status: 'enriched' },
  { code: '11320', name: '도봉구', en: 'Dobong-gu', lat: 37.6688, lon: 127.0471, bbox: [37.640, 127.015, 37.700, 127.062], status: 'enriched' },
  { code: '11260', name: '중랑구', en: 'Jungnang-gu', lat: 37.6066, lon: 127.0927, bbox: [37.572, 127.072, 37.624, 127.118], status: 'enriched' },
  { code: '11740', name: '강동구', en: 'Gangdong-gu', lat: 37.5301, lon: 127.1238, bbox: [37.515, 127.115, 37.575, 127.185], status: 'enriched' },
];

// 서울 25개 자치구 전역 대표 법정/행정동 지명 (HUD · 미니맵 · 초성 검색 보강)
// [SENTINEL-08] 184(+A06 1)행 상수 테이블은 public/data/seoul-dongs.json으로 이전 — 부팅 시 매니페스트와 병렬로 받아 setSeoulDongs()로 주입.
// ES live binding이라 import한 모듈(main/map)은 주입 후 값을 그대로 본다.
export let SEOUL_DONGS = [];
export const SEOUL_DONGS_URL = 'data/seoul-dongs.json';
export function setSeoulDongs(list) {
  SEOUL_DONGS = Array.isArray(list) ? list : [];
  rebuildDistrictSeeds();
  return SEOUL_DONGS;
}

// 고척스카이돔 외곽 — OpenStreetMap way 258637347 v18 (ODbL, height=62) 34개 노드 [lat, lon], 중심 기준 별형(star-shaped) 다각형
export const GOCHEOK_DOME_FOOTPRINT = [
  [0.0091025, 0.0068368], [0.0091318, 0.007063], [0.0091164, 0.0072631], [0.0090714, 0.0074575], [0.008971, 0.0076325],
  [0.0087922, 0.007756], [0.0086588, 0.0078306], [0.0084965, 0.0078919], [0.0084027, 0.0079141], [0.0082566, 0.0079174],
  [0.0081306, 0.0079025], [0.0080251, 0.0078622], [0.007903, 0.0078139], [0.007667, 0.0076668], [0.007431, 0.0074835],
  [0.0073591, 0.007418], [0.0073089, 0.0073222], [0.0072645, 0.0072127], [0.0072149, 0.0070575], [0.0071988, 0.0069399],
  [0.0072214, 0.0067795], [0.0072584, 0.0066479], [0.0073016, 0.0065535], [0.007359, 0.0064959], [0.0074974, 0.0064112],
  [0.0076588, 0.0063557], [0.0078128, 0.0063054], [0.0080225, 0.0062542], [0.0082887, 0.0062264], [0.0084551, 0.0062417],
  [0.0086222, 0.0062896], [0.0087842, 0.0063686], [0.0089028, 0.00647], [0.0090227, 0.006622],
].map(([dLat, dLon]) => [37.49 + dLat, 126.86 + dLon]);
export const GOCHEOK_DOME_PLINTH_SCALE = 1.03;
// A10 서울어린이대공원 정문: OSM way #416764452 (ODbL, name=정문, building=yes) 4모서리를 면적 중심 기준 로컬 m(+1.2m 여유)로 변환
export const CGP_GATE_OUTLINE = [[-0.6,-18.5],[15,-11],[0.6,18.6],[-14.9,11]];
// A10 서울숲 보행교 2경간 회랑: OSM man_made=bridge #1079985295(±2.3m: 데크 1.53+가로등 0.35) · #1079985291(±3.0m: 데크 2.13+아치 리브 0.5) 중심선 버퍼.
// 보행교 1 북측 2.85m의 실측 수변 건물(청크 10,4 #1)은 보존. 호수 수면 안에는 청크 건물 0동이라 배제 불요.
export const SEOUL_FOREST_BRIDGE_CORRIDOR = [[-54.6,29.7],[40.1,-17.3],[71.4,-22.6],[107.8,-41.3],[105,-46.7],[68.6,-28],[38.1,-21.4],[-56.6,25.5]];

// A06 모델의 기단·회전 데크·경사 샤프트·하부 승강장을 감싸는 로컬 미터 외곽.
const DREAM_FOREST_OUTLINE = [
  [-10, 2.1], [-10, -28.5], [6.4, -28.5], [6.4, -44.1],
  [16, -44.1], [16, -33.4], [13.1, -33.4], [13.1, -1.7],
  [11.1, -1.7], [11.1, 6.1], [-5.6, 6.1], [-5.6, 2.1],
];

export const SEOUL_HERO_LANDMARKS = [
  { id: 'lotte-tower', name: '롯데월드타워', gu: '송파구', lat: 37.5125, lon: 127.1025, h: 555, exclusionRadius: 52 },
  { id: 'namsan-tower', name: '남산서울타워', gu: '용산구', lat: 37.5512, lon: 126.9882, h: 237, exclusionRadius: 52 },
  { id: '63-building', name: '63빌딩', gu: '영등포구', lat: 37.5194, lon: 126.9403, h: 249, exclusionRadius: 48 },
  { id: 'ifc-parc1', name: '여의도 IFC', gu: '영등포구', lat: 37.5254, lon: 126.9255, h: 284, exclusionRadius: 108 },
  { id: 'parc1', name: '파크원(Parc1)·더현대서울', gu: '영등포구', lat: 37.5257, lon: 126.9286, h: 333, exclusionRadius: 82 },
  { id: 'gwanghwamun', name: '광화문 · 경복궁', gu: '종로구', lat: 37.5759, lon: 126.9769, h: 22, exclusionRadius: 52 },
  { id: 'ddp', name: '동대문디자인플라자(DDP)', gu: '중구', lat: 37.5665, lon: 127.0092, h: 29, exclusionRadius: 52 },
  // 동쪽 광장의 중복 청크 건물 두 동은 중심에서 약 74m와 83m에 있다.
  { id: 'seoul-station', name: '서울역', gu: '용산구', lat: 37.5553, lon: 126.9708, h: 30, exclusionRadius: 85 },
  { id: 'assembly', name: '국회의사당', gu: '영등포구', lat: 37.5318, lon: 126.9142, h: 58, exclusionRadius: 65 },
  { id: 'city-hall', name: '서울시청 · 서울도서관', gu: '중구', lat: 37.5665, lon: 126.9779, h: 68, exclusionRadius: 42 },
  { id: 'sac', name: '예술의전당', gu: '서초구', lat: 37.4791, lon: 127.0118, h: 46, exclusionRadius: 45 },
  { id: 'coex', name: '코엑스 · 트레이드타워', gu: '강남구', lat: 37.5110, lon: 127.0601, h: 228, exclusionRadius: 118 },
  { id: 'jamsil-stadium', name: '잠실올림픽주경기장', gu: '송파구', lat: 37.5159, lon: 127.0728, h: 42, exclusionRadius: 60 },
  { id: 'sebit', name: '세빛섬', gu: '서초구', lat: 37.5121, lon: 126.9953, h: 24, exclusionRadius: 80 },
  { id: 'worldcup', name: '서울월드컵경기장', gu: '마포구', lat: 37.5683, lon: 126.8973, h: 52, exclusionRadius: 60 },
  { id: 'cheongwadae', name: '청와대 본관', gu: '종로구', lat: 37.5866, lon: 126.9748, h: 22, exclusionRadius: 60 },
  { id: 'sungnyemun', name: '숭례문(남대문)', gu: '중구', lat: 37.55998, lon: 126.97530, h: 22, exclusionRadius: 30 },
  { id: 'heunginjimun', name: '흥인지문(동대문)', gu: '종로구', lat: 37.571153, lon: 127.009639, h: 21, exclusionRadius: 26 },
  { id: 'dokripmun', name: '독립문', gu: '서대문구', lat: 37.572402, lon: 126.959533, h: 14.3, exclusionRadius: 22 },
  { id: 'peace-gate', name: '올림픽공원 세계평화의문', gu: '송파구', lat: 37.518302, lon: 127.115351, h: 24.1, exclusionRadius: 40 },
  // A09 덕수궁: 대한문 = OSM #377289797 외곽(+1m) · 석조전 = 본체+서관(덕수궁미술관)+분수 정원 사각 회랑 (로컬 m, 중심 기준)
  { id: 'daehanmun', name: '덕수궁 대한문', gu: '중구', lat: 37.565032, lon: 126.976549, h: 10.6, exclusionRadius: 15, exclusionOutline: [[-4.2, -11.2], [8.2, -8.7], [4.2, 11.2], [-8.1, 8.8]] },
  { id: 'seokjojeon', name: '덕수궁 석조전', gu: '중구', lat: 37.566389, lon: 126.97424, h: 17.5, exclusionRadius: 100, exclusionOutline: [[-29.5, -18.3], [29, -18.3], [29, 97.9], [-53.2, 97.9], [-53.2, -8.0], [-29.5, -8.0]] },
  // A08 명동대성당: 청크 #138 외곽 0.3~0.5m 내측(인접 실측 건물 보존), 세계축 m 오프셋
  { id: 'myeongdong-cathedral', name: '명동대성당', gu: '중구', lat: 37.56327, lon: 126.98731, h: 47, exclusionRadius: 40, exclusionOutline: [[-5, -30], [-12.1, -27.1], [-15, -32.2], [-20.8, -28.9], [-17.8, -23.7], [-22.9, -18.7], [-10.6, 2.7], [-13.9, 5.7], [4.5, 38.1], [31.4, 22.8], [19.3, 1.3], [17.1, 2], [10.1, -9.9], [7.6, -8.5]] },
  // A07 목동 하이페리온: 3동 타워 오목 외곽(동측 포디움 c_-19_8 #0 보존), 세계축 m 오프셋
  { id: 'hyperion', name: '목동 현대하이페리온', gu: '양천구', lat: 37.526986, lon: 126.874855, h: 256, exclusionRadius: 100, exclusionOutline: [[-44.8, -57.8], [79.2, -44.8], [71.2, 11.2], [-4.8, 9.2], [-9.8, 26.2], [-18.8, 76.2], [-59.8, 70.2]] },
  { id: 'cgp-gate', name: '서울어린이대공원 정문', gu: '광진구', lat: 37.549394, lon: 127.076324, h: 13.0, exclusionRadius: 20, exclusionOutline: CGP_GATE_OUTLINE, exclusionScale: 1 },
  { id: 'seoul-forest', name: '서울숲 거울연못·보행교', gu: '성동구', lat: 37.54438, lon: 127.03744, h: 6, exclusionRadius: 110, exclusionOutline: SEOUL_FOREST_BRIDGE_CORRIDOR, exclusionScale: 1 },
  { id: 'botanic-greenhouse', name: '서울식물원 온실', gu: '강서구', lat: 37.569385, lon: 126.835026, h: 25, exclusionRadius: 48 },
  // A06 북서울꿈의숲 전망대: OSM viewpoint #3643648924 중심, 모델 외곽으로 청크 건물 교차 검사
  { id: 'dream-forest-tower', name: '북서울꿈의숲 전망대', gu: '강북구', lat: 37.6201128, lon: 127.0386539, h: 49.7, exclusionRadius: 46, exclusionOutline: DREAM_FOREST_OUTLINE },
  { id: 'gangnam-stn', name: '강남역 사거리', gu: '강남구', lat: 37.4979, lon: 127.0276, h: 120, exclusionRadius: 52 },
  { id: 'hongdae', name: '홍대입구', gu: '마포구', lat: 37.5572, lon: 126.9245, h: 45, exclusionRadius: 52 },
  // 중심 = OSM 외곽 회전 범위 중점, 배제 = 실제 외곽 다각형(+간판 3m 여유) · 건물은 꼭짓점 교차까지 검사
  { id: 'gocheok-dome', name: '고척스카이돔', gu: '구로구', lat: 37.498196, lon: 126.867048, h: 67.5, exclusionRadius: 120, exclusionPoly: GOCHEOK_DOME_FOOTPRINT, exclusionMargin: 3 },
  { id: 'snu', name: '서울대학교 관악캠퍼스', gu: '관악구', lat: 37.4600, lon: 126.9515, h: 35, zone: 'gwanak-rpg' },
  { id: 'seoultech', name: '서울과학기술대학교', gu: '노원구', lat: 37.6317, lon: 127.0775, h: 30, zone: 'seoultech-rpg' },
  { id: 'uos', name: '서울시립대학교', gu: '동대문구', lat: 37.5838, lon: 127.0588, h: 30, zone: 'UOS-rpg' },
  { id: 'knsu', name: '한국체육대학교', gu: '송파구', lat: 37.5194, lon: 127.1310, h: 28, zone: 'knsu-rpg' },
];

// 히어로 랜드마크 배제 영역 (원 r 또는 실측 외곽 다각형 poly) — audit-conflicts·build-chunks·build-seoul-25gu 공용
export function heroLandmarkExclusion(l, toX, toZ) {
  const x = toX(l.lon), z = toZ(l.lat);
  let poly = null;
  if (l.exclusionPoly) {
    poly = new Float64Array(l.exclusionPoly.length * 2);
    l.exclusionPoly.forEach(([lat, lon], i) => { poly[i * 2] = toX(lon); poly[i * 2 + 1] = toZ(lat); });
    let a2 = 0;
    for (let i = 0, n = poly.length >> 1, j = n - 1; i < n; j = i++) a2 += poly[j * 2] * poly[i * 2 + 1] - poly[i * 2] * poly[j * 2 + 1];
    if (!(Math.abs(a2) > 2)) throw new Error(`heroLandmarkExclusion(${l.id}): degenerate exclusion polygon — toX/toZ must project each vertex`);
  } else if (l.exclusionOutline) {
    // A10 등: 랜드마크 중심 기준 로컬 미터 오프셋 [dx, dz] 외곽 (exclusionScale 기본 1)
    const k = l.exclusionScale ?? 1;
    poly = new Float64Array(l.exclusionOutline.length * 2);
    l.exclusionOutline.forEach(([dx, dz], i) => { poly[i * 2] = x + dx * k; poly[i * 2 + 1] = z + dz * k; });
  }
  return { id: l.id, x, z, r: l.exclusionRadius || 52, poly, margin: l.exclusionMargin || 0 };
}

function pipFlat(x, z, P) {
  let inside = false;
  for (let i = 0, n = P.length >> 1, j = n - 1; i < n; j = i++) {
    const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function edgeDistFlat(x, z, P) {
  let best = Infinity;
  for (let i = 0, n = P.length >> 1, j = n - 1; i < n; j = i++) {
    const ax = P[j * 2], az = P[j * 2 + 1], dx = P[i * 2] - ax, dz = P[i * 2 + 1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return best;
}

// 점 판정 (간판 등): 원 반경 또는 외곽 다각형 내부/여유 거리 이내
export function inHeroLandmarkExclusion(ex, x, z, clearance = 0) {
  const dx = x - ex.x, dz = z - ex.z;
  if (!ex.poly) return dx * dx + dz * dz <= (ex.r + clearance) ** 2;
  const margin = ex.margin + clearance;
  if (Math.abs(dx) > ex.r + margin || Math.abs(dz) > ex.r + margin) return false;
  return pipFlat(x, z, ex.poly) || (margin > 0 && edgeDistFlat(x, z, ex.poly) <= margin);
}

// 건물 판정: 원형은 기존대로 중심점, 다각형은 중심점·건물 꼭짓점·외곽 꼭짓점 상호 포함으로 외벽 관통 건물까지 검출
export function heroLandmarkHitsBuilding(ex, pts, cx, cz) {
  if (!ex.poly) return inHeroLandmarkExclusion(ex, cx, cz);
  if (pipFlat(cx, cz, ex.poly)) return true;
  for (let k = 0; k < pts.length; k += 2) if (pipFlat(pts[k], pts[k + 1], ex.poly)) return true;
  for (let k = 0; k < ex.poly.length; k += 2) if (pipFlat(ex.poly[k], ex.poly[k + 1], pts)) return true;
  return polygonEdgesCross(pts, ex.poly);
}

const sideOfEdge = (ax, az, bx, bz, x, z) => Math.sign((bx - ax) * (z - az) - (bz - az) * (x - ax));

function polygonEdgesCross(pts, poly) {
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    const ax = pts[j], az = pts[j + 1], bx = pts[i], bz = pts[i + 1];
    for (let k = 0, l = poly.length - 2; k < poly.length; l = k, k += 2) {
      const px = poly[l], pz = poly[l + 1], qx = poly[k], qz = poly[k + 1];
      if (sideOfEdge(ax, az, bx, bz, px, pz) * sideOfEdge(ax, az, bx, bz, qx, qz) < 0 &&
          sideOfEdge(px, pz, qx, qz, ax, az) * sideOfEdge(px, pz, qx, qz, bx, bz) < 0) return true;
    }
  }
  return false;
}

export function overlapsHeroLandmark(ex, cx, cz, pts, x0, z0, x1, z1) {
  if (ex.poly && (x1 < ex.x - ex.r || x0 > ex.x + ex.r || z1 < ex.z - ex.r || z0 > ex.z + ex.r)) return false;
  return heroLandmarkHitsBuilding(ex, pts, cx, cz);
}

let DISTRICT_SEEDS = [];
function rebuildDistrictSeeds() {
  DISTRICT_SEEDS = [
    ...SEOUL_DONGS.map(d => ({ lat: d.lat, lon: d.lon, name: d.gu })),
    ...SEOUL_DISTRICTS.map(d => ({ lat: d.lat, lon: d.lon, name: d.name })),
    ...SEOUL_HERO_LANDMARKS.map(l => ({ lat: l.lat, lon: l.lon, name: l.gu })),
  ];
}
rebuildDistrictSeeds();
const DISTRICT_BY_NAME = new Map(SEOUL_DISTRICTS.map(d => [d.name, d]));

// Encoded ring coordinates are delta-varints in 2e-5 degree units.
function decodeDistrictRing(encoded) {
  const ring = [], previous = [0, 0];
  let value = 0, shift = 0, axis = 0;
  for (const byte of atob(encoded)) {
    const code = byte.charCodeAt(0);
    value |= (code & 127) << shift;
    if (code & 128) {
      shift += 7;
      continue;
    }
    previous[axis] += (value >>> 1) ^ -(value & 1);
    ring.push(previous[axis]);
    axis ^= 1;
    value = 0;
    shift = 0;
  }
  return ring;
}

export const SEOUL_DISTRICT_BOUNDARIES_URL = 'data/seoul-district-boundaries.json';
let districtPolygons = [];

export function setSeoulDistrictBoundaries(rings) {
  districtPolygons = SEOUL_DISTRICTS.map(district => ({
    district,
    polygons: rings[district.name].map(encoded => {
      const [outer, ...holes] = encoded.map(decodeDistrictRing);
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (let i = 0; i < outer.length; i += 2) {
        minX = Math.min(minX, outer[i]); maxX = Math.max(maxX, outer[i]);
        minY = Math.min(minY, outer[i + 1]); maxY = Math.max(maxY, outer[i + 1]);
      }
      return { outer, holes, minX, minY, maxX, maxY };
    }),
  }));
}

function districtRingContains(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const ax = ring[j], ay = ring[j + 1], bx = ring[i], by = ring[i + 1];
    if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
  }
  return inside;
}

export function detectSeoulDistrict(lat, lon) {
  const x = (lon - 126.7) * 50_000, y = (lat - 37.4) * 50_000;
  for (const { district, polygons } of districtPolygons) {
    for (const { outer, holes, minX, minY, maxX, maxY } of polygons) {
      if (x < minX || x > maxX || y < minY || y > maxY) continue;
      if (districtRingContains(x, y, outer) && !holes.some(hole => districtRingContains(x, y, hole))) {
        return district;
      }
    }
  }
  // Preserve nearest-Seoul labeling outside the supplied district coverage.
  let best = null;
  let bestD2 = Infinity;
  for (let i = 0; i < DISTRICT_SEEDS.length; i++) {
    const s = DISTRICT_SEEDS[i];
    const dLat = lat - s.lat;
    const dLon = (lon - s.lon) * 0.793;
    const d2 = dLat * dLat + dLon * dLon;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = s.name;
    }
  }
  return best ? DISTRICT_BY_NAME.get(best) || null : null;
}

export const TIME_MACHINE_RECONSTRUCTIONS = [
  { id: 'donuimun', name: '돈의문 터 (서대문 · 1422)', gu: '종로구', lat: 37.5681, lon: 126.9690, desc: '1915년 철거 후 디지털 AR 홀로그램으로 기억되는 서쪽 관문' },
  { id: 'sukjeongmun', name: '숙정문 (북대문 · 북악산)', gu: '종로구', lat: 37.5957, lon: 126.9810, desc: '백악산 능선 위 한양도성 북쪽 주문과 성곽길 전망' },
];
