// The road network stays in memory for as long as the page lives. Its 26,000 links once kept 63 fields each, most of them empty, and the
// finished lists kept the spare room they grew with: 40 MB with eight byte fields, as phones have. This holds the smaller form.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import v8 from 'node:v8';
import { runAll } from '../src/frame-work.js';
import { key } from '../src/props/streetlight-placement.js';
import { signalRoadCells } from '../src/traffic/road-graph.js';
import { buildRoadGraph } from '../src/traffic/index.js';
import { copyEdge, Edge } from '../src/traffic/edge.js';

v8.setFlagsFromString('--expose-gc');
const gc = (await import('node:vm')).runInNewContext('gc');
const m = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
gc(); gc();
const before = process.memoryUsage().heapUsed;
const g = buildRoadGraph(m.mapRoads, m.places, m.zones, m.mapOW, m.mapW, m);
gc(); gc();
const mb = (process.memoryUsage().heapUsed - before) / 1048576;
assert.ok(g.edges.length > 15000);
assert.ok(mb < 28, `the road graph keeps ${mb.toFixed(1)} MB, limit 28`);

// An empty value makes no second object, a real one does, and a copy has its own.
const e = g.edges.find(x => x.rare === null);
for (const k of Object.getOwnPropertyNames(Edge.prototype)) if (k !== 'constructor') { const v = e[k]; e[k] = v; assert.ok(Object.is(e[k], v), k); }
assert.equal(e.rare, null);
const c = copyEdge(e, { cr: 4, hd: { ln: 1 } });
assert.deepEqual([c.cr, c.hd.ln, c.L, c.cl, e.cr, e.hd], [4, 1, e.L, 0, 0, undefined]);
const d = copyEdge(c, { cr: 5 });
assert.deepEqual([c.cr, d.cr, d.hd.ln], [4, 5, 1]);
for (const k of Object.getOwnPropertyNames(Edge.prototype)) if (k !== 'constructor') { d[k] = 7; assert.equal(d[k], 7, k); assert.notEqual(e[k], 7, k); }
const rare = g.edges.filter(x => x.rare).length;
assert.ok(rare < g.edges.length * .06, `${rare} links need the second object: move a common field to the constructor of Edge`);

// Both the word count and the coordinate offset have to fit. A wrapped
// count made a busy cell look empty to the traffic light placement check.
const cells = roads => runAll(signalRoadCells(roads));
const grid = cells([[2, 10, -76, 40, -24, 40, 76, 40], [3, 8, 27, 76, 45, 76]]);
assert.ok(grid.pack instanceof Uint16Array);
assert.deepEqual([...grid.cellAt], [[key(-1, 0), 0], [key(0, 0), 5], [key(1, 0), 12], [key(0, 1), 15]]);
assert.deepEqual([...grid.pack], [4, 0, 2, 0, 4, 6, 0, 2, 0, 4, 1, 2, 2, 0, 4, 2, 1, 2]);
assert.equal(cells([]).pack.length, 0);
const piece = [2, 8, 40, 40, 50, 40];
const narrow = cells(Array(32767).fill(piece)), steps = signalRoadCells(Array(32768).fill(piece));
assert.equal(steps.next().done, false, 'the dense index must leave room for frames');
const crowded = runAll(steps);
assert.ok(narrow.pack instanceof Uint16Array);
assert.equal(narrow.pack[0], 65534);
assert.equal(crowded.pack[0], 65536);
assert.deepEqual([...crowded.pack.slice(-2)], [32767, 2]);
const region = Array(65537).fill([]);
region[65536] = piece;
assert.deepEqual([...cells(region).pack], [2, 65536, 2]);
const long = [2, 8];
for (let i = 0; i <= 32768; i++) long.push(40 + (i % 2) + (i < 16384 ? 0 : 100), 40);
const line = cells([long]);
assert.equal(line.cellAt.size, 2);
assert.equal(line.pack.at(-1), 65536);

console.log(`[PASS] road graph size: ${g.edges.length} links in ${mb.toFixed(1)} MB, ${rare} with rare fields`);
