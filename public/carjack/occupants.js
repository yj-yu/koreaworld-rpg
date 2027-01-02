// 탈것 안의 사람과 유리 (번들 밖 모듈). carjack.js(내가 모는 차, 택시 손님)와 online/univ-online.js(친구의 차)가 쓴다.
// 옆 유리는 차체와 한 메시인 불투명 삼각형이라 안이 보이지 않는다. 사람이 탄 동안만 유리 삼각형을 차체에서 빼
// 투명한 메시 하나로 모아 그린다. 굽은 모델, 재질, 셰이더는 그대로 두므로 빈 차와 거리의 차는 달라지지 않는다.
// 좌표는 모델 좌표(m): 앞 +z, 왼쪽(운전석) +x, 위 +y. 좌석은 모델에 구워 둔 userData.seats를 쓴다.
const { min, max, abs } = Math;

// 운전대 중심 [y, z]: scripts/lib/fleet-bake의 cars.js interior(), trucks.js cabin(), buses.js 좌석이 그리는 자리.
// roof: 앉은 머리가 닿지 않아야 할 천장, floor: 발을 두는 바닥. 없으면 제원에서 어림한다
// Police car and pickup floors are estimated 18 mm above the baked underbody (cars.js underbody).
export const CABIN = {
  sedan_c: { wheel: [.837, .54] }, sedan_l: { wheel: [.866, .60] }, sedan_mid: { wheel: [.846, .58] }, police_ev: { wheel: [.934, .78], floor: .28 },
  suv_c: { wheel: [.932, .56] }, suv_mid: { wheel: [.962, .54] }, suv_ev: { wheel: [.911, .68] }, kcar_box: { wheel: [.878, .80] },
  pickup_ev: { wheel: [.993, 1.36], floor: .39 }, roadster: { wheel: [.674, .42], floor: .16 }, roadster_open: { wheel: [.71, .20], floor: .18 },
  cab_2s: {}, // 자율주행차라 운전대가 없다
  ambulance: { wheel: [.96, .90] },
  truck_1t: { wheel: [1.24, 1.77], rim: .2, lean: -.95, roof: 1.92, floor: .66, seats: [[.5, .67, 1.27], [-.5, .67, 1.27]] },
  snowplow: { wheel: [1.953, 1.831], rim: .21, lean: -.95, roof: 2.68, floor: 1.05 },
  firetruck: { wheel: [1.65, 3.60], rim: .2, lean: -.95, roof: 2.42, floor: 1.14, seats: [[.62, 1.22, 3.0], [-.62, 1.22, 3.0]] },
  swat: { wheel: [1.70, .80], rim: .2, lean: -.95, roof: 2.36, floor: .97, seats: [[.5, 1.2, .30], [-.5, 1.2, .30]] },
  shuttle: { wheel: [1.20, 4.66], roof: 2.7, floor: .46 },
  // 기체 좌석과 조종간: scripts/lib/craft/aircraft-models.mjs
  plane_4s: { wheel: [1.33, 1.60], grip: .11, lean: 0, back: .05, roof: 1.98, floor: .77, seats: [[.26, .88, .78], [-.26, .88, .78], [.24, .88, -.12], [-.24, .88, -.12]] },
  heli: { stick: [1.16, 1.46], roof: 2.02, floor: .72, seats: [[.4, .84, .98], [-.4, .84, .98], [.5, .84, -.12], [0, .84, -.12], [-.5, .84, -.12]] },
  airliner: { roof: 5.17, floor: 3.65, seats: [[.55, 3.95, 17.45], [-.55, 3.95, 17.45]] }, // 옆 조종간이라 손은 무릎께에 둔다
  // 어선: 조타실이 방으로 된 모형만 userData.seat(앉는 면)과 있으면 userData.wheel(타륜 [y, z])을 준다. 없으면 앉히지 않는다
  fishing_boat: { roof: 2.95, floor: .82 },
};

