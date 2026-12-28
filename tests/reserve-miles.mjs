// The MILES exercise without a browser (public/visit/reserve/miles-*.js): the word players send, verdicts, what stops a laser, trainees
// who never walk through a wall, whole rounds that are fair and the same on two devices, and the movements on real bodies.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../public/visit/reserve/miles-rules.js';
import { createGround, createBout, TICK } from '../public/visit/reserve/miles-squad.js';
import { PLAN, walls } from '../public/visit/reserve/grounds/plan.js';

// ---- the word in the look: fits, comes back whole, and is taken for nothing else ----
for (let i = 0; i < 500; i++) {
  const r = k => R.lot(i, k), now = 1.8e9 + i * 977, m = { slot: r(1) * 20 | 0, state: r(2) * 4 | 0, low: r(3) < .5, start: Math.floor(now / R.STEP) + (r(4) * 60 | 0) - 40, down: r(5) * 2 ** 20 | 0, target: r(6) < .3 ? null : r(6) * 20 | 0, hits: r(7) * 36 | 0, shots: r(8) * 36 | 0 }, s = R.pack(m);
  assert.match('mw' + s, /^m([wdafp])([a-z0-9]{0,14})$/, 'the server lets it through'); assert.deepEqual(R.unpack(s, now), m);
}
for (const s of ['', 'down', 'dtp1', 's123', 'ml', 'ml00', 'mlz0000000000', undefined]) assert.equal(R.unpack(s, 1e9), null);
assert.ok(readFileSync(new URL('../public/online/univ-online.js', import.meta.url), 'utf8').includes('__koopMiles?.token'), 'others receive it');

// ---- verdicts ----
assert.equal(R.verdict('head', .5), R.DEAD); assert.equal(R.verdict('limb', .1), R.LIGHT); assert.equal(R.verdict('limb', .1, 1), R.SERIOUS, 'the second light wound puts out');
{ const p = { x: 0, y: 0, z: 10 }, ray = (y, dx = 0) => { const l = Math.hypot(dx, 10); return { x: 0, y, z: 0, dx: dx / l, dy: 0, dz: 10 / l }; };
  assert.equal(R.hitBody(ray(1.6), p).zone, 'head'); assert.equal(R.hitBody(ray(1.2), p).zone, 'body'); assert.equal(R.hitBody(ray(.5), p).zone, 'limb'); assert.equal(R.hitBody(ray(1.6), p, true), null, 'passes over somebody who kneels'); assert.equal(R.hitBody(ray(1.2, 1), p), null); assert.equal(R.hitBody({ ...ray(1.2), dz: -1 }, p), null, 'not behind'); }

// ---- the town of the site ----
const A = PLAN.arena, Y = A.y(A.x, A.z), W = walls(PLAN), world = R.createWorld(W), place = { bounds: A.bounds, ground: Y, starts: [A.starts.blue, A.starts.red], flag: A.flag }, ground = createGround(place, world);
{ const fence = W.find(w => w.what === 'fence'), x = (fence.pts[0] + fence.pts[4]) / 2, z = (fence.pts[1] + fence.pts[5]) / 2, a = { x: x - 3, y: Y + 1.4, z: z - 3 }, b = { x: x + 3, y: Y + 1.4, z: z + 3 }; assert.ok(!world.clear(a, b), 'a fence stops a laser'); assert.ok(world.clear({ ...a, y: Y + 40 }, { ...b, y: Y + 40 }), 'nothing up there'); }
assert.ok(ground.cover.length > 100); for (const [name, q] of [['blue', A.starts.blue], ['red', A.starts.red], ['desk', A.desk], ['flag', A.flag]]) assert.ok(ground.open(ground.nearest(q.x, q.z)), `${name} can be reached on foot`);
const inside = (x, z) => W.some(w => { if (w.top < Y + .25 || w.low > Y + 1.7) return false; const n = w.pts.length / 2; let s = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, c = (w.pts[j * 2] - w.pts[i * 2]) * (z - w.pts[i * 2 + 1]) - (w.pts[j * 2 + 1] - w.pts[i * 2 + 1]) * (x - w.pts[i * 2]); if (Math.abs(c) < 1e-9 || s && Math.sign(c) !== s) return false; s = Math.sign(c); } return true; });
const round = (start, humans = new Map(), each) => { const b = createBout(place, world, ground, start); for (let s = 0; s < 20; s++) b.prepare(s); let o = null; for (let t = 0; t <= R.RULE.bout + 1 && !o; t += TICK) { each?.(b, t); o = b.advance(t, humans); } return { b, o }; };

// nobody stands in a wall or jumps, and everybody gets away from the start
{ const { b } = round(77), p = {}, was = {}; for (let s = 0; s < 20; s++) { let went = 0; for (let t = 0; t < 200; t += .25) { b.pose(s, t, p); assert.ok(!inside(p.x, p.z), `trainee ${s} is in a wall after ${t} s`); if (t) { const d = Math.hypot(p.x - was.x, p.z - was.z); assert.ok(d < 1, 'jumps'); went += d; } Object.assign(was, p); } assert.ok(went > 15, `trainee ${s} went ${went} m`); } }

