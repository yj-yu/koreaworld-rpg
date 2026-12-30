// Who comes into a shop, a hall, a station, a train or a bus: paramedics for somebody beaten to the floor (room-reacts.js), and the police
// when a star has risen inside or officers saw the player go in. room-reacts.js loads this the first time either is needed.
//   Paramedics: somebody inside rings 119. Two come in by the door with a bag and a stretcher, look after the patient, lift them on and roll
//     them out. An aisle has no room for wheels: there they carry the patient on a sheet. They board a train at a stop and leave it at the
//     next one that is long enough, and the driver of a bus waits at a stop until they are done.
//   Police: who answers depends on the place (place-police.js): railway police, airport police, and guards who hold the player until the police
//     are there. Nobody appears in a moving train: officers wait where it stops next, get on there, or meet the player on the platform. When
//     the player gets out of the place, the ordinary police outside go on. Two officers come in by the same door, tell the player to stop, and take hold of them or use the baton by the very rules of the
//     street (traffic-ext/police-standoff.js, subdue.js). Then they lead the player out to where traffic-ext/custody.js takes over.
// Where the street goes on outside (shops, halls) the vehicles really drive up. Below ground it stands still, so the crew comes after a
// while. Times, speeds and numbers of people are estimates for play: a real ambulance takes about 7 to 10 minutes.
import { createCrew, createWalker, findPath } from '../traffic-ext/emergency-crew.js';
import { createStretcher, createBag, BED, GRIP } from '../traffic-ext/ambulance-kit.js';
import { medicWear } from '../traffic-ext/ambulance.js';
import { createSubdue, panel } from '../traffic-ext/subdue.js';
import { createStandoff, RULE } from '../traffic-ext/police-standoff.js';
import { citizenWear, SWAT_TOP } from './citizen-double.js';
import { LAND, LENGTH } from '../people/fight-moves.js';
import { stagger } from '../life/blow.js';
import { casualties as CA } from '../life/casualties.js';
import { lock, card } from '../life/carried.js';
import { shade, FADE } from '../life/blackout.js';
import { sayAt } from './speech-bubble.js';
import { siteOf, along, long, IDENTITY } from './room-sites.js';
import { answers, WEAR, NEXT, HANDOVER, TAKEN } from './place-police.js';

const { sin, cos, atan2, hypot, min, max, abs, PI, random } = Math;
const mix = (a, b, k) => a + (b - a) * k, ease = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); }, wrap = a => atan2(sin(a), cos(a));
// lone: nobody inside to ring, so somebody finds them later. below, aisle: from the call until the crew can be there. van: longest wait for the vehicle, walk: from it to the door
export const TIME = { lone: 20, below: 26, aisle: 22, van: 75, walk: 5, care: 7, seen: 5, cuffs: 3, lead: 22, hold: 100, follow: 3, shut: 12 };
const HIGH = .84, LOW = .34, WALK = 1.5, HURRY = 2.6, RUN = 3.4, HAND = 1.1, CARRY = .62;
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'];
// Korean first, English in public/i18n/en.json
export const SAY = {
  come: ['119 구급대입니다! 비켜 주세요.', '119입니다. 환자 어디 계세요?'], care: ['제 말 들리세요? 움직이지 마세요.', '괜찮으세요? 저희가 도와드릴게요.'], go: ['지금 병원으로 옮기겠습니다.', '지나가겠습니다. 길 좀 터 주세요!'],
  wait: '응급 환자가 있어 구급대가 올 때까지 정차합니다.', held: '경찰이 올 때까지 정차합니다.', out: '밖으로 나가시죠.',
};
export const LINES = [...SAY.come, ...SAY.care, ...SAY.go, SAY.wait, SAY.held, SAY.out, '체포되었습니다'];

