// Two cars that turn round at the same junction from opposite sides must not wait for each other's place for ever.
// (서울대입구: a pair stood nose to nose for five minutes and blocked the junction.) node tests/traffic-uturn-standoff.mjs
import assert from 'node:assert/strict';
globalThis.window = globalThis;
globalThis.document = { baseURI: 'http://x/', head: { appendChild() {} }, body: { appendChild() {} }, createElement: () => ({ style: {}, append() {}, appendChild() {}, setAttribute() {} }), querySelector: () => null };
globalThis.addEventListener = () => {};
globalThis.fetch = () => Promise.reject(new Error('offline'));
globalThis.__utP = 1; // every car that can turn round tries to
const { createStreetTraffic } = await import('../public/carjack/street-traffic.js');

// A divided road along z. A1 (north, x -5) ends at the junction, A2 goes on. B1 (south, x 5) ends beside it, B2 goes on.
const edge = (id, u, v, x, z0, z1, el) => { const d = Math.sign(z1 - z0); return { id, u, v, c: 1, w: 11, el, ea: 1, sr: 16, sep: 10, L: Math.abs(z1 - z0), pts: [x, z0, x, z1], cumLen: [0, Math.abs(z1 - z0)], dx0: 0, dz0: d, dx1: 0, dz1: d, mx: x, mz: (z0 + z1) / 2 }; };
const A1 = edge(0, 0, 1, -5, -200, 0, 0), A2 = edge(1, 1, 2, -5, 0, 200, -1), B1 = edge(2, 3, 4, 5, 200, -2, 0), B2 = edge(3, 4, 5, 5, -2, -200, -1);
const edges = [A1, A2, B1, B2], nodes = [[-5, -200, 0, [0]], [-5, 0, 0, [1]], [-5, 200, 0, []], [5, 200, 0, [2]], [5, -2, 0, [3]], [5, -200, 0, []]];
const next = new Map([[A1, A2], [B1, B2]]), DT = 1 / 30;

function world(cars, veh = 2.25) {
  const agents = cars.map(([e, s, o], i) => { const m = new Float64Array(14); m[0] = s; m[1] = 6; return { order: i, slot: i, kind: 'sedan', active: true, spawnN: 1, edge: e, nf: null, nx: null, lane: 0, lo: 0, len: 4.6, wid: 1.9, maxSpeed: 12, turn: 0, sig: 0, motion: m, ease: 999, honkCd: 0, blockT: 0, _who: -1, ...o }; });
  globalThis.__game = { manifest: { places: [] }, st: { mode: 'walk', pos: { x: 40, y: 0, z: 0 }, yaw: 0 }, traffic: { agents, graph: { edges, nodes, lights: [[0, 0]] }, vehOf: () => veh } };
  const street = createStreetTraffic(), log = { turned: new Set(), left: [] };
  const pose = a => { const m = a.motion, e = a.edge; m[4] = e.pts[0] + e.dx0 * m[0]; m[6] = e.pts[1] + e.dz0 * m[0]; m[7] = e.dx0; m[8] = e.dz0; };
  agents.forEach(pose);
  return { agents, street, log, run(secs) {
    for (let k = 0; k < secs * 30; k++) {
      for (const a of agents) {
        const m = a.motion, e = a.edge;
        if (a.nf !== e) { a.nf = e; a.nx = next.get(e) || null; }
        if (a.yard) { a.yard.drive(a, m, DT); if (a.edge !== e) { log.turned.add(a.order); log.left.push([a.order, k / 30]); } continue; } // as in src/traffic: the turn drives the car (traffic-ext/turn-round.js)
        if (m[2] > 0) { m[2] = Math.max(0, m[2] - DT); continue; } // stands, as in src/traffic
        if (a.parked) { m[1] = 0; continue; }
        m[1] = Math.min(6, m[1] + 2 * DT); m[0] += m[1] * DT;
        if (m[0] >= e.L) { const n = next.get(e); if (!n) { a.active = false; continue; } a.edge = n; m[0] -= e.L; a.nf = a.nx = null; log.left.push([a.order, k / 30]); }
        pose(a);
      }
      const was = agents.map(a => a.edge);
      street.update(DT);
      agents.forEach((a, i) => { if (a.edge !== was[i]) { log.turned.add(i); log.left.push([i, k / 30]); } });
    }
    return log;
  } };
}

// alone: turns round
{ const w = world([[A1, 150]]), r = w.run(40); assert.deepEqual([...r.turned], [0], 'a car alone turns round'); }
// from both sides at once: at least one gets round, and the junction is empty again well within one signal cycle
for (const gap of [0, 6, 14, 25]) {
  const w = world([[A1, 160], [B1, 162 - gap]]), r = w.run(40);
  assert.equal(new Set(r.left.map(q => q[0])).size, 2, `gap ${gap}: both cars leave the junction ${JSON.stringify(r.left)}`);
  if (gap < 20) assert.ok(r.turned.size >= 1, `gap ${gap}: one of them turns round`);
}
// a queue behind the opposite stop line is not oncoming traffic, and the arrow may be over once the car is in the junction
{ const w = world([[A1, 150], [B1, 183, { parked: 1, isBus: 1 }], [B1, 176, { parked: 1, isBus: 1 }]], 3), r = w.run(40); assert.ok(r.turned.has(0), 'turns round before a waiting queue'); }
// a car standing in the way for good: give up and drive on
{ const w = world([[A1, 150], [B2, 1, { parked: 1, isBus: 1 }]]), r = w.run(40); assert.ok(!r.turned.has(0) && r.left.some(q => q[0] === 0), 'drives on when there is no room'); }
console.log('[PASS] traffic-uturn-standoff');
