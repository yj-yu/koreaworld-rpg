// 신호등 이름판과 차 바퀴 축 찾기 (번들 밖, src/traffic/index.js 의 loadTrafficPack 이 교통 팩과 함께 받는다; 20차 번들 줄이기 2026-12-19).
// src/traffic/road-signs.js 의 stripSignBlade, pickRoadSignIdx, drawRoadSignCell 과 index.js wheelMat 앞부분을 그대로 옮겼다.
// 번들 함수(segProj)는 make(D)로 넘겨받는다. node 시험은 src/traffic/index.js 가 이 파일을 바로 불러 같은 make 를 부른다.
const { min: Mmin, max: Mmax, abs: Mabs, round: Mround, sin: Msin, cos: Mcos, sqrt: Msqrt } = Math;
import { cabinBox, streetSides } from './car-cabin.js';
export default function make({ segProj }) {
// [BLDG-B] seoul-signal.glb Structure carries a fixed road-name blade '서울대로 / SEOUL-DAERO' (scripts/blender/gen_seoul_signal.py,
// 1.92 x 0.54 m at x 1.62, y 5.26) inside the box of the dynamic plate (traffic-road-signs 1.96 x 0.57 x 0.096 m), so it only showed
// where a plate is hidden: regional heads with no OSM name (gpu-a shots-1213-x, Gwangju Sangmu facing 90 degrees). Its triangles (all
// three corners inside that box) are dropped from the index; the clamps and hanger straps above stay. Returns the count dropped
function stripSignBlade(geo) {
  const P = geo?.attributes?.position, I = geo?.index;
  if (!P || !I) return 0;
  const inBox = i => Mabs(P.getX(i) - 1.62) <= 0.99 && Mabs(P.getY(i) - 5.26) <= 0.29 && Mabs(P.getZ(i)) <= 0.06;
  const keep = [];
  for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (!(inBox(a) && inBox(b) && inBox(c))) keep.push(a, b, c); }
  const n = (I.count - keep.length) / 3;
  if (n) geo.setIndex(keep);
  return n;
}

function pickRoadSignIdx(x, z, yaw, signs) {
  if (!signs?.length) return 0;
  const hasYaw = Number.isFinite(yaw), ax = hasYaw ? Mcos(yaw) : 0, az = hasYaw ? -Msin(yaw) : 0;
  let best = 0, bestS = Infinity;
  for (let i = 0; i < signs.length; i++) {
    const r = signs[i];
    for (let j = 2; j + 3 < r.length; j += 2) {
      const p = segProj(x, z, r[j], r[j + 1], r[j + 2], r[j + 3]), d = Msqrt(p[3]);
      let sc = d;
      if (hasYaw && d < 120 && p[4] > 1) sc -= Mabs((r[j + 2] - r[j]) * ax + (r[j + 3] - r[j + 1]) * az) / Msqrt(p[4]) * 45 * (1 - d / 120);
      if (sc < bestS) { bestS = sc; best = i; }
    }
  }
  return best;
}

