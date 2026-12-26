// People near the viewer put their feet down and leave them there: walking, stopping, turning on the spot, setting off again.
// One body with the published packs walks a scripted path; what counts is how fast its feet move while they carry it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createFeet, createFooting, createStance, createWeight } from '../public/people/feet.js';
import { createDriver, createMind } from '../public/people/actor.js';
import { createBody } from '../public/people/pose.js';
import { createParts } from '../public/people/parts.js';
import { createStore, createShelf } from '../public/people/pack.js';
import { faceFor } from '../public/people/faces.js';
import { openMotion } from '../public/avatar/motion-clips.js';
import { MeshoptSimplifier } from '../public/lib/meshopt_simplifier.js';

const packs = (process.env.PEOPLE_PACKS || 'public/people-packs') + '/', read = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
await MeshoptSimplifier.ready; const shelf = await createShelf(packs, async f => JSON.parse(fs.readFileSync(f))).ready, bank = openMotion(read('public/avatar-assets/motion.bin'));
const P = createParts({ base: packs, pack: createStore(packs, async f => read(f.replace(/\?.*/, '')), { shelf }), simplifier: MeshoptSimplifier, pixels: async () => ({ data: new Uint8ClampedArray(4).fill(200), width: 1, height: 1 }), bank }); await P.start();
const look = { sex: 'f', ...faceFor(3, { sex: 'f', age: 30 }), hair: { style: 'long', colour: 0x120d0b }, wear: [{ name: 'jeans', tint: 0x445566 }, { name: 'hoodie', tint: 0x998877 }], shoes: { name: 'sneakers', tint: 0xeeeeee } }, info = await P.build(look, 3);

// walks at 1.34 m/s, stops dead after 4 s, turns by 100 degrees at 7 s, sets off again at 9 s and walks round a corner at 11 s
const script = t => ({ go: t < 4 || t > 9, yaw: t < 7 ? 0 : t < 11 ? 1.75 : 3.2 }), DT = 1 / 60;
function walk(held, { ws = 0, seed = 5 } = {}) {
  const body = createBody(THREE, bank, info), mind = createMind(bank, look, seed), weight = createWeight(), feet = createFeet(info.bones), c = { x: 0, z: 0, yaw: 0, ws, gaitMode: 1 }, out = []; let last = null, clip = null, from = null, fromPhase = 0, k = 1, was = null, lastPhase = 0;
  for (let i = 0; i < 14 / DT; i++) {
    const t = i * DT, s = script(t), turn = s.yaw - c.yaw; c.yaw += Math.sign(turn) * Math.min(Math.abs(turn), 5.2 * DT); c.gaitMode = s.go ? 1 : 0; if (s.go) { c.x += Math.sin(c.yaw) * 1.34 * DT; c.z += Math.cos(c.yaw) * 1.34 * DT; }
    const on = held ? weight.step(DT, c.x, c.z, c.yaw) : { x: c.x, z: c.z, yaw: c.yaw, speed: s.go ? 1.34 : 0 };
    mind.step(DT, c.gaitMode > 0 || on.speed > .3 ? Math.max(.05, on.speed) : 0, c, 0, body.leg);
    if (mind.clip !== clip) { from = clip; fromPhase = lastPhase; k = from ? 0 : 1; clip = mind.clip; } k = Math.min(1, k + DT / .25); lastPhase = mind.phase;
    body.play(clip, mind.phase, from, fromPhase, k * k * (3 - 2 * k)); body.settle(); const origin = Math.round(on.z / 16) * 16, W = body.world(on.x, 0, on.z - origin, on.yaw, 1); if (held) feet.step(W, DT, on.x, 0, on.z - origin, 0, origin, 1, clip.stride > 0, clip.stride > 0 && k >= 1);
    const now = feet.legs.map(g => [W[g.t + 3], W[g.t + 7], W[g.t + 11] + origin]), v = last ? now.map((p, j) => Math.hypot(p[0] - last[j][0], p[2] - last[j][2]) / DT) : [0, 0];
    out.push({ t, go: s.go, clip: clip.name, v, y: now.map(p => p[1]), speed: was ? Math.hypot(on.x - was[0], on.z - was[1]) / DT : 0, W: W.slice(), off: feet.legs.map(g => Math.hypot(g.ox, g.oz)), down: feet.legs.map(g => +g.down) }); last = now; was = [on.x, on.z];
  }
  return out;
}
if (process.argv[2]) { for (const h of [false, true]) { const o = walk(h, { ws: +process.argv[3] || 0 }); console.log(h); for (const [a, b] of [[2, 2.8], [3.95, 4.9], [6.95, 7.9], [8.95, 10]]) { for (const f of o.filter((f, i) => f.t >= a && f.t < b && i % 3 === 0)) console.log(f.t.toFixed(2), f.clip.padEnd(8), 'v', f.v.map(x => x.toFixed(2)).join(' '), 'y', f.y.map(x => x.toFixed(3)).join(' '), 'body', f.speed.toFixed(2), 'off', f.off.map(x => x.toFixed(2)).join(' '), f.down.join('')); console.log(); } } process.exit(); }

