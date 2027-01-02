// Rail bikes (public/cableways/rails): the courses against the railway tiles, how a cart rolls, and a ride in a world without a page.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { visit, inBuilding } from './helpers/east-world.mjs';
import { THINGS, goThing } from '../public/ui/things-to-do.js';
import { xz } from '../public/visit/places.js';
import { CABLEWAYS } from '../public/cableways/list.js';
import { createCourse, TOP, BED } from '../public/cableways/rails/course.js';
import { roll, cruise, CART } from '../public/cableways/rails/pedal.js';
import { COURSES, course } from '../scripts/bake-rail-bikes.mjs';

const D = JSON.parse(fs.readFileSync(new URL('../public/data/cableways/rail-bikes.json', import.meta.url), 'utf8')), line = id => D.lines.find(l => l.id === id);
globalThis.document.baseURI = 'https://x.test/'; globalThis.fetch = async () => ({ ok: true, json: async () => D });

// ---- the courses are those that the tiles give today, near the published length, without jumps
for (const c of COURSES) { const l = line(c[0]), r = course(c); assert.deepEqual(r.pts, l.pts, c[0] + ': run node scripts/bake-rail-bikes.mjs'); }
for (const l of D.lines) {
  const W = createCourse(l), end = l.ride || W.length; assert.ok(Math.abs(W.length - l.course) < 5, l.id); assert.ok(end > l.published * .84 && end < l.published * 1.05, `${l.id}: ${end.toFixed(0)} m, ${l.published} m published`); assert.ok(l.src.length && l.fare > 0 && l.tunnels < W.length * .35);
  for (let i = 1; i < W.n; i++) { const d = W.A[i] - W.A[i - 1]; assert.ok(d < (l.pts[3 * i - 1] < 0 ? 1500 : 40), `${l.id}: ${d.toFixed(0)} m between two points`); }
  const p = CABLEWAYS.find(c => c[0] === 'rail-' + l.id), [mx, mz] = xz(p[1], p[2]); for (const s of [0, end]) { const q = W.at(s); assert.ok(Math.hypot(q.x - mx, q.z - mz) < p[3] - 400, l.id + ' wakes before a station is reached'); }
  // rails lie on level ground at the height of the game's own track, and go straight through a hill
  W.lay(() => 20); for (let s = 0; s < W.length; s += 40) { const q = W.at(s), i = W.index(s); if (l.pts[3 * i + 2] === 0 && l.pts[3 * i + 5] === 0) assert.ok(Math.abs(q.y - 20 - TOP - BED) < 1e-6, l.id); }
  W.lay((x, z) => 40 + 25 * Math.sin(x / 90) * Math.cos(z / 80)); for (let s = 0; s < W.length; s += 15) { const q = W.at(s); assert.ok(Math.abs(q.grade) <= .03 + 1e-9 && Number.isFinite(q.y)); const t = W.tunnel(s); assert.equal(!!t, q.dark); if (t) { const a = W.at(t[0] + 1e-6).y, b = W.at(t[1] - 1e-6).y; assert.ok(q.y > Math.min(a, b) - .1 && q.y < Math.max(a, b) + .1, 'a tunnel does not climb the hill'); } }
}
// ---- the cart: published speed on the level, stops on the brake, rolls down by itself, climbs what the old lines have
assert.ok(cruise() > 15 && cruise() < 20, cruise() + ' km/h'); { let v = 5, m = 0; while (v > 0) { v = roll(v, .05, 0, 1, 0); m += v * .05; } assert.ok(m > 3 && m < 9, `brakes in ${m.toFixed(1)} m`); }
{ let v = 0; for (let t = 0; t < 200; t += .1) v = roll(v, .1, 0, 0, -.02); assert.ok(v > 2 && v < CART.top + .8); v = 0; for (let t = 0; t < 60; t += .1) v = roll(v, .1, 1, 0, .025); assert.ok(v > .8, 'climbs'); assert.equal(roll(0, .1, 0, 0, .001), 0); }

