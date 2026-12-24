// 골목 전봇대, 절차적 추정(실측 아님: 한전 전주 위치,변압기 유무 데이터 미사용)
// 배치: 렌더된 Near 청크의 이면도로(c4 동네길,c5 골목,service,c6 보행로; OSM ODbL 폴리라인,폭)를 따라 35m 간격으로
// (c4 포함 이유: 서울 다세대 골목 대부분이 OSM residential=c4, c5,6만이면 관악 다세대 청크 0개. c≤3 간선은 가로등,지중화, c7 등산로,보도는 제외)
//   길 한쪽 가장자리 1.2m 바깥에 세운다. 다음 경우 생략:
//   - 어느 길(차도,다른 골목) 노면 위
//   - 건물,물탱크 등 충돌체 위
//   - 교차로 8m 이내(다른 길이 15° 넘게 꺾여 8m 안을 지나거나, 다른 길 끝점 노드가 8m 안)
//   - 지형 미로딩,랜드마크,캠퍼스,궁궐 정문
// 메시: 콘크리트 기둥 + 완목 + 변압기 통을 병합한 InstancedMesh 1개(DC +1).
//   변압기는 per-instance morph(setMorphAt)로 일부(해시 25%)만 펼친다.
//   재질은 기본 MeshLambertMaterial(vertexColors)이고 커스텀 셰이더는 0이다.
// 워커 바이트 0: 워커 배치안은 최소 구현도 +170B라 15KB 가드 여유(통합 40B)를 넘어, 이미 워커가 보내는 roadSegs만 쓴다.
// Copy-First: 차단 판정(isBlocked)은 src/props/streetlights.js 구조를 따른다.
// 청크별 캐시,3×3 무효화,충돌체 색인,프레임당 1청크,InstancedMesh 관리는 공용 src/street-props.js, 여기엔 배치,지오메트리,전선만
import * as THREE from './three-ns.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, heroExclusionIndex, TIME_MACHINE_RECONSTRUCTIONS } from './districts.js';
import { HAN_RIVER_SPINE } from './hanriver.js';
import { dressRoad } from './props/streetlights.js';
import { modelModule } from './model-module.js';
import { createStreetProps, pip, hash, CELL, segD, run, mergeParts, gridSteps, warm, Mmax, Mmin, Mabs, Mhypot, Matan2, Mfloor } from './street-props.js';
import { thinLine } from '../public/lib/thin-line.js';

// 상수는 지역 const(최소화 때 숫자로 접힘), 객체는 도구,검사용 export(번들에서 안 쓰이면 제거됨)
// 숫자 상수는 쓰는 곳에 같은 리터럴로 바꿈(번들 gzip 절감, 값,연산 순서 같아 결과 비트 동일), 아래 객체가 이름,값 표(도구,문서용, 번들에선 tree-shake로 빠짐)
export const POLE = { H: 10, SPACING: 35, START: 17, EDGE: 1.2, JUNCTION: 8, TRANSFORMER_P: 0.25, CLS: [4, 5, 6] };
// 전선: 같은 길 다음 기둥(≤45m) 쌍, 아래 STRANDS 10가닥(완목 끝 ±0.8m, 지상 9.3m 포함), 처짐 = 경간 × 3%(현수선 포물선 근사), 6분할
// 상수는 지역 const(최소화 때 숫자로 접힘), 객체는 도구,검사용 export(번들에서 안 쓰이면 제거됨)
export const WIRE = { MAX: 45, ARM: 0.8, Y: 9.3, SAG: 0.03, SEG: 6 };
// 한 경간의 가닥 [완목 방향 거리, 지상 높이, 처짐 배율]: 특고압 3, 꼭대기 가공지선, 저압 3, 통신 3 (추정). 자리는 app-ext/road-models.js pole의 애자, 랙크와 같다
//   앞 두 가닥이 건물에 걸리면 그 경간 전체를, 나머지는 걸린 가닥만 뺀다(원점 한 점으로 접힘)
const STRANDS = [[-.8, 9.3, 1], [.8, 9.3, 1], [.4, 9.3, 1], [0, 10.2, .7], [.24, 8.2, .8], [.24, 8, .9], [.24, 7.7, 1], [.24, 5.9, .6], [.3, 5.8, .9], [-.24, 5.9, .7]];

