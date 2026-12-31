// 서울특별시 25개 자치구 메타데이터 및 대표 스폰/랜드마크 좌표 (T07 전역 확장 기준)
export const SEOUL_ORIGIN = {
  lat: 37.5665,
  lon: 126.9780,
  kx: 111320 * Math.cos(37.5665 * Math.PI / 180),
  kz: 110950,
};

// 25개 자치구 메타(code,name,en*lat,lon*bbox,status)는 public/data/world-static.json `districts`로 이전,
// 부팅 시 setSeoulDistricts()로 주입(ES live binding), 노드 스크립트,테스트는 scripts/lib/world-static.mjs가 동기 주입.
export let SEOUL_DISTRICTS = [];
// 히어로 랜드마크 HDEM 사전 샘플 지반 고도 (world-static.json landmarkDemY, 근거 주석은 커밋 이력 참조)
export let LANDMARK_DEM_Y = {};
export function setLandmarkDemY(o) { LANDMARK_DEM_Y = o || {}; return LANDMARK_DEM_Y; }
export function setSeoulDistricts(list) {
  SEOUL_DISTRICTS = Array.isArray(list) ? list : [];
  DISTRICT_BY_NAME = new Map(SEOUL_DISTRICTS.map(d => [d.name, d]));
  rebuildDistrictSeeds();
  rebuildDistrictPolygons();
  return SEOUL_DISTRICTS;
}

// 서울 25개 자치구 전역 대표 법정/행정동 지명 (HUD, 미니맵, 초성 검색 보강)
// [SENTINEL-08] 184행 상수 테이블은 public/data/seoul-dongs.json으로 이전, 부팅 시 매니페스트와 병렬로 받아 setSeoulDongs()로 주입.
// ES live binding이라 import한 모듈(main/map)은 주입 후 값을 그대로 본다.
export let SEOUL_DONGS = [];
export const SEOUL_DONGS_URL = 'data/seoul-dongs.json';
export function setSeoulDongs(list) {
  SEOUL_DONGS = Array.isArray(list) ? list : [];
  rebuildDistrictSeeds();
  return SEOUL_DONGS;
}

// 고척스카이돔 외곽, OpenStreetMap way 258637347 v18 (ODbL, height=62) 34개 노드 [lat, lon], 중심 기준 별형(star-shaped) 다각형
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
// 서울어린이대공원 정문: OSM way #416764452 (ODbL, name=정문, building=yes) 4모서리를 면적 중심 기준 로컬 m(+1.2m 여유)로 변환
export const CGP_GATE_OUTLINE = [[-0.6,-18.5],[15,-11],[0.6,18.6],[-14.9,11]];
// 서울숲 보행교 2경간 회랑: OSM man_made=bridge #1079985295(±2.3m: 데크 1.53+가로등 0.35), #1079985291(±3.0m: 데크 2.13+아치 리브 0.5) 중심선 버퍼.
// 보행교 1 북측 2.85m의 실측 수변 건물(청크 10,4 #1)은 보존. 호수 수면 안에는 청크 건물 0동이라 배제 불요.
export const SEOUL_FOREST_BRIDGE_CORRIDOR = [[-54.6,29.7],[40.1,-17.3],[71.4,-22.6],[107.8,-41.3],[105,-46.7],[68.6,-28],[38.1,-21.4],[-56.6,25.5]];

