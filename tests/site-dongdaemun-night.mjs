// The rules of the Dongdaemun night (public/sites/dongdaemun-night-rules.js), without a browser.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const R = await import('../public/sites/dongdaemun-night-rules.js');
// hours: tents 20:00 to 3:00, wholesale 20:00 to 5:00 and never on a Saturday night
assert.equal(R.tents(19.9), 0); assert.equal(R.tents(22), 1); assert.equal(R.tents(1), 1); assert.equal(R.tents(3), 0); assert.equal(R.tents(13), 0); assert.ok(R.tents(2.5) < 1 && R.tents(20.2) < R.tents(20.8));
assert.equal(R.trade(23, 3), 1); assert.ok(R.trade(4.5, 3) > 0); assert.equal(R.trade(5, 3), 0); assert.equal(R.trade(23, 6), 0); assert.equal(R.trade(12, 3), 0);
const eve = Date.UTC(2026, 11, 24, 13), late = Date.UTC(2026, 11, 24, 17); assert.equal(R.nightOf(eve, 22), R.nightOf(late, 2), 'one night, both sides of midnight'); assert.equal(R.nightWeekday(0, 1), 6);
// the find: always among the tents, not the same place for weeks, every thing turns up within a year
const at = new Set(), what = new Set(); let same = 0; for (let d = 20000; d < 20365; d++) { const f = R.findOf(d, 10), n = R.findOf(d + 1, 10); assert.ok(f.at >= 0 && f.at < 10); at.add(f.at); what.add(f.item); same += f.at === n.at && f.item === n.item; } assert.equal(at.size, 10); assert.equal(what.size, R.FINDS.length); assert.ok(same < 12);
assert.equal(R.warmth(0), 0); assert.equal(R.warmth(5), 1); assert.equal(R.warmth(30), 3); assert.deepEqual([[0, -1], [1, 0], [0, 1], [-1, 0]].map(p => R.wind(...p)), [0, 1, 2, 3]);
// haggling: later is better, in the middle one meets, too much is refused
assert.ok(R.gives(20500, 2.5, false, 0) > R.gives(20500, 21, false, 0)); assert.deepEqual(R.haggle(20000, 10, 12), { ok: true, won: 18000 }); assert.deepEqual(R.haggle(20000, 20, 12), { ok: true, mid: true, won: 17500 }); assert.equal(R.haggle(20000, 30, 12).ok, false);
// runs: three different places, a fair wage, never less for being late, a tip in time
const P = [[0, 20], [0, 35], [0, 55], [9, 28], [8, 42], [6, 58]]; for (let d = 0; d < 200; d++) for (let r = 0; r < R.RUNS; r++) { const o = R.offers(d, r, P, [0, 0]); assert.equal(new Set(o.map(q => q.to)).size, 3, JSON.stringify(o)); for (const q of o) { assert.ok(q.won >= 2500 && q.won <= 6000, q.won); assert.ok(q.limit > q.m / 2.2); assert.equal(R.paid(q.won, -3, q.limit), q.won); assert.ok(R.paid(q.won, 10, q.limit) > q.won); } }
assert.ok(R.wage(50, 26) > R.wage(50, 12)); let g = 1, t = 0; while (g > 0) { g = R.grip(g, 5, 26, .1); t += .1; } assert.ok(t > 3 && t < 8, t); assert.ok(R.grip(.5, 1.6, 26, 1) > .5, 'a walk rests the hands');
assert.equal(R.arrow(0, -5, 0, -1), '↑'); assert.equal(R.arrow(5, 0, 0, -1), '→'); assert.equal(R.arrow(0, -5, 1, 0), '←');
// skies of the wall park
assert.equal(R.skyOf(12, ''), -1); assert.equal(R.skyOf(6, ''), 0); assert.equal(R.skyOf(17.5, ''), 1); assert.equal(R.skyOf(21, ''), 2); assert.equal(R.skyOf(2, ''), 3); assert.equal(R.skyOf(22, 'rain'), 4); assert.equal(R.skyOf(3, 'snow'), 5);
assert.ok(R.inFrame(0, 1, .2, 1)); assert.ok(!R.inFrame(0, -1, 0, 1));
// both modules are listed, and no forbidden punctuation
const dir = new URL('../public/sites/', import.meta.url), list = fs.readFileSync(new URL('index.js', dir), 'utf8'); assert.match(list, /dongdaemun-night\.js/); assert.match(list, /dongdaemun-night-park\.js/);
for (const f of fs.readdirSync(dir).filter(f => f.startsWith('dongdaemun-night'))) assert.ok(!/[\u2014\u2013\u00b7]/.test(fs.readFileSync(new URL(f, dir), 'utf8')), f);
console.log('site-dongdaemun-night ok');
