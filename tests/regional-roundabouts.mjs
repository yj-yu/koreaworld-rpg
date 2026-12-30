// Surveyed roundabouts outside Seoul: the table, the cut in the road tiles, and cars that go round instead of across.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { encodeRounds, decodeRounds } from '../public/structs/roundabouts/codec.js';
import { ringLine, ringRadius, middle, width } from '../public/structs/roundabouts/ring.js';
import { putRounds, clearCrossings, crossings } from '../public/structs/roundabouts/cut.js';
import { roundIndex, createRounds, lanesAt } from '../public/structs/roundabouts/index.js';
import { fitCircle, findCircles, kerbRadii } from '../scripts/lib/roundabouts/circles.mjs';
import { circleLinks } from '../scripts/lib/roundabouts/survey.mjs';
import { fitRound } from '../scripts/lib/roundabouts/network.mjs';
import { readPacks } from '../scripts/lib/regional-packs.mjs';
import { streetGraph, findWay } from '../public/nav/street-graph.js';
import { routeRounds } from '../public/nav/street-roundabouts.js';
import { laneCount } from '../src/traffic/lanes.js';
import { regionalJunction } from './helpers/regional-junction.mjs';

const { hypot, atan2, PI, cos, sin, abs } = Math;
const file = f => fs.readFileSync(new URL('../' + f, import.meta.url)), json = f => JSON.parse(file(f));
const arc = (x, z, R, a, b, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + R * cos(t), z + R * sin(t)]; });

// circles from lane links: two lanes about one centre, a lane change between them, and the left turns of a plain junction
const [fx, fz, fr] = fitCircle(arc(5000, 9000, 14, 0, -2)); assert.ok(hypot(fx - 5000, fz - 9000) < .01 && abs(fr - 14) < .01);
const quarter = R => [0, 1, 2, 3].map(k => arc(5000, 9000, R, -k * PI / 2, -(k + 1) * PI / 2));
const change = [[5013, 9000], [5012, 8995], [5011, 8986]];
const turns = [0, 1, 2, 3].map(k => arc(7000 + 12 * cos(k * PI / 2 + .8), 9000 + 12 * sin(k * PI / 2 + .8), 9, k * PI / 2, k * PI / 2 - PI / 2));
const [c, ...rest] = findCircles([...quarter(13), ...quarter(17), change, ...turns, ...quarter(30).map(p => p.map(([x, z]) => [x + 3000, z]).reverse())]);
assert.equal(rest.length, 0, 'turns of a junction and a clockwise loop are no roundabout');
assert.deepEqual(c.lanes.map(Math.round), [13, 17]);
const segs = (R, a, b) => { const P = arc(5000, 9000, R, a, b, 40); return P.slice(1).map((p, i) => [...P[i], ...p]); };
const k = kerbRadii(c, [...segs(10.6, 0, 2 * PI), ...segs(19.8, 0, 2), [5000, 9012, 5000, 9030]]);
assert.ok(abs(k.inner - 10.6) < .25 && abs(k.outer - 19.8) < .25 && k.sure === 3, JSON.stringify(k));
assert.equal(kerbRadii(c, []).sure, 0, 'without lines both edges are estimates');

// A lane can have one ordinary node between two roundabout nodes.
// Both halves must agree, even when the first one is only two points.
function splitLane(lane = 1, fork = false) {
  const layer = (fields) => ({ fields });
  const index = {
    layers: { A1: layer(['nodetype']), A2: layer(['roadtype', 'laneno']) },
    tiles: { here: { bounds: [0,0,2000,2000], counts: { A1: 3, A2: 2 } } },
  };
  const rows = [
    ['A1',1,[],0,['10'],[0,0,0]], ['A1',2,[],0,['1'],[500,500,0]], ['A1',3,[],0,['10'],[1000,0,0]],
    ['A2',4,[],0,[1,1],[[0,0,0, 500,500,0]]],
    ['A2',5,[],0,[1,lane],[[500,500,0, 500,-500,0]]],
  ];
  if (fork) rows.push(['A2',6,[],0,[1,1],[[500,500,0, -500,-500,0]]]);
  return circleLinks({ index, tile: () => rows.map(r => JSON.stringify(r)).join('\n') });
}
assert.deepEqual(splitLane(), [[[0,0],[5,5],[10,0]]]);
assert.deepEqual(splitLane(2), [], 'never jump to another lane at an ordinary node');
assert.deepEqual(splitLane(1, true), [], 'a fork is not a continuation');

