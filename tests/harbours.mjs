// Passenger harbours (public/harbours): the timetable and the ways out, the quay a ship lies at, walking from the land to the ship's door,
// the car ferry booths' texts and the Han river piers. The ways out are checked against the drawn sea by scripts/bake-harbours.mjs --check.
// Run: node tests/harbours.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { buildHouse, houseSolids, pierHouse } from '../public/hanriver/pier-houses.js';
import fs from 'node:fs';
import path from 'node:path';
import { hanGround } from '../scripts/lib/han-ground.mjs';
import { PORTS, LINES } from '../public/harbours/ports.js';
import { LANES } from '../public/harbours/lanes.js';
import { lines, stateAt, poseAt, STAY, OUT, IN, hhmm } from '../public/harbours/service.js';
import { plan, solids, build, boardMesh, places, world, inside, gatePass, SIZE } from '../public/harbours/quay.js';
import { link, links, onward, pierSolids, bridgeSolids, BUS_FARE, fareSpot } from '../public/harbours/river.js';
import { SHAPES, createSolids } from '../public/traffic-ext/moving-solids.js';
const { hypot, sin, cos, atan2, abs, PI, max } = Math, wrap = a => abs(atan2(sin(a), cos(a)));
const DOOR = { ferry: SHAPES.coastalFerry.doors[0], cruise: SHAPES.cruiseShip?.doors?.[0] ?? { x: 20.7, z: 50, y: 6.6, w: 2.4 } };

// 1. data: every harbour is on one line, has a way out, and a berth of port-boats.bin unless it is the cruise ship's
const b = fs.readFileSync('public/data/port-boats.bin'), ferries = []; for (let i = 0, n = b.readUInt32LE(8); i < n; i++) { const o = 12 + i * 10; if (b[o + 9]) ferries.push([b.readInt32LE(o) / 10, b.readInt32LE(o + 4) / 10]); }
assert.deepEqual(LINES.flatMap(l => [l.a, l.b]).sort(), Object.keys(PORTS).sort());
assert.equal(lines.length, LINES.length, 'every line has both ways out');
for (const [id, p] of Object.entries(PORTS)) { assert.ok(LANES[id], id); if (!p.ship) assert.ok(ferries.some(q => hypot(q[0] - p.at[0], q[1] - p.at[1]) < 1), `${id}: a ferry berth`); }
for (const l of LINES) assert.equal(PORTS[l.a].ship, PORTS[l.b].ship, `${l.id}: the same ship at both ends`);
console.log(`[PASS] 1. ${Object.keys(PORTS).length} harbours, ${LINES.length} lines`);

// 2. timetable: a cycle is quay, out, in; the ship moves without jumps, turns no faster than it can, and is back at the same berth
for (const l of lines) {
  const s0 = l.shift + 5 * l.P;
  assert.equal(stateAt(l, s0 + 1).stage, 'quay'); assert.ok(!stateAt(l, s0 + 1).open && stateAt(l, s0 + OUT + 1).open && !stateAt(l, s0 + STAY - IN + 1).open);
  assert.equal(stateAt(l, s0 + STAY + 1).stage, 'out'); assert.equal(stateAt(l, s0 + STAY + l.T + 1).stage, 'in'); assert.equal(stateAt(l, s0 + l.P + 1).n, stateAt(l, s0 + 1).n + 1);
  const big = l.ship === 'cruise';
  for (const e of [0, 1]) {
    let q = null; const at = PORTS[e ? l.b : l.a].at;
    for (let u = 0.01; u <= l.P + 1; u += 0.5) {
      const st = stateAt(l, s0 + u), p = poseAt(l, e, st);
      if (q && st.stage === q.stage) { const d = hypot(p.x - q.x, p.z - q.z), t = wrap(p.yaw - q.yaw); assert.ok(d < 14.5 * 0.5, `${l.id}${e}: ${d} m at ${u}`); assert.ok(t < (big ? 0.035 : 0.12), `${l.id}${e}: turns ${t} at ${u}`); }
      if (st.stage === 'quay') assert.ok(hypot(p.x - at[0], p.z - at[1]) < 0.2);
      q = { ...p, stage: st.stage };
    }
  }
}
assert.equal(hhmm(0), '09:00');
console.log('[PASS] 2. timetable and movement');

