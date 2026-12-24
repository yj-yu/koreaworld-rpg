// 탈것 안의 사람과 유리 (번들 밖 모듈). carjack.js(내가 모는 차, 택시 손님)와 online/univ-online.js(친구의 차)가 쓴다.
// 옆 유리는 차체와 한 메시인 불투명 삼각형이라 안이 보이지 않는다. 사람이 탄 동안만 유리 삼각형을 차체에서 빼
// 투명한 메시 하나로 모아 그린다. 굽은 모델, 재질, 셰이더는 그대로 두므로 빈 차와 거리의 차는 달라지지 않는다.
// 좌표는 모델 좌표(m): 앞 +z, 왼쪽(운전석) +x, 위 +y. 좌석은 모델에 구워 둔 userData.seats를 쓴다.
const { min, max, abs, sqrt, PI } = Math;

// 운전대 중심 [y, z]: scripts/lib/fleet-bake의 cars.js interior(), trucks.js cabin(), buses.js 좌석이 그리는 자리.
// roof: 앉은 머리가 닿지 않아야 할 천장, floor: 발을 두는 바닥. 없으면 제원에서 어림한다
export const CABIN = {
  sedan_c: { wheel: [.837, .54] }, sedan_l: { wheel: [.866, .60] }, sedan_mid: { wheel: [.846, .58] }, police_ev: { wheel: [.934, .78] },
  suv_c: { wheel: [.932, .56] }, suv_mid: { wheel: [.962, .54] }, suv_ev: { wheel: [.911, .68] }, kcar_box: { wheel: [.878, .80] },
  pickup_ev: { wheel: [.993, 1.36] }, roadster: { wheel: [.674, .42], floor: .16 }, roadster_open: { wheel: [.71, .20], floor: .18 },
  cab_2s: {}, // 자율주행차라 운전대가 없다
  ambulance: { wheel: [1.025, 1.805], roof: 2.0, floor: .5 },
  truck_1t: { wheel: [1.24, 1.77], roof: 1.92, floor: .66, seats: [[.5, .67, 1.27], [-.5, .67, 1.27]] },
  firetruck: { wheel: [1.65, 3.60], roof: 2.42, floor: 1.14, seats: [[.62, 1.22, 3.0], [-.62, 1.22, 3.0]] },
  swat: { wheel: [1.70, .80], roof: 2.36, floor: .97, seats: [[.5, 1.2, .30], [-.5, 1.2, .30]] },
  shuttle: { wheel: [1.20, 4.66], roof: 2.7, floor: .46 },
  // 기체 좌석과 조종간: scripts/lib/craft/aircraft-models.mjs
  plane_4s: { wheel: [1.33, 1.60], grip: .11, roof: 1.98, floor: .77, seats: [[.26, .88, .78], [-.26, .88, .78], [.24, .88, -.12], [-.24, .88, -.12]] },
  heli: { stick: [1.16, 1.46], roof: 2.02, floor: .72, seats: [[.4, .84, .98], [-.4, .84, .98], [.5, .84, -.12], [0, .84, -.12], [-.5, .84, -.12]] },
  airliner: { roof: 5.17, floor: 3.65, seats: [[.55, 3.95, 17.45], [-.55, 3.95, 17.45]] }, // 옆 조종간이라 손은 무릎께에 둔다
  // 어선: 조타실이 방으로 된 모형만 userData.seat(앉는 면)과 있으면 userData.wheel(타륜 [y, z])을 준다. 없으면 앉히지 않는다
  fishing_boat: { roof: 2.95, floor: .82 },
};

