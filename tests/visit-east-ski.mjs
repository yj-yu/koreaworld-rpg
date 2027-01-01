// Skiing at Yongpyong and the other mapped resorts: the mapped runs and lifts, the calendar, how a ski glides, and the module itself in a world without a page.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { interruptVisitors } from '../public/lib/visitor.js';
import { visit } from './helpers/east-world.mjs';
import { personDouble, rigs } from './helpers/person-double.mjs';
import { EAST } from '../public/visit/east/list.js';
import { PLACES } from '../public/visit/places.js';
import * as W from '../public/visit/east/when.js';
import * as R from '../public/visit/east/ski/plan.js';
import * as C from '../public/visit/east/ski/crowd.js';
import { MOST, boxOf, paint } from '../public/visit/east/ski/slopes.js';
import { BONES, FAR, SLOTS, createSkiers } from '../public/visit/east/ski/skiers.js';
import { onSkiRun } from '../public/lib/ski-ground.js';
import { createBindings } from '../public/visit/east/ski/bindings.js';
import { stance } from '../public/visit/east/ski/build.js';

const day = (y, m, d, h = 12) => ({ ...W.dateOf(W.dayNumber(y, m, d)), h }), D = JSON.parse(fs.readFileSync(new URL('../public/data/ski/yongpyong.json', import.meta.url), 'utf8'));
assert.equal(PLACES.filter(p => p.id === 'ski').length, 1);

// ---- the data: every run falls, every lift climbs, the pylons stand on their lifts
assert.ok(D.runs.length >= 30 && D.lifts.length >= 12 && /OpenStreetMap/.test(D.src));
for (const r of D.runs) assert.ok(r.top >= r.low && r.length >= 60 && r.pts.length >= 4, r.name);
for (const l of D.lifts) assert.ok(l.top > l.low && R.LIFT[l.kind], l.name);
const { runs, lifts } = R.layout(D);
for (const r of runs) assert.ok(Math.abs(r.line.length - r.length) < r.length * .01 + 2, `${r.name}: ${r.line.length} m in the game, ${r.length} m on the map`);
for (const l of lifts) { assert.ok(l.name, 'a lift takes the name of its run'); assert.ok(l.posts.length >= 3 && l.posts.every((p, i) => !i || p.s > l.posts[i - 1].s), l.name + ' pylons in order'); }
assert.ok(lifts.reduce((n, l) => n + l.posts.filter(p => !p.est).length, 0) > 100, 'mapped pylons');
{ const red = runs.find(r => r.name === '레드'), p = red.line.at(300); assert.equal(R.runAt(runs, p.x + 10, p.z).name.slice(0, 1), '레'); assert.equal(R.runAt(runs, p.x + 4000, p.z), null); assert.ok(['중급', '상급'].includes(R.gradeOf(red))); assert.equal(R.gradeOf(runs.find(r => r.name === '옐로우')), '초급'); }
// the circles that keep the forest off the runs are in the list of the worker
{ const T = JSON.parse(fs.readFileSync(new URL('../public/data/landmark-tree-clear.json', import.meta.url), 'utf8')), mine = T.circles.filter(c => /스키 슬로프/.test(c[3])); assert.ok(mine.length > 4500 && mine.length < 6000, `${mine.length} circles`); }
// ---- the other resorts: one data file and one place each, mapped runs that fall and lifts that climb, a base and a reach inside the place
const OTHER = fs.readdirSync(new URL('../public/data/ski/', import.meta.url)).map(f => f.slice(0, -5)).filter(id => id !== R.HOME);
assert.deepEqual(EAST.filter(e => e[0].startsWith('ski-')).map(e => e[0].slice(4)).sort(), OTHER.sort()); assert.ok(OTHER.length >= 11 && ['alpensia', 'wellihilli'].every(id => OTHER.includes(id))); assert.equal(R.first(2026, 'konjiam'), W.dayNumber(2026, 12, 26));
for (const id of OTHER) {
  const d = JSON.parse(fs.readFileSync(new URL(`../public/data/ski/${id}.json`, import.meta.url), 'utf8')), [, lat, lon, reach] = EAST.find(e => e[0] === 'ski-' + id), L = R.layout(d);
  assert.ok(d.id === id && d.name && d.runs.length >= 5 && d.lifts.length >= 3 && /OpenStreetMap/.test(d.src), id); assert.ok(Math.abs(lat - d.mid[0]) < 1e-4 && Math.abs(lon - d.mid[1]) < 1e-4 && reach >= d.reach + 2000, id + ' place');
  assert.ok(Math.hypot((d.base[0] - lat) * 110950, (d.base[1] - lon) * 88237) < d.reach, id + ' base'); for (const r of d.runs) assert.ok(r.top >= r.low && r.length >= 60, id); for (const l of d.lifts) assert.ok(l.top > l.low && R.LIFT[l.kind], id);
  for (const l of L.lifts) assert.ok(l.name && l.posts.length >= 2 && l.posts.every((p, i) => !i || p.s > l.posts[i - 1].s), id + ' ' + l.name);
  const p = R.price(id, day(2026, 12, 27)), { day: a, night: b } = R.hours(id); assert.ok(p.pass >= 45000 && p.pass <= 110000 && p.rent > 15000 && p.rent < p.pass, id + ' price'); assert.ok(a[0] < a[1] && a[1] < b[0] && b[0] < b[1], id + ' hours'); assert.ok(R.session(day(2027, 1, 10), id) === 'day' && R.first(2026, id) >= W.dayNumber(2026, 11, 22), id + ' season');
}