// 3. quays: for both ships, both headings, low and high land, a walk from the land over ramp, deck and gangway to the ship's door
const RISE = 0.45; let walks = 0;
for (const ship of ['ferry', 'cruise']) for (const flip of [0, PI]) for (const land of [0.6, 2.6, 5.4]) for (const yaw of [0.4, -2]) {
  const at = [1000, 2000], q0 = { x: at[0], z: at[1], s: sin(yaw), c: cos(yaw) }, shore = SIZE[ship].edge + 9;
  const H = (X, Z) => (inside(q0, X, Z)[0] > shore ? land : 0), C = (X, Z) => (inside(q0, X, Z)[0] > shore ? 0 : 3), door = DOOR[ship];
  const p = plan({ at, f: yaw + flip, yaw, door, ship }, H, C), tag = `${ship} ${land} ${flip ? 'turned' : ''}`; assert.ok(p && p.ramp, tag);
  // the end of the gangway is at the door of the ship as it lies there
  const s = sin(yaw + flip), c = cos(yaw + flip), side = flip ? -1 : 1, D = [at[0] + s * door.z + c * door.x * side, at[1] + c * door.z - s * door.x * side], E = world(p, p.gang.x0, p.gang.z);
  assert.ok(hypot(D[0] - E[0], D[1] - E[1]) < 0.01, `${tag}: door ${D} gangway ${E}`); assert.equal(p.gang.y0, door.y);
  assert.ok(p.hall.x1 < p.back - 2 && p.hall.x0 > p.gang.x1 && abs(p.hall.z0) < p.half && abs(p.hall.z1) < p.half, `${tag}: hall on the deck`);
  const S = createSolids(), B = solids(p), put = (list, X, Z) => { if (list.length) { const o = S.add(list); S.move(o, p.x, 0, p.z, X, Z); return o; } };
  put(B.main, p.s, p.c); put(B.cross, p.c, -p.s); const gang = put(B.gang, p.c, -p.s), gate = put(B.gate, p.s, p.c), out = {};
  const zm = (p.hall.z0 + p.hall.z1) / 2, ends = p.hall.z0 < 0 ? p.hall.z1 + 2 : p.hall.z0 - 2;
  const walk = way => { // along the points; the foot steps up at most RISE, walls push back
    let [x, z] = way[0], y = max(H(...world(p, x, z)), S.top(...world(p, x, z), p.y + 0.5) ?? -99);
    for (const [tx, tz] of way.slice(1)) for (let k = 0; k < 4000 && hypot(tx - x, tz - z) > 0.08; k++) {
      const d = hypot(tx - x, tz - z), P = { x: 0, z: 0 }; [P.x, P.z] = world(p, x + (tx - x) / d * 0.06, z + (tz - z) / d * 0.06);
      S.push(P, 0.3, y + RISE, y + RISE, out); [x, z] = inside(p, P.x, P.z); const f = max(H(P.x, P.z), S.top(P.x, P.z, y + RISE) ?? -99); if (f < y - 1.2) return { x, z, y: f, fell: true }; y = f;
      if (k > 3900) return { x, z, y };
    }
    return { x, z, y };
  };
  const way = [[p.back + p.ramp.run + 2, p.ramp.z], [p.back - 1.5, p.ramp.z], [p.back - 1.2, ends], [p.gang.x1 + 2.4, ends], [p.gang.x1 + 2.4, p.gang.z], [p.gang.x0 + 0.5, p.gang.z]];
  const shut = walk(way); assert.ok(!shut.fell && shut.x > p.gang.x1, `${tag}: a shut gate stops at ${JSON.stringify(shut)}`);
  gate.on = false; const r = walk(way); assert.ok(!r.fell && abs(r.x - p.gang.x0 - 0.5) < 0.2 && abs(r.y - door.y) < 0.4, `${tag}: aboard ${JSON.stringify(r)}`); walks++;
  const t = places(p).counter, w = walk([[p.hall.x0 - 0.6, zm], [p.hall.x0 + (p.big ? 9 : 4.9), zm], [p.hall.x0 + (p.big ? 9 : 4.9), t[2]], [t[0], t[2]]]); assert.ok(!w.fell && hypot(w.x - t[0], w.z - t[2]) < 2, `${tag}: counter ${JSON.stringify(w)}`);
  const G = build(p), n = G.G.i.length / 3; assert.ok(n < 9000, `${tag}: ${n} triangles`); for (const v of G.G.p) assert.ok(Number.isFinite(v)); assert.equal(boardMesh(G.board).ix.length, 24);
}
assert.equal(plan({ at: [0, 0], f: 0, yaw: 0, door: DOOR.ferry }, () => 0, () => 3), null, 'no quay without a shore');
console.log(`[PASS] 3. ${walks} quays walked from the land to the ship`);

