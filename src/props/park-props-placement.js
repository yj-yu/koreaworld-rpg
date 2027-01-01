// 서울 주요 공원 조경 소품 배치, 순수 함수(streamer 의 pointInPoly,rnd 해시만 재사용).
// 대상: 여의도,서울숲,올림픽,보라매,어린이대공원,북서울꿈의숲(public/data/seoul-park-boundaries.json, OSM leisure=park 외곽선) 내부 한정.
// 입력 도로는 렌더된 Near 청크(OSM ODbL)의 보행로(c6 footway/pedestrian/cycleway),산책로(c7 path/track/steps) 폴리라인이며,
// 소품은 그 산책로 리본 바깥 가장자리(잔디,흙 지반)에 지형 밀착으로 선다.
// 치수,간격은 서울시 공원 시설물 일반 규격(공원등 4m 폴,25m 내외 간격, 2인용 벤치 1.8m, 안내판 1.2×0.9m,
// 사모정 정자 4.2m 마루)을 참고한 예시값이며 개별 공원 실측 배치가 아닌 추정 배치다.
import { segD } from './streetlight-placement.js';
import { pointInPoly } from '../streamer.js';
import { rnd } from '../chunk-format.js';
import { hash, carriagewayIndex, circleIndex, runSampler } from './sidewalk-props-placement.js';

// 산책로 중심선 → 소품 중심 횡거리(가장자리 기준 오프셋 + 반폭)
export const LAMP_V = 0.45, BENCH_V = 0.75, SIGN_V = 0.8, PAVILION_V = 3.8;
export const LAMP_SPACING = 26, BENCH_SPACING = 34, PAVILION_SPACING = 130, SIGN_MIN_GAP = 70, PAVILION_GAP = 75;
export const PAVILION_HALF = 2.4, BENCH_HALF = [0.92, 0.34], SIGN_HALF = [0.7, 0.18];
// 지면 경사 허용(발자국 내 최고−최저): 소형 소품 0.15m, 정자(화강석 기단 0.45m) 0.35m
export const PAVILION_EAVE = 3.25;
const GRADE = 0.15, PAVILION_GRADE = 0.35;
// [lat, lon] 링 → 로컬 { id, rings: [Float64Array flat xz], x0, z0, x1, z1 }
export function localParks(parks, { lat, lon, kx, kz }) {
  return parks.map(p => {
    const rings = p.rings.map(r => Float64Array.from(r.flatMap(([la, lo]) => [(lo - lon) * kx, (lat - la) * kz])));
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const r of rings) for (let i = 0; i < r.length; i += 2) {
      x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]);
    }
    return { id: p.id, name: p.name, rings, x0, z0, x1, z1 };
  });
}

// 공원 내부 판정, 외곽선에서 margin(m) 안쪽만 허용(경계 담장,차도 쪽 배치 방지)
export function parkIndex(parks, margin = 4) {
  const edgeD = (x, z, r) => {
    let d = Infinity;
    for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) {
      d = Math.min(d, segD(x, z, { ax: r[j * 2], az: r[j * 2 + 1], bx: r[i * 2], bz: r[i * 2 + 1] })[0]);
    }
    return d;
  };
  return (x, z) => {
    for (const p of parks) {
      if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue;
      for (const r of p.rings) if (pointInPoly(x, z, r) && edgeD(x, z, r) >= margin) return p.id;
    }
    return null;
  };
}

