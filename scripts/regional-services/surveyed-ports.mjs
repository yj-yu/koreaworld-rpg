// Offline only. Use the game's georeferenced road vertices and land cover;
// the surveyed point may be in harbour water, never route directly to it.
import { missingApproaches } from './port-approaches.mjs';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { korea, xz } from '../lib/korea-cells.mjs';
import { roadsRound, builtOn } from '../lib/country/ground.mjs';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { classAt, SEA } from '../lib/beaches/cover.mjs';

const data = new URL('../../data/sea/', import.meta.url);
const output = new URL('../../public/app-ext/regional-ports.json', import.meta.url);
const reach = 150;
const dry = (x, z) => {
  const cover = classAt(x, z);
  return cover >= 0 && cover !== SEA && cover !== 13 && cover !== 255;
};

export function landing(x, z, district, locate) {
  let best;
  for (const { ax, az, bx, bz, c, bridge } of roadsRound(x, z, reach)) {
    if (bridge || c < 3 || c > 7) continue;
    for (const [u, v] of [[ax, az], [bx, bz]]) {
      const a = Math.round(u), b = Math.round(v);
      const d = Math.hypot(x - a, z - b);
      if (d > reach || (best && d >= best.d)) continue;
      if (!dry(a, b) || !dry(a - 5, b) || !dry(a + 5, b) ||
          !dry(a, b - 5) || !dry(a, b + 5) || builtOn(a, b, 1)) continue;
      const area = locate(a, b)?.split('|').slice(0, 2).join(' ');
      if (area && (!district || area === district)) best = { a, b, area, d };
    }
  }
  return best;
}

export function surveyedPorts() {
  const source = readFileSync(new URL('fishing-shores.json', data), 'utf8').replaceAll('\r\n', '\n');
  const names = JSON.parse(readFileSync(new URL('fishing-port-names.json', data)));
  if (createHash('sha256').update(source).digest('hex') !== names.sha256) throw Error('Stale port labels');
  const anchors = JSON.parse(source), locate = boundaryTowns();
  const areas = [], pins = new Map(), missed = [], existing = [];
  for (const id of ['15147449', '15148635']) {
    if (anchors[id].length !== names[id].length) throw Error('Missing labels for ' + id);
    for (const [i, [lon, lat, district]] of anchors[id].entries()) {
      if (!korea(lon, lat)) continue;
      const [name, year] = names[id][i];
      const [x, z] = xz(lon, lat);
      const p = landing(x, z, district, locate);
      if (!p) {
        missed.push({ name, year, x, z, district });
        continue;
      }
      existing.push({ name, ...p });
      // Different survey names can share a road vertex. Do not turn
      // an ambiguous arrival into two independently reachable places.
      const key = p.a + ',' + p.b;
      if (pins.has(key)) pins.set(key, null);
      else pins.set(key, { name, year, ...p });
    }
  }
  const extra = missingApproaches(missed, existing, locate, dry, reach);
  const rows = [];
  for (const p of [...pins.values(), ...extra]) {
    if (!p) continue;
    if (!areas.includes(p.area)) areas.push(p.area);
    rows.push([p.name, p.a, p.b, areas.indexOf(p.area), p.year]);
  }
  return { catalog: { areas, rows }, extra };
}

export function ports() {
  return surveyedPorts().catalog;
}

if (import.meta.main) {
  const catalog = ports();
  const text = JSON.stringify(catalog) + '\n';
  console.log({ ports: catalog.rows.length, districts: catalog.areas.length, bytes: Buffer.byteLength(text) });
  if (catalog.rows.length > 640 || Buffer.byteLength(text) > 32768) throw Error('Fishing port search exceeds one page');
  if (process.argv.includes('--check')) {
    if (readFileSync(output, 'utf8').replaceAll('\r\n', '\n') !== text) throw Error('Stale fishing ports');
  } else writeFileSync(output, text);
}