// 순수 배치(three 비의존, 노드 검사용). roads: 전봇대를 세울 roadSegs({c,w,bridge,pts:[[x,z],…]}),
// index: 노면,교차로 판정에 쓸 주변 길 전체(기본 roads, 런타임은 이웃 3×3 청크)
// 반환: [{ x, y, z, yaw, tr }], 로컬 +X(완목 방향) = 길 직각, tr = 변압기 여부
// 생성기(길마다 yield, 공용 프레임 예산으로 분할). placePoles = 끝까지 실행한 결과(같음)
export const placePoles = o => run(placePolesSteps(o));
export function* placePolesSteps({ roads, index = roads, heightAt, isBlocked, maxCount = 2000 }) { // 쓰이지 않던 반경 필터(cx*cz,R=∞) 제거, 반경은 공용부 rebuild가 자름
  // 주변 길 세그먼트 20m 격자 색인 (노면 판정,교차로 판정)
  const segs = [];
  for (const r of index) {
    if (r.c > 7 || !r.pts || r.pts.length < 2) continue;
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Mhypot(bx - ax, bz - az);
      if (L < 0.01) continue;
      segs.push({ r, ax, az, bx, bz, ux: (bx - ax) / L, uz: (bz - az) / L, hw: r.w / 2, e0: i === 1, e1: i === r.pts.length - 1 });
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
    if (![4, 5, 6].includes(r.c) || r.bridge || !r.pts || r.pts.length < 2) continue;
    const side = hash(r.pts[0][0], r.pts[0][1]) < 0.5 ? 1 : -1, off = r.w / 2 + 1.2;
    let a = 17, last = null, ends = [r.pts[0], r.pts.at(-1)]; // last: 이 길에서 직전에 선 기둥
    for (let i = 1; i < r.pts.length && out.length < maxCount; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Mhypot(bx - ax, bz - az);
      if (L < 0.01) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L;
      for (; a < L; a += 35) {
        const qx = ax + ux * a, qz = az + uz * a;
        // Alley poles stand right at the edge, against the house walls. 1.2 m out landed inside house footprints in dense alleys
        //   (37% of Mangwon-dong spots dropped, the wires ran through walls), so try 0.45, 0.7, then 1.2 m out, then the other side.
        //   The first spot clear of every road surface (half width + 0.3 m) and of buildings wins (estimate).
        let x = 0, z = 0, nx = 0, nz = 0, found = false;
        for (const sd of [side, -side]) for (const o of [r.w / 2 + .45, r.w / 2 + .7, off]) {
          if (found) break;
          nx = -uz * sd; nz = ux * sd; x = qx + nx * o; z = qz + nz * o;
          found = !near(x, z, 6, s => dist(x, z, s) < s.hw + 0.3) && !isBlocked(x, z);
        }
        if (!found) continue;
        // 교차로 8m: ① 다른 길 중심선이 기준점 8m 안에서 15° 넘게 꺾여 지나감 ② 다른 길의 끝점(노드)이 전봇대 8m 안
        //, 단 이 길 끝점과 겹치고 평행한 끝점(청크 경계에서 끊긴 같은 길의 이어짐)은 제외
        const J = 8;
        const endNear = (ex, ez, s) => Mhypot(ex - x, ez - z) < J && !(Mabs(s.ux * uz - s.uz * ux) < 0.26 && ends.some(e => Mhypot(e[0] - ex, e[1] - ez) < 0.5));
        if (near(qx, qz, J, s => s.r !== r && (Mabs(s.ux * uz - s.uz * ux) > 0.26 && dist(qx, qz, s) < J || s.e0 && endNear(s.ax, s.az, s) || s.e1 && endNear(s.bx, s.bz, s)))) continue;
        const y = heightAt(x, z);
        if (!Number.isFinite(y)) continue;
        const p = { x, y, z, yaw: Matan2(-nz, nx), tr: hash(x, z) < 0.25 };
        if (last && Mhypot(x - last.x, z - last.z) <= 45) p.prev = last; // 전선 쌍(생략된 후보가 끼면 70m라 자동으로 끊김)
        out.push(last = p);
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
    [new THREE.CylinderGeometry(0.13, 0.19, 10 + 0.5, 8), concrete, 0, (10 - 0.5) / 2, 0], // 0.5m 매립
    [new THREE.BoxGeometry(1.8, 0.1, 0.1), steel, 0, 10 - 0.7, 0],                           // 완목
    [new THREE.BoxGeometry(1.2, 0.08, 0.08), steel, 0, 10 - 1.5, 0],                         // 아래 완목
    ...fittings,
    [new THREE.CylinderGeometry(0.28, 0.28, 1.0, 10), can, 0, 7, -0.48],                     // 변압기 통
  ], [3 + fittings.length, 0, 7, 0]); // 변압기 정점(마지막 부품): 기본 위치는 기둥 속 한 점으로 접고, morph 0번(상대값)이 펼친 위치
}

const edge = (x, z, P) => P.some((v, i) => !(i & 1) && segD(x, z, P[(i || P.length) - 2], P[(i || P.length) - 1], v, P[i + 1]) < 0.4);

// 전선 정점(청크 캐시): 선 중점이 충돌체 안이면 그 쌍 생략
//   + 지시보다 엄격히: 가닥마다 11점(1/12 간격) 중 그 지점 전선 높이보다 높은 충돌체 안에 든 점이 있으면 생략(전선 아래 낮은 건물은 허용)
function* addWires(poles, bAt) {
  const arm = (P, e) => [P.x + Math.cos(P.yaw) * e, P.z - Math.sin(P.yaw) * e]; // 완목 끝 e(±0.8m) 위치
  const inColl = (x, z, y) => bAt(x, z).some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.top > y && pip(x, z, b.pts));
  let k = 0;
  for (const p of poles) {
    if (++k % 16 === 0) yield;
    p.at = bAt; drop?.(p); // 인입선(public/app-ext/service-drops.js)
    if (p.prev) p.wire = span(p.prev, p) || undefined;
  }
  // Spans only joined two poles of the same alley, and most alleys are too short for two (17 m start, 35 m apart): in Mangwon-dong
  //   20 of 159 poles carried wires. Real low voltage lines run on across the junction to the next pole, so a pole without a span
  //   tries the other poles 12 to 42 m away, nearest first, and takes the first whose span stays out of the buildings. Lines only:
  //   no pole is added (estimate, KEPCO pole records are not used).
  for (const p of poles) {
    if (++k % 8 === 0) yield;
    if (p.wire) continue;
    const near = [];
    for (const q of poles) { const d = Mhypot(q.x - p.x, q.z - p.z); if (q !== p && q.prev !== p && d > 12 && d < 42) near.push([d, q]); }
    near.sort((a, b) => a[0] - b[0]);
    for (const [, q] of near.slice(0, 4)) { const v = span(q, p); if (v) { p.prev = q; p.wire = v; break; } }
  }
  return poles;
  // strands from q to p, or null when the middle or one of the two top strands passes through a building taller than the wire
  function span(q, p) {
    if (inColl((p.x + q.x) / 2, (p.z + q.z) / 2, -Infinity)) return null;
    const v = new Float32Array(360), sag = 0.12 * Mhypot(p.x - q.x, p.z - q.z);
    let o = 0;
    return STRANDS.every(([e, h, f], n) => {
      const [ax, az] = arm(q, e), [bx, bz] = arm(p, e);
      const at = t => [ax + (bx - ax) * t, q.y + (p.y - q.y) * t + h - sag * f * t * (1 - t), az + (bz - az) * t];
      for (let k = 1; k < 12; k++) { const [x, y, z] = at(k / 12); if (inColl(x, z, y)) { o += 36; return n > 1; } }
      for (let k = 0; k < 12; k++) { v.set(at((k + 1 >> 1) / 6), o); o += 3; }
      return 1;
    }) ? v : null;
  }
}