// ---- the season as announced, the hours of the day and of the night
assert.ok(!R.inSeason(day(2026, 11, 21)) && R.inSeason(day(2026, 11, 22)) && R.inSeason(day(2027, 3, 31)) && !R.inSeason(day(2027, 4, 1)) && !R.inSeason(day(2026, 7, 15)));
assert.equal(R.session(day(2026, 12, 27, 13)), 'day'); assert.equal(R.session(day(2026, 12, 27, 17)), ''); assert.equal(R.session(day(2026, 12, 27, 19)), 'night'); assert.equal(R.session(day(2026, 12, 27, 23)), '');
assert.equal(R.session(day(2026, 11, 25, 19)), '', 'no night skiing before 4 December'); assert.equal(R.session(day(2026, 12, 4, 19)), 'night'); assert.equal(W.dateOf(R.first(2027)).dow, W.dateOf(R.first(2026)).dow, 'the same day of the week in another year');

// ---- the measured snow, the widths, the masts and the people of every resort
for (const id of [R.HOME, ...OTHER]) {
  const d = JSON.parse(fs.readFileSync(new URL(`../public/data/ski/${id}.json`, import.meta.url), 'utf8')), L = R.layout(d), box = boxOf(d), lit = R.masts(L.runs, L.lifts), at = (x, z, c = 0) => img[(Math.floor((z - box.z) / box.deep * box.m) * box.n + Math.floor((x - box.x) / box.size * box.n)) * 2 + c]; assert.match(d.src, /Copernicus/);
  let step; const job = paint(d.snow, [], lit, box); do step = job.next(); while (!step.done); const img = step.value; assert.ok(box.n <= MOST && box.m <= MOST && img.length === box.n * box.m * 2 && Math.abs(box.size / box.n - box.deep / box.m) < 1e-9);
  let on = 0, all = 0, beside = 0, sum = 0; for (let i = 0; i < img.length; i += 2) sum += img[i] / 255; const ha = sum * (box.size / box.n) ** 2 / 1e4; assert.ok(ha > 9 && ha < 90, `${id}: ${ha} ha of snow`);
  for (const r of L.runs) { assert.ok(r.wide.length >= 4 && r.wide.length % 2 === 0 && r.wide.every(w => w >= 0 && w <= R.SIDE), id + ' ' + r.name); if (!r.bare) for (let s = 5; s < r.line.length; s += 20) { const p = r.line.at(s); all++; if (at(p.x, p.z) > 100) on++; } }
  assert.ok(on / all > .7, `${id}: ${on} of ${all} places on a run are white`);
  assert.ok(lit.length >= 20 && lit.length < 300, `${id}: ${lit.length} masts`); for (const m of lit) { if (at(m.x + m.u * 10, m.z + m.v * 10, 1) < 60) beside++; } assert.ok(beside < lit.length * .05, id + ' light on the snow'); assert.ok(R.guns(L.runs).length > 3 && R.classes(L.runs).length > 0, id);
  // people: they go round, keep to the snow, never more in a chair than it has seats, and the resort empties at the end
  let n = 7; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647, crowd = C.createCrowd({ ...L, rnd }), o = {}; crowd.want(1); crowd.fill(1000, 1000); const many = crowd.people.length; assert.ok(many > 500 && many <= C.MOST + 20, `${id}: ${many} people`);
  let t = 1000; const some = crowd.people.filter(p => p.st === 'down').slice(0, 40).map(a => ({ a, seen: new Set() })); let far = 0, off = 0, down = 0;
  for (let k = 0; k < 9000; k++) { t += .1; crowd.step(t, t, true, null); for (const p of some) { const { a } = p; if (!a.st) { p.was = null; continue; } p.seen.add(a.st); crowd.at(a, o); if (p.was && a.st === p.was.st && a.st === 'down') far = Math.max(far, Math.hypot(o.x - p.was.x, o.z - p.was.z)); p.was = { st: a.st, x: o.x, z: o.z }; } }
  assert.ok(far < 2.5, `${id}: a skier moves ${far} m in a tenth of a second`); assert.ok(some.filter(p => p.seen.size === 3).length > 15, id + ': down, into the queue and up again'); assert.ok(Math.abs(crowd.people.length - many) < many * .25, `${id}: ${many} people, then ${crowd.people.length}`);
  const seats = new Map(); for (const p of crowd.people) { crowd.at(p, o); assert.ok(Number.isFinite(o.x + o.z + o.sp), id + ' ' + p.st); if (p.st === 'down') { down++; if (at(o.x, o.z) < 60) off++; } if (p.st === 'ride') { const k = p.at.i + ':' + p.m; seats.set(k, (seats.get(k) || 0) + 1); assert.ok(seats.get(k) <= p.at.seats, id + ' seats'); } }
  assert.ok(down > 100 && off / down < .2, `${id}: ${off} of ${down} skiers off the snow`); assert.ok(crowd.lifts.every(l => l.queue.length < 90), id + ' queues');
  for (let k = 0; k < 34000 && crowd.people.length; k++) { t += .1; crowd.step(t, t, false, null); } assert.equal(crowd.people.length, 0, id + ' empties at night');
  crowd.class(R.classes(L.runs)[0], 5); assert.equal(crowd.people.length, 6); crowd.step(t + 1, t + 1, false, null); for (const p of crowd.people) { crowd.at(p, o); assert.ok(Number.isFinite(o.x)); } crowd.noClass(); assert.equal(crowd.people.length, 0);
}
{ const H = R.hours(R.HOME); assert.equal(C.share(day(2026, 12, 27), '', H), 0); assert.ok(C.share(day(2027, 1, 9), 'day', H) > C.share(day(2027, 1, 12), 'day', H), 'fuller at the weekend'); assert.ok(C.share(day(2027, 1, 9, 12), 'day', H) > C.share(day(2027, 1, 9, 8.6), 'day', H)); }
assert.ok(R.lights(day(2026, 12, 27, 20), R.HOME) && !R.lights(day(2026, 12, 27, 23), R.HOME) && !R.lights(day(2026, 12, 27, 12), R.HOME));
assert.ok(onSkiRun([[0, 0, 20, 1]], 10, 10) && !onSkiRun([[0, 0, 20, 0]], 10, 10) && !onSkiRun([[0, 0, 20, 1]], 30, 10) && !onSkiRun([], 0, 0), 'crops keep off the runs only');