// Returning passengers have no onward ticket. Exercise the moving gate at the
// actual berths and headings, with level dry terrain to isolate gate contact.
let exits = 0;
for (const line of lines) for (const e of [0, 1]) {
  const id = e ? line.b : line.a, { at, ship = 'ferry' } = PORTS[id];
  const w = line.ways[e], away = w.at(w.T * 0.02 + 6);
  const yaw = [w.f, w.f + PI].find(a => (away.x - at[0]) * cos(a) - (away.z - at[1]) * sin(a) < 0);
  const p = plan({ at, ship, yaw, f: w.f, door: DOOR[ship] }, () => 2, () => 0);
  const S = createSolids(), gate = S.add(solids(p).gate), g = p.gang;
  S.move(gate, p.x, 0, p.z, p.s, p.c);
  for (const step of [0.01, 1 / 60, 0.06, 0.15]) {
    let x = -1;
    const move = (dx, open, paid) => {
      gate.on = !gatePass(open, paid, gate.on, x);
      const [X, Z] = world(p, g.x1 + x + dx, g.z), player = { x: X, z: Z };
      S.push(player, 0.3, p.y + RISE, p.y + RISE, {});
      x = inside(p, player.x, player.z)[0] - g.x1;
    };
    for (let i = 0; i < 3 / step && x < 1; i++) {
      const last = x;
      move(step, true, false);
      assert.ok(abs(x - last - step) < 1e-7, `${id} exit interrupted at ${last} with step ${step}`);
    }
    assert.ok(x >= 1 && gate.on, `${id} closes behind passenger`);
    for (let i = 0; i < 2 / step; i++) move(-step, true, false);
    assert.ok(x > 0.25, `${id} return trip needs a ticket`);
    for (let i = 0; i < 2 / step; i++) move(-step, false, true);
    assert.ok(x > 0.25, `${id} no late boarding`);
    for (let i = 0; i < 2 / step; i++) move(-step, true, true);
    assert.ok(x < 0, `${id} paid boarding`);
    exits++;
  }
}
console.log(`[PASS] ${exits} gate crossings including slow disembarkation`);

