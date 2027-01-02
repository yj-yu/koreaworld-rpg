// Paragliding from Yangbangsan in Danyang: when it flies, how a wing glides, turns, climbs on a slope and lands, and the module itself in a world without a page.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { decodeDemPatches, patchHeight } from '../src/dem-patches.js';
import { sampleTri } from '../src/streamer.js';
import { visit } from './helpers/east-world.mjs';
import { EAST } from '../public/visit/east/list.js';
import { PLACES } from '../public/visit/places.js';
import * as R from '../public/visit/east/para/plan.js';

assert.equal(PLACES.filter(p => p.id === 'para').length, 1);
const flat = () => 0, calm = { x: 0, z: 0 }, fly = (f, s, steer = 0, pedal = 0) => { for (let t = 0; t < s && !f.landed; t += .05) f.step(.05, steer, pedal); return f; };
// ---- the day: 9 to 17, never in rain, snow or a storm
assert.ok(R.flying(9, false, false) && R.flying(16.9, false, false) && !R.flying(8.9, false, false) && !R.flying(17, false, false) && !R.flying(12, true, false) && !R.flying(12, false, true));
// ---- the wing in still air: hands up it glides about 9 to 1 at 36 km/h; brakes are slower and flatter in time, the bar faster and steeper
{ const g = [-1, 0, 1].map(p => fly(R.createFlight(0, 500, 0, 0, flat, calm), 900, 0, p)); for (const f of g) assert.ok(f.landed && Math.abs(f.x) < 1e-6);
  assert.ok(g[1].far / 500 > 8 && g[1].far / 500 < 10, `glide ${(g[1].far / 500).toFixed(1)}`); assert.ok(Math.abs(g[1].speed * 3.6 - 36) < 1); assert.ok(g[0].far < g[1].far && g[2].far < g[1].far, 'best glide at trim');
  assert.ok(g[2].t < g[1].t * .6 && g[0].speed < g[1].speed && g[2].speed > g[1].speed); for (const p of [-1, -.5, 0, .5, 1]) { const q = R.polar(p); assert.ok(q.v >= R.WING.slow && q.v <= R.WING.fast && q.sink >= R.WING.sinkTrim); } }
// a turn: a full circle in 10 to 20 s, and it costs more height than flying straight
{ const f = R.createFlight(0, 500, 0, 0, flat, calm), s = R.createFlight(0, 500, 0, 0, flat, calm); fly(f, 14, 1); fly(s, 14); assert.ok(f.yaw > 4.4 && f.yaw < 8.8, `${(f.yaw * 57.3).toFixed(0)} degrees in 14 s`); assert.ok(f.y < s.y - 1, 'height lost in the turn'); assert.ok(fly(R.createFlight(0, 500, 0, 0, flat, calm), 5, -1).yaw < 0); }
// wind: a head wind shortens the way over the ground, a tail wind lengthens it
{ const head = fly(R.createFlight(0, 300, 0, 0, flat, { x: 0, z: -3.5 }), 900), tail = fly(R.createFlight(0, 300, 0, 0, flat, { x: 0, z: 3.5 }), 900); assert.ok(head.z < 300 * 9 * .75 && tail.z > 300 * 9 * 1.2); }
// ---- the slope: wind that meets it rises, most near the ground; behind the hill it sinks; a wing that stays in front of the slope climbs
{ const hill = (x, z) => Math.max(0, Math.min(400, z * .5)), w = { x: 0, z: R.WIND }, a = R.air(w, hill, 0, 210, 400), b = R.air(w, hill, 0, 400, 400), lee = R.air({ x: 0, z: -R.WIND }, hill, 0, 210, 400), off = R.air(w, hill, 0, 100, -300);
  assert.ok(a.up > R.WING.sinkTrim && a.up <= 3, `lift ${a.up.toFixed(2)} m/s`); assert.ok(b.up < a.up * .4 && b.up > 0); assert.ok(lee.up < -1); assert.equal(off.up, 0, 'no lift over the plain');
  // along the slope, crabbing into the wind (heading turned so that the track stays on the contour)
  const f = R.createFlight(0, 215, 400, Math.PI / 2 + Math.asin(R.WIND / R.WING.trim), hill, w); fly(f, 40); assert.ok(!f.landed && f.y > 225 && f.gain > 10 && f.lift > 0, `soaring: ${f.y.toFixed(0)} m after 40 s`);
  const still = R.createFlight(0, 215, 400, Math.PI / 2, hill, calm); fly(still, 40); assert.ok(still.landed || still.y < 215, 'no wind, no climb'); }
