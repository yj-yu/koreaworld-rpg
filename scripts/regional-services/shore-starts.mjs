import { readFileSync, writeFileSync } from 'node:fs';
import { loadAreas } from './areas.mjs';
import { openWorld } from './island-world.mjs';
import { shorePins } from './shore-pins.mjs';
import { shoreStart } from './shore-walk.mjs';

// node scripts/regional-services/shore-starts.mjs [--catalog=path/to/public] [--check]
// Catalog rows supply identities only; verify terrain against this checkout.
const file = new URL('../../data/places/shore-starts.json', import.meta.url);
const input = process.argv.slice(2).find(s => s.startsWith('--catalog='))?.slice(10);
const { pins, areas } = shorePins(input);
const districts = loadAreas();
if (JSON.stringify(areas) !== JSON.stringify(districts.names)) throw Error('District index mismatch');
const world = await openWorld(), rows = [], ids = new Set(), stats = {};
let count = 0, wet = 0;
try {
  for (const pin of pins) {
    const [, x, z, kind, id] = pin;
    const G = await world.around(x, z, 65);
    if (G.coverAt(x, z) === 3) {
      wet++;
      const row = await shoreStart(G, pin, districts);
      if (row) {
        ids.add(id);
        rows.push(row);
        stats[kind] = (stats[kind] || 0) + 1;
      }
    }
    if (++count % 100 === 0) console.error({ count, wet, starts: rows.length });
  }
} finally {
  world.close();
}
if (!rows.length) throw Error('No verified shore starts');
const output = JSON.stringify(rows) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8').replaceAll('\r\n', '\n') !== output) throw Error('Stale shore starts');
} else writeFileSync(file, output);
console.log({ count, wet, starts: rows.length, districts: ids.size, stats });
