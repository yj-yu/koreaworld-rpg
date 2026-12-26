// Surveyed roundabouts outside Seoul: the table, the cut in the road tiles, and cars that go round instead of across.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { encodeRounds, decodeRounds } from '../public/structs/roundabouts/codec.js';
import { ringLine, ringRadius, middle, width } from '../public/structs/roundabouts/ring.js';
import { putRounds, clearCrossings, crossings } from '../public/structs/roundabouts/cut.js';
import { roundIndex, createRounds, lanesAt } from '../public/structs/roundabouts/index.js';
import { fitCircle, findCircles, kerbRadii } from '../scripts/lib/roundabouts/circles.mjs';
import { fitRound } from '../scripts/lib/roundabouts/network.mjs';
import { readPacks } from '../scripts/lib/regional-packs.mjs';
import { regionalWays } from '../public/traffic-ext/regional.js';
import { buildRoadGraph } from '../src/traffic/index.js';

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

// every roundabout in the real road tiles, as the traffic graph sees it
const packs = readPacks(new URL('../public/korea', import.meta.url).pathname, json('public/data/korea-atlas.json').rTiles), index = roundIndex(list);
let arms = 0;
for (const o of list) {
  const tx = Math.floor(o.x / 500), tz = Math.floor(o.z / 500), ways = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const t = packs.get((tx + a) + ',' + (tz + b)); if (!t) continue;
    for (const w of putRounds(t.roads.map(q => ({ c: q.c, w: q.w10 / 10, flags: q.fl, pts: q.pts })), index.near(tx + a, tz + b), index.own(tx + a, tz + b)))
      if (w.c <= 4) ways.push({ c: w.c, w: w.w, f: w.flags, o: +!!(w.flags & 2 && !(w.flags & 128)), bridge: !!(w.flags & 1), pts: Array.from({ length: w.pts.length / 2 }, (_, i) => [w.pts[2 * i], w.pts[2 * i + 1]]) });
  }
  const [R, O] = regionalWays(ways), { edges, nodes } = buildRoadGraph(R, null, null, O, undefined, { arms: 1 }), at = hypot;
  const ring = edges.filter(e => e.ring && at(e.mx - o.x, e.mz - o.z) < o.outer + 2);
  assert.ok(ring.length, `no ring at ${o.x},${o.z}`);
  // No street crosses the island any more.
  for (const e of edges) if (!e.ring && !e.bridge) for (let i = 0; i < e.pts.length; i += 2) assert.ok(at(e.pts[i] - o.x, e.pts[i + 1] - o.z) > o.inner - .5, `road inside the island at ${o.x},${o.z}`);
  // The arcs close to one loop, and every car that enters comes past every exit.
  const next = new Map(ring.map(e => [e.u, e])); let e = ring[0], n = 0;
  do { assert.equal(e.ow, 1); e = next.get(e.v); assert.ok(e, `open ring at ${o.x},${o.z}`); } while (e !== ring[0] && ++n < 40);
  assert.equal(n + 1, ring.length, `one loop at ${o.x},${o.z}`);
  const out = ring.flatMap(q => nodes[q.v][3].map(i => edges[i]).filter(q => !q.ring));
  assert.ok(ring.every(q => nodes[q.v][4] < 0), 'no traffic light on the ring');
  arms += out.length;
}
assert.ok(arms > 2.5 * list.length);

// the page: a table that does not come leaves the roads alone, and comes again
const asset = p => p, now = globalThis.fetch; let calls = 0;
globalThis.fetch = async () => ++calls === 1 ? new Response(null, { status: 503 }) : new Response(file('public/data/regional-roundabouts.bin'));
const once = (_, read) => async k => read(k).catch(() => null), page = createRounds({ assetUrl: asset, tileFiles: once }), o = list[0], here = [Math.floor(o.x / 500), Math.floor(o.z / 500)];
assert.equal(lanesAt(o.x, o.z), 0);
assert.equal((await page.roads([], ...here)).length, 0); assert.equal((await page.roads([], ...here)).length, 1); assert.equal(lanesAt(o.x, o.z), o.lanes);
globalThis.fetch = now;
console.log('regional-roundabouts', { roundabouts: list.length, exits: arms, twoLanes: list.filter(r => r.lanes > 1).length });
