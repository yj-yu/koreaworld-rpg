// People on bicycles. The bicycle (bicycle.js) carries nobody in its model: a rider is one of the game's own citizens
// (npc/citizen-double.js), or the player's avatar, bent onto the saddle, grips and turning pedals with the same joint solution as the
// scooter rider (carjack/carjack.js fitRider). Pose angles are estimates.
import { bikeGeometry, bikeMaterial, bikeReady, pedalAt, detailed, zoomed, FIT, FOLD } from './bicycle.js';
import { loadCitizen, releaseCitizen } from '../npc/citizen-double.js';

const { PI, min, max, abs, sqrt } = Math, TURN = 2 * PI;
// A bicycle and its rider are drawn within SHOW m and the legs turn within MOVE m of the player.
export const SHOW = 340, MOVE = 110, NEAR = 45, CLOSE = 14;
// Common frame colours, no green (it reads as a public bike).
export const FRAMES = [0x23272c, 0xd9dde0, 0x8e2323, 0x21406e, 0x6c7780, 0xc8622a, 0x15181b, 0x3e7fa8];

// A hidden rider stays in the scene for shader warm-up and can be seated
// again at any time. Defer walks of its skeleton until it is drawn again.
// Explicit world updates (including reparenting) must still reach the bones.
export function riderGroup(THREE, name) {
  const group = new THREE.Group(), update = group.updateMatrixWorld;
  group.name = name;
  group.visible = false;
  let deferred = false;
  group.updateMatrixWorld = function (force) {
    if (!this.visible && !force) { deferred = true; return; }
    update.call(this, force || deferred);
    deferred = false;
  };
  return group;
}

