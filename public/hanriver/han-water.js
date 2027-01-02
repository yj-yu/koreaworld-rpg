// 한강 선착장(부잔교, 연결 다리, 계류 말뚝)과 한강버스, 유람선 운항 (Vite 번들 밖 모듈, src/lazy-entry.js가 URL로 부른다)
// 데이터: public/data/hangang-water.json (scripts/build-hangang-water.mjs, Overture base/infrastructure ferry_terminal, OSM ODbL)
//   한강버스 선착장 건물은 ./pier-houses.js, 유람선 선착장 건물은 청크 건물이다. 이 모듈은 부잔교, 물가까지 이어지는 연결 다리, 계류 말뚝을 그린다.
//   부잔교 크기, 연결 다리, 배 모양은 한강 선착장과 쌍동선의 일반형 추정이며 선착장별 실측이 아니다. 위치와 방향만 실제 데이터.
// 배: 한강버스 8척은 공식 시간표대로 서부선(마곡, 여의도)과 동부선(여의도, 잠실)을 오가고, 유람선 2척은 여의도에서 반포대교 앞까지 30분마다 떠난다(./boat-routes.js). 가까운 유람선과 한강버스는 안에 들어갈 수 있다(./cruiser-aboard.js, ./bus-aboard.js).
// 한강공원 야외수영장: public/data/hangang-pools.json (scripts/build-hangang-pools.mjs, OSM 수영장 면, 데크 높이는 둘레 지형), 물면과 테두리. 물 색,테두리 폭은 추정.
// Draw call: 선착장 1, 한강버스 2(가까운 배, 먼 배), 유람선 1 (인스턴스)과 가까울 때 유리 1, 한강버스 객실 1과 유리 1(60 m 안), 선착장 발판과 차단봉 1(170 m 안), 수영장 물 1, 수영장 테두리 1, 지역 항구 어선 3, 여객선 3(port-boats.js, 디테일형, 일반형, 원거리형, 보일 때만), 농기계 1(traffic-ext/farm-vehicles.js, 농촌에서만), 항만 야드 장비 1과 컨테이너 더미 1(traffic-ext/harbour-yards.js, 야드 2 km 안에서만), 주유소 앞마당 1(traffic-ext/fuel-stations.js, 지방 주유소 근처에서만), OSM 주유소 더,전기차 충전 칸 1(같은 파일 createOsmFuelStations, 근처에서만), 차도선 1과 차 1(traffic-ext/ferries.js, 항로 3.5 km 안에서만), 한강 호안 1과 물억새 1, 버드나무 1(banks.js, 물가 760 m 안에서만, 식물은 자연형 호안에서만)
import { riverBus, riverCruiser } from '../traffic-ext/boat-models.js';
import { boatGeo, boatMaterial, fineOn, kit, litAt } from '../traffic-ext/boat-geometry.js';
import { SHAPES, solidsOf } from '../traffic-ext/moving-solids.js';
import { wear } from '../traffic-ext/vehicle-wear.js';
import { addKit, buildHouse, pierHouse } from './pier-houses.js';
import { createPack, NEAR, REACH } from './river-pack.js';
import { createFleetMesh } from './fleet-mesh.js';
import { buildPlatforms, placed, platforms } from './bus-platforms.js';
import { viewRuns } from '../lib/view-runs.js';
import { jointHalfWidth, joints, poolFull } from './pool-season.js';
import { berth, boatAt, createFleet, KIND, links, routes, STEEP } from './boat-routes.js';
const { hypot, sin, atan2, min, max } = Math;

// The diagonal band covers the 77 groups and their 615 m sightline.
// The ship is visible from 1,170 m and stays within 284 m of its centre.
// Leave 200 m beyond either boundary to avoid churn at a river crossing.
export function nearYeouido(x, z, pad = 0) {
  if (Math.abs(z - 4500) > 1850 + pad || x < -6850 - pad || x > -1960 + pad) return false;
  if (x <= -2150 + pad && Math.abs(x - z + 9250) <= 2540 + 1.42 * pad) return true;
  return (x + 3460) ** 2 + (z - 4330) ** 2 <= (1500 + pad) ** 2;
}

export function createYeouidoVisit({ THREE, scene, getMeter }, load = () => import('./yeouido.js')) {
  let visit, park, stages, result, waiting = false, closed = false, retry = 0;
  function leave() {
    visit = result = null;
    waiting = false;
    retry = 0;
    stages?.return();
    stages = null;
    park?.dispose();
    park = null;
  }
  function fail(error) {
    leave();
    retry = 5;
    console.warn('[han-water] Yeouido', error);
  }
  async function attach() {
    const token = visit = {};
    try {
      const mod = await load();
      if (visit === token) stages = mod.prepareYeouido(THREE, scene, getMeter, true);
    } catch (e) {
      if (visit === token) fail(e);
    }
  }
  async function receive(promise, token) {
    waiting = true;
    try {
      const data = await promise;
      if (visit === token) {
        result = data;
        waiting = false;
      }
    } catch (e) {
      if (visit === token) fail(e);
    }
  }
  function build() {
    try {
      const start = performance.now();
      do {
        const step = stages.next(result);
        result = null;
        if (step.done) {
          stages = null;
          park = step.value;
          return;
        }
        if (step.value) {
          receive(step.value, visit);
          return;
        }
      } while (performance.now() - start < 2);
    } catch (e) { fail(e); }
  }
  return {
    get ride() { return park?.ride; },
    update(dt, P) {
      if (!P || closed) return;
      const pad = visit ? 200 : 0;
      if (!nearYeouido(P.x, P.z, pad)) {
        if (!park?.ride.area) {
          if (visit || retry) leave();
          return;
        }
      }
      if (stages && !waiting) build();
      if (park) park.update(dt, P);
      else if (retry > 0) retry -= dt;
      else if (!visit) attach();
    },
    dispose() { closed = true; leave(); },
  };
}