// chunk-worker 의 Near 절차 수목(10m 격자, PROFILE[4]: cover 1 숲 칸마다 2.8그루 / 2 공원 12% / 5 5%)과 같은 해시를 재현해 수간 위치를 얻는다.
// 도로,건물 제외 조건은 생략(상위 집합) → 소품이 수간을 관통하지 않도록 보수적으로 피한다.
// clear = 나무를 심지 않는 원 [x, z, 반경²] (public/data/landmark-tree-clear.json, 워커와 같은 규칙)
export function proceduralTrunks(grid, coverAt, clear = []) {
  if (!grid) return () => false;
  const { x0, z0, cell = 10 } = grid;
  return (x, z, r) => {
    const reach = r + 7;
    for (let j = Math.floor((z - reach - z0) / cell); j <= Math.ceil((z + reach - z0) / cell); j++) {
      for (let i = Math.floor((x - reach - x0) / cell); i <= Math.ceil((x + reach - x0) / cell); i++) {
        const gx = x0 + i * cell, gz = z0 + j * cell, cv = coverAt(gx, gz);
        for (let u = i, n = cv === 1 ? 2.8 : cv === 2 ? 0.12 : cv === 5 ? 0.05 : 0; rnd(u, j) < n; n--, u += 99) {
          const tx = gx + (rnd(j, u) - 0.5) * 14, tz = gz + (rnd(u + 7, j) - 0.5) * 14;
          if ((tx - x) ** 2 + (tz - z) ** 2 < r * r && !clear.some(c => (tx - c[0]) ** 2 + (tz - c[1]) ** 2 < c[2])) return true;
        }
      }
    }
    return false;
  };
}

// 소품 로컬 좌표계: +X = 산책로 진행 방향, +Z = 산책로 쪽(벤치 앉는 면,안내판 판면,정자 정면이 길을 바라봄)
const rect = (hx, hz, n = 2) => {
  const out = [];
  for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) out.push([hx * (2 * a / n - 1), hz * (2 * b / n - 1)]);
  return out;
};
export const FOOT = {
  lamps: rect(0.24, 0.24),
  benches: rect(BENCH_HALF[0], BENCH_HALF[1]),
  signs: rect(SIGN_HALF[0], SIGN_HALF[1], 1),
  pavilions: [...rect(PAVILION_HALF, PAVILION_HALF, 4), [0, PAVILION_HALF + 0.72], [-0.7, PAVILION_HALF + 0.72], [0.7, PAVILION_HALF + 0.72]],
};

const EAVE_FOOT = rect(PAVILION_EAVE, PAVILION_EAVE, 6);