// w: avatar root (its skinned meshes share one skeleton). Returns pose(crank angle), or undefined for another kind of body.
export function fitCyclist(THREE, w, F) {
  const sk = w.getObjectByProperty('isSkinnedMesh', true)?.skeleton, root = sk?.bones.findIndex(o => o.name === 'Root');
  if (!(root >= 0)) return;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), X = V(1, 0, 0);
  const scale = w.scale.clone(), local = (x, y, z) => V(x, y, z).divide(scale), rest = {}, turn = {}, pos = {};
  sk.bones.forEach((b, i) => {
    const point = V(), q = Q();
    sk.boneInverses[i].clone().invert().premultiply(sk.boneInverses[root]).decompose(point, q, V());
    rest[b.name] = { point, q };
  });
  if (!rest.UpperLegL || !rest.WristR || !rest.Middle2L || !rest.FootL) return;
  const delta = (a, b) => rest[b].point.clone().sub(rest[a].point);
  // Two bones of fixed length from start to target, bent towards pole.
  function reach(a, b, c, start, target, pole) {
    const u = delta(a, b), v = delta(b, c), axis = target.clone().sub(start), l = u.length(), r = v.length();
    const d = min(max(axis.length(), abs(l - r) + 1e-5), l + r - 1e-5), t = (d * d + l * l - r * r) / (2 * d);
    axis.normalize();
    const mid = pole.projectOnPlane(axis).setLength(sqrt(max(0, l * l - t * t))).addScaledVector(axis, t), end = axis.multiplyScalar(d);
    turn[a] = Q().setFromUnitVectors(u.normalize(), mid.clone().normalize());
    turn[b] = Q().setFromUnitVectors(v.normalize(), end.clone().sub(mid).normalize());
    return end.add(start);
  }
  const hips = rest.UpperLegL.point.clone().lerp(rest.UpperLegR.point, .5), [sy, sz] = F.saddle, G = F.grip;
  pos.Root = V();
  pos.Body = local(0, sy + .072 * scale.y, sz - .035).sub(hips).add(rest.Body.point);
  const bend = a => Q().setFromAxisAngle(X, a);
  let lean;
  // Follow the bent spine from the hips up to a joint of the chest.
  const chain = ['Hips', 'Abdomen', 'Torso', 'Chest'].filter(n => rest[n]);
  function carried(name) {
    const p = delta('Body', 'Hips').add(pos.Body);
    for (let i = 0; i < chain.length; i++) p.add(delta(chain[i], chain[i + 1] || name).applyQuaternion(turn[chain[i]]));
    return p;
  }
  // Hands flat over the bar. The realistic people are bound with their palms turned in, so theirs is read from the joints.
  const flat = (f, back) => new THREE.Matrix4().makeBasis(V().crossVectors(back, f), back, f), real = w.name === 'person';
  function palmTurn(s) {
    if (!real) return Q().setFromAxisAngle(V(0, 1, 0), -s * PI / 2);
    const side = s > 0 ? 'L' : 'R', f = delta('Wrist' + side, 'Middle2' + side).normalize(), back = V().crossVectors(f, delta('Index2' + side, 'Pinky2' + side)).multiplyScalar(s).normalize();
    return Q().setFromRotationMatrix(flat(V(0, 0, 1), V(0, 1, 0)).multiply(flat(f, back).transpose()));
  }
  const wristAt = (side, s) => local(s * G[0], G[1] + .044, G[2] + .022).sub(delta('Wrist' + side, 'Middle2' + side).applyQuaternion(palmTurn(s)));
  // Lean from the hips until the arms, a little bent, reach the bar: short riders and low bars need more.
  const arms = (delta('UpperArmL', 'LowerArmL').length() + delta('LowerArmL', 'WristL').length()) * .985;
  for (let k = F.lean || 1; k < 2.2; k += .05) {
    turn.Hips = bend(.30 * k); turn.Abdomen = bend(.42 * k); turn.Torso = turn.Chest = lean = bend(.50 * k); turn.Neck = bend(.30); turn.Head = bend(.06);
    if (carried('UpperArmL').distanceTo(wristAt('L', 1)) < arms) break;
  }
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? 1 : -1, arm = 'UpperArm' + side, hand = 'Wrist' + side;
    pos['Shoulder' + side] = delta('Chest', 'Shoulder' + side).applyQuaternion(rest.Chest.q.clone().invert());
    turn['Shoulder' + side] = lean;
    const palm = turn[hand] = palmTurn(s), wrist = wristAt(side, s);
    reach(arm, 'LowerArm' + side, hand, carried(arm), wrist, V(.8 * s, -1, -.4));
    const curl = [0, 0, 1.32, 1.9, 2.55];
    for (const finger of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) for (let j = 1; j <= 4; j++) turn[finger + j + side] = bend(finger === 'Thumb' ? .63 : curl[j]).multiply(palm);
  }
  const legs = ['L', 'R'].map(side => ({ side: side === 'L' ? 1 : -1, thigh: 'UpperLeg' + side, shin: 'LowerLeg' + side, foot: 'Foot' + side, hip: delta('Body', 'UpperLeg' + side).add(pos.Body) }));
  const joints = sk.bones.map(b => ({ b, name: b.name, up: b.parent.name })), q = {};
  const world = n => q[n] ||= turn[n] ? turn[n].clone().multiply(rest[n].q) : rest[n].q.clone();
  const moving = new Set(legs.flatMap(l => [l.thigh, l.shin, l.foot]));
  const first = joints.map(j => ({ b: j.b, q0: j.b.quaternion.clone(), p0: j.b.position.clone(), auto: j.b.matrixAutoUpdate }));
  function pose(angle) {
    for (const l of legs) {
      // Ball of the foot over the pedal axle, heel a little higher on the way up.
      if (F.peg) { turn[l.foot] = Q(); pos[l.foot] = reach(l.thigh, l.shin, l.foot, l.hip, local(l.side * F.peg[0], F.peg[1], F.peg[2] - .225 * scale.z), V(.35 * l.side, 0, 1)); continue; }          // a footboard
      const [x, y, z] = pedalAt(F, l.side, angle), tilt = .16 - .20 * Math.cos(angle + (l.side > 0 ? 0 : PI) + PI / 2), a = turn[l.foot] = bend(tilt);
      const heel = V(0, .036, -.135).applyQuaternion(a);
      pos[l.foot] = reach(l.thigh, l.shin, l.foot, l.hip, local(x, y + heel.y, z + heel.z * scale.z), V(.12 * l.side, 0, 1));
    }
    for (const n of moving) q[n] = null;
    for (const j of joints) {
      const p = j.up.startsWith('LowerLeg') ? null : pos[j.name]; // feet that hang on the shin arrive with it (public/people)
      if (p) { j.b.position.copy(p); j.b.matrixAutoUpdate = true; }
      j.b.quaternion.copy(world(j.name));
      if (rest[j.up]) j.b.quaternion.premultiply(world(j.up).clone().invert());
    }
  }
  pose.release = () => { for (const { b, q0, p0, auto } of first) { b.quaternion.copy(q0); b.position.copy(p0); b.matrixAutoUpdate = auto; } };
  return pose;
}

