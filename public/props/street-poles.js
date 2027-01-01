// 골목 전봇대, 절차적 추정(실측 아님: 한전 전주 위치,변압기 유무 데이터 미사용)
// 배치: 렌더된 Near 청크의 이면도로(c4 동네길,c5 골목,service,c6 보행로; OSM ODbL 폴리라인,폭)를 따라 40m 간격으로(추정)
// (c4 포함 이유: 서울 다세대 골목 대부분이 OSM residential=c4, c5,6만이면 관악 다세대 청크 0개. c≤3 간선은 가로등,지중화, c7 등산로,보도는 제외)
//   길 한쪽 가장자리 1.2m 바깥에 세운다. 다음 경우 생략:
//   - 어느 길(차도,다른 골목) 노면 위, 간선(c0 ~ c2) 노면에서 8 m 안(큰길 보도: 도심 간선은 지중화)
//   생략한 자리에서는 7 m 뒤에 다시 시도한다(40 m를 통째로 건너뛰면 교차로마다 전선이 끊긴다)
//   - 건물,물탱크 등 충돌체 위
//   - 교차로 8m 이내(다른 길이 15° 넘게 꺾여 8m 안을 지나거나, 다른 길 끝점 노드가 8m 안)
//   - 지형 미로딩,랜드마크,캠퍼스,궁궐 정문
//   - 처음부터 전선을 땅에 묻은 신도시와 택지지구, 명동 (underground-areas.js), 아파트 단지와 고층 건물 사이 (amongTowers)
// 메시: 콘크리트 기둥 + 완목 + 변압기 통을 병합한 InstancedMesh 1개(DC +1).
//   변압기는 per-instance morph(setMorphAt)로 일부(해시 25%)만 펼친다. 둘째 값은 세 대짜리의 바깥 두 대(실제 모델에만).
//   재질은 기본 MeshLambertMaterial(vertexColors)이고 커스텀 셰이더는 0이다.
// 워커 바이트 0: 워커 배치안은 최소 구현도 +170B라 15KB 가드 여유(통합 40B)를 넘어, 이미 워커가 보내는 roadSegs만 쓴다.
// Copy-First: 차단 판정(isBlocked)은 src/props/streetlights.js 구조를 따른다.
// 청크별 캐시,3×3 무효화,충돌체 색인,프레임당 1청크,InstancedMesh 관리는 공용 src/street-props.js, 여기엔 배치,지오메트리,전선만
// Outside the bundle: src/street-props-bundle.js fetches this file once and calls make(L).create(o). Node tests and scripts use src/street-poles.js, which passes the same helpers.
import { thinLine } from '../lib/thin-line.js';
import * as wire from '../app-ext/service-drops.js';
import { CROSSINGS, LANES, laneDistance } from '../props-ext/market-lanes.js';
import { onPlaza } from '../props-ext/red-road-line.js';
import { onInsadongGil } from '../visit/insadong-line.js';
import { onNamdaemun } from '../markets/namdaemun-line.js';
import { underground } from './underground-areas.js';
const { max: Mmax, min: Mmin, abs: Mabs, hypot: Mhypot, atan2: Matan2, floor: Mfloor } = Math, CELL = 20; // CELL as in src/street-props.js

export const POLE = { H: 11.6, SPACING: 40, START: 10, EDGE: 1.2, JUNCTION: 8, JUNCTION_ALLEY: 5, TRANSFORMER_P: 0.25, CLS: [3, 4, 5, 6], C3_MAX_W: 9 };

// Under the three railway spans at Galwol-dong, overhead utility lines
// would run through the walls or touch the contact wires. Include the
// crossarms at the portals. Extents checked against props-ext/galwol.js.
// Street furniture can load before the player reaches the rail layer.
export function underGalwol(x, z, pad = 0) {
  if (x < -631 - pad || x > -579 + pad || z < 2372 - pad || z > 2765 + pad) return false;
  const d = x + 600;
  return Mabs(z + .15238 * d - 2385.38) < 9.3 + pad ||
    x > -617 - pad && Mabs(z + .09545 * d - 2472.24) < 5.8 + pad ||
    x > -621 - pad && Mabs(z + .212 * d - 2746.15) < 14.6 + pad;
}

