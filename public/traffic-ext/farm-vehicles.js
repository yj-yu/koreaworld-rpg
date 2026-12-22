// 농촌 농기계: 농가 옆에 세운 소형 트랙터와 1톤 트럭, 낮에 c4 길 갓길을 천천히 오가는 트랙터 (Vite 번들 밖 모듈,
// public/hanriver/han-water.js가 port-boats.js와 같이 불러 같은 갱신 고리로 돌린다)
// 데이터: public/data/farm/index.bin, f_{gx}_{gz}.bin (scripts/bake-farm-vehicles.mjs, 16km 칸). 농가와 위치, 길은 추정(estimated), 모양은 일반형.
// Draw call 1: 트랙터와 트럭을 한 기하에 넣고(꼭짓점 aPart 0 트랙터, 1 트럭) 인스턴스 종류(iKind)와 다른 쪽은 꼭짓점 셰이더가 한 점으로 접는다.
// 가까운 차는 정밀 모델(work-models.js)로 바꿔 그리고, 이 기하에서는 접는다(iKind -1). 아래 상자 모양은 먼 거리와 받는 동안 쓴다.
// 지형 타일이 받아진 곳(streamer.hasTerrainAt)만, 세운 차는 350 m 안 가까운 64대, 움직이는 트랙터는 낮에만 900 m 안 8대(3.3 m/s, 끝에서 15초 쉼).
import { lunarPhase } from '../lib/kr-holidays.js';
import { iba, box as bodyBox, makeWheel } from './vehicle-geometry.js';
import { workDetail } from './work-models.js';
const { hypot, sin, atan2, floor, min, max, PI } = Math;
// 농사철: 움직이는 트랙터 비율을 달마다(1~12월). 봄 밭갈이와 모내기(4~6월), 가을 수확(9~11월)에 가장 많고 한겨울은 드묾. 비, 눈이
// 오면 밭일을 쉼. 추정 비율(농작업 일정의 일반적인 철, 달별 농기계 운행 자료 없음). __game.month(1~12)로 고정 가능
export const FARM_MONTH = [0.15, 0.15, 0.5, 0.9, 1, 0.8, 0.5, 0.5, 0.8, 1, 0.8, 0.3];
// 폭염: 농림축산식품부 행동요령 '가장 무더운 낮 시간대(12시~17시)에는 농작업을 자제'. 실황 기온(게임 시각 값)이 폭염 기준 33도 이상이고
// 12~17시면 트랙터가 서 있음
export const FARM_HEAT = { c: 33, h: [12, 17] };
// 겨울(12~2월)에도 따뜻한 곳은 월동 채소(무, 양배추, 마늘 밭) 일이 있음: 그 자리 평년 하루 평균 기온 mean이 주어지면 그 달 비율을
//   mean x WINTER_PER_C(최대 WINTER_MAX)까지 올림. 제주 1월(6도) 약 0.45, 부산(3.6도) 약 0.27, 서울(영하)은 그대로 0.15(추정)
export const WINTER_PER_C = .075, WINTER_MAX = .6;
// 명절: 설, 추석 연휴 앞뒤 날(lunarPhase 1)은 차례 준비와 귀성으로 밭일이 줄고(FARM_HOL[1]), 당일(2)은 차례, 성묘로 쉼(추정, 명절 농작업 자료 없음)
export const FARM_HOL = [1, .6, 0];
export const farmHol = () => FARM_HOL[lunarPhase()] ?? 1;
export function farmWork(mon, mode, h = NaN, t = NaN, mean = NaN) {
  if (mode === 'rain' || mode === 'snow') return 0;
  if (t >= FARM_HEAT.c && h >= FARM_HEAT.h[0] && h < FARM_HEAT.h[1]) return 0;
  const i = ((mon - 1) % 12 + 12) % 12, b = FARM_MONTH[i] ?? 1;
  return (i === 11 || i <= 1) && Number.isFinite(mean) ? max(b, min(WINTER_MAX, mean * WINTER_PER_C)) : b;
}
// 그 자리 평년 하루 평균(weather.normalDays). 달을 고정한 시험(__game.month)에선 쓰지 않음
const normMean = g => { if (g?.month != null) return NaN; const d = g?.weather?.normalDays?.(Date.now(), 1)?.[0]; return d ? (d.lo + d.hi) / 2 : NaN; };
const kstMonth = () => new Date(Date.now() + 9 * 3600e3).getUTCMonth() + 1;
// 경로마다 고정된 몫(ph 0..96 황금비 섞기): 철 비율 f보다 작으면 그 경로 트랙터가 나옴
export const farmPick = ph => (ph * 0.6180339887) % 1;

