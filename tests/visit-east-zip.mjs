// The zip wire at Byeongbangchi, Jeongseon: the day, the hanging cable, the ride down it, and the module itself in a world without a page.
import assert from 'node:assert/strict';
import { visit } from './helpers/east-world.mjs';
import { EAST } from '../public/visit/east/list.js';
import { PLACES } from '../public/visit/places.js';
import * as R from '../public/visit/east/zip/plan.js';

assert.equal(PLACES.filter(p => p.id === 'zip').length, 1); assert.equal(R.PRICE, 35000, 'price as listed');
{ const e = EAST.find(e => e[0] === 'zip'); assert.ok(Math.abs(e[1] - R.SITE.top[0]) < 1e-6 && Math.abs(e[2] - R.SITE.top[1]) < 1e-6 && e[3] >= 1500, 'wakes from the low end too'); }
// the two ends on the map are about as far apart as the listed length says
{ const d = Math.hypot((R.SITE.top[0] - R.SITE.low[0]) * 110950, (R.SITE.top[1] - R.SITE.low[1]) * 88300); assert.ok(d > 900 && d < R.LISTED.long, `${d.toFixed(0)} m on the map`); }
assert.ok(R.running(9, 7, false, false) && R.running(17.5, 7, false, false) && !R.running(17.5, 1, false, false) && !R.running(8.9, 7, false, false) && !R.running(12, 7, true, false) && !R.running(12, 7, false, true));
// ---- the cable: fast at both ends, lowest under the straight line in the middle, longer than the span, never climbing
const l = R.createLine(0, 606, 0, 985, 298, 0, 27.6);
assert.deepEqual(l.at(0), [0, 606, 0]); assert.deepEqual(l.at(1), [985, 298, 0]); assert.ok(Math.abs(l.y(.5) - (452 - 27.6)) < 1e-9); assert.ok(l.L > Math.hypot(985, 308) && l.L < 1060, `${l.L.toFixed(0)} m of cable`);
for (let i = 0; i <= 20; i++) assert.ok(l.dy(i / 20) < 0, 'downhill all the way'); assert.ok(Math.abs(l.left(0) - l.L) < 1 && l.left(1) === 0 && l.left(.5) < l.L * .52);
// the sag gives way where the ground is in the way
{ const hill = (x) => (x > 700 && x < 800 ? 345 : 0), a = R.fit(0, 606, 0, 985, 298, 0, () => 0, 27.6), b = R.fit(0, 606, 0, 985, 298, 0, hill, 27.6); assert.equal(a.sag, 27.6); assert.ok(b.sag < a.sag); for (let i = 2; i < 39; i++) { const [x, y] = b.at(i / 40); assert.ok(y - hill(x) >= R.LINE.clear - 1e-9); } }
// ---- the ride: waits at the gate, runs up to about 100 km/h, is braked into the deck, takes about fifty seconds
{ const r = R.createRide(() => l); for (let i = 0; i < 20 * R.LINE.wait - 1; i++) r.step(.05); assert.equal(r.t, 0); let was = 0, end = 0, mid = 0;
  for (let i = 0; i < 20 * 200 && !r.done; i++) { r.step(.05); assert.ok(r.t >= was && Number.isFinite(r.v)); was = r.t; if (r.t > .5 && !mid) mid = r.v; if (!r.done) end = r.v; }
  assert.ok(r.done && r.t === 1); const secs = r.time - R.LINE.wait; assert.ok(secs > 35 && secs < 75, `${secs.toFixed(0)} s`); assert.ok(r.top * 3.6 > 80 && r.top * 3.6 <= R.LISTED.fast, `${(r.top * 3.6).toFixed(0)} km/h at most`);
  assert.ok(mid > 20 && end < 3, `arrives at ${end.toFixed(1)} m/s`); assert.ok(Math.abs(r.gone - l.L) < 15); const t = r.t; r.step(1); assert.equal(r.t, t);
  // a heavier rider is a little faster (less air for the weight)
  const h = R.createRide(() => l, { ...R.LINE, mass: 110 }); while (!h.done) h.step(.05); assert.ok(h.top > r.top); }