const TALL = 27, SEEN = 35, ACROSS = 20;
/**
 * Inside an apartment complex, or between towers: a building of nine floors or more within 35 m and no house within 20 m. A complex takes
 * its power at one point and spreads it in ducts of its own. Where houses stand opposite, the lane keeps its poles.
 * An estimate from the buildings alone, so that it holds for the whole country. Against the outlines of the complexes in Seoul
 * (OpenStreetMap) it clears three of four poles inside them and 7 % of those elsewhere.
 * y: the ground at x, z. at(x, z): buildings near a point, in cells of 20 m, { x0, z0, x1, z1, top, pts }.
 */
export function amongTowers(x, z, y, at) {
  let tall = false;
  for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) for (const b of at(x + i * CELL, z + j * CELL)) {
    const h = b.top - y;
    if (h < 5 || h >= TALL && tall) continue;
    const reach = h < TALL ? ACROSS : SEEN, P = b.pts;
    if (x < b.x0 - reach || x > b.x1 + reach || z < b.z0 - reach || z > b.z1 + reach) continue;
    let near = false, area = 0;
    for (let n = 0, m = P.length - 2; n < P.length; m = n, n += 2) {
      const ax = P[m], az = P[m + 1], dx = P[n] - ax, dz = P[n + 1] - az, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      near ||= Mhypot(x - ax - dx * t, z - az - dz * t) < reach;
      area += ax * P[n + 1] - P[n] * az;
    }
    if (!near) continue;
    if (h >= TALL) tall = true;
    else if ((area = Mabs(area) / 2) > 50 && area < 450) return false; // a house or a small shop building
  }
  return tall;
}