// Farm vehicles omit the underside.
const box = (G, x, y, z, sx, sy, sz, col, part) => bodyBox(G, x, y, z, sx, sy, sz, col, part, false);
const wheel = makeWheel([0.1, 0.1, 0.11], [0.55, 0.55, 0.5], 12);
// 소형 트랙터(약 3.3 m): 흰 몸체(인스턴스 색이 빨강,주황,파랑,초록으로 칠함), 앞 보닛, 운전석과 안전 프레임 지붕, 큰 뒷바퀴, 작은 앞바퀴. 앞 = +z
function tractor(G) {
  const W = [1, 1, 1], D = [0.16, 0.17, 0.18], S = [0.35, 0.36, 0.38];
  box(G, 0, 0.55, 0.75, 0.75, 0.75, 1.7, W, 0); box(G, 0, 1.3, 1.3, 0.6, 0.06, 0.5, D, 0); box(G, 0, 1.25, 1.55, 0.06, 0.45, 0.06, S, 0);
  box(G, 0, 0.5, -0.55, 1.0, 0.55, 1.2, W, 0); box(G, 0, 1.05, -0.65, 0.5, 0.45, 0.45, D, 0);
  for (const s of [-1, 1]) { box(G, s * 0.72, 0.9, -0.7, 0.42, 0.12, 1.0, W, 0); box(G, s * 0.55, 1.05, -1.05, 0.06, 1.25, 0.06, D, 0); box(G, s * 0.55, 1.05, -0.25, 0.06, 1.25, 0.06, D, 0); }
  box(G, 0, 2.3, -0.65, 1.25, 0.06, 1.05, W, 0); box(G, 0, 0.35, -1.3, 0.5, 0.25, 0.2, S, 0);
  // 보닛 앞 그릴과 전조등 두 개, 뒤 작업등
  box(G, 0, 0.62, 1.61, 0.6, 0.55, 0.04, D, 0); for (const s of [-1, 1]) { box(G, s * 0.25, 1.06, 1.6, 0.16, 0.1, 0.04, [0.95, 0.92, 0.8], 0); box(G, s * 0.5, 2.18, -1.15, 0.12, 0.1, 0.05, [0.95, 0.92, 0.8], 0); }
  for (const s of [-1, 1]) { wheel(G, s * 0.72, -0.75, 0.62, 0.38, 0); wheel(G, s * 0.6, 1.15, 0.36, 0.22, 0); }
}
// 1톤 짐칸 트럭(약 4.7 m): 흰 캡(인스턴스 색), 짙은 앞유리, 낮은 짐칸 옆판과 뒤판, 바퀴 4. 앞 = +z
function truck(G) {
  const W = [1, 1, 1], D = [0.13, 0.15, 0.18], M = [0.8, 0.81, 0.82], S = [0.25, 0.26, 0.27];
  box(G, 0, 0.45, 1.55, 1.7, 1.45, 1.5, W, 1); box(G, 0, 1.2, 2.31, 1.5, 0.6, 0.02, D, 1); for (const s of [-1, 1]) box(G, s * 0.86, 1.2, 1.55, 0.02, 0.5, 0.9, D, 1);
  box(G, 0, 0.35, 0.3, 1.5, 0.25, 4.0, S, 1); box(G, 0, 0.6, -0.75, 1.75, 0.08, 2.85, M, 1);
  for (const s of [-1, 1]) box(G, s * 0.86, 0.68, -0.75, 0.04, 0.38, 2.85, M, 1);
  box(G, 0, 0.68, -2.17, 1.75, 0.38, 0.04, M, 1); box(G, 0, 0.68, 0.67, 1.75, 0.7, 0.05, M, 1);
  // 앞 범퍼, 그릴, 전조등, 뒤 등, 옆 거울
  box(G, 0, 0.32, 2.32, 1.72, 0.2, 0.1, S, 1); box(G, 0, 0.62, 2.31, 0.9, 0.22, 0.03, D, 1);
  for (const s of [-1, 1]) { box(G, s * 0.66, 0.64, 2.31, 0.3, 0.16, 0.03, [0.95, 0.92, 0.8], 1); box(G, s * 0.78, 0.5, -2.2, 0.16, 0.14, 0.03, [0.6, 0.05, 0.04], 1); box(G, s * 0.98, 1.25, 2.1, 0.05, 0.22, 0.14, S, 1); }
  for (const s of [-1, 1]) { wheel(G, s * 0.78, 1.6, 0.33, 0.2, 1); wheel(G, s * 0.78, -1.3, 0.33, 0.2, 1); }
}