// the table
const list = decodeRounds(file('public/data/regional-roundabouts.bin'));
assert.ok(list.length > 140 && list.length < 260, `${list.length} roundabouts`);
assert.deepEqual(decodeRounds(encodeRounds(list)), list);
assert.throws(() => decodeRounds(encodeRounds(list).subarray(0, 30)), /Invalid RBT1/);
assert.throws(() => decodeRounds(encodeRounds([{ ...list[0], outer: list[0].inner + 1 }])), /Invalid roundabout/);
const seoul = json('public/chunks/manifest.json').chunks;
assert.ok(list.every(r => !seoul[Math.floor(r.x / 500) + ',' + Math.floor(r.z / 500)]), 'Seoul keeps its own');

// one line, anticlockwise seen from above
for (const r of list) {
  const p = ringLine(r); assert.ok(abs(ringRadius(p) - middle(r)) < .1); assert.deepEqual(p.slice(0, 2), p.slice(-2));
  let area = 0; for (let i = 2; i < p.length; i += 2) area += (p[i - 2] - r.x) * (p[i + 1] - r.z) - (p[i] - r.x) * (p[i - 1] - r.z);
  assert.ok(area < 0, 'keeps right');
}
assert.equal(ringRadius([0, 0, 40, 0, 40, 8, 0, 8, 0, 4, 0, 2, 0, 0]), 0, 'a block is no ring');
assert.equal(ringRadius([0, 0, 40, 0]), 0);

// the cut: a street through the middle, one that ends inside, a graze, a viaduct and a footway
const r = { x: 250, z: 250, inner: 10, outer: 16, start: 1, lanes: 1, c: 2, sure: 3 }, road = (pts, more) => ({ c: 3, w: 8, flags: 0, pts, ...more });
assert.deepEqual(crossings([200, 250, 300, 250], 250, 250, 13).map(v => +v.toFixed(2)), [.37, .63]);
const put = roads => putRounds(roads, [r], []);
assert.deepEqual(put([road([200, 250, 240, 250, 300, 250])]).map(o => o.pts), [[200, 250, 237, 250], [263, 250, 300, 250]]);
assert.deepEqual(put([road([200, 250, 250, 250])]).map(o => o.pts), [[200, 250, 237, 250]]);
assert.equal(put([road([245, 250, 255, 250])]).length, 0);
assert.equal(put([road([235, 250, 245, 250])]).length, 0, 'a stub shorter than 4 m');
for (const same of [road([200, 270, 300, 270]), road([200, 250, 300, 250], { flags: 1 }), road([200, 250, 300, 250], { flags: 50 }), road([200, 250, 300, 250], { flags: 64 })]) assert.equal(put([same])[0], same);
assert.equal(put([road([200, 250, 300, 250], { c: 7, w: 2 })])[0].pts.at(-2), 233, 'footways stop at the kerb');
const own = putRounds([], [r], [r]); assert.equal(own.length, 1); assert.deepEqual([own[0].c, own[0].w, own[0].flags], [2, width(r), 2]);
const none = [road([0, 0, 9, 9])]; assert.equal(putRounds(none, [], []), none);
const xw = [248.2, 250, 1, 0, 4, 3, 280, 250, 1, 0, 4, 3]; assert.deepEqual(clearCrossings(xw, [r]), xw.slice(6)); assert.equal(clearCrossings(xw, []), xw);

// which places are left out
const near = (...pts) => pts.map(p => ({ c: 3, fl: 0, w10: 80, pts: p, tile: '0,0' }));
assert.equal(fitRound(r, near([200, 250, 300, 250]), true).arms, 2);
assert.equal(fitRound(r, near([200, 250, 250, 250]), true).why, 'one arm');
assert.equal(fitRound(r, near([200, 270, 300, 270]), true).why, 'no road');
assert.equal(fitRound(r, near([200, 250, 300, 250]), false).why, 'no road tile');
assert.equal(fitRound(r, [...near([200, 250, 300, 250]), { c: 0, fl: 50, w10: 60, pts: [250, 200, 250, 300], tile: '0,0' }], true).why, 'level', 'an underpass would be drawn across the island');