// ---- the module: built, light, paid at the board, ridden to the low end, and put away
const [, lat, lon, , load] = EAST.find(e => e[0] === 'zip'), w = await visit('zip', load, lat, lon, {});
// the test world is flat: give it the cliff, 300 m over the park, falling away in the first third of the way
{ const [ax, az] = w.P.A, [bx, bz] = w.P.B, D = Math.hypot(bx - ax, bz - az); w.G.heightAt = (x, z) => { const t = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / D / D; return 3 + 300 * Math.max(0, Math.min(1, 1 - (t - .02) * 3)); }; }
w.set(2026, 10, 10, 13).run(10);
assert.ok(w.mesh(), 'built'); const tri = [...w.shown].reduce((n, o) => n + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, 0), mb = [...w.shown].reduce((n, o) => n + Object.values(o.geometry.attributes).reduce((a, b) => a + b.array.byteLength, 0) + (o.geometry.index?.array.byteLength || 0), 0) / 1e6;
assert.equal(w.shown.size, 1, 'one mesh'); assert.ok(tri <= 2000, `${tri} triangles`); assert.ok(mb <= .25, `${mb} MB`); assert.ok(w.P.line && w.P.line.D > 900);
w.go(w.P.spot.low.x + 1, w.P.spot.low.z); assert.ok(!w.offers().some(o => o.icon === '🎫'), 'no ride from the low end'); w.go(w.P.spot.top.x + 1, w.P.spot.top.z); assert.ok(w.offers().some(o => o.icon === '🎫'));
const real = document.createElement, made = []; document.createElement = () => { const e = { style: {}, textContent: '', remove() { e.gone = true; } }; made.push(e); return e; };
await w.P.go(); assert.equal(w.won, 1e6 - 35000); const r = w.P.rider; assert.ok(r && w.G.st.seat, 'on the line'); assert.ok(!w.offers().length);
const sit = s => { for (let t = 0; t < s && w.G.st.seat; t += .05) { w.G.st.seat(.05); w.run(.05); } };
sit(2); assert.equal(r.t, 0, 'at the gate'); assert.ok(w.pos.y > 303 + R.LINE.tower - 1, 'up on the tower'); sit(20); assert.ok(r.t > .2 && r.v > 15); assert.ok(/\d/.test(made[0].textContent)); const mid = w.pos.y; sit(120);
assert.ok(r.done); assert.equal(w.P.rider, null); assert.equal(w.G.st.seat, null); assert.ok(mid > w.pos.y); assert.ok(Math.hypot(w.pos.x - w.P.B[0], w.pos.z - w.P.B[1]) < 12, 'set down by the deck'); assert.ok(/최고 시속/.test(w.said.at(-1)), w.said.at(-1)); assert.ok(made[0].gone);
assert.ok(w.mesh().skeleton.boneMatrices.every(Number.isFinite), 'bones');
// a jump on the map during the ride lets go; nothing runs in the evening
w.go(w.P.spot.top.x + 1, w.P.spot.top.z); await w.P.go(); assert.ok(w.P.rider); sit(8); const far = w.pos.x + 900; w.G.st.pos.x = far; w.G.st.seat?.(.05); assert.equal(w.P.rider, null); assert.equal(w.G.st.pos.x, far);
const won = w.won; w.set(2026, 10, 10, 20).run(1); await w.P.go(); assert.ok(/운행하지 않습니다/.test(w.said.at(-1))); assert.equal(w.won, won);
w.go(w.pos.x + 9000, w.pos.z).run(1); assert.equal(w.shown.size, 0, 'put away'); w.P.dispose(); document.createElement = real;
console.log('visit-east-zip ok:', tri, 'triangles');