/** 차 한 대의 좌석표. n번째 자리: 0 운전석, 1 조수석, 2부터 뒤. own: 사양을 빌린 거리 차의 제 좌석표(door-spot.js CABS) */
export function cabinOf(id, model, spec, own = null) {
  const c = own || CABIN[id], u = model?.userData, seats = c?.seats || u?.seats || u?.seat && [u.seat];
  if (!c || !seats?.length) return null;
  const top = spec.height - .05, axle = u?.wheelContact;
  return { ...c, arch: axle ? axle.front - axle.r : null, wheel: c.wheel || !own && u?.wheel, seats, floor: c.floor ?? spec.height * .16, roofOver: x => (c.roof ? () => c.roof : roofLine(model, x, top)) };
}
// 승용차의 지붕은 뒤로 갈수록 낮아진다. x 자리에서 z마다 가장 낮은 천장을 모델에서 잰다
function roofLine(model, x, top) {
  const tris = [];
  for (const o of model.children) {
    const P = o.isMesh && /^(body|windscreen|soft-top|cabin-glass)$/.test(o.name) && o.geometry.attributes.position; if (!P) continue;
    const ix = o.geometry.index?.array, n = ix ? ix.length : P.count;
    for (let t = 0; t < n; t += 3) {
      const [a, b, c] = [0, 1, 2].map(k => { const i = ix ? ix[t + k] : t + k; return [P.getX(i) + o.position.x, P.getY(i) + o.position.y, P.getZ(i) + o.position.z]; });
      if (max(a[1], b[1], c[1]) > top * .72 && min(a[0], b[0], c[0]) <= x && max(a[0], b[0], c[0]) >= x) tris.push([a, b, c]);
    }
  }
  return z => {
    let y = top;
    // 머리 앞뒤로 10 cm까지 본다. 좌석 등받이보다 낮은 면은 천장이 아니다
    for (const q of [z - .1, z, z + .1]) for (const [a, b, c] of tris) {
      const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (abs(d) < 1e-9) continue;
      const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (q - c[2])) / d, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (q - c[2])) / d;
      if (u >= 0 && v >= 0 && u + v <= 1) { const h = u * a[1] + v * b[1] + (1 - u - v) * c[1]; if (h > top * .85) y = min(y, h - .025); }
    }
    return y;
  };
}

/** 택시 손님은 오른쪽 뒤에, 두 번째 손님은 왼쪽 뒤에 앉는다. 뒤가 없으면 조수석 */
export const guestSeat = (cabin, k = 0) => (cabin.seats.length > 3 ? [3, 2, 1][k] : cabin.seats.length > 1 ? 1 : -1);

// 모델 좌표(x, y, z)에 앞을 보고 앉도록 물체를 놓는다. 부모가 차가 아니어도 된다
export function placeAt(THREE, o, model, x, y = 0, z = 0) {
  const up = o.parent, q = placeAt.q ||= new THREE.Quaternion();
  model.updateWorldMatrix(true, false); model.localToWorld(o.position.set(x, y, z)); model.getWorldQuaternion(o.quaternion);
  if (!up) return;
  up.updateWorldMatrix(true, false); up.worldToLocal(o.position); o.quaternion.premultiply(up.getWorldQuaternion(q).invert());
}
// 운전자는 등받이에 기대앉는다: 엉덩이를 좌석 안쪽으로 BACK만큼 들이고 등을 recline만큼 눕힌다. 두 손은 모형의 운전대 테를 잡는다
// (public/people/gestures.js steer). rim: 반지름, lean: 테 위쪽이 앞으로 누운 각도(모형 그대로), wheel이 REACH보다 멀면 손은 편한 자리에 둔다.
const SIT = .3, RIM = .175, LEAN = -.41, BACK = .07, REACH = .95;
/** 앉은 자리: 모델 좌표의 발밑 { x, y, z, sit }과 운전 자세의 값 arg. size: 몸의 크기 */
export function seatSpot(cabin, i, drives, size = 1) {
  const seat = cabin.seats[i], car = drives && cabin.wheel && !cabin.roof, far = car ? min(1, max(0, (cabin.wheel[1] - seat[2] - .42) / .2)) : 0, back = cabin.back ?? (car ? .6 - .25 * far : .35), z = seat[2] - (drives ? BACK * (1 - far) : 0); // 운전대가 멀면 몸을 세워 다가앉는다
  // 앉은 머리(관절이 발밑에서 1.07 m, 앞으로 .3 m, 기대앉으면 .05 m, 머리끝까지 .16 m)가 천장에 닿으면 그만큼 좌석에 더 깊이 앉는다
  const free = seat[1] + .09 - SIT, y = free - min(.34, max(0, free + 1.23 * size - cabin.roofOver(seat[0])(z + (car ? .05 : .3) * size)));
  const at = cabin.wheel && cabin.wheel[1] - z < REACH ? cabin.wheel : null, arg = { back };
  if (drives && at) Object.assign(arg, { hub: [0, (at[0] - y) / size, (at[1] - z) / size], rim: (cabin.grip || cabin.rim || RIM) / size, lean: cabin.lean ?? LEAN });
  // A low roof lowers the seated origin. Keep the floor and the front wheel arch in place.
  // Use seat heights so players and visitors can convert both distances to their own body units.
  if (drives && !cabin.roof && Number.isFinite(cabin.floor)) arg.footwell = { floor: (cabin.floor - y) / SIT, arch: cabin.arch > z ? (cabin.arch - z) / SIT : 0 };
  return { x: seat[0], y, z, sit: SIT, arg };
}
/** n { o: 놓을 물체, d: 아바타 한 벌(avatar.js makeDouble) }을 i번 자리에 앉힌다. 앉는 자세는 몸이 스스로 정한다. 앉혔으면 true */
export function sitIn(THREE, n, model, cabin, i, drives, dt, turn = 0) {
  const { o, d } = n, seat = cabin.seats[i]; if (!d || !seat) return false;
  if (n.seat !== seat || n.drives !== drives) { n.seat = seat; n.drives = drives; n.spot = seatSpot(cabin, i, drives, d.obj.scale.y); }
  const { x, y, z, sit, arg } = n.spot; placeAt(THREE, o, model, x, y, z);
  if (drives) { arg.turn = turn; n.atWheel ||= d.acts.start('drive'); if (n.atWheel) n.atWheel.arg = arg; }
  d.step(dt, 0, undefined, { sit: true, st: { seatHeight: sit }, gesture: 'none', yaw: 0 });
  return true;
}