// Fixed game coordinates inferred from paired NGII A2 lanes. Use the same
// reference points even if a future cut loses an arm completely.
const approaches = new Map([
  // Route 29: six separate entries. Three overlapping address traces
  // reach the same roads before the ring, not three additional exits.
  ['-9929.67,222133.67', [[-9953.2,222101.2], [-9945.2,222162.6], [-9914.7,222107.2],
    [-9898.7,222126.5], [-9910.8,222168.9], [-9955,222139.4]]],
  ['-23155.06,236524.72', [[-23154.1,236489.7], [-23190.1,236527.9], [-23130.9,236548.7]]],
  ['130373.16,8471.45', [[130343,8460.5], [130387,8444.8], [130403,8459.8], [130359.2,8498], [130398,8498.5]]],
  ['46046.59,162434.34', [[46019.5,162421.4], [46042.8,162404.6], [46075.9,162441.1], [46058,162462.2], [46039.5,162463.5]]],
  ['-30305.99,182495.2', [[-30289.5,182465.3], [-30325.3,182523.3], [-30271.9,182495.5], [-30340.1,182493.6]]],
  ['-24648.98,90940.29', [[-24647.1,90909.0], [-24618.2,90946.3], [-24653.2,90971.4], [-24679.2,90931.8]]],
  ['-7496.67,192940.53', [[-7497.1,192912.0], [-7490.3,192968.4], [-7470.5,192952.0]]],
  ['901.27,250922.23', [[906.1,250895.8], [930.4,250937.0], [896.1,250948.7], [872.0,250907.8]]],
  ['67443.4,277604.27', [[67423.0,277621.7], [67422.0,277588.1], [67469.9,277608.1], [67465.1,277588.5]]],
]);
function checkRoutes(o, raw, streaming, at) {
  const sets = [
    { regional: true, reach: 25, roads: raw.map(r => Object.assign([r.c, 8, ...r.pts], { flags: r.fl })) },
    { regional: true, roads: streaming.map(w => Object.assign(Float32Array.from([w.c, w.w, ...w.pts.flat()]), { flags: w.f })) },
  ];
  const graph = streetGraph(routeRounds(sets, [o]));
  for (const a of at) for (const b of at) if (a !== b) {
    const route = findWay(graph, a, b), label = a + ' to ' + b;
    assert.ok(route && route.end < 4 && hypot(route.pts[0][0]-a[0], route.pts[0][1]-a[1]) < 4, 'lost street ' + label);
    assert.ok(route.len <= 2 * PI * middle(o) + 65, 'detour ' + label);
    assert.ok(route.pts.some(([x, z]) => abs(hypot(x-o.x, z-o.z) - middle(o)) < .2), 'missed circle ' + label);
  }
}

// every roundabout in the real road tiles, as the traffic graph sees it
const packs = readPacks(fileURLToPath(new URL('../public/korea', import.meta.url)), json('public/data/korea-atlas.json').rTiles), index = roundIndex(list);

