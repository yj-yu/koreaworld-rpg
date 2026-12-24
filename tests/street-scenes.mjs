// Little scenes of the street (public/npc/street-scenes.js) on a plain pavement, without a browser: every scene is cast, played and ends
// with everybody walking on; nobody jumps, leaves the pavement or keeps a place or a gesture; a scene lets go at once when the player
// speaks to somebody, something happens nearby or somebody is taken out of the street. Run: node tests/street-scenes.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStreetScenes, KINDS, weights, EVERY, MOST, free } from '../public/npc/street-scenes.js';
import { createStreetEvents } from '../public/npc/street-events.js';
import { turnStride } from '../public/npc/gait.js';

let seed = 1; const rand = () => (seed = seed * 48271 % 2147483647) / 2147483647;
const WIDE = 5, LONG = 90, pave = (x, z) => Math.abs(x) < WIDE && Math.abs(z) < LONG, gestures = readFileSync(new URL('../public/people/gestures.js', import.meta.url), 'utf8');
const { hypot, sin, cos, atan2, min } = Math;
let ids = 0;
function walker(x, z, dir, age, more = {}) {
  return { npc: { uuid: 'p' + ++ids, age, sex: ids & 1 ? '남자' : '여자' }, _cid: 'cr:' + ids, isCrowd: true, hs0: ids * 7919, x, z, y: 0, yaw: dir > 0 ? 0 : Math.PI, d: dir, spd: 1.25, wt: 0, st: undefined, gaitMode: 1, ws: 0, zone: 'commercial', _tx: x, _tz: dir * LONG, act: undefined, gm: 0, ...more };
}
// what npc.js does with the fields that a scene writes (its branch for a.st, and walking on)
function move(a, dt) {
  const x0 = a.x, z0 = a.z; if (a.wt > 0) a.wt -= dt;
  if (a.st && a.wt > 0) {
    const s = a.st, r = hypot(s.x - a.x, s.z - a.z);
    if (r > .05) { let stp = min(r, (s.v || a.spd) * dt), lx = (s.x - a.x) / r, lz = (s.z - a.z) / r; if (!(s.go && r < .8)) stp *= turnStride(a, lx, lz, dt); a.x += lx * stp; a.z += lz * stp; a.wt += dt; a.gaitMode = 1; }
    else { a.x = s.x; a.z = s.z; a.yaw += atan2(sin(s.yaw - a.yaw), cos(s.yaw - a.yaw)) * min(1, dt * 4); a.gaitMode = 0; }
  } else if (!a.st) { if (Math.abs(a.z) > LONG - 2) { a.d = a.z > 0 ? -1 : 1; a._tz = a.d * LONG; } a.z += a.d * a.spd * (a._rush ? 2.3 : 1) * dt * turnStride(a, 0, a.d, dt); a.gaitMode = 1; }
  if (a.st && !(a.wt > 0)) a.st = 0;
  return hypot(a.x - x0, a.z - z0) / dt;
}
function world(h, o = {}) {
  const S = createStreetEvents(() => t), said = []; let t = 0; const all = [];
  const scenes = createStreetScenes({ ok: (x, z) => pave(x, z), wall: x => x > WIDE, unseen: () => false, weekend: () => !!o.we, wx: () => o.wx || 'clear', harsh: () => false, quiet: () => false, street: S, rand });
  const w = { all, S, scenes, said, get t() { return t; }, taken: null, step(dt = 1 / 20) { t += dt; scenes.step(t, dt, all, 0, w.pz ?? 0, h, w.taken); for (const a of all) { const v = move(a, dt); assert.ok(v < 3.9, 'nobody jumps: ' + v.toFixed(1)); if (!o.loose) assert.ok(pave(a.x, a.z), 'stays on the pavement ' + [a.x, a.z, a._cid, a.st?.scene, scenes.live.map(s => s.kind)]); if (a.gm > t && a._said !== a.gm) { a._said = a.gm; said.push(a.gl); } } } };
  return w;
}
const crowd = (n, ages) => Array.from({ length: n }, (_, i) => walker(-3.5 + rand() * 7, (i & 1 ? 1 : -1) * (16 + rand() * 12), rand() < .5 ? 1 : -1, ages[i % ages.length]));

