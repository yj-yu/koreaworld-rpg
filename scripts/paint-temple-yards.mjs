#!/usr/bin/env node
/**
 * paint-temple-yards.mjs, the ground of temples whose halls are listed in data/palaces/surveyed-halls.json (cover bytes only, no draw call).
 *   The land cover map took small temples in town for built-up land, so their yards and slopes were grey concrete. Built-up points
 *   (0, 6) take the cover of the last outline in "ground" that holds them, "*" is the site itself (data/palaces/regions.json):
 *   34 trodden earth, 32 grass without trees, 15 grass with single trees. Outlines are estimates. A site with earth
 *   also needs a line in EARTH of public/app-ext/lot-lay.js.
 *   Idempotent. Usage: node scripts/paint-temple-yards.mjs [--check]
 *   Afterwards: node scripts/build-playgrounds.mjs --dir public/chunks
 */
import fs from 'node:fs';
import path from 'node:path';

const PUB = path.resolve(import.meta.dirname, '../public'), CHECK = process.argv.includes('--check');
const json = f => JSON.parse(fs.readFileSync(path.join(PUB, f), 'utf8'));
const { origin: O, terrain } = json('chunks/manifest.json'), regions = json('../data/palaces/regions.json');
const hero = new Map(json('data/world-static.json').heroLandmarks.map(h => [h.id, h]));
const inside = (p, x, z) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i], [bx, bz] = p[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
  }
  return c;
};
const tiles = new Map();
const tile = (tx, tz) => {
  const k = tx + ',' + tz;
  if (!tiles.has(k)) {
    const file = path.join(PUB, terrain.template.replace('{tx}', tx).replace('{tz}', tz)), b = fs.existsSync(file) ? fs.readFileSync(file) : null;
    tiles.set(k, b && { file, b, step: b.readUInt16LE(10), n: b.readUInt16LE(12), halo: b.readUInt16LE(14), changed: 0 });
  }
  return tiles.get(k);
};
for (const [id, { ground }] of Object.entries(json('../data/palaces/surveyed-halls.json')).filter(([k]) => k[0] !== '_')) {
  const at = hero.get('palace-' + id), cx = (at.lon - O.lon) * O.kx, cz = (O.lat - at.lat) * O.kz;
  const site = regions[id].map(([lat, lon]) => [(lon - O.lon) * O.kx - cx, (O.lat - lat) * O.kz - cz]);
  const R = Math.max(...site.flat().map(Math.abs)) + 20;
  // Neighbouring tiles repeat the points along their edge, so every tile that can hold a point is written.
  for (let tx = Math.floor((cx - R) / 1000); tx <= Math.floor((cx + R) / 1000); tx++) for (let tz = Math.floor((cz - R) / 1000); tz <= Math.floor((cz + R) / 1000); tz++) {
    const t = tile(tx, tz);
    for (let q = 0; t && q < t.n * t.n; q++) {
      const x = tx * 1000 + (q % t.n - t.halo) * t.step - cx, z = tz * 1000 + (Math.floor(q / t.n) - t.halo) * t.step - cz, o = 16 + t.n * t.n * 2 + q;
      if (Math.abs(x) > R || Math.abs(z) > R || t.b[o] && t.b[o] !== 6) continue;
      const now = ground.findLast(g => inside(g.in === '*' ? site : g.in, x, z))?.cover;
      if (now) { t.b[o] = now; t.changed++; }
    }
  }
}
const changed = [...tiles.values()].filter(t => t?.changed);
if (!CHECK) for (const t of changed) fs.writeFileSync(t.file, t.b);
console.log(`[paint-temple-yards] ${changed.reduce((n, t) => n + t.changed, 0)} points in ${changed.length} tiles${CHECK ? ' would change' : ''}`);
if (CHECK && changed.length) process.exit(1);