// The 26 m address width used to cut both SKRB buildings. Follow the
// actual record ends rather than assuming a particular split count.
{
  const strip = ['260,17','260,16'].flatMap(k => packs.get(k).roads);
  const joins = new Set([
    '130132.2,8944.5', '130157.8,8895.8', '130240.6,8732', '130271,8671.1', '130278.1,8655.3',
    '130319.1,8567.6', '130391,8433.7', '130404.8,8409.9', '130427.1,8367.1', '130458.9,8304.2', '130462.9,8296.6',
  ]);
  const corners = [[130414,8371.9,Infinity], [130459,8331.3,Infinity]];
  let x = 130115.6, z = 8976.6, w = 26, two = false;
  for (let i = 0; i < strip.length && z > 8219.1; i++) {
    const next = strip.filter(r => r.c === 1 && !r.fl && r.pts[0] === x && r.pts[1] === z &&
      r.pts.at(-2) > x && r.pts.at(-1) < z);
    assert.equal(next.length, 1, 'continuous Route 31 at ' + [x,z]);
    const { pts:p, w10 } = next[0], width = w10 / 10;
    if (x === 130373.2 && z === 8471.5) {
      assert.deepEqual([laneCount({w}), laneCount({w:width})], [2,1], 'lanes on the SW and NE arms');
      two = true;
    } else assert.ok(abs(width - w) <= 2, 'pavement edge steps at most one metre');
    let length = 0;
    for (let j = 2; j < p.length; j += 2) {
      const u = p[j]-x, v = p[j+1]-z;
      for (const b of corners) {
        const t = Math.max(0, Math.min(1, ((b[0]-x)*u + (b[1]-z)*v)/(u*u + v*v)));
        b[2] = Math.min(b[2], hypot(b[0]-x-t*u, b[1]-z-t*v) - width/2);
      }
      length += hypot(u,v);
      x = p[j]; z = p[j+1];
      joins.delete(x + ',' + z);
    }
    assert.ok(length > 7, 'separate adjacent junctions by more than the snap distance');
    w = width;
  }
  assert.ok(corners.every(b => b[2] >= 4), 'room for a 4 m sidewalk at both building corners');
  assert.equal(joins.size, 0, 'all 11 T junctions have a matching vertex');
  assert.deepEqual([x,z,w,two], [130499.5,8219.1,26,true], 'Route 31 joins the current road');
}
let arms = 0;
// Sejong, the two through streets that used to lose all but one arm, and
// endpoints that do not fall exactly on a vertex of the circulating lane.
const expected = new Map([
  ['-23155.06,236524.72', 3], ['130373.16,8471.45', 5], ['46046.59,162434.34', 5],
  ['28375.89,119254.72', 3], ['30388.61,119066.3', 4],
  ['7019.99,253206.13', 4], ['206430.97,174002.52', 3],
  ['-30305.99,182495.2', 4], ['-24648.98,90940.29', 4], ['-7496.67,192940.53', 3],
  ['901.27,250922.23', 5], ['67443.4,277604.27', 4],
  ['-42494.2,253055.38', 4], ['-9929.67,222133.67', 6],
]);
for (const o of list) {
  const key = o.x + ',' + o.z, points = approaches.get(key), raw = [];
  const { edges, nodes, ways, ring } = regionalJunction(o, packs, index, points ? raw : null);
  assert.ok(ring.length, `no ring at ${o.x},${o.z}`);
  // No street crosses the island any more.
  for (const e of edges) if (!e.ring && !e.bridge) for (let i = 0; i < e.pts.length; i += 2) assert.ok(hypot(e.pts[i] - o.x, e.pts[i + 1] - o.z) > o.inner - .5, `road inside the island at ${o.x},${o.z}`);
  // The arcs close to one loop, and every car that enters comes past every exit.
  const next = new Map(ring.map(e => [e.u, e])); let e = ring[0], n = 0;
  do { assert.equal(e.ow, 1); e = next.get(e.v); assert.ok(e, `open ring at ${o.x},${o.z}`); } while (e !== ring[0] && ++n < 40);
  assert.equal(n + 1, ring.length, `one loop at ${o.x},${o.z}`);
  const out = ring.flatMap(q => nodes[q.v][3].map(i => edges[i]).filter(q => !q.ring));
  assert.ok(ring.every(q => nodes[q.v][4] < 0), 'no traffic light on the ring');
  if (points) checkRoutes(o, raw, ways, points);
  if (key === '-9929.67,222133.67') {
    assert.equal(o.lanes, 2, 'recover the split inner lane on Route 29');
    for (const [x,z] of [[-9903.2,222087.1], [-9965.9,222195.2]]) {
      const connected = raw.filter(r => r.pts.some((u,i) => !(i%2) && u===x && r.pts[i+1]===z));
      assert.ok(connected.some(r => r.c === 4) && connected.some(r => r.c === 2), 'retain the frontage junction ' + x);
    }
    assert.ok(ring.every(e => e.L > 7), 'no tiny arcs between duplicate exits');
  }
  const count = expected.get(key);
  const into = edges.filter(e => !e.ring && next.has(e.v));
  assert.ok(into.length >= 2 && out.length >= 2, 'isolated or single-arm ring at ' + key);
  for (const e of ring) {
    assert.ok(hypot(e.dx0, e.dz0) > .9 && hypot(e.dx1, e.dz1) > .9, 'no zero length direction at ' + key);
    const p = e.pts;
    for (let i = 2; i < p.length; i += 2) {
      const x = p[i-2] - o.x, z = p[i-1] - o.z, dx = p[i] - p[i-2], dz = p[i+1] - p[i-1];
      assert.ok(x * dz - z * dx <= .001, 'wrong-way arc at ' + key);
      const t = Math.max(0, Math.min(1, -(x*dx + z*dz) / (dx*dx + dz*dz || 1)));
      assert.ok(hypot(x + dx*t, z + dz*t) >= o.inner, 'arc cuts the island at ' + key);
    }
  }
  if (count) {
    assert.deepEqual([into.length, out.length], [count, count], 'all arms meet the ring at ' + key);
    expected.delete(key);
  }
  arms += out.length;
}
assert.equal(expected.size, 0, 'all through road fixtures are present');
assert.ok(arms > 2.5 * list.length);

// the page: a table that does not come leaves the roads alone, and comes again
const asset = p => p, now = globalThis.fetch; let calls = 0;
globalThis.fetch = async () => ++calls === 1 ? new Response(null, { status: 503 }) : new Response(file('public/data/regional-roundabouts.bin'));
const once = (_, read) => async k => read(k).catch(() => null), page = createRounds({ assetUrl: asset, tileFiles: once }), o = list[0], here = [Math.floor(o.x / 500), Math.floor(o.z / 500)];
assert.equal(lanesAt(o.x, o.z), 0);
assert.equal((await page.roads([], ...here)).length, 0); assert.equal((await page.roads([], ...here)).length, 1); assert.equal(lanesAt(o.x, o.z), o.lanes);
globalThis.fetch = now;
console.log('regional-roundabouts', { roundabouts: list.length, exits: arms, twoLanes: list.filter(r => r.lanes > 1).length });