// [JS-DIET] 히어로 랜드마크 35행 상세 테이블(id,이름,구,좌표,높이,배제 반경)은 public/data/world-static.json(heroLandmarks)으로 이전.
// 부팅 시 매니페스트와 병렬로 받아 setSeoulHeroLandmarks()로 주입(ES live binding, SEOUL_DONGS와 같은 방식).
// Node 스크립트,테스트는 scripts/lib/world-static.mjs의 loadWorldStatic()으로 같은 JSON을 동기 주입.
// exclusionOutline,exclusionPoly의 "@이름" 표식은 위 외곽 상수(동일 객체)로 복원한다.
// The build writes a copy with shorter outlines beside it (scripts/pack-chunks-v2.mjs). Pages from an earlier build still ask for the first.
export const WORLD_STATIC_URL = import.meta.env?.PROD ? 'data/world-pack.json' : 'data/world-static.json';
export let SEOUL_HERO_LANDMARKS = [];
// Outlines in the built world-pack.json (scripts/pack-chunks-v2.mjs): the number of decimals, then the step from point to point,
// low digit first, five bits to a character with a sixth for "more follows".
const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function unpackOutline(s) {
  const k = 10 ** DIGITS.indexOf(s[0]), out = [], at = [0, 0];
  for (let i = 1, n = 0; i < s.length; n++) {
    let v = 0, m = 1, d;
    do { d = DIGITS.indexOf(s[i++]); v += (d & 31) * m; m *= 32; } while (d & 32);
    at[n & 1] += v % 2 ? -(v + 1) / 2 : v / 2;
    if (n & 1) out.push([at[0] / k, at[1] / k]);
  }
  return out;
}
const HERO_SHAPE_REFS = { CGP_GATE_OUTLINE, SEOUL_FOREST_BRIDGE_CORRIDOR, GOCHEOK_DOME_FOOTPRINT };
// Only the venue profiles ship here. The mesh and seat builder loads on approach.
// Yard placement starts before landmark meshes exist. Clip estimated parking,
// lamps and planters at the existing outline without moving neighbouring bays.
// The production build puts the profiles in the streamer chunk, which
// imports this module. Read the bindings after both modules initialise.
export function ballparks() {
  return import.meta.env
    ? Object.values(import.meta.glob('./landmarks/parks/*.js', { eager:true, import:'default' }))
    : [];
}

export function setSeoulHeroLandmarks(list) {
  const parkIds = new Set(ballparks().map(site => site.id));
  SEOUL_HERO_LANDMARKS = (Array.isArray(list) ? list : []).map(l => {
    const o = { ...l };
    if (parkIds.has(l.id) && (l.exclusionPoly || l.exclusionOutline)) {
      o.excludeYards = true;
      o.yardFootprints ??= [];
    }
    for (const k in o) {
      if (typeof o[k] === 'string' && o[k][0] === '@') {
        const ref = HERO_SHAPE_REFS[o[k].slice(1)];
        if (!ref) throw new Error(`world-static heroLandmarks: unknown shape ref ${o[k]} (${o.id})`);
        o[k] = ref;
      } else if (typeof o[k] === 'string' && k.startsWith('exclusion')) o[k] = unpackOutline(o[k]);
    }
    return o;
  });
  rebuildDistrictSeeds();
  return SEOUL_HERO_LANDMARKS;
}

// 히어로 랜드마크 배제 영역 (원 r 또는 실측 외곽 다각형 poly), audit-conflicts,build-chunks,build-seoul-25gu 공용
// Covered market streets (Mangwon market, Gwangjang market food alley): the arcade roofs of their hero models follow these
//   centrelines at their width (scripts/gwanghwamun/gen_streets.py stall_streets, arcade_w; Overture lines, lat, lon pairs).
//   No utility pole stands under the roof (judge, Mangwon market): arcadeIndex(toX, toZ)(x, z) is true within
//   half the width + 1.5 m of a centreline.
const ARCADES = [[7,[37.55655,126.906054,37.556598,126.906278,37.556616,126.906367,37.556719,126.906858,37.556753,126.90703,37.556789,126.907205]],[7,[37.556719,126.906858,37.556498,126.906931]],[7,[37.556616,126.906367,37.556399,126.906436]],[7,[37.556598,126.906278,37.556893,126.906181]],[7,[37.5564,126.905347,37.556834,126.905209]],[7,[37.556278,126.904772,37.556325,126.904995,37.5564,126.905347,37.55655,126.906054]],[8,[37.56973,126.9979,37.56975,126.998008,37.569778,126.998249,37.5698,126.998442,37.569848,126.998825,37.569872,126.999021,37.569878,126.999172,37.56988,126.999226,37.569883,126.999323,37.569895,126.999876,37.569895,126.999903,37.569895,126.999915,37.569897,126.999956,37.5699,127.000008,37.569912,127.000277,37.569921,127.000423,37.569927,127.000508,37.569972,127.000859,37.56998,127.000917,37.569996,127.001041,37.570021,127.001232]],[8,[37.569705,127.001538,37.569741,127.001503,37.569813,127.001433,37.569926,127.001323,37.570021,127.001232,37.570146,127.001101,37.570269,127.000972,37.570338,127.000899,37.570423,127.00081,37.570754,127.000462,37.570759,127.000458,37.570775,127.000444,37.570832,127.000396]]];

