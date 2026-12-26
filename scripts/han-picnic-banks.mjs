// node scripts/han-picnic-banks.mjs prints the coarse table for public/sights/index.js.
// The client still uses the original polygons for actual placement.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { lawns, lawnAt } from '../public/sights/picnic-core.js';

const json = f => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url)));
export function picnicBanks() {
  const { origin: o } = json('chunks/manifest.json');
  const xz = (lat, lon) => [(lon - o.lon) * o.kx, (o.lat - lat) * o.kz];
  const parks = lawns(json('data/han-parks.json').parks, xz);
  const { shops, zones } = json('data/sights/picnic.json');
  const columns = new Map(), width = 150, unit = 50, margin = 180;
  function mark(i, lo, hi) {
    if (!columns.has(i)) columns.set(i, []);
    columns.get(i).push([Math.floor(lo / unit), Math.ceil(hi / unit)]);
  }
  for (const q of [...shops, ...zones]) {
    const [x, z] = q.x == null ? xz(q.lat, q.lon) : [q.x, q.z];
    mark(Math.floor(x / width), z, z);
  }
  // Clip every edge to each column it touches. A global north and south
  // limit per column would also load the river and gaps between two banks.
  for (const park of parks) for (const r of park.o) {
    for (let j = 0, k = r.length - 2; j < r.length; k = j, j += 2) {
      const [a, b] = r[j] <= r[k] ? [j, k] : [k, j];
      const x = r[a], z = r[a + 1], dx = r[b] - x, dz = r[b + 1] - z;
      for (let i = Math.floor(x / width); i <= Math.floor(r[b] / width); i++) {
        const first = dx ? z + dz * Math.max(0, i * width - x) / dx : z;
        const last = dx ? z + dz * Math.min(dx, (i + 1) * width - x) / dx : z + dz;
        mark(i, Math.min(first, last), Math.max(first, last));
      }
    }
  }
  const start = Math.min(...columns.keys());
  const bands = Array.from({ length: Math.max(...columns.keys()) - start + 1 }, () => []);
  for (const [i, pairs] of columns) {
    const low = Math.min(...pairs.map(p => p[0])), high = Math.max(...pairs.map(p => p[1]));
    for (let k = low; k < high; k++) if (lawnAt(parks, (i + .5) * width, (k + .5) * unit)) pairs.push([k, k + 1]);
    const bandsHere = bands[i - start];
    for (const [lo, hi] of pairs.sort((a, b) => a[0] - b[0])) {
      const n = bandsHere.length;
      if (n && (lo - bandsHere[n - 1]) * unit <= margin * 2) bandsHere[n - 1] = Math.max(hi, bandsHere[n - 1]);
      else bandsHere.push(lo, hi);
    }
  }
  return { start, width, unit, margin, bands };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { start, width, unit, margin, bands } = picnicBanks();
  console.log('export const banks = { start: %d, width: %d, unit: %d, margin: %d, bands: [', start, width, unit, margin);
  for (let i = 0; i < bands.length; i += 10) console.log('  ' + bands.slice(i, i + 10).map(b => JSON.stringify(b)).join(', ') + ',');
  console.log('] };');
}
