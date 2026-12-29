// Turn restrictions outside Seoul, the parts without the game: reading OSM relations, the tile format, finding the turn a rule
// means on a street graph, the checks that no rule closes a road, and the loader around the player.
// Run: node tests/regional-turns-core.mjs
import assert from 'node:assert/strict';
import { readTurns, turnBetween } from '../scripts/lib/regional-turns/parse.mjs';
import { encodeTurns, decodeTurns, headingOf, tileOf } from '../public/traffic-ext/turn-rules/codec.js';
import { resolveTurns } from '../public/traffic-ext/turn-rules/resolve.js';
import { createTurnRules, chooseAgain } from '../public/traffic-ext/turn-rules/packs.js';
import { buildRoadGraph, turnOf } from '../src/traffic/road-graph.js';

// x east, z south. A car heading north has heading (0, -1).
const N = headingOf(0, -1), E = headingOf(1, 0), S = headingOf(0, 1), W = headingOf(-1, 0), id = (x, z) => ({ lon: x, lat: z }), flat = (lon, lat) => [lon, lat];
assert.ok(turnBetween([0, -1], [1, 0]) > 0, 'north to east is a right turn');
assert.ok(turnBetween([0, -1], [-1, 0]) < 0, 'north to west is a left turn');

// 1. A crossing at (0, 0): way 1 comes from the south, 2 goes on north, 3 east, 4 west (one way, towards the crossing)
const way = (n, pts, tags = {}) => ({ type: 'way', id: n, tags: { highway: 'secondary', ...tags }, geometry: pts.map(p => id(...p)) });
const ways = [way(1, [[0, 100], [0, 0]]), way(2, [[0, 0], [0, -100]]), way(3, [[0, 0], [100, 0]]), way(4, [[-100, 0], [0, 0]], { oneway: 'yes' })];
const rel = (n, restriction, from, to, more = {}, via = { type: 'node', ref: 9, role: 'via', lon: 0, lat: 0 }) =>
  ({ type: 'relation', id: n, tags: { type: 'restriction', restriction, ...more }, members: [{ type: 'way', ref: from, role: 'from' }, { type: 'way', ref: to, role: 'to' }, via] });
const read = (...r) => { const o = readTurns([...ways, ...r], flat); return { ...o, turns: o.rules.map(q => [q.in, q.out]) }; };
assert.deepEqual(read(rel(1, 'no_right_turn', 1, 3)).turns, [[N, E]]);
assert.deepEqual(read(rel(1, 'no_u_turn', 1, 1)).turns, [[N, S]]);
assert.deepEqual(read(rel(1, 'only_straight_on', 1, 2)).turns, [[N, S], [N, E]], 'everything but straight on, and not the one way street that comes in');
assert.deepEqual(read(rel(1, 'no_left_turn', 1, 3)).skipped, { 'ways do not make the turn': 1 }, 'the way named is on the right');
assert.deepEqual(read(rel(1, 'no_right_turn', 1, 3, { hour_on: '07:00' }), rel(2, 'no_right_turn', 1, 3, { except: 'motorcar' })).skipped, { 'by hour or vehicle': 2 });
assert.deepEqual(read(rel(1, 'no_right_turn', 1, 3, { except: 'bus' })).turns, [[N, E]], 'cars are held, a bus is not a car');
assert.deepEqual(read(rel(1, 'no_u_turn', 1, 1, {}, { type: 'way', ref: 3, role: 'via' })).skipped, { 'through a way': 1 });
assert.deepEqual(read(rel(1, 'no_right_turn', 1, 77)).skipped, { 'member missing or no street': 1 });
assert.equal(read(rel(1, 'no_right_turn', 1, 3), rel(1, 'no_right_turn', 1, 3)).used, 1, 'a relation in two boxes counts once');
console.log('[PASS] 1. OSM relations become forbidden movements, anything unclear is left out and counted');

// 2. Tiles
const rules = [{ x: -15999.75, z: 31999.5, in: N, out: W }, { x: -1, z: 16000, in: 255, out: 0 }];
assert.deepEqual(rules.map(r => tileOf(r.x, r.z)), ['-1_1', '-1_1']);
const bytes = encodeTurns('-1_1', [...rules, rules[0]]);
assert.equal(bytes.length, 4 + 12, 'a repeated rule is written once');
assert.deepEqual(decodeTurns('-1_1', bytes), rules);
assert.throws(() => encodeTurns('0_1', rules), /outside/);
assert.throws(() => decodeTurns('-1_1', bytes.subarray(0, 9)), /Not a turn tile/);
console.log('[PASS] 2. tiles round trip');

