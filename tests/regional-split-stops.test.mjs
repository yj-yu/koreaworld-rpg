import assert from 'node:assert/strict';
import test from 'node:test';
import { planRegionalBuses, busPath, snapStop } from '../public/traffic-ext/regional.js';
import { GATES } from '../public/traffic-ext/bus-doors.js';

function road(id, u, v, a, b) {
  const direction = Math.sign(b - a);
  return {
    id, u, v, L: Math.abs(b - a), mx: (a + b) / 2, mz: 0, w: 8,
    dx0: direction, dx1: direction, dz0: 0, dz1: 0,
    pts: [a, 0, b, 0], cumLen: [0, Math.abs(b - a)]
  };
}

function graph(edges) {
  const nodes = Array.from({ length: 10 }, () => [0, 0, 0, []]);
  for (const e of edges) nodes[e.u][3].push(e.id);
  return { edges, nodes, edgeBuckets: new Map([[0, edges.map(e => e.id)]]) };
}

const stop = x => ({ name: '정류소', x, z: 5 });

test('a distant first stop does not hide a long road across a bucket boundary', () => {
  const edges = [road(0, 0, 1, 20, 60), road(1, 2, 3, 110, 380), road(2, 4, 5, 110, 380)];
  const { edgeBuckets } = graph(edges);
  const bounds = new Map();
  const locate = x => snapStop(stop(x), edges, edgeBuckets, 0, Infinity, null, 20, bounds);
  assert.equal(locate(-220), undefined);
  for (const x of [495, 390, 260, 115, 41, -210]) {
    assert.deepEqual(locate(x), snapStop(stop(x), edges, edgeBuckets, 0));
  }
  assert.equal(locate(390)[0], edges[1], 'equal candidates keep their input order');
});

test('guided routing preserves weighted costs, unreachable stops and exact cap boundaries', () => {
  const nodes = Array.from({ length: 48 }, (_, i) => [i % 8 * 100, Math.floor(i / 8) * 100, 0, []]);
  const edges = [];
  for (let u = 0; u < nodes.length; u++) {
    for (const step of [-8, -1, 1, 8]) {
      const v = u + step;
      if (!nodes[v] || Math.abs(nodes[u][0] - nodes[v][0]) > 100 || (u * 7 + v) % 5 === 0) continue;
      nodes[u][3].push(edges.length);
      edges.push({ u, v, L: 100, c: (u + v) % 6, dead: v === 47, cf: v === 12 });
    }
  }
  const lists = scale => ({
    nodes, edges, base: 0, e0: 0, stamp: 0, distanceScale: scale,
    seen: new Uint32Array(nodes.length), dist: new Float64Array(nodes.length),
    prev: new Int32Array(nodes.length), costs: new Float64Array(edges.length + 1),
    ids: new Int32Array(edges.length + 1)
  });
  const plain = lists(0), guided = lists(.999999);
  const cost = path => path?.reduce((sum, e) => sum + (e.c >= 4 ? 160 : 100), 0);
  for (const cap of [400, 4000]) {
    plain.cap = guided.cap = cap;
    for (let i = 0; i < nodes.length; i++) for (let j = 0; j < nodes.length; j++) {
      const a = { v: i, u: i - 1 }, b = { u: j }, rejoin = i % 2 === 0;
      assert.equal(cost(busPath(a, b, guided, rejoin)), cost(busPath(a, b, plain, rejoin)));
    }
  }
});

test('a continuous road split beside the shelter chooses the closer legal front door', () => {
  const front = (GATES[0][0] + GATES[0][1]) / 2;
  for (const distance of [1.4, 4, 7, 9, 12, 17, 18, 24]) {
    const before = road(0, 0, 1, 20, 80), after = road(1, 1, 2, 80, 140);
    const { stops } = planRegionalBuses(graph([before, after]), 0, [stop(80 + distance)]);
    assert.equal(stops, 1);
    const e = before.stopS > 0 ? before : after;
    assert.equal(e, distance < 10 ? before : after);
    assert.ok(e.stopS >= 18 && e.stopS <= e.L - 7);
    const offset = e.pts[0] + e.stopS - 80;
    for (const early of [0, 1.8]) {
      const gap = Math.abs(offset + front - early - distance);
      assert.ok(gap <= Math.abs(-7 + front - early - distance) + 1e-6);
    }
  }
});

test('a junction, bend or short predecessor cannot steal a stop', () => {
  for (const shape of ['incoming', 'outgoing', 'bend', 'short', 'dead']) {
    const prev = road(0, 0, 1, shape === 'short' ? 60 : 20, 80);
    const next = road(1, 1, 2, 80, 140);
    const edges = [prev, next];
    if (shape === 'incoming') edges.push(road(2, 3, 1, 40, 80));
    if (shape === 'outgoing') edges.push(road(2, 1, 3, 80, 120));
    if (shape === 'bend') prev.dx1 = 0;
    if (shape === 'dead') prev.dead = true;
    planRegionalBuses(graph(edges), 0, [stop(82)]);
    assert.equal(next.stopS, 18, shape);
    assert.equal(prev.stopS, -1);
  }
});

test('rebuild ignores Seoul and reverse lanes and drops stale incoming links', () => {
  const city = road(0, 0, 4, 30, 80), prev = road(1, 3, 4, 20, 80);
  const next = road(2, 4, 5, 80, 140), back = road(3, 5, 4, 140, 80);
  const g = graph([city, prev, next, back]);
  city.stopS = 21;
  planRegionalBuses(g, 1, [stop(82)]);
  assert.equal(prev.stopS, prev.L - 7);
  prev.dead = true;
  planRegionalBuses(g, 1, [stop(82)]);
  assert.equal(prev.stopS, -1);
  assert.equal(next.stopS, 18);
  assert.equal(city.stopS, 21);
});
