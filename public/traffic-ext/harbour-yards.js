// [BLDG-A] V33 컨테이너 부두 야드(부산 신항, 광양항): 낮에 야드 길을 오가는 스트래들 캐리어, 야드 트럭(컨테이너 실은 트랙터), 대형 지게차와
// 길 사이 컨테이너 더미 (Vite 번들 밖 모듈, public/hanriver/han-water.js가 farm-vehicles.js와 같이 불러 같은 갱신 고리로 돌린다)
// 데이터: public/data/harbour-yards.bin (scripts/bake-harbour-yards.mjs). 야드 자리, 길, 더미는 추정(estimated), 모양은 일반형(글자,로고 없음).
// Draw call 2(야드 2 km 안에서만): 장비 셋을 한 기하에 넣고(꼭짓점 aPart 0 스트래들, 1 야드 트럭, 2 지게차) 인스턴스 종류(iKind)와 다른 쪽은
//   꼭짓점 셰이더가 한 점으로 접는다. 컨테이너 더미는 상자 하나 인스턴스(색은 인스턴스 색, 일반 빨강,파랑,초록,회색,주황,흰색).
// 가까운 장비는 정밀 모델(work-models.js)로 바꿔 그리고, 이 기하에서는 접는다(iKind -1). 아래 상자 모양은 먼 거리와 받는 동안 쓴다.
// 지형 타일이 받아진 곳(streamer.hasTerrainAt)만. 장비는 밤낮(yardShare), 길마다 한 대(종류는 길 번호로), 1.2 km 안 가까운 길 28대. 더미는 밤낮, 900 m 안 띠.
import { lunarPhase } from '../lib/kr-holidays.js';
import { iba, box } from './vehicle-geometry.js';
import { cullToView } from '../props-ext/view-cull.js';
import { uploadTransforms } from '../npc/instance-uploads.js';
import { workDetail } from './work-models.js';
const { hypot, sin, atan2, floor, min, max, PI } = Math;
// 컨테이너 부두는 밤낮 없이 24시간 돌아간다(선석 일정에 맞춰 교대 근무): 밤에도 장비가 다니고, 밤 몫은 YARD_NIGHT(0.8, 추정).
// 강풍: 산업안전보건기준에 관한 규칙 제37조(순간풍속 초당 20 m 초과 시 크레인 작업 중지)를 실황 10분 평균 풍속으로 어림해(돌풍 계수
// 약 1.4) 평균 YARD_GALE(14 m/s) 이상이면 하역이 멈춰 장비가 서 있음. 실황일 때만(고른 날씨 wind는 그만큼 세지 않음)
// 평년 날씨(climOn)의 태풍 바람(app-ext/weather.js climWind)도 같은 문턱. 설, 추석 당일(lunarPhase 2)은 항만 하역을 쉼(해양수산부 명절
// 항만 운영 안내: 당일 제외 정상 운영, 당일 쉬는 몫은 단순화로 0)
export const YARD_NIGHT = 0.8, YARD_GALE = 14;
export function yardShare(tod, W = globalThis.__game?.weather) {
  if ((W?.liveOn || W?.climOn) && W.liveData?.windSpeedMs >= YARD_GALE) return 0;
  if (lunarPhase() === 2) return 0;
  return tod === 'night' ? YARD_NIGHT : 1;
}