// North and south limits of han-bank.bin per kilometre of easting, in
// hundreds of metres. Include the whole strip (760 m) and room to load it.
// tests/han-banks.mjs checks the approach from each side of every station.
const waterline = [
  -22,-3,-50,-17,-50,-29,-54,-32,-46,-22,-34,-15,-31,-10,-22,-3,-14,5,-8,14,
  1,20,7,28,15,36,24,36,25,41,28,52,35,58,49,64,53,68,56,68,
  49,66,40,59,27,49,27,38,29,41,33,46,36,53,42,54,41,54,30,53,
  9,46,-3,30,-9,7,-10,0,-16,-1,-21,-7,-27,-13,-29,-16,-20,-19,
];
export function nearWaterline(x, z, pad = 0) {
  const r = 1060 + pad;
  const first = max(0, Math.floor((x - r) / 1000) + 19);
  const last = min(waterline.length / 2 - 1, Math.floor((x + r) / 1000) + 19);
  for (let i = first * 2; i <= last * 2; i += 2)
    if (z >= waterline[i] * 100 - r && z <= waterline[i + 1] * 100 + r) return true;
  return false;
}

// Share the boat update. A camera jump or subway ride cancels a pending
// visit before its module or the bank survey can add anything to the scene.
export function createBankVisit(options, load = () => import('./banks.js')) {
  let visit, bank, closed = false, retry = 0;
  function leave() {
    visit = null;
    bank?.dispose();
    bank = null;
  }
  function enter() {
    const token = visit = {};
    load().then(mod => {
      if (token === visit) bank = mod.createHanBanks(options);
    }).catch(error => {
      if (token !== visit) return;
      leave(); retry = 8;
      console.warn('[han-water] banks', error);
    });
  }
  return {
    update(dt, P) {
      if (closed) return;
      const g = globalThis.__game, eye = g?.camera?.position || P;
      if (g?.st?.metro || !nearWaterline(eye.x, eye.z, visit ? 220 : 0)) {
        if (visit) leave();
        return;
      }
      if (bank?.failed) { leave(); retry = 8; }
      if (bank) bank.update(dt, P);
      else if (retry > 0) retry -= dt;
      else if (!visit) enter();
    },
    below: leave,
    dispose() { closed = true; leave(); },
  };
}