/** 차 한 대의 좌석표. n번째 자리: 0 운전석, 1 조수석, 2부터 뒤 */
export function cabinOf(id, model, spec) {
  const c = CABIN[id], u = model?.userData, seats = c?.seats || u?.seats || u?.seat && [u.seat];
  if (!c || !seats?.length) return null;
  const top = spec.height - .05;
  return { ...c, wheel: c.wheel || u?.wheel, seats, floor: c.floor ?? spec.height * .16, roofOver: x => (c.roof ? () => c.roof : roofLine(model, x, top)) };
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

// w: 아바타(스킨 메시들이 뼈대 하나를 같이 쓴다). 좌석에 앉은 자세를 한 번 풀고, 매 프레임 apply()로 뼈에 쓴다.
// 뿌리(발밑)는 좌석의 x, 높이 0, z 0이다. 다른 뼈대(실사풍 인물)면 undefined
export function fitSeat(THREE, w, cabin, i, drives) {
  const mesh = w.getObjectByProperty('isSkinnedMesh', true), sk = mesh?.skeleton, root = sk?.bones.findIndex(o => o.name === 'Root');
  if (!(root >= 0)) return;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), bend = a => Q().setFromAxisAngle(V(1), a);
  const scale = w.scale.clone(), local = (x, y, z) => V(x, y, z).divide(scale), rest = {}, turn = {}, pos = {};
  sk.bones.forEach((b, k) => {
    const point = V(), q = Q();
    sk.boneInverses[k].clone().invert().premultiply(sk.boneInverses[root]).decompose(point, q, V());
    rest[b.name] = { point, q };
  });
  if (!rest.UpperLegL || !rest.WristR || !rest.Middle2L || !rest.FootL || !rest.Head) return;
  // 머리카락과 모자까지의 높이
  let crown = 0;
  const M = new THREE.Matrix4(), B = new THREE.Box3();
  w.traverse(o => { if (o.isSkinnedMesh && o.visible) { o.geometry.boundingBox || o.geometry.computeBoundingBox(); crown = max(crown, B.copy(o.geometry.boundingBox).applyMatrix4(M.multiplyMatrices(sk.boneInverses[root], o.bindMatrix)).max.y); } });
  const tall = min(.42, max(.2, crown - rest.Head.point.y));
  const delta = (a, b) => rest[b].point.clone().sub(rest[a].point);
  // 길이가 정해진 두 뼈를 start에서 target까지, pole 쪽으로 굽혀 놓는다
  function reach(a, b, c, start, target, pole) {
    const u = delta(a, b), v = delta(b, c), axis = target.clone().sub(start), l = u.length(), r = v.length();
    const d = min(max(axis.length(), abs(l - r) + 1e-4), l + r - 1e-4), t = (d * d + l * l - r * r) / (2 * d);
    axis.normalize();
    const mid = pole.projectOnPlane(axis).setLength(sqrt(max(0, l * l - t * t))).addScaledVector(axis, t), end = axis.multiplyScalar(d);
    turn[a] = Q().setFromUnitVectors(u.normalize(), mid.clone().normalize());
    turn[b] = Q().setFromUnitVectors(v.normalize(), end.clone().sub(mid).normalize());
    return end.add(start);
  }
  const [sx, sy, sz] = cabin.seats[i], roof = cabin.roofOver(sx), hips = rest.UpperLegL.point.clone().lerp(rest.UpperLegR.point, .5);
  const chain = ['Hips', 'Abdomen', 'Torso', 'Chest', 'Neck'].filter(n => rest[n]);
  const carried = name => { // 엉덩이에서 등뼈를 따라 올라간 자리
    const p = delta('Body', 'Hips').add(pos.Body), to = name === 'Head' ? chain : chain.filter(n => n !== 'Neck');
    for (let k = 0; k < to.length; k++) p.add(delta(to[k], to[k + 1] || name).applyQuaternion(turn[to[k]]));
    return p;
  };
  // 방석에 앉아 등받이에 기댄다. 머리가 천장에 닿으면 먼저 조금 더 가라앉고, 그다음 등받이에 묻히지 않게 엉덩이를 앞으로 빼며 더 눕는다
  let y = sy + .17, lean = .2, back;
  const sit = () => {
    pos.Body = local(0, y, sz + .05 + .5 * Math.sin(lean - .2)).sub(hips).add(rest.Body.point);
    back = bend(-lean);
    for (const n of ['Hips', 'Abdomen', 'Torso', 'Chest']) turn[n] = back;
    turn.Neck = bend(-lean * .4); turn.Head = bend(.03);
    const head = carried('Head'); return (head.y + tall) * scale.y - roof(head.z * scale.z);
  };
  const over = sit();
  if (over > 0) { y -= min(.09, over); while (sit() > 0 && lean < .5) lean += .03; y -= min(.12, max(0, sit())); sit(); }
  pos.Root = V();
  const wheel = drives && (cabin.wheel || cabin.stick);
  // 운전대가 멀면 엉덩이를 앞으로 당겨 앉는다
  const arm = delta('UpperArmL', 'LowerArmL').length() + delta('LowerArmL', 'WristL').length() + delta('WristL', 'Middle2L').length() * .8;
  const palms = { L: Q().setFromAxisAngle(V(0, 1), -PI / 2), R: Q().setFromAxisAngle(V(0, 1), PI / 2) };
  const rim = cabin.grip || .165;
  const grip = s => (cabin.wheel ? local(s * rim, wheel[0] + .05, wheel[1] - .01) : s > 0 ? local(.2, wheel[0] - .16, wheel[1] - .22) : local(0, wheel[0], wheel[1]));
  if (wheel) for (let k = 0; k < 8 && carried('UpperArmL').distanceTo(grip(1)) > arm * .97; k++) { pos.Body.z += .04 / scale.z; }
  const seatZ = pos.Body.z * scale.z;
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? 1 : -1, hand = 'Wrist' + side, upper = 'UpperArm' + side;
    pos['Shoulder' + side] = delta('Chest', 'Shoulder' + side).applyQuaternion(rest.Chest.q.clone().invert());
    turn['Shoulder' + side] = back;
    const palm = turn[hand] = wheel ? bend(-.35).multiply(palms[side]) : bend(.12).multiply(palms[side]);
    const at = wheel ? grip(s) : local(s * .13, y + .13, seatZ + .27); // 쉬는 손은 허벅지 위에
    const wrist = at.sub(delta(hand, 'Middle2' + side).applyQuaternion(palm));
    reach(upper, 'LowerArm' + side, hand, carried(upper), wrist, V(.7 * s, -1, -.3));
    const curl = wheel ? [0, 0, 1.25, 1.85, 2.45] : [0, 0, .12, .25, .38];
    for (const finger of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) for (let j = 1; j <= 4; j++) {
      const a = finger === 'Thumb' ? (wheel ? .6 : .15) : curl[j];
      turn[finger + j + side] = bend(a).multiply(palm);
    }
    // 발은 바닥에, 무릎은 위로
    const thigh = 'UpperLeg' + side, foot = 'Foot' + side, hip = delta('Body', thigh).add(pos.Body);
    turn[foot] = bend(drives ? -.3 : -.08);
    pos[foot] = reach(thigh, 'LowerLeg' + side, foot, hip, local(s * .13, cabin.floor + .1, seatZ + (drives ? .62 : i > 1 ? .42 : .52)), V(.16 * s, 1, .4));
  }
  const world = {}, q = n => (world[n] ||= turn[n] ? turn[n].clone().multiply(rest[n].q) : rest[n].q.clone());
  const joints = sk.bones.map(b => {
    const up = b.parent.name, t = q(b.name).clone();
    if (rest[up]) t.premultiply(q(up).clone().invert());
    return { b, q: t, p: up.startsWith('LowerLeg') ? null : pos[b.name], q0: b.quaternion.clone(), p0: b.position.clone(), auto: b.matrixAutoUpdate };
  });
  return {
    w, i, drives, cabin, scale,
    apply() { for (const { b, q, p } of joints) { if (p) { b.position.copy(p); b.matrixAutoUpdate = true; } b.quaternion.copy(q); } },
    pack: () => pack(THREE, w),
    clear() { unpack(w); for (const { b, q0, p0, auto } of joints) { b.quaternion.copy(q0); b.position.copy(p0); b.matrixAutoUpdate = auto; } },
  };
}