// ---- the glide on a plane of 15 degrees
const plane = deg => (x, z) => -Math.tan(deg * Math.PI / 180) * z, go = (g, s, steer = 0, pedal = 0, soft = 0) => { for (let t = 0; t < s; t += 1 / 60) g.step(1 / 60, steer, pedal, soft); return g; };
for (const kind of ['ski', 'board']) {
  const a = go(R.createGlide(kind, 0, 0, 0, plane(15)), 60), kmh = a.v * 3.6; assert.ok(kmh > 60 && kmh < 100, `${kind} straight down: ${kmh} km/h`);
  assert.ok(Math.abs(a.drop - a.z * Math.tan(15 * Math.PI / 180)) < 1 && a.y === plane(15)(a.x, a.z) && !a.falls, 'stays on the ground');
  const tuck = go(R.createGlide(kind, 0, 0, 0, plane(15)), 60, 0, 1); assert.ok(tuck.v > a.v * 1.25, 'a tuck is faster');
  assert.equal(go(tuck, 12, 0, -1).v, 0, 'the brake stops it on the slope'); assert.equal(go(R.createGlide(kind, 0, 0, 0, plane(1)), 20).v, 0, 'nothing slides on 1 degree');
  const up = go(R.createGlide(kind, 0, 0, Math.PI, plane(15)), 20); assert.ok(up.v === 0 && up.z > -.01, 'never uphill by itself');
  const deep = go(R.createGlide(kind, 0, 0, 0, plane(15)), 60, 0, 0, .3); assert.ok(deep.v < 1, 'deep snow under the trees holds it');
  // a turn held to the left comes round across the hill and the edge holds no more than it can
  const turn = R.createGlide(kind, 0, 0, 0, plane(15)); go(turn, 6); const v = turn.v; go(turn, 1.2, 1); assert.ok(turn.yaw > .15 && turn.lean > .2 && turn.lean < Math.atan(R.GEAR[kind].grip) + .01 && turn.v < v + 2, `${kind} turn ${turn.yaw} ${turn.lean}`);
  const flat = go(R.createGlide(kind, 0, 0, 0, plane(0)), 15, 0, 1); assert.ok(flat.v > 1 && flat.v <= R.GEAR[kind].push + .01, 'pushing along the flat');
}
// over an edge: off the ground, down again, and on a hard landing into the snow
{ const cliff = h => (x, z) => (z < 60 ? -.25 * z : -15 - h - .25 * (z - 60)), g = R.createGlide('ski', 0, 0, 0, cliff(1.5)); let flew = 0; for (let t = 0; t < 30 && g.z < 120; t += 1 / 60) { g.step(1 / 60); if (g.air) flew++; assert.ok(g.y >= cliff(1.5)(g.x, g.z) - 1e-6); } assert.ok(flew > 5 && !g.falls && g.hang > .2, `in the air for ${g.hang} s`);
  const hard = R.createGlide('ski', 0, 0, 0, cliff(14)); for (let t = 0; t < 30 && hard.z < 120 && !hard.falls; t += 1 / 60) hard.step(1 / 60); assert.equal(hard.falls, 1); assert.equal(go(hard, 1).v, 0); go(hard, 6); assert.ok(hard.v > 1, 'up and on again'); }
{ const g = go(R.createGlide('ski', 0, 0, 0, plane(15)), 5); assert.equal(g.bump(0, 0), true); assert.ok(g.fell > 0 && g.v === 0 && g.z === 0); }

