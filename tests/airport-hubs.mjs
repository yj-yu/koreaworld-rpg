// The four big terminals (Incheon 1 and 2, Gimpo domestic and international), walked through from the road door to the seat:
// check-in, suitcase, pass check, security, passports on routes abroad, wrong gate, right gate, departure, landing, belt and way out.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from '../src/three-ns.js';
import { decode } from '../public/app-ext/craft-pack.js';
import { parkedJets } from '../public/airports/stands.js';
import { airports, local, point, distance } from '../public/airports/layout.js';
import { buildAirport } from '../public/airports/render.js';
import { itinerary, followTimetable, schedule } from '../public/airports/service.js';
import { realFlight, useTimetable, useAbroad } from '../public/airports/timetable.js';
import { hubOf, flight, upcoming, atGate, freeGate, OPEN, SHUT } from '../public/airports/hub-flights.js';
import { hubPlan, letterOf, UPPER } from '../public/airports/hubs.js';
import { elbow, jetX, sill } from '../public/airports/boarding.js';
import { clearDoors } from '../public/airports/clearance.js';
import { indoorPlan } from '../public/ui/indoor-map.js';

const saved = globalThis.document, shade = () => ({ addColorStop() {} });
globalThis.document = { createElement: () => ({ getContext: () => new Proxy({ measureText: t => ({ width: t.length * 30 }), createLinearGradient: shade, createRadialGradient: shade }, { get: (o, k) => k in o ? o[k] : () => {} }) }) };
const json = n => JSON.parse(readFileSync(`public/data/airports/${n}-flights.json`, 'utf8'));
useTimetable(json('domestic')); useAbroad(json('international')); followTimetable(realFlight);
const craft = decode(Uint8Array.from(gunzipSync(readFileSync('public/craft/airliner.bin'))));
const start = Date.UTC(2026, 11, 28, 4, 10) + (Number(process.argv[3]) || 0) * 1000, all = airports.flatMap(f => f.terminals.map(t => [f, t])).filter(([f, t]) => hubPlan(f.code, t.label));
assert.deepEqual(all.map(([f, t]) => f.code + t.label).sort(), ['GMPGMP', 'GMPINTL', 'ICNT1', 'ICNT2']);

for (const [f, t] of all) { // the plan and its flights, without a scene
  const h = hubOf(f, t), name = h.key, now = start / 1000;
  assert.equal(new Set(h.gates.map(g => g.gate)).size, h.gates.length, name + ' gate numbers');
  const rows = upcoming(h, now, realFlight, h.gates.length * 2);
  assert.equal(new Set(rows.slice(0, h.gates.length).map(r => r.gate)).size, h.gates.length, name + ' goes round every gate');
  for (const r of rows) {
    assert.ok(r.real && r.dest?.name && r.dest.en && /^KO\d+$/.test(r.number) && /^\d\d:\d\d$/.test(r.time), name + ' real departures');
    assert.ok(h.plan.counters.some(c => c.letter === r.letter), name + ' counter ' + r.letter);
    assert.equal(atGate(h, r.frame, r.at - 1, realFlight).slot, r.slot, name + ' the gate knows its flight');
    if (h.key === 'GMPGMP') assert.ok(!r.dest.abroad);
    if (['GMPINTL', 'ICNT1'].includes(h.key)) assert.ok(r.dest.abroad, name + ' only flies abroad');
  }
  if (h.key === 'ICNT2') assert.ok(rows.some(r => r.dest.abroad) && rows.some(r => !r.dest.abroad));
  const one = flight(h, rows[3].slot, rows[3].at - OPEN + 1, realFlight), late = flight(h, rows[3].slot, rows[3].at - SHUT, realFlight), early = flight(h, rows[3].slot, rows[3].at - OPEN - 5, realFlight);
  assert.ok(one.open && !late.open && !early.open);
  assert.ok(freeGate(h, 3, now, now + 400), name);
  // Every gate has a way to the runway that stays on the pavement, clear of the piers and without a sharp turn.
  for (const g of h.gates) {
    const path = itinerary(f, g, airports.find(a => a.code === 'PUS'), { at: now, slot: 1 }); let last = path.pose(0);
    for (let i = 1; i <= Math.ceil(path.taxi * 20); i++) {
      const p = path.pose(Math.min(path.taxi, i / 20)), turn = p.yaw - last.yaw;
      assert.ok(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < .07, `${name} gate ${g.gate} taxi turn`);
      assert.ok(Math.hypot(p.x - last.x, p.z - last.z) < 5.4, `${name} gate ${g.gate} taxi speed`);
      assert.ok(distance(f.area, p.x, p.z) < 6, `${name} gate ${g.gate} leaves the pavement`);
      if (i > 120) for (const z of h.plan.zones) if (z.air && z.r) assert.ok(Math.hypot(local(t, p.x, p.z)[0] - z.d, local(t, p.x, p.z)[1] - z.k) > z.r + 18, `${name} gate ${g.gate} wing clear of a pier`);
      last = p;
    }
    const [x, z] = local(g.runway, last.x, last.z); assert.ok(Math.abs(x - 155) < .01 && Math.abs(z) < .01);
  }
}

