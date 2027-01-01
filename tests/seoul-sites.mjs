// Redevelopment zones of Seoul that are building sites today: no old house or lane is left in them, their ground is bare, and their cranes and hoardings are
// fetched near them and nowhere else. node scripts/clear-building-sites.mjs, node scripts/bake-seoul-sites.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { TILE, tileRows } from '../public/grounds/format.js';
import { decode, footprint } from '../public/grounds/construction/format.js';
import { SEOUL_SITES } from '../public/grounds/construction/seoul-range.js';
import { ZONES } from '../public/grounds/construction/seoul-zones.js';
import * as seoul from '../public/grounds/construction/seoul.js';
import { scenery } from '../public/lib/park-range.js';
import { inRing, readSeoulSites } from '../scripts/lib/seoul-sites.mjs';

const run = f => execFileSync(process.execPath, [f, '--check'], { encoding: 'utf8' });
assert.match(run('scripts/clear-building-sites.mjs'), /\] 0 lanes cut, 0 posts of asphalt, 0 houses still stand/);
assert.match(run('scripts/bake-seoul-sites.mjs'), / 0 files differ/);

const sites = readSeoulSites(), DIR = new URL('../public/data/grounds/', import.meta.url);
const rows = readdirSync(DIR).filter(f => /^seoulsites_/.test(f)).flatMap(f => {
  const [gx, gz] = f.match(/-?\d+/g).map(Number);
  return [...tileRows(new Uint8Array(readFileSync(new URL(f, DIR))))].map(r => decode(r, gx * TILE + r[0] / 10, gz * TILE + r[1] / 10));
});
assert.deepEqual(Object.keys(ZONES), sites.map(s => s.key));
for (const s of sites) {
  assert(s.ring.length > 8 && s.share >= 0 && s.share <= 1 && s.state, s.key);
  const own = rows.filter(r => inRing(r.x, r.z, s.ring));
  const kinds = new Set(own.map(r => r.kind));
  assert(kinds.has('hoarding') && kinds.has('gate'), s.key + ' is fenced and has a gate');
  // what is big stands inside with all its corners
  for (const r of own.filter(r => ['tower', 'raft', 'office'].includes(r.kind))) {
    const [l, w] = footprint(r), [a, b] = [Math.sin(r.yaw), Math.cos(r.yaw)];
    for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const [u, v] = [i * l / 2, j * w / 2]; assert(inRing(r.x + b * u + a * v, r.z - a * u + b * v, s.ring), `${s.key} ${r.k}`); }
  }
  // the modules of the zone start before the first thing of it can be seen
  for (const [id, pick] of [['seoul-site-', seoul.yard], ['seoul-site-far-', seoul.skyline]]) {
    const [reach, load, { x, z }] = SEOUL_SITES[id + s.key], m = pick(s.key);
    assert.equal(m.id, id + s.key);
    assert(!scenery[m.id] && typeof load === 'function');
    const tall = new Set(['rig', 'tower', 'frame', 'hall', 'crane']);
    for (const r of own) if (tall.has(r.kind) === id.includes('far')) assert(Math.hypot(r.x - x, r.z - z) + r.r + m.R < reach, `${m.id} ${r.k} starts in time`);
  }
}
// each thing belongs to one zone: the circles of two zones keep apart
const Z = Object.entries(ZONES);
for (const [i, [a, p]] of Z.entries()) for (const [b, q] of Z.slice(i + 1)) assert(Math.hypot(p[0] - q[0], p[1] - q[1]) > p[2] + q[2] + 80, `${a} ${b}`);
console.log(`[PASS] ${sites.length} redevelopment zones, ${rows.length} things on them`);
