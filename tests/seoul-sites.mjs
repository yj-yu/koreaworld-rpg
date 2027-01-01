// Redevelopment zones of Seoul that are building sites today: no old house or lane is left in them, their ground is bare, and their cranes and hoardings are
// fetched near them and nowhere else. node scripts/clear-building-sites.mjs, node scripts/bake-seoul-sites.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { TILE, tileRows } from '../public/grounds/format.js';
import { decode, footprint } from '../public/grounds/construction/format.js';
import { SEOUL_SITES } from '../public/grounds/construction/seoul-range.js';
import { GATEWAYS, ZONES } from '../public/grounds/construction/seoul-zones.js';
import * as seoul from '../public/grounds/construction/seoul.js';
import { scenery } from '../public/lib/park-range.js';
import { inRing, newTowers, readSeoulSites, ringsOf, toRing } from '../scripts/lib/seoul-sites.mjs';

const run = f => execFileSync(process.execPath, [f, '--check'], { encoding: 'utf8' });
assert.match(run('scripts/clear-building-sites.mjs'), /\] 0 lanes cut, 0 posts of asphalt, 0 houses still stand/);
assert.match(run('scripts/bake-seoul-sites.mjs'), / 0 files differ/);

const sites = readSeoulSites(), within = (x, z, s) => ringsOf(s).some(R => inRing(x, z, R)), DIR = new URL('../public/data/grounds/', import.meta.url);
const rows = readdirSync(DIR).filter(f => /^seoulsites_/.test(f)).flatMap(f => {
  const [gx, gz] = f.match(/-?\d+/g).map(Number);
  return [...tileRows(new Uint8Array(readFileSync(new URL(f, DIR))))].map(r => decode(r, gx * TILE + r[0] / 10, gz * TILE + r[1] / 10));
});
assert.deepEqual(Object.keys(ZONES), sites.filter(s => !s.with).map(s => s.key));
for (const s of sites) {
  assert(s.ring.length > 8 && s.share >= 0 && s.share <= 1 && s.state, s.key);
  const own = rows.filter(r => within(r.x, r.z, s)), zone = s.with || s.key;
  const kinds = new Set(own.map(r => r.kind));
  assert(kinds.has('hoarding') && kinds.has('gate'), s.key + ' is fenced and has a gate');
  // the outline is the hoarding: it goes all round but for the gate, in the colour that was seen
  if (s.edge === 0) {
    const walls = rows.filter(r => r.kind === 'hoarding' && toRing(r.x, r.z, s.ring) < 15); // the middle of a piece round a corner lies off the line
    const length = P => P.slice(1).reduce((l, p, i) => l + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
    assert(walls.reduce((l, r) => l + length(r.points), 0) > .9 * length([...s.ring, s.ring[0]]) && walls.every(r => r.look === s.look && r.high === s.hoarding), s.key + ' is closed');
  }
  // a zone known from pictures of the street: its hoarding is closed but for the gates, as high as seen, and the gates face the street
  if (s.fence) {
    // a straight piece across a bend of the outline may lie just outside it, but not in the zone next door
    const walls = rows.filter(r => r.kind === 'hoarding' && (inRing(r.x, r.z, s.ring) || (toRing(r.x, r.z, s.ring) < 15 && !sites.some(o => inRing(r.x, r.z, o.ring))))), gates = own.filter(r => r.kind === 'gate');
    const long = walls.reduce((sum, r) => sum + r.points.slice(1).reduce((l, p, i) => l + Math.hypot(p[0] - r.points[i][0], p[1] - r.points[i][1]), 0), 0);
    const round = s.ring.reduce((l, p, i) => l + Math.hypot(p[0] - s.ring.at(i - 1)[0], p[1] - s.ring.at(i - 1)[1]), 0);
    assert(long + gates.reduce((l, g) => l + g.long, 0) > .94 * round, `${s.key}: ${Math.round(long)} m of hoarding round ${Math.round(round)} m`);
    assert(walls.every(r => s.fence.flat().some(h => Math.abs(h - r.high) < .06) || sites.some(o => o !== s && toRing(r.x, r.z, o.ring) < 1.5)) && own.filter(r => r.kind === 'heap' && r.look >= 16).length === s.covered.length);
    assert.equal(gates.length, s.gates.length);
    for (const g of gates) {
      const [a, b] = [Math.sin(g.yaw), Math.cos(g.yaw)];
      assert(s.gates.some(([x, z]) => Math.hypot(x - g.x, z - g.z) < 20 && (x - g.x) * a + (z - g.z) * b > 0), `${g.k} faces the street`);
      assert(GATEWAYS.some(p => Math.hypot(p.x - g.x - 2.5 * a, p.z - g.z - 2.5 * b) < 1), `${g.k} is kept free`);
    }
  }
  // what is big stands inside with all its corners
  for (const r of own.filter(r => ['tower', 'raft', 'office'].includes(r.kind))) {
    const [l, w] = footprint(r), [a, b] = [Math.sin(r.yaw), Math.cos(r.yaw)];
    for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const [u, v] = [i * l / 2, j * w / 2]; assert(within(r.x + b * u + a * v, r.z - a * u + b * v, s), `${s.key} ${r.k}`); }
  }
  // frames that are finished are towers of the city: the zone draws their cranes alone, each where the picture shows one
  if (s.towers) assert(!own.some(r => ['tower', 'raft', 'frame'].includes(r.kind)) && s.cranes.every(([x, z]) => own.some(r => r.kind === 'crane' && Math.hypot(r.x - x, r.z - z) < 1)) && own.filter(r => r.kind === 'crane').length === s.cranes.length, s.key + ' cranes');
  // the modules of the zone start before the first thing of it can be seen
  for (const [id, pick] of [['seoul-site-', seoul.yard], ['seoul-site-far-', seoul.skyline]]) {
    const [reach, load, { x, z }] = SEOUL_SITES[id + zone], m = pick(zone);
    assert.equal(m.id, id + zone);
    assert(!scenery[m.id] && typeof load === 'function');
    const tall = new Set(['rig', 'tower', 'frame', 'hall', 'crane']);
    for (const r of rows) if (seoul.zoneOf(r) === zone && tall.has(r.kind) === id.includes('far')) assert(Math.hypot(r.x - x, r.z - z) + r.r + m.R < reach, `${m.id} ${r.k} starts in time`);
  }
}
// each thing is drawn by one zone, also where the circles of neighbours overlap (Noryangjin 2, 6 and 7)
for (const r of rows) assert(seoul.zoneOf(r), `${r.k} belongs to a zone`);
// the new towers stand as the plan has them, and nobody else's
const isNew = newTowers(), { add } = JSON.parse(readFileSync(new URL('../scripts/lib/seoul-new-estates.json', import.meta.url)));
const planned = id => Object.values(add).flat().filter(row => id.test(row[2])).length;
assert.equal(planned(/^trinione-\d+$/), 17);
assert.equal(planned(/^banpo124-[we]\d+$/), 50);
assert(!isNew({ towers: 'trinione-' }, 0, 0));
console.log(`[PASS] ${sites.length} redevelopment zones, ${rows.length} things on them`);