export function arcadeIndex(toX, toZ) {
  const S = ARCADES.flatMap(([w, P]) => { const r = []; for (let i = 2; i < P.length; i += 2) r.push([toX(P[i - 1]), toZ(P[i - 2]), toX(P[i + 1]), toZ(P[i]), w / 2 + 1.5]); return r; });
  return (x, z) => S.some(([ax, az, bx, bz, h]) => {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - ax - t * dx, z - az - t * dz) < h;
  });
}

export function heroLandmarkExclusion(l, toX, toZ) {
  const x = toX(l.lon), z = toZ(l.lat);
  let poly = null;
  if (l.exclusionPoly) {
    poly = new Float64Array(l.exclusionPoly.length * 2);
    l.exclusionPoly.forEach(([lat, lon], i) => { poly[i * 2] = toX(lon); poly[i * 2 + 1] = toZ(lat); });
    let a2 = 0;
    for (let i = 0, n = poly.length >> 1, j = n - 1; i < n; j = i++) a2 += poly[j * 2] * poly[i * 2 + 1] - poly[i * 2] * poly[j * 2 + 1];
    if (!(Math.abs(a2) > 2)) throw new Error(`heroLandmarkExclusion(${l.id}): degenerate exclusion polygon, toX/toZ must project each vertex`);
  } else if (l.exclusionOutline) {
    // 등: 랜드마크 중심 기준 로컬 미터 오프셋 [dx, dz] 외곽 (exclusionScale 기본 1)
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
  if (!ex || !Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(clearance)) return false;
  const dx = x - ex.x, dz = z - ex.z;
  if (!ex.poly) return dx * dx + dz * dz <= (ex.r + clearance) ** 2;
  const margin = ex.margin + clearance;
  if (Math.abs(dx) > ex.r + margin || Math.abs(dz) > ex.r + margin) return false;
  return pipFlat(x, z, ex.poly) || (margin > 0 && edgeDistFlat(x, z, ex.poly) <= margin);
}

// 많은 배제 영역(서울 히어로 랜드마크 1,316곳)을 점마다 모두 훑지 않게 128 m 칸 격자로 묶는다. 각 영역은 중심 ± (r + margin + maxC) 상자의 칸에 들어간다
// (inHeroLandmarkExclusion이 그 상자 밖이면 늘 false이므로 답은 전체 훑기와 같다). clearance가 maxC보다 크면 전체를 훑는다.
export function heroExclusionIndex(list, maxC = 8, cell = 128) {
  const grid = new Map(), K = (i, j) => (i + 32768) * 65536 + (j + 32768);
  for (const ex of list) {
    if (!ex) continue;
    const e = ex.r + (ex.margin || 0) + maxC;
    for (let i = Math.floor((ex.x - e) / cell); i <= Math.floor((ex.x + e) / cell); i++) for (let j = Math.floor((ex.z - e) / cell); j <= Math.floor((ex.z + e) / cell); j++) {
      const k = K(i, j), b = grid.get(k); if (b) b.push(ex); else grid.set(k, [ex]);
    }
  }
  return (x, z, c = 0) => {
    if (!(c <= maxC)) return list.some(l => inHeroLandmarkExclusion(l, x, z, c));
    const b = grid.get(K(Math.floor(x / cell), Math.floor(z / cell)));
    if (b) for (let i = 0; i < b.length; i++) if (inHeroLandmarkExclusion(b[i], x, z, c)) return true;
    return false;
  };
}

// 건물 판정: 원형은 기존대로 중심점, 다각형은 중심점,건물 꼭짓점,외곽 꼭짓점 상호 포함으로 외벽 관통 건물까지 검출
export function heroLandmarkHitsBuilding(ex, pts, cx, cz) {
  if (!ex || !Number.isFinite(cx) || !Number.isFinite(cz)) return false;
  if (!ex.poly) return inHeroLandmarkExclusion(ex, cx, cz);
  if (!pts || pts.length < 6) return pipFlat(cx, cz, ex.poly);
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
  if (!ex || !Number.isFinite(cx) || !Number.isFinite(cz)) return false;
  if (ex.poly && (x1 < ex.x - ex.r || x0 > ex.x + ex.r || z1 < ex.z - ex.r || z0 > ex.z + ex.r)) return false;
  if (heroLandmarkHitsBuilding(ex, pts, cx, cz)) return true;
  // 한옥마을에선 기와지붕 처마가 벽보다 0.6 m 돌출한다 (chunk-worker.js의 rect4).
  // 벽은 비어 있는 틈에 들어가도 처마가 실제 한옥을 관통할 수 있다.
  if (ex.poly && ex.id?.startsWith('palace-kr-hanok-')) {
    for (let i = 0; i < pts.length; i += 2) {
      if (edgeDistFlat(pts[i], pts[i + 1], ex.poly) <= .6) return true;
    }
  }
  return false;
}

let DISTRICT_SEEDS = [];
function rebuildDistrictSeeds() {
  DISTRICT_SEEDS = [
    ...SEOUL_DONGS.map(d => ({ lat: d.lat, lon: d.lon, name: d.gu })),
    ...SEOUL_DISTRICTS.map(d => ({ lat: d.lat, lon: d.lon, name: d.name })),
    ...SEOUL_HERO_LANDMARKS.filter(l => !l.kr).map(l => ({ lat: l.lat, lon: l.lon, name: l.gu })),
  ];
}
rebuildDistrictSeeds();
let DISTRICT_BY_NAME = new Map();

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
let districtRings = null; // 경계 JSON과 world-static(districts)은 병렬 도착, 늦게 온 쪽에서 다각형 재구성

export function setSeoulDistrictBoundaries(rings) {
  districtRings = rings;
  rebuildDistrictPolygons();
}

function rebuildDistrictPolygons() {
  if (!districtRings) return;
  const rings = districtRings;
  districtPolygons = SEOUL_DISTRICTS.map(district => ({
    district,
    polygons: (Array.isArray(rings[district.name]) ? rings[district.name] : []).map(encoded => {
      const [outer, ...holes] = (Array.isArray(encoded) ? encoded : []).map(decodeDistrictRing);
      if (!outer || outer.length < 6) return null;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (let i = 0; i < outer.length; i += 2) {
        minX = Math.min(minX, outer[i]); maxX = Math.max(maxX, outer[i]);
        minY = Math.min(minY, outer[i + 1]); maxY = Math.max(maxY, outer[i + 1]);
      }
      return { outer, holes, minX, minY, maxX, maxY };
    }).filter(Boolean),
  }));
}

function districtRingContains(x, y, ring) {
  if (!ring || ring.length < 6) return false;
  let inside = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const ax = ring[j], ay = ring[j + 1], bx = ring[i], by = ring[i + 1];
    if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
  }
  return inside;
}