// ---- landing: hands up it arrives fast and rolls; a flare makes it soft; flying into a slope is rough
{ const fast = fly(R.createFlight(0, 60, 0, 0, flat, calm), 200); assert.ok(fast.landed && fast.rough);
  const f = R.createFlight(0, 60, 0, 0, flat, calm); while (f.agl > 5) f.step(.05); fly(f, 60, 0, -1); assert.ok(f.landed && !f.rough && -f.vs < R.LAND.soft && f.speed < R.LAND.fast, `flare: sink ${(-f.vs).toFixed(1)}, speed ${f.speed.toFixed(1)}`);
  const y = f.y, t = f.t; f.step(.05, 1, 1); assert.ok(f.y === y && f.t === t, 'nothing moves after landing');
  const wall = fly(R.createFlight(0, 20, 0, 0, (x, z) => (z > 40 ? (z - 40) * 3 : 0), calm, 0), 60, 0, 1); assert.ok(wall.landed && wall.rough); }
// the running take off: the feet stay over the slope for the first seconds, then the wing flies or sets down again
{ const f = R.createFlight(0, 0, 0, 0, (x, z) => -Math.max(0, z - 25) * .6, calm, 3); fly(f, 2.5); assert.ok(!f.landed && f.agl >= .39); fly(f, 20); assert.ok(!f.landed && f.agl > 10, 'off the edge and away'); }
assert.deepEqual(R.clock(605), [10, 5]); { const w = R.windOf([0, 0], [300, 400]); assert.ok(Math.abs(Math.hypot(w.x, w.z) - R.WIND) < 1e-9 && w.x < 0 && w.z < 0); const face = R.facing(w); assert.ok(Math.sin(face) > 0 && Math.cos(face) > 0, 'facing the field, into the wind'); }
// the site: on the summit over the town, the field lower and within an easy glide
{ const S = R.SITES[R.HOME], d = Math.hypot((S.launch[0] - S.land[0]) * 110950, (S.launch[1] - S.land[1]) * 88900); assert.ok(d > 1200 && d < 2600, `${d.toFixed(0)} m to the field`); assert.ok(R.PRICE >= 80000 && R.PRICE <= 150000); const e = EAST.find(e => e[0] === 'para'); assert.ok(Math.abs(e[1] - S.launch[0]) < 1e-6 && Math.abs(e[2] - S.launch[1]) < 1e-6 && e[3] >= d + 2000); }