globalThis.__koopSea = { tSea: { value: null }, uSea: { value: new Float32Array(20) } };
// ---- bindings through turns, a stop, a jump and a fall, including the first frame after changing clothes
for (const [rig, body] of Object.entries(rigs)) for (const board of [false, true]) {
  const scale = rig === 'woman' ? .91 : rig === 'man' ? 1.09 : 1, rider = personDouble({}, { rig, scale }), fit = createBindings(THREE, board), arg = {};
  const v = (...xyz) => new THREE.Vector3(...xyz), slots = [], gear = {
    put(i, x, y, z, yaw, rx, rz, s) { slots[i] = new THREE.Matrix4().compose(v(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, yaw, rz, 'YXZ')), v(s, s, s)); },
    hide(i, n = 1) { slots.fill(null, i, i + n); },
  };
  const size = body.marks.size, ankle = body.bodyY - body.bones.Body.p[1] + .067 * size, name = board ? 'snowboard' : 'ski';
  rider.acts.start(name, { arg });
  for (const [pitch, lean, tuck, plough, air, down] of [[-.51, 0, 0, 0, 0, 0], [-.22, .83, 1, 0, 0, 0], [-.28, -.8, 1, 0, 0, 0], [-.1, 0, 0, 1, 0, 0], [0, .2, 1, 0, 1, 0], [-.2, -.4, 0, 0, 0, 1]]) {
    rider.obj.rotation.y += .57; rider.obj.position.add(v(.81, -.19, .33));
    const { x, y, z } = rider.obj.position;
    fit.place(Object.assign(arg, { lean, tuck, plough, air, down }), pitch, scale);
    rider.step(1 / 30); fit.draw(gear, 0, 2, 4, x, y, z, rider.obj.rotation.y);
    for (const [i, side] of ['L', 'R'].entries()) {
      const where = rig + ' ' + name + ' ' + side + ' ' + lean, bone = n => rider.joints[n + '.' + side];
      const sole = bone('Foot').localToWorld(v(0, .055 * size, ankle)), deck = slots[board ? 4 : i];
      assert.ok(sole.distanceTo(v(0, board ? .05 : .07, board ? stance[i].z : 0).applyMatrix4(deck)) < .002, where + ' boot');
      const toe = bone('Foot').localToWorld(v(0, 1, 0)).sub(bone('Foot').localToWorld(v()));
      const dir = board ? Math.PI / 2 + stance[i].ry : 0;
      assert.ok(toe.angleTo(v(Math.sin(dir), 0, Math.cos(dir)).transformDirection(deck)) < .01, where + ' toe');
      if (board) assert.ok(!slots[i] && !slots[2 + i], where + ' no poles or skis');
      else assert.ok(bone('Wrist').localToWorld(v(0, .097 * size, -.03 * size)).distanceTo(v().applyMatrix4(slots[2 + i])) < .002, where + ' grip');
    }
  }
  fit.place(arg, 0); fit.draw(gear, 0, 2, 4, 0, 0, 0, 0);
  assert.ok(!slots[2] && !slots[3], 'no poles before a body is ready'); rider.dispose();
}

// An overflow figure in the low-detail batch: board, follow the moving seat without lag,
// yield to a player, then stand on the snow again. The same weight slot is reused each time.
{
  const a = { st: 'wait', slot: -1, h: .6, k: C.LOOK[0] }, me = { x: 0, z: 0 };
  const crowd = { people: [a], at(p, o) { Object.assign(o, { x: 93, z: 2, u: 0, v: 1, sp: 0 }); } };
  const S = { show() {}, G: () => ({}), R: { hide() {} } };
  const chair = { x: 91, y: 13, z: 4, u: 0, v: 1 }, weights = { morphTargetInfluences: [0] };
  let visible = true;
  const skiers = createSkiers({ THREE, S, base: 0, crowd, at: [0, 0], y0: 0, high: () => 2, seat: (_, o) => visible && Object.assign(o, chair) });
  const m = skiers.mesh, step = n => skiers.step(1 + n / 60, 1 / 60, me);
  const check = (sit, xyz) => {
    assert.equal(m.count, 1); m.getMorphAt(0, weights); assert.equal(weights.morphTargetInfluences[0], +sit);
    assert.deepEqual([...m.instanceMatrix.array.slice(12, 15)], xyz);
  };
  step(0); check(false, [93, 2, 2]);
  a.st = 'ride'; step(1); check(true, [91, 13, 4]);
  const p = m.geometry.morphAttributes.position[0], bounds = new THREE.Box3().setFromBufferAttribute(p);
  assert.ok(bounds.min.y < -.32 && bounds.max.y > .78 && bounds.max.y < 1, 'skis below the seat, head above it');
  for (const side of [-1, 1]) {
    const knee = new THREE.Vector3(side * .1, .09, .32);
    let gap = Infinity;
    for (let i = 0; i < p.count; i++) gap = Math.min(gap, knee.distanceTo(new THREE.Vector3().fromBufferAttribute(p, i)));
    assert.ok(gap < .13, 'a bent knee in front of the seat');
  }
  chair.y++; chair.z++; step(2); check(true, [91, 14, 5]);
  visible = false; step(3); assert.equal(m.count, 0, 'no rider without a free chair');
  a.st = 'wait'; step(4); check(false, [93, 2, 2]);
  m.dispose(); m.geometry.dispose(); m.material.dispose();
}