// ---- 유리 ----
// 유리 삼각형: 차체 재질이 유리로 나눈 정점(aCoat 2, src/fleet/exterior.js), 트럭과 소방차는 어두운 청록 유리색
function isGlass(g, i, dy, truck) {
  if (g.attributes.aCoat?.getX(i) === 2) return true;
  const c = g.attributes.color;
  if (!truck || !c || g.attributes.position.getY(i) + dy < .9) return false;
  const r = c.getX(i), v = c.getY(i), b = c.getZ(i);
  return v < .17 && v > .001 && abs(v - b) < .0006 && r > v * .4 && r < v * .64;
}
let paneMat = null;

// 트럭, 소방차, 셔틀의 유리는 뚫지 않은 벽 위에 붙인 판이다. 유리 바로 뒤(12 cm)에서 바깥을 보는 벽을 유리 모양대로 오려 낸다.
const SOLID = /^(truck_1t|firetruck|swat|shuttle)$/, DEEP = .12;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
// 유리 삼각형(점 셋) -> 볼록한 판들 { n: 바깥 방향, d, edges: [[법선, 거리]] }. 이어진 평평한 삼각형은 한 판으로 묶는다
function plates(tris) {
  const N = tris.map(t => unit(cross(sub(t[1], t[0]), sub(t[2], t[0])))), up = tris.map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, at = new Map();
  tris.forEach((t, i) => { for (const p of t) { const k = p.map(v => Math.round(v * 1e3)).join(), l = at.get(k) || at.set(k, []).get(k); for (const j of l) if (dot(N[find(i)], N[find(j)]) > .9998) up[find(i)] = find(j); l.push(i); } });
  const groups = new Map(); tris.forEach((t, i) => { const r = find(i); (groups.get(r) || groups.set(r, []).get(r)).push(i); });
  const out = [], plate = (n, loop) => { // loop: 반시계 방향 볼록 다각형
    const edges = loop.map((p, i) => { const e = unit(cross(n, sub(loop[(i + 1) % loop.length], p))); return [e, dot(e, p) - .002]; }), lo = [9, 9, 9], hi = [-9, -9, -9];
    for (const p of loop) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], p[k] - DEEP); hi[k] = max(hi[k], p[k] + DEEP); }
    out.push({ n, d: dot(n, loop[0]), edges, lo, hi });
  };
  for (const list of groups.values()) {
    const n = N[find(list[0])], u = unit(abs(n[1]) < .9 ? cross([0, 1, 0], n) : [1, 0, 0]), v = cross(n, u);
    const pts = list.flatMap(i => tris[i]).map(p => [dot(p, u), dot(p, v), p]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), half = q => { const h = []; for (const p of q) { while (h.length > 1 && turn(h.at(-2), h.at(-1), p) <= 1e-7) h.pop(); h.push(p); } h.pop(); return h; };
    const hull = [...half(pts), ...half(pts.reverse())], area = l => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
    const real = list.reduce((s, i) => { const [a, b, c] = tris[i]; return s + Math.hypot(...cross(sub(b, a), sub(c, a))) / 2; }, 0);
    if (hull.length > 2 && real > .985 * area(hull)) plate(n, hull.map(p => p[2])); else for (const i of list) plate(N[i], tris[i]);
  }
  return out;
}
// 꼭짓점 { p, w: 원래 삼각형의 세 점 비율 }으로 된 다각형에서 판에 가린 만큼을 뺀 나머지
function minus(poly, plate) {
  const rest = []; let inner = poly;
  for (const [e, d] of plate.edges) {
    const inn = [], outer = [];
    for (let i = 0; i < inner.length; i++) {
      const a = inner[i], b = inner[(i + 1) % inner.length], s = dot(e, a.p) - d, t = dot(e, b.p) - d;
      (s >= 0 ? inn : outer).push(a);
      if (s >= 0 !== t >= 0) { const f = s / (s - t), m = { p: a.p.map((v, k) => v + (b.p[k] - v) * f), w: a.w.map((v, k) => v + (b.w[k] - v) * f) }; inn.push(m); outer.push(m); }
    }
    if (outer.length > 2) rest.push(outer);
    if (inn.length < 3) return null; // 겹치지 않는다
    inner = inn;
  }
  return rest;
}
/** 벽 삼각형 하나(model 좌표 점 셋)를 판들로 오린 조각. 손대지 않았으면 null */
export function carve(tri, list) {
  const n = unit(cross(sub(tri[1], tri[0]), sub(tri[2], tri[0]))), lo = [0, 1, 2].map(k => min(tri[0][k], tri[1][k], tri[2][k])), hi = [0, 1, 2].map(k => max(tri[0][k], tri[1][k], tri[2][k]));
  let parts = null;
  for (const q of list) {
    if (lo.some((v, k) => v > q.hi[k] || hi[k] < q.lo[k]) || dot(n, q.n) < .5) continue;
    const depth = tri.map(p => q.d - dot(q.n, p));
    if (max(...depth) < -.03 || min(...depth) > DEEP) continue;
    const next = []; let hit = false;
    for (const p of parts || [tri.map((p, i) => ({ p, w: [0, 1, 2].map(k => +(k === i)) }))]) { const r = minus(p, q); if (r) { hit = true; next.push(...r); } else next.push(p); }
    if (hit) parts = next;
  }
  return parts;
}
export { plates };