// 흰 꼭짓점 색(1,1,1) 부분은 인스턴스 색으로 칠하고, 다른 색 부분은 그 색에 인스턴스 색을 곱하지 않게 셰이더가 고른다(vColor.r > .99 && .g > .99)
const W = [1, 1, 1], DK = [0.12, 0.13, 0.15], GL = [0.2, 0.26, 0.32], TY = [0.07, 0.07, 0.08], YL = [0.75, 0.55, 0.05], RD = [0.5, 0.08, 0.05];
// 스트래들 캐리어(길이 9.5 m, 폭 5.6 m, 높이 약 14 m): 네 다리(바퀴 받침), 위 틀, 높은 운전실, 매단 40피트 컨테이너. 앞 = +z
function straddle(G) {
  for (const sx of [-1, 1]) {
    box(G, sx * 2.6, 0, 0, 0.7, 1.0, 9.5, YL, 0); for (const sz of [-1, 1]) { box(G, sx * 2.6, 0, sz * 3.6, 0.5, 1.1, 1.1, TY, 0); box(G, sx * 2.6, 1.0, sz * 4.0, 0.5, 11.5, 0.6, W, 0); }
    box(G, sx * 2.6, 12.2, 0, 0.6, 0.9, 9.5, W, 0);
  }
  box(G, 0, 12.4, 4.0, 5.8, 0.6, 0.6, W, 0); box(G, 0, 12.4, -4.0, 5.8, 0.6, 0.6, W, 0);
  box(G, 2.0, 13.1, 4.3, 1.6, 1.7, 1.6, W, 0); box(G, 2.0, 13.6, 5.11, 1.4, 0.9, 0.02, GL, 0);
  box(G, 0, 3.0, 0, 2.44, 2.6, 12.2, RD, 0);
}
// 야드 트럭(트랙터 6 m + 샤시, 길이 약 15 m): 캡(인스턴스 색), 앞유리, 샤시, 실은 40피트 컨테이너, 바퀴. 앞 = +z
function yardTruck(G) {
  box(G, 0, 0.9, 5.4, 2.5, 2.4, 2.2, W, 1); box(G, 0, 2.2, 6.51, 2.2, 0.9, 0.02, GL, 1); box(G, 0, 0.6, 1.0, 2.0, 0.4, 13.0, DK, 1);
  box(G, 0, 1.05, -0.6, 2.44, 2.6, 12.2, [0.1, 0.25, 0.5], 1);
  for (const sx of [-1, 1]) for (const z of [5.4, 3.6, -4.5, -5.8]) box(G, sx * 1.05, 0, z, 0.45, 1.0, 1.0, TY, 1);
}
// 대형 지게차(몸 6 m, 마스트 6 m): 몸(인스턴스 색), 운전실 틀, 앞 마스트와 포크, 뒤 균형추, 바퀴. 앞 = +z
function forklift(G) {
  box(G, 0, 0.5, 0, 2.6, 1.6, 5.0, W, 2); box(G, 0, 0.4, -2.9, 2.6, 1.9, 1.0, DK, 2);
  box(G, 0, 2.1, -0.3, 1.8, 2.0, 1.8, GL, 2); box(G, 0, 4.1, -0.3, 2.0, 0.12, 2.0, W, 2);
  for (const sx of [-1, 1]) { box(G, sx * 0.8, 0.3, 2.8, 0.25, 6.2, 0.3, DK, 2); box(G, sx * 0.6, 0.15, 3.9, 0.25, 0.15, 2.0, DK, 2); for (const z of [1.7, -1.9]) box(G, sx * 1.3, 0, z, 0.5, 1.3, 1.3, TY, 2); }
}

// Keep the HYRD bytes rather than expanding every lane and stack band
// into long-lived objects. Runs follow file order, including tied distances.
export function yardSegments(buffer) {
  const v = new DataView(buffer);
  if (v.byteLength < 12 || v.getUint32(0, true) !== 0x44525948) return null;
  const lanes = v.getUint32(4, true), bands = v.getUint32(8, true);
  if (v.byteLength !== 12 + (lanes + bands) * 20) return null;
  const runs = [];
  for (let i = 0; i < lanes + bands; i++) {
    const o = 12 + i * 20, yard = v.getUint16(o + 16, true);
    let r = runs[runs.length - 1];
    if (!r || r.yard !== yard || i === lanes) {
      r = { yard, first: i, end: i, x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity };
      runs.push(r);
    }
    r.end++;
    for (let j = o; j < o + 16; j += 8) {
      const x = v.getFloat32(j, true), z = v.getFloat32(j + 4, true);
      r.x0 = min(r.x0, x); r.z0 = min(r.z0, z);
      r.x1 = max(r.x1, x); r.z1 = max(r.z1, z);
    }
  }

  function nearby(x, z, band) {
    const radius = band ? 900 : 1200;
    let found;
    for (const r of runs) {
      if ((r.first >= lanes) !== band || x < r.x0 - radius || x > r.x1 + radius ||
          z < r.z0 - radius || z > r.z1 + radius) continue;
      for (let row = r.first; row < r.end; row++) {
        const o = 12 + row * 20;
        const ax = v.getFloat32(o, true), bx = v.getFloat32(o + 8, true);
        if (x < min(ax, bx) - radius || x > max(ax, bx) + radius) continue;
        const az = v.getFloat32(o + 4, true), bz = v.getFloat32(o + 12, true);
        if (z < min(az, bz) - radius || z > max(az, bz) + radius) continue;
        const dx = bx - ax, dz = bz - az, len = hypot(dx, dz);
        const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (len * len || 1)));
        const d = hypot(ax + dx * t - x, az + dz * t - z);
        if (band ? d <= radius : d < radius) {
          (found ??= []).push({ ax, az, bx, bz, len, i: band ? row - lanes : row, d });
        }
      }
    }
    return found?.sort((a, b) => a.d - b.d) ?? EMPTY;
  }
  return {lanes, bands, nearby};
}
const EMPTY = Object.freeze([]);