// speed of the slower foot, the one that carries the body, over a stretch of time; skids: moments when a foot flat on the ground moves
const share = (list, q) => list.sort((a, b) => a - b)[Math.floor(q * (list.length - 1))], rest = info.bones.find(b => b.name === 'Toe.L').bindP[1];
const carrying = (o, a, b, q) => share(o.filter(f => f.t > a && f.t < b).map(f => Math.min(...f.v)), q), skids = o => o.filter(f => f.v.some((v, i) => v > .4 && f.y[i] < rest + .004)).length;
const hardest = o => Math.max(...o.slice(1).map((f, i) => Math.abs(f.speed - o[i].speed) / DT).slice(2));
for (const [name, options, stop] of [['plain', {}, .15], ['another gait', { seed: 11 }, .15], ['at the phone', { ws: 5 }, .3], ['another style', { ws: 3 }, .4]]) {
  const now = walk(true, options), raw = walk(false, options), r = { walk: carrying(now, 1, 4, .9), stop: carrying(now, 4, 5, .95), turn: carrying(now, 7, 8.5, .95), go: carrying(now, 9, 10, .85), skids: skids(now), deepest: Math.min(...now.flatMap(f => f.y)) - rest, speedUp: hardest(now) };
  console.log(name.padEnd(14), Object.entries(r).map(([k, v]) => k + ' ' + v.toFixed(3)).join(', '), '| before: turn', carrying(raw, 7, 7.3, .5).toFixed(2), 'speedUp', hardest(raw).toFixed(0));
  assert.ok(r.walk < .15 && r.go < .15, name + ': the foot that carries the body slides in a walk'); assert.ok(r.stop < stop, name + ': feet slide when the person stops');
  assert.ok(r.turn < .05 && carrying(raw, 7, 7.3, .5) > .5, name + ': feet stay planted in a turn on the spot'); assert.equal(r.skids, 0, name + ': a foot flat on the ground skids');
  assert.ok(r.deepest > -.004, name + ': no foot goes under the ground'); assert.ok(r.speedUp < 8, name + ': the body starts and stops with its weight');
  const end = now.at(-1), goal = raw.at(-1), hip = f => [f.W[3], f.W[11]].map(Number); assert.ok(Math.hypot(hip(end)[0] - hip(goal)[0]) < .5, name + ': and stays with the citizen it shows');
  // legs keep their length and every number is finite
  const U = info.bones.findIndex(b => b.name === 'UpperLeg.L') * 12, K = info.bones.findIndex(b => b.name === 'LowerLeg.L') * 12, F = info.bones.findIndex(b => b.name === 'Foot.L') * 12, long = (W, a, b) => Math.hypot(W[a + 3] - W[b + 3], W[a + 7] - W[b + 7], W[a + 11] - W[b + 11]);
  for (const [a, b] of [[U, K], [K, F]]) { const all = now.map(f => long(f.W, a, b)); assert.ok(Math.max(...all) - Math.min(...all) < .002, name + ': a leg changes its length'); }
}

// carried away or put elsewhere: nobody stretches a leg after the old place
{ const feet = createFeet(info.bones), body = createBody(THREE, bank, info), stand = bank.clips.get('stand'); body.play(stand, 0); body.settle();
  for (let i = 0; i < 30; i++) feet.step(body.world(0, 0, 0, 0, 1), DT, 0, 0, 0, 0, 0, 1, false, false);
  const plain = body.world(5, 0, 0, 0, 1).slice(), W = body.world(5, 0, 0, 0, 1); feet.step(W, DT, 5, 0, 0, 0, 0, 1, false, false); assert.deepEqual(W, plain, 'after a jump the pose is the plain one');
  const w = createWeight(); w.step(DT, 3, 4, 1); assert.deepEqual([w.x, w.z, w.yaw], [3, 4, 1]); w.step(DT, 30, 4, 1); assert.equal(w.x, 30); }