// 정점색 지오메트리 모음
const mk = () => ({ p: [], n: [], c: [], i: [] });
const quad = (G, a, b, c, d, col) => {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  const o = G.p.length / 3;
  for (const v of [a, b, c, d]) { G.p.push(v[0], v[1], v[2]); G.n.push(nx, ny, nz); G.c.push(col[0], col[1], col[2]); }
  G.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
};
const linear = (THREE, h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

// Keep the actual rim, painted floor and water footprint together. The caller owns the meshes.
export const poolWater = { color: 0x2fa6d8, roughness: 0.08, metalness: 0.1, emissive: 0x0a3550, emissiveIntensity: 0.35 };
export function poolGeometry(THREE, pools, pack, full = poolFull) {
  const lin = h => linear(THREE, h);
  // 단순 귀 자르기 삼각분할 (볼록,오목 단순 다각형, 꼭짓점 수십 개)
  const earcut = P => {
    const n = P.length, idx = [...Array(n).keys()], out = [];
    let a2 = 0; for (let i = 0, j = n - 1; i < n; j = i++) a2 += P[j][0] * P[i][1] - P[i][0] * P[j][1];
    const s = a2 > 0 ? 1 : -1, cr = (a, b, c) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * s;
    const inT = (p, a, b, c) => cr(a, b, p) >= 0 && cr(b, c, p) >= 0 && cr(c, a, p) >= 0;
    let guard = 0;
    while (idx.length > 3 && guard++ < 5000) {
      let cut = false;
      for (let k = 0; k < idx.length; k++) {
        const i0 = idx[(k + idx.length - 1) % idx.length], i1 = idx[k], i2 = idx[(k + 1) % idx.length], A = P[i0], B = P[i1], C = P[i2];
        if (cr(A, B, C) <= 1e-9) continue;
        if (idx.some(j => j !== i0 && j !== i1 && j !== i2 && inT(P[j], A, B, C))) continue;
        out.push(i0, i1, i2); idx.splice(k, 1); cut = true; break;
      }
      if (!cut) break;
    }
    if (idx.length === 3) out.push(...idx);
    return out;
  };
  const W = { p: [], i: [] }, rim = lin(0xd9dcd6), rimSide = lin(0xa9aca6), tile = lin(0x5fb7d4), dry = lin(0x8fb0b8), joint = lin(0x73929b);
  const waters = [], filled = [];
  for (const { p, y, id } of pools) {
    // 물면: 데크보다 0.06 m 위(지형 위에 얹음), 테두리: 바깥으로 0.8 m, 0.2 m 높이
    const R = mk(), P = p.map(([x, z]) => [x, z]), wet = full(id), F = wet ? W : R, o = F.p.length / 3;
    for (const [x, z] of P) { F.p.push(x, y + 0.06, z); if (!wet) { R.n.push(0, 1, 0); R.c.push(...dry); } }
    const T = earcut(P); for (let k = 0; k < T.length; k += 3) { // the empty floor is seen from above only, turn it up
      const [A, B, C] = [P[T[k]], P[T[k + 1]], P[T[k + 2]]], up = (B[1] - A[1]) * (C[0] - A[0]) > (B[0] - A[0]) * (C[1] - A[1]);
      F.i.push(o + T[k], o + T[k + (up ? 1 : 2)], o + T[k + (up ? 2 : 1)]);
    }
    let a2 = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a2 += P[j][0] * P[i][1] - P[i][0] * P[j][1];
    const sg = a2 > 0 ? -1 : 1;
    // the rim turns the corners in one piece: its outer edge runs through the mitres O
    const out = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * sg, (b[0] - a[0]) / l * sg]; };
    const O = P.map((p, i) => { const u = out(P.at(i - 1), p), v = out(p, P[(i + 1) % P.length]), k = 0.8 / max(0.4, 1 + u[0] * v[0] + u[1] * v[1]); return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k]; });
    for (let i = 0; i < P.length; i++) {
      const j = (i + 1) % P.length, A = P[i], B = P[j], C = O[i], D = O[j];
      if (hypot(B[0] - A[0], B[1] - A[1]) < 0.05) continue;
      const y0 = y + 0.02, y1 = y + 0.2;
      quad(R, [A[0], y1, A[1]], [C[0], y1, C[1]], [D[0], y1, D[1]], [B[0], y1, B[1]], rim);
      quad(R, [A[0], y0 - 0.6, A[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], [B[0], y0 - 0.6, B[1]], tile);
      quad(R, [C[0], y1, C[1]], [C[0], y0 - 0.3, C[1]], [D[0], y0 - 0.3, D[1]], [D[0], y1, D[1]], rimSide);
    }
    pack.add({ x: P[0][0], z: P[0][1], reach: 1500, G: { ...R, s: R.p.flatMap((_, k) => k % 3 ? [] : [.85, 0]) } }); // the rims go with the piers, no draw of their own
    if (wet) { filled.push(id); waters.push([W.p.length, W.i.length]); continue; }
    const J = mk(); for (const [a, b] of joints(P)) { const l = hypot(b[0] - a[0], b[1] - a[1]), u = (b[1] - a[1]) / l * jointHalfWidth, v = (b[0] - a[0]) / l * jointHalfWidth, at = (q, k) => [q[0] + u * k, y + .07, q[1] - v * k]; quad(J, at(a, 1), at(a, -1), at(b, -1), at(b, 1), joint); }
    if (J.p.length) pack.add({ x: P[0][0], z: P[0][1], reach: 140, G: { ...J, s: J.p.flatMap((_, k) => k % 3 ? [] : [.9, 0]) } });
  }
  return { W, waters, filled };
}

