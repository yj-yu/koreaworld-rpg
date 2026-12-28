// Find the modeled village entrance nearest a locally named stop. All
// geometry checks run at build time. The client gets one ordinary page row.
import { readFileSync } from 'node:fs';
import { decodeVillages } from '../../public/countryside/village-format.js';
import { nationalStops } from '../bus/lib.mjs';
import { xz } from '../lib/korea-cells.mjs';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { consistentArea, hamletName } from './hamlet-names.mjs';

const country = new URL('../../public/data/country/', import.meta.url);
const reach = 100;
const bucket = n => Math.floor(n / reach);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function grid() {
  const cells = new Map();
  return {
    add(p) {
      const key = bucket(p.x) + ',' + bucket(p.z);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(p);
    },
    *near(p) {
      const x = bucket(p.x), z = bucket(p.z);
      for (let i = x - 1; i <= x + 1; i++) for (let j = z - 1; j <= z + 1; j++) {
        const row = cells.get(i + ',' + j);
        if (row) for (const item of row) if (distance(item, p) <= reach) yield item;
      }
    }
  };
}

export function* villages() {
  const index = JSON.parse(readFileSync(new URL('index.json', country)));
  if (index.v !== 1 || !index.estimated || !index.source.includes('scripts/bake-villages.mjs')) {
    throw Error('Unknown village source');
  }
  let total = 0;
  for (const key of index.tiles) {
    if (!/^-?\d+_-?\d+$/.test(key)) throw Error('Invalid village key');
    const [gx, gz] = key.split('_').map(Number);
    const bytes = readFileSync(new URL('v_' + key + '.bin', country));
    for (const v of decodeVillages(gx, gz, bytes)) {
      total++;
      yield { ...v, area: index.towns[v.town] };
    }
  }
  if (total !== index.villages) throw Error('Missing village rows');
}

export function* matchHamlets(clusters, stops, locate, groups) {
  const names = grid(), occupied = grid();
  for (const stop of stops) {
    const name = hamletName(stop.name);
    if (!name || !Number.isFinite(stop.lat) || !Number.isFinite(stop.lon)) continue;
    const [x, z] = xz(stop.lon, stop.lat);
    names.add({ x, z, name, city: stop.city });
  }
  // A station pin or visitor attraction shouldn't be listed twice when
  // the gate sits on top of it. Give the existing categories precedence.
  for (const [kind, rows] of groups) {
    const gap = kind === 'village' ? reach : kind === 'bus' ? 30 : 15;
    for (const [, x, z] of rows) occupied.add({ x, z, gap });
  }
  const byTown = new Map();
  for (const v of clusters) {
    const { area } = v;
    if (!area || !/[읍면]$/.test(area)) continue;
    const x = Math.round(v.gate.x), z = Math.round(v.gate.z), gate = { x, z };
    const labels = new Set();
    for (const s of names.near(gate)) {
      if (consistentArea(s.city, area) && locate(s.x, s.z) === area) labels.add(s.name);
    }
    if (labels.size !== 1 || locate(x, z) !== area || locate(v.x, v.z) !== area) continue;
    if ([...occupied.near(gate)].some(p => distance(p, gate) <= p.gap)) continue;
    const [label] = labels;
    const key = area + '|' + label;
    const name = label + ' (' + area.split('|')[2] + ')';
    // One name pointing at two distinct clusters cannot safely identify
    // either village. A repeated identical gate needs just one row.
    if (!byTown.has(key)) byTown.set(key, { name, x, z, kind: 'hamlet', source: 'villageGates' });
    else {
      const prior = byTown.get(key);
      if (prior && (prior.x !== x || prior.z !== z)) byTown.set(key, null);
    }
  }
  for (const point of byTown.values()) if (point) yield point;
}

export function* hamlets(groups) {
  function* eligible() {
    for (const v of villages()) if (v.houses >= 10 && v.yards.length >= 3) yield v;
  }
  yield* matchHamlets(eligible(), nationalStops(), boundaryTowns(), groups);
}
