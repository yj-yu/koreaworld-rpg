// Offline placement exclusions only. Keep the curated wall and promenade
// outlines separate from the supplemental OSM (ODbL) bathing areas.
import fs from 'node:fs';
import { xz, segD } from './korea-cells.mjs';

const CELL = 2000, BUFFER = 120;
const cell = x => Math.floor(x / CELL);

function bounds(rings) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of rings[0]) {
    x0 = Math.min(x, x0);
    x1 = Math.max(x, x1);
    z0 = Math.min(z, z0);
    z1 = Math.max(z, z1);
  }
  return { rings, x0, x1, z0, z1 };
}

function matches({ rings, x0, x1, z0, z1 }, x, z, margin) {
  if (x < x0 - margin || x > x1 + margin || z < z0 - margin || z > z1 + margin) return false;
  // Even-odd membership works in either winding order. A hole has a real
  // boundary too, so the buffer can reach into it by at most margin metres.
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, az] = ring[j], [bx, bz] = ring[i];
      if (ax === bx && az === bz) continue;
      if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
      const distance = segD(x, z, ax, az, bx, bz);
      if (distance === 0 || distance < margin) return true;
    }
  }
  return inside;
}

/** Build a query from game-metre polygons, each [outer, ...holes]. */
export function beachIndex(polygons) {
  const all = polygons.map(bounds);
  const grid = new Map();
  // Index each polygon in every tile a normal fishing-boat query can
  // touch. Larger custom margins fall back to the full set.
  for (const area of all) {
    for (let i = cell(area.x0 - BUFFER); i <= cell(area.x1 + BUFFER); i++) {
      for (let j = cell(area.z0 - BUFFER); j <= cell(area.z1 + BUFFER); j++) {
        const key = i + ',' + j;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(area);
      }
    }
  }
  return (x, z, m = 0) => {
    const areas = m > BUFFER ? all : grid.get(cell(x) + ',' + cell(z));
    return !!areas?.some(area => matches(area, x, z, m));
  };
}

const read = file => JSON.parse(fs.readFileSync(new URL('../../data/' + file, import.meta.url), 'utf8'));
const { beaches } = read('osm-beaches.json');
const { sites } = read('osm-bathing-areas.json');
const polygons = [
  ...Object.values(beaches).map(b => [b.ring]),
  ...sites.flatMap(site => site.polygons),
];

/** The 120 m bathing-water margin is a placement estimate, not a surveyed boundary. */
export const onBeach = beachIndex(polygons.map(rings =>
  rings.map(ring => ring.map(([lon, lat]) => xz(lon, lat)))));