export function createHarbourYards({ THREE, scene, assetUrl }) {
  const api = { lanes: 0, bands: 0, shown: [0, 0, 0], stacks: 0, update() {}, dispose() {} };
  let disposed = false, segments = null;
  fetch(assetUrl('data/harbour-yards.bin')).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => {
    if (disposed || !b) return;
    segments = yardSegments(b);
    if (!segments) return;
    api.lanes = segments.lanes;
    api.bands = segments.bands;
  }).catch(e => console.warn('[harbour-yards]', e));

  const G = { p: [], c: [], k: [] }; straddle(G); yardTruck(G); forklift(G);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3)); geo.setAttribute('aPart', new THREE.Float32BufferAttribute(G.k, 1));
  geo.computeVertexNormals();
  const CAP = 28, kindA = iba(THREE, new Float32Array(CAP), 1);
  geo.setAttribute('iKind', kindA);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0.1 });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPart;\nattribute float iKind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nif (abs(aPart - iKind) > .5) transformed = vec3(0.);');
    // 흰 꼭짓점 색 부분만 인스턴스 색(차체 색), 나머지(바퀴, 유리, 짐 컨테이너)는 제 색 그대로
    s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nif (color.r < .99 || color.g < .99) vColor.rgb = color.rgb;\n#endif');
  };
  mat.customProgramCacheKey = () => 'harbour-yard-veh';
  const mesh = new THREE.InstancedMesh(geo, mat, CAP);
  mesh.name = 'harbour-yard-vehicles'; mesh.count = 0; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor = iba(THREE, new Float32Array(CAP * 3).fill(1), 3);
  scene.add(mesh);
  const detail = workDetail({ THREE, scene, assetUrl, kinds: ['straddle', 'yardTruck', 'forklift'], dist: 220, cap: 6 });
  // 컨테이너 더미: 40피트(12.2 x 2.6 x 2.44 m) 상자, 띠 따라 13 m 간격, 가로 2줄, 1~4단(위치 해시)
  const SCAP = 1600, sgeo = new THREE.BufferGeometry(), SG = { p: [], c: [], k: [] }; box(SG, 0, 0, 0, 2.44, 2.59, 12.2, W, 0);
  sgeo.setAttribute('position', new THREE.Float32BufferAttribute(SG.p, 3)); sgeo.setAttribute('color', new THREE.Float32BufferAttribute(SG.c, 3)); sgeo.computeVertexNormals();
  const smat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.15 });
  const stacks = new THREE.InstancedMesh(sgeo, smat, SCAP);
  stacks.name = 'harbour-container-stacks'; stacks.count = 0; stacks.frustumCulled = false; stacks.instanceColor = iba(THREE, new Float32Array(SCAP * 3).fill(1), 3);
  scene.add(stacks);
  // A container can face either way along a band. Include the entire rotated box.
  sgeo.computeBoundingSphere();
  const reach = sgeo.boundingSphere.radius + sgeo.boundingSphere.center.length() + .1;
  const view = cullToView(scene, stacks, { count: () => stacks.count, boxOf(i, box) {
    const a = stacks.instanceMatrix.array, p = i * 16 + 12;
    for (let j = 0; j < 3; j++) {
      box[j] = a[p + j] - reach;
      box[j + 3] = a[p + j] + reach;
    }
  } });
  function sameStack(i, matrix, color) {
    const a = stacks.instanceMatrix.array, b = stacks.instanceColor.array;
    for (let j = 0; j < 16; j++) if (a[i * 16 + j] !== Math.fround(matrix.elements[j])) return false;
    for (let j = 0; j < 3; j++) if (b[i * 3 + j] !== Math.fround(color[j])) return false;
    return true;
  }
  // 컨테이너 색(선형, 일반 색): 빨강, 짙은 파랑, 초록, 회색, 주황, 흰색, 갈색
  const CC = [[0.45, 0.06, 0.04], [0.04, 0.12, 0.38], [0.08, 0.3, 0.12], [0.45, 0.47, 0.5], [0.7, 0.28, 0.04], [0.82, 0.82, 0.8], [0.3, 0.13, 0.06]];
  // 장비 차체 색: 스트래들 흰색,옅은 회색 / 야드 트럭 노랑, 주황, 흰색 / 지게차 노랑, 주황
  const VC = [[[0.85, 0.85, 0.85], [0.66, 0.68, 0.7]], [[0.8, 0.55, 0.04], [0.75, 0.25, 0.03], [0.85, 0.85, 0.85]], [[0.8, 0.55, 0.04], [0.75, 0.3, 0.03]]];
  const SPD = [4.5, 7, 3], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
  let movers = [], t0 = 0, lx = NaN, lz = NaN, tSel = 0, active = false;
  const ground = (x, z) => { const Gm = globalThis.__game; return Gm?.streamer?.hasTerrainAt?.(x, z) && Gm.heightAt ? Gm.heightAt(x, z) : null; };
  // 길 위 위치: 갔다가(끝에서 12초 쉼) 돌아옴, [x, z, 방향]
  api.along = (s, t) => {
    const sp = SPD[s.i % 3], run = s.len / sp, cyc = 2 * (run + 12); let u = (t + (s.i * 37 % 97) * 3) % cyc, back = false;
    if (u < run) u *= sp; else if (u < run + 12) u = s.len; else if (u < 2 * run + 12) { u = s.len - (u - run - 12) * sp; back = true; } else { u = 0; back = true; }
    const dx = (s.bx - s.ax) / (s.len || 1), dz = (s.bz - s.az) / (s.len || 1);
    return [s.ax + dx * u, s.az + dz * u, atan2(dx, dz) + (back ? PI : 0)];
  };
  api.update = (dt, P, tod) => {
    if (!segments || !P) return;
    t0 += dt; tSel -= dt;
    if (tSel <= 0 || hypot(P.x - lx, P.z - lz) > 30) {
      tSel = 0.7; lx = P.x; lz = P.z;
      movers = segments.nearby(P.x, P.z, false);
      if (movers.length > CAP) movers.length = CAP;
      const bands = segments.nearby(P.x, P.z, true);
      // 더미: 900 m 안 띠, 13 m 간격 칸 두 줄, 단수 1~4
      let n = 0, changed = false;
      // 가까운 띠부터(상한 SCAP에 걸리면 먼 띠가 빠짐)
      for (const s of bands) {
        if (n >= SCAP) break;
        const ux = (s.bx - s.ax) / s.len, uz = (s.bz - s.az) / s.len, yaw = atan2(ux, uz);
        Q.setFromAxisAngle(Y, yaw);
        for (let a = 6.5; a + 6.5 <= s.len && n < SCAP; a += 13) for (const w of [-1.4, 1.4]) {
          const x = s.ax + ux * a + uz * w, z = s.az + uz * a - ux * w; if (hypot(x - P.x, z - P.z) > 900) continue; const y = ground(x, z); if (y === null) continue;
          const h = (s.i * 131 + floor(a) * 17 + (w > 0 ? 7 : 0)) % 97, tiers = 1 + h % 4;
          for (let k = 0; k < tiers && n < SCAP; k++) {
            V.set(x, y + k * 2.59, z); M.compose(V, Q, Sc);
            const c = CC[(h + k * 3) % CC.length];
            changed ||= n >= stacks.count || !sameStack(n, M, c);
            if (changed) {
              stacks.setMatrixAt(n, M);
              stacks.instanceColor.setXYZ(n, c[0], c[1], c[2]);
            }
            n++;
          }
        }
      }
      if (changed || n !== stacks.count) {
        stacks.count = n; api.stacks = n;
        if (n) uploadTransforms(stacks, n);
        view.changed();
      }
    }
    // Clear the last visible vehicles once on departure. No empty uploads
    // or model updates while travelling elsewhere. The clock still runs.
    if (!movers.length && !active) return;
    active = movers.length > 0;
    let n = 0; const sh = [0, 0, 0]; detail.begin();
    const ys = yardShare(tod);
    if (ys > 0) for (const s of movers) {
      if (ys < 1 && ((s.i * 0.6180339887) % 1) >= ys) continue;
      const [x, z, yaw] = api.along(s, t0), y = ground(x, z); if (y === null) continue;
      const k = s.i % 3, c = VC[k][(s.i >> 2) % VC[k].length];
      Q.setFromAxisAngle(Y, yaw); V.set(x, y + sin(t0 * 7 + s.i) * 0.01, z); M.compose(V, Q, Sc); mesh.setMatrixAt(n, M); kindA.setX(n, detail.put(k, M, c, hypot(x - P.x, z - P.z)) ? -1 : k); mesh.instanceColor.setXYZ(n, c[0], c[1], c[2]); n++; sh[k]++;
    }
    detail.end(mesh, n); api.shown = sh;
  };
  api.mesh = mesh; api.stackMesh = stacks; api.detail = detail;
  api.dispose = () => {
    if (disposed) return;
    disposed = true;
    segments = null;
    movers = [];
    if (globalThis.__game?.harbourYards === api) delete globalThis.__game.harbourYards;
    scene.remove(mesh);
    view.dispose();
    scene.remove(stacks);
    detail.dispose();
    mesh.dispose();
    stacks.dispose();
    geo.dispose();
    mat.dispose();
    sgeo.dispose();
    smat.dispose();
  };
  if (globalThis.__game) globalThis.__game.harbourYards = api;
  return api;
}
