// The road network stays in memory for as long as the page lives. Its 26,000 links once kept 63 fields each, most of them empty, and the
// finished lists kept the spare room they grew with: 40 MB with eight byte fields, as phones have. This holds the smaller form.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import v8 from 'node:v8';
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
console.log(`[PASS] road graph size: ${g.edges.length} links in ${mb.toFixed(1)} MB, ${rare} with rare fields`);