{ // The kerb road of Incheon 2 keeps clear of the arrivals hall, and roads elsewhere stay where the map has them.
  const [f, t] = all.find(([, t]) => t.label === 'T2'), P = hubPlan('ICN', 'T2'), line = k => Array.from({ length: 41 }, (_, i) => point(t, ...P.front.to(i * 40 - 800, k)));
  const near = clearDoors(line(-6)).map(q => P.front.from(...local(t, ...q))), mid = near.filter(q => Math.abs(q[0]) < P.half);
  assert.ok(mid.length > 40 && mid.every(q => q[1] < P.street + .3), 'the road in front of the doors'); assert.ok(near.filter(q => Math.abs(q[0]) > P.half + 135).every(q => Math.abs(q[1] + 6) < .6), 'and beyond them');
  const far = line(-90); assert.deepEqual(clearDoors(far).filter(q => far.some(p => p[0] === q[0] && p[1] === q[1])).length, far.length); const jeju = [[-20000, 460000], [-19900, 460000]]; assert.equal(clearDoors(jeju), jeju);
}

let ms = start;
const clock = { now: () => ms };
function scene(f) {
  const world = new T.Scene(), coll = { extra: [], push() {}, addExtra(b) { this.extra.push(...b); }, removeExtra(b) { this.extra = this.extra.filter(q => !b.includes(q)); } };
  const model = buildAirport(T, world, coll, f, clock); model.fill(T, craft, parkedJets);
  return { world, coll, model };
}
function journey(f, t) {
  const h = hubOf(f, t), P = h.plan, name = h.key, { world, coll, model } = scene(f), gate = model.boarding, hub = model.hubs, w = hub.walker, said = [];
  const [x0, z0] = point(t, ...P.door.to(0, -8)), st = { pos: new T.Vector3(x0, f.y, z0), car: { pos: new T.Vector3() }, mode: 'walk', onGround: true, camYaw: 0, camPitch: 0, camDist: 0 }, p = st.pos;
  globalThis.__game = { st, streamer: { collider: coll } };
  const toast = s => said.push(s), heard = s => said.some(q => q.includes(s));
  let passes = 0; hub.ui.pass = () => { passes++; }; hub.ui.line = () => {};
  const tick = (dx = 0, dz = 0, dt = .1) => { ms += dt * 1000; const ox = p.x, oz = p.z; p.x += dx; p.z += dz; const y = gate.walk(p, ox, oz, st, toast, dt); if (y != null) p.y = y; gate.update(p); return y; };
  const toward = (d, k, speed = 5) => { const [x, z] = point(t, d, k), L = Math.hypot(x - p.x, z - p.z) || 1, s = Math.min(L, speed * .1); tick((x - p.x) / L * s, (z - p.z) / L * s); };
  const J = () => st.airTrip;
  const ahead = (pts, at) => { // the end of the leg the walker is on, or the next one when that is nearly reached
    let leg = 1, m = Infinity; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, e] = pts[i], l = (c - a) ** 2 + (e - b) ** 2 || 1, u = Math.max(0, Math.min(1, ((at.d - a) * (c - a) + (at.k - b) * (e - b)) / l)), o = Math.hypot(a + (c - a) * u - at.d, b + (e - b) * u - at.k); if (o < m - .01) { m = o; leg = i; } }
    while (leg < pts.length - 1 && Math.hypot(pts[leg][0] - at.d, pts[leg][1] - at.k) < .3) leg++; return pts[leg];
  };
  function follow(done, limit = 2600) { // along the arrows on the floor
    for (let i = 0; i < limit; i++) {
      if (done()) return true;
      const at = w.at, pts = w.path?.points, q = pts && ahead(pts, at);
      q && Math.hypot(q[0] - at.d, q[1] - at.k) > .2 ? toward(q[0], q[1]) : tick();
    }
    return false;
  }
  for (let i = 0; i < 120 && !w.on; i++) toward(...P.door.to(0, 1), 2);
  assert.ok(w.on && gate.inside && gate.hub, name + ' walk in from the road'); assert.ok(st.hallEye);
  assert.equal(gate.block(st, 'airliner', toast), true, 'no aircraft called indoors');
  tick(); assert.equal(w.next.key, 'kiosk');
  const map = indoorPlan({ pos: p, ...st }, null) || hub.map(st, 300); assert.ok(map.floors.length && map.marks.length && map.label === '도착층', name + ' floor plan');
  // Nobody gets past the first reader without a pass.
  const hall = P.clear[0], lane = (hall.lanes >> 1) - (hall.lanes - 1) / 2, s = lane * 5.4 + 1.25;
  w.place(...hall.f.to(s, -1), UPPER); for (let i = 0; i < 40; i++) toward(...hall.f.to(s, 6)); assert.ok(hall.f.from(w.at.d, w.at.k)[1] < 1.76 && heard('탑승권이 없습니다'), name + ' no pass, no entry');
  // A kiosk pass with a suitcase to hand in.
  hub.ui.checkIn = o => { assert.ok(o.rows.length >= 4 && o.rows.every(r => r.at - clock.now() / 1000 > 180)); const abroad = P.passports; o.done({ ...(o.rows.findLast(r => !!r.dest.abroad === abroad) || o.rows.at(-1)), bag: 'drop', seat: '14A' }); };
  w.place(...P.door.to(0, 3), .12); assert.ok(follow(() => w.offer?.run), name + ' reach the kiosk'); w.offer.run();
  assert.ok(J().flight && J().bag === 'with' && passes === 1, name + ' checked in'); tick();
  const G = P.gates.find(g => g.no === J().flight.gate); assert.equal(letterOf(P, Number(J().flight.number.slice(2))), J().flight.letter);
  w.place(...hall.f.to(s, -1), UPPER); for (let i = 0; i < 30; i++) toward(...hall.f.to(s, 6)); assert.ok(J().stage === 0 && heard('부칠 짐이 남았습니다'), name + ' the suitcase comes first');
  w.place(...hall.f.to(s, -4), UPPER);
  assert.ok(follow(() => w.offer?.text === '수하물 부치기'), name + ' reach the right counter'); w.offer.run(); for (let i = 0; i < 40; i++) tick();
  assert.ok(J().bag === 'sent' && passes === 2, name + ' suitcase on the belt');
  assert.ok(follow(() => J().stage >= 1), name + ' pass check'); assert.ok(follow(() => J().stage >= 2), name + ' security'); assert.ok(follow(() => J().stage >= 3), name + ' through');
  assert.equal(heard('출국심사를 마쳤습니다'), !!(P.passports && J().flight.abroad), name + ' passports only on the way abroad');
  // Back through security is closed, and so is another gate.
  assert.ok(follow(() => w.next?.key.startsWith('gate') && !P.clear.some(c => { const [a, b] = c.f.from(w.at.d, w.at.k); return Math.abs(a) < c.half + 1 && b < 38 && b > -2; })), name + ' out of the hall');
  const other = P.gates.find(g => g !== G); w.place(...other.f.to(0, -2.5), UPPER); for (let i = 0; i < 30; i++) toward(...other.f.to(0, 3)); assert.ok(!gate.booking && heard(`여기는 ${other.no}번 탑승구입니다`), name + ' wrong gate');
  // At the right one: closed until boarding starts, then over the bridge into the cabin.
  w.place(...G.f.to(0, -6), UPPER); aim(J().flight.at - OPEN - 8); for (let i = 0; i < 30; i++) toward(...G.f.to(0, 3)); assert.ok(!gate.booking && heard('아직 탑승 전입니다'), name + ' too early');
  aim(J().flight.at - 100); assert.ok(follow(() => gate.booking, 300), name + ' boards'); assert.equal(gate.booking.slot, J().flight.slot);
  const g = h.gates[P.gates.indexOf(G)], walk = (x, z) => { for (let i = 0; i < 260; i++) { const [a, b] = local(g, p.x, p.z), L = Math.hypot(x - a, z - b); if (L < .3) return true; const v = Math.min(L, .5) / L, [ex, ez] = point(g, a + (x - a) * v, b + (z - b) * v); tick(ex - p.x, ez - p.z); } return false; };
  assert.ok(walk(0, -40)); assert.ok(p.y < f.y + UPPER - 1 && p.y > f.y + sill, name + ' the bridge slopes down'); assert.ok(walk(0, elbow) && walk(jetX, elbow) && walk(jetX, elbow - 4), name + ' reach the aircraft door'); assert.ok(gate.cabin(st) && Math.abs(p.y - f.y - sill) < .01);
  const abroad = J().flight.abroad; aim(J().flight.at + .2); tick(); assert.ok(st.airRide, name + ' departs'); assert.ok(!w.on); assert.equal(st.airRide.seats.mine?.label, '14A', 'the seat on the pass');
  const trip = st.airRide, v = new T.Vector3(), dest = trip.run.dest, land = abroad ? { coll, model } : scene(dest);
  for (let i = 0; i < 5000 && st.airRide; i++) { ms += 100; trip.step(.1, world, () => new T.Group(), land.coll, v); land.model.boarding.update(p); }
  assert.ok(!st.airRide && land.model.boarding.inside, name + ' lands'); assert.equal(st.mode, 'walk');
  if (abroad) { // home again after the loop over the sea: up the bridge, down to the belt, out
    assert.equal(trip.route.target, g); assert.ok(walk(0, elbow) && walk(0, -40)); walk(0, -14); assert.ok(w.on && J().arrived, name + ' back in the terminal');
    assert.ok(follow(() => w.offer?.text === '내 가방 들기', 5200), name + ' the suitcase comes round'); w.offer.run(); assert.equal(J().bag, '');
    assert.ok(follow(() => !w.on, 1600), name + ' out to the road'); assert.equal(st.airTrip, null); assert.ok(!gate.inside && Math.abs(local(t, p.x, p.z)[1] - P.door.to(0, -4.6)[1]) < 2);
  } else { assert.equal(st.airTrip, null, 'an ordinary airport hands the suitcase over'); land.model.dispose(); }
  gate.clear();
  // Too late: sent back to the hall, then out for another flight.
  p.set(x0, f.y, z0); for (let i = 0; i < 120 && !w.on; i++) toward(...P.door.to(0, 1), 2); assert.ok(w.on);
  const next = upcoming(h, clock.now() / 1000, realFlight, 1, 60)[0]; Object.assign(J(), { flight: { ...next, name: '', en: '' }, bag: P.passports ? 'hand' : 'sent', tag: P.passports ? null : 'KO123456', stage: 3 }); const N = P.gates.find(q => q.no === next.gate);
  w.place(...N.f.to(0, -6), UPPER); aim(next.at - 60); assert.ok(follow(() => gate.booking, 300)); aim(next.at + .5); tick(); tick(); assert.ok(!gate.booking && w.on && J().leaving && !J().flight, name + ' missed'); assert.ok(heard('비행기를 놓쳤습니다'));
  if (!P.passports) {
    assert.ok(follow(() => w.offer?.text === '내 가방 들기', 5200), name + ' missed, recover bag');
    const claim = w.offer;
    assert.equal(claim.line, 'KO123456');
    const atBelt = w.at;
    w.place(...P.door.to(0, 3), .12);
    claim.run();
    assert.equal(J().bag, 'sent', 'late tap away from the belt');
    w.place(atBelt.d, atBelt.k, atBelt.y);
    claim.run();
    assert.equal(J().bag, '');
    assert.equal(J().tag, null);
    assert.equal(w.offer, null);
    assert.ok(heard('수하물을 찾았습니다'));
  }
  assert.equal(w.next.key, 'exit');
  assert.ok(gate.visitors.length > 3, name + ' staff and travellers about');
  model.dispose(); assert.equal(world.children.length + coll.extra.length, 0, name + ' leaves nothing behind');
  function aim(sec) { if (sec * 1000 > ms) ms = sec * 1000; gate.update(p); }
}
const only = process.argv[2]; for (const [f, t] of all) if (!only || f.code + t.label === only) journey(f, t);

{ // Landing at Gimpo from Jeju: a gate where nothing leaves meanwhile.
  const f = airports.find(a => a.code === 'CJU'), dest = airports.find(a => a.code === 'GMP'), run = schedule(f, f.terminals[0], ms), route = itinerary(f, f.terminals[0], dest, run);
  assert.ok(route.target.hub && route.target.gate); const h = hubOf(dest, route.target.hub), next = atGate(h, route.target, run.at + 125, realFlight); assert.ok(next.at > run.at + route.duration, 'the gate is free on arrival');
}
followTimetable(null); useTimetable(null); useAbroad(null); globalThis.document = saved; delete globalThis.__game;
console.log('[PASS] big terminals: plans, real flights, taxi lanes of every gate, and the whole journey through Incheon 1 and 2 and both Gimpo terminals');