// ---- a ride at Jeonju there and back, and one at Samcheok that ends at the other station
const open = id => () => CABLEWAYS.find(c => c[0] === 'rail-' + id)[4](), ride = (W, s) => { for (let t = 0; t < s; t += .05) { W.run(.05); W.G.st.seat?.(.05); } }, start = async id => { const l = line(id), q = createCourse(l).at(16), W = await visit('rail-' + id, open(id), 0, 0, { at: [q.x, q.z] }); W.set(2026, 12, 27, 12).run(3); const g = W.P.spots()[0]; assert.ok(g && !inBuilding(g.x, g.z), id); W.go(g.x, g.z).run(.6); return W; };
{
  const W = await start('jeonju'); assert.ok(W.mesh() && W.triangles() < 20000, W.triangles() + ' triangles'); assert.equal(W.shown.size, 1); const o = W.offers().find(e => e.label.includes('타기')), won = W.won; assert.ok(o);
  assert.equal(W.offers()[0].label, o.label, 'a walker can buy before reading the timetable');
  const charge = W.K.pay, { x, z } = W.pos;
  W.K.pay = async (price, valid) => { await Promise.resolve(); return valid() && charge(price); };
  const pending = o.run(); W.go(x + 12, z); await pending;
  assert.equal(W.won, won); assert.ok(!W.P.me && !W.G.st.seat);
  W.go(x, z); W.K.pay = charge;
  await Promise.all([o.run(), o.run()]); assert.equal(won - W.won, line('jeonju').fare); assert.ok(W.P.me && W.G.st.seat);
  W.G.keys = new Set(['KeyW']); ride(W, 60); assert.ok(W.P.me.s > 150 && W.P.me.v > 2, 'on the way'); let dark = false; for (let i = 0; i < 700 && W.P.me; i++) { ride(W, 1); dark ||= !!W.P.me?.dark && !!W.G.st.airView; } assert.ok(dark, 'through a tunnel'); assert.equal(W.P.me, null, 'back again'); assert.ok(W.said.some(s => s.includes('방향을 돌려'))); assert.ok(W.said.at(-1).includes('첫 레일바이크')); assert.ok(!W.G.st.airView);
  W.P.dispose(); assert.equal(W.shown.size, 0); assert.equal(W.G.streamer.collider.extra.length, 0);
}
{
  const W = await start('samcheok'); await W.offers().find(e => e.label.includes('타기')).run(); W.G.keys = new Set(['KeyW']); ride(W, 20); W.G.keys = new Set(['KeyS']); ride(W, 8); assert.equal(W.P.me.v, 0); assert.ok(W.offers().some(e => e.label.includes('내리기'))); W.G.keys = new Set(['KeyW']); W.P.me.s = W.P.END - 30; { const q = W.P.W.at(W.P.me.s); W.pos.set(q.x, q.y, q.z); W.P.me && (W.P.me.v = 3); }
  W.G.st.seat(.05); assert.equal(W.P.me, null, 'something else moved the player: the cart lets go'); W.P.dispose();
}
// Each city scan can put a new action under the same thumb. Reuse the app
// and the wallet for a return to the same station, including during step-off.
{
  const [title,, pins] = THINGS.flatMap(([, rows]) => rows).find(r => r[0] === '레일바이크');
  const id = 'rail-jeonju', pin = pins.find(p => p[3] === id);
  const W = await start('jeonju'), { G, P } = W, { st } = G, won = W.won;
  G.ensureSearch = async () => ({ visit([,,, x, z]) { W.go(x, z); st.tpFrom = []; } });
  G.visit = { get: key => key === id ? P : null };
  W.K.onFoot = () => st.mode === 'walk' && !st.seat;
  const scan = () => {
    const list = W.offers().map(o => ({ ...o, placeId: id }));
    return st.activityTrip.select(list) || list[0];
  };
  for (const n of [1, 2]) {
    assert.ok(await goThing(G, title, pin));
    await scan().run();
    const seat = st.seat;
    assert.ok(seat && P.me);
    G.keys = new Set(['KeyW']);
    for (let i = 0; i < 2; i++) {
      ride(W, .25);
      await scan()?.run();
      assert.equal(st.seat, seat, 'a second tap must not throw the rider off at launch');
    }
    ride(W, 1.5);
    assert.ok(P.me.far > .4, 'the first pedals move the cart');
    G.keys = new Set(['KeyS']); ride(W, 1.5);
    const leave = scan();
    assert.match(leave.label, /내리기/);
    G.keys = new Set(['KeyW']); ride(W, 2);
    leave.run();
    assert.equal(st.seat, seat, 'a stale stop cannot dismount a moving rider');
    G.keys = new Set(['KeyS']); ride(W, 1.5);
    scan().run();
    assert.ok(!st.seat && !P.me);
    ride(W, .25);
    await scan()?.run();
    assert.ok(!st.seat && !P.me, 'a second tap on exit cannot buy another trip');
    assert.equal(won - W.won, n * line('jeonju').fare);
  }
  ride(W, 1.5);
  assert.match(scan().label, /타기/, 'the station can sell again after stepping off');
  P.dispose();
}
// Jumping from a still-loading terminus back to the selected departure
// must release the demand for the other end's near road tiles.
{
  const l = line('jeongseon'), path = createCourse(l);
  const last = path.at(Math.min(path.length - 6, l.ride || Infinity));
  const W = await visit('rail-jeongseon', open(l.id), 0, 0, { at: [last.x, last.z] });
  W.G.streamer.roadsOfChunk = () => null;
  W.set(2026, 12, 27, 12).run(1);
  assert.ok(!W.P.on && !W.P.needsRefresh?.());
  W.go(...xz(37.517, 128.72715)).run(1);
  assert.ok(W.P.needsRefresh?.(), 're-anchor at the departure');
  W.P.dispose();
}
// Each app pin is the first point of the line, not the dynamically placed
// ticket booth. A single press must board at the displayed fare.
for (const l of D.lines) {
  const id = 'rail-' + l.id, q = createCourse(l).at(0);
  const W = await visit(id, open(l.id), 0, 0, { at: [q.x, q.z] });
  W.set(2026, 12, 27, 12).run(2);
  const st = W.G.st, g = W.P.spots()[0], won = W.won, charge = W.K.pay;
  assert.deepEqual(W.P.destination(), { x: g.x, z: g.z, r: 5, label: '레일바이크 선택' });
  const trip = st.activityTrip = { id, close: () => Math.hypot(st.pos.x - q.x, st.pos.z - q.z) < 24 };
  W.G.weather.mode = 'wind'; W.offers()[0].run(); assert.match(W.said.at(-1), /날씨/);
  W.G.weather.mode = 'clear';
  const offer = W.offers()[0];
  assert.ok(offer.quick && offer.low === -4 && offer.label.includes(l.fare.toLocaleString('en-US')));
  W.K.pay = async (price, valid) => { await Promise.resolve(); return valid() && charge(price); };
  const pending = offer.run(); st.activityTrip = { ...trip }; await pending;
  assert.equal(W.won, won); assert.ok(!st.seat);
  if (l.id === 'jeonju') W.set(2026, 12, 27, 16.99).run(.6);
  const take = W.offers()[0];
  await Promise.all([take.run(), take.run()]);
  assert.ok(st.seat && W.P.me); assert.equal(won - W.won, l.fare); assert.equal(W.P.destination(), null);
  if (l.id === 'jeonju') {
    // The cart ahead must not become an invisible obstacle at closing.
    W.G.keys = new Set(['KeyW']);
    ride(W, 1); W.set(2026, 12, 27, 17.01);
    ride(W, 130);
    const first = W.P.me.s;
    ride(W, 20);
    assert.ok(W.P.me.s > first + 40, `a paid ride stalled at ${first.toFixed(1)} m after closing`);
    for (let i = 0; i < 700 && W.P.me; i++) ride(W, 1);
    assert.ok(!W.P.me && !st.seat && W.said.at(-1).includes('첫 레일바이크'), 'returned to Jeonju');
    await take.run();
    assert.ok(!st.seat && !W.P.me && won - W.won === l.fare, 'no new sale after closing');
    assert.ok(!W.offers().some(o => o.label.includes('타기')));
  } else W.P.ride.stop();
  if (l.back !== 'round') {
    const end = W.P.W.at(W.P.END); W.go(end.x, end.z).run(.6);
    const gate = W.P.spots()[1]; W.go(gate.x, gate.z);
    assert.match(W.P.destination().label, /돌아가기/);
    const home = W.offers()[0]; assert.ok(!home.quick); home.run();
    assert.equal(W.won, won - l.fare); assert.equal(st.pos.x, g.x);
  }
  W.P.dispose();
}
console.log(`rail bikes ok: ${D.lines.length} lines`);