// 교차로 도로명판 아틀라스(2048x2048, 512x128 칸 64개). 칸 내용은 지금 보이는 신호등 머리의 실제 도로명으로 바꿔 그립니다.
const RS_FONT = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
function drawRoadSignCell(ctx, i, ko, en, nums) {
  const ox = (i & 3) * 512, oy = (i >> 2) * 128;
  ctx.fillStyle = '#004C97';
  ctx.fillRect(ox, oy, 512, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(ox + 8, oy + 8, 496, 112, 8); else ctx.rect(ox + 8, oy + 8, 496, 112);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // nums === false: 교차로명판(화살표,번호 없음, 이름만 크게)
  if (nums !== false) for (const s of [-1, 1]) {
    const tip = ox + (s < 0 ? 22 : 490), mid = tip - s * 22, end = tip - s * 44;
    ctx.beginPath();
    ctx.moveTo(tip, oy + 64); ctx.lineTo(mid, oy + 46); ctx.lineTo(mid, oy + 56);
    ctx.lineTo(end, oy + 56); ctx.lineTo(end, oy + 72); ctx.lineTo(mid, oy + 72); ctx.lineTo(mid, oy + 82);
    ctx.closePath(); ctx.fill();
  }
  let tx0 = ox + (nums === false ? 26 : 70), tx1 = ox + (nums === false ? 486 : 442);
  if (nums) {
    ctx.font = `700 30px ${RS_FONT}`;
    ctx.fillText(String(nums[0]), ox + 92, oy + 64, 52);
    ctx.fillText(String(nums[1]), ox + 420, oy + 64, 52);
    tx0 = ox + 124; tx1 = ox + 388;
  }
  const cx = (tx0 + tx1) / 2, w = tx1 - tx0;
  ctx.font = `800 ${ko.length > 7 ? 40 : 50}px ${RS_FONT}`;
  ctx.fillText(ko, cx, en ? oy + 50 : oy + 66, w);
  if (!en) return;
  ctx.fillStyle = '#eef5ff';
  ctx.font = '700 25px "Noto Sans","Inter",Arial,sans-serif';
  ctx.fillText(en, cx, oy + 96, w);
}

  return { stripSignBlade, pickRoadSignIdx, drawRoadSignCell, wheelAxes, wheelMat, cabin: cabinBox, street: streetSides };
}

