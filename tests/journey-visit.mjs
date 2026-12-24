// What a visitor can do at the sights (public/journey/visit): the rules, without a page.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../public/journey/visit/core.js';
import { SITES, TOURS } from '../public/journey/visit/sites.js';

const XZ = (la, lo) => [(lo - 126.978) * 88237.38, (37.5665 - la) * 110950], m = (a, b) => Math.hypot(XZ(...a)[0] - XZ(...b)[0], XZ(...a)[1] - XZ(...b)[1]);
// sites: names of their own, everything within reach, nobody at two sites at once
assert.equal(new Set(SITES.map(s => s.id)).size, SITES.length);
for (const s of SITES) {
  assert.ok(Object.keys(s.do).length, s.id);
  for (const [k, v] of Object.entries(s.do)) { if (Array.isArray(v)) assert.ok(m(s.at, v) < s.r || SITES.some(o => o !== s && String(o.do[k]) === String(v)), `${s.id} ${k} inside the site, or the same spot as a neighbour's`); if (k === 'photo') assert.equal(v.length, 3, 'a photo spot knows which way to look'); }
  if (s.do.tour) for (const t of TOURS[s.do.tour].stops) assert.ok(m(s.at, [t[2], t[3]]) < s.r, `${t[1]} inside ${s.id}`);
  for (const o of SITES) if (o !== s) assert.ok(m(s.at, o.at) > Math.max(s.r, o.r), `${s.id} and ${o.id} apart`);
}
const flat = SITES.map(s => ({ ...s, x: XZ(...s.at)[0], z: XZ(...s.at)[1] }));
assert.equal(C.siteAt(flat, flat[0].x + 50, flat[0].z).id, 'haeundae'); assert.equal(C.siteAt(flat, 0, 0), null, 'nothing in Seoul');

// surf: deeper and slower farther out, waves run in and end, the shove goes to the beach and back a little
assert.equal(C.sinkAt(-3), 0); assert.ok(C.sinkAt(2) < C.sinkAt(5)); assert.equal(C.sinkAt(99), C.WADE.deep); assert.ok(C.dragAt(0) === 1 && C.dragAt(1.2) > .4 && C.dragAt(1.2) < .5);
{ let last = 1e9, end = 0; for (let t = 0; t < C.WAVE.every; t += .05) { const c = C.crestAt(t); if (c == null) { end = t; break; } assert.ok(c <= last + 1e-9, 'the crest only runs in'); last = c; } assert.ok(end > 4 && end < C.WAVE.every, 'one wave is over before the next'); assert.ok(last < 0, 'and runs up the sand'); }
assert.ok(C.shoveAt(1, .1) > 2 && C.shoveAt(1, 1.6) < 0 && C.shoveAt(1, 3) === 0);
assert.equal(C.meet(.5, 0, 0), 'dry'); assert.equal(C.meet(.5, .6, 0), 'hit'); assert.equal(C.meet(.5, .6, .5), 'over');
{ const hs = Array.from({ length: 20 }, (_, i) => C.waveOf(i).h); assert.ok(Math.max(...hs) <= 1 && Math.min(...hs) >= .35); assert.equal(hs.filter(h => h === .95).length, 4, 'one big wave in five'); }

// sunrise: the clock only runs forwards, from before the sun to after it; the bearing is north of east in summer, south in winter
{ const rise = 450; let last = 0; for (let u = 0; u <= 1; u += .02) { const h = C.riseClock(rise, u); assert.ok(h >= last); last = h; } assert.ok(C.riseClock(rise, 0) * 60 < rise - 20 && last * 60 > rise + 5); assert.equal(C.waitTill(rise, 7), 4); assert.ok(C.waitTill(rise, 8) > 1300); }
assert.ok(Math.abs(C.riseBearing(33.46, 355) - 118) < 2); assert.ok(Math.abs(C.riseBearing(33.46, 172) - 61.5) < 2); assert.ok(Math.abs(C.riseBearing(35, 80) - 90) < 2);

// arrows: with the lift of the bow a full draw without wind is in the middle; half a draw falls short of it; wind carries it aside
const L = C.lift(), eye = 1.55, B = C.BOW.board, at = o => C.flight({ pitch: L - (eye - B.cy) / C.BOW.range, ...o }), v = h => h.y + eye;
{ const h = at({}); assert.ok(!h.short); assert.equal(C.points(h.x, v(h)), 5); assert.ok(h.t > .5 && h.t < 1); }
{ const h = at({ power: .3 }); assert.ok(h.short || v(h) < B.low + .3, 'half drawn is weak'); }
{ const a = at({ wind: [2.8, 0] }), b = at({ wind: [-2.8, 0] }); assert.ok(a.x > .1 && b.x < -.1 && a.x < .6); }
assert.equal(C.points(1.2, 1), 0); assert.equal(C.points(.9, .5), 1); assert.equal(C.points(.3, B.cy), 3);
assert.equal(C.why({ short: true }), 'short'); assert.equal(C.why({}, .9, B.cy), 'right'); assert.equal(C.why({}, 0, 2.6), 'high');
assert.ok(C.tremble(1) < C.tremble(5) && C.power(.5) === .5 && C.power(3) === 1);
for (let t = 0; t < 2e5; t += 700) assert.ok(Math.abs(C.windAt(t)[0]) < 2.9);
assert.ok(C.archeryReward(50)[0] > C.archeryReward(18)[0]);

// stamps: start anywhere, the nearest one left is next
{ const stops = [{ id: 'a', x: 0, z: 0 }, { id: 'b', x: 100, z: 0 }, { id: 'c', x: 300, z: 0 }]; assert.equal(C.nextStop(stops, { a: 1 }, 10, 0).stop.id, 'b'); assert.equal(C.nextStop(stops, { a: 1, b: 1, c: 1 }, 0, 0), null); assert.deepEqual(C.tourState(stops, { a: 1, b: 1 }), { n: 2, of: 3, done: false }); assert.ok(C.tourState(stops, { a: 1, b: 1, c: 1 }).done); }

// hanbok: every piece is a pack of the game, for both bodies; no coat over a chima or over a jacket with its ribbon
const packs = new Set(fs.readdirSync(new URL('../public/people-packs/', import.meta.url)));
for (const s of C.SETS) for (const sex of ['f', 'm']) { const w = C.hanbokWear(s, sex), names = w.map(x => x[0]); for (const [n, hex] of w) { assert.ok(packs.has(`${n}-${sex}.kpl`), `${n}-${sex}`); assert.match(hex, /^#[0-9a-f]{6}$/); } assert.ok(!(names.includes('durumagi') && (names.includes('chima') || names.includes('jeogori')))); }
assert.ok(packs.has('gomusin-f.kpl') && packs.has('gomusin-m.kpl'));
console.log(`[PASS] visit: ${SITES.length} sites, surf, sunrise, archery, stamps, hanbok`);