// The player: their place answers the keys at once, only the body settles behind it. Scene objects instead of numbers, the rest is the same.
const rigs = JSON.parse(fs.readFileSync('tests/fixtures/people-rigs.json'));
function play(held, rigName, speed, stand = false, halt = 2) {
  const rig = rigs[rigName], bones = {}, host = new THREE.Group(), obj = new THREE.Group(); host.add(obj); for (const [n, b] of Object.entries(rig.bones)) { const o = new THREE.Bone(); o.position.fromArray(b.at); bones[n] = o; (b.parent ? bones[b.parent] : obj).add(o); }
  const list = Object.entries(rig.bones).map(([name, b]) => ({ name, parent: b.parent, bindP: b.p, bindQ: b.q })), driver = createDriver(bank, { sex: 'f' }, 3), stance = createStance(THREE, bones, list), weight = createWeight(16), out = []; let last = null, yaw = 0, z = 0, x = 0, late = 0;
  for (let i = 0; i < 6 / DT; i++) {
    const t = i * DT, go = !stand && (t < halt || t > 4.5), want = t < 3 ? 0 : 2.2, d = want - yaw; if (go || stand) yaw += d * Math.min(1, DT * 12); if (go) { x += Math.sin(yaw) * speed * DT; z += Math.cos(yaw) * speed * DT; }
    host.position.set(x, 0, z); host.rotation.y = yaw; const on = held ? weight.step(DT, x, z, yaw) : { x, z, speed: go ? speed : 0 }, dx = on.x - x, dz = on.z - z, s = Math.sin(yaw), k = Math.cos(yaw); obj.position.set(dx * k - dz * s, 0, dx * s + dz * k); late = Math.max(late, Math.hypot(dx, dz));
    driver.think(DT, go || held && on.speed > .3 ? Math.max(.05, on.speed) : 0, undefined, { gaitMode: go ? (speed > 2.6 ? 2 : 1) : 0, pace: speed }, '', rig.leg); driver.pose({ bones, list, leg: rig.leg, bodyY: rig.bodyY, look: {}, marks: rig.marks }, DT); if (held) stance.step(DT, on.x, 0, on.z, 1, driver.mind.clip.stride > 0, driver.mind.clip.stride > 0 && driver.steady);
    host.updateMatrixWorld(true); const now = ['L', 'R'].map(s => new THREE.Vector3().setFromMatrixPosition(bones['Toe.' + s].matrixWorld)), v = last ? now.map((p, j) => Math.hypot(p.x - last[j].x, p.z - last[j].z) / DT) : [0, 0]; last = now;
    out.push({ t, v, clip: driver.mind.clip.name, y: now.map(p => p.y - rig.bones['Toe.L'].p[1]) }); for (const b of Object.values(bones)) assert.ok(Math.abs(b.quaternion.length() - 1) < .01);
  }
  return { out, late };
}
for (const name of Object.keys(rigs)) for (const speed of [1.4, 5]) {
  const now = play(true, name, speed), raw = play(false, name, speed), turn = play(true, name, speed, true), was = play(false, name, speed, true), f = (o, a, b, q) => +carrying(o.out, a, b, q).toFixed(2);
  // how a stop looks depends on where in the step it comes: the mean of eight moments a tenth of a second apart
  let stop = 0; for (let i = 0; i < 8; i++) stop += carrying((i ? play(true, name, speed, false, 2 + i / 10) : now).out, 2 + i / 10, 2.6 + i / 10, .9) / 8; stop = +stop.toFixed(2);
  assert.ok(stop < (speed > 2 ? .6 : .12) && (speed > 2 || f(now, 1, 2, .5) < .1), `the feet of the ${name} slide at ${speed} m/s`); assert.ok(f(turn, 3, 3.3, .5) < .06 && f(was, 3, 3.3, .5) > .3, `the ${name} turns on planted feet`);
  const jump = o => Math.max(...o.out.filter(k => k.t > 2.02 && k.t < 3).flatMap(k => k.v)); assert.ok(jump(now) < speed * 1.6 + 2.5, `the ${name} snaps out of a gait of ${speed} m/s: ${jump(now)}`);
  assert.ok(now.late < .4 && Math.min(...now.out.flatMap(o => o.y)) > -.03, `the ${name} falls behind the player`); assert.equal(now.out.find(o => o.t > 4.5 && !/^stand/.test(o.clip))?.t.toFixed(2), '4.52', 'the first step comes with the key');
  console.log('player', name, speed, 'm/s: walk', f(raw, 1, 2, .5), f(now, 1, 2, .5), 'stop', f(raw, 2, 2.6, .9), stop, 'turn', f(was, 3, 3.3, .5), f(turn, 3, 3.3, .5), 'behind', now.late.toFixed(2));
}