/** room: createRoom() of room-reacts.js. st, G: the running game. P(): the player of the room { x, y, z, free, speed } */
export function createHelp({ room, st, P, G = () => globalThis.__game, body = {} }) {
  const T3 = () => G().THREE, bodies = { medic: medicWear, ...WEAR, swat: (look, id) => citizenWear(id, SWAT_TOP)(look), ...body };
  let site = null, group = null, M = null, inv = null, V = null, yaw0 = 0, crew = null, mat = null, jobs = [], now = 0, serial = 0, turned, pending = null, kind = '', level0 = 0, frozen = false, way = null, ac = null, carried = null;
  const W = () => G().traffic?.wanted, toast = m => G().toast?.(m), tr = t => globalThis.__i18n?.tr?.(t) ?? t, lifeText = (k, o) => globalThis.__koopLib?.lifeText?.(k, o) || k, fight = () => globalThis.__koopFight;

  // ---- the place's own axes ----
  const local = p => { V.set(p.x, p.y, p.z).applyMatrix4(inv); return { x: V.x, y: V.y, z: V.z }; };
  const world = (x, y, z) => { V.set(x, y, z).applyMatrix4(M); return { x: V.x, y: V.y, z: V.z }; };
  function axes() {
    site.frame(M.elements); inv.copy(M).invert(); yaw0 = atan2(M.elements[8], M.elements[10]); group.matrix.copy(M); group.matrixWorldNeedsUpdate = true;
    const t = site.turned?.(); if (t !== turned) { if (turned !== undefined) flip(); turned = t; }
  }
  // the doors of the next station are on the other side: the axes of a coach turn round, the people in it do not
  function flip() { const f = o => { if (!o) return; o.x = -o.x; o.z = -o.z; if (o.yaw != null) o.yaw = wrap(o.yaw + PI); }; for (const m of crew.list) { f(m); f(m.hold); m.line = null; } for (const j of jobs) { f(j.e); j.turn?.(); } }
  function open(info) {
    const THREE = T3(); if (!THREE) return false; const s = siteOf(info); if (!s?.scene) return false;
    site = s; M = new THREE.Matrix4(); inv = new THREE.Matrix4(); V = new THREE.Vector3(); group = new THREE.Group(); group.name = 'room-help'; group.matrixAutoUpdate = false; turned = undefined; axes(); site.scene.add(group);
    mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 });
    crew = createCrew({ THREE, scene: group, coll: { push: (p, r, y) => site.push(p, r, y - .6) }, surf: (x, z, y) => site.floor(x, z, y - .5), /* a walker asks at knee height: emergency-crew.js */ agents: [] }, { own: true }); return true;
  }
  const show = o => { if (site.layer != null) o.traverse(q => q.layers.enable(site.layer)); group.add(o); return o; };

  // ---- walking: freely round the furniture, or along the aisle ----
  function person(role, at) { const m = crew.add({ id: `room-${role}-${++serial}`, dress: bodies[role], ...at, y: site.floor(at.x, at.z, at.y) }); m.o.visible = false; m.role = role; return m; }
  const stand = (m, at) => { Object.assign(m, { x: at.x, z: at.z, y: site.floor(at.x, at.z, at.y), yaw: at.yaw, hold: null, line: null }); m.stop(); };
  function follow(o, dt, x, z, { speed = WALK, near = .3, face = null } = {}) {
    const t = o.line?.to; if (!t || hypot(t[0] - x, t[1] - z) > .3 || o.line.at && hypot(o.x - x, o.z - z) > near + .3) { o.line = { L: site.rail([o.x, o.z], [x, z]).slice(1), to: [x, z], at: false }; }
    const { L } = o.line, h = { x: o.x, z: o.z, yaw: o.hold?.yaw ?? o.yaw, v: 0 };
    let left = speed * dt; const rest = L.length ? hypot(L[0][0] - o.x, L[0][1] - o.z) + long(L) : 0;
    if (rest > near) while (L.length && left > 1e-6) { const [a, b] = L[0], d = hypot(a - h.x, b - h.z); if (d > 1e-3) h.yaw = atan2(a - h.x, b - h.z); if (d <= left) { h.x = a; h.z = b; left -= d; L.shift(); } else { h.x += (a - h.x) / d * left; h.z += (b - h.z) / d * left; left = 0; } h.v = speed; }
    o.line.at = rest <= near || !L.length; if (o.line.at && face != null) h.yaw = Array.isArray(face) ? atan2(face[0] - h.x, face[1] - h.z) : face;
    h.y = site.floor(h.x, h.z); o.hold = h; return o.line.at;
  }
  const go = (m, dt, x, z, o) => { if (m.down) return false; if (site.rail?.([m.x, m.z], [x, z])) return follow(m, dt, x, z, o); if (m.hold) { m.hold = null; m.line = null; } return m.go(x, z, o); };
  const near = (m, x, z) => hypot(m.x - x, m.z - z);
  function* walk(j, m, x, z, o, limit = 20) { for (let t = 0; t < limit && !m.gone; t += j.dt) { if (go(m, j.dt, x, z, o) && !m.down) return true; yield; } return false; }
  function* wait(j, s) { for (let t = 0; t < s; t += j.dt) yield; }
  function* until(j, f, limit) { for (let t = 0; t < limit; t += j.dt) { if (f()) return true; yield; } return false; }
  const speak = (m, line) => sayAt(line, () => m.gone || !group ? null : world(m.x, m.y + 2, m.z), toast, 'must', m);
  const pick = (L, k) => L[k % L.length], sfx = (id, g, x, z, o) => { const p = world(x, 0, z); globalThis.__koopSfx?.cue?.(id, g, p.x, p.z, { late: true, ...o }); };

  // ---- on the way ----
  /** until they can be at the door. since: seconds that have passed already */
  function* coming(j, vehicle) {
    j.t0 = now; j.on = true;
    if (site.call && !j.quick && (vehicle !== 'police' || j.unit.key === 'street')) {
      const D = G().traffic?.dispatch, c = site.call || st.pos; let run = null, there = 0, next = 0;
      for (let t = 0; t < TIME.van; t += j.dt) {
        if (!run && !there && !j.soon && t >= next && D?.call) { next = t + 5; run = j.run = D.call({ kind: vehicle, x: c.x, z: c.z, y: c.y, along: vehicle === 'police' ? 5 : -6, min: 3, reach: 120, onStop: r => { const m = r.ag.motion; there = now + TIME.walk + min(12, hypot(m[4] - c.x, m[6] - c.z) / 2.4); }, onEnd: () => { run = j.run = null; } }); }
        if (there && now > there) break; if (j.soon && t > j.soon) break; yield;
      }
    } else if (kind === 'train') { yield* wait(j, TIME.aisle); yield* until(j, () => !site.open(), 60); yield* until(j, site.open, 400); }
    else if (kind === 'bus') { yield* until(j, () => now - j.t0 > 4 && site.open(), 240); j.holds = true; const b = driver(); if (b) room.tell?.(b, j.line, 4); yield* wait(j, max(6, TIME.aisle - (now - j.t0))); }
    else yield* wait(j, j.soon || j.quick || TIME.below);
  }
  const driver = () => { for (const r of room.people.values()) if (r.q.driver) return r; return null; };

  // ---- paramedics ----
  const lying = r => { const p = local({ x: r.a.x, y: r.a._gy, z: r.a.z }); return { x: p.x, y: site.floor(p.x, p.z), z: p.z, yaw: wrap(r.a.yaw - yaw0) }; };
  const trunk = e => { const hx = -sin(e.yaw), hz = -cos(e.yaw); return { hx, hz, x: e.x, y: e.y, z: e.z, cx: e.x + hx * .38, cz: e.z + hz * .38 }; };
  const beside = (q, s, off, k = .38) => [q.x + q.hx * k + q.hz * off * s, q.z + q.hz * k - q.hx * off * s];
  const taken = (x, z, r = .26) => site.push({ x, z }, r);
  const bedded = (j, e) => { j.e = e; j.r.bed = () => ({ ...world(j.e.x, j.e.y, j.e.z), yaw: j.e.yaw + yaw0 }); };
  /** where one kneels: beside the chest, the hips or the legs, whichever side is free, nearer the door first */
  function kneel(q, from) { let best = null, low = Infinity; for (const s of [1, -1]) [[.56, .38], [.56, 0], [.6, -.4], [0, 1.15], [0, -1.2]].forEach(([off, k], i) => { const p = beside(q, s, off, k), v = hypot(p[0] - from.x, p[1] - from.z) + i * 3 + (taken(...p) ? 40 : 0); if (v < low) { low = v; best = { p, s }; } }); return best; }
  function dock(q, e, side) {
    let best = null, low = Infinity;
    for (const [turn, s, off, k, cost] of [0, .35, -.35, .7, -.7, 1.1, -1.1].flatMap(t => [[t, -side, .82 + abs(sin(t)) * .75, .05, 0], [t, side, .82 + abs(sin(t)) * .75, .05, 3]]).concat([[0, 0, 0, 2.1, 2], [0, 0, 0, -2.1, 2]])) {
      const [x, z] = beside(q, s, off, k), yaw = e.yaw + PI + turn; let v = cost + abs(turn) * 2; for (const u of [-1.5, -.8, 0, .8]) if (taken(x + sin(yaw) * u, z + cos(yaw) * u, .3)) v += 20; if (v < low) { low = v; best = { x, z, yaw }; }
    }
    return best;
  }
  const foot = b => [b.x - sin(b.yaw) * (BED / 2 + .67), b.z - cos(b.yaw) * (BED / 2 + .67)];
  function push(a, b, back = 1) { if (a.down) { a.hold = null; return; } const [fx, fz] = foot(b), at = { x: fx, z: fz }, s = BED / 2 + .17; site.clear?.(at); const { x, z } = at; a.hold = { x, z, y: site.floor(x, z), yaw: b.yaw, v: b.v * back }; a.act('push_bed', { arg: { p: a.local(b.x - sin(b.yaw) * s, b.y + b.h + .08, b.z - cos(b.yaw) * s) } }); }
  function drawBed(j) { const { b } = j; b.kit.o.position.set(b.x, b.y, b.z); b.kit.o.rotation.y = b.yaw; b.kit.set(b.h); if (j.loaded) bedded(j, { x: b.x, y: b.y + b.h + .035, z: b.z, yaw: b.yaw + PI }); if (b.v > .15) { const p = world(b.x, b.y, b.z); globalThis.__koopSfx?.hold?.('bed_roll', .3 * min(1, b.v / 1.6), p.x, p.z, { rate: .9, far: 30 }); } }
  function* roll(j, x, z, yaw, limit = 25) { const { a, b } = j; b.go(x, z, { speed: 1.35, near: .14, face: yaw }); for (let t = 0; t < limit; t += j.dt) { b.step(j.dt); push(a, b); drawBed(j); if (b.at && (yaw == null || abs(wrap(yaw - b.yaw)) < .08)) return true; yield; } b.stop(); return false; }
  function* lower(j, from, to) { for (let t = 0; t < 1.1; t += j.dt) { j.b.h = mix(from, to, ease(t / 1.1)); push(j.a, j.b); drawBed(j); yield; } j.b.h = to; drawBed(j); }
  // the bag hangs from the hand, or stands on the floor
  function hang(j) { const { m, bag } = j; if (!bag || m.gone) return; const held = j.carry && !m.down; m.carry(held); if (!held) return; const g = m.o.visible && m.grip([0, 0, 0]); bag.o.visible = !!g; if (g) { const p = local({ x: g[0], y: g[1], z: g[2] }); bag.o.position.set(p.x, p.y - GRIP, p.z); bag.o.rotation.y = m.yaw - PI / 2; } }
  function setDown(j, x, z) { j.carry = false; j.bag.o.visible = true; j.bag.o.position.set(x, site.floor(x, z), z); j.m.carry(false); }

  function* medics(j) {
    const { r } = j;
    // somebody rings 119. Alone with the victim nobody does: they are found later
    if (site.nurse) { bodies.nurse ||= site.nurse; j.quick = 4; } else { const ring = yield* phone(j, r); if (!ring) yield* wait(j, TIME.lone); } // in an emergency room its own nurses come
    const role = site.nurse ? 'nurse' : 'medic', a = j.a = person(role, site.entry(lying(r))), m = j.m = person(role, site.entry(lying(r))); // their bodies load on the way
    yield* coming(j, 'ambulance');
    const e = lying(r), at = site.entry(e), wheels = !site.narrow; stand(a, at); stand(m, at); j.bag = createBag(T3(), mat); show(j.bag.o).visible = false; j.carry = true;
    yield* until(j, () => a.ready && m.ready, 7); if (kind !== 'platform') sfx('door', .4, at.x, at.z);
    m.o.visible = true; j.in = true; if (!site.nurse) speak(m, pick(SAY.come, serial >> 1)); if (wheels) yield* wait(j, .8);
    a.o.visible = true; let q = trunk(e), k = kneel(q, at);
    if (wheels) {
      const kit = createStretcher(T3(), mat), b = j.b = Object.assign(createWalker(crew.env, { r: .3, wide: .8, turnRate: 3, turnMax: 1.4 }), { x: at.x, z: at.z, y: site.floor(at.x, at.z), yaw: at.yaw, h: HIGH, kit }); show(kit.o); drawBed(j);
      const d = dock(q, e, k.s); j.also = (function* () { yield* roll(j, d.x, d.z, d.yaw); j.beside = true; for (; !j.done;) { push(a, b); drawBed(j); yield; } })();
    } else { const [x, z] = beside(q, 0, 0, -1.35), c = beside(q, 0, 0, -.7); j.also = (function* () { yield* wait(j, 1); yield* walk(j, a, x, z, { speed: HURRY, near: .15, face: c }); j.beside = true; for (; !j.done;) { yield; } })(); }
    if (!wheels) k = { s: 1, p: beside(q, 1, .5, .3) };
    yield* walk(j, m, ...k.p, { speed: HURRY, near: .12, face: [q.cx, q.cz] }); setDown(j, ...(wheels ? beside(q, k.s, .75, 1.0) : beside(q, 1, .42, .95)));
    speak(m, pick(SAY.care, serial >> 1)); const tend = () => m.act('tend', { arg: { p: m.local(q.cx, q.y + .2, q.cz) } });
    for (let t = 0; t < TIME.care || !j.beside && t < 20; t += j.dt) { if (m.down) t = 0; else { m.face([q.cx, q.cz]); tend(); } yield; }
    m.act(null); if (!site.nurse) speak(a, SAY.go[0]); yield* wheels ? wheel(j, q, k) : sheet(j, q);
  }
  // on to the stretcher between them, up, and out by the door
  function* wheel(j, q, k) {
    const { a, m, b } = j; j.done = true; j.also = null; yield* lower(j, HIGH, LOW); a.hold = null;
    const o = beside(q, -k.s, 1.42, .25), s = taken(...o) ? foot(b) : o; yield* walk(j, a, ...s, { near: .3, face: [q.cx, q.cz] }, 5);
    const from = j.e = { x: q.x, y: q.y, z: q.z, yaw: atan2(-q.hx, -q.hz) }, len = 1.4 + .5 * max(0, hypot(b.x - q.x, b.z - q.z) - .8), m0 = [m.x, m.z];
    for (let t = 0; t < len; t += j.dt) {
      const u = ease(t / len), to = { x: b.x, y: b.y + LOW + .035, z: b.z, yaw: b.yaw + PI }, e = { x: mix(from.x, to.x, u), y: mix(from.y, to.y, u) + sin(PI * min(1, t / len)) * .1, z: mix(from.z, to.z, u), yaw: from.yaw + wrap(to.yaw - from.yaw) * u }; bedded(j, e);
      const w = trunk(e), [x, z] = beside(w, k.s, .74, .2); m.hold = taken(x, z) ? { x: m0[0], z: m0[1], yaw: atan2(w.cx - m0[0], w.cz - m0[1]) } : { x: mix(m0[0], x, u), z: mix(m0[1], z, u), yaw: atan2(w.cx - x, w.cz - z) };
      for (const p of [a, m]) if (!p.down) p.act('push_bed', { arg: { p: p.local(e.x, e.y + .12, e.z), wide: .26 } }); yield;
    }
    j.loaded = true; drawBed(j); sfx('latch', .4, b.x, b.z); m.hold = null; m.act(null); a.act(null);
    yield* walk(j, a, ...foot(b), { near: .25, face: b.yaw }, 6); yield* lower(j, LOW, HIGH);
    j.carry = true; const out = site.entry(q); speak(m, SAY.go[1]);
    j.also = (function* () { yield* wait(j, 1.2); for (;;) { go(m, j.dt, a.x - sin(b.yaw) * .7, a.z - cos(b.yaw) * .7, { speed: 1.9, near: .5 }); yield; } })();
    yield* roll(j, out.x, out.z, null, 30); sfx('door', .4, out.x, out.z);
  }
  // an aisle: they lift the patient on a sheet, one ahead walking backwards, one behind the head
  function* sheet(j, q) {
    const { a, m } = j; j.done = true; const e0 = { x: q.x, y: q.y, z: q.z, yaw: atan2(-q.hx, -q.hz) }; j.also = null;
    const out = site.entry(q), h = beside(q, 0, 0, 1.25); m.act(null); yield* walk(j, m, ...h, { near: .15, face: [q.cx, q.cz] }, 5); j.carry = false; if (j.bag) j.bag.o.visible = false; // the bag goes on the sheet, at the feet (not drawn)
    const T = T3(), cloth = j.cloth = new T.Mesh(j.geo = new T.BoxGeometry(.56, .03, 1.86), j.dye = new T.MeshStandardMaterial({ color: '#c8571b', roughness: .9 })); show(cloth); cloth.visible = false; bedded(j, e0);
    const lay = (e, yf) => { bedded(j, e); const b = trunk(e); cloth.visible = true; cloth.position.set(b.x, e.y - .03, b.z); cloth.rotation.y = e.yaw; for (const [p, s] of [[m, 1], [a, -1]]) if (!p.down) p.act('push_bed', { arg: { p: p.local(b.x + b.hx * .92 * s, e.y + .03, b.z + b.hz * .92 * s), wide: .24 } }); };
    if (site.open && !site.hold) yield* until(j, () => false, 1.2);
    for (let t = 0; t < 1.4; t += j.dt) { for (const p of [a, m]) if (p.hold) p.hold.yaw = atan2(q.x - p.x, q.z - p.z); lay({ ...e0, y: q.y + CARRY * ease(t / 1.4) }); yield; }
    // the line starts beyond the end that comes last, so that both carriers stay on it. ahead: the head lies towards the door and goes first
    j.turn = null; let line = null, s = 0, end = 0, ahead = false, turnT = 0, laid = e0.yaw;
    const plan = () => { const b = trunk(j.e), L = site.rail([b.x, b.z], [out.x, out.z]), n = L.find(p => hypot(p[0] - b.x, p[1] - b.z) > .3) || [out.x, out.z]; ahead = b.hx * (n[0] - b.x) + b.hz * (n[1] - b.z) > .05; const k = ahead ? -1.6 : 1.6; laid = j.e.yaw; turnT = 0; line = [[b.x + b.hx * k, b.z + b.hz * k], ...L]; s = 1.6; end = long(line); }; plan(); j.turn = () => { const o = site.entry(trunk(j.e)); out.x = o.x; out.z = o.z; plan(); };
    const stop = () => site.open ? end - 2.6 : end;
    speak(m, SAY.go[1]);
    for (let t = 0; t < 420; t += j.dt) {
      const may = site.open(), lim = may ? end + 1 : stop(), v = min(WALK * .8, max(0, lim - s) * 3); if (v > .02) s += v * j.dt; if (s > end - .1) break;
      const c = along(line, s), f = along(line, s + 1.22), b = along(line, s - 1.22), yaw = atan2(f.x - b.x, f.z - b.z), goal = ahead ? yaw + PI : yaw, [lead, last] = ahead ? [m, a] : [a, m]; turnT = min(1, turnT + j.dt / 1.2);
      const e = { x: c.x, y: site.floor(c.x, c.z) + CARRY, z: c.z, yaw: turnT < 1 ? laid + wrap(goal - laid) * ease(turnT) : goal }; j.yaw = e.yaw;
      lead.hold = { x: mix(lead.x, f.x, min(1, j.dt * 10)), z: mix(lead.z, f.z, min(1, j.dt * 10)), y: site.floor(f.x, f.z), yaw: yaw + PI, v: -v }; last.hold = { x: mix(last.x, b.x, min(1, j.dt * 10)), z: mix(last.z, b.z, min(1, j.dt * 10)), y: site.floor(b.x, b.z), yaw, v }; lay(e); yield;
    }
  }
  /** somebody else in the place rings 119 and says so. false: nobody can */
  function* phone(j, r) { let c = null; for (let t = 0; t < 12 && !c; t += .5) { c = room.ring?.(r); if (!c) yield* wait(j, .5); } if (!c) return false; yield* until(j, () => c.done(), 14); return true; }

  // ---- the police ----
  function* police(j) {
    const hard = W().level >= 4, { unit, guard } = answers(site.where), L = j.L = [], from = () => site.entry(local(P())); j.unit = unit;
    const add = (role, n, o) => { for (let i = 0; i < n; i++) L.push(Object.assign(person(role, from()), { beat: random() * .5, blow: 0, shove: 0, here: false, late: i * .9 }, o)); return L.slice(-n); };
    const cops = add(hard ? 'swat' : unit.wear, hard && !site.narrow ? 3 : 2, { swat: hard, cop: true }), met = carried; carried = null;
    const guards = guard && !hard && !met && !j.soon ? add(guard.wear, guard.n, { guard: true }) : [];
    // two in one doorway of a train or a bus: the second waits beside the first
    const abreast = (e, i) => site.narrow ? { ...e, x: e.x + cos(e.yaw) * .75 * i, z: e.z - sin(e.yaw) * .75 * i } : e;
    const appear = (m, at) => { stand(m, at); m.here = true; };
    if (kind === 'train' && NEXT[unit.key]) toast('🚨 ' + NEXT[unit.key]);
    // they stood at the door of the train the player has just left
    const bring = function* () {
      if (met) { yield* until(j, () => cops.every(o => o.ready), 4); cops.forEach((o, i) => { const p = local(met[i] || met[0]); site.push(p, .3, p.y); appear(o, { ...p, yaw: 0 }); o.late = 0; }); }
      else { yield* coming(j, 'police'); if (!W()?.level) return; yield* until(j, () => cops.every(o => o.ready), 7); cops.forEach((o, i) => appear(o, abreast(from(), i))); }
      if (kind !== 'platform') sfx('door', .5, cops[0].x, cops[0].z); j.in = true;
    };
    if (guards.length) { yield* wait(j, guard.after); yield* until(j, () => guards.every(o => o.ready), 6); for (const o of guards) appear(o, from()); speak(guards[0], guard.stop); j.also = bring(); }
    else { yield* bring(); if (!W()?.level) return; }
    const orders = (k, o) => k === 'copStop' && !hard ? `👮 "${tr(unit.stop)}"` : lifeText(k, o);
    const coll = { push(p, r) { const q = local({ x: p.x, y: P().y, z: p.z }), hit = site.push(q, r, q.y); if (hit) { const w = world(q.x, 0, q.z); p.x = w.x; p.z = w.z; } return hit; } };
    const SU = j.SU = createSubdue({ T: () => now, lifeText, onToast: toast, coll }), SO = j.SO = createStandoff({ lifeText: orders, onToast: toast, panel, say: m => speak(first(), m) }), hp = () => CA.hp('player');
    const first = () => { const p = local(st.pos); return [...L].filter(o => o.here && o.cop && !o.down && !o.gone).sort((a, b) => near(a, p.x, p.z) - near(b, p.x, p.z))[0] || L[0]; };
    let held = 0, hold = null, gap = 0, lostT = 0, told = false;
    for (;;) {
      const dt = j.dt, me = P(), p = local(st.pos), lvl = W()?.level || 0; if (!lvl) { j.also = null; frozen = false; SU.reset(); SO.reset(); yield* leave(j, L); return; }
      const freed = SU.broke, was = hold, beaten = hp() <= room.spare + .5 && SO.mode === 'resist'; let helpers = 0, close = Infinity; hold = null; gap -= dt; if (beaten) j.beaten = true;
      const law = cops.some(o => o.here), order = L.filter(o => o.here).sort((a, b) => near(a, p.x, p.z) - near(b, p.x, p.z));
      // another floor: they come up after the player, out of the picture
      if (site.floors && order.length && !SU.phase && order.every(o => abs(o.y - p.y) > 1.5)) { if ((lostT += dt) > 4) { lostT = 0; for (const o of order) if (!o.down) stand(o, from()); } } else lostT = 0;
      for (const o of L) {
        if (!o.here || (o.late -= dt) > 0) continue; o.o.visible = true; const d = near(o, p.x, p.z), dy = abs(o.y - p.y) < 1.5, rank = order.indexOf(o), dx = (p.x - o.x) / (d || 1), dz = (p.z - o.z) / (d || 1); if (o.down) { o.blow = 0; continue; } if (o.beat > 0) o.beat -= dt;
        if (dy) close = min(close, d); let act = null, stop = 2.3 + (site.narrow ? rank * .8 : 0);
        if (o.shove > 0) { o.shove -= dt; o.act('hit'); o.stop(); if (o.hold) o.hold.v = 0; continue; }
        if (o.guard && law && o !== was && !SU.phase) stop = 2.8; // the police are here: the guards step back
        else if (SU.phase || o.guard || SO.mode === 'yield' || j.beaten || SO.mode === 'resist' && !me.free) {
          stop = rank && site.narrow ? 1.6 : .7; if (d < (o === was ? 1.8 : HAND) && dy && !SU.free) { if (!hold || o === was && !(hold.cop && o.guard) || o.cop && hold.guard) hold = o; helpers++; }
          if (o === was || o === hold) { const down = SU.phase === 'down' && SU.k > .5, h = o.local(p.x, p.y + (down ? .24 : 1.22), p.z); act = [down ? 'tend' : 'restrain', { arg: { p: h } }]; }
        } else if (SO.mode === 'resist') {
          stop = .95; act = ['baton_ready'];
          if (o.blow) {
            o.blow += dt; act = ['baton_swing'];
            if (!o.struck && o.blow >= LAND.baton_swing) { o.struck = true; const h = min((o.swat ? RULE.swat : RULE.harm) * (.85 + random() * .3), hp() - room.spare); if (d < RULE.land && dy && h > 0) { const w = wrap(atan2(dx, dz) + yaw0); fight()?.hurt(h, sin(w), cos(w), { blunt: 0, from: o.swat ? '' : 'police' }); } }
            if (o.blow >= LENGTH.baton_swing) { o.blow = 0; o.beat = RULE.beat[0] + random() * (RULE.beat[1] - RULE.beat[0]); }
          } else if (d < RULE.reach && dy && !(o.beat > 0) && gap <= 0 && me.free && SO.beats(o.swat)) { o.blow = 1e-3; o.struck = false; gap = RULE.gap; }
        } else if (SO.mode) act = ['baton_warn'];
        const to = d > stop ? [p.x - dx * stop * .9, p.z - dz * stop * .9] : [o.x, o.z];
        // two who came in one behind the other don't stay in one spot
        const still = d <= stop + .15 && !o.blow && o !== hold && !site.narrow, mate = still && rank && !o.aside && order.slice(0, rank).find(q => !q.down && near(o, q.x, q.z) < .75);
        if (mate) { const s = [1, -1].find(s => !site.push({ x: o.x - dz * s, y: o.y, z: o.z + dx * s }, .3)) || 1; o.aside = { x: o.x - dz * s, z: o.z + dx * s, t: 2 }; }
        if (o.aside && (!still || (o.aside.t -= dt) < 0)) o.aside = null;
        if (o.aside) go(o, dt, o.aside.x, o.aside.z, { speed: WALK, near: .1, face: [p.x, p.z] });
        else if (d > stop + .15 && !o.blow) go(o, dt, site.narrow ? p.x : to[0], site.narrow ? p.z : to[1], { speed: d > 6 ? RUN : HURRY, near: site.narrow ? stop : .15, face: [p.x, p.z] }); else { o.stop(); o.line = null; o.face([p.x, p.z]); if (site.rail) o.hold = site.narrow ? { x: o.x, z: o.z, y: site.floor(o.x, o.z), yaw: atan2(dx, dz), v: 0 } : null; }
        o.act(...(act || [null]));
      }
      if (SU.step(dt, { hold, helpers: max(0, helpers - 1), lvl, tased: !!j.beaten, guard: !!hold?.guard, able: me.free, px: st.pos.x, py: st.pos.y, pz: st.pos.z }) === 'free') { for (const o of L) if (near(o, p.x, p.z) < 2.1) o.shove = 1.6; hold = null; if (SU.broke === 1 && was?.cop) W()?.add?.(1, lifeText('rObstruct')); }
      if (law) SO.step(dt, { lvl, near: close, swat: hard, pace: me.free ? me.speed : 0, struck: fight()?.since ?? Infinity, held: !!SU.phase, freed: SU.broke > freed, able: me.free, down: false });
      if (hold?.guard && SU.secured && !told) { told = true; speak(hold, guard.hold); } if (hold?.cop && was?.guard) speak(hold, unit.over);
      frozen = !!SU.phase; held = SU.secured && hold?.cop ? held + dt : 0; if (held > TIME.cuffs) break; yield;
    }
    yield* take(j, L, SU.hand().down, hold || first());
  }
  // cuffed and out by the door: the player's own steps, but where the officer leads
  function* take(j, L, down, b) {
    j.lv = W().level; j.lead = true; lock('room-help'); j.cuffs = { do: down ? 'cuffed_back' : 'cuffed', over: true }; if (!down) { const p = local(st.pos); sfx('cuffs', .6, p.x, p.z); }
    card.show({ title: '체포되었습니다', line: TAKEN[j.unit.key] }); frozen = true; yield* wait(j, down ? 1.4 : .6); speak(b, SAY.out);
    const shut = kind === 'train' && !(yield* until(j, site.open, TIME.shut)); // the doors closed: not the whole way to the next stop, the picture goes dark and they are off the train
    const p0 = local(st.pos), e = site.entry(p0), from = [p0.x, p0.z], goal = [e.x, e.z], L0 = site.rail?.(from, goal) || (() => { const s = crew.env.test(p0.y, .3, []); return [from, ...(findPath(from, goal, s) || [goal])]; })(), pts = shut ? [] : L0.slice(1);
    for (const o of L) if (o.guard && !o.down) { o.act(null); o.stop(); o.hold = null; }
    const other = L.find(o => o !== b && o.cop && o.here && !o.down); let stuck = 0, last = from;
    for (let t = 0; t < TIME.lead && pts.length; t += j.dt) {
      const p = local(st.pos), d = hypot(pts[0][0] - p.x, pts[0][1] - p.z), final = pts.length < 2; if (d < (final ? .9 : .35)) { pts.shift(); continue; }
      const yaw = atan2(pts[0][0] - p.x, pts[0][1] - p.z), w = yaw + yaw0; way = w; frozen = false; steer(w);
      const s = cos(yaw), c = sin(yaw), side = site.narrow ? 0 : .55, x = p.x + s * side - c * (site.narrow ? .62 : .12), z = p.z - c * side - s * (site.narrow ? .62 : .12), v = near(b, x, z) / max(j.dt, .001);
      if (!b.down) { b.hold = { x: mix(b.x, x, min(1, j.dt * 8)), z: mix(b.z, z, min(1, j.dt * 8)), y: site.floor(b.x, b.z), yaw: site.narrow ? yaw : yaw - .5, v: min(1.4, v) }; b.act('restrain', { arg: { p: b.local(p.x, p.y + 1.12, p.z) } }); }
      if (other) { other.act(null); go(other, j.dt, p.x - c * 1.5, p.z - s * 1.5, { speed: 1.6, near: .5 }); }
      stuck = hypot(p.x - last[0], p.z - last[1]) < .2 * j.dt ? stuck + j.dt : 0; last = [p.x, p.z]; if (stuck > 2.5) break; yield;
    }
    way = null; frozen = true; const dark = !site.call; if (dark) { shade(true); yield* wait(j, FADE / 1000 + .1); }
    pending = { lv: j.lv, t: 0, dark, cuffs: j.cuffs }; j.over = true; const out = site.out; out?.();
  }
  function steer(w) { const k = G().keys; st.camYaw += wrap(w + PI - st.camYaw) * .35; for (const c of MOVE) k?.delete(c); k?.add('KeyW'); }
  function* leave(j, L) { L = L.filter(o => o.here && o.o.visible); for (const o of L) { o.act(null); o.blow = 0; } yield* until(j, () => { let n = 0; const e = site.entry(L[0]); for (const o of L) { if (o.gone) { n++; continue; } if (go(o, j.dt, e.x, e.z, { speed: WALK, near: .6 }) || near(o, e.x, e.z) < .8) { o.remove(); n++; } } return n === L.length; }, 25); }

  // ---- once a frame ----
  function finish(j, why = 'done') {
    if (j.ended) return; j.ended = true; const i = jobs.indexOf(j); if (i >= 0) jobs.splice(i, 1);
    if (j.r) { if (why === 'done' && j.in) j.r.away = true; j.r.bed = null; j.r.help = false; }
    for (const m of [j.a, j.m, ...(j.L || [])]) m?.remove(); j.b?.kit.dispose(); j.bag?.dispose(); if (j.cloth) { j.cloth.removeFromParent(); j.geo.dispose(); j.dye.dispose(); }
    j.SU?.reset(); j.SO?.reset(); const run = j.run; j.run = null;
    if (run) { if (j.r && why === 'done') later.push({ t: now + 9, run, siren: true }); else if (j.lead) later.push({ t: now + 2, run, siren: false }); else later.push({ t: now + 3, run, siren: false }); }
    if (j.lead) { way = null; if (st.doing === ac) st.doing = null; if (!pending) { const dark = !!st.metro; if (dark) shade(true); pending = { lv: j.lv, t: 0, dark, step: dark, cuffs: j.cuffs }; } /* they stepped off the train: on up to the street */ lock('room-help', false); card.hide(); } if (j.L) { frozen = false; keyT(); }
  }
  const later = [], keyT = () => { const k = G().keys; for (const c of MOVE) k?.delete(c); };
  function close() { for (const j of [...jobs]) finish(j, 'left'); crew?.dispose(); mat?.dispose(); group?.removeFromParent(); site = group = crew = mat = null; kind = ''; frozen = false; way = null; }
  /** seen: officers were after the player when they came in */
  function step(dt, place, info, came = W()?.level || 0) {
    now += dt; streetside(dt, true, info); const lvl = W()?.level || 0;
    if (place !== kind0) { kind0 = place; reached = !!info(); if (!left) quit(); const after = !!left;
      // off the train while they were getting on: they are on the platform already
      carried = place === 'station' && left?.place === 'train' ? left.cops : null; left = null;
      if (site) close(); level0 = came; const PU = G().traffic?.dispatch?.custody?.pursuit; seenT = lvl && (after || PU?.near || PU?.officers?.some(o => hypot(o.x - st.pos.x, o.z - st.pos.z) < 45)) ? TIME.seen : lvl && PU?.sees ? 12 : 0; }
    let fell = null; for (const r of room.people.values()) if (r.ph === 'down' && !r.away && !r.help && !r.q.hidden && !(r.q.deck | 0)) { fell = r; break; }
    // down the stairs or up from the platform: the same police, other walls
    if (site && jobs.length && jobs.every(j => !j.r && !j.lead) && place === 'station' && (partT -= dt) < 0) { partT = .5; const i = info(); if (i && i.kind !== site.kind) { close(); seenT = TIME.follow; } }
    const due = lvl > level0 || lvl && seenT > 0; if (!lvl) { level0 = 0; seenT = 0; }
    if ((fell || due) && !site) { const i = info(); if (i && open(i)) kind = site.kind; }
    if (site) {
      if (!jobs.some(j => j.r) && fell) { fell.help = true; begin({ r: fell, line: SAY.wait }, medics); }
      if (due && !jobs.some(j => !j.r)) { begin({ soon: seenT || 0, line: SAY.held }, police); level0 = lvl; seenT = 0; }
      axes(); for (const j of [...jobs]) {
        j.dt = dt; try { if (j.r && (!room.people.has(j.r.q) || j.r.ph !== 'down')) { finish(j, 'left'); continue; } if (j.also?.next().done) j.also = null; if (j.tale.next().done) { finish(j, j.over ? 'taken' : 'done'); continue; } } catch (e) { console.warn('[room-help]', e); finish(j, 'error'); continue; }
        if (!site) return; if (j.bag) hang(j); if (j.holds && now - j.t0 < TIME.hold + 60) site.hold?.();
        if (j.lead && j.cuffs && (!st.doing || st.doing === ac)) st.doing = ac = j.cuffs;
      }
      if (!site) return; if (frozen) keyT(); crew.frame(dt); if (!jobs.length && !later.length) close();
    }
  }
  let kind0 = '', seenT = 0, reached = false, partT = 0, left = null;
  // the player leaves a place where officers were after them: remembered for the next one, which may follow within the same frame
  function quit() { const j = jobs.find(j => !j.r && !j.lead); if (!j) return; const L = (j.L || []).filter(o => o.cop && o.here && !o.down); left = { place: kind0, t: now, unit: j.unit, cops: L.length ? L.map(o => world(o.x, o.y, o.z)) : null }; }
  const begin = (j, f) => { j.dt = 0; j.tale = f(j); jobs.push(j); };
  // vehicles leave a little later, and somebody led out is handed over on the pavement
  function streetside(dt, inside, info) {
    // outside: the police of the place stay behind, the ordinary ones go on
    if (left && !inside && now - left.t > .4) { if (left.unit && left.unit.key !== 'street' && W()?.level && !pending) toast(HANDOVER); left = null; }
    for (let i = later.length; i--;) if (now > later[i].t) { const { run, siren } = later.splice(i, 1)[0]; try { run.release({ siren }); } catch { /* already gone */ } }
    if (!pending) return; pending.t += dt; if (inside && pending.step && pending.t > FADE / 1000) { pending.step = false; info()?.out?.(); } if (inside && pending.t < 12) return;
    const free = st.mode === 'walk' && !st.seat && !st.metro && !st.home && !st.stay; if (!free && pending.t < 12) return;
    const { lv, dark } = pending; pending = null; if (dark) shade(false); if (free) { G().cj?.bust?.(lv); W()?.clear?.(); }
  }
  return {
    step, jobs, get site() { return site; }, get crew() { return crew; },
    /** out of the place: whoever was inside is gone */
    end() { quit(); if (site) close(); kind0 = ''; reached = false; }, street(dt) { now += dt; streetside(dt, false); },
    get busy() { return !!pending || !!left || later.length > 0; },
    /** the player is somewhere officers can walk in, so those in the street do not reach through the wall (pursuit.js, police-foot.js) */
    get inside() { return reached; },
    /** the police know the player is in here, so stars do not fade (pursuit.js) */
    get sees() { return !!pending || jobs.some(j => !j.r); },
    /** what is left of a step towards (dx, dz): held people stay, led people go where they are led */
    ease(dx, dz) { if (frozen) return 0; if (way == null) return 1; const L = hypot(dx, dz) || 1; return (dx * sin(way) + dz * cos(way)) / L > .7 ? .62 : 0; },
    /** the police and the guards in here, for the other players of the channel (online/officers.js). true: nobody from the street counts now */
    officers(add) {
      if (crew) for (const m of crew.list) if ((m.cop || m.guard) && m.ready && m.n.d && m.o.visible) { const a = m.n.doing; add({ key: m, ...world(m.x, m.y, m.z), wear: m.role, act: m.down ? 'knocked_down' : a && !a.ending ? a.g.name : '' }); }
      return reached;
    },
    /** what life/fight.js can hit: the crew inside */
    strikables() {
      const L = [], me = P(); if (!crew || frozen) return L;
      for (const m of crew.list) { if (!m.ready || m.down || !m.o.visible || !m.n.d) continue; const w = world(m.x, m.y, m.z); if (hypot(w.x - me.x, w.z - me.z) < 4) L.push({ ref: m, kind: m.cop ? 'officer' : 'citizen', ...w, hit: (h, nx, nz) => struck(m, h, nx, nz) }); } return L;
    },
  };
  function struck(m, harm, nx, nz) {
    const add = why => m.cop && W()?.add?.(1, lifeText(why)), c = cos(yaw0), s = sin(yaw0), x = nx * c - nz * s, z = nx * s + nz * c; m.key ??= 'room-' + m.id; if (m.cop && !assault) { assault = true; add('rObstruct'); }
    if (CA.hurt(m.key, m.swat ? harm * RULE.armour * .5 : m.cop ? harm * RULE.armour : harm) <= 0) { m.down = { vx: 0, vy: 0, vz: 0, spin: .3, t: 0 }; m.hold = null; m.line = null; m.blow = 0; CA.setHp(m.key, 40); add('rCopFight'); return 'down'; }
    stagger(m.n.d.acts, m.yaw, harm, x, z); m.v = 0; if (m.cop || m.guard) { m.blow = 0; m.shove = max(m.shove || 0, .35); } return 'hit';
  }
}
let assault = false;
export { IDENTITY };
