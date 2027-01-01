// Things to do inside the palaces (public/visit/palace-play-core.js)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../public/visit/palace-play-core.js';

// a perfect audience: press .3 s after every call
function play(delay, skip = () => false) {
  const a = C.audience(), seen = []; let wait = -1, down = 0, arms = 0, t = 0;
  for (; !a.over && t < 90; t += 1 / 60) { const e = a.step(1 / 60); if (e === 'call') { seen.push(C.CALLS[a.i].k); wait = skip(a.i) ? -1 : delay; } if (wait >= 0 && (wait -= 1 / 60) < 0) a.press(); down = Math.max(down, a.pose[1]); arms = Math.max(arms, a.pose[2]); }
  return { a, seen, down, arms, t };
}
let r = play(.3); assert.equal(r.seen.filter(k => k === 'down').length, 4, 'four bows'); assert.equal(r.seen.filter(k => k === 'shout').length, 3); assert.equal(r.a.score(), 1); assert.equal(r.a.slips, 0);
assert.ok(r.down > .99 && r.arms > .99, 'all the way down, arms up'); assert.ok(r.t < 40, 'short enough'); assert.ok(r.a.pose.every(v => v < .05), 'stands at the end');
r = play(1.2); assert.equal(r.a.score(), 0, 'too late'); assert.ok(r.down > .95, 'the body still follows'); r = play(.3, () => true); assert.equal(r.a.hits, 0); assert.equal(r.a.slips, C.CALLS.length); assert.ok(r.down > .9);
{ const a = C.audience(); assert.equal(a.press(), 'early'); assert.equal(a.hits, 0); }
assert.equal(C.promote(undefined, 11, 1), 10); assert.equal(C.promote(10, 11, 1), 10, 'only at the own stone'); assert.equal(C.promote(10, 10, .5), 10); assert.equal(C.promote(0, 0, 1), 0); assert.equal(C.RANKS.length, 12);

// stone animals: fifteen kinds, all sides, on or beside the terraces
assert.equal(C.BEASTS.length, 15); assert.equal(new Set(C.BEASTS.map(b => b.id)).size, 15);
for (const b of C.BEASTS) for (const [x, y, z] of b.at) assert.ok(x > -30 && x < 32 && y > 1 && y < 5 && z > -23 && z < 42, b.id);
assert.equal(C.nextSide({}, 1.6, 45), '남쪽'); assert.equal(C.nextSide(Object.fromEntries(C.BEASTS.map(b => [b.id, 1])), 0, 0), null);
{ const f = {}; for (const b of C.BEASTS) if (b.side !== '북쪽') f[b.id] = 1; assert.equal(C.nextSide(f, 1.6, 45), '북쪽'); }
assert.ok(C.inView({ x: 0, y: 0, z: .9 }, 3) && !C.inView({ x: 0, y: 0, z: .9 }, 9) && !C.inView({ x: .6, y: 0, z: .9 }, 3) && !C.inView({ x: 0, y: 0, z: 1.1 }, 3));

assert.ok(C.lending(19, 4) && !C.lending(19, 1) && !C.lending(21, 4) && !C.lending(14, 4));

// Jongmyo: north from the gate the king walks on the right, that is east
assert.equal(C.laneAt(1448.55, -662.55), 'spirit'); assert.equal(C.laneAt(1449.6, -662.15), 'king'); assert.equal(C.laneAt(1447.5, -663), 'prince'); assert.equal(C.laneAt(1455, -662), ''); assert.equal(C.laneAt(1381.9, -807.5), 'spirit');
{ const p = C.pilgrim(); assert.equal(p.step('spirit', 1), ''); assert.equal(p.step('king', 1), '', 'crossing is no trespass'); assert.equal(p.step('spirit', 1.5), ''); assert.equal(p.step('spirit', 1), 'spirit'); assert.equal(p.step('spirit', 5), '', 'told once');
  let n = 0; for (let i = 0; i < 400; i++) if (p.step('king', .5) === 'king') n++; assert.equal(n, 1); }
{ const p = C.pilgrim(); let got = ''; for (let i = 0; i < 100; i++) got ||= p.step('prince', 1); for (let i = 0; i < 100; i++) got ||= p.step('king', 1); assert.equal(got, '', 'half and half is no lane'); }
const a = C.along(C.WAY, ...C.WAY.at(-1)); assert.ok(a.length > C.WALKED && a.length < 200);
assert.deepEqual(new Set([0, 1, 2, 3].map(d => C.catPlace(d, 4))).size, 4);

// every sentence has its English
const src = ['palace-play.js', 'palace-play-core.js'].map(f => fs.readFileSync(new URL('../public/visit/' + f, import.meta.url), 'utf8')).join('\n');
assert.ok(!/[\u2013\u2014\u00b7]/.test(src), 'punctuation');
const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8')), norm = s => s.replace(/\{\w+\}/g, '{}'), have = new Set(Object.keys(en).map(norm));
const words = [...src.replace(/^\s*\/\/.*$/gm, '').matchAll(/'([^'\n]*[가-힣][^'\n]*)'/g)].map(m => m[1]), miss = [...new Set(words.filter(w => !have.has(norm(w))))];
assert.deepEqual(miss, [], 'English missing in public/i18n/en.json');
console.log('visit-palace-play ok', words.length, 'sentences');