// Hills, kerbs and stairs: each foot stands on the ground under it, and the body goes up and down without steps in its height.
const toe = Object.fromEntries(['L', 'R'].map(s => [s, info.bones.find(b => b.name === 'Toe.' + s).bindP[1]])), ankle = info.bones.find(b => b.name === 'Foot.L').bindP[1];
function climb(ground, held, { yaw = 0, still = false, slope = ground, tread = null } = {}) {
  const body = createBody(THREE, bank, info), mind = createMind(bank, look, 5), feet = createFeet(info.bones), footing = createFooting(), c = { x: 0, z: 0, yaw, ws: 0, gaitMode: still ? 0 : 1 }, out = []; let asked = 0, own = slope(0, 0), sx = 0, sz = 0, last = null, high = 0;
  const ask = (who, x, z) => { asked++; return slope(x, z); }; footing.tread = tread;
  for (let i = 0; i < 8 / DT; i++) {
    if (!still) { c.x += Math.sin(yaw) * 1.34 * DT; c.z += Math.cos(yaw) * 1.34 * DT; } mind.step(DT, still ? 0 : 1.34, c, 0, body.leg);
    if (Math.hypot(c.x - sx, c.z - sz) > .3) { sx = c.x; sz = c.z; } const to = slope(sx, sz); own += Math.max(-DT * 4.5, Math.min(DT * 4.5, to - own)); // as npc.js has it
    const y = held ? footing.step(DT, c.x, c.z, yaw, own, ask, c) + footing.drop : own, clip = mind.clip; body.play(clip, mind.phase); body.settle(); const W = body.world(c.x, y, c.z, yaw, 1); feet.step(W, DT, c.x, y, c.z, 0, 0, 1, clip.stride > 0, clip.stride > 0, held ? footing : null, 0);
    const over = feet.legs.map((g, j) => W[g.t + 7] - toe['LR'[j]] - ground(W[g.t + 3], W[g.t + 11])), heel = feet.legs.map(g => W[g.f + 7] - ankle - ground(W[g.f + 3], W[g.f + 11])), at = feet.legs.map(g => [W[g.t + 3], W[g.t + 11]]), v = last ? at.map((p, j) => Math.hypot(p[0] - last[j][0], p[1] - last[j][1]) / DT) : [0, 0]; last = at;
    if (i * DT > 1) out.push({ sunk: -Math.min(0, ...over), float: Math.max(0, Math.min(...over, ...(tread ? heel : []))), heel: -Math.min(0, ...heel), slide: Math.min(...v), jerk: Math.abs(y - high) / DT }); high = y; for (const x of W) assert.ok(Number.isFinite(x));
  }
  const q = (k, p) => share(out.map(o => o[k]), p); return { sunk: q('sunk', .98), float: q('float', .98), heel: q('heel', .98), slide: q('slide', .9), rise: q('jerk', .995), asked: asked / (8 / DT) };
}
const hill = g => (x, z) => z * g, kerb = (x, z) => (z > 5 ? .15 : 0), stairs = (x, z) => Math.floor(Math.max(0, z) / .32) * .16, ramp = (x, z) => Math.max(0, z * .5 - .08), down = (x, z) => -Math.floor(Math.max(0, z) / .32) * .16, downRamp = (x, z) => -Math.max(0, z * .5 - .08);
// most: sunk, above the ground, heel sunk, slide, rise of the body in m/s. Stairs without known treads are only roughly met: the ground is asked for every 20 cm.
for (const [name, ground, options, most] of [['flat', hill(0), {}, [.004, .045, .004, .1, .01]], ['up 15%', hill(.15), {}, [.01, .055, .01, .14, .5]], ['down 15%', hill(-.15), {}, [.01, .055, .01, .1, .5]], ['up 30%', hill(.3), {}, [.01, .075, .01, .22, 1]], ['down 30%', hill(-.3), {}, [.01, .055, .01, .1, 1]], ['kerb', kerb, {}, [.01, .055, .01, .1, 1]], ['stairs', stairs, {}, [.12, .14, .05, .4, 2]], ['stairs, treads known', stairs, { slope: ramp, tread: stairs }, [.01, .11, .01, .25, 1.5]], ['down the stairs', down, { slope: downRamp, tread: down }, [.01, .07, .01, .1, 1.5]], ['standing on 25%', hill(.25), { still: true }, [.01, .035, .01, .01, .01]], ['standing across 25%', hill(.25), { still: true, yaw: 1.57 }, [.01, .035, .01, .01, .01]]]) {
  // where in the step a single kerb comes is chance: the mean of seven kerbs a tenth of a metre apart, which is one step
  const all = name === 'kerb' ? Array.from({ length: 7 }, (_, i) => climb((x, z) => kerb(x, z - i / 10), true, options)) : [climb(ground, true, options)], now = Object.fromEntries(Object.keys(all[0]).map(k => [k, all.reduce((s, o) => s + o[k], 0) / all.length])), raw = climb(ground, false, options), say = o => Object.entries(o).map(([k, v]) => k + ' ' + v.toFixed(3)).join(', ');
  console.log(name.padEnd(20), say(now), '| before:', say(raw));
  assert.ok(all.every(o => o.float < .13 && o.sunk <= Math.max(.05, most[0])), name + ': no single edge puts a foot far off the ground'); assert.ok(now.sunk <= most[0] && now.float <= most[1] && now.heel <= most[2], name + ': a foot is in the ground or above it'); assert.ok(now.slide < most[3], name + ': feet slide'); assert.ok(now.rise < most[4], name + ': the body jumps up or down'); assert.ok(now.asked < .16, name + ': the ground is asked for too often');
}
{ const f = createFooting(), a = {}, ask = () => 9; assert.equal(f.step(DT, 0, 0, 0, 2, ask, a), 2, 'another level is not the ground of this person'); f.reset(); assert.ok(!f.on && !f.drop); }
// The ground under somebody can be found at another height from one frame to the next, when a new stretch of road arrives. The body goes there; a foot
// that stayed behind at the old height would fold the leg, as if sitting in the air.
for (const jump of [-.3, .3]) {
  const body = createBody(THREE, bank, info), mind = createMind(bank, look, 5), feet = createFeet(info.bones), footing = createFooting(), c = { x: 0, z: 0, yaw: 0, ws: 0, gaitMode: 1 }, high = [[], []]; let now = 0, own = 0;
  for (let i = 0; i < 6 / DT; i++) {
    const t = i * DT; if (t >= 3) now = jump; c.z += 1.34 * DT; mind.step(DT, 1.34, c, 0, body.leg); own += Math.max(-DT * 4.5, Math.min(DT * 4.5, now - own));
    const y = footing.step(DT, 0, c.z, 0, own, () => now, c) + footing.drop; body.play(mind.clip, mind.phase); body.settle(); const W = body.world(0, y, c.z, 0, 1), raw = W.slice(); feet.step(W, DT, 0, y, c.z, 0, 0, 1, true, true, footing, 0);
    const foot = info.bones.findIndex(b => b.name === 'Foot.L') * 12, other = info.bones.findIndex(b => b.name === 'Foot.R') * 12, off = Math.max(...[foot, other].map(o => Math.abs(W[o + 7] - raw[o + 7]))); if (t > 1) high[+(t >= 3)].push(off);
  }
  const most = Math.max(...high[1]), long = high[1].filter(o => o > .12).length * DT; console.log(`ground ${jump > 0 ? 'up' : 'down'} at once: a foot is ${(most * 100).toFixed(0)} cm from its pose, over 12 cm for ${long.toFixed(2)} s`);
  assert.ok(long < .12, 'the feet come along when the ground is found at another height');
}
console.log('people-feet: ok');
