// Dinghy sailing on Suyeong Bay, Busan: the curves of sail and blades, the boat that comes of them on every point of sail, the course, and the
// module itself in a world without a page.
import assert from 'node:assert/strict';
import { visit } from './helpers/east-world.mjs';
import { EAST } from '../public/visit/east/list.js';
import { THINGS, goThing } from '../public/ui/things-to-do.js';
import { PLACES } from '../public/visit/places.js';
import * as F from '../public/visit/east/sail/foil.js';
import * as R from '../public/visit/east/sail/plan.js';

assert.equal(PLACES.filter(p => p.id === 'sail').length, 1);
{ const e = EAST.find(e => e[0] === 'sail'); assert.ok(Math.abs(e[1] - R.SITE.at[0]) < 1e-6 && Math.abs(e[2] - R.SITE.at[1]) < 1e-6); }
// ---- the day: by daylight, with enough wind and not too much
assert.equal(R.state(8, 5, false), 'closed'); assert.equal(R.state(18, 5, false), 'closed'); assert.equal(R.state(12, 1, false), 'calm'); assert.equal(R.state(12, 12, false), 'strong'); assert.equal(R.state(12, 5, true), 'strong'); assert.equal(R.state(12, 5, false), 'on');
for (const [s, d] of R.BREEZE) assert.ok(s >= 3 && s <= 7 && d >= 0 && d < 360);
// ---- the curves: no lift head on, most lift before the stall, a flat plate across the flow; a blade is symmetric
{ const o = {}; F.coefs(F.SAIL, 0, o); assert.ok(Math.abs(o.cl) < .2); let best = 0, at = 0; for (let a = 0; a <= 90; a++) { F.coefs(F.SAIL, a, o); assert.ok(Number.isFinite(o.cl + o.cd) && o.cd >= 0); if (o.cl > best) { best = o.cl; at = a; } }
  assert.ok(best > 1 && best < 2 && at > 10 && at < 40, `sail lift ${best} at ${at}`); F.coefs(F.SAIL, 90, o); assert.ok(o.cd > 1 && o.cd > o.cl * 2, 'across the wind it mostly drags');
  const p = {}, q = {}; F.coefs(F.NACA0012, 8, p); F.coefs(F.NACA0012, -8, q); assert.ok(p.cl > .6 && Math.abs(p.cl + q.cl) < 1e-9 && Math.abs(p.cd - q.cd) < 1e-9); F.coefs(F.NACA0012, 30, q); assert.ok(q.cl < p.cl * 1.6 && q.cd > p.cd * 5, 'stalled');
  const f = F.force(F.SAIL, 20, 6, 7, F.AIR, {}), g = F.force(F.SAIL, 20, 12, 7, F.AIR, {}); assert.ok(f.lift > 100 && f.lift < 300 && Math.abs(g.lift / f.lift - 4) < 1e-6, 'force with the square of the wind'); }
// ---- the wind: from where it is said to come; gusts stay close to it
{ const n = R.windOf(5, 0), e = R.windOf(5, 90); assert.ok(n.z > 4.99 && Math.abs(n.x) < 1e-9, 'a north wind blows south (+z)'); assert.ok(e.x < -4.99, 'an east wind blows west'); for (let t = 0; t < 600; t += 7) { const g = R.gusty(5, 200, t); assert.ok(g.speed > 3.8 && g.speed < 6.2); } }
// ---- the boat: yaw 0 looks along +z. A helmsman who holds a course to the wind and trims the sail until it stops flapping
const all = () => true;
function sailTo(twa, speed = 6, secs = 90, o = {}) {           // wind from the north; the boat is asked to hold `twa` degrees off it, wind over the port side
  const wind = R.windOf(speed, 0), b = R.createBoat(0, 0, Math.PI + twa * R.RAD * (o.side || 1)), want = b.yaw; let cap = 0;
  for (let i = 0; i < secs * 50; i++) { const err = Math.atan2(Math.sin(want - b.yaw), Math.cos(want - b.yaw)), ideal = Math.max(8, Math.abs(b.awa) / R.RAD - 22); b.step(.02, wind, o.free ? 0 : Math.max(-1, Math.min(1, err * 4 - b.r * 2)), o.trim ?? (b.sheet > ideal + 2 ? 1 : b.sheet < ideal - 2 ? -1 : 0), o.wet || all); if (b.note === 'capsize') cap++; assert.ok(Number.isFinite(b.x + b.z + b.yaw + b.u + b.v + b.heel), 'finite'); }
  return Object.assign(b, { cap, held: Math.abs(Math.atan2(Math.sin(want - b.yaw), Math.cos(want - b.yaw))) / R.RAD });
}
{ const close = sailTo(45), beam = sailTo(90), broad = sailTo(135), run = sailTo(178), irons = sailTo(0, 6, 40, { free: true });
  for (const b of [close, beam, broad, run]) { assert.equal(b.cap, 0); assert.ok(b.held < 12, `holds its course (${b.held.toFixed(1)})`); assert.ok(b.u > 1.2 && b.u < 6.5, `${b.u.toFixed(2)} m/s`); }
  assert.ok(beam.u > close.u && beam.u > run.u * .95, `a reach is fastest: ${close.u.toFixed(2)} ${beam.u.toFixed(2)} ${broad.u.toFixed(2)} ${run.u.toFixed(2)}`); assert.ok(irons.u < .2 && irons.u > -1.2, `head to wind it makes no way ahead and drifts astern (${irons.u.toFixed(2)})`);
  assert.ok(close.z < -40, 'beats upwind (north is -z)'); assert.ok(Math.abs(close.v) < close.u * .25, 'the board holds the leeway'); assert.ok(close.sheet < beam.sheet && beam.sheet < run.sheet, 'sheet eased as the wind comes aft');
  // the boom lies to leeward and the boat heels away from the wind, whichever side it comes over
  const port = sailTo(60), star = sailTo(60, 6, 90, { side: -1 }); assert.ok(port.awa * star.awa < 0 && port.boom * star.boom < 0 && port.heel * star.heel < 0, 'mirrored on the other tack'); assert.ok(Math.abs(port.u - star.u) < .15);
  assert.equal(R.point(close.twa), 1); assert.equal(R.point(beam.twa), 2); assert.equal(R.point(broad.twa), 3); assert.equal(R.point(run.twa), 4); assert.equal(R.point(5), 0); }