// fair and long enough
{ const won = [0, 0], time = []; for (let i = 0; i < 30; i++) { const { o } = round(1e8 + i * 37); assert.ok(o); if (o.won != null) won[o.won]++; time.push(o.at); } time.sort((a, b) => a - b); console.log(`30 rounds: blue ${won[0]}, red ${won[1]}, median ${time[15]} s`); assert.ok(Math.min(...won) >= 7, 'one side always wins'); assert.ok(time[15] > 100 && time[15] < 300); }

// two devices, one of them slow and late, see the same round
{ const one = createBout(place, world, ground, 4242), two = createBout(place, world, ground, 4242), none = new Map(); for (let s = 0; s < 20; s++) { one.prepare(s); two.prepare(s); } for (let t = 0; t < 60; t += 1 / 30) one.advance(t, none); for (let t = 0; t < 60; t += 1.7) two.advance(t, none); one.advance(60, none); two.advance(60, none); assert.equal(one.down, two.down); assert.ok(one.down, 'somebody is out after a minute');
  const late = createBout(place, world, ground, 4242); for (let s = 0; s < 20; s++) late.prepare(s); late.put(one.down); late.advance(60, none); assert.equal(late.down, one.down, 'who comes late learns it from the others'); }

// a player: their own vest decides, being out ends the aiming, and a squad of players who are all out has lost
{ const me = { x: A.x, y: Y, z: A.z, low: false, moving: false, speed: 0, state: R.FINE, mine: true }, hits = []; const b = createBout(place, world, ground, 9); for (let s = 0; s < 20; s++) b.prepare(s); const H = new Map([[0, me]]); for (let t = 0; t < 60; t += TICK) b.advance(t, H, e => e.to === 0 && hits.push(e)); assert.ok(hits.some(e => e.hit) && hits.some(e => !e.hit)); assert.ok(!b.isDown(0), 'the round never puts a player out by itself');
  me.state = R.DEAD; hits.length = 0; for (let t = 60; t < 90; t += TICK) b.advance(t, H, e => e.to === 0 && hits.push(e)); assert.equal(hits.length, 0);
  const all = new Map(Array.from({ length: 10 }, (_, s) => [s, { ...me, state: R.DEAD }])); assert.deepEqual({ ...round(12, all).o, at: 0 }, { won: R.RED, why: 'out', at: 0 }); }
{ const b = createBout(place, world, ground, 5); assert.equal(b.hit(12, 'head', .5), R.DEAD); assert.ok(b.isDown(12)); assert.equal(b.hit(12, 'head', .5), R.FINE, 'only once'); assert.equal(b.hit(13, 'limb', .1), R.LIGHT); assert.ok(!b.isDown(13)); assert.equal(b.hit(13, 'limb', .1), R.SERIOUS); }
// who is not drawn: only somebody of whom no point of body or shadow can be seen, looked at far more closely than the game does
{ const sun = { x: .5, y: .5, z: .7071 }, at = [], r = R.lot; let hidden = 0, all = 0; for (let i = 0; i < 700; i++) { const c = ground.nearest(A.bounds.x0 + r(1, i) * (A.bounds.x1 - A.bounds.x0), A.bounds.z0 + r(2, i) * (A.bounds.z1 - A.bounds.z0)); if (c >= 0) at.push({ x: ground.X(c), y: Y, z: ground.Z(c) }); }
  for (let i = 0; i + 1 < at.length; i += 2) { const eye = { ...at[i], y: Y + 1.7 }, p = at[i + 1]; all++; if (!world.hides(eye, p, sun)) continue; hidden++;
    for (let h = .05; h <= 1.85; h += .1) for (let k = 0; k < 8; k++) { const w = k * Math.PI / 4; assert.ok(!world.clear(eye, { x: p.x + .25 * Math.cos(w), y: Y + h, z: p.z + .25 * Math.sin(w) }), `somebody hidden shows at ${h.toFixed(2)} m, from ${eye.x.toFixed(1)}, ${eye.z.toFixed(1)} to ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`); } }
  assert.ok(hidden > all * .2 && hidden < all, `${hidden} of ${all} hidden`); assert.equal(world.hides({ x: A.starts.blue.x, y: Y + 1.7, z: A.starts.blue.z }, { x: A.starts.blue.x + 27, y: Y, z: A.starts.blue.z }, sun), false, 'the open street'); console.log(`hidden ${hidden} of ${all}`); }
// the flag: held for the whole time with no foe near
{ const H = new Map(); for (let s = 0; s < 20; s++) H.set(s, { x: s ? A.starts[s < 10 ? 'blue' : 'red'].x : A.flag.x, y: Y, z: s ? A.starts.blue.z : A.flag.z, state: 0, low: false, speed: 0 }); assert.deepEqual(round(3, H).o, { won: R.BLUE, why: 'flag', at: R.RULE.flagHold }); H.get(15).x = A.flag.x + 3; H.get(15).z = A.flag.z; assert.equal(round(3, H).o.why, 'time', 'a foe beside it stops the count'); }