// 행선 LED와 번호판의 자리: 옆 z, 옆 폭, 옆 y, 앞 y, 번호판 z, y. 다른 모델은 bus-forms.js FORMS.at
const BUS_AT = [2.675, 1.55, 2.615, 2.66, 1.5, 1.02];
// 차 메시의 바퀴 축 찾기(접지면 타이어 색, 축 위치 최대 5개, 반지름, 휠 정점 표시). 예전 src/traffic/index.js wheelMat 앞부분 그대로
function wheelAxes(g) {
  const P = g.attributes.position, C = g.attributes.color, dk = i => !C || Mmax(C.getX(i), C.getY(i), C.getZ(i)) < 0.15, W = [];
  // 저폴리 타이어는 아래와 위 정점 사이가 비어 있다. 접지면의 색만 골라 펜더를 지름에 넣지 않는다.
  const tire = new Set(), colorKey = i => C && (Mround(C.getX(i) * 4096) * 1024 + Mround(C.getY(i) * 4096)) * 1024 + Mround(C.getZ(i) * 4096);
  for (let i = 0; i < P.count; i++) if (P.getY(i) < .05 && dk(i)) {
    W.push([P.getZ(i), Mabs(P.getX(i))]); if (P.getY(i) < .01) tire.add(colorKey(i));
  }
  W.sort((p, q) => p[0] - q[0]);
  const A = [], R = [], uB = [0, 0, 9];
  let xO = 0, frontX = 0;
  for (let i = 0, j; i < W.length; i = j) {
    for (j = i + 1; j < W.length && W[j][0] - W[j - 1][0] < 0.3; j++);
    const z = (W[i][0] + W[j - 1][0]) / 2; let xi = 9, xo = 0, top = 0;
    for (let k = i; k < j; k++) xi = Mmin(xi, W[k][1]), xo = Mmax(xo, W[k][1]);
    for (let k = 0; k < P.count; k++) {
      if (Mabs(P.getZ(k) - z) > .1 || P.getY(k) > 1.2) continue;
      const x = Mabs(P.getX(k));
      if (x >= xi - .002 && x <= xo + .002 && tire.has(colorKey(k))) top = Mmax(top, P.getY(k));
    }
    if (A.length < 5 && top > .3) A.push(z), R.push(top / 2), uB[2] = Mmin(uB[2], xi), xO = Mmax(xO, xo), frontX = (xi + xo) / 2;
  }
  R.sort((p, q) => p - q); uB[0] = uB[1] = R.length ? R[R.length >> 1] : 0;
  // 바퀴 정점 표시: 정점 위치로 이은 덩어리(타이어, 휠, 허브 같은 부품) 중 상자 중심이 축 중심에서 반지름의 20% 안이고
  // 상자가 바퀴 지름 안인 것만 고른다(캘리퍼, 펜더, 옆 표시등은 중심이 어긋나 빠짐). 표시는 색 파랑 값을 -(b+0.001)로 바꿔 두고
  // 셰이더가 abs로 되돌린다(메모리 그대로).
  if (C && A.length) {
    // 바퀴 둘레 상자 안 정점만 본다(불러올 때 차종당 수 ms). 상자 밖 정점과 이어진 덩어리는 차체라 뺀다.
    const N = P.count, par = new Int32Array(N).fill(-1), key = new Map(), I = g.index, n = I ? I.count : N, Rr = uB[1], bad = [];
    const f = v => { while (par[v] !== v) v = par[v] = par[par[v]]; return v; }, u = (a, b) => { a = f(a); b = f(b); if (a !== b) par[a] = b; };
    for (let v = 0; v < N; v++) {
      const x = Mabs(P.getX(v)), y = P.getY(v), z = P.getZ(v);
      if (x < uB[2] - 0.1 || x > xO + 0.1 || y > Rr * 2.3 || !A.some(a => Mabs(z - a) < Rr * 1.15)) continue;
      par[v] = v;
      const k = ((Mround(P.getX(v) * 500) + 2048) * 4096 + Mround(y * 500) + 2048) * 8192 + Mround(z * 500) + 4096, q = key.get(k);
      q === undefined ? key.set(k, v) : u(v, q);
    }
    for (let t = 0; t < n; t += 3) {
      const v0 = I ? I.getX(t) : t, v1 = I ? I.getX(t + 1) : t + 1, v2 = I ? I.getX(t + 2) : t + 2, c = (par[v0] >= 0) + (par[v1] >= 0) + (par[v2] >= 0);
      if (c === 3) u(v0, v1), u(v0, v2); else if (c) bad.push(v0, v1, v2);
    }
    const bb = new Map(), no = new Set();
    for (const v of bad) if (par[v] >= 0) no.add(f(v));
    // 바큇살과 볼트는 중심에서 벗어난 별도 조각이다. 휠 바깥 면 안에 완전히 든 조각만 같이 돌린다.
    for (let v = 0; v < N; v++) if (par[v] >= 0) {
      const r = f(v), x = Mabs(P.getX(v)), y = P.getY(v), z = P.getZ(v);
      let b = bb.get(r); if (!b) bb.set(r, b = [9, -9, 99, -99]);
      b[0] = Mmin(b[0], y); b[1] = Mmax(b[1], y); b[2] = Mmin(b[2], z); b[3] = Mmax(b[3], z);
      if (Mabs(x - xO) > .04) b[4] = 1;
      const d = Msqrt(Mmin(...A.map(a => (z - a) * (z - a))) + (y - uB[0]) * (y - uB[0]));
      b[5] = Mmin(b[5] ?? 9, d); b[6] = Mmax(b[6] ?? 0, d);
    }
    const ok = new Set();
    for (const [r, b] of bb) if (!no.has(r)) {
      const center = Mabs((b[0] + b[1]) / 2 - uB[0]) < Rr * .2;
      const face = !b[4] && Mmax(uB[0] - b[0], b[1] - uB[0]) < Rr * .72;
      // 입체 살은 허브에서 림까지 뻗고 안쪽으로 깊다. 캘리퍼는 허브에 닿지 않아 빠진다.
      if (b[5] < Rr * .3 && b[6] < Rr * .8 || A.some(z => center && Mabs((b[2] + b[3]) / 2 - z) < Rr * .2 || face && Mmax(z - b[2], b[3] - z) < Rr * .72)) ok.add(r);
    }
    for (let v = 0; v < N; v++) if (par[v] >= 0 && ok.has(f(v))) C.setZ(v, -C.getZ(v) - 0.001);
    C.needsUpdate = true;
  }
  const wb = A.length > 1 ? Mmax(...A) - Mmin(...A) : 0;
  // 앞바퀴 조향축은 타이어 안쪽 모서리가 아니라 접지면의 가운데에 있다.
  uB[2] = frontX < .1 ? 0 : frontX;
  while (A.length < 5) A.push(99);
  // [BLDG-A] lamp cut uZ (traffic-meta veh[1] Z): vehicles under 4.6 m (small car, hatchback, scooters) use half length - 0.3 m, as the
  // fixed 2 m cut left their head and tail lamps dark at night; 0 = the old 2 m (scripts/patches/small-lamps.mjs)
  let zM = 0; for (let i = 0; i < P.count; i++) zM = Mmax(zM, Mabs(P.getZ(i)));
  return { A, uB, wb, zM };
}
// 바퀴 굴림: 차종 정점에서 바퀴(바닥 근처 어두운 정점, 축마다 z로 묶음)를 찾아 축 z(최대 5개), 중심 높이, 반지름, 앞바퀴 중심 x를
// 재질 uniform으로 두고, 셰이더가 aSig 소수부(바퀴 위상)만큼 바퀴 정점을 돌리고 휠에 바큇살 무늬를 그린다. 새 버퍼,텍스처 없음.
function wheelMat(base, g, name, TM, lowSpec, far) {
  const { A, uB, wb, zM } = wheelAxes(g), m = base.clone(), f = base.onBeforeCompile;
  // 등을 가르는 앞뒤 거리: 이륜차(반길이 1 m 미만)는 전조등이 핸들에 있어 더 안쪽이다.
  // 9 m 마을버스는 앞유리가 다른 버스보다 안쪽이다. 음수는 등이 아니라 유리를 가르는 자리다(veh.1.glsl b).
  const uZ = zM < 2.3 ? zM - (zM < 1 ? 0.42 : 0.3) : name === 'traffic-villageBus' ? -4.05 : 0;
  // MeshStandardMaterial.copy resets defines. Preserve the GLB paint mask on detailed vehicle trim.
  if (base.defines.TGLB) m.defines.TGLB = base.defines.TGLB;
  // The last number of the head lamps is where their slots end. Extra cars of a busy street (index.js) have slots after the parked ones:
  // all that drive are lit, parked cars say so themselves (pkd in the shader). 0 = this kind has no lamps of its own.
  const lens = TM.roadLens?.[name]?.slice() || [0, 0, 0, 0, 0, 0, 0, 0]; lens[3] = lens[7] ? 2048 : 0;
  m.onBeforeCompile = s => {
    f(s);
    const U = s.uniforms, none = () => [0, 0, 0, 0, 0, 0, 0, 0];
    U.uA = { value: A }; U.uW = { value: uB }; U.uZ = { value: uZ }; U.uLens = { value: lens };
    if (g.busRows) U.uBusRows.value = g.busRows;
    U.uBusAt = { value: g.busAt || BUS_AT };
    U.uCab = { value: cabinBox(g.cabOf || g, name) || none().slice(2) };
  };
  // glazing shows the cabin, glazing and paint mirror the building fronts (traffic-ext/car-cabin.js, veh shader CAR_CABIN).
  // CAR_SEATS: solid seats and people (cars, vans, lorries); a coach keeps its rows of cut-outs, a city bus has a room of its own.
  // far: beyond 60 m no cabin is drawn, and all kinds keep one shader, so that they stay one draw (app-ext/car-draw.js)
  if (!lowSpec) { m.defines.CAR_CABIN = 1; if (/Bus/.test(name)) m.defines.CAR_BUS = 1; else if (far || !name.endsWith('coach')) m.defines.CAR_SEATS = 1; }
  return Object.assign(m, { uZ, wR: uB[1] || 0.33, wA: A, wB: wb, halfTrack: uB[2] });
}
