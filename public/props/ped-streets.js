// 지방 도심 보행 거리(대구 동성로, 부산 광복로, 광주 충장로, 대전 으능정이, 청주 성안길, 춘천 명동): 무늬 바닥, 화분대, 의자, 현수기 틀 가로등(글 없음), 어귀 볼라드
//   모양,색,간격은 절차적 추정(실측 아님). 거리 선만 OSM(ODbL)
// 자리(public/props/ped-streets-data.js, scripts/bake-ped-streets.mjs): 거리 조각 [x, z, yaw, len(≤ 4 m), hw(반폭), c(바닥 등급), 거리, k(순번)], 끝 [x, z, yaw(밖), hw, c, 거리]
//   c ≤ 6 = 워커가 그린 타일 도로 위(그 반폭 그대로 덮음), c 7 = 타일 도로 없는 OSM 선(양옆 건물 사이, 땅 위)
// 바닥: 조각마다 판 (2hw) × 0.3 × (len + 0.3). 가운데와 네 모서리 평균 중 높은 지반에 RY[c] + 0.03, 앞뒤와 좌우 기울기 반영
//   무늬: 밝은 회갈색 판(워커 넓은 보행가 바닥 ROAD_COL[6]과 같은 색), 양 가장자리 띠 0.35 m 짙은 회색, 두 조각에 하나씩 가로 띠 0.6 m 붉은 갈색 화강석 색
// 소품(k % 6): 0, 3 = 화분대(2.0 × 0.9, 높이 0.6, 위 관목 0.5) + 그 앞 2.3 m 의자(가운데를 봄), 쪽 +1 / −1; 1, 4 = 현수기 가로등, 쪽 −1 / +1
//   자리: 차가 다니는 거리(c ≤ 5)는 차도 밖 hw + 0.75 m(차도는 비움), 아니면 바닥 안 hw − 0.75 m(hw ≥ 2.6일 때만)
//   가로등(기둥 자리만 차도 밖, 팔,현수기는 차도 위로 나와도 됨, 건물 밖): 기둥 0.14 × 5.8 m, 가운데 쪽 팔 1 m + 등 머리, 현수기 틀 팔 2(높이 2.9, 4.9 m) 사이 빈 현수기 0.6 × 1.9 m(거리마다 두 색, 글 없음)
// 볼라드(끝마다 0.6 m 안쪽): 차 없는 바닥은 가로로 ±(hw − 0.35) 사이 1.5 m 이하 간격, 차도(c ≤ 5)는 차도 밖 ±(hw + 0.4), ±(hw + 1.3). 0.18 × 0.9 m 짙은 회색 + 흰 띠
// 생략: 바닥 조각 가운데가 건물 안(그 조각 소품도), 소품,볼라드 부분 자리 중 하나라도 건물 안이거나 차도(등급 ≤ 5) 0.15 m 안
// 밤: 가로등마다 등 머리 밑 빛 웅덩이(8 × 6m, 길 가로등 웅덩이 재질 같이 씀, ped-street-light-pools DC +1 밤에만), 볼라드 반사 띠 둘(흰색 1.0)
// 메시 1개(DC +1): 단위 상자(Lambert + instanceColor), 이름 ped-streets. 충돌체 없음. 지방 청크(manifest에 없는 청크)만
// 관목: 상자 대신 다듬은 회양목 다섯 포기(shop-alley-kit.js shrubby, 종류와 크기는 추정). 배달 오토바이, 카페 자리와 같은 도장을 써서
//   prop-levels.js가 한 번에 그린다(DC +0). 게임 밖(검사)에서는 상자 자리만 쓴다
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
import { shade, shrubby, toGeometry } from './shop-alley-kit.js';
import { shape } from './shop-alley-shapes.js';
import { levels } from './prop-dress.js';
import { sharedPaint } from './parked-scooter.js';
import { wearProp } from '../app-ext/prop-wear.js';
import { PED_STREETS } from './ped-streets-data.js';
// [BLDG-B] more streets (scripts/bake-ped-streets.mjs --set more, street numbers 4 on): Cheongju Seongan-gil (gpu-a shots-1215-d sa0 to
//   sa4: the car-free pedestrian street read as a plain road), banner colours deep green and cream
import { PED_STREETS_MORE } from './ped-streets-more-data.js';
import { PED_STREETS_CHUNCHEON } from './ped-streets-chuncheon-data.js';
import { PED_STREETS_INCHEON } from './ped-streets-incheon-data.js'; // paving only
// Keep the paving and the shop-front exclusion slots on the same set of streets.
const streets = [PED_STREETS, PED_STREETS_MORE, PED_STREETS_CHUNCHEON, PED_STREETS_INCHEON];
const pieces = streets.flatMap(s => s.p), ends = streets.flatMap(s => s.e);
// Granite setts on the paving, no texture: 0.6 x 0.3 m stones in running bond on the slabs (0.3 m thick), 0.3 m squares on the bands and
// edge strips. Size and tone are estimates. Far away it fades to the plain colour. The map place is measured once per piece (see hanok-lanes.js).
export const setts = sh => {
  sh.vertexShader = 'varying vec3 vPave;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    vPave = vec3(position.x * sc.x + 64., mod(dot(instanceMatrix[3].xyz, instanceMatrix[2].xyz / sc.z), 512.) + position.z * sc.z,
      normal.y < .5 ? 0. : abs(sc.y - .3) < .004 && sc.x > 1.9 ? 1. : abs(sc.y - .02) < .002 ? 2. : 0.); }`);
  sh.fragmentShader = 'varying vec3 vPave;\nfloat pave1(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  if (vPave.z > .5) {
    float fw = max(length(fwidth(vPave.xy)), .0015), near = 1. - smoothstep(.04, .14, fw), row = floor(vPave.y / .3), w = vPave.z > 1.5 ? .3 : .6;
    float x = vPave.x / w + .5 * mod(row, 2.) * step(vPave.z, 1.5); vec2 c = vec2(floor(x), row), e = (.5 - abs(vec2(fract(x), fract(vPave.y / .3)) - .5)) * vec2(w, .3);
    float joint = (1. - smoothstep(.004, .004 + fw, min(e.x, e.y))) * min(1., .008 / fw), stone = pave1(c), grain = pave1(floor(vPave.xy * 160.));
    vec2 g = vPave.xy / 2.7, gi = floor(g), gf = g - gi; gf *= gf * (3. - 2. * gf);
    float worn = mix(mix(pave1(gi), pave1(gi + vec2(1., 0.)), gf.x), mix(pave1(gi + vec2(0., 1.)), pave1(gi + 1.), gf.x), gf.y);
    diffuseColor.rgb *= (.86 + .16 * worn) * mix(.95, (.84 + .22 * stone + .1 * (grain - .5) * (1. - smoothstep(.004, .012, fw))) * (1. - .5 * joint), near);
  }`);
};
// A row of clipped evergreens 1.8 m long along z, on soil at height 0
export function planting(k) {
  const lv = k.lv;
  for (let i = 0; i < 5; i++) shrubby(k, (i & 1 ? .02 : -.02), -.03, -.72 + i * .36, .36, .44 + (i * 7 % 5) * .022, .235, [0, 80, 190][lv], [0, .1, .068][lv], shade([.062, .088, .026], lv ? 1.25 : 2.4), 31 + i * 17, { n: [5, 6, 8][lv], m: [2, 3, 4][lv] });
}
const rows = [], row = (T, lv) => rows[lv] ||= toGeometry(T, shape(planting, lv));
export const IDS = ['dongseong', 'gwangbok', 'chungjang', 'eunhaeng', 'seongan', 'chuncheon', 'incheon'];
// [BLDG-B] the prop slots of pieces P (placeSteps' rule, before its free checks): [x, z, r] circles of the planter (r 1.05), the bench
//   2.3 m along from it (0.85), the banner lamp pole (0.8: its banner arm) and the end bollards (E, 0.75: room to pass a 1.8 m delivery bike, a 0.45 m circle in shop-fronts.js); public/props/shop-fronts.js keeps its floor
//   props off them
export function slotsOf(P = pieces, E = ends) {
  const out = [];
  for (const [x, z, yaw, , hw, c, , k] of P || []) {
    const m = k % 6; if (m === 2 || m === 5) continue;
    const drive = c <= 5; if (!drive && hw < 2.6) continue;
    const sd = m === 0 || m === 4 ? 1 : -1, ux = Math.sin(yaw), uz = Math.cos(yaw), ex = -uz * sd, ez = ux * sd, d = drive ? hw + 0.75 : hw - 0.75;
    const px = x + ex * d, pz = z + ez * d;
    if (m === 0 || m === 3) out.push([px, pz, 1.05], [px + ux * 2.3, pz + uz * 2.3, 0.85]); else out.push([px, pz, 0.8]);
  }
  for (const [x0, z0, yaw, hw, c] of E || []) {
    const ux = Math.sin(yaw), uz = Math.cos(yaw), nx = -uz, nz = ux, x = x0 - ux * 0.6, z = z0 - uz * 0.6;
    let L = [];
    if (c <= 5) L = [hw + 0.4, hw + 1.3, -hw - 0.4, -hw - 1.3];
    else { const w = 2 * (hw - 0.35), n = Math.max(1, Math.ceil(w / 1.5)); for (let i = 0; i <= n; i++) L.push(-w / 2 + w * i / n); }
    for (const a of L) out.push([x + nx * a, z + nz * a, 0.75]);
  }
  return out;
}
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts } = L;
  const { max: Mmax, min: Mmin, atan2: Matan2, floor: Mfloor, sin: Msin, cos: Mcos, ceil: Mceil } = Math;
  const lin = c => c.map(v => v ** 2.2);
  // src/worker-tables.js ROAD_Y (워커 도로 바닥 높이), 7 = 땅
  const RY = [0.115, 0.110, 0.105, 0.100, 0.095, 0.090, 0.075, 0.065, 0];
  const PAVE = lin([0.62, 0.58, 0.54]), EDGE = lin([0.42, 0.42, 0.43]), BAND = lin([0.5, 0.36, 0.3]);
  const CONC = lin([0.58, 0.56, 0.52]), SHRUB = lin([0.22, 0.36, 0.16]), WOOD = lin([0.55, 0.38, 0.22]), IRON = lin([0.18, 0.18, 0.2]);
  const POLE = lin([0.3, 0.31, 0.33]), HEAD = lin([0.95, 0.92, 0.82]), BOL = lin([0.2, 0.2, 0.22]), STRIPE = [1, 1, 1];
  // 거리마다 현수기 두 색(동성로 붉은색, 광복로 남색, 충장로 청록, 은행동 주황, 성안길 녹색, 춘천 명동길 하늘색과 살구색)
  const FLAG = [[[0.62, 0.12, 0.14], [0.9, 0.75, 0.3]], [[0.1, 0.2, 0.5], [0.85, 0.85, 0.82]], [[0.05, 0.42, 0.4], [0.9, 0.8, 0.4]], [[0.85, 0.42, 0.1], [0.2, 0.3, 0.5]], [[0.08, 0.35, 0.2], [0.9, 0.86, 0.72]],
    [[0.18, 0.56, 0.76], [0.98, 0.66, 0.40]]].map(p => p.map(lin));
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const BY = new Map(), key = (x, z) => Mfloor(x / 500) + ',' + Mfloor(z / 500);
  const add = (t, q) => { const k = key(q[0], q[1]); let b = BY.get(k); if (!b) BY.set(k, b = { p: [], e: [] }); b[t].push(q); };
  for (const q of pieces) add('p', q);
  for (const q of ends) add('e', q);
  const of = (tx, tz) => BY.get(tx + ',' + tz) || { p: [], e: [] };
  // 반환 [{ x, y, z, yaw, s, col, p(앞뒤), bank(좌우) }], 기록 placeSteps.last = { pieces, bands, planters, benches, lamps, bollards, props: [{ k, x, z, sd, d, street }] }
  function placeSteps({ tx, tz, bAt, rd, H }) {
    const out = [], st = { pieces: 0, bands: 0, planters: 0, benches: 0, lamps: 0, bollards: 0, props: [] };
    const free = (x, z) => !rd(x, z, 0.15, 5) && !bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
    const box = (x, y, z, yaw, s, col, p, bank) => out.push(p || bank ? { x, y, z, yaw, s, col, p, bank } : { x, y, z, yaw, s, col });
    const D = of(tx, tz);
    for (const [x, z, yaw, len, hw, c, si, k] of D.p) {
      // 조각 가운데가 건물 안이면 없음(타일 도로가 건물 윤곽에 닿는 곳)
      if (bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts))) continue;
      const ux = Msin(yaw), uz = Mcos(yaw), nx = -uz, nz = ux, ry = RY[c] + 0.03;
      // Fit both grades. Raising the whole slab to its uphill edge hides feet on sloping streets.
      const corner = (u, v) => H(x + ux * u * len / 2 + nx * v * hw, z + uz * u * len / 2 + nz * v * hw);
      const a = corner(-1, -1), b = corner(-1, 1), d0 = corner(1, -1), d1 = corner(1, 1);
      const ym = Mmax(H(x, z), (a + b + d0 + d1) / 4) + ry;
      const pitch = -Matan2((d0 + d1 - a - b) / 2, len), bank = (b + d1 - a - d0) / (4 * hw);
      // 판(로컬 x = −n 가로, z = u)
      box(x, ym - 0.15, z, yaw, [2 * hw, 0.3, len + 0.3], PAVE, pitch, bank);
      for (const sd of [1, -1]) box(x + nx * sd * (hw - 0.2), ym + bank * sd * (hw - 0.2) + 0.004, z + nz * sd * (hw - 0.2), yaw, [0.35, 0.02, len + 0.3], EDGE, pitch, bank);
      st.pieces++;
      if (k % 2 === 0) { box(x, ym + 0.006, z, yaw, [2 * hw - 0.75, 0.02, 0.6], BAND, pitch, bank); st.bands++; }
      const m = k % 6; if (m === 2 || m === 5) continue;
      const sd = m === 0 || m === 4 ? 1 : -1, drive = c <= 5;
      if (!drive && hw < 2.6) continue;
      const d = drive ? hw + 0.75 : hw - 0.75, ex = sd * nx, ez = sd * nz;
      // 소품 둘레 점(가로 a: 가운데 쪽 −, 길 방향 b)
      const at = (a, b) => [x + ex * (d + a) + ux * b, z + ez * (d + a) + uz * b];
      const g = drive ? H(...at(0, 0)) + 0.12 : ym + bank * sd * d;
      if (m === 0 || m === 3) {
        if (![[-0.45, -1], [0.45, -1], [-0.45, 1], [0.45, 1], [0, 0]].every(([a, b]) => free(...at(a, b)))) continue;
        const [px, pz] = at(0, 0);
        box(px, g + 0.3 - 0.075, pz, yaw, [0.9, 0.6 + 0.15, 2.0], CONC);
        box(px, g + 0.85, pz, yaw, [0.75, 0.5, 1.8], SHRUB); out[out.length - 1].plant = g + 0.6;
        st.planters++; st.props.push({ k: 'planter', x: px, z: pz, sd, d, street: si });
        // 의자: 화분대 앞 2.3 m, 등판은 바깥(+e), 가운데를 봄
        if ([[-0.25, 1.5], [0.25, 1.5], [-0.25, 3.1], [0.25, 3.1]].every(([a, b]) => free(...at(a, b)))) {
          const [bx, bz] = at(0, 2.3);
          box(bx, g + 0.45, bz, yaw, [0.45, 0.06, 1.6], WOOD);
          box(bx + ex * 0.22, g + 0.75, bz + ez * 0.22, yaw, [0.05, 0.4, 1.6], WOOD);
          for (const b of [-0.65, 0.65]) box(bx + ux * b, g + 0.21 - 0.06, bz + uz * b, yaw, [0.42, 0.42 + 0.12, 0.06], IRON);
          st.benches++; st.props.push({ k: 'bench', x: bx, z: bz, sd, d, street: si });
        }
      } else {
        // 가로등: 팔과 현수기는 가운데 쪽(−e)
        // 기둥 자리는 건물,차도 밖, 팔,현수기(차도 위로 나올 수 있음)는 건물 밖만
        const inBl = (x, z) => bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
        if (!free(...at(0, 0)) || [[-0.75, 0], [-1.2, 0]].some(([a, b]) => inBl(...at(a, b)))) continue;
        const [px, pz] = at(0, 0), F = FLAG[si][(k / 3 | 0) & 1];
        box(px, g + 2.9 - 0.075, pz, yaw, [0.14, 5.8 + 0.15, 0.14], POLE);
        box(px - ex * 0.5, g + 5.7, pz - ez * 0.5, yaw, [1.0, 0.07, 0.07], POLE);
        box(px - ex * 0.95, g + 5.62, pz - ez * 0.95, yaw, [0.5, 0.12, 0.26], HEAD);
        // 빛 웅덩이(밤): 등 머리 밑, 바닥 윗면(차도면 지반 + 도로 높이) + 0.05, 길 방향 8m × 가로 6m. 낮 메시엔 크기 0(n)
        { const hx = px - ex * 0.95, hz = pz - ez * 0.95, y = drive ? H(hx, hz) + RY[c] + 0.03 : ym; out.push({ x: hx, y, z: hz, yaw, s: [0, 0, 0], col: HEAD, n: 1, pool: [hx, y + 0.05, hz, yaw] }); }
        for (const y of [2.9, 4.9]) box(px - ex * 0.42, g + y, pz - ez * 0.42, yaw, [0.75, 0.04, 0.04], POLE);
        box(px - ex * 0.45, g + 3.9, pz - ez * 0.45, yaw, [0.6, 1.9, 0.03], F);
        st.lamps++; st.props.push({ k: 'lamp', x: px, z: pz, sd, d, street: si });
      }
    }
    // 볼라드
    for (const [x0, z0, yaw, hw, c, si] of D.e) {
      const ux = Msin(yaw), uz = Mcos(yaw), nx = -uz, nz = ux, x = x0 - ux * 0.6, z = z0 - uz * 0.6, drive = c <= 5;
      let L = [];
      if (drive) L = [hw + 0.4, hw + 1.3, -hw - 0.4, -hw - 1.3];
      else { const w = 2 * (hw - 0.35), n = Mmax(1, Mceil(w / 1.5)); for (let i = 0; i <= n; i++) L.push(-w / 2 + w * i / n); }
      for (const a of L) {
        const bx = x + nx * a, bz = z + nz * a;
        if (![[0, 0], [0.12, 0.12], [-0.12, -0.12]].every(([p, q]) => free(bx + p, bz + q))) continue;
        const g = drive ? H(bx, bz) + 0.12 : Mmax(H(bx, bz), H(x, z)) + RY[c] + 0.03;
        box(bx, g + 0.45 - 0.075, bz, yaw, [0.18, 0.9 + 0.15, 0.18], BOL);
        // 반사 띠 둘(흰색 1.0, 몸통보다 약간 굵게): gpu-a shots-1213-d 1 밤에 볼라드가 잘 안 보임
        for (const y of [0.62, 0.8]) box(bx, g + y, bz, yaw, [0.2, 0.07, 0.2], STRIPE);
        st.bollards++; st.props.push({ k: 'bollard', x: bx, z: bz, street: si });
      }
    }
    placeSteps.last = st;
    return out;
  }
  const PMAX = 400, PLANTS = 240;
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QP = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    const pg = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    pg.deleteAttribute('uv'); pg.deleteAttribute('normal');
    let pools = null, src = null, pl = [], dirty = false;
    // the leafy rows. The game's own THREE has the material they share with the other props
    const T = globalThis.__game?.THREE, soil = lin([0.27, 0.2, 0.15]);
    let bed = null, near = null;
    const plant = list => {
      if (!bed) {
        if (!list.length) return;
        bed = new T.InstancedMesh(row(T, 1), sharedPaint(T, o.scene, wearProp), PLANTS);
        bed.name = 'ped-street-shrubs'; bed.castShadow = bed.receiveShadow = true; bed.count = 0; bed.setColorAt(0, new T.Color(1, 1, 1)); bed.instanceColor.array.fill(1);
        o.scene.add(bed); near = levels(o.scene, bed, () => row(T, 2), row(T, 0));
      }
      bed.count = Math.min(PLANTS, list.length);
      for (let i = 0; i < bed.count; i++) { const it = list[i]; bed.setMatrixAt(i, M4.compose(V.set(it.x, it.plant, it.z), Q.setFromAxisAngle(UP, it.yaw + (i % 2 ? Math.PI : 0)), S.set(1, 1, 1))); }
      bed.instanceMatrix.needsUpdate = true; bed.computeBoundingSphere();
    };
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: 4500, radius: [600, 380], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx.tx, ctx.tz) ? placeSteps(ctx) : []; },
      write: (it, i, m) => {
        Q.setFromAxisAngle(UP, it.yaw);
        if (it.p) Q.multiply(QP.setFromAxisAngle(RX, it.p));
        if (it.plant && T) M4.compose(V.set(it.x, it.plant, it.z), Q, S.set(it.s[0], 0.03, it.s[2])); // soil under the leafy rows
        else M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s));
        if (it.bank) M4.elements[1] = -it.bank * it.s[0];
        m.setMatrixAt(i, M4);
        m.setColorAt(i, CC.setRGB(...(it.plant && T ? soil : it.col)));
      },
      onRebuild: placed => { pl = placed.filter(it => it.pool).map(it => it.pool); dirty = true; if (T) plant(placed.filter(it => it.plant)); },
      onDispose: () => { near?.dispose(); if (bed) { bed.removeFromParent(); bed.dispose(); } if (pools) o.scene.remove(pools); pg.dispose(); },
    });
    // 메시 이름(gpu-a 촬영,__game 장면 검색용)
    api.mesh.name = 'ped-streets';
    api.mesh.material.onBeforeCompile = setts; api.mesh.material.customProgramCacheKey = () => 'ped-streets-setts';
    // Match roadDepth in src/surface-highlights.js so the asphalt stays below the paving at a distance.
    Object.assign(api.mesh.material, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    // 밤 빛 웅덩이 ped-street-light-pools: 길 가로등 웅덩이 메시(streetlight-pools) 재질을 같이 씀(같은 셰이더, uGlow 해질녘 0.6,밤 1), 밤에만(DC +1), 새 재질 없음
    const up = api.update;
    Object.defineProperty(api, 'pools', { get: () => pools });
    api.update = (dt, p) => {
      up(dt, p);
      if (!src) {
        src = o.scene.getObjectByName?.('streetlight-pools') || null;
        if (src?.material) { pools = new THREE.InstancedMesh(pg, src.material, PMAX); pools.name = 'ped-street-light-pools'; pools.count = 0; pools.visible = false; pools.renderOrder = src.renderOrder; pools.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.scene.add(pools); dirty = true; }
      }
      const gl = src?.material?.uniforms?.uGlow?.value || 0;
      if (pools && dirty && gl > 0.01) {
        pools.count = 0;
        for (const [x, y, z, yaw] of pl) { if (pools.count >= PMAX) break; pools.setMatrixAt(pools.count++, M4.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, yaw), S.set(3, 1, 4))); }
        pools.instanceMatrix.needsUpdate = true; pools.computeBoundingSphere(); dirty = false;
      }
      if (pools) pools.visible = pools.count > 0 && gl > 0.01;
    };
    return api;
  };
  return { placeSteps, of, create, IDS };
}