// 3. Rules on a street graph: roads as [class, width, x, z, ...]
const graphOf = (roads, ow) => buildRoadGraph(roads, null, null, ow || roads.map(() => 0), undefined, { arms: 1 });
const cross = [[2, 14, 0, 300, 0, 0], [2, 14, 0, 0, 0, -300], [2, 14, 0, 0, 300, 0], [2, 14, -300, 0, 0, 0]];
const named = (g, r) => { const o = resolveTurns(r, g); return { ...o, turns: [...o.pairs].map(k => [g.edges[Math.floor(k / 1048576)], g.edges[k % 1048576]]) }; };
{
  const g = graphOf(cross), o = named(g, [{ x: 6, z: 4, in: N, out: W }]);
  assert.equal(o.turns.length, 1);
  const [e, f] = o.turns[0];
  assert.ok(e.dz1 < -.9 && f.dx0 < -.9 && turnOf(e, f) === 1, 'the left turn from the south arm');
  assert.equal(named(g, [{ x: 40, z: 40, in: N, out: W }]).turns.length, 0, 'a junction 56 m off is another one');
  assert.equal(named(g, [{ x: 0, z: 0, in: headingOf(1, -1), out: W }]).turns.length, 0, 'no road arrives from the south west');
}
{
  // A divided cross street: southern carriageway east, northern one west. The left turn is made at the northern one.
  const g = graphOf([[2, 10, 0, 300, 0, 10], [2, 10, 0, 10, 0, -10], [2, 10, 0, -10, 0, -300], [2, 8, -300, 10, 0, 10], [2, 8, 0, 10, 300, 10], [2, 8, 300, -10, 0, -10], [2, 8, 0, -10, -300, -10]], [0, 0, 0, '1', '1', '1', '1']);
  const [[e, f]] = named(g, [{ x: 0, z: 10, in: N, out: W }]).turns;
  assert.ok(Math.abs(e.pts.at(-1) + 10) < 1 && f.dx0 < -.9, 'banned where the car turns, not on the way straight across');
}
{
  // T junction: both ways out forbidden. The road keeps its ways out and both rules are reported.
  const g = graphOf([cross[0], cross[2], cross[3]]), o = named(g, [{ x: 0, z: 0, in: N, out: W }, { x: 0, z: 0, in: N, out: E }]);
  assert.deepEqual([o.turns.length, o.matched.length, o.closed], [0, 2, [0, 1]]);
}
console.log('[PASS] 3. a rule finds its turn, or nothing');

// 4. No rule closes a road
{
  // South arm to a T: west goes on to a loop, east is a stub of 80 m
  const loop = [[2, 10, 0, 300, 0, 0], [2, 10, 0, 0, 80, 0], [2, 10, -200, 0, 0, 0], [2, 10, -200, 0, -200, -200], [2, 10, -200, 0, -200, 200]];
  const g = graphOf(loop);
  assert.equal(named(g, [{ x: 0, z: 0, in: N, out: E }]).turns.length, 1, 'the stub may be forbidden');
  const o = named(g, [{ x: 0, z: 0, in: N, out: W }]);
  assert.deepEqual([o.turns.length, o.closed], [0, [0]], 'only the stub would be left: the rule is dropped');
}
{
  // Nobody could enter the east arm any more: all three rules go
  const g = graphOf(cross), all = [N, S, E].map(h => ({ x: 0, z: 0, in: h, out: E })), o = named(g, all);
  assert.deepEqual([o.turns.length, o.closed.length], [0, 3]);
  assert.equal(named(g, all.slice(0, 2)).turns.length, 2, 'one way in is left: the other two rules stand');
}
console.log('[PASS] 4. a road always keeps a way out and a way in');

// 5. The loader: turns go into graph.tb beside the ones of Seoul and leave with the graph
{
  const g = graphOf(cross), graph = { nodes: g.nodes, edges: g.edges, tb: new Set([9e12]) }, asked = [];
  const tile = encodeTurns('0_0', [{ x: 6, z: 4, in: N, out: W }]);
  let down = true;
  const T = createTurnRules(graph, async f => { asked.push(f); if (down) throw Error('offline'); return f === 'index.json' ? { tiles: ['0_0'] } : tile; });
  assert.equal(await T.enter(0, 0), 0, 'no network: junctions as before');
  down = false;
  assert.equal(await T.enter(0, 0), 1, 'asked again by the next graph');
  assert.equal(graph.tb.size, 2);
  assert.deepEqual(asked.slice(-2), ['index.json', '0_0.bin'], 'tiles that are not listed are not asked for');
  const n = asked.length, late = T.enter(0, 0); T.leave();
  assert.equal(await late, 0, 'the graph was gone before the tile came');
  assert.deepEqual([...graph.tb], [9e12], 'the Seoul turns stay');
  assert.equal(asked.length, n, 'a tile in memory is not fetched twice');
}
console.log('[PASS] 5. tiles are asked for once, turns leave with their graph');

// A T junction at the rim of the graph. The surveyed point across a tile seam
// is still in range, including the exact 25 m boundary.
for (const [z, expected] of [[-25, 1], [-25.25, 0]]) {
  const g = graphOf([cross[0], cross[2], cross[3]]);
  const tile = encodeTurns('0_-1', [{ x: 0, z, in: N, out: W }]);
  const turns = createTurnRules(g, f => f === 'index.json' ? { tiles: ['0_-1'] } : tile);
  assert.equal(await turns.enter(0, 0), expected, 'across a tile seam at ' + z);
  turns.leave();
  assert.equal(g.tb?.size || 0, 0);
}

{
  let offline = true;
  const graph = graphOf(cross);
  const turns = createTurnRules(graph, file => {
    if (offline) throw Error('synchronous loader failure');
    return file === 'index.json' ? { tiles: ['0_0'] } : encodeTurns('0_0', [{ x: 6, z: 4, in: N, out: W }]);
  });
  assert.equal(await turns.enter(0, 0), 0);
  offline = false;
  assert.equal(await turns.enter(0, 0), 1);
}

// 6. Cars that had already chosen
{
  const e = { L: 200 }, f = {}, g = {}, car = (s, more) => ({ active: true, edge: e, nf: e, nx: f, n2: null, n2e: null, turn: 1, motion: [s], ...more });
  const far = car(100), near = car(180), free = car(100, { nx: g }), next = car(100, { nx: g, n2: f, n2e: g });
  assert.equal(chooseAgain([far, near, free, next, { active: false }], (a, b) => b === f), 2);
  assert.deepEqual([far.nx, far.nf, far.turn], [null, null, 0]);
  assert.deepEqual([near.nx, free.nx, next.nx, next.n2], [f, g, g, null]);
}
console.log('[PASS] 6. cars on the way choose again, those at the junction finish');