// ---- movements and gear on real skeletons: the rifle points where it should and both hands are on it ----
const THREE = await import('three'), { openMotion } = await import('../public/avatar/motion-clips.js'), { createPoser } = await import('../public/people/poser.js'), { at } = await import('../public/people/gestures.js'), { createProps } = await import('../public/people/props.js'), { lookFrom } = await import('../public/people/wardrobe.js'), { MOVES, geared, PLAIN } = await import('../public/visit/reserve/miles-gear.js');
const file = readFileSync(new URL('../public/avatar-assets/motion.bin', import.meta.url)), bank = openMotion(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)), rigs = JSON.parse(readFileSync(new URL('./fixtures/people-rigs.json', import.meta.url), 'utf8')), props = createProps({ THREE });
function person(name) {
  const rig = rigs[name], bones = {}, bind = {}, group = new THREE.Group(), list = []; for (const [n, b] of Object.entries(rig.bones)) { const o = new THREE.Bone(); o.name = n; o.position.fromArray(b.at); bones[n] = o; bind[n] = { p: b.p, q: b.q, parent: b.parent }; list.push(o); (b.parent ? bones[b.parent] : group).add(o); }
  const inverse = list.map(b => new THREE.Matrix4().compose(new THREE.Vector3(...bind[b.name].p), new THREE.Quaternion(...bind[b.name].q), new THREE.Vector3(1, 1, 1)).invert()); return { name, bones, bind, group, marks: rig.marks, leg: rig.leg, bodyY: rig.bodyY, skeleton: new THREE.Skeleton(list, inverse) };
}
for (const name of ['man', 'woman']) for (const move of MOVES) for (const pitch of [-.3, 0, .4]) for (const low of [0, 1]) {
  const p = person(name), poser = createPoser(bank, p); poser.apply({ clip: 'stand', phase: .3 }, [at(move, 1, { side: 'R', arg: { pitch, low, kick: 0 } })]); props.hold(p, 'miles-rifle', { side: 'R' }).update?.(0); p.group.updateMatrixWorld(true); if (move !== 'rifle_aim') continue;
  const gun = p.group.getObjectByName('prop-miles-rifle'), way = new THREE.Vector3(0, 0, 1).transformDirection(gun.matrixWorld), guard = new THREE.Vector3(0, .03, .30).applyMatrix4(gun.matrixWorld), left = new THREE.Vector3().setFromMatrixPosition(p.bones['Middle2.L'].matrixWorld);
  assert.ok(Math.abs(Math.asin(way.y) - pitch) < .2 && Math.abs(way.x) < .25, `${name}: the rifle points at ${way.toArray().map(v => v.toFixed(2))} instead of ${pitch}`); assert.ok(guard.distanceTo(left) < .14, `${name}: the left hand is off the rifle`);
}
{ const look = lookFrom({}, { id: 'x', gear: geared({ gear: { ...PLAIN, hat: ['duty', '#222222'] } }, 1).gear }), names = look.props.map(p => p.name || p); assert.ok(names.includes('helmet-miles') && names.includes('miles-harness')); assert.ok(!names.some(n => /hat|cap/.test(n)), 'the helmet takes the place of the hat: ' + names); }
// ---- another player of the channel comes through the online part as somebody in the exercise, not as somebody in another room ----
{ const element = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, children: [], append() {}, appendChild() {}, remove() {}, addEventListener() {}, setAttribute() {}, querySelector: element, getContext: () => new Proxy({}, { get: (_, k) => k === 'measureText' ? () => ({ width: 10 }) : () => {}, set: () => true }) });
  globalThis.addEventListener = () => {}; globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.document = { getElementById: () => null, body: element(), head: element(), createElement: element, addEventListener() {} };
  const { createOnline } = await import('../public/online/univ-online.js'), scene = new THREE.Scene(), st = { mode: 'walk', pos: new THREE.Vector3(A.x, Y, A.z), yaw: 0 }, online = createOnline({ THREE, st, scene, camera: { getWorldPosition: v => v.copy(st.pos) }, COLORS: ['#778899'], makePerson: () => new THREE.Group(), makeSuit: () => new THREE.Group() });
  const word = R.pack({ slot: 12, state: 0, low: true, start: 9, down: 3, target: 0, hits: 1, shots: 2 }), look = online._encode().look; look[0] = 'c100x100y0'; look[1] = 'mw' + word;
  online._onState([{ id: 'dana', name: 'dana', x: A.x + 5, y: Y, z: A.z, yaw: 1, speed: 0, look }]); for (let i = 0; i < 20; i++) online.update(.05); const [d] = online.miles();
  assert.equal(d.text, word); assert.ok(Math.abs(d.x - A.x - 5) < .5); assert.ok(online.peers()[0].shown, 'seen in the street'); assert.equal(online.peers()[0].room, '');
  globalThis.__koopMiles = { token: word }; assert.equal(online._encode().look[1], 'mw' + word, 'and this device sends its own'); globalThis.__koopMiles = null; }
console.log('[PASS] reserve-miles');