// Exercise the actual indoor callbacks, including alternative rentals
// and the interval while the purse is loading.
async function shop(w, kind) {
  const door = w.P.doors[0], desk = { ticket: [[0, 0]], ski: [[4, 0]], board: [[4, 0]], info: [], back: [[8, 0]] };
  const floor = { desks: desk, group: { position: { x: door.x, z: door.z } } };
  let counters;
  const room = w.G.interact = { run(c) { counters = c.desks; }, floor };
  w.P.goIn(door);
  const at = x => {
    const out = [];
    w.go(door.x + x, door.z);
    counters(floor, x, 0, out);
    return out;
  };
  const before = w.won, pay = w.K.pay;
  w.K.pay = async (cost, valid) => {
    await Promise.resolve();
    return (!valid || valid()) && pay(cost);
  };
  const previous = at(0).find(o => o.icon === '🎫');
  interruptVisitors(w.G.st);
  await previous.run();
  assert.equal(w.won, before, 'a ticket prompt from the previous visit cannot charge on return');
  const ticket = at(0).find(o => o.icon === '🎫');
  const away = ticket.run();
  at(4);
  await away;
  assert.equal(w.won, before, 'leaving the ticket window cancels the sale');
  at(0);
  const exit = ticket.run();
  room.floor = null;
  await exit;
  assert.equal(w.won, before, 'leaving the room cancels the sale');
  room.floor = floor;
  await Promise.all([ticket.run(), ticket.run()]);
  const paid = w.won;
  assert.ok(paid < before);
  await ticket.run();
  assert.equal(w.won, paid, 'an active pass is not sold twice');
  const old = at(4).find(o => o.icon === '🎿');
  const npc = w.G.npc;
  w.G.npc = () => ({ life: { n: { uuid: 'another visitor' } } });
  await old.run();
  assert.equal(w.won, paid, 'an earlier visitor cannot rent equipment for a new character');
  w.G.npc = npc;
  const offers = at(4), first = offers.find(o => o.icon === (kind === 'ski' ? '🎿' : '🏂'));
  const other = offers.find(o => o !== first);
  await Promise.all([first.run(), other.run()]);
  const rented = w.won;
  assert.equal(w.K.kept.gear.k, kind);
  await other.run();
  assert.equal(w.won, rented, 'the second rental cannot replace the first');
  const stale = at(8).find(o => o.icon === '↩️');
  interruptVisitors(w.G.st);
  stale.run();
  assert.equal(w.K.kept.gear?.k, kind, 'an old return cannot remove equipment from another visit');
  const drop = at(8).find(o => o.icon === '↩️'), gear = w.K.kept.gear;
  at(0);
  drop.run();
  assert.equal(w.K.kept.gear, gear, 'return requires a counter');
  at(8);
  w.K.kept.gear = { ...gear };
  drop.run();
  assert.equal(w.K.kept.gear.k, kind, 'an old return cannot clear a new rental');
  w.K.pay = pay;
  delete w.G.interact;
}