export function make({ THREE, createStreetProps, pip, hash, segD, run, mergeParts, gridSteps, warm, dressRoad, D, hanSpine }) {
  // 상수는 지역 const(최소화 때 숫자로 접힘), 객체는 도구,검사용 export(번들에서 안 쓰이면 제거됨)
  // 숫자 상수는 쓰는 곳에 같은 리터럴로 바꿈(번들 gzip 절감, 값,연산 순서 같아 결과 비트 동일), 아래 객체가 이름,값 표(도구,문서용, 번들에선 tree-shake로 빠짐)
  // Wires (spans, telecom bundles, service drops) and the bank of three transformers: public/app-ext/service-drops.js, outside the bundle

  // 순수 배치(three 비의존, 노드 검사용). roads: 전봇대를 세울 roadSegs({c,w,bridge,pts:[[x,z],…]}),
  // index: 노면,교차로 판정에 쓸 주변 길 전체(기본 roads, 런타임은 이웃 3×3 청크)
  // 반환: [{ x, y, z, yaw, tr }], 로컬 +X(완목 방향) = 길 직각, tr = 변압기 여부
  // 생성기(길마다 yield, 공용 프레임 예산으로 분할). placePoles = 끝까지 실행한 결과(같음)
  // Keep the 3 x 3 neighbourhood for junctions, but only index segments
  // sharing cells with a possible query. A road can extend beyond its tile.
  const carriesPoles = r => (r.c === 4 || r.c === 5 || r.c === 6 || r.c === 3 && r.w <= 9)
    && !r.bridge && r.pts?.length >= 2;

  const placePoles = o => run(placePolesSteps(o));
  function* placePolesSteps({ roads, index = roads, heightAt, isBlocked, maxCount = 2000 }) { // 쓰이지 않던 반경 필터(cx*cz,R=∞) 제거, 반경은 공용부 rebuild가 자름
    // 주변 길 세그먼트 20m 격자 색인 (노면 판정,교차로 판정)
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    const local = index !== roads && Array.isArray(roads);
    if (local) {
      for (const r of roads) {
        if (!carriesPoles(r)) continue;
        // The largest offset is half the road width + 1.2 m, and the
        // widest search reaches 9 m farther. Round the margin up.
        const pad = r.w / 2 + 11;
        for (let i = 0; i < r.pts.length; i++) {
          const p = r.pts[i];
          x0 = Mmin(x0, p[0] - pad); x1 = Mmax(x1, p[0] + pad);
          z0 = Mmin(z0, p[1] - pad); z1 = Mmax(z1, p[1] + pad);
        }
      }
      if (x0 === Infinity) return [];
      x0 = Mfloor(x0 / CELL) * CELL; x1 = (Mfloor(x1 / CELL) + 1) * CELL;
      z0 = Mfloor(z0 / CELL) * CELL; z1 = (Mfloor(z1 / CELL) + 1) * CELL;
    }
    const segs = [];
    for (const r of index) {
      if (r.c > 7 || !r.pts || r.pts.length < 2) continue;
      const hw = r.w / 2;
      for (let i = 1; i < r.pts.length; i++) {
        const a = r.pts[i - 1], b = r.pts[i];
        const ax = a[0], az = a[1], bx = b[0], bz = b[1];
        // Include the full width of the other road. A long crossing can
        // have both endpoints outside, on opposite sides of the window.
        if (local && (Mmax(ax, bx) + hw < x0 || Mmin(ax, bx) - hw > x1 ||
                      Mmax(az, bz) + hw < z0 || Mmin(az, bz) - hw > z1)) continue;
        const L = Mhypot(bx - ax, bz - az);
        if (L < 0.01) continue;
        segs.push({ r, ax, az, bx, bz, ux: (bx - ax) / L, uz: (bz - az) / L, hw, e0: i === 1, e1: i === r.pts.length - 1 });
      }
    }
    // 공용 gridSteps(같은 20m 칸,같은 경계 상자 ±폭/2,같은 등록 순서), 칸 (gi, gj) 조회는 at(gi*CELL, gj*CELL)
    const at = yield* gridSteps(segs, s => [Mmin(s.ax, s.bx) - s.hw, Mmin(s.az, s.bz) - s.hw, Mmax(s.ax, s.bx) + s.hw, Mmax(s.az, s.bz) + s.hw]);
    const near = (x, z, d, f) => {
      for (let gi = Mfloor((x - d) / CELL); gi <= Mfloor((x + d) / CELL); gi++)
        for (let gj = Mfloor((z - d) / CELL); gj <= Mfloor((z + d) / CELL); gj++)
          if (at(gi * CELL, gj * CELL).some(f)) return true;
      return false;
    };
    const dist = (x, z, s) => segD(x, z, s.ax, s.az, s.bx, s.bz); // 길이 0.01m 미만 세그먼트는 빠져 있어 ||1과 무관
    const out = [];
    for (const r of roads) {
      yield;
      // Two lane tertiary streets (c3, up to 9 m drawn) keep their overhead lines in Seoul too: Garosu-gil, Seongsu, Haebangchon,
      //   Sinchon side streets all show poles in street view. Wider ones are mostly underground (estimate; KEPCO line records not used).
      if (!carriesPoles(r)) continue;
      const side = hash(r.pts[0][0], r.pts[0][1]) < 0.5 ? 1 : -1, off = r.w / 2 + 1.2;
      let a = 10, last = null, ends = [r.pts[0], r.pts.at(-1)]; // last: 이 길에서 직전에 선 기둥
      for (let i = 1; i < r.pts.length && out.length < maxCount; i++) {
        const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Mhypot(bx - ax, bz - az);
        if (L < 0.01) continue;
        const ux = (bx - ax) / L, uz = (bz - az) / L;
        for (let s; a < L; a += s) {
          s = 7;
          const qx = ax + ux * a, qz = az + uz * a;
          // Alley poles stand right at the edge, against the house walls. 1.2 m out often lands inside a house footprint in dense
          //   alleys (37% of Mangwon-dong spots dropped), so try 0.45, 0.7, then 1.2 m out, then the other side (estimate).
          //   노면 위(자기 길 포함 모든 길: 폭 절반 + 0.3m), 간선은 보도까지 8m
          let x = 0, z = 0, nx = 0, nz = 0, found = false;
          for (const sd of [side, -side]) for (const o of [r.w / 2 + .45, r.w / 2 + .7, off]) {
            if (found) break;
            nx = -uz * sd; nz = ux * sd; x = qx + nx * o; z = qz + nz * o;
            found = !near(x, z, 9, s => dist(x, z, s) < s.hw + (s.r.c < 3 ? 8 : 0.3)) && !isBlocked(x, z);
          }
          if (!found) continue;
          // 교차로 8m: ① 다른 길 중심선이 기준점 8m 안에서 15° 넘게 꺾여 지나감 ② 다른 길의 끝점(노드)이 전봇대 8m 안
          //, 단 이 길 끝점과 겹치고 평행한 끝점(청크 경계에서 끊긴 같은 길의 이어짐)은 제외
          const J = r.c > 3 ? 5 : 8; // alley poles often stand right at the corner, outside both road surfaces
          const endNear = (ex, ez, s) => Mhypot(ex - x, ez - z) < J && !(Mabs(s.ux * uz - s.uz * ux) < 0.26 && ends.some(e => Mhypot(e[0] - ex, e[1] - ez) < 0.5));
          if (near(qx, qz, J, s => s.r !== r && (Mabs(s.ux * uz - s.uz * ux) > 0.26 && dist(qx, qz, s) < J || s.e0 && endNear(s.ax, s.az, s) || s.e1 && endNear(s.bx, s.bz, s)))) continue;
          const y = heightAt(x, z);
          if (!Number.isFinite(y)) continue;
          const p = { x, y, z, yaw: Matan2(-nz, nx), tr: hash(x, z) < 0.25 };
          if (last && Mhypot(x - last.x, z - last.z) <= 52) p.prev = last; // 전선 쌍
          out.push(last = p); s = 40;
        }
        a -= L;
      }
    }
    return out;
  }

  // 로컬: y=0 지반, +X = 완목(길 직각) 방향. 변압기는 −Z쪽(길 방향 옆) 7m 높이
  function buildPoleGeometry() {
    const concrete = [0.6, 0.6, 0.57], steel = [0.3, 0.31, 0.32], can = [0.42, 0.47, 0.45];
    // 부품 목록을 mergeParts 형식([geo, rgb, x, y, z]) 리터럴로(add 도우미 제거)
    // Illustrative junction box and reflective sleeves, within the existing pole footprint.
    const fittings = [
      [new THREE.BoxGeometry(.19, .32, .09), [.25, .27, .26], 0, 2.45, .204],
      [new THREE.BoxGeometry(.14, .035, .01), [.06, .065, .06], 0, 2.53, .251],
      ...[0, 1, 2, 3, 4].map(i => [new THREE.CylinderGeometry(.192, .192, .13, 8, 1, true),
        i % 2 ? [.85, .51, .04] : [.046, .052, .06], 0, .54 + .13 * i, 0]),
    ];
    return mergeParts([
      [new THREE.CylinderGeometry(0.095, 0.18, 12.1, 8), concrete, 0, 5.55, 0], // 0.5m 매립
      [new THREE.BoxGeometry(1.8, 0.1, 0.1), steel, 0, 10.6, 0],                           // 완목
      [new THREE.BoxGeometry(1.2, 0.08, 0.08), steel, 0, 9.9, 0],                         // 아래 완목
      ...fittings,
      [new THREE.CylinderGeometry(0.28, 0.28, 1.0, 10), can, 0, 7, -0.48],                     // 변압기 통
    ], [3 + fittings.length, 0, 7, 0]); // 변압기 정점(마지막 부품): 기본 위치는 기둥 속 한 점으로 접고, morph 0번(상대값)이 펼친 위치
  }

  const edge = (x, z, P) => P.some((v, i) => !(i & 1) && segD(x, z, P[(i || P.length) - 2], P[(i || P.length) - 1], v, P[i + 1]) < 0.4);

  function createStreetPoles(o) { // o를 공용부에 그대로(...o), 새로 넘어가는 키는 heightAt뿐이고 이 compute는 ctx H를 안 씀
    const { scene, manifest, heightAt, coverAt } = o;
    // 물 위(하천 옆길)에도 세우지 않는다
    // 공원,잔디,모래밭 한가운데 길(한강공원 산책로 등)엔 전봇대가 없다: 사방 10,20m 8곳 중 6곳 이상이 숲(1),잔디(2),모래(8),갯벌(9),습지(10)이고 잔디가 한 곳이라도 있으면 생략(숲만인 산동네 골목은 그대로)
    //   땅 색은 길 폭 + 6m 안을 도시(0)로 칠해 두어 공원 길 바로 옆은 잔디로 안 잡힌다: 잔디 3곳 이상이거나, 잔디가 있고 60,120m 안에 물(3)이 있으면(강,하천 둔치 공원) 생략
    //   돌로 포장한 광장(6)이 8곳 중 3곳 이상이면 광장 한가운데이므로 생략(수원 화성행궁 광장)
    const park = (x, z) => { if (!coverAt) return false; if (coverAt(x, z) === 3) return true; let n = 0, g = 0, w = 0, q = 0; for (const [a, b] of [[10, 0], [-10, 0], [0, 10], [0, -10], [20, 0], [-20, 0], [0, 20], [0, -20]]) { const c = coverAt(x + a, z + b); if (c === 2) g++; if (c === 6) q++; if (c === 1 || c === 2 || c > 7 && c < 11) n++; if (coverAt(x + a * 6, z + b * 6) === 3) w++; } return q > 2 || g > 2 || g > 0 && (n > 5 || w > 0); };
    const maxCount = 1500;
    const { lat, lon, kx, kz } = manifest.origin;
    const toX = v => (v - lon) * kx, toZ = v => (lat - v) * kz;
    // 한강 둔치 공원(강 폭/2 + 150 m 띠 안, 땅 13 m 아래: 둔치 5 ~ 18 m, 둑 너머 시가지 14 ~ 25 m)엔 가공 전선이 없다(가로등,공원등만)
    let HS = null;
    const han = (x, z) => {
      const S = hanSpine();
      if (HS?.s !== S) HS = { s: S, p: S.map(([a, b, w]) => [toX(b), toZ(a), w / 2 + 150]) };
      for (let i = 1, P = HS.p; i < P.length; i++) if (segD(x, z, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1]) < Mmax(P[i - 1][2], P[i][2])) return heightAt(x, z) < 13;
      return false;
    };
    const inLm = D.heroExclusionIndex(D.SEOUL_HERO_LANDMARKS.map(l => D.heroLandmarkExclusion(l, toX, toZ)));
    const campuses = (manifest.zones || []).map(z => z.poly).filter(p => p?.length >= 6);
    const gates = D.TIME_MACHINE_RECONSTRUCTIONS.map(g => ({ x: toX(g.lon), z: toZ(g.lat) }));
    // covered market streets: no pole under an arcade roof, from the market models (D.arcadeIndex) or the roofs market-arcade-look.js
    //   puts over mapped streets (market-lanes.js LANES: Mangwon, Tongin, Yeongcheon), same rule: half the width + 1.5 m
    const inModel = D.arcadeIndex?.(toX, toZ) || (() => false);
    const underRoof = (x, z) => underGalwol(x, z) || inModel(x, z) || LANES.some(l => laneDistance(x, z, l.line) < l.w / 2 + 1.5);
    // height of the market roof over a point, for the wires of the poles within a span of it (the ridge of laneRoof and of the raised crossings, market-arcade-look.js)
    const roofNear = p => {
      const L = LANES.filter(l => laneDistance(p.x, p.z, l.line) < 60), C = CROSSINGS.filter(q => Math.hypot(q[0] - p.x, q[1] - p.z) < 60);
      const rail = underGalwol(p.x, p.z, 65);
      if (!rail && !L.length && !C.length) return null;
      return (x, z) => {
        if (rail && underGalwol(x, z)) return Infinity;
        let up = 0;
        for (const l of L) if (laneDistance(x, z, l.line) < l.w / 2 + .3) up = Math.max(up, l.eave + l.w * .15 + .4);
        for (const q of C) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + .3) up = Math.max(up, q[4] || 7.5 + q[2] * .2);
        return up ? heightAt(x, z) + up : -Infinity;
      };
    };
    // 전선: LineSegments 1개(기본 LineBasicMaterial, DC +1), 정점 버퍼는 최대치로 한 번 할당 후 drawRange로 개수 조절
    const wirePos = new Float32Array(259200); // 가까운 기둥부터 채운다
    const wireGeo = new THREE.BufferGeometry();
    wireGeo.setAttribute('position', new THREE.BufferAttribute(wirePos, 3).setUsage(THREE.DynamicDrawUsage));
    wireGeo.setDrawRange(0, 0);
    const wireMat = new THREE.LineBasicMaterial({ color: 0x1c1d1f });
    const wires = thinLine(new THREE.LineSegments(wireGeo, wireMat), .03);
    wireGeo.boundingSphere = new THREE.Sphere(); // 재배치 때 반경 구로 직접 갱신(정점 순회 없음)
    scene.add(wires);
    warm(wires); // 전선 지오메트리도 생성 직후 첫 렌더에 GPU로(그리기 범위 0)
    const props = createStreetProps({
      ...o, geometry: buildPoleGeometry(), morph: 'tr', alias: 'poles', maxCount, radius: [320, 200], move: 90, mo: { morphTargetInfluences: [0, 0] },
      *compute({ own, roads, bAt, ter }) {
        // 충돌체(0.4m 여유로 안,가장자리, streamer collider.push와 같은 반경),지형,랜드마크,캠퍼스,궁궐 정문
        // The lanes of Bukchon hanok village (Gahoe-dong 31) stand without poles and wires. How far that reaches is an estimate.
        // Utility lines stop outside the central square and river promenade. Hongdae's plaza keeps them along its red lane (photographs of 2024).
        const isBlocked = (x, z) => !ter(x, z) || park(x, z) || han(x, z) || underRoof(x, z) ||
          onPlaza(x, z) || onInsadongGil(x, z) || onNamdaemun(x, z) || underground(x, z) ||
          (x > 440 && x < 540 && z > -1900 && z < -1765) ||
          (Mabs(x + 108084) < 294 && Mabs(z + 161209) < 166) ||
          inLm(x, z, 0.4) ||
          campuses.some(p => pip(x, z, p)) ||
          gates.some(q => Mabs(x - q.x) < 14 && Mabs(z - q.z) < 6) ||
          bAt(x, z).some(b => x > b.x0 - 0.4 && x < b.x1 + 0.4 && z > b.z0 - 0.4 && z < b.z1 + 0.4 && (pip(x, z, b.pts) || edge(x, z, b.pts))) ||
          amongTowers(x, z, heightAt(x, z), bAt);
        const poles = yield* placePolesSteps({ roads: own, index: roads, heightAt, isBlocked });
        for (const p of poles) { p.at = bAt; p.roof = roofNear(p); wire.lay(p); yield; }
        return poles;
      },
      onRebuild(placed, x, z, radius) {
        const end = wire.fill(placed, x, z, wirePos, props.mesh);
        wireGeo.setDrawRange(0, end / 3);
        if (end) { // 0개면 갱신 범위를 쌓지 않음(리뷰 nit 1: 숨긴 객체라 렌더러가 범위를 비우지 않음)
          wireGeo.attributes.position.addUpdateRange?.(0, end);
          wireGeo.attributes.position.needsUpdate = true;
        }
        wireGeo.boundingSphere.center.set(x, heightAt(x, z), z); wireGeo.boundingSphere.radius = radius + 60;
        wires.visible = end > 0 || !wires.frustumCulled;
      },
      onDispose() { scene.remove(wires); wireGeo.dispose(); wireMat.dispose(); },
    });

    dressRoad(scene, props.mesh, 'pole');
    return props;
  }

  return { placePoles, placePolesSteps, create: createStreetPoles };
}