function detectSeoulDistrictPolygon(lat, lon) {
  if (!(lat >= 37.41 && lat <= 37.71 && lon >= 126.75 && lon <= 127.2)) return null;
  const x = (lon - 126.7) * 50_000, y = (lat - 37.4) * 50_000;
  for (const { district, polygons } of districtPolygons) {
    for (const { outer, holes, minX, minY, maxX, maxY } of polygons) {
      if (x < minX || x > maxX || y < minY || y > maxY) continue;
      if (districtRingContains(x, y, outer) && !holes.some(hole => districtRingContains(x, y, hole))) return district;
    }
  }
  return null;
}

export function detectSeoulDistrictStrict(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (districtPolygons.length) return detectSeoulDistrictPolygon(lat, lon);
  return lat >= 37.425 && lat <= 37.695 && lon >= 126.77 && lon <= 127.18 ? detectSeoulDistrict(lat, lon) : null;
}

export function detectSeoulDistrict(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const hit = detectSeoulDistrictPolygon(lat, lon);
  if (hit) return hit;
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
  { id: 'donuimun', name: '돈의문 터 (서대문, 1422)', gu: '종로구', lat: 37.5681, lon: 126.9690, desc: '1915년 철거 후 디지털 AR 홀로그램으로 기억되는 서쪽 관문' },
  { id: 'sukjeongmun', name: '숙정문 (북대문, 북악산)', gu: '종로구', lat: 37.5957, lon: 126.9810, desc: '백악산 능선 위 한양도성 북쪽 주문과 성곽길 전망' },
];