// An activity trip can rent and put on equipment in one action, even when the actual
// app pin falls on a roof. The ordinary desk tests below start with a fresh purse.
async function appStart(w, id, bx, bz, kind) {
  const { K, G, P } = w, { st } = G, { kept, pay } = K, before = w.won, pos = w.pos.clone(), yaw = st.yaw;
  K.kept = {};
  K.pay = async (n, valid) => { await Promise.resolve(); return valid() && pay(n); };
  let close = true;
  st.activityTrip = { id: K.place.id, name: id, close: () => close && Math.hypot(w.pos.x - bx, w.pos.z - bz) < 24 };
  w.go(bx, bz);
  const choices = () => w.offers().filter(o => o.quick), gear = kind === 'ski' ? '🎿' : '🏂';
  const pick = icon => choices().find(o => o.icon === icon);
  assert.ok(choices().length, id + ' has an action at the app pin');
  if (!P.slopes) {
    assert.equal(choices().length, 1); await choices()[0].run();
    assert.match(w.said.at(-1), /쉬는 철/); assert.equal(w.won, before);
  } else {
    const { rent, pass } = R.price(id, P.day), quote = pick(gear);
    assert.ok(quote.label.includes(rent.toLocaleString('en-US')));
    assert.ok(pick('🎫').label.includes(pass.toLocaleString('en-US')));
    if (id === R.HOME) {
      close = false; await quote.run(); close = true;
      interruptVisitors(st); await quote.run();
      const away = pick(gear).run(); close = false; await away; close = true;
      G.weather.mode = 'storm'; w.run(1); await choices()[0].run();
      assert.match(w.said.at(-1), /강풍/); G.weather.mode = 'clear';
      w.set(2026, 12, 27, 3).run(1); await choices()[0].run();
      assert.match(w.said.at(-1), /정설|쉽니다/);
      w.set(2026, 12, 27, 13).run(1);
      const clear = P.free; P.free = () => false;
      await pick(gear).run(); assert.match(w.said.at(-1), /눈밭/); P.free = clear;
      assert.equal(w.won, before); assert.ok(!K.kept.gear && !P.ride);
    }
    const first = pick(gear), other = pick(kind === 'ski' ? '🏂' : '🎿');
    await Promise.all([first.run(), other.run()]);
    assert.equal(w.won, before - rent, id + ' one rental, no automatic lift purchase');
    assert.equal(P.glide?.kind, kind); assert.equal(st.costume.id, 'snow-' + kind);
    st.seat(.05); w.run(.05);
    assert.ok(P.slopes.at(w.pos.x, w.pos.z) > .3 && P.free(w.pos.x, w.pos.z), id + ' starts on clear snow');
    const x = w.pos.x + Math.sin(st.yaw) * 2.5, z = w.pos.z + Math.cos(st.yaw) * 2.5;
    assert.ok(P.slopes.at(x, z) > .3 && P.free(x, z), id + ' faces clear snow for the first push');
    assert.ok(Math.hypot(w.pos.x - bx, w.pos.z - bz) < 24, id + ' stays within reach of the app pin');
    assert.equal(choices().length, 0);
    const off = w.offers()[0]; assert.equal(off.icon, '🧦'); off.run(); assert.equal(P.ride, null); assert.equal(st.costume, null);
    assert.ok(pick('🎫'), id + ' can re-equip or buy a pass right where the equipment came off');
    const here = w.pos.clone();
    if (id === R.HOME) {
      // A different rental may have the same name, icon, day and price.
      // Test the single prompt and the real grouped callback independently.
      let menu;
      const interact = G.interact, stale = pick(gear);
      G.interact = { show(_title, _info, rows) { menu = rows; } };
      choices()[0].run(); assert.ok(menu?.length >= 2);
      const wear = menu.find(([text]) => text.includes('신기'));
      assert.ok(wear);
      K.kept.gear = { ...K.kept.gear };
      await stale.run(); await wear[2]();
      assert.ok(!P.glide && !P.ride, 'the old offer cannot bind new gear');
      assert.equal(w.won, before - rent);
      G.interact = interact;
    }
    const ticket = pick('🎫'); await Promise.all([ticket.run(), ticket.run()]);
    assert.equal(K.kept.pass, R.clock(P.day) + R.PASS_HOURS);
    assert.ok(!pick('🎫')); assert.match(pick(gear).label, /신기/);
    await pick(gear).run(); st.seat(.05); w.run(.05);
    assert.equal(P.glide?.kind, kind); assert.equal(w.won, before - rent - pass);
    assert.ok(w.pos.distanceTo(here) < .01, id + ' re-equipping stays put');
    const lift = w.offers()[0]; assert.ok(['🚡', '🚠'].includes(lift.icon), id + ' can board while wearing gear');
    const remove = w.offers().find(o => o.icon === '🧦');
    assert.ok(remove && lift.low < remove.low, 'the lift wins the sorted tap prompt, dismount stays available');
    off.run(); assert.equal(P.glide?.kind, kind, 'stale dismount');
    lift.run(); assert.equal(P.lift?.kind, kind); assert.equal(P.glide, null);
    P.ride.stop(); assert.equal(st.seat, null);
    if (process.env.SHOW) console.log('activity', id, kind, Math.round(Math.hypot(w.pos.x - bx, w.pos.z - bz)), 'm');
  }
  delete st.activityTrip; K.kept = kept; K.pay = pay; w.won = before; st.pos.copy(pos); st.yaw = yaw;
}