// 반환: { lamps, benches, signs, pavilions }, 각 { x, z, y, yaw, park } (y = 발자국 최저 지반, 매립 스커트로 경사 흡수)
export function placeParkProps({
  roads, parks, cx, cz, R, heightAt, coverAt, isBlocked = () => false, treeAt = () => false, avoid = [],
  max = { lamps: 700, benches: 520, signs: 120, pavilions: 40 },
}) {
  const out = { lamps: [], benches: [], signs: [], pavilions: [] };
  const inPark = parkIndex(parks);
  const near = Array.from(roads);
  // c0~c7 전 등급 리본(차도,산책로) 위에는 어떤 소품 발자국도 올라가지 않는다
  const onAnyWay = carriagewayIndex(near, cx, cz, R + 40, 7);
  const taken = circleIndex(), avoided = circleIndex(avoid), signs = circleIndex(), pavs = circleIndex();
  // 발자국 전부: 반경 안, 같은 공원 내부, 리본 밖, 수면/건물/랜드마크/기존 시설 밖, 경사 허용 이내 → 최저 지반 높이
  const ground = (pts, grade, park) => {
    let lo = Infinity, hi = -Infinity;
    for (const [x, z] of pts) {
      if ((x - cx) ** 2 + (z - cz) ** 2 > R * R || inPark(x, z) !== park || onAnyWay(x, z, 0.1) ||
          coverAt(x, z) === 3 || isBlocked(x, z) || avoided.hits(x, z, 0.2)) return null;
      const y = heightAt(x, z);
      if (!Number.isFinite(y)) return null;
      lo = Math.min(lo, y);
      hi = Math.max(hi, y);
    }
    return hi - lo > grade ? null : lo;
  };

  // 산책로 끝점 차수 → 교차점(3갈래 이상) = 안내판 후보
  const ends = new Map();
  const ek = (x, z) => Math.round(x) * 100003 + Math.round(z);
  const bump = (x, z, n) => ends.set(ek(x, z), (ends.get(ek(x, z)) || 0) + n);
  const paths = near.filter(r => (r.c === 6 || r.c === 7) && !r.bridge && r.pts.length >= 2 && r.pts.some(([x, z]) => inPark(x, z)));
  for (const r of near) if (r.c <= 7) for (const [x, z] of [r.pts[0], r.pts.at(-1)]) bump(x, z, 1);
  for (const r of paths) for (const [x, z] of r.pts.slice(1, -1)) if (ends.has(ek(x, z))) bump(x, z, 2);

  for (const road of paths) {
    const S = runSampler(road.pts);
    if (S.len < 6) continue;
    const seed = hash(road.pts[0][0], road.pts[0][1]), side0 = seed < 0.5 ? 1 : -1;
    // (s, side, off) 지점에 시도 목록 [ds, 면 반전] 순서로 배치, 성공 시 true
    const place = (kind, s, tries, off, r, treeR, grade, gap = 0) => {
      for (const [ds, flip] of tries) {
        const p = S.at(s + ds), side = side0 * flip;
        const nx = -p.tz * side, nz = p.tx * side, d = road.w / 2 + off;
        const x = p.x + nx * d, z = p.z + nz * d, park = inPark(x, z);
        if (!park || taken.hits(x, z, r) || (gap && pavs.hits(x, z, gap)) || treeAt(x, z, treeR)) continue;
        // 로컬 +X = u = (−nz, nx), +Z = 길 쪽 = (−nx, −nz)
        const toWorld = ([u, v]) => [x - nz * u - nx * v, z + nx * u - nz * v];
        const y = ground(FOOT[kind].map(toWorld), grade, park);
        if (y == null) continue;
        if (kind === 'pavilions' && EAVE_FOOT.map(toWorld).some(([px, pz]) =>
          inPark(px, pz) !== park || onAnyWay(px, pz, 0.1) || isBlocked(px, pz))) continue;
        if (out[kind].length >= max[kind]) return false;
        out[kind].push({ x, z, y, yaw: Math.atan2(-nx, -nz), park });
        taken.add(x, z, r);
        if (gap) pavs.add(x, z, gap);
        return true;
      }
      return false;
    };
    // 공원등: 26m 간격 한쪽 가장자리 / 벤치: 34m 간격 맞은편(공원등 불빛을 받는 쪽)
    for (let s = 4 + seed * 8; s < S.len - 2; s += LAMP_SPACING) place('lamps', s, [[0, 1], [2, 1], [-2, 1]], LAMP_V, 0.6, 0.9, GRADE);
    for (let s = 11 + seed * 10; s < S.len - 3; s += BENCH_SPACING) place('benches', s, [[0, -1], [2.5, -1], [-2.5, -1]], BENCH_V, 1.05, 1.3, GRADE);
    // 안내판: 교차점 진입부 3m, 70m 내 중복 금지
    for (const [s0, pt] of [[3, road.pts[0]], [S.len - 3, road.pts.at(-1)]]) {
      if (S.len < 8 || (ends.get(ek(pt[0], pt[1])) || 0) < 3 || signs.hits(pt[0], pt[1], SIGN_MIN_GAP / 2)) continue;
      if (place('signs', s0, [[0, 1], [0, -1]], SIGN_V, 0.85, 1, GRADE)) signs.add(pt[0], pt[1], SIGN_MIN_GAP / 2);
    }
    // 정자: 산책로 변 잔디,흙 위 130m 간격(정자끼리 150m 이격), 정면이 길을 향함, 절차 수목 수관(1.5×반폭) 회피
    if (S.len > 20) {
      for (let s = 10 + seed * 60; s < S.len - 10; s += PAVILION_SPACING) {
        place('pavilions', s, [[0, -1], [0, 1]], PAVILION_V, PAVILION_EAVE * Math.SQRT2, PAVILION_EAVE * Math.SQRT2 + 0.4, PAVILION_GRADE, PAVILION_GAP);
      }
    }
  }
  return out;
}