// more wind is more speed and more heel; a gale with the sheet pinned in puts the boat on its side, and it comes up again
{ const a = sailTo(90, 3), b = sailTo(90, 7); assert.ok(b.u > a.u + .5 && Math.abs(b.heel) > Math.abs(a.heel)); assert.ok(Math.abs(b.heel) < .7);
  const g = sailTo(80, 14, 30, { trim: 1 }); assert.ok(g.cap >= 1, 'capsized'); const wind = R.windOf(2, 0); let up = false; for (let i = 0; i < 600; i++) { g.step(.02, wind, 0, -1, all); up ||= g.note === 'up'; } assert.ok(up && Math.abs(g.heel) < .5, 'righted'); }
// the tiller turns the boat only while it has way on; it tacks through the wind; the shore stops it
{ const wind = R.windOf(6, 0), b = sailTo(60, 6, 40), y = b.yaw; for (let i = 0; i < 150; i++) b.step(.02, wind, 1, 0, all); assert.ok(b.yaw > y + .3, 'tiller 1 turns to port (yaw grows)');
  const t = sailTo(50, 6, 40), y0 = t.yaw, side = Math.sign(t.awa); for (let i = 0; i < 500 && Math.sign(t.awa) === side; i++) t.step(.02, wind, -side, 0, all); assert.notEqual(Math.sign(t.awa), side, 'through the wind'); assert.ok(Math.abs(t.yaw - y0) > .5);
  const s = R.createBoat(0, 0, 0); s.step(.02, R.windOf(0, 0), 0, 0, all); for (let i = 0; i < 100; i++) s.step(.02, R.windOf(0, 0), 1, 0, all); assert.ok(Math.abs(s.yaw) < .02, 'no wind, no way, no turn');
  const g = sailTo(90, 6, 60, { wet: (x, z) => x > -40 }); assert.ok(g.x > -41, 'never on land'); }
// ---- the course: marks in order, a lap when the last is rounded, the best time kept
{ const c = R.createCourse([[0, 0], [100, 0], [0, 100]]); assert.equal(c.step(1, 50, 50), ''); assert.equal(c.step(1, 100, 3), '', 'the second mark does not count first'); assert.equal(c.step(1, 3, 3), 'mark'); assert.equal(c.step(1, 98, 0), 'mark'); assert.equal(c.step(1, 0, 99), 'lap'); assert.equal(c.laps, 1); assert.equal(c.last, 5); assert.equal(c.best, 5); }