let drop; // 모듈이 오기 전에 놓인 기둥은 다음 재배치 때 인입선을 받는다
globalThis.document?.baseURI && modelModule('app-ext/service-drops.js')().then(m => { drop = m.serviceDrop; }, () => {});

export function createStreetPoles(o) { // o를 공용부에 그대로(...o), 새로 넘어가는 키는 heightAt뿐이고 이 compute는 ctx H를 안 씀
  const { scene, manifest, heightAt, coverAt } = o;
  // 물 위(하천 옆길)에도 세우지 않는다
  // 공원,잔디,모래밭 한가운데 길(한강공원 산책로 등)엔 전봇대가 없다: 사방 10,20m 8곳 중 6곳 이상이 숲(1),잔디(2),모래(8),갯벌(9),습지(10)이고 잔디가 한 곳이라도 있으면 생략(숲만인 산동네 골목은 그대로)
  //   땅 색은 길 폭 + 6m 안을 도시(0)로 칠해 두어 공원 길 바로 옆은 잔디로 안 잡힌다: 잔디 3곳 이상이거나, 잔디가 있고 60,120m 안에 물(3)이 있으면(강,하천 둔치 공원) 생략
  const park = (x, z) => { if (!coverAt) return false; if (coverAt(x, z) === 3) return true; let n = 0, g = 0, w = 0; for (const [a, b] of [[10, 0], [-10, 0], [0, 10], [0, -10], [20, 0], [-20, 0], [0, 20], [0, -20]]) { const c = coverAt(x + a, z + b); if (c === 2) g++; if (c === 1 || c === 2 || c > 7 && c < 11) n++; if (coverAt(x + a * 6, z + b * 6) === 3) w++; } return g > 2 || g > 0 && (n > 5 || w > 0); };
  const maxCount = 1500;
  const { lat, lon, kx, kz } = manifest.origin;
  const toX = v => (v - lon) * kx, toZ = v => (lat - v) * kz;
  // 한강 둔치 공원(강 폭/2 + 150 m 띠 안, 땅 13 m 아래: 둔치 5 ~ 18 m, 둑 너머 시가지 14 ~ 25 m)엔 가공 전선이 없다(가로등,공원등만)
  //   여의도 섬은 계획 시가지라 배전선이 모두 땅속이다(위도 37.5175 ~ 37.5325, 경도 126.913 ~ 126.947 상자, 추정 경계)
  let HS = null;
  const han = (x, z) => {
    if (x > toX(126.913) && x < toX(126.947) && z > toZ(37.5325) && z < toZ(37.5175)) return true;
    if (HS?.s !== HAN_RIVER_SPINE) HS = { s: HAN_RIVER_SPINE, p: HAN_RIVER_SPINE.map(([a, b, w]) => [toX(b), toZ(a), w / 2 + 150]) };
    for (let i = 1, P = HS.p; i < P.length; i++) if (segD(x, z, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1]) < Mmax(P[i - 1][2], P[i][2])) return heightAt(x, z) < 13;
    return false;
  };
  const inLm = heroExclusionIndex(SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ)));
  const campuses = (manifest.zones || []).map(z => z.poly).filter(p => p?.length >= 6);
  const gates = TIME_MACHINE_RECONSTRUCTIONS.map(g => ({ x: toX(g.lon), z: toZ(g.lat) }));
  // 전선: LineSegments 1개(기본 LineBasicMaterial, DC +1), 정점 버퍼는 최대치로 한 번 할당 후 drawRange로 개수 조절
  const wirePos = new Float32Array(600 * 432); // 반경 320 m 안 경간 600개까지, 그 뒤에 기둥마다 인입선 3가닥
  const wireGeo = new THREE.BufferGeometry();
  wireGeo.setAttribute('position', new THREE.BufferAttribute(wirePos, 3).setUsage(THREE.DynamicDrawUsage));
  wireGeo.setDrawRange(0, 0);
  const wireMat = new THREE.LineBasicMaterial({ color: 0x1c1d1f });
  const wires = thinLine(new THREE.LineSegments(wireGeo, wireMat), .03);
  wireGeo.boundingSphere = new THREE.Sphere(); // 재배치 때 반경 구로 직접 갱신(정점 순회 없음)
  scene.add(wires);
  warm(wires); // 전선 지오메트리도 생성 직후 첫 렌더에 GPU로(그리기 범위 0)
  let wireN = 0;
  const props = createStreetProps({
    ...o, geometry: buildPoleGeometry(), morph: 'tr', alias: 'poles', maxCount, radius: [320, 200], move: 90,
    *compute({ own, roads, bAt, ter }) {
      // 충돌체(0.4m 여유로 안,가장자리, streamer collider.push와 같은 반경),지형,랜드마크,캠퍼스,궁궐 정문
      // Utility lines stop outside the central square and river promenade.
      const isBlocked = (x, z) => !ter(x, z) || park(x, z) || han(x, z) ||
        (Mabs(x + 108084) < 294 && Mabs(z + 161209) < 166) ||
        inLm(x, z, 0.4) ||
        campuses.some(p => pip(x, z, p)) ||
        gates.some(q => Mabs(x - q.x) < 14 && Mabs(z - q.z) < 6) ||
        bAt(x, z).some(b => x > b.x0 - 0.4 && x < b.x1 + 0.4 && z > b.z0 - 0.4 && z < b.z1 + 0.4 && (pip(x, z, b.pts) || edge(x, z, b.pts)));
      return yield* addWires(yield* placePolesSteps({ roads: own, index: roads, heightAt, isBlocked }), bAt);
    },
    onRebuild(placed, x, z, radius) { // 이번 반경에 둘 다 놓인 쌍만 전선 복사
      const on = new Set(placed);
      wireN = 0;
      for (const p of placed) if (p.wire && on.has(p.prev) && wireN < 600) wirePos.set(p.wire, wireN++ * 360);
      let end = wireN * 360;
      if (drop) for (const p of placed) if (end < 600 * 432 - 72) { wirePos.set(p.drop || drop(p), end); end += 72; }
      wireGeo.setDrawRange(0, end / 3);
      if (end) { // 0개면 갱신 범위를 쌓지 않음(리뷰 nit 1: 숨긴 객체라 렌더러가 범위를 비우지 않음)
        wireGeo.attributes.position.addUpdateRange?.(0, end);
        wireGeo.attributes.position.needsUpdate = true;
      }
      wireGeo.boundingSphere.center.set(x, heightAt(x, z), z); wireGeo.boundingSphere.radius = radius + 60;
      wires.visible = end > 0 || !wires.frustumCulled;
    },
    onDispose() { scene.remove(wires); wireGeo.dispose(); wireMat.dispose(); wireN = 0; },
  });

  dressRoad(scene, props.mesh, 'pole');
  // 읽는 곳 없던 props.wires 노출 제거
  return Object.defineProperty(props, 'wireCount', { get: () => wireN }); // 전선 쌍 수(쌍당 10가닥)
}