export function createFarmVehicles({ THREE, scene, assetUrl }) {
  const api = { tiles: 0, shown: [0, 0, 0], update() {}, dispose() {} };
  let disposed = false, index = null;
  const tiles = new Map();
  fetch(assetUrl('data/farm/index.bin')).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => {
    if (disposed || !b) return; const v = new DataView(b), n = v.getUint16(0, true); index = new Set();
    for (let i = 0; i < n; i++) index.add(v.getInt16(2 + i * 4, true) + ',' + v.getInt16(4 + i * 4, true));
  }).catch(e => console.warn('[farm-vehicles]', e));
  const loadTile = (gx, gz) => {
    const k = gx + ',' + gz; if (tiles.has(k) || !index?.has(k)) return; tiles.set(k, null);
    fetch(assetUrl(`data/farm/f_${gx}_${gz}.bin`)).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => {
      if (disposed || !b) return; const v = new DataView(b); if (v.getUint32(0, true) !== 0x544d5246) return;
      const np = v.getUint16(4, true), nr = v.getUint16(6, true), X0 = gx * 16000, Z0 = gz * 16000, p = new Float32Array(np * 4), routes = [];
      let o = 8;
      for (let i = 0; i < np; i++, o += 6) { p[i * 4] = X0 + v.getUint16(o, true) / 4; p[i * 4 + 1] = Z0 + v.getUint16(o + 2, true) / 4; p[i * 4 + 2] = v.getUint8(o + 4) * PI / 128; p[i * 4 + 3] = v.getUint8(o + 5); }
      for (let r = 0; r < nr; r++) {
        const n = v.getUint16(o, true), P = new Float32Array(n * 2), D = new Float32Array(n), rx = v.getInt32(o + 2, true), rz = v.getInt32(o + 6, true); o += 10;
        for (let i = 0; i < n; i++, o += 4) { P[i * 2] = (rx + v.getUint16(o, true)) / 4; P[i * 2 + 1] = (rz + v.getUint16(o + 2, true)) / 4; if (i) D[i] = D[i - 1] + hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1]); }
        routes.push({ P, D, L: D[n - 1], x: P[0], z: P[1], ph: (r * 37 + gx * 11 + gz * 7) % 97 });
      }
      tiles.set(k, { p, np, routes }); api.tiles = [...tiles.values()].filter(Boolean).length;
    }).catch(() => {});
  };

  const G = { p: [], c: [], k: [] }; tractor(G); truck(G);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3)); geo.setAttribute('aPart', new THREE.Float32BufferAttribute(G.k, 1));
  geo.computeVertexNormals();
  const CAP = 72, kindA = iba(THREE, new Float32Array(CAP), 1);
  geo.setAttribute('iKind', kindA);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.05 });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPart;\nattribute float iKind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nif (abs(aPart - iKind) > .5) transformed = vec3(0.);');
  };
  mat.customProgramCacheKey = () => 'farm-veh-part';
  const mesh = new THREE.InstancedMesh(geo, mat, CAP);
  mesh.name = 'farm-vehicles'; mesh.count = 0; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor = iba(THREE, new Float32Array(CAP * 3).fill(1), 3);
  scene.add(mesh);
  const detail = workDetail({ THREE, scene, assetUrl, kinds: ['tractor', 'truck'], dist: 110, cap: 12 });
  // 트랙터 빨강, 주황, 파랑, 초록 / 트럭 흰색 둘, 옅은 회색, 파랑 (선형 색)
  const COL = [[[0.6, 0.06, 0.04], [0.85, 0.3, 0.03], [0.08, 0.2, 0.55], [0.1, 0.38, 0.12]], [[0.9, 0.9, 0.9], [0.9, 0.9, 0.9], [0.62, 0.64, 0.66], [0.12, 0.25, 0.6]]];
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
  let parked = [], movers = [], t0 = 0, lx = NaN, lz = NaN, tSel = 0;
  const ground = (x, z) => { const Gm = globalThis.__game; return Gm?.streamer?.hasTerrainAt?.(x, z) && Gm.heightAt ? Gm.heightAt(x, z) : null; };
  // 길 위 위치: 갔다가(쉼 15초) 돌아옴, [x, z, 방향]
  const along = (r, t) => {
    const run = r.L / 3.3, cyc = 2 * (run + 15); let u = (t + r.ph * 7) % cyc, back = false;
    if (u < run) u = u * 3.3; else if (u < run + 15) u = r.L; else if (u < 2 * run + 15) { u = r.L - (u - run - 15) * 3.3; back = true; } else { u = 0; back = true; }
    let i = 1; while (i < r.D.length - 1 && r.D[i] < u) i++;
    const a = (u - r.D[i - 1]) / ((r.D[i] - r.D[i - 1]) || 1), P = r.P, dx = P[i * 2] - P[i * 2 - 2], dz = P[i * 2 + 1] - P[i * 2 - 1];
    return [P[i * 2 - 2] + dx * a, P[i * 2 - 1] + dz * a, atan2(dx, dz) + (back ? PI : 0)];
  };
  api.update = (dt, P, tod) => {
    if (!index || !P) return;
    t0 += dt; tSel -= dt;
    if (tSel <= 0 || hypot(P.x - lx, P.z - lz) > 30) {
      tSel = 0.7; lx = P.x; lz = P.z;
      for (let a = floor((P.x - 1000) / 16000); a <= floor((P.x + 1000) / 16000); a++) for (let b = floor((P.z - 1000) / 16000); b <= floor((P.z + 1000) / 16000); b++) loadTile(a, b);
      if (tiles.size > 9) for (const k of tiles.keys()) { const [a, b] = k.split(',').map(Number); if (tiles.size > 9 && hypot((a + 0.5) * 16000 - P.x, (b + 0.5) * 16000 - P.z) > 24000) tiles.delete(k); }
      const cand = [], mc = [];
      for (const T of tiles.values()) if (T) {
        for (let i = 0; i < T.np; i++) { const x = T.p[i * 4], z = T.p[i * 4 + 1], d = hypot(x - P.x, z - P.z); if (d < 350) cand.push([d, x, z, T.p[i * 4 + 2], T.p[i * 4 + 3], i]); }
        for (const r of T.routes) { const d = hypot(r.x - P.x, r.z - P.z); if (d < 900 + r.L) mc.push([d, r]); }
      }
      cand.sort((p, q) => p[0] - q[0]); mc.sort((p, q) => p[0] - q[0]);
      parked = cand.slice(0, CAP - 8).filter(c => (c.push(ground(c[1], c[2])), c[6] !== null));
      movers = mc.slice(0, 8).map(c => c[1]);
      api.shown = [parked.filter(c => !c[4]).length, parked.filter(c => c[4]).length, 0];
    }
    let n = 0; detail.begin();
    const put = (x, y, z, yaw, k, h) => { Q.setFromAxisAngle(Y, yaw); V.set(x, y, z); M.compose(V, Q, Sc); mesh.setMatrixAt(n, M); const c = COL[k][h & 3]; kindA.setX(n, detail.put(k, M, c, hypot(x - P.x, z - P.z)) ? -1 : k); mesh.instanceColor.setXYZ(n, c[0], c[1], c[2]); n++; };
    for (const [, x, z, yaw, k, i, y] of parked) put(x, y, z, yaw, k, i * 7 + floor(x));
    let nm = 0;
    // 낮에만 움직이는 트랙터, 농사철 비율(farmWork)만큼
    const g = globalThis.__game, fw = farmWork(g?.month ?? kstMonth(), g?.weather?.mode, g?.clockH?.() ?? g?.hour, g?.weather?.liveOn || g?.weather?.climOn ? g.weather.feelsC ?? g.weather.liveData?.tempC : NaN, normMean(g)) * farmHol(); // 폭염 기준은 체감온도, 겨울 월동 채소는 평년 기온
    api.near = parked; api.fw = tod !== 'night' ? fw : 0; // 세워 둔 농기계와 농사 비율 (npc/npc-places.js 농부 장면이 읽음)
    if (tod !== 'night' && fw > 0) for (const r of movers) {
      if (farmPick(r.ph) >= fw) continue;
      const [x, z, yaw] = along(r, t0), y = ground(x, z); if (y === null || hypot(x - P.x, z - P.z) > 900) continue;
      put(x, y + sin(t0 * 9 + r.ph) * 0.015, z, yaw, 0, r.ph); nm++;
    }
    api.shown[2] = nm; detail.end();
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; kindA.needsUpdate = true;
  };
  api.mesh = mesh; api.detail = detail;
  api.dispose = () => { disposed = true; scene.remove(mesh); geo.dispose(); mat.dispose(); detail.dispose(); };
  if (globalThis.__game) globalThis.__game.farmVehicles = api;
  return api;
}