// False while the bicycles of a fleet are still being shaped.
export const cyclesReady = () => bikeReady('city', 'far', 'plain');

// The next draw reads this whole prefix even after a skipped frame.
function uploadBikes(attribute, count) {
  attribute.clearUpdateRanges();
  if (count < attribute.count) attribute.addUpdateRange(0, count * attribute.itemSize);
  attribute.needsUpdate = true;
}

// The instanced bicycles of one pool of riders ({ i, on, v, ... }) with a citizen on each.
export function createCycleFleet(THREE, scene, name, riders) {
  // `mesh` holds every bicycle with a plain outline model: the distance, all shadows, and the places other modules read. Bicycles near
  // the player are drawn by `near` with the plain model, or a few steps away by `detail`, packed to the front, and folded away in `mesh`.
  const F = FIT.city, N = riders.length, g = bikeGeometry(THREE, 'city', 'far'), mat = bikeMaterial(THREE);
  const mesh = new THREE.InstancedMesh(g, mat, N), close = new Map(), HUE = new THREE.Color();
  const turns = new mesh.instanceMatrix.constructor(new Float32Array(N * 2), 2);
  g.setAttribute('aTurn', turns);
  const placed = new Uint8Array(N);
  let rich = false, reach = 1;
  const layer = (level, tag) => {
    const full = bikeGeometry(THREE, 'city', level), m = new THREE.InstancedMesh(full, mat, N);
    full.setAttribute('aTurn', turns.clone());
    m.name = name + tag; m.frustumCulled = false; m.count = 0; m.visible = false;
    for (let i = 0; i < N; i++) m.setColorAt(i, HUE);
    mesh.add(m);
    return m;
  };
  const near = mesh.near = layer('plain', '-near'), layers = [near]; // the detailed one is made when it is first needed
  mesh.cyclists = riders;
  mesh.name = name; mesh.castShadow = true; mesh.frustumCulled = false;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(1, 0, 0), T = new THREE.Quaternion();
  for (let i = 0; i < N; i++) { mesh.setMatrixAt(i, M.compose(P.set(0, -9999, 0), Q, S.setScalar(0))); mesh.setColorAt(i, new THREE.Color(FRAMES[(i * 3 + name.length) % FRAMES.length])); }
  scene?.add(mesh);
  const manager = () => globalThis.__game?.avatar?.makeDouble || globalThis.__game?.ensureAvatar;
  function person(r) {
    const n = r.person = { o: riderGroup(THREE, 'cyclist') };
    scene?.add(n.o);
    loadCitizen(n, name + '-' + r.i).then(() => {
      if (n.closed || !n.d) return;
      n.d.step?.(0);
      n.d.obj.position.set(0, 0, 0);
      n.d.obj.traverse(o => { if (o.isMesh) o.castShadow = true; });
      n.pose = fitCyclist(THREE, n.d.obj, F);
      n.pose?.(0); n.d.still?.();
      if (n.d.away === null) n.d.away = { clip: 'sit', hips: F.saddle[0] + .08 }; // far off, where a body has no joints of its own, it still sits
    });
    return n;
  }
  // Put rider r at a pose of the road, dt seconds after the last one.
  function place(r, x, y, z, yaw, dt, d) {
    const people = manager(), n = people && (r.person || (d < SHOW + 60 ? person(r) : null));
    // An unattended bicycle never rolls: until its rider has loaded, the pair stays hidden. Bodies that cannot load leave the bicycle.
    const seen = d < SHOW && (!people || n && (n.pose || n.failed));
    r.angle = ((r.angle || 0) + r.v * dt / F.R) % (TURN * F.ratio);
    Q.setFromAxisAngle(UP, yaw);
    // Near the player both wheels rest on the surface that is drawn, kerbs and slopes included.
    const ground = d < MOVE && globalThis.__game?.surfaceAt;
    if (ground) {
      const s = Math.sin(yaw), c = Math.cos(yaw), touch = k => { const h = ground(x + s * k, z + c * k, y + .3, .6); return abs(h - y) < .6 ? h : y; };
      const a = touch(F.rear), b = touch(F.front);
      y = (a + b) / 2;
      Q.multiply(T.setFromAxisAngle(SIDE, -Math.atan2(b - a, F.front - F.rear)));
    }
    placed[r.i] = 1;
    mesh.setMatrixAt(r.i, M.compose(P.set(x, y, z), Q, S.setScalar(seen ? 1 : 0)));
    if (seen && d < NEAR * reach) close.set(r.i, rich && d < CLOSE * reach ? 1 : 0); else close.delete(r.i);
    turns.array[r.i * 2] = r.angle;
    if (d < MOVE || !n) turns.array[r.i * 2 + 1] = r.angle / F.ratio; // far away, pedals rest with the legs
    if (!n || n.thrown) return;
    n.o.visible = !!(seen && n.pose);
    if (!n.o.visible) return;
    n.o.position.copy(P); n.o.quaternion.copy(Q);
    if (d < MOVE) n.pose(r.angle / F.ratio);
  }
  function clear(r) {
    placed[r.i] = 0;
    mesh.setMatrixAt(r.i, M.compose(P.set(0, -9999, 0), Q.identity(), S.setScalar(0)));
    close.delete(r.i);
    if (r.person && !r.person.thrown) r.person.o.visible = false;
  }
  // Bodies are kept while their riders are around: one group and up to three draw calls each.
  function release() { for (const r of riders) if (r.person) { releaseCitizen(r.person); r.person = null; } }
  return {
    mesh, place, clear, release,
    commit() {
      rich = detailed(scene); reach = zoomed();
      if (!layers[1] && [...close.values()].includes(1)) if (!bikeReady('city', 'detail')) for (const i of close.keys()) close.set(i, 0); else layers[1] = mesh.detail = layer('detail', '-detail');
      for (const m of layers) m.count = 0;
      // Keep rider indices stable for traffic queries and shadows. Only
      // trim cleared slots at the end, including when the pool empties.
      let end = N;
      while (end && !placed[end - 1]) end--;
      mesh.count = end;
      for (let i = 0; i < end; i++) {
        const j = i * 2, folded = close.has(i);
        turns.array[j] = turns.array[j] % FOLD + (folded ? FOLD : 0);
        if (!folded) continue;
        const m = layers[close.get(i)], n = m.count++, t = m.geometry.attributes.aTurn.array;
        mesh.getMatrixAt(i, M); m.setMatrixAt(n, M);
        mesh.getColorAt(i, HUE); m.setColorAt(n, HUE);
        t[n * 2] = turns.array[j] - FOLD; t[n * 2 + 1] = turns.array[j + 1];
      }
      for (const m of layers) {
        m.visible = m.count > 0;
        if (!m.visible) continue;
        uploadBikes(m.instanceMatrix, m.count);
        uploadBikes(m.geometry.attributes.aTurn, m.count);
        uploadBikes(m.instanceColor, m.count);
      }
      if (end) {
        uploadBikes(mesh.instanceMatrix, end);
        uploadBikes(turns, end);
      }
    },
    dispose() { release(); scene?.remove(mesh); g.dispose(); mat.dispose(); for (const m of layers) { m.geometry.dispose(); m.dispose?.(); } mesh.dispose?.(); },
  };
}