// ---- the module: built in season and out of it, light, and put away
const real = { fetch: globalThis.fetch, make: document.createElement, base: document.baseURI }, ctx = new Proxy({}, { get: (t, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : typeof k === 'string' && /^[a-z]/.test(k) ? () => {} : undefined), set: () => true });
globalThis.fetch = async u => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(new URL('../public/data/ski/' + String(u).split('/').pop(), import.meta.url), 'utf8')) }); document.baseURI = 'http://x/'; document.createElement = t => (t === 'canvas' ? { width: 0, height: 0, getContext: () => ctx } : real.make(t));
const [, lat, lon, reach, load] = EAST.find(e => e[0] === 'ski');
for (const at of [[2026, 12, 27, 13], [2026, 7, 15, 13]]) {
  const w = await visit('ski', load, lat, lon, { at: W.xz ? undefined : null }), [bx, bz] = w.K.xz(R.LAT, R.LON), winter = at[1] === 12; w.go(bx + 40, bz + 40).set(...at).run(8);
  assert.ok(w.mesh(), 'built'); const tri = [...w.shown].reduce((n, o) => n + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, 0), mb = [...w.shown].reduce((n, o) => n + Object.values(o.geometry.attributes).reduce((a, b) => a + b.array.byteLength, 0) + (o.geometry.index?.array.byteLength || 0), 0) / 1e6;
  assert.equal(w.shown.size, winter ? 3 : 1, 'the mesh, and in season the people far away and the mist of the guns'); {
    // two passes draw the mesh: the picture all but the plain shadow bodies, the shadow map those bodies and the gear at hand
    const m = w.mesh(), range = m.geometry.drawRange; m.onBeforeRender(); const seen = range.count / 3; assert.ok(range.start === 0 && seen <= 28600, `${seen} triangles in the picture`);
    m.onBeforeShadow(); assert.ok(range.start > 0 && range.count / 3 <= 5000, `${range.count / 3} triangles in the shadow map`); assert.equal(range.start + range.count, m.geometry.index.count);
    m.onBeforeRender(); assert.equal(range.start, 0, 'and back again');
  } assert.ok(tri <= 33000, `${tri} triangles kept`); assert.ok(mb <= 2.6, `${mb} MB`); assert.equal(!!w.P.slopes, winter); assert.ok(SLOTS * BONES <= 220 && FAR <= 240);
  if (winter) { assert.ok(w.P.skiers.slots.filter(Boolean).length > 5, 'people near the base'); assert.ok(w.P.skiers.mesh.count + w.P.skiers.far.length > 0); assert.equal(globalThis.__koopSea.uSea.value[3], -2, 'the ground shows the snow'); }
  if (process.env.SHOW) console.log(at.join(' '), tri, mb.toFixed(2), w.offers().map(o => o.label));
  await appStart(w, R.HOME, bx, bz, 'ski');
  const label = () => w.offers().map(o => o.icon).join('');
  w.go(w.P.spot.board.x + 1, w.P.spot.board.z); assert.ok(label().includes('🎿'), 'the board'); assert.ok(!label().includes('🎫')); { const d = w.P.doors[0]; w.go(d.x + d.nx, d.z + d.nz); assert.ok(label().includes('🚪'), 'the way into the ski house, where passes are sold'); }
  if (winter) {
    // nothing rides without a ticket; a ticket and a board, then up the Red lift and down again
    const l = w.P.lifts.find(l => l.name === '레드'), a = l.line.at(1); w.go(a.x, a.z); w.P.lift1(l); assert.equal(w.P.lift, null); assert.ok(/리프트권이 없습니다/.test(w.said.at(-1)));
    await shop(w, 'board'); w.go(a.x, a.z); assert.equal(w.won, 1e6 - R.price(R.HOME, w.P.day).pass - R.price(R.HOME, w.P.day).rent); w.P.lift1(l); assert.ok(w.P.lift && w.G.st.seat, 'on the chair');
    // The lift also counts slow frames on the host. Give it the same clock as the simulated rider,
    // including the frames spent checking the second passenger before the halfway mark.
    const dt = .05, half = l.length / l.rule.v / 2, now = performance.now, start = performance.now();
    let ticks = 0;
    const step = () => { ticks++; w.G.st.seat?.(dt); w.run(dt); };
    const sit = s => { const end = ticks + Math.ceil(s / dt); while (ticks < end) step(); };
    try {
      performance.now = () => start + ticks * dt * 1000;
      const { held } = await import('../public/online/gear.js');
      step();
      const seat = w.P.lift.gear.seat, me = w.pos.clone(), o = { id: 'dana', first: true, gear: 'chair', arg: { seat }, at: { x: me.x + 1.5, y: me.y, z: me.z + 1, yaw: 0 } };
      assert.ok(held(o), 'taken along'); step(); assert.notEqual(w.P.lift.gear.seat, seat, 'the later one slides over');
      for (let i = 0; i < 40; i++) { step(); Object.assign(o.at, { x: w.pos.x + 1, y: w.pos.y, z: w.pos.z + 1 }); held(o); }
      const d = Math.hypot(o.at.x - w.pos.x, o.at.z - w.pos.z), n = Math.abs(w.P.lift.gear.seat - seat); assert.ok(Math.abs(d - n * .56) < .25 && Math.abs(o.at.y - w.pos.y) < .2, `side by side: ${d} m`); assert.ok(w.P.folk.given({ at: { l }, m: w.P.lift.m, seat }) && w.P.folk.full(l, w.P.lift.m));
      o.at.x += 3000; assert.ok(!held(o), 'no lift there'); w.P.mates.clear();
      while (ticks * dt < half) step();
      assert.ok(Math.abs(w.P.lift.s - l.length / 2) < l.rule.gap + 1, `half way after half the time: ${w.P.lift.s}`);
      sit(half + 4);
    } finally { performance.now = now; }
    await new Promise(r => setTimeout(r, 5)); assert.equal(w.P.lift, null); const top = l.line.at(l.length); assert.ok(Math.hypot(w.pos.x - top.x, w.pos.z - top.z) < 60 && !w.G.streamer.collider.hits(w.pos, .35), 'set down on open ground at the upper station');
    assert.equal(w.P.glide?.kind, 'board', 'the board goes on by itself'); w.G.keys = new Set(['KeyW']); sit(5); assert.ok(w.P.glide.v > 1 && w.P.glide.v <= R.GEAR.board.push + .01, `pushing: ${w.P.glide.v} m/s, falls ${w.P.glide.falls}, far ${w.P.glide.far}`); w.G.keys.clear(); sit(8);
    const act = w.G.st.seat.doing;
    assert.equal(typeof act.arg.poseRide, 'function'); assert.deepEqual(structuredClone(act.gear), act.gear, 'gear stays plain');
    assert.ok(w.G.st.costume.dress({}).gear.over.some(x => x.startsWith('helmet-ski ')));
    const off = w.offers().find(o => o.icon === '🧦'); assert.ok(off, 'the board comes off when it stands'); off.run(); assert.equal(w.P.glide, null); assert.equal(w.G.st.seat, null); assert.equal(w.G.st.costume, null);
    // A change of citizen before the next walk tick must clear the skis
    // without saving the old rider's distance or XP on the new citizen.
    const oldNpc = w.G.npc, oldSave = w.K.kept, xp = w.xp;
    w.P.wear('board'); w.P.glide.far = 31;
    w.G.npc = { life: { n: { uuid: 'next-rider' } } }; w.K.kept = {};
    w.P.ride.stop();
    assert.equal(w.P.glide, null); assert.equal(w.G.st.costume, null);
    assert.deepEqual(w.K.kept, {}); assert.equal(w.xp, xp);
    w.G.npc = oldNpc; w.K.kept = oldSave;
    // a jump on the map while gliding: the ride lets go and does not pull the player back
    const loan = w.G.st.costume = { id: 'another-outfit' };
    w.P.wear('board'); assert.ok(w.P.glide); const far = [w.pos.x + 500, w.pos.z]; w.G.st.pos.x = far[0]; w.G.st.seat?.(.05); assert.equal(w.P.glide, null, 'let go'); assert.equal(w.G.st.pos.x, far[0]); assert.equal(w.G.st.seat, null); w.go(a.x, a.z);
    assert.equal(w.G.st.costume, loan, 'other clothes remain on their owner'); w.G.st.costume = null;
    assert.ok(w.mesh().skeleton.boneMatrices.every(Number.isFinite), 'bones'); assert.equal(R.session(day(2026, 12, 27, 3)), ''); w.set(2026, 12, 27, 3).run(1); w.P.lift1(l); assert.equal(w.P.lift, null, 'no lift at night');
  }
  const farMesh = w.P.skiers?.mesh;
  if (winter) assert.equal(farMesh.morphTexture.image.height, FAR, 'the full instance pool');
  w.go(w.pos.x + 9000, w.pos.z).run(1); assert.equal(w.shown.size, 0, 'put away'); assert.equal(w.G.streamer.collider.extra.length, 0); assert.equal(w.P.slopes, null); assert.ok(!(globalThis.__koopSea.uSea.value[3] < 0), 'the map of the ground is given back'); w.P.dispose();
  if (winter) assert.equal(farMesh.morphTexture, null, 'released on departure');
}
// every other resort: wakes at its own base, sells and rents, carries up its first lift, sets down on open ground, and is put away
for (const id of OTHER) {
  const [, lat, lon, , load] = EAST.find(e => e[0] === 'ski-' + id), d = JSON.parse(fs.readFileSync(new URL(`../public/data/ski/${id}.json`, import.meta.url), 'utf8'));
  const w = await visit('ski-' + id, load, lat, lon, { at: W.xz ? undefined : null }), [bx, bz] = w.K.xz(...d.base); w.go(bx + 30, bz + 30).set(2026, 12, 27, 13).run(8);
  assert.ok(w.mesh() && w.P.slopes, id + ' built'); assert.equal(w.shown.size, 3); for (const d of w.P.doors) { w.go(d.x + d.nx, d.z + d.nz); assert.ok(w.offers().some(o => o.icon === '🚪'), id + ' has a door'); }
  await appStart(w, id, bx, bz, OTHER.indexOf(id) % 2 ? 'ski' : 'board');
  const l = w.P.lifts[w.P.lifts.length - 1], a = l.line.at(1); await shop(w, 'ski'); w.go(a.x, a.z); w.P.lift1(l); assert.ok(w.P.lift, id + ' lift');
  for (let t = 0; t < l.length / l.rule.v + 6; t += .05) { w.G.st.seat?.(.05); w.run(.05); } await new Promise(r => setTimeout(r, 5)); assert.equal(w.P.lift, null, id + ' arrives'); assert.equal(w.P.glide?.kind, 'ski', id + ' skis on at the top');
  assert.ok(w.mesh().skeleton.boneMatrices.every(Number.isFinite), id + ' bones'); for (let k = 0; k < 400; k++) { w.run(.05); assert.ok(w.mesh().skeleton.boneMatrices.every(Number.isFinite), id + ' bones while people get on and off'); } w.G.st.seat = null; w.go(w.pos.x + 9000, w.pos.z).run(1); assert.equal(w.shown.size, 0, id + ' put away'); w.P.dispose();
}
// Yongpyong and Alpensia are neighbours with one map of snow between them: the nearer one is open, and it stays open near the middle
{
  const both = []; for (const key of ['ski', 'ski-alpensia']) { const [, lat, lon, , load] = EAST.find(e => e[0] === key); both.push((await visit(key, load, lat, lon, {})).set(2026, 12, 27, 13)); }
  const [y, a] = both, Y = y.K.xz(R.LAT, R.LON), A = y.K.xz(37.65618, 128.67315), at = (k, s = 8) => { for (let t = 0; t < s; t += .5) for (const w of both) w.go(Y[0] + (A[0] - Y[0]) * k, Y[1] + (A[1] - Y[1]) * k).run(.5); return both.map(w => w.shown.size > 0).join(); };
  assert.equal(at(0), 'true,false', 'at Yongpyong'); assert.equal(at(.55), 'true,false', 'just past the middle'); assert.equal(at(1), 'false,true', 'at Alpensia');
  assert.equal(globalThis.__koopSea.tSea.value.image.width, a.P.slopes.box.n, 'its own snow'); assert.equal(at(.45), 'false,true', 'and back past the middle'); a.P.dispose(); assert.equal(at(.45), 'true,false', 'the other one takes over'); y.P.dispose();
}
globalThis.fetch = real.fetch; document.createElement = real.make;
console.log('visit-east-ski ok:', runs.length, 'runs', lifts.length, 'lifts');