// 겉모습 하나를 유리와 나머지로 나눈다. 오래 걸리는 차(셔틀 0.15초)는 여러 프레임에 나눠 하도록 중간중간 쉰다.
// 결과: { parts: 메시 순서 -> { to: 유리를 뺀 형상(모두 유리면 null), own: 정점 자료가 따로인지 }, P, N: 유리 }
function* build(THREE, ext, id, list) {
  const truck = /^(truck_1t|firetruck|swat)$/.test(id), P = [], N = [], tris = [], parts = new Map(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), inv = new THREE.Matrix4(), solid = SOLID.test(id);
  ext.updateWorldMatrix(true, true); inv.copy(ext.matrixWorld).invert();
  const rels = list.map(o => inv.clone().multiply(o.matrixWorld)); // 달리는 동안 이어서 해도 차 안의 자리는 같다
  for (let m = 0; m < list.length; m++) {
    const o = list[m], g = o.geometry, A = g.attributes, count = A.position?.count; if (!count) continue;
    const every = o.name === 'windscreen', ix = g.index?.array, n = ix ? ix.length : count, body = [], glass = [], mark = new Uint8Array(count);
    for (let i = 0; i < count; i++) mark[i] = every && !(g.userData.cracked && A.aCoat?.getX(i) === 0) || isGlass(g, i, o.position.y, truck) ? 1 : 0; // 하얗게 갈라진 조각은 비치지 않는다(app-ext/car-dents.js)
    yield;
    for (let t = 0; t < n; t += 3) { const x = ix ? ix[t] : t, y = ix ? ix[t + 1] : t + 1, z = ix ? ix[t + 2] : t + 2; (mark[x] && mark[y] && mark[z] ? glass : body).push(x, y, z); }
    if (!glass.length) continue;
    const e = rels[m]; nm.getNormalMatrix(e);
    const from = P.length;
    for (const i of glass) {
      v.fromBufferAttribute(A.position, i).applyMatrix4(e); P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
    }
    if (solid) for (let k = from; k < P.length; k += 9) tris.push([P.slice(k, k + 3), P.slice(k + 3, k + 6), P.slice(k + 6, k + 9)]);
    if (!body.length) { parts.set(m, { to: null }); continue; }
    const to = new THREE.BufferGeometry();
    for (const k in A) to.setAttribute(k, A[k]);
    to.setIndex(new THREE.BufferAttribute(count > 65535 ? new Uint32Array(body) : new Uint16Array(body), 1));
    to.boundingSphere = g.boundingSphere; to.boundingBox = g.boundingBox;
    parts.set(m, { to, own: false }); yield;
  }
  if (tris.length) { const glass = plates(tris); yield; yield* openWalls(THREE, list, rels, glass, parts); }
  return { parts, P: new Float32Array(P), N: new Float32Array(N) };
}
// 벽을 오려 내고, 남은 조각은 같은 메시에 다시 붙인다
function* openWalls(THREE, list, rels, glass, parts) {
  // 앞뒤 0.5 m 칸마다 닿는 유리판을 모아 두고, 상자가 겹치는 판만 정밀 계산에 넘긴다
  const bins = new Map(), bin = z => Math.floor(z * 2);
  for (const q of glass) for (let b = bin(q.lo[2]); b <= bin(q.hi[2]); b++) (bins.get(b) || bins.set(b, []).get(b)).push(q);
  const lo = [0, 1, 2].map(k => min(...glass.map(q => q.lo[k]))), hi = [0, 1, 2].map(k => max(...glass.map(q => q.hi[k])));
  for (let m = 0; m < list.length; m++) {
    const s = parts.get(m), g = s?.to || list[m].geometry, P = g.attributes.position;
    if (!P?.count || !g.index || s && !s.to) continue;
    const ix = g.index.array, e = rels[m].elements, W = new Float32Array(P.count * 3), keep = [], bits = [];
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); for (let k = 0; k < 3; k++) W[i * 3 + k] = e[k] * x + e[4 + k] * y + e[8 + k] * z + e[12 + k]; }
    const a = [0, 0, 0], b = [0, 0, 0];
    for (let t = 0; t < ix.length; t += 3) {
      if (!(t % 384)) yield;
      const c = [ix[t], ix[t + 1], ix[t + 2]]; let out = false, by = null;
      for (let k = 0; k < 3; k++) { const x = W[c[0] * 3 + k], y = W[c[1] * 3 + k], z = W[c[2] * 3 + k]; a[k] = min(x, y, z); b[k] = max(x, y, z); out ||= a[k] > hi[k] || b[k] < lo[k]; }
      if (!out) {
        by = new Set();
        for (let z = bin(a[2]); z <= bin(b[2]); z++) for (const q of bins.get(z) || []) if (a[0] <= q.hi[0] && b[0] >= q.lo[0] && a[1] <= q.hi[1] && b[1] >= q.lo[1] && a[2] <= q.hi[2] && b[2] >= q.lo[2]) by.add(q);
      }
      const cut = by?.size && carve(c.map(i => [W[i * 3], W[i * 3 + 1], W[i * 3 + 2]]), [...by]);
      if (!cut) keep.push(c[0], c[1], c[2]); else for (const p of cut) for (let k = 2; k < p.length; k++) bits.push([c, p[0].w], [c, p[k - 1].w], [c, p[k].w]);
    }
    if (keep.length === ix.length) continue;
    let to = s?.to;
    if (!to) { to = new THREE.BufferGeometry(); to.boundingSphere = g.boundingSphere; to.boundingBox = g.boundingBox; parts.set(m, { to, own: false }); }
    const size = P.count, more = bits.length;
    for (const k in g.attributes) {
      const A = g.attributes[k], z = A.itemSize;
      // 바퀴와 경광등 값은 차 한 대마다 갱신된다. 창틀 정점에 복사하면 움직임이 멈춘다.
      if (!more || A.isInstancedBufferAttribute) { to.setAttribute(k, A); continue; }
      const out = new A.array.constructor((size + more) * z); out.set(A.array.subarray(0, size * z));
      // 재질 번호(aCoat)는 섞지 않는다
      for (let i = 0; i < more; i++) { const [c, w] = bits[i]; for (let j = 0; j < z; j++) out[(size + i) * z + j] = k === 'aCoat' ? A.array[c[0] * z + j] : A.array[c[0] * z + j] * w[0] + A.array[c[1] * z + j] * w[1] + A.array[c[2] * z + j] * w[2]; }
      to.setAttribute(k, new THREE.BufferAttribute(out, z, A.normalized));
    }
    for (let i = 0; i < more; i++) keep.push(size + i);
    to.setIndex(new THREE.BufferAttribute(size + more > 65535 ? new Uint32Array(keep) : new Uint16Array(keep), 1));
    if (more) parts.get(m).own = true;
    yield;
  }
}
// 나눈 형상은 마지막 네 가지를 남겨 두어, 다시 타거나 거리에 따라 형상이 바뀔 때 새로 나누지 않는다
const made = new Map(), KEEP = 4;
function free(r) {
  if (r.uses) return; // 쓰는 중이면 hide()가 놓는다
  r.glass?.dispose(); r.glass = null;
  for (const { to, own } of r.parts.values()) if (to) {
    // 차체에서 빌린 버퍼는 잘라 낸 형상과 함께 해제하지 않는다.
    for (const n in to.attributes) if (!own || to.attributes[n].isInstancedBufferAttribute) to.deleteAttribute(n);
    to.dispose();
  }
  r.parts.clear();
}
function store(key, r, list) {
  r.uses = 0; made.set(key, r);
  // 거리 차의 겉모습처럼 원래 형상이 버려지면 나눈 것도 버린다
  const gone = () => { for (const g of r.from) g.removeEventListener('dispose', gone); if (made.get(key) === r) made.delete(key); r.dead = true; free(r); };
  r.from = new Set(list.map(o => o.geometry)); for (const g of r.from) g.addEventListener('dispose', gone);
  for (const old of [...made.values()]) { if (made.size <= KEEP) break; if (!old.uses && old !== r) old.gone(); }
  r.gone = gone;
  return r;
}

