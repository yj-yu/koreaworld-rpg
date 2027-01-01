// Inside of the city bus (public/traffic-ext/bus-interior.js, bus-cabin.js): the model, walking, free seats and the other passengers.
// Run: node tests/bus-cabin.mjs
import assert from 'node:assert/strict';
import { busInterior, doorLeaf, SEATS, DOORS, HALF, FRONT, BACK, TOP, SIGNS, free, walk, standBy, doorAt, aimSeat, floorAt } from '../public/traffic-ext/bus-interior.js';
import { createCompany, share, STANDS } from '../public/traffic-ext/bus-cabin.js';

// the drawing: finite, inside the body of the bus, and within the limit for rooms
const I = busInterior(), P = I.G.p, tris = I.G.i.length / 3;
assert.ok([...P, ...I.G.n, ...I.glass, ...I.signs.p].every(Number.isFinite), 'no broken corner');
assert.ok(tris < 25000, 'triangles: ' + tris);
assert.ok(P.length / 3 < 65536, '16 bit corners are enough');
for (let i = 0; i < P.length; i += 3) assert.ok(Math.abs(P[i]) < HALF + .08 && P[i + 1] > -.02 && P[i + 1] < TOP + .03 && P[i + 2] > BACK - .15 && P[i + 2] < FRONT + .2, 'inside the body: ' + P.slice(i, i + 3));
assert.ok(I.signs.uv.every(v => v >= 0 && v <= 1) && I.signs.uv.length / 2 === I.signs.p.length / 3 && SIGNS === 1024, 'signs lie on the sheet');
assert.ok(doorLeaf(.4).G.i.length > 0);

// every place next to a seat is reached on foot from the front door, and the rear door too
const seen = new Set(), key = (x, z) => Math.round(x / .05) + ',' + Math.round(z / .05), Q = [[-.75, 4.28]];
assert.ok(free(-.75, 4.28), 'the front door is open floor');
while (Q.length) { const [x, z] = Q.pop(), k = key(x, z); if (seen.has(k)) continue; seen.add(k); for (const [a, b] of [[.05, 0], [-.05, 0], [0, .05], [0, -.05]]) if (free(x + a, z + b)) Q.push([x + a, z + b]); }
const reached = (x, z) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (seen.has(key(x + a * .05, z + b * .05))) return true; return false; };
assert.equal(SEATS.length, 23);
for (const s of SEATS) {
  const at = standBy(s); assert.ok(free(at.x, at.z) && reached(at.x, at.z), 'way to seat ' + s.i);
  // looking at the cushion from there picks a seat within reach, and with the others taken exactly this one
  const eye = { x: at.x, y: floorAt(at.x, at.z) + 1.6, z: at.z }, d = [s.x - eye.x, s.y + .5 - eye.y, s.z - eye.z], l = Math.hypot(...d), look = { x: d[0] / l, y: d[1] / l, z: d[2] / l };
  assert.ok(aimSeat(eye, look)); assert.equal(aimSeat(eye, look, q => q.i !== s.i)?.i, s.i, 'seat ' + s.i + ' can be used'); assert.equal(aimSeat(eye, look, () => true), null);
}
const p = { x: -.75, z: 4.28 }; walk(p, .75, 0); walk(p, 0, -9); assert.ok(p.z < -3.9, 'straight walk to the back: ' + p.z);
walk(p, 0, 3.9); walk(p, -2, 0); assert.equal(doorAt(p.x, p.z)?.id, 'rear', 'and out to the rear door'); assert.ok(Math.abs(p.x) < 1, 'walls hold');

// passengers
assert.ok(share(8) > .85 && share(18) > .85 && share(14) < .6 && share(23.5) < .3 && share(8, true) < share(8));
assert.ok(share(8, true) < share(14, true) && share(18, true) < .6, 'no commute on a day off');
for (let h = 0; h < 24; h += .25) for (const off of [false, true]) assert.ok(share(h, off) >= .05 && share(h, off) <= 1);
const bad = c => { const at = new Map(); for (const q of c.list) if (q.seat) { assert.ok(!at.has(q.seat.i), 'two people on one seat'); at.set(q.seat.i, q); assert.ok(c.taken(q.seat)); } assert.ok(SEATS.filter(s => !c.taken(s)).length >= 2, 'two seats stay free'); };
for (let seed = 1; seed < 40; seed++) {
  const c = createCompany(seed, seed % 2 ? .92 : .45); bad(c);
  const before = new Set(c.list.map(q => q.id)); let left = 0, came = 0;
  for (let stop = 0; stop < 6; stop++) {
    for (let t = 0; t < 12; t += 1 / 30) { c.step(1 / 30, 1, null); if (t % 1 < .04) bad(c); for (const q of c.list) assert.ok(Number.isFinite(q.lx + q.lz + q.ly) && q.went <= 1.15 / 30 + 1e-9); }
    for (let t = 0; t < 25; t += 1 / 30) c.step(1 / 30, 0, null);
    bad(c); assert.ok(c.list.every(q => !q.hidden), 'nobody waits outside a bus that has left');
    assert.ok(c.list.every(q => Math.abs(q.lx) < HALF), 'nobody is outside the walls');
  }
  for (const id of before) if (!c.list.some(q => q.id === id)) left++; came = c.list.filter(q => !before.has(q.id)).length;
  assert.ok(left > 0 && came > 0, `people get on and off: ${left} ${came}`);
  assert.ok(c.list.length <= SEATS.length + STANDS.length + 1);
}
// the seat the player gives up
{ const c = createCompany(5, .3), s = SEATS.find(q => !c.taken(q)); c.give(s, { id: 'x', age: 74 }); assert.ok(c.taken(s)); }
// Somebody old gets on a full bus and stands beside the seated player: nobody takes the player's seat, and the elder sits down when the player gets up.
{ let met = 0;
  for (let seed = 1; seed < 60; seed++) for (const front of [true, false]) {
    const c = createCompany(seed, .92), s = SEATS.find(q => !c.taken(q) && (q.kind === 'priority') === front); if (!s) continue;
    c.hold(s); c.expect({ age: 74, npc: { uuid: 'old' } });
    for (let stop = 0; stop < 4 && !c.beside; stop++) { for (let t = 0; t < 14; t += 1 / 30) c.step(1 / 30, 1, null); for (let t = 0; t < 12; t += 1 / 30) { c.step(1 / 30, 0, null); if (c.beside) break; } }
    assert.ok(!c.taken(s), 'the seat of the player stays theirs'); const q = c.beside; if (!q) continue; met++;
    const at = standBy(s); assert.ok(Math.hypot(q.lx - at.x, q.lz - at.z) < .1 && q.npc.uuid === 'old', 'right beside the seat');
    assert.ok(!SEATS.some(o => o !== s && o.kind === 'priority' && !c.taken(o)), 'no low seat was free');
    c.hold(null); c.settle(q, s); for (let t = 0; t < 3; t += 1 / 30) c.step(1 / 30, 0, null);
    assert.ok(q.mode === 'sit' && q.lx === s.x && q.lz === s.z && c.taken(s) && !c.beside, 'and sits down');
  }
  assert.ok(met > 20, 'it does happen: ' + met); }
console.log(`ok bus-cabin: ${tris} triangles, ${SEATS.length} seats`);