// 4. Han river piers: the bridge starts on the pontoon's edge, reaches the shore, and goes on down to the ground where the bank is lower
const W = JSON.parse(fs.readFileSync('public/data/hangang-water.json', 'utf8')), key = Object.keys(W).find(k => Array.isArray(W[k]) && W[k][0]?.shore !== undefined), piers = W[key] ?? []; assert.ok(piers.length >= 7, 'piers of hangang-water.json');
for (const q of piers) {
  const l = link(q, 17, 6, 1); if (!l) continue; assert.ok(abs(abs(l.es) - 17) < 1e-6 || abs(abs(l.et) - 6) < 1e-6, 'bridge at the edge'); assert.ok(hypot(l.x + l.fx * l.L - q.shore[0], l.z + l.fz * l.L - q.shore[1]) < 0.01);
  assert.equal(onward(l, () => l.y1), null); const on = onward(l, () => l.y1 - 1.5); assert.ok(on && on.k >= 0 && on.k <= 30);
  for (const side of [1, -1]) for (const g of [null, { s: 6, t: side * 6, w: 2.4 }]) for (const list of Object.values({ ...pierSolids({ a: 17, b: 6, side, l: [l], g }), bridge: bridgeSolids(l) })) if (Array.isArray(list)) for (const r of list) { assert.ok(r.top >= r.low && r.pts.length === 4); for (const v of r.pts.flat()) assert.ok(Number.isFinite(v)); }
}
// 5. every bridge of the map: a walk from the land to the pontoon and back, on a floor that lies over the ground, gentle or a stair
const { ground } = hanGround(path.resolve('.')); let bridges = 0, high = 0;
for (const q of piers) {
  assert.ok(q.ways?.length, q.name); const top = W.waterY + 0.75, a = q.hl + 2.5, b = q.hw + 2.5, L = links(q, a, b, top); assert.equal(L.length, q.ways.length);
  for (const l of L) {
    const S = createSolids(), put = (o, ...at) => S.move(S.add(o), ...at); put(pierSolids({ a, b, side: 1, l: L, g: null }).main, ...[q.c[0], top, q.c[1], ...q.u]); put(bridgeSolids({ ...l, q: l.q.map(([d, y]) => [d, y - top]) }), l.x, top, l.z, l.fx, l.fz);
    const at = d => [l.x + l.fx * d, l.z + l.fz * d], deep = -1.2, out = {}; assert.ok(abs(l.q.at(-1)[0] - l.L) < 0.1 && abs(l.q[0][1] - top - 0.05) < 1e-6, q.name + ': ends');
    for (let d = 0.5; d < l.L - 0.5; d += 0.5) { const k = l.q.findIndex(v => v[0] >= d), [d0, y0] = l.q[k - 1], [d1, y1] = l.q[k], y = y0 + (y1 - y0) * (d - d0) / (d1 - d0); assert.ok(y > ground(...at(d)) - 0.02, `${q.name}: in the ground ${d} m from the pontoon`); high = max(high, (y1 - y0) / (d1 - d0)); }
    for (const [from, to] of [[l.L + 1.5, deep], [deep, l.L + 1.5]]) {
      let d = from, y = max(ground(...at(d)), S.top(...at(d), 99) ?? -99); for (let k = 0; k < 3000 && abs(to - d) > 0.07; k++) { const P = {}; [P.x, P.z] = at(d + Math.sign(to - d) * 0.06); S.push(P, 0.3, y + RISE, y + RISE, out); d = (P.x - l.x) * l.fx + (P.z - l.z) * l.fz; const f = max(ground(P.x, P.z), S.top(P.x, P.z, y + RISE) ?? -99); assert.ok(f > y - 0.6, `${q.name}: a fall at ${d}`); y = f; }
      assert.ok(abs(d - to) < 0.1, `${q.name}: stopped ${d} m from the pontoon`);
    }
    bridges++;
  }
}
console.log(`[PASS] 5. ${bridges} link bridges walked both ways, steepest stair ${(high * 100).toFixed(0)}%`);
console.log(`[PASS] 4. ${piers.length} Han river piers`);
// 6. the buildings of the river bus piers: storeys as published, inside the pontoon with a way round, solid, reached from every bridge, no map block left in them
{
  const low = []; let n = 0; for (const q of piers) {
    const a = q.hl + 2.5, b = q.hw + 2.5, h = pierHouse(q, b); if (q.kind !== 'bus') { assert.equal(h, null); continue; } n++; if (h.floors === 1) low.push(/한강버스 (.+)선착장/.exec(q.name)[1]); else assert.equal(h.floors, 3);
    assert.ok(h.a + 1.5 < a && h.z - h.w > -b + 1.9 && h.z + h.w + 1.3 < b - 0.8, q.name + ': on the pontoon');
    const G = buildHouse(h); assert.ok(G.i.length / 3 < 3400 && G.p.every(Number.isFinite)); for (let i = 0; i < G.p.length; i += 3) assert.ok(abs(G.p[i]) < a && G.p[i + 1] >= 0 && G.p[i + 2] > -b && G.p[i + 2] < b, q.name + ': over the edge');
    const side = -Math.sign(-(q.shore[0] - q.c[0]) * q.u[1] + (q.shore[1] - q.c[1]) * q.u[0]), top = W.waterY + 0.75, L = links(q, a, b, top), S = createSolids(), out = {}, at = (x, z) => [q.c[0] + (q.u[0] * x - q.u[1] * z) * side, q.c[1] + (q.u[1] * x + q.u[0] * z) * side];
    S.move(S.add(pierSolids({ a, b, side, l: L, g: null }).main), q.c[0], top, q.c[1], ...q.u); S.move(S.add(houseSolids(h)), q.c[0], top, q.c[1], q.u[0] * side, q.u[1] * side);
    assert.ok(abs(S.top(...at(5, h.z), 99) - top - h.top) < 0.01, q.name + ': roof'); const P = {}; [P.x, P.z] = at(5, h.z + h.w - 0.05); assert.ok(S.push(P, 0.3, top + 0.4, top + 0.4, out), q.name + ': wall');
    // from the head of each bridge along the land side, round the end and to the river's edge
    for (const l of L) { const x0 = l.es * side, z0 = l.et * side, land = (h.z - h.w - b) / 2; let [x, z] = [x0 + (abs(abs(l.es) - a) < 0.01 ? -Math.sign(x0) * 1 : 0), abs(abs(l.et) - b) < 0.01 ? -b + 0.8 : z0];
      for (const [tx, tz] of [[x, land], [h.a + 1.4, land], [h.a + 1.4, b - 0.7], [0, b - 0.7]]) { for (let k = 0; k < 2000 && hypot(tx - x, tz - z) > 0.1; k++) { const d = hypot(tx - x, tz - z), V = {}; [V.x, V.z] = at(x + (tx - x) / d * 0.08, z + (tz - z) / d * 0.08); S.push(V, 0.3, top + 0.4, top + 0.4, out); const X = V.x - q.c[0], Z = V.z - q.c[1]; [x, z] = [(X * q.u[0] + Z * q.u[1]) * side, (Z * q.u[0] - X * q.u[1]) * side]; } assert.ok(hypot(tx - x, tz - z) < 0.2, `${q.name}: stuck at ${x.toFixed(1)}, ${z.toFixed(1)}`); } }
  }
  // the fares: asked for on the pontoon, clear of the building
  assert.deepEqual(BUS_FARE, { adult: 3000, youth: 1800, child: 1100 });
  for (const q of piers.filter(p => p.kind === 'bus')) { const a = q.hl + 2.5, b = q.hw + 2.5, l = links(q, a, b, W.waterY + 0.75)[0], [side, , ahead] = fareSpot(l, a, b), h = pierHouse(q, b); assert.ok(abs(side) < b - 0.4 && abs(ahead) < a - 0.4 && hypot(ahead - l.es, -side - l.et) < 1.6, q.name + ': fare spot'); const r = -Math.sign(-(q.shore[0] - q.c[0]) * q.u[1] + (q.shore[1] - q.c[1]) * q.u[0]), x = ahead * r, z = -side * r; assert.ok(abs(x) > h.a + 0.3 || abs(z - h.z) > h.w + 0.3, q.name + ': fare spot in the wall'); }
  assert.deepEqual(low.sort(), ['마곡', '서울숲', '옥수'].sort()); execFileSync(process.execPath, ['scripts/hide-pier-buildings.mjs', '--check']); console.log(`[PASS] 6. ${n} buildings of the river bus piers`);
}