/** 차 한 대의 유리를 투명하게. show(겉모습, 차 id)를 매 프레임 부르고, 사람이 내리면 hide(). 다 되면 true */
export function createPanes(THREE, budget = 3) {
  let shell = null, pane = null, key = '', now = null, job = null, swaps = new Map(), hidden = [];
  function hide() {
    job = null; if (!shell) return;
    for (const [o, { from, to }] of swaps) if (o.geometry === to) o.geometry = from;
    for (const o of hidden) o.visible = true;
    pane?.removeFromParent(); if (now) { now.uses--; if (now.dead) free(now); }
    swaps = new Map(); hidden = []; shell = pane = now = null; key = '';
  }
  const list = [];
  function show(ext, id) {
    // The plough already has a separate translucent pane and animated blade.
    if (ext.plough) { hide(); return true; }
    // 거리에 따라 형상이 바뀌면(fleet-light.js) 새 형상에서 다시 나눈다
    let k = id; list.length = 0;
    ext.traverse(o => { if (o.isMesh && !o.userData.pane) { list.push(o); k += '|' + (swaps.get(o)?.to === o.geometry ? swaps.get(o).from : o.geometry).id; } });
    if (shell === ext && k === key) return true;
    if (shell) hide();
    let r = made.get(k);
    if (!r) {
      if (job?.key !== k || job.ext !== ext) job = { key: k, ext, run: build(THREE, ext, id, [...list]) };
      const end = performance.now() + budget; let step;
      do step = job.run.next(); while (!step.done && performance.now() < end);
      if (!step.done) return false;
      r = store(k, step.value, list);
    }
    job = null; shell = ext; key = k; now = r; r.uses++;
    for (const [m, { to }] of r.parts) {
      const o = list[m];
      if (to) { swaps.set(o, { from: o.geometry, to }); o.geometry = to; } else if (o.visible) { o.visible = false; hidden.push(o); }
    }
    if (!r.P.length) return true;
    if (!r.glass) { r.glass = new THREE.BufferGeometry(); r.glass.setAttribute('position', new THREE.BufferAttribute(r.P, 3)); r.glass.setAttribute('normal', new THREE.BufferAttribute(r.N, 3)); }
    // 앞유리 70 %, 앞 옆유리 40 % 안팎의 가시광선 투과율 사이로 둔 한 값(추정)
    paneMat ||= new THREE.MeshStandardMaterial({ color: 0x0b1216, roughness: .06, metalness: 0, transparent: true, opacity: .42, depthWrite: false });
    pane = new THREE.Mesh(r.glass, paneMat); pane.name = 'cabin-glass'; pane.userData.pane = true; pane.raycast = () => {};
    ext.add(pane);
    return true;
  }
  return { show, hide, get on() { return !!shell; }, get mesh() { return pane; } };
}