// 앉은 몸은 움직이지 않으므로, 무늬 없는 옷과 살, 머리카락, 신발을 지금 자세로 굳혀 한 메시로 그린다(그리기 6회 이상을 1회로).
// 얼굴과 무늬 있는 옷은 원래 메시를 그대로 둔다. 차 지붕이 해를 가리므로 앉은 사람은 그림자를 따로 그리지 않는다
const packs = new WeakMap();
const plain = o => o.isMesh && o.visible && o.material.visible && !o.isInstancedMesh && !o.material.transparent && !o.material.length && o.name !== 'avatar-face' && !o.userData.packed && o.geometry.attributes.position?.count
  && (o.material.isMeshToonMaterial || o.material.isMeshBasicMaterial && !o.material.map) && /onBeforeCompile/.test(o.material.customProgramCacheKey());
const look = o => o.material.id + ':' + o.material.color.getHex();
export function unpack(w) {
  const p = packs.get(w); if (!p) return; packs.delete(w);
  for (const o of p.hid) o.visible = true; for (const o of p.shade) o.castShadow = true;
  p.mesh.removeFromParent(); p.mesh.geometry.dispose(); p.mesh.material.dispose();
}
/** 앉은 자세가 된 뒤 매 프레임 부른다. 옷이나 색이 바뀌면 다시 굳힌다 */
export function pack(THREE, w) {
  const old = packs.get(w);
  if (old && old.hid.every((o, k) => look(o) === old.look[k] && o.parent)) { if (old.mesh.visible) for (const o of old.hid) o.visible = false; return; }
  unpack(w);
  w.updateWorldMatrix(true, true);
  const list = [], shade = []; w.traverse(o => { if (o.isMesh && o.castShadow) shade.push(o); if (plain(o)) list.push(o); });
  const toons = list.map(o => o.material).filter(m => m.isMeshToonMaterial), toon = toons.find(m => m.customProgramCacheKey().startsWith('koop-surface-onBefore')) || toons[0]; if (!toon) return;
  let n = 0; for (const o of list) n += o.geometry.index?.count ?? o.geometry.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), inv = new THREE.Matrix4().copy(w.matrixWorld).invert(), M = new THREE.Matrix4(), B = new THREE.Matrix4();
  let at = 0;
  for (const o of list) {
    const g = o.geometry, A = g.attributes, ix = g.index?.array, m = ix ? ix.length : A.position.count, c = o.material.color, bones = o.isSkinnedMesh && o.skeleton;
    let mats = null;
    // 스켈레톤의 boneMatrices는 avatar.js가 첫 관절 기준으로 옮겨 두므로 뼈에서 바로 구한다
    if (bones) mats = bones.bones.map((b, k) => B.multiplyMatrices(inv, b.matrixWorld).multiply(bones.boneInverses[k]).multiply(o.bindMatrix).elements.slice()); else M.multiplyMatrices(inv, o.matrixWorld);
    const done = new Map(), e = new Float64Array(16);
    for (let t = 0; t < m; t++, at += 3) {
      const i = ix ? ix[t] : t, was = done.get(i);
      if (was !== undefined) { for (let k = 0; k < 3; k++) { P[at + k] = P[was + k]; N[at + k] = N[was + k]; C[at + k] = C[was + k]; } continue; }
      done.set(i, at);
      if (mats) { e.fill(0); for (const v of ['getX', 'getY', 'getZ', 'getW']) { const f = A.skinWeight[v](i); if (f) { const q = mats[A.skinIndex[v](i)]; for (let k = 0; k < 16; k++) e[k] += q[k] * f; } } } else e.set(M.elements);
      const x = A.position.getX(i), y = A.position.getY(i), z = A.position.getZ(i), a = A.normal.getX(i), b = A.normal.getY(i), d = A.normal.getZ(i);
      for (let k = 0; k < 3; k++) { P[at + k] = e[k] * x + e[4 + k] * y + e[8 + k] * z + e[12 + k]; N[at + k] = e[k] * a + e[4 + k] * b + e[8 + k] * d; }
      const l = Math.hypot(N[at], N[at + 1], N[at + 2]) || 1; for (let k = 0; k < 3; k++) N[at + k] /= l;
      const v = o.material.vertexColors && A.color; C[at] = c.r * (v ? v.getX(i) : 1); C[at + 1] = c.g * (v ? v.getY(i) : 1); C[at + 2] = c.b * (v ? v.getZ(i) : 1);
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [k, a] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new THREE.BufferAttribute(a, 3));
  const mat = toon.clone(); mat.onBeforeCompile = toon.onBeforeCompile; mat.customProgramCacheKey = toon.customProgramCacheKey; mat.color.set(0xffffff); mat.map = null; mat.vertexColors = true; mat.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(g, mat), p = { mesh, hid: list, look: list.map(look), shade }; mesh.name = 'seated-body'; mesh.userData.packed = true; mesh.raycast = () => {};
  packs.set(w, p); for (const o of shade) o.castShadow = false;
  w.add(mesh);
  // 셰이더를 만드는 동안은 zero-hitch.js가 새 메시를 감춘다. 그동안은 원래 메시가 보인다
  if (mesh.visible) for (const o of list) o.visible = false;
}