// every scene, one at a time
const HOUR = { bye: 21, tipsy: 23, seeoff: 21.5, late: 8.5 }, AGES = { friend: [27, 29, 66, 70, 45, 48], window: [36, 7] }, seen = new Set();
for (const kind of KINDS) {
  let done = 0, tries = 0, longest = 0;
  for (; done < 4 && tries < 400; tries++) {
    const w = world(HOUR[kind] ?? 14); w.pz = 0; w.all.push(...crowd(20, AGES[kind] || [26, 28, 33, 45, 30, 51]));
    if (kind === 'window') for (let i = 1; i < 20; i += 2) { const k = w.all[i], g = w.all[i - 1]; k.npc.guardianUuid = g.npc.uuid; k.isCrowd = g.isCrowd = false; k.x = Math.min(4, g.x + .5); k.z = g.z; k.yaw = g.yaw; k.d = g.d; }
    w.scenes.step(0, 0, w.all, 0, 0, 14); const s = w.scenes.start(kind); if (!s) continue; const cast = s.cast, before = cast.map(a => a.act); let n = 0;
    while (w.scenes.live.includes(s) && n++ < 20 * 140) { w.step(); for (const a of cast) if (a.act && !before.includes(a.act)) { seen.add(a.act.name); before.push(a.act); } }
    assert.ok(!w.scenes.live.includes(s), kind + ' comes to an end'); longest = Math.max(longest, n / 20);
    for (const a of cast) { assert.ok(!a.st, kind + ': the place is given back'); assert.ok(!a.act?.hold, kind + ': no gesture is kept'); assert.ok(!a.drunk && !a._rush, kind); }
    if (w.scenes.stats.cancelled) continue;
    done++; const z = cast.map(a => a.z); for (let i = 0; i < 80; i++) w.step(); if (!cast.some(a => w.scenes.holds(a))) assert.ok(cast.every((a, i) => Math.abs(a.z - z[i]) > .8), kind + ': everybody walks on');
  }
  assert.ok(done >= 4, `${kind} is played to the end (${done} in ${tries})`); assert.ok(longest < 110, `${kind} ${longest} s`);
}
for (const g of seen) assert.match(gestures, new RegExp(`\\n  ${g}: \\[`), g + ' is a gesture of people/gestures.js');
assert.ok(seen.size > 20, 'many gestures: ' + seen.size);

// letting go
const begin = kind => { for (let i = 0; i < 300; i++) { const w = world(14); w.all.push(...crowd(20, [26, 28, 33, 45])); w.step(); w.scenes.cancel(); const s = w.scenes.start(kind); if (s) { for (let k = 0; k < 40; k++) w.step(); if (w.scenes.live.includes(s)) return [w, s]; } } assert.fail('no ' + kind); };
for (const [why, f] of [['the player speaks', (w, s) => { w.taken = s.cast[1].npc.uuid; }], ['a blast', (w, s) => w.S.post('blast', s.cast[0].x + 5, s.cast[0].z)], ['run over', (w, s) => { s.cast[0].kdT = 4; }],
  ['somebody else needs them', (w, s) => { s.cast[1].st = { x: 0, z: 0, s: 1 }; s.cast[1].wt = 3; }], ['the street is refilled', (w, s) => { w.all.splice(w.all.indexOf(s.cast[1]), 1); }]]) {
  const [w, s] = begin('friend'), own = s.cast[0].st; f(w, s); for (let k = 0; k < 9; k++) w.step(); assert.ok(!w.scenes.live.includes(s), why); assert.ok(s.cast[0].st !== own && !s.cast[0].act, why + ': free again');
  if (why === 'somebody else needs them') assert.equal(s.cast[1].st?.x, 0, 'the new place is not taken away');
}

// a quarter of an hour in one street: 20 to 40 s between two scenes, never more than three, all kinds of them
{ const w = world(14); w.all.push(...crowd(26, [26, 28, 33, 45, 66, 70, 51, 30])); let most = 0, prev = 0, at = []; for (let i = 0; i < 20 * 900; i++) { w.step(); most = Math.max(most, w.scenes.live.length); if (w.scenes.stats.started > prev) { prev = w.scenes.stats.started; at.push(w.t); } }
  assert.ok(most <= MOST); for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] >= EVERY[0] - .1); assert.ok(prev >= 6 && Object.keys(w.scenes.stats.by).length >= 5, JSON.stringify(w.scenes.stats)); console.log('15 minutes:', JSON.stringify(w.scenes.stats), 'most at once', most, 'spoken', w.said.length); }