// ---- the module: built on the real shore of the bay, light, hired at the board, sailed out and back, and put away
const [, lat, lon, , load] = EAST.find(e => e[0] === 'sail'), w = await visit('sail', load, lat, lon, {}), [bx, bz] = w.K.xz(lat, lon); w.go(bx, bz).set(2026, 6, 10, 13).run(10);
assert.ok(w.mesh(), 'built'); const tri = [...w.shown].reduce((n, o) => n + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, 0), mb = [...w.shown].reduce((n, o) => n + Object.values(o.geometry.attributes).reduce((a, b) => a + b.array.byteLength, 0) + (o.geometry.index?.array.byteLength || 0), 0) / 1e6;
assert.equal(w.shown.size, 1, 'one mesh'); assert.ok(tri <= 1500, `${tri} triangles`); assert.ok(mb <= .3, `${mb} MB`);
const P = w.P, wet = (x, z) => w.G.coverAt(x, z) === 3, spot = P.spot(); assert.ok(!wet(spot.x, spot.z), 'the board stands on land'); assert.ok(wet(P.F.x + P.F.ox * 25, P.F.z + P.F.oz * 25), 'water off the pontoon');
assert.equal(P.marks.length, 3); for (const m of P.marks) { assert.ok(wet(m[0], m[1]), 'marks float'); const d = Math.hypot(m[0] - P.F.x, m[1] - P.F.z); assert.ok(d > 100 && d < 340, `${d}`); }
assert.ok(P.air.speed > 3 && P.air.speed < 6.5, 'the breeze of June when there is no live weather');
// A tap and E share the first action. Secondary choices must still use their own price.
const prompt = () => w.offers()[0];
w.K.onFoot = () => w.G.st.mode === 'walk' && !w.G.st.seat && !w.G.st.metro;
w.go(spot.x + 1, spot.z); const rent = prompt(); assert.equal(rent.icon, '🎫');
w.go(bx, bz); const rack = P.destination(); assert.equal(rack.label, rent.label);
assert.equal(rack.x, spot.x); assert.equal(rack.z, spot.z);
await rent.run(); assert.equal(w.won, 1e6, 'the water pin is not the rental counter');
w.go(rack.x, rack.z); w.G.st.metro = true; await rent.run(); assert.equal(w.won, 1e6); w.G.st.metro = false;
const charge = w.K.pay;
w.K.pay = async (won, valid) => { await Promise.resolve(); return valid() && charge(won); };
const pending = rent.run(); w.G.weather.liveData = { windSpeedMs: 13 }; await pending;
assert.equal(w.won, 1e6, 'a gust while paying closes rentals'); delete w.G.weather.liveData;
await Promise.all([prompt().run(), rent.run()]); assert.equal(P.destination(), null);
const m = P.me; assert.ok(m && w.G.st.seat, 'aboard'); assert.equal(w.won, 1e6 - R.PRICE); w.G.st.seat(.05); assert.ok(wet(w.pos.x, w.pos.z)); assert.ok(/밀고 나왔습니다/.test(w.said.at(-1)));
// a reach out and a reach back: the sheet trimmed by W and S, the tiller by A and D
const keys = (b, want) => { const err = Math.atan2(Math.sin(want - b.yaw), Math.cos(want - b.yaw)), t = err * 4 - b.r * 2, ideal = Math.max(8, Math.abs(b.awa) / R.RAD - 22); return new Set([...(t > .15 ? ['KeyA'] : t < -.15 ? ['KeyD'] : []), ...(b.sheet > ideal + 2 ? ['KeyW'] : b.sheet < ideal - 2 ? ['KeyS'] : [])]); };
const sail = (secs, want, until) => { for (let t = 0; t < secs && w.G.st.seat && !until?.(); t += .05) { w.G.keys = keys(m.b, want()); w.G.st.seat(.05); w.run(.05); assert.ok(wet(m.b.x, m.b.z), 'on the water'); } w.G.keys = new Set(); };
assert.equal(prompt(), undefined, 'a repeated boarding tap cannot send the boat straight back');
for (let i = 0; i < 21; i++) { w.G.st.seat(.05); w.run(.05); }
const dock = prompt(); assert.equal(dock.icon, '🛟', 'a slow boat can dock after pushing off');
const out = m.b.yaw, x0 = m.b.x, z0 = m.b.z; sail(60, () => out); const gone = Math.hypot(m.b.x - x0, m.b.z - z0); assert.ok(gone > 60 && m.b.far >= gone - 1 && m.b.top > 1.2, `${gone.toFixed(0)} m out, top ${m.b.top.toFixed(2)}`);
dock.run(); assert.equal(P.me, m, 'a stale tap cannot dock at sea');
assert.ok(!w.offers().some(o => o.icon === '🛟'), 'no landing far from the pontoon'); assert.ok(w.mesh().skeleton.boneMatrices.every(Number.isFinite), 'bones');
const home = () => Math.atan2(x0 - m.b.x, z0 - m.b.z); sail(240, home, () => Math.hypot(m.b.x - x0, m.b.z - z0) < 12); assert.ok(Math.hypot(m.b.x - x0, m.b.z - z0) < 30, 'back at the pontoon');
for (let t = 0; t < 30 && Math.abs(m.b.u) >= 2; t += .05) { w.G.keys = new Set(['KeyS']); w.G.st.seat(.05); w.run(.05); } w.G.keys = new Set();
{ const o = prompt(); assert.equal(o.icon, '🛟'); assert.ok(o, 'landing offered'); o.run(); } assert.equal(w.G.st.seat, null); assert.equal(P.me, null); assert.ok(/폰툰에 배를 댔습니다/.test(w.said.at(-1)), w.said.at(-1));
assert.ok(!wet(w.pos.x, w.pos.z), 'back on the dry end of the pontoon');
w.G.st.activityTrip = { id: P.K.place.id, close: () => true };
w.run(.25);
assert.ok(P.settling, 'F is still reserved during the landing');
assert.equal(prompt(), undefined, 'a second dock tap cannot rehire the boat');
w.run(.85);
w.G.st.activityTrip = null;
assert.deepEqual(P.destination(), rack);
// a jump on the map lets go of the boat; no boat in the evening, in a calm or in a gale
w.go(spot.x + 1, spot.z); await prompt().run(); dock.run(); assert.ok(P.me, 'an old tap cannot end the next sail'); const far = w.pos.x + 2000; w.G.st.pos.x = far; w.G.st.seat?.(.05); assert.equal(P.me, null); assert.equal(w.G.st.pos.x, far);
const won = w.won; w.go(spot.x + 1, spot.z).set(2026, 6, 10, 20).run(1); assert.equal(prompt().icon, '⛵'); prompt().run(); assert.ok(/9시~18시/.test(w.said.at(-1))); assert.equal(w.won, won);
w.G.weather = { mode: 'clear', liveData: { windSpeedMs: .6, windDirDeg: 90 } }; w.set(2026, 6, 10, 13).run(1); assert.equal(prompt().icon, '⛵'); prompt().run(); assert.ok(/너무 약해/.test(w.said.at(-1))); w.G.weather.liveData.windSpeedMs = 13; w.run(1); assert.equal(prompt().icon, '⛵'); prompt().run(); assert.ok(/너무 세어/.test(w.said.at(-1))); assert.equal(w.won, won);
// Start from the activity pin without visiting the rental counter. The old visitor's action must not carry over.
w.G.weather.liveData.windSpeedMs = 5; w.go(bx, bz).run(1);
const [title,, [pin]] = THINGS.flatMap(group => group[1]).find(row => row[0] === '딩기 요트');
w.G.ensureSearch = async () => ({ visit(row) { w.go(row[3], row[4]); w.G.st.tpFrom = []; return { ok: true }; } });
w.G.visit = { get: id => id === 'sail' ? P : null };
assert.ok(await goThing(w.G, title, pin));
const arrival = w.G.st.activityTrip;
function press() {
  const offers = w.offers().map(o => ({ ...o, placeId: 'sail' }));
  const action = arrival.select(offers) || offers[0];
  assert.ok(action || w.G.st.seat?.jump || arrival.preparing(), 'no gap for calling a vehicle');
  return action?.run();
}
function step(n) {
  for (let i = 0; i < n; i++) { w.G.st.seat?.(.05); w.run(.05); }
}
const hire = prompt(); assert.ok(hire.quick); assert.match(hire.label, /30,000/);
w.G.npc = { life: { n: { uuid: 'other' } } }; await hire.run(); assert.equal(w.won, won); w.G.npc = null;
const depart = prompt(); await Promise.all([depart.run(), depart.run()]);
assert.equal(w.won, won - R.PRICE); assert.ok(P.me && w.G.st.seat); w.G.st.seat(.05);
assert.ok(wet(w.pos.x, w.pos.z)); assert.ok(Math.hypot(w.pos.x - x0, w.pos.z - z0) < 2);
for (let i = 0; i < 3; i++) { step(4); await press(); }
assert.equal(w.won, won - R.PRICE, 'repeated taps cannot return and rehire the boat');
assert.ok(P.me && w.G.st.seat, 'still aboard after a burst of taps');
step(11); await press();
assert.equal(P.me, null, 'a deliberate return works after pushing off');
step(4); await press(); step(4); await press();
assert.equal(w.won, won - R.PRICE, 'a repeated landing tap cannot buy another sail');
step(14); await Promise.all([press(), press()]);
assert.ok(P.me && w.G.st.seat, 'a second deliberate hire starts');
assert.equal(w.won, won - 2 * R.PRICE);
const destination = w.pos.x + 4000; w.go(destination, w.pos.z).run(1);
assert.equal(w.pos.x, destination, 'a jump before a seat tick is not pulled back onto the pontoon'); assert.equal(P.destination(), null); assert.equal(w.shown.size, 0, 'put away');
// A shoreline can stream in after the roads at the destination.
w.go(bx, bz);
const cover = w.G.coverAt;
w.G.coverAt = () => 0;
w.run(.6);
assert.equal(P.on, false); assert.equal(w.mesh(), undefined);
w.G.coverAt = cover;
w.run(2);
assert.ok(P.on && w.mesh(), 'retry when the sea arrives without unloading the site');
P.dispose();
console.log('visit-east-sail ok:', tri, 'triangles');
