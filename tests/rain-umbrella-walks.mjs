// An umbrella in the hand when it rains late, and an arm up for a taxi at night. The table of baked walks
// (public/people/crowd.js) is full within a minute of play and gives no row back. A walk with something done on top of it
// (an act) that is asked for later finds no room, the plain walk steps in, and that one has neither the arm nor a place for
// the hand: nobody held an umbrella, nobody hailed. So walkers.js bakes the plain walk and the plain stand of every rig with
// the umbrella and the plain stand with the arm up at the start, and they stand in. far-things.js lends the two with the
// umbrella to the citizens of npc.js who are too far for a body of their own; their umbrella was tipped at the hip.
// The table is filled here for real, on the four rigs of tests/fixtures. What walkers.js does with it lives in a closure
// that needs the whole stage, so its steps are read from the source and repeated on the table.
// Seen in the game. Gwanghwamun, a dry minute and then rain: of 17, 12 and 20 far citizens with an umbrella all held it over
// the head (before: none of 12, 9 and 13), and the far walkers kept theirs (46 of 46). Gangnam Station at midnight: six far
// walkers hailed in 150 s, with the arm in their rows in 183 of 183 samples (before: 0 of 157).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { openMotion } from '../public/avatar/motion-clips.js';
import { createWalks } from '../public/people/crowd.js';
import { createFarThings } from '../public/people/far-things.js';
import { createActor } from '../public/people/gestures.js';
import { createPoser } from '../public/people/poser.js';
import { createProps } from '../public/people/props.js';

const read = f => readFileSync(new URL(f, import.meta.url), 'utf8'), walkers = read('../public/people/walkers.js'), crowd = read('../public/people/crowd.js'), things = read('../public/people/far-things.js');

// ---- what the source says
assert.match(crowd, /rows = 4096/, 'a fixed number of rows');
assert.match(crowd, /if \(next \+ n \+ 1 > rows\) return null;/, 'no room, no new walk');
assert.match(crowd, /const label = \(rig, name, knees, act\) => rig \+ name \+ \(knees < 9 \? knees : ''\) \+ \(act \? '\+' \+ act\.key : ''\);/, 'a walk with an act has rows of its own, filed as clip+key');
const acts = walkers.indexOf("const ACTS = { umbrella: acting('umbrella', 'umbrella'), hail: acting('hail', 'high_hand') };"), first = walkers.indexOf("for (let r = 0; r < walks.rigs.length; r++) { for (const n of ['plain', 'stand']) walks.bake(r, n, 9, ACTS.umbrella); walks.bake(r, 'stand', 9, ACTS.hail); }"), choose = walkers.indexOf('function choose(');
assert.ok(acts > 0 && first > acts && choose > first, 'the spare walks are baked before anybody chooses one');
assert.match(walkers, /const act = gait === -3 \? ACTS\.hail : held \? ACTS\.umbrella : null; if \(w\.name === name && w\.act === act && w\.e\) return;/, 'nothing is asked while name and act stay');
// a walk that comes back without the hand: the plain one with the act. The name stays, so the next frame returns early.
assert.match(walkers, /let e = walks\.soon\(rig, name, act, false\);\n\s*if \(e && act && !e\.grip\) e = walks\.soon\(rig, gait > 0 \? 'plain' : 'stand', act\);/);
assert.match(walkers, /if \(!held \|\| !w\.e\.grip \|\| sharp < 4\) return null;/, 'the umbrella is drawn only for a walk that knows the hand');
assert.match(walkers, /const f = rowsOf\(w, rows\) \* w\.e\.n, a = Math\.min\(w\.e\.n - 1, Math\.floor\(f\)\), t = f - a, at = a \* 3,/, 'and its handle is mixed between two rows like the hand that holds it');
assert.match(things, /const SPARE = '\+umbrella', LENT = \[\{ name: 'umbrella', side: 'R' \}\];/, 'the same name as the label of crowd.js for the act of walkers.js');
assert.ok(!/if \(levels\.walks\.used > ROWS\) return null;/.test(things), 'a full table no longer means the bare clip');