// ---- the module: built, light, sold at the board, flown to the ground, and put away
const [, lat, lon, , load] = EAST.find(e => e[0] === 'para'), w = await visit('para', load, lat, lon, {}), [bx, bz] = w.K.xz(lat, lon); w.go(bx + 20, bz + 20).set(2026, 12, 27, 13).run(8);
assert.ok(w.mesh(), 'built'); const tri = [...w.shown].reduce((n, o) => n + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, 0), mb = [...w.shown].reduce((n, o) => n + Object.values(o.geometry.attributes).reduce((a, b) => a + b.array.byteLength, 0) + (o.geometry.index?.array.byteLength || 0), 0) / 1e6;
assert.equal(w.shown.size, 1, 'one mesh'); assert.ok(tri <= 2500, `${tri} triangles`); assert.ok(mb <= .3, `${mb} MB`); if (process.env.SHOW) console.log(tri, mb.toFixed(3));
// A tap and E share the first action. Secondary choices must still use their own price.
const prompt = () => w.offers()[0];
w.K.onFoot = () => w.G.st.mode === 'walk' && !w.G.st.seat && !w.G.st.metro;
w.go(w.P.spot.board.x + 1, w.P.spot.board.z);
const buy = prompt(); assert.equal(buy.icon, '🎫');
w.go(bx, bz); const counter = w.P.destination(); assert.equal(counter.x, w.P.spot.board.x);
assert.equal(counter.z, w.P.spot.board.z); assert.equal(counter.label, buy.label);
w.go(w.P.spot.go.x, w.P.spot.go.z); assert.ok(!w.offers().some(o => o.label.includes('이륙')), 'no take off without a flight paid'); w.P.takeOff(); assert.equal(w.P.flight, null, 'no flight without paying'); assert.ok(/신청하세요/.test(w.said.at(-1)));
w.go(counter.x, counter.z);
const charge = w.K.pay;
w.K.pay = async (won, valid) => { await Promise.resolve(); return valid() && charge(won); };
const pending = buy.run(); w.G.weather.mode = 'snow'; await pending; assert.equal(w.won, 1e6);
assert.equal(prompt().icon, '🪂'); w.G.weather.mode = 'clear';
await Promise.all([prompt().run(), buy.run()]); assert.equal(w.won, 1e6 - R.PRICE);
w.go(bx, bz); const runway = w.P.destination();
assert.equal(runway.x, w.P.spot.go.x); assert.equal(runway.z, w.P.spot.go.z);
w.go(runway.x, runway.z); const takeOff = prompt(); assert.match(takeOff.label, /이륙/); assert.equal(takeOff.label, runway.label);
w.go(counter.x, counter.z); await buy.run(); assert.equal(w.won, 1e6 - R.PRICE);
w.go(bx + 500, bz); takeOff.run(); assert.equal(w.P.flight, null); assert.deepEqual(w.P.destination(), runway);
w.go(runway.x, runway.z); w.G.st.metro = true; takeOff.run(); assert.equal(w.P.flight, null); w.G.st.metro = false;
w.hour = 17; takeOff.run(); assert.equal(w.P.flight, null); assert.equal(prompt().icon, '🪂'); w.hour = 13;
const real = document.createElement, made = []; document.createElement = t => { const e = { style: {}, textContent: '', remove() { e.gone = true; } }; made.push(e); return e; };
prompt().run(); assert.equal(w.P.destination(), null); assert.ok(w.P.flight && w.G.st.seat, 'in the air'); const f = w.P.flight, sit = s => { for (let t = 0; t < s && w.G.st.seat; t += .05) { w.G.st.seat(.05); w.run(.05); } };
sit(2); assert.ok(!f.landed && f.far > 8 && f.speed > 5, `flying: ${f.far.toFixed(0)} m`); // the ground of this test world is flat, so a flight here is short assert.ok(w.mesh().skeleton.boneMatrices.every(Number.isFinite), 'bones'); assert.ok(made[0] && /\d/.test(made[0].textContent), 'the gauge shows numbers'); assert.ok(!w.offers().length, 'no prompts in the air');
// a jump on the map during the flight: it lets go
const far = w.pos.x + 800; w.G.st.pos.x = far; w.G.st.seat?.(.05); assert.equal(w.P.flight, null, 'let go'); assert.equal(w.G.st.pos.x, far); assert.equal(w.G.st.seat, null); assert.ok(made[0].gone, 'the gauge is taken away');
// paid again: down to the ground
assert.deepEqual(w.P.destination(), counter); w.go(counter.x, counter.z); await prompt().run();
assert.equal(w.won, 1e6 - 2 * R.PRICE); w.go(runway.x, runway.z); prompt().run(); const g = w.P.flight; assert.ok(g); sit(1200); assert.ok(g.landed, `landed after ${g.t.toFixed(0)} s`); assert.equal(w.P.flight, null); assert.equal(w.G.st.seat, null); assert.ok(/날았습니다/.test(w.said.at(-1)), w.said.at(-1));
// The activity pin is not the runway. A quick start must create the flight at the actual launch.
w.go(bx, bz); w.G.st.activityTrip = { id: w.P.K.place.id, name: '패러글라이딩', close: () => true };
const start = prompt(); assert.ok(start.quick); assert.match(start.label, /110,000/);
w.hour = 17; await start.run(); assert.equal(w.won, 1e6 - 2 * R.PRICE); assert.equal(w.P.flight, null);
w.hour = 13; w.G.st.parkBike = () => false;
await start.run();
assert.equal(w.won, 1e6 - 2 * R.PRICE); assert.ok(!w.K.kept.paid && !w.P.flight && !w.G.st.seat);
delete w.G.st.parkBike;
await Promise.all([prompt().run(), start.run()]); assert.equal(w.won, 1e6 - 3 * R.PRICE);
assert.ok(w.P.flight && w.G.st.seat); assert.equal(w.P.flight.x, runway.x); assert.equal(w.P.flight.z, runway.z);
sit(.05); assert.ok(Math.hypot(w.pos.x - runway.x, w.pos.z - runway.z) < 2); sit(120); assert.equal(w.P.flight, null);
delete w.G.st.activityTrip;
w.set(2026, 12, 27, 20).run(1); w.go(counter.x, counter.z); assert.match(prompt().label, /안내/); prompt().run(); assert.ok(/지금은 비행하지 않습니다/.test(w.said.at(-1)), 'closed in the evening'); w.P.takeOff(); assert.equal(w.P.flight, null);
w.go(w.pos.x + 9000, w.pos.z).run(1); assert.equal(w.shown.size, 0, 'put away'); assert.equal(w.G.streamer.collider.extra.length, 0); w.P.dispose(); document.createElement = real;
console.log('visit-east-para ok:', tri, 'triangles');
// ---- the second launch: Okmasan in Boryeong, the same module under its own place, with its own price and hours
{ const O = R.SITES.okmasan, d = Math.hypot((O.launch[0] - O.land[0]) * 110950, (O.launch[1] - O.land[1]) * 88900); assert.ok(d > 1500 && d < 2600, `${d.toFixed(0)} m to the field`); assert.equal(O.price, 80000);
  assert.ok(R.flying(10, false, false, O, 1) && !R.flying(9.5, false, false, O, 1) && !R.flying(17.6, false, false, O, 1) && R.flying(19, false, false, O, 7) && !R.flying(19.6, false, false, O, 7)); assert.equal(R.hhmm(17.5), '17:30'); assert.equal(R.hhmm(9), '9:00');
  const [, la, lo, , ld] = EAST.find(e => e[0] === 'para-okmasan'); assert.ok(Math.abs(la - O.launch[0]) < 1e-6 && Math.abs(lo - O.launch[1]) < 1e-6);
  const v = await visit('para-okmasan', ld, la, lo, {}), [x, z] = v.K.xz(la, lo); v.go(x + 20, z + 20).set(2026, 12, 27, 13).run(8); assert.ok(v.mesh(), 'built'); v.go(v.P.spot.board.x + 1, v.P.spot.board.z);
  assert.ok(v.offers().some(o => o.icon === '🎫' && o.label.includes('80,000'))); await v.offers()[0].run(); assert.equal(v.won, 1e6 - 80000);
  v.go(v.P.spot.go.x, v.P.spot.go.z).set(2026, 12, 27, 18).run(1); v.offers()[0].run(); assert.equal(v.P.flight, null, 'closed after 17:30 in winter'); assert.ok(/10:00~17:30/.test(v.said.at(-1)), v.said.at(-1));
  v.go(x, z); v.hour = 13;
  v.G.st.activityTrip = { id: v.P.K.place.id, name: '옥마산', close: () => true };
  const paid = v.offers()[0]; assert.ok(paid.quick); assert.match(paid.label, /이륙/); paid.run();
  assert.ok(v.P.flight); assert.equal(v.won, 1e6 - 80000, 'already paid for this departure');
  v.go(x + 9000, z).run(1); v.P.dispose(); }