// People are spread over the whole street and hardly anybody is in view: some of those far off and out of sight walk in. Nobody is
// taken from in front of the player, put down in front of them, or added.
{ const S = createStreetEvents(() => 0), looks = (x, z) => z > 0 && Math.abs(x) < z * .6, all = crowd(20, [26, 30, 45]); all.forEach((a, i) => { a.z = (i & 1 ? -1 : 1) * (75 + i); }); let t = 0; const p = new Map();
  const spots = () => Array.from({ length: 30 }, () => { const d = rand() < .5 ? 1 : -1; return { x: -4 + rand() * 8, z: -60 + rand() * 120, y: 0, yaw: d > 0 ? 0 : Math.PI, d, ch: {}, pts: [], vi: 0, ln: 0, zone: 'commercial' }; });
  const scenes = createStreetScenes({ ok: pave, wall: () => false, unseen: (x, z) => !looks(x, z), weekend: () => false, wx: () => 'clear', street: S, spots, rand });
  for (let i = 0; i < 20 * 600; i++) { t += .05; for (const a of all) p.set(a, [a.x, a.z]); scenes.step(t, .05, all, 0, 0, 14); for (const a of all) { const [x, z] = p.get(a); if (hypot(a.x - x, a.z - z) > .5) { assert.ok(!looks(x, z) && !looks(a.x, a.z), 'moved only out of sight'); assert.ok(hypot(x, z) > 24); } a.y ??= 0; move(a, .05); } }
  assert.equal(all.length, 20); assert.ok(scenes.stats.gathered >= 4 && scenes.stats.started >= 5, JSON.stringify(scenes.stats)); console.log('thin street, 10 minutes:', JSON.stringify(scenes.stats)); }
// late at night only a few people are left: they stay where they are instead of all turning up beside the player
{ const all = crowd(7, [26, 30, 45]); all.forEach((a, i) => { a.z = -(75 + i); a.y = 0; }); const spots = () => [{ x: 0, z: -20, y: 0, yaw: 0, d: 1, ch: {}, pts: [], vi: 0, ln: 0, zone: 'commercial' }];
  const scenes = createStreetScenes({ ok: pave, wall: () => false, unseen: (x, z) => z <= 0, weekend: () => false, wx: () => 'clear', street: createStreetEvents(() => 0), spots, rand });
  for (let i = 1; i <= 20 * 120; i++) scenes.step(i * .05, .05, all, 0, 0, 23); assert.equal(scenes.stats.gathered, 0, 'a quiet street stays quiet'); }
// what is not done in the rain, at night, or by people who are busy
const wet = weights({ h: 14, wet: true, shops: true }), night = weights({ h: 3.5, shops: true }), late = weights({ h: 23, shops: true });
assert.ok(!wet.photo && !wet.flyer && wet.ask > 0); assert.ok(Object.values(night).every(v => !v), 'nobody at half past three'); assert.ok(late.tipsy && !late.photo && !late.window);
assert.ok(free(walker(0, 0, 1, 30), 1)); for (const x of [{ st: {} }, { talkT: 2 }, { _crossWalk: true }, { cmp: 'x' }, { strl: true }, { wt: 2 }, { hl: true }, { _cid: 'dl:1' }]) assert.ok(!free(walker(0, 0, 1, 30, x), 1), JSON.stringify(x));
// cost while nothing happens
{ const w = world(3.5); w.all.push(...crowd(40, [30])); const n = 2e5, t0 = performance.now(); for (let i = 0; i < n; i++) w.scenes.step(i / 60, 1 / 60, w.all, 0, 0, 3.5); console.log('idle', ((performance.now() - t0) / n * 1000).toFixed(2), 'microseconds a frame'); }
// npc.js and habits.js read what a scene writes
const npc = readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8'), habits = readFileSync(new URL('../public/people/habits.js', import.meta.url), 'utf8');
assert.match(npc, /scenes\.step\(simT, dt, all, px, pz, h,/); assert.match(npc, /s\.v \|\| a\.spd/); assert.match(npc, /this\.act = undefined; this\.drunk = undefined;/); assert.match(habits, /wish = c\.act/);
console.log('street scenes ok:', KINDS.join(', '));
