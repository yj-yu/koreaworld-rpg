#!/usr/bin/env node
// The redevelopment zones of Seoul as building sites: data/seoul-sites/sites.json -> public/data/grounds/seoulsites_*.bin and public/grounds/construction/seoul-zones.js
// Same layout and rows as the sites outside Seoul (scripts/bake-grounds-construction.mjs), loaded near each zone by public/grounds/construction/seoul.js.
// MEASURED: outline, and that the zone is cleared or how far it is built. ESTIMATED: everything that stands there, its place and size.
// After scripts/clear-building-sites.mjs. Usage: node scripts/bake-seoul-sites.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { packPoints } from '../public/grounds/format.js';
import { LINES, encode } from '../public/grounds/construction/format.js';
import { STOREY } from '../public/grounds/construction/rules.js';
import { plan } from './bake-grounds-construction.mjs';
import { writeGroup } from './lib/grounds/pack.mjs';
import { area } from './lib/grounds/shapes.mjs';
import { inRing, readSeoulSites, ringsOf } from './lib/seoul-sites.mjs';

const LIST = new URL('../public/grounds/construction/seoul-zones.js', import.meta.url), check = process.argv.includes('--check');

const zones = readSeoulSites(), span = P => [0, 1].flatMap(k => [Math.min(...P.map(p => p[k])), Math.max(...P.map(p => p[k]))]);
const sites = zones.flatMap((s, i) => ringsOf(s).map((ring, part) => {
  const box = span(ring);
  const near = { flats: 9, high: (s.storeys - 2.5) * STOREY.tower, most: s.storeys + 2, homes: 9, shops: 9, works: 0, all: 99 };
  // what pictures show of this zone: height of the hoarding, its gates, heaps under sheets
  const [usual, ...parts] = s.fence || [];
  const seen = s.fence && { fence: ([x, z]) => parts.find(([, x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)?.[0] ?? usual, gates: s.gates, leaves: s.leaves, covered: s.covered || [] };
  return { ...seen, id: s.key, with: s.with, down: part ? undefined : s.down, look: s.look, ring, size: Math.abs(area(ring)), kind: 'flats', near, box, seed: 7001 + 13 * i + 7 * part, share: s.share, said: true, dated: true, blocks: s.blocks, hoarding: s.hoarding, entry: part ? undefined : s.gate, stands: !!s.towers, cranes: s.cranes?.filter(p => inRing(...p, ring)), city: true };
}));
const { rows, kept, count } = plan({ sites, count: { finished: 0, 'nothing free': 0 }, meta: {} });
if (kept.length !== sites.length) throw Error('a zone still holds buildings: run node scripts/clear-building-sites.mjs first ' + JSON.stringify(count));

const { source, release } = JSON.parse(readFileSync(new URL('../public/data/grounds/index.json', import.meta.url)));
const items = rows.map(s => ({ x: s.x, z: s.z, row: [...encode(s), ...(LINES.has(s.kind) ? packPoints(s.points, s.x, s.z) : [])] }));
const { differ, tiles, bytes } = writeGroup('seoulsites', items, { source, release }, { check });

// middle and radius of each zone, so that nothing is fetched elsewhere
const list = zones.filter(s => !s.with).map(({ key: id }) => {
  const ring = zones.filter(s => s.key === id || s.with === id).flatMap(ringsOf).flat(), [x0, x1, z0, z1] = span(ring); // with a zone across the street that is fetched together with it
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2].map(Math.round);
  return `  ${id}: [${x}, ${z}, ${Math.ceil(Math.max(...ring.map(p => Math.hypot(p[0] - x, p[1] - z))))}],`;
});
// pavement in front of the arched gates that is kept free: a bus shelter slides along the road instead (src/props/bus-stops.js)
const clear = rows.filter(r => r.kind === 'gate' && r.look >= 16).flatMap(g => [-6, 0, 6].flatMap(u => [2.5, 5.5].map(v => {
  const [s, c] = [Math.sin(g.yaw), Math.cos(g.yaw)];
  return `[${Math.round(g.x + c * u + s * v)}, ${Math.round(g.z - s * u + c * v)}]`;
})));
const text = `// Written by scripts/bake-seoul-sites.mjs: middle and radius of each zone in metres of the world\nexport const ZONES = {\n${list.join('\n')}\n};\n`
  + `// Places in front of wide gates where no bus shelter stands\nexport const GATEWAYS = [${clear.join(', ')}].map(([x, z]) => ({ x, z }));\n`;
let was = ''; try { was = readFileSync(LIST, 'utf8'); } catch { /* first run */ }
if (was !== text) { differ.push('seoul-zones.js'); if (!check) writeFileSync(LIST, text); }

const by = {};
for (const s of rows) by[s.kind] = (by[s.kind] || 0) + 1;
console.log(`[seoul-sites] ${kept.length} zones (${kept.map(k => k.stage).join(', ')}), ${rows.length} things:`, Object.entries(by).map(e => e.join(' ')).join(', '));
console.log(`${tiles} tiles, ${bytes} bytes, ${differ.length} files ${check ? 'differ' : 'written'}`);
if (check && differ.length) process.exit(1);
