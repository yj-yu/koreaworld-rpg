import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as flush } from 'node:timers/promises';
import { mkEdge } from '../src/traffic/road-graph.js';
import { garageRequest, decodeGarages, reachableGarage } from '../public/jobs/tow-garage.js';
import { pack, projectGarage, sites } from '../scripts/regional-services/tow-garages.mjs';

const bytes = points => Uint8Array.from(pack(points.map(x => ({ x, z: 0 })))).buffer;
const data = (...points) => decodeGarages(bytes(points));
const truck = { x: 0, z: 0, yaw: Math.PI / 2 };
function street() {
  const edges = [], nodes = [];
  function add(u, v, x, end, z = 0) {
    const e = mkEdge(edges.length, u, v, 3, 7, Float32Array.of(x, z, end, z));
    e.kr = 1;
    (nodes[u] ??= [x, z, null, []])[3].push(e.id);
    edges.push(e);
    return e;
  }
  const start = add(0, 1, -40, 120);
  const middle = add(1, 2, 120, 450);
  const last = add(2, 3, 450, 3600);
  const graph = { nodes, edges };
  return { start, middle, last, graph, add };
}

test('published road projections preserve the exact qualified signs and stay compact', () => {
  const places = [...sites()];
  assert.ok(places.length > 600 && new Set(places.map(p => p.area)).size > 120);
  assert.ok(places.every(p => !p.area.startsWith('서울 ') && /카센[터타]$|자동차공업사$/.test(p.name)));
  const raw = readFileSync('public/jobs/tow-garages.bin');
  assert.deepEqual(raw, pack(places));
  assert.ok(raw.length < 8192);
  assert.equal(decodeGarages(new ArrayBuffer(0)), undefined);
  assert.equal(decodeGarages(bytes([350]).slice(0, 12)), undefined);
  assert.equal(decodeGarages(new ArrayBuffer(16)), undefined);
});

test('skip narrow streets, elevated lanes, wet ground and distant roads', () => {
  const road = { ax: -20, az: 0, bx: 20, bz: 0, half: 3, c: 3, d: 12 };
  const project = (opts, terrain = 0) => projectGarage(2, 15, [{ ...road, ...opts }], () => [0, terrain]);
  assert.deepEqual(project({}), { x: 2, z: 0, d: 12 });
  for (const change of [{ bridge: true }, { half: 2 }, { c: 1 }, { c: 5 }, { d: 23 }])
    assert.equal(project(change), undefined);
  for (const terrain of [13, 255]) assert.equal(project({}, terrain), undefined);
});

test('strict range, correct heading, turn bans, lane restrictions and stale pickup protection', () => {
  const { graph, start, middle, last } = street();
  const find = (...points) => reachableGarage(data(...points), graph, start, truck);
  assert.equal(find(250, 3500), undefined);
  assert.equal(find(3499, 251).x, 251);
  assert.equal(reachableGarage(data(550), graph, start, { ...truck, yaw: -truck.yaw }), undefined);
  assert.equal(reachableGarage(data(550), graph, start, truck, (a, b) => a === middle && b === last), undefined);
  start.laneRoutes = [[last, 1]];
  assert.equal(find(550), undefined);
  start.laneRoutes = [[middle, 0]];
  assert.equal(find(550).x, 550);
  for (const prop of ['cf', 'dead', 'ys', 'tun']) {
    middle[prop] = 1;
    assert.equal(find(550), undefined);
    middle[prop] = 0;
  }
  assert.equal(reachableGarage(data(550), graph, { ...start }, truck), undefined);
  start.kr = 0;
  assert.equal(garageRequest(start), undefined);
});

test('an unreachable nearer island, wrong way and a road behind the truck cannot win', () => {
  const { graph, start, add } = street();
  const island = add(9, 8, 350, 260, 50);
  const isolated = { x: 300, z: 50 };
  const points = (...ps) => decodeGarages(Uint8Array.from(pack(ps)).buffer);
  assert.equal(reachableGarage(points(isolated, { x: 600, z: 0 }), graph, start, truck).x, 600);
  assert.equal(reachableGarage(points(isolated), graph, start, truck), undefined);
  graph.nodes[1][3] = [island.id];
  assert.equal(reachableGarage(data(300), graph, start, truck), undefined);
  const long = mkEdge(0, 0, 1, 3, 7, [-800, 0, 750, 0]);
  long.kr = 1;
  assert.equal(reachableGarage(data(-260), { nodes: [], edges: [long] }, long, truck), undefined);
});

test('a long directed chain stops after a bounded number of turn checks', () => {
  const { graph, start, add } = street();
  graph.nodes.length = graph.edges.length = 1;
  for (let i = 1; i < 320; i++) add(i, i + 1, 110 + i * 10, 120 + i * 10);
  let calls = 0;
  const banned = () => { calls++; return false; };
  assert.equal(reachableGarage(data(3000), graph, start, truck, banned), undefined);
  assert.equal(calls, 255);
});

test('winch handoff uses the active graph once, discards late and failed requests', async t => {
  const { graph, start } = street(), game = { traffic: { graph } };
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  let calls = 0;
  globalThis.fetch = async (url, options) => {
    assert.match(url.pathname, /jobs\/tow-garages\.bin$/);
    assert.ok(options.signal);
    calls++;
    return new Response(bytes([350]));
  };
  const loaded = garageRequest(start);
  await flush();
  assert.equal(loaded.take(game, truck).x, 350);
  assert.equal(loaded.take(game, truck), undefined);
  assert.equal(calls, 1);
  const banned = garageRequest(start);
  await flush();
  assert.equal(banned.take(game, truck, () => true), undefined);
  const stale = garageRequest(start);
  await flush();
  assert.equal(stale.take({ traffic: { graph: street().graph } }, truck), undefined);
  const reply = Promise.withResolvers();
  let signal;
  globalThis.fetch = (_, opts) => { signal = opts.signal; return reply.promise; };
  const late = garageRequest(start);
  await flush();
  assert.equal(late.take(game, truck), undefined);
  assert.ok(signal.aborted);
  reply.resolve(new Response(bytes([300])));
  await flush();
  assert.equal(late.take(game, truck), undefined);
  globalThis.fetch = () => { throw Error('offline'); };
  const offline = garageRequest(start);
  await flush();
  assert.equal(offline.take(game, truck), undefined);
});
