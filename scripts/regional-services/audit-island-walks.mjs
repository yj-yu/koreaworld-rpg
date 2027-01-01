// node scripts/regional-services/audit-island-walks.mjs island-audit.json [40|120]
// Candidate evidence only. Island membership still needs a separate polygon check.
import { writeFileSync } from 'node:fs';
import { plan } from '../../public/nav/nav.js';
import { arrivalLevels, canLeave, settleArrival } from '../../src/arrival.js';
import { loadAreas } from './areas.mjs';
import { nature } from './nature.mjs';
import { openWorld } from './island-world.mjs';

const radius = Number(process.argv[3] || 40), walk = 12;
if (![40, 120].includes(radius)) throw Error('Expected radius 40 or 120');
const dirs = [[12,0],[-12,0],[0,12],[0,-12],[8,9],[-8,9],[8,-9],[-8,-9]];
const options = { budget: 1e6, cache: false, goalR: 0 };
const round = n => Math.round(n * 100) / 100;

function clear(G, x, z) {
  if (G.coverAt(x, z) === 3) return false;
  const collider = G.streamer.collider, p = { x, z, y: G.surface(x, z) };
  settleArrival(collider, p, G.surface);
  if (Math.hypot(p.x - x, p.z - z) > .01 || !Number.isFinite(p.y)) return false;
  const [ground, roof] = arrivalLevels(collider, p, G.surface);
  return !(roof > ground + .5);
}

// Reject submerged, obstructed or steep shortcuts even on a straight path.
function walkable(G, path) {
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1], dx = path[i][0] - x, dz = path[i][1] - z;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) * 2));
    let y = G.surface(x, z);
    for (let j = 1; j <= steps; j++) {
      const u = x + dx * j / steps, v = z + dz * j / steps;
      if (!clear(G, u, v)) return false;
      const h = G.surface(u, v, y);
      if (Math.abs(y - h) > .45) return false;
      y = h;
    }
  }
  return true;
}

async function escape(G, x, z) {
  if (!clear(G, x, z)) return null;
  const p = { x, z, y: G.surface(x, z) };
  if (!canLeave(G.streamer.collider, p, G.surface)) return null;
  let grid;
  for (const [dx, dz] of dirs) {
    const a = x + dx, b = z + dz;
    if (!clear(G, a, b)) continue;
    const route = await plan(G, x, z, a, b, { ...options, grid });
    grid = route.grid;
    if (route.ok && route.pts.length > 1 && Math.hypot(route.end[0] - x, route.end[1] - z) >= walk &&
        walkable(G, route.pts)) return route.pts;
  }
  return null;
}

async function audit(world, [name, x, z, , area]) {
  const G = await world.around(x, z, radius), cover = G.coverAt(x, z), water = cover === 3;
  const originWalk = await escape(G, x, z), candidates = [];
  const row = { name, x, z, area, cover, water, originWalk, candidates };
  if (!water) return row;
  // Record whether even the automatic 12 m start recovery failed on this wet pin.
  const recovery = await plan(G, x, z, x, z, { ...options, goalR: 12 });
  row.recovered = recovery.end || null;
  for (let a = Math.ceil((x - radius) / 10) * 10; a <= x + radius; a += 10) {
    for (let b = Math.ceil((z - radius) / 10) * 10; b <= z + radius; b += 10) {
      const d = Math.hypot(a - x, b - z);
      if (d > radius || G.coverAt(a, b) === 3) continue;
      const path = await escape(G, a, b);
      if (path) candidates.push({ x: a, z: b, cover: G.coverAt(a, b), distance: round(d), height: round(G.surface(a, b)), path });
    }
  }
  candidates.sort((a, b) => a.distance - b.distance || a.x - b.x || a.z - b.z);
  return row;
}

const areas = loadAreas(), pins = [];
for await (const point of nature()) {
  if (point.kind !== 'island') continue;
  const x = Math.round(point.x), z = Math.round(point.z);
  pins.push([point.name, x, z, point.kind, areas.at(x, z)]);
}
const world = await openWorld(), rows = [];
try {
  for (const pin of pins) {
    rows.push(await audit(world, pin));
    if (!(rows.length % 100)) console.error('Islands', rows.length, '/', pins.length);
  }
} finally { world.close(); }
const wet = rows.filter(r => r.water);
const summary = {
  islands: rows.length, wet: wet.length, originalWalks: rows.filter(r => r.originWalk).length,
  noStart: wet.filter(r => !r.recovered).length,
  alternatives: wet.filter(r => r.candidates.length).length,
  rescuedStarts: wet.filter(r => !r.recovered && r.candidates.length).length,
  candidates: wet.reduce((n, r) => n + r.candidates.length, 0),
};
writeFileSync(process.argv[2] || 'island-audit.json', JSON.stringify({ version: 1, radius, walk, rows, summary }) + '\n');
console.log(summary);