export function createHanWater({ THREE, scene, assetUrl, getMeter }) {
  const plaza = createYeouidoVisit({ THREE, scene, getMeter });
  const api = {
    piers: [], boats: [],
    get ride() { return plaza.ride; },
    update(dt, P, tod) {
      pack.update(P);
      if (pierMat) pierMat.userData.lit.value = litAt(tod);
      hanUpdate(dt, P, tod);
      for (const x of extra) x.update(dt, P, tod);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      api.update = () => {};
      if (retries) for (const timer of retries) clearTimeout(timer);
      retries = null;
      if (host?.hanWater === api) delete host.hanWater;
      hanDispose();
      pack.dispose();
      pierMat?.dispose();
      hanUpdate = hanDispose = () => {};
      // Pools can arrive before the piers, or without a navigable route.
      for (const m of fixtures) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }
      fixtures.length = 0;
      api.pools = null;
      api.boats = [];
      for (const x of extra) x.dispose();
      extra.length = 0;
    }
  };
  let disposed = false, hanUpdate = () => {}, hanDispose = () => {};
  // the piers and the floating buildings share one mesh (./river-pack.js)
  let pierMat; const pack = createPack({ THREE, scene, material: () => { if (!pierMat) { pierMat = boatMaterial(THREE); pierMat.side = THREE.DoubleSide; } return pierMat; }, name: 'hangang-piers', shade: () => fineOn(scene) });
  const extra = [plaza, createBankVisit({ THREE, scene, assetUrl })];
  let retries;
  // A failed module URL can stay failed in the browser's module map.
  // Retry loading once, never a factory that may already have added meshes.
  function attach(url, factory) {
    const start = m => { if (!disposed) extra.push(m[factory]({ THREE, scene, assetUrl, pack })); };
    const warn = error => { if (!disposed) console.warn('[han-water]', url, error); };
    import(url).then(start, () => {
      if (disposed) return;
      const timer = setTimeout(() => {
        retries?.delete(timer);
        if (!disposed) import(url + '?retry=1').then(start).catch(warn);
      }, 5000);
      (retries ??= new Set()).add(timer);
    }).catch(warn);
  }
  api.below = () => { for (const x of extra) x.below?.(); };
  // 거리에서 먼 한강 물, 다리, 선착장, 배 숨기기(public/hanriver/han-far.js, Draw call 절약)와 지역 항구 어선,여객선(public/hanriver/port-boats.js): 같은 갱신 고리를 쓴다(번들 밖, src/main.js가 R.hw.update를 부른다)
  // 농촌 농기계(public/traffic-ext/farm-vehicles.js), 지방 주유소 앞마당(public/traffic-ext/fuel-stations.js, 간판 묶음 + OSM 묶음)도 같은 고리
  // 부산 신항, 광양항 컨테이너 야드 장비와 더미(public/traffic-ext/harbour-yards.js, V33)도 같은 고리
  // 목포, 여수, 통영 차도선(public/traffic-ext/ferries.js: 시간표대로 섬 선착장을 오가는 작은 카페리와 부두 차 줄)도 같은 고리
  // 초대형 크루즈선(public/traffic-ext/cruise-ship.js: 안까지 걸어 다니는 347 m 배 한 척)도 같은 고리
  // 물에 뜬 건물(./float-houses.js: 수상 식당, 마리나, 구조대, 유람선 터미널)도 같은 고리
  // 한강공원 매점, 화장실, 안내센터, 그늘막(./park-houses.js)도 같은 고리
  // 석촌호수 매직아일랜드의 움직이는 놀이기구(public/rides)도 같은 고리
  for (const [u, f] of [['./han-far.js', 'createHanFar'], ['./port-boats.js', 'createPortBoats'], ['../traffic-ext/farm-vehicles.js', 'createFarmVehicles'], ['../traffic-ext/fuel-stations.js', 'createFuelStations'], ['../traffic-ext/fuel-stations.js', 'createOsmFuelStations'], ['../traffic-ext/harbour-yards.js', 'createHarbourYards'], ['../traffic-ext/ferries.js', 'createFerries'],  ['./float-houses.js', 'createFloatHouses'], ['./park-houses.js', 'createParkHouses'], ['../traffic-ext/cruise-ship.js', 'createCruiseShip'], ['../rides/index.js', 'createRides']])
    attach(u, f);
  const host = globalThis.__game;
  if (host) host.hanWater = api;
  Promise.all([fetch(assetUrl('data/hangang-water.json')), fetch(assetUrl('data/hangang-lanes.json'))].map(q => q.then(r => r.json()))).then(([d, nav]) => { if (!disposed) build(d, nav); }).catch(e => console.warn('[han-water]', e));
  fetch(assetUrl('data/hangang-pools.json')).then(r => r.json()).then(d => { if (!disposed) buildPools(d.pools); }).catch(e => console.warn('[han-water] pools', e));
  const fixtures = [];
  // One draw per material for the entire river. The combined sphere
  // includes land between sites, so bound the real parts independently.
  function place(mesh, ends) {
    const renderer = host?.renderer;
    if (ends.length && renderer?.isWebGLRenderer && renderer.extensions?.has?.('WEBGL_multi_draw')) {
      const pos = mesh.geometry.attributes.position.array, cuts = [], box = new THREE.Box3();
      let start = 0, first = 0;
      for (const [end, last] of ends) {
        if (last > first) {
          box.setFromArray(pos.subarray(start, end));
          cuts.push(box.min.x, box.min.y, box.min.z, first, box.max.x, box.max.y, box.max.z, last - first);
        }
        start = end; first = last;
      }
      if (cuts.length) viewRuns(THREE, mesh, new Float32Array(cuts), true);
    }
    fixtures.push(mesh);
    scene.add(mesh);
  }

  function buildPools(pools) {
    if (!pools?.length) return;
    const { W, waters, filled } = poolGeometry(THREE, pools, pack);
    api.pools = { count: pools.length, full: waters.length, filled, water: null };
    if (!waters.length) return; // out of season: no water to draw
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(W.p, 3));
    wg.setAttribute('normal', new THREE.Float32BufferAttribute(W.p.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
    wg.setIndex(W.i); wg.computeBoundingSphere();
    const wMat = new THREE.MeshStandardMaterial({ ...poolWater, side: THREE.DoubleSide });
    const wm = new THREE.Mesh(wg, wMat);
    wm.name = 'hangang-pools-water';
    place(wm, waters);
    api.pools.water = wm;
  }

  // 회전 상자: 중심 (x, z), 축 (ux, uz), 반길이 a, 반폭 b, y0..y1. 위,옆 면 (바닥 없음)
  const obox = (G, x, z, ux, uz, a, b, y0, y1, col, side = col) => {
    const P = (s, t, y) => [x + ux * s - uz * t, y, z + uz * s + ux * t];
    const c = [[-a, -b], [a, -b], [a, b], [-a, b]];
    quad(G, P(c[0][0], c[0][1], y1), P(c[3][0], c[3][1], y1), P(c[2][0], c[2][1], y1), P(c[1][0], c[1][1], y1), col);
    for (let k = 0; k < 4; k++) { const [s0, t0] = c[k], [s1, t1] = c[(k + 1) % 4]; quad(G, P(s0, t0, y0), P(s1, t1, y0), P(s1, t1, y1), P(s0, t0, y1), side); }
  };
  // 두 점 사이 막대 (상자 단면 w x h)
  let axis = [1, 0]; // 곧게 선 막대의 단면 방향 (선착장 축)
  const bar = (G, A, B, w, h, col) => {
    if (G.near && max(w, h) <= .1) G = G.near; // rails: seen from near only
    const dx = B[0] - A[0], dz = B[2] - A[2], L = hypot(dx, dz);
    if (L < 1e-6) { obox(G, A[0], A[2], axis[0], axis[1], w / 2, h / 2, A[1], B[1], col); return; }
    const ux = dx / L, uz = dz / L;
    const nx = -uz * w / 2, nz = ux * w / 2, hh = h / 2;
    const v = (P, s, t) => [P[0] + nx * s, P[1] + hh * t, P[2] + nz * s];
    quad(G, v(A, -1, 1), v(A, 1, 1), v(B, 1, 1), v(B, -1, 1), col);
    quad(G, v(A, 1, -1), v(A, -1, -1), v(B, -1, -1), v(B, 1, -1), col);
    quad(G, v(A, 1, 1), v(A, 1, -1), v(B, 1, -1), v(B, 1, 1), col);
    quad(G, v(A, -1, -1), v(A, -1, 1), v(B, -1, 1), v(B, -1, -1), col);
  };
  const lin = h => linear(THREE, h);

  function build(d, nav) {
    const WY = d.waterY || 3.55, top = WY + 0.75;
    const DECK = lin(0xb9b4a8), SIDE = lin(0x2d3b4c), RAIL = lin(0xdfe3e6), PILE = lin(0x3c4148), BAND = lin(0xe0b72a), RUB = lin(0x1d2329), GW = lin(0x8c9298);
    const R = routes(d, nav), moor = R.cruise && boatAt(R.cruise, 0, {}), door = SHAPES.riverCruiser.doors[0]; // 유람선은 늘 같은 자리, 같은 방향으로 댄다
    const pierShape = (no, p, first) => { // first: also enter it in api.piers
      const G = { ...mk(), s: [], near: { ...mk(), s: [] } };
      const [cx, cz] = p.c, [ux, uz] = p.u, a = p.hl + 2.5, b = p.hw + 2.5;
      axis = p.u;
      obox(G, cx, cz, ux, uz, a, b, WY - 0.6, top, DECK, SIDE);              // 부잔교
      obox(G, cx, cz, ux, uz, a + 0.25, b + 0.25, top - 0.55, top - 0.25, RUB); // 방현재(고무 띠)
      const P = (s, t, y) => [cx + ux * s - uz * t, y, cz + uz * s + ux * t];
      // 연결 다리: 지도에 있는 자리(p.ways)에 놓는다. 둔치가 높으면 완만한 경사로와 계단이다 (높이, 폭, 계단은 추정)
      const L = links(p, a, b, top), gs = L.map(l => [l.es, l.et]), hw = 1.3;
      for (const l of L) {
        const at = (d, t, y) => [l.x + l.fx * d - l.fz * t, y, l.z + l.fz * d + l.fx * t]; let foot = 0;
        for (let k = 1; k < l.q.length; k++) {
          const [d0, y0] = l.q[k - 1], [d1, y1] = l.q[k], D = d1 - d0, Y = d => y0 + (y1 - y0) * (d - d0) / D;
          if (Math.abs(y1 - y0) / D > STEEP) { const n = Math.ceil(Math.abs(y1 - y0) / 0.17); for (let j = 0; j < n; j++) { const c = at(d0 + D * (j + 0.5) / n, 0, 0), y = y0 + (y1 - y0) * (j + (y1 > y0 ? 1 : 0)) / n; obox(G, c[0], c[2], l.fx, l.fz, D / n / 2 + 0.015, hw, y - 0.09, y, GW, PILE); } }
          else { quad(G, at(d0, -hw, y0), at(d0, hw, y0), at(d1, hw, y1), at(d1, -hw, y1), GW); quad(G, at(d0, hw, y0 - 0.4), at(d0, -hw, y0 - 0.4), at(d1, -hw, y1 - 0.4), at(d1, hw, y1 - 0.4), PILE); }
          const n = max(1, Math.round(D / 2));
          for (const t of [-hw, hw]) {
            bar(G, at(d0, t, y0 - 0.2), at(d1, t, y1 - 0.2), 0.18, 0.4, PILE);      // 옆 보
            bar(G, at(d0, t, y0 + 1.1), at(d1, t, y1 + 1.1), 0.08, 0.08, RAIL);     // 손잡이
            for (let j = k > 1 ? 1 : 0; j <= n; j++) { const d = d0 + D * j / n; bar(G, at(d, t, Y(d) + 0.05), at(d, t, Y(d) + 1.1), 0.06, 0.06, RAIL); }
          }
          // 받침 기둥: 6 m마다 물이나 땅속까지
          for (; foot + 6 < d1 && foot + 6 < l.L - 2;) { foot += 6; for (const t of [-0.9, 0.9]) bar(G, at(foot, t, WY - 1.5), at(foot, t, Y(max(d0, foot)) - 0.35), 0.28, 0.28, PILE); }
        }
      }
      // 유람선 문 앞 [s, t]: 강 쪽 난간을 문보다 0.6 m 넓게 비운다. 발판과 안내판은 다른 모듈이 api.piers[i].gate를 보고 놓는다
      const riverT = p.shore ? -Math.sign(-(p.shore[0] - cx) * uz + (p.shore[1] - cz) * ux || 1) : 1;
      const gate = moor && moor.pier === no ? { s: door.z * Math.sign(Math.cos(moor.h) * ux + Math.sin(moor.h) * uz), t: riverT * b, w: door.w + 0.6 } : null;
      const decks = p.kind === 'bus' ? platforms(p, no, R.bus, riverT) : null; if (decks) addKit(G.near, p, buildPlatforms(decks), riverT, top); // 승선대: 한강버스 문 앞
      const gaps = [...(gate ? [gate] : []), ...(decks || []).flatMap(o => o.doors.map(x => ({ s: x * riverT, t: riverT * b, w: 2.1 })))];
      // 난간: 둘레 2 m 간격 기둥 + 손잡이, 연결 다리 자리 3 m와 유람선 문 앞은 비움
      const ring = [[-a, -b], [a, -b], [a, b], [-a, b]];
      for (let k = 0; k < 4; k++) {
        const [s0, t0] = ring[k], [s1, t1] = ring[(k + 1) % 4], L = hypot(s1 - s0, t1 - t0), n = max(1, Math.round(L / 2));
        const open = gs.map(g => { const ds = s1 - s0, dt = t1 - t0, q = ((g[0] - s0) * ds + (g[1] - t0) * dt) / (L * L); return q >= 0 && q <= 1 && hypot(s0 + ds * q - g[0], t0 + dt * q - g[1]) < 0.5 ? q : -9; });
        const ways = t0 === t1 && t0 === riverT * b && gaps.length ? gaps.map(g => [-g.w / 2, g.w / 2].map(w => (g.s + w - s0) / (s1 - s0)).sort((x, y) => x - y)) : null;
        let prev = null;
        for (const [q, c] of ways ? [...Array.from({ length: n + 1 }, (_, j) => [j / n]).filter(([q]) => ways.every(w => q < w[0] - 0.4 / L || q > w[1] + 0.4 / L)), ...ways.flatMap(w => [[w[0]], [w[1], 1]])].sort((x, y) => x[0] - y[0]) : Array.from({ length: n + 1 }, (_, j) => [j / n])) {
          const s = s0 + (s1 - s0) * q, t = t0 + (t1 - t0) * q, cut = open.some(o => Math.abs(q - o) * L < 1.6);
          const B0 = P(s * 0.995, t * 0.995, top), B1 = P(s * 0.995, t * 0.995, top + 1.1);
          if (!cut) bar(G, B0, B1, 0.07, 0.07, RAIL);
          if (prev && !cut && !prev.cut && !c) bar(G, prev.B1, B1, 0.07, 0.07, RAIL);
          prev = { B1, cut };
        }
      }
      const house = pierHouse(p, b); if (house) { const thin = kit(0); addKit(G, p, buildHouse(house, thin), riverT, top); addKit(G.near, p, thin, riverT, top); }
      // 계류 말뚝: 강 쪽 두 귀퉁이와 강 쪽 가운데
      for (const s of p.kind === 'cruise' ? [-a + 1.2, a - 1.2] : [-a + 1.2, 0, a - 1.2]) { // 유람선 자리는 배가 닿는 가운데를 비운다
        const Q = P(s, riverT * (b + 0.9), 0);
        bar(G, [Q[0], WY - 1.5, Q[2]], [Q[0], top + 3.2, Q[2]], 0.75, 0.75, PILE);
        bar(G, [Q[0], top + 2.6, Q[2]], [Q[0], top + 3.25, Q[2]], 0.8, 0.8, BAND);
      }
      if (first) { const q = berth(p, KIND[p.kind].half).at; api.piers.push({ name: p.name, kind: p.kind, x: cx, z: cz, dock: [q[0], WY, q[1]], yaw: atan2(-uz, ux), top, hl: a, hw: b, side: riverT, house, ux, uz, gaps, decks: decks && placed(decks, p, riverT), platforms: decks, gate: gate && { ...gate, at: P(gate.s, gate.t, top) } }); }
      for (const q of [G, G.near]) while (q.s.length < q.p.length / 3 * 2) q.s.push(0.85, 0);
      return G;
    };
    for (const [no, p] of d.piers.entries()) { pierShape(no, p, true); for (const [reach, near] of [[REACH], [NEAR, true]]) pack.add({ x: p.c[0], z: p.c[1], reach, make: () => { const G = pierShape(no, p); return near ? G.near : G; } }); }
    // ── 배 (로컬 +x = 앞, y = 0 수면): 모양은 ../traffic-ext/boat-models.js의 한강버스(쌍동선)와 유람선(홀 두 층과 옥상 갑판) ──
    // 뱃길과 시간표는 ./boat-routes.js(부잔교에 나란히 대고, 옆으로 떨어져 나와, 교각 사이로 지난다), 뱃길 자료는 data/hangang-lanes.json
    const NB = R.bus ? R.bus.boats.length : 0, fleet = NB ? createFleet(R.bus) : null, NC = R.cruise ? 2 : 0, N = NB + NC;
    if (!N) return;
    // 배는 모두 메시 하나로 그린다(./fleet-mesh.js). 배마다 거리에 맞는 모양을 고른다: BOAT_MID m 안이면 일반형, BOAT_NEAR m 안이면 둥근 부분의 면만 줄인 같은 배, 더 멀면 난간과 비품을 뺀 배.
    // 화질이 중간 이상이면 BOAT_FINE m 안에서 가장 가까운 한 척은 디테일형(객실이 보이는 배가 있으면 그 배만)(../traffic-ext/boat-details.js, 처음 필요할 때 받는다. 받는 동안은 일반형)
    let details = null, asked = false;
    const BOAT_NEAR = 240, BOAT_MID = 25, BOAT_FINE = 45, CABIN = 200, HIDE = 5200, boatMat = boatMaterial(THREE), fleetMesh = createFleetMesh({ THREE, scene, name: 'hangang-boats', count: N,
      shape: (i, l) => (i < NB ? 'b' : 'c') + l, make: (i, l) => (l === 2 ? details[i < NB ? 'riverBus' : 'riverCruiser']() : (i < NB ? riverBus : riverCruiser)(l)) });
    const kinds = [{ n: NB, d: 1e9 }, { n: NC, d: 1e9 }], groups = [['hangang-boats', NB], ['hangang-cruiser', NC]].filter(g => g[1]).map(([name, n]) => ({ name, count: 0, instanceMatrix: { array: new Float32Array(16 * n) } })); // where they are, for wakes and sounds (scene-movers.js)
    // 부딪히고 올라설 수 있는 선체(traffic-ext/moving-solids.js)
    const solids = solidsOf(), bodies = solids ? Array.from({ length: N }, (_, i) => solids.add(SHAPES[i < NB ? 'riverBus' : 'riverCruiser'], i < NB ? 'riverBus' : 'riverCruiser', 'han-' + i)) : [];
    const states = Array.from({ length: N }, (_, i) => ({ kind: i < NB ? 'bus' : 'cruise', x: 0, z: 0, yaw: 0, h: 0, v: 0, pier: -1, left: 0 }));
    const cruisers = states.slice(NB).map((s, j) => ({ i: j, body: bodies[NB + j], s, sailing: 0 }));
    const buses = states.slice(0, NB).map((s, i) => ({ i, body: bodies[i], s, sailing: 0 })), busStates = states.slice(0, NB);
    let aboard = null, asked2 = false, busOn = null, boarding = null, doorsOf = null, asked3 = false, t0 = Date.now() / 1000;
    // 상한 배는 시간표에서 뒤처지고, 가라앉는 배는 그 자리에 선다. 새 배가 오면 다시 제시간이다
    const behind = new Float64Array(N), sank = new Uint8Array(N);
    const lag = (i, step) => { const pace = wear().pace('han-' + i); if (sank[i] && pace) behind[i] = 0; sank[i] = pace ? 0 : 1; return (behind[i] += step * (1 - pace)); };
    hanUpdate = (dt, P, tod) => {
      // 시각표는 실제 시계를 따른다. 화면이 멈췄다 이어지면 조금씩 따라잡고, 배에 탄 사람이 없을 때만 한 번에 맞춘다
      const late = Date.now() / 1000 - t0, was = t0; t0 += Math.abs(late) > 90 && !(P && solids?.under(P, 3)) ? late : dt * (1 + max(-.25, min(.5, late * .02)));
      const g = globalThis.__game, hour = g?.clockH?.() ?? g?.hour; fleet?.step(t0, hour >= 0 ? hour % 24 : null, dt, behind, P, !!(P && solids?.under(P, 3)));
      for (const k of kinds) k.d = 1e9;
      for (let i = 0; i < N; i++) {
        const s = states[i], bus = i < NB, late = lag(i, t0 - was); if (bus) { fleet.at(i, t0, late, s); buses[i].sailing = Math.floor(fleet.time(t0) / 7200); const p = api.piers[s.pier]; if (p) { const dx = p.x - s.x, dz = p.z - s.z; s.land = -(Math.sin(s.h) * -p.uz - Math.cos(s.h) * p.ux) * p.side > 0 ? 1 : -1; s.berth = Math.round((-dx * p.ux - dz * p.uz) / 10); } } else { const r = R.cruise, off = t0 - late + (i - NB) * r.T / NC; boatAt(r, off, s); cruisers[i - NB].sailing = Math.floor(off / r.T) % 1000; } s.yaw = -s.h;
        s.y = WY + 0.05 + sin(t0 % 1e5 * 0.9 + i) * 0.06 * (bus ? 1 : 0.5) - wear().sunk('han-' + i); solids?.move(bodies[i], s.x, s.y, s.z, Math.cos(s.yaw), -sin(s.yaw));
        const k = kinds[bus ? 0 : 1]; if (P) { s.d = hypot(s.x - P.x, s.z - P.z); k.d = min(k.d, s.d); }
      }
      const hi = kinds.some(k => k.n && k.d < BOAT_FINE) && fineOn(scene);
      if (hi && !asked) { asked = true; import('../traffic-ext/boat-details.js').then(m => { details = m; }).catch(e => console.warn('[han-water]', e)); }
      // 가까운 유람선은 방과 계단이 있는 배로 그린다(./cruiser-aboard.js, 처음 가까이 갈 때 받는다)
      if (solids && NC && !asked2 && kinds[1].d < CABIN) { asked2 = true; import('./cruiser-aboard.js').then(m => { if (!disposed) aboard = m.createAboard({ THREE, scene, solids, coarse: SHAPES.riverCruiser, material: boatMat }); }).catch(e => console.warn('[han-water]', e)); }
      // 한강버스: 가까운 배의 객실과 선착장의 발판, 차단봉(./bus-aboard.js)
      if (solids && NB && !asked3 && P && (kinds[0].d < CABIN || api.piers.some(p => p.decks && hypot(p.x - P.x, p.z - P.z) < 220))) { asked3 = true; import('./bus-aboard.js').then(m => { if (disposed) return; doorsOf = m.doorsOf; busOn = m.createAboard({ THREE, scene, solids, coarse: SHAPES.riverBus, material: boatMat, kind: m.kindOf(api.piers) }); api.boarding = boarding = m.createBoarding({ THREE, scene, solids, piers: api.piers, S: busStates }); }).catch(e => console.warn('[han-water]', e)); }
      doorsOf?.(busStates, busOn.on); const ownBus = busOn && (!hi || details) ? busOn.update(buses, P, hi ? open => details.riverBus(open) : undefined) : -1; boarding?.update(dt, P, busOn.on);
      const own = aboard && (!hi || details) ? aboard.update(cruisers, P, hi ? open => details.riverCruiser(open) : undefined) : -1;
      for (const g of groups) g.count = 0;
      let best = -1; if (hi && details && ownBus < 0 && !(own >= 0)) for (let i = 0; i < N; i++) if (i !== (i < NB ? ownBus : NB + own) && states[i].d < (best < 0 ? BOAT_FINE : states[best].d)) best = i;
      for (let i = 0; i < N; i++) {
        const s = states[i], bus = i < NB, gone = i === (bus ? ownBus : NB + own) && (bus ? ownBus : own) >= 0 || s.d > HIDE && !(P?.y > 200);
        fleetMesh.set(i, gone ? -1 : i === best ? 2 : s.d < BOAT_MID ? 0 : s.d < BOAT_NEAR ? 3 : 1, s.x, s.y, s.z, s.yaw); if (gone) continue;
        const g = groups[bus ? 0 : groups.length - 1]; const m = g.instanceMatrix.array, o = 16 * g.count++; m[o + 12] = s.x; m[o + 13] = s.y; m[o + 14] = s.z;
      }
      fleetMesh.update(litAt(tod));
      boatMat.userData.lit.value = litAt(tod);
    };
    // time(): 한강버스 시간표의 지금 시각(하루의 초).  state(i): 배 i의 { kind, x, z, yaw, pier: 서 있는 api.piers 번호 또는 -1, left: 떠나기까지 초 }
    api.boats = { count: N, mesh: fleetMesh.mesh, meshes: [fleetMesh.mesh], groups, at: i => [states[i].x, states[i].y ?? WY, states[i].z], state: i => states[i], routes: R, time: () => fleet?.time(t0), get aboard() { return aboard; }, get bus() { return busOn; } };
    hanDispose = () => {
      disposed = true; aboard?.dispose(); busOn?.dispose(); boarding?.dispose(); for (const b of bodies) solids.remove(b);
      fleetMesh.dispose();
      boatMat.dispose();
    };
  }
  return api;
}
