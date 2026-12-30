// Turn restrictions in the running game outside Seoul: the real road tiles, the real traffic manager, the baked rules.
// Samsan-dong in Ulsan, where OpenStreetMap has many.
//  1. the forbidden turns are on the street graph, no road is left without a way out and the streets still hang together
//  2. cars that turn by themselves make none of them, and did make them without the tiles
//  3. the player's autopilot goes another way round
// Run: node tests/regional-turns-drive.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { regionalCity } from './helpers/regional-city.mjs';
import { PAIR } from '../public/traffic-ext/turn-rules/resolve.js';
import { createAutopilot } from '../public/traffic-ext/autopilot.js';
globalThis.location = { search: '' };
const SECONDS = 240;

const city = await regionalCity(), served = globalThis.fetch, { graph, traffic } = city;
let tiles = false;
globalThis.fetch = async url => !tiles && String(url).includes('regional-turns') ? { ok: false, status: 404 } : served(url);
const settle = () => new Promise(r => setTimeout(r, 100));
// Edge changes of cars in SECONDS of traffic: [all, those in `tb`]. A bus keeps to its route.
function turnsMade(tb) {
  const at = new Map(); let all = 0, bad = 0;
  city.run(SECONDS, () => { for (const a of traffic.agents) {
    if (!a.active || a.isBus || a.pursuit || !a.edge?.kr) { at.delete(a); continue; }
    const was = at.get(a);
    if (was && was[0] !== a.edge && was[1] === a.spawnN && was[0].v === a.edge.u) { all++; if (tb.has(was[0].id * PAIR + a.edge.id)) bad++; }
    at.set(a, [a.edge, a.spawnN]);
  } });
  return [all, bad];
}
const SAMSAN = [(129.3280 - 126.978) * 88237.38064104556, (37.5665 - 35.5375) * 110950]; // Samsan-ro
const roads = () => city.edges().map(e => [e.u, e.v, ...e.pts].join());

await city.go(SAMSAN); await settle();
const plain = roads();
assert.equal([...graph.tb || []].length, 0, 'without the tiles nothing is forbidden');
const freeState = graph.edges.length;
// the same streets with the tiles: go away and come back
await city.go('강릉'); tiles = true; await city.go(SAMSAN); await settle();
assert.deepEqual(roads(), plain, 'the street graph itself is the same');
const tb = new Set(graph.tb), E = graph.edges, out = e => graph.nodes[e.v][3].map(id => E[id]).filter(f => f.v !== e.u && !f.cf), pairs = [...tb].map(k => [E[Math.floor(k / PAIR)], E[k % PAIR]]);
assert.ok(pairs.length > 80 && freeState === E.length, pairs.length + ' forbidden turns');
for (const [e, f] of pairs) { assert.ok(e.kr && f.kr && e.v === f.u, 'a turn at one regional junction'); assert.ok(!out(e).length || out(e).some(g => !tb.has(e.id * PAIR + g.id)), 'a way out is left'); }
// roads reachable from the busiest junction, with and without the rules
const reach = ban => { const seen = new Set(), q = [E.slice(city.seoul.edges).reduce((a, e) => out(e).length > out(a).length && e.c <= 2 ? e : a)]; for (const e of q) for (const f of out(e)) if (!seen.has(f) && !(ban && tb.has(e.id * PAIR + f.id))) { seen.add(f); q.push(f); } return seen.size; };
const [open, held] = [reach(false), reach(true)];
assert.ok(held > open * .99, `${held} of ${open} roads can still be reached`);
console.log(`[PASS] 1. ${pairs.length} forbidden turns, every road keeps a way out, ${held} of ${open} roads reachable`);

city.run(15); // cars at the junction when the rules came in finish the turn they had begun
const [all, bad] = turnsMade(tb);
graph.tb = new Set();
const [all0, bad0] = turnsMade(tb);
graph.tb = tb;
assert.ok(all > 300 && all0 > 300, 'cars moved: ' + [all, all0]);
assert.ok(bad0 > 0, 'without the rules cars do make these turns');
assert.equal(bad, 0, `${bad} forbidden turns in ${all}`);
console.log(`[PASS] 2. ${all} turns by cars, none forbidden (${bad0} of ${all0} without the rules)`);

// The real route search of the autopilot on this graph. Start on the arriving road of a forbidden left or right turn, go to
// the far end of the road it leads to.
const car = { pos: new THREE.Vector3(), yaw: 0, speed: 0, id: 'sedan', vid: 'sedan' };
const cum = (e, s) => { let i = 0; while (i + 2 < e.cumLen.length && e.cumLen[i + 1] < s) i++; const t = (s - e.cumLen[i]) / (e.cumLen[i + 1] - e.cumLen[i]), P = e.pts; return [P[2 * i] + (P[2 * i + 2] - P[2 * i]) * t, P[2 * i + 1] + (P[2 * i + 3] - P[2 * i + 1]) * t]; };
const AP = createAutopilot({
  st: { mode: 'drive', car }, edges: E, nodes: graph.nodes, lights: graph.lights, tb: () => graph.tb, toast() {}, ways: () => [], spec: () => ({ length: 4.6, width: 1.9 }),
  edgesNear: (x, z, f, r = 1) => { for (const e of city.edges()) if (Math.abs(e.mx - x) < 250 * (r + 1) && Math.abs(e.mz - z) < 250 * (r + 1)) f(e.id); },
  laneCount: () => 1, laneOff: () => 1.6, sample: (e, m, o) => { [o[0], o[1]] = cum(e, Math.min(e.L, Math.max(0, m[0]))); o[2] = e.dx0; o[3] = e.dz0; }, hit: () => false, road: () => true,
});
const routed = (e, f, set) => {
  graph.tb = set;
  const [x, z] = cum(e, e.L * .5), [gx, gz] = cum(f, f.L * .8);
  car.pos.set(x, 0, z); car.yaw = Math.atan2(-e.dx1, -e.dz1);
  const ok = AP.set(true, gx, gz), path = AP.AP.path.slice(), reached = AP.AP.reach; AP.set(false); graph.tb = tb;
  return ok && reached && path[0] === e ? path : null;
};
const uses = path => path.some((e, i) => i && tb.has(path[i - 1].id * PAIR + e.id));
let round = 0, example;
for (const [e, f] of pairs) {
  if (f.v === e.u || e.c > 3 || f.c > 3 || e.L < 40 || f.L < 40) continue;
  const free = routed(e, f, new Set()); if (!free || !uses(free)) continue;
  const path = routed(e, f, tb); if (!path) continue;
  assert.ok(!uses(path), 'the route makes a forbidden turn');
  round++; example ||= [free.length, path.length];
}
assert.ok(round >= 3, round + ' routes compared');
console.log(`[PASS] 3. ${round} routes that turned against a rule now go round (the first: ${example[0]} roads, now ${example[1]})`);

const own = city.seoul.edges;
await city.go([0, 0]); await settle();
assert.ok([...graph.tb].every(k => Math.floor(k / PAIR) < own), 'back in Seoul no regional rule is left');
console.log('[PASS] 4. back in Seoul no regional rule is left');
city.close();
process.exit(0);