console.log('visit-east-para second launch ok');

// A fresh offline visit can see the national overview before the local elevation tile arrives.
// Exercise the actual board, launch and neutral controls on both surfaces.
const data = name => Uint8Array.from(fs.readFileSync(new URL(`../public/data/${name}.bin`, import.meta.url))).buffer;
const grid = decodeTerrainOverview(data('korea-overview')), hills = decodeDemPatches(data('yangbangsan'));
const broad = (x, z) => sampleTri(grid.heights, grid.nx, grid.nz, grid.x0, grid.z0, grid.cell, x, z);
const local = (x, z) => patchHeight(hills, x, z)[0]; // first minute stays inside the full-weight part of the crop
for (const [id, start, next] of [['para', broad], ['para', local], ['para', broad, local], ['para', local, broad], ['para-okmasan', broad]]) {
  const [, la, lo, , open] = EAST.find(e => e[0] === id), site = await visit(id, open, la, lo, {});
  site.K.ground = site.G.heightAt = start;
  const [x, z] = site.K.xz(la, lo); site.go(x, z).set(2026, 10, 10, 13).run(4);
  const terrain = next || start;
  if (next) {
    const first = { ...site.P.spot.board };
    site.pos.set(first.x, next(first.x, first.z), first.z);
    site.K.ground = site.G.heightAt = next; site.run(3);
    const { board, sock } = site.P.spot, mesh = site.mesh();
    if (next === local) assert.deepEqual([board.x, board.z], [first.x, first.z], 'a usable launch stays in reach');
    for (const [i, p] of [board, sock].entries()) {
      const y = mesh.position.y + mesh.skeleton.boneMatrices[i * 16 + 13];
      assert.ok(Math.abs(y - terrain(p.x, p.z)) < .01, 'the board and windsock settle onto the new terrain');
    }
  }
  const { board, go } = site.P.spot, offset = Math.hypot(go.x - x, go.z - z);
  if (id === 'para-okmasan') assert.ok(Math.abs(offset - 220) < .01, 'Okmasan keeps its earlier launch');
  assert.equal(site.P.destination().x, board.x); assert.equal(site.P.destination().z, board.z);
  site.pos.set(board.x, terrain(board.x, board.z), board.z); await site.offers()[0].run();
  assert.equal(site.P.destination().x, go.x); assert.equal(site.P.destination().z, go.z);
  site.pos.set(go.x, terrain(go.x, go.z), go.z); site.offers()[0].run();
  const f = site.P.flight; assert.ok(f);
  if (id === 'para') {
    const drop = terrain(go.x, go.z) - terrain(go.x + Math.sin(f.yaw) * 40, go.z + Math.cos(f.yaw) * 40);
    assert.ok(drop > 40 * R.WING.sinkTrim / (R.WING.trim - R.WIND), `Yangbangsan ${terrain.name}: ${drop} m drop`);
  }
  for (let i = 0; i < 1200 && site.G.st.seat; i++) { site.G.st.seat(.05); site.run(.05); }
  assert.ok(!f.landed && f.agl > 10 && f.far > 380, `${id} ${terrain.name}: ${f.t}s, ${f.agl}m above ground`);
  site.P.dispose(); assert.equal(site.G.st.seat, null);
}
