// Takes the buildings of lib/raceways/blocks.mjs out of public/korea/m_*.bin and adds them, with their heights, to data/raceways/blocks.json. A second run finds nothing.
// Run node scripts/bake-raceways.mjs afterwards. The counts of citizens (scripts/bake-korea-capacity.mjs) follow with their next bake. Usage: node scripts/clear-raceway-blocks.mjs [--check]
import fs from 'node:fs';
import zlib from 'node:zlib';
import { even } from '../public/raceways/loop.js';
import { cellOf } from './lib/korea-cells.mjs';
import { onAsphalt, outlines, standsFor } from './lib/raceways/blocks.mjs';
import { ringOf } from './lib/raceways/layout.mjs';
import { SITES } from './lib/raceways/sites.mjs';

const { floor, max, min, round } = Math;
const CHECK = process.argv.includes('--check');
const read = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));
const OSM = read('../data/raceways/osm.json').sites;
const KEPT = new URL('../data/raceways/blocks.json', import.meta.url);
const kept = fs.existsSync(KEPT) ? JSON.parse(fs.readFileSync(KEPT, 'utf8')) : {};
const cells = new Map(); // 'tx,tz' -> numbers of its buildings to take out

for (const site of SITES) {
  const { ways } = OSM[site.id];
  const rings = outlines(ways, [...site.stands, ...site.garages]);
  const lines = site.tracks.map(t => ({ points: even(ringOf(t.course.map(id => ways[id].points)), 3), half: t.width / 2 }));
  const all = [...rings, ...lines.map(l => l.points)].flat();
  const [x0, x1, z0, z1] = [0, 1].flatMap(k => [min(...all.map(p => p[k])), max(...all.map(p => p[k]))]).map(v => floor(v / 500));
  for (let tx = x0 - 1; tx <= x1 + 1; tx++) {
    for (let tz = z0 - 1; tz <= z1 + 1; tz++) {
      const c = cellOf(tx, tz);
      c.b.forEach((P, i) => {
        if (!standsFor(P, rings) && !onAsphalt(P, lines)) return;
        const k = tx + ',' + tz;
        if (!cells.has(k)) cells.set(k, new Set());
        cells.get(k).add(i);
        const [, high, guess] = c.bm[i];
        (kept[site.id] ||= []).push({ ring: P.map(v => +v.toFixed(1)), high, ...(guess && { guess: 1 }) });
      });
    }
  }
}

/** A tile without some records: header, 1,025 offsets, then a slot for each square with its count and buildings (scripts/lib/korea-cells.mjs reads the same) */
function without(raw, gone) {
  const out = [raw.subarray(0, 4 + 1025 * 4)];
  const offsets = [];
  let at = out[0].length;
  for (let slot = 0; slot < 1024; slot++) {
    const [from, to] = [raw.readUInt32LE(4 + slot * 4), raw.readUInt32LE(8 + slot * 4)];
    offsets.push(at);
    let piece = [raw.subarray(from, to)];
    if (gone.has(slot)) {
      const count = Buffer.alloc(2);
      count.writeUInt16LE(raw.readUInt16LE(from) - gone.get(slot).size);
      piece = [count];
      let o = from + 2;
      for (let i = 0; i < raw.readUInt16LE(from); i++) {
        const size = 4 + ((raw[o] & 15) * 4 || 6);
        if (!gone.get(slot).has(i)) piece.push(raw.subarray(o, o + size));
        o += size;
      }
      piece.push(raw.subarray(o, to));
    }
    out.push(...piece);
    at += piece.reduce((a, b) => a + b.length, 0);
  }
  const all = Buffer.concat(out);
  [...offsets, at].forEach((v, i) => all.writeUInt32LE(v, 4 + i * 4));
  return all;
}

const tiles = Map.groupBy(cells, ([k]) => k.split(',').map(v => v >> 5).join('_'));
let gone = 0;
for (const [name, list] of tiles) {
  const file = new URL(`../public/korea/m_${name}.bin`, import.meta.url);
  const slots = new Map(list.map(([k, set]) => { const [tx, tz] = k.split(',').map(Number); return [(tz & 31) << 5 | tx & 31, set]; }));
  const n = list.reduce((a, [, set]) => a + set.size, 0);
  gone += n;
  if (!CHECK) fs.writeFileSync(file, zlib.deflateRawSync(without(zlib.inflateRawSync(fs.readFileSync(file)), slots), { level: 9 }));
  console.log(`m_${name}: ${n}`);
}
if (gone && !CHECK) fs.writeFileSync(KEPT, JSON.stringify(kept, null, 1).replace(/\n\s+(-?[\d.]+,?)(?=\n)/g, ' $1').replace(/\n\s+\]/g, ' ]') + '\n');
console.log(`${gone} blocks ${CHECK ? 'to take out' : 'taken out'}`);
if (CHECK && gone) process.exit(1);