// ---- the table, for real
const file = readFileSync(new URL('../public/avatar-assets/motion.bin', import.meta.url)), bank = openMotion(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
const conj = q => [-q[0], -q[1], -q[2], q[3]], mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
// the fixture keeps every bone by name with its place in the body; a rig wants a list with the turn against the parent
const rigs = Object.values(JSON.parse(read('./fixtures/people-rigs.json'))).map(r => ({ leg: r.leg, bodyY: r.bodyY, bones: Object.entries(r.bones).map(([name, b]) => ({ name, parent: b.parent, offset: b.at, rest: b.parent ? mul(conj(r.bones[b.parent].q), b.q) : b.q, bindP: b.p, bindQ: b.q })) }));
const walks = createWalks({ THREE, bank, rigs }), N = rigs.length, headOf = r => rigs[r].bones.find(b => b.name === 'Head').bindP[1];
// the acts as walkers.js makes them
const posers = new Map(), acting = (key, gesture) => { const a = createActor(); a.start(gesture); a.step(5); const g = a.step(0); return { key, g, pose(rig, body) { let p = posers.get(rig); if (!p) posers.set(rig, p = createPoser(bank, { bones: body.bones, list: walks.rigs[rig].bones, leg: body.leg, bodyY: body.bodyY })); p.apply({}, g); } }; };
const ACTS = { umbrella: acting('umbrella', 'umbrella'), hail: acting('hail', 'high_hand') };
assert.match(walkers, /const posers = new Map\(\), acting = \(key, gesture\) => \{ const a = createActor\(\); a\.start\(gesture\); a\.step\(5\); const g = a\.step\(0\); return \{ key, g, pose\(rig, body\) \{/);

// at the start
for (let r = 0; r < N; r++) { for (const n of ['plain', 'stand']) walks.bake(r, n, 9, ACTS.umbrella); walks.bake(r, 'stand', 9, ACTS.hail); }
const atStart = walks.used, spare = r => ({ walk: walks.bake(r, 'plain', 9, ACTS.umbrella), stand: walks.bake(r, 'stand', 9, ACTS.umbrella), hail: walks.bake(r, 'stand', 9, ACTS.hail) });
assert.equal(atStart, N * (25 + 14 + 14), `${atStart} rows at the start for ${N} rigs`);          // five rigs in the game: 265 of 4096
assert.equal(walks.used, atStart, 'asking again takes no row');
for (let r = 0; r < N; r++) {
  const s = spare(r), head = headOf(r); assert.equal(s.stand.n, 13, 'standing with an act: one row a second'); assert.equal(s.walk.n, 24);
  for (const e of [s.walk, s.stand, s.hail]) assert.equal(e.grip.length, (e.n + 1) * 3);
  for (let k = 0; k <= s.hail.n; k++) assert.ok(s.hail.grip[k * 3 + 1] > head + .1, `rig ${r}: the hailing hand is above the head (${s.hail.grip[k * 3 + 1].toFixed(2)} against ${head.toFixed(2)})`);
  for (const e of [s.walk, s.stand]) for (let k = 0; k <= e.n; k++) { const y = e.grip[k * 3 + 1]; assert.ok(y > head * .6 && y < head, `rig ${r}: the umbrella's handle is before the chest (${y.toFixed(2)})`); }
}
assert.equal(walks.bake(0, 'stand').n, 49, 'standing without an act keeps four rows a second');

// a minute of play: every clip on every rig, until nothing fits
const names = [...bank.clips.keys()]; let fitted = 0;
for (const n of names) for (let r = 0; r < N; r++) { const before = walks.used, e = walks.bake(r, n); if (walks.used > before) fitted++; else assert.equal(!!e.clip.stride, !!bank.clips.get(n).stride, 'whoever walks is not given a stand'); }
const full = walks.used; assert.ok(full > 4000 && full <= 4096, `the table is full at ${full} rows`); assert.ok(fitted > 60 && fitted < names.length * N, 'and not every walk found room');

// what choose() of walkers.js does then, for an umbrella and for a taxi
const choose_ = (rig, name, act, gait) => { let e = walks.soon(rig, name, act, false); const missed = !!(e && act && !e.grip); if (missed) e = walks.soon(rig, gait > 0 ? 'plain' : 'stand', act); return { e, missed }; };
for (let r = 0; r < N; r++) {
  const s = spare(r);
  const walk = choose_(r, 'brisk', ACTS.umbrella, 1); assert.ok(walk.missed, 'no room for a brisk walk under an umbrella'); assert.equal(walk.e, s.walk); assert.ok(walk.e.grip);
  const wait = choose_(r, 'wait', ACTS.umbrella, 0); assert.ok(wait.missed); assert.equal(wait.e, s.stand);
  const taxi = choose_(r, 'standPocket', ACTS.hail, -3); assert.ok(taxi.missed, 'no room for the arm up on this stand'); assert.equal(taxi.e, s.hail, 'the plain stand with the arm up, baked at the start'); assert.ok(taxi.e.grip);
  assert.equal(choose_(r, 'stand', ACTS.hail, -3).e, s.hail);
}
assert.equal(walks.used, full, 'none of it took a row');

// ---- citizens too far for a body of their own (far-things.js): the spare walk, the umbrella in its right hand
let has = 0; const drawn = [], held = { later(g, m) { drawn.push([g, Float32Array.from(m)]); } };
const levels = { rigs, walks: { has(...a) { has++; return walks.has(...a); }, get used() { return walks.used; } } }, far = createFarThings({ THREE, bank, props: createProps({ THREE }), held, levels });
const body = (rig, phase = .3) => ({ info: { rig, scale: 1 }, seen: true, yaw: 0, size: 1, distance: 50, phase, position: { x: 0, y: 0, z: 0 } });
const umbrella = side => [[{ name: 'umbrella', side }], [{ name: 'umbrella', side, colour: '#2b3a55' }]], out = new Float32Array(4);
for (let r = 0; r < N; r++) for (const [clip, want, e] of [['brisk', 'plain+umbrella', spare(r).walk], ['wait', 'stand+umbrella', spare(r).stand]]) for (const side of ['L', 'R']) {
  const b = body(r), [on, needs] = umbrella(side); let play, i = 0; do { far.begin(.016); drawn.length = 0; play = far.show(b, clip, on, needs, []); } while (!far.drew && ++i < 4);          // shapes and tables are made two a frame
  assert.equal(play, want, `rig ${r} ${clip}: ${play}`); assert.ok(far.drew, 'the umbrella found its place'); assert.equal(drawn.length, 1);
  // the rows the far body plays are the ones walkers.js baked
  walks.at(r, play, b.phase, out, 0); assert.ok(out[0] >= e.row && out[1] <= e.row + e.n, 'no new rows');
  // and the handle is in that body's right hand, upright, whichever hand the citizen holds it in when close
  const m = drawn[0][1], k = Math.round(b.phase * e.n), hand = [e.grip[k * 3], e.grip[k * 3 + 1], e.grip[k * 3 + 2]], d = Math.hypot(m[12] - hand[0], m[13] - hand[1], m[14] - hand[2]);
  assert.ok(d < .05, `rig ${r} ${clip} ${side}: the handle is ${(d * 100).toFixed(1)} cm from the baked hand`); assert.ok(m[12] < 0, 'right of the body'); assert.ok(m[5] > .9, 'the shaft points up');
}
assert.equal(walks.used, full, 'no row was asked for');
// the answer is kept: a frame later nothing is looked up in the table
{ const b = body(0), [on, needs] = umbrella('L'), before = has; for (let i = 0; i < 5; i++) { far.begin(.016); far.show(b, 'brisk', on, needs, []); } assert.equal(has, before, 'a full table is not asked again'); }
// what is carried in the other hand changes sides with the umbrella, so the bag does not hang from the raised arm
{ const b = body(1), on = [{ name: 'umbrella', side: 'L' }, { name: 'bag', side: 'R' }], needs = [{ name: 'umbrella', side: 'L' }, { name: 'handbag', side: 'R' }]; let i = 0; do { far.begin(.016); drawn.length = 0; far.show(b, 'brisk', on, needs, []); } while (!far.drew && ++i < 6);
  assert.ok(far.drew); assert.equal(drawn.length, 2); const [u, bag] = drawn.map(d => d[1]); assert.ok(u[12] < 0 && bag[12] > 0, 'umbrella right, bag left'); assert.ok(bag[13] < u[13] - .2, 'the bag hangs from the lower hand'); }
// nothing to stand in for a stroller, and none before walkers.js has baked: the bare clip, as before
{ far.begin(.016); assert.equal(far.show(body(0), 'brisk', [{ name: 'stroller', side: 'R' }], [], []), 'brisk'); }
{ const bare = createWalks({ THREE, bank, rigs }); for (const n of names) for (let r = 0; r < N; r++) bare.bake(r, n); const f = createFarThings({ THREE, bank, props: createProps({ THREE }), held, levels: { rigs, walks: bare } }), [on, needs] = umbrella('L'); f.begin(.016); assert.equal(f.show(body(0), 'brisk', on, needs, []), 'brisk'); assert.ok(!bare.has(0, 'plain+umbrella'), 'and it does not bake the spare itself'); }
// while the table has room a citizen still gets the walk with the umbrella in their own hand
{ const fresh = createWalks({ THREE, bank, rigs }), f = createFarThings({ THREE, bank, props: createProps({ THREE }), held, levels: { rigs, walks: fresh } }), [on, needs] = umbrella('L'), b = body(0); f.begin(.016); const play = f.show(b, 'brisk', on, needs, []); assert.equal(play, 'plain+umbrella.L'); fresh.at(0, play, .3, out, 0); assert.ok(fresh.has(0, play)); f.begin(.016); assert.equal(f.show(b, 'brisk', on, needs, []), play); }
console.log('rain-umbrella-walks ok');