// 모델 좌표(x, y, z)에 앞을 보고 앉도록 물체를 놓는다. 부모가 차가 아니어도 된다
export function placeAt(THREE, o, model, x, y = 0, z = 0) {
  const up = o.parent, q = placeAt.q ||= new THREE.Quaternion();
  model.updateWorldMatrix(true, false); model.localToWorld(o.position.set(x, y, z)); model.getWorldQuaternion(o.quaternion);
  if (!up) return;
  up.updateWorldMatrix(true, false); up.worldToLocal(o.position); o.quaternion.premultiply(up.getWorldQuaternion(q).invert());
}
/** n { o: 놓을 물체, d: 아바타 한 벌(avatar.js makeDouble) }을 i번 자리에 앉힌다. 앉혔으면 true */
export function sitIn(THREE, n, model, cabin, i, drives, dt) {
  const { o, d } = n, seat = cabin.seats[i]; if (!d || !seat) return false;
  if (d.acts) { // 실사풍 인물은 스스로 앉는다
    const sit = .3; placeAt(THREE, o, model, seat[0], seat[1] + .09 - sit, seat[2]);
    if (drives && !n.atWheel) n.atWheel = d.acts.start('drive');
    d.step(dt, 0, undefined, { sit: true, st: { seatHeight: sit }, gesture: 'none', yaw: 0 });
    return true;
  }
  if (n.fit === undefined || n.fit && (n.fit.w !== d.obj || n.fit.i !== i || n.fit.drives !== drives || n.fit.cabin.seats !== cabin.seats)) {
    n.fit?.clear(); d.step(0, 0);
    if (d.obj !== o) { d.obj.position.set(0, 0, 0); d.obj.rotation.set(0, 0, 0); }
    n.fit = fitSeat(THREE, d.obj, cabin, i, drives) || null;
    n.fit?.apply(); d.still?.();
  }
  if (n.fit) { placeAt(THREE, o, model, seat[0]); n.fit.pack(); }
  return !!n.fit;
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
    for (let i = 0; i < count; i++) mark[i] = every || isGlass(g, i, o.position.y, truck) ? 1 : 0;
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
      const A = g.attributes[k], z = A.itemSize; if (!more) { to.setAttribute(k, A); continue; }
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
  for (const { to, own } of r.parts.values()) if (to) { if (!own) for (const n in to.attributes) to.deleteAttribute(n); to.dispose(); } // 정점 자료는 차체와 같이 쓴다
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
