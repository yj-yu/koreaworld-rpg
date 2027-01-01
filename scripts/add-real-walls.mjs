// Walls of prominent Seoul buildings, matched by eye with free photos (data/real-walls.json) -> public/data/building-colors.json.
// Colours are read off photos, so they are estimates. Entries marked "known" rest on descriptions, not on a photo.
//   node scripts/add-real-walls.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-format.js';
import { SEOUL_ORIGIN } from '../src/districts.js';

const read = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url)));
const TARGET = 'public/data/building-colors.json';
const chunks = read('public/chunks/manifest.json').chunks, walls = read('data/real-walls.json').buildings, tiles = {};
const centre = pts => [0, 1].map(axis => pts.reduce((s, v, i) => s + (i % 2 === axis ? v : 0), 0) * 2 / pts.length);
const place = ([x, z]) => ({ lat: +(SEOUL_ORIGIN.lat - z / SEOUL_ORIGIN.kz).toFixed(6), lon: +(SEOUL_ORIGIN.lon + x / SEOUL_ORIGIN.kx).toFixed(6) });
const rows = walls.map(w => {
  const [tile, index] = w.lot.split('#');
  const lots = tiles[tile] ||= decodeChunk(readFileSync(new URL('../public/chunks/' + chunks[tile.replace('_', ',')].file, import.meta.url))).buildings;
  const at = centre(lots[index].pts), off = Math.hypot(at[0] - w.at[0], at[1] - w.at[1]);
  if (off > 3) throw new Error(`${w.n}: lot ${w.lot} is now ${off.toFixed(0)} m away. Find its new number.`);
  // Reach stops short of the next lot, whose wall is its own.
  const near = Math.min(...lots.filter(lot => lot !== lots[index]).map(lot => Math.hypot(...centre(lot.pts).map((v, i) => v - at[i]))));
  const row = { n: w.n || `lot ${w.lot}`, ...place(at), r: +Math.max(1, Math.min(6, near * .45)).toFixed(1), wall: w.wall, roof: w.roof, accent: w.accent, style: w.style };
  if (w.style !== 'glass') row.windows = w.windows;
  // A storey count only fits when the storeys come out at a believable height.
  const storey = lots[index].h / w.floors;
  if (storey > 2.7 && storey < 5.6) row.floors = w.floors;
  if (w.bayWidth) row.bayWidth = w.bayWidth;
  return { ...row, detail: w.detail || [], area: 'real-walls' };
});
// One line per building, in front of the older hand entries: the first entry that covers a lot wins.
const old = readFileSync(new URL('../' + TARGET, import.meta.url), 'utf8'), HEAD = '"buildings": [\n';
const lines = rows.map(row => '    ' + JSON.stringify(row) + ',\n').join('');
const text = old.replace(/^ {4}\{.*"area":"real-walls"\},\n/gm, '').replace(HEAD, () => HEAD + lines);
if (process.argv.includes('--check')) {
  if (old !== text) { console.error('Run node scripts/add-real-walls.mjs'); process.exit(1); }
} else writeFileSync(new URL('../' + TARGET, import.meta.url), text);
console.log(rows.length, 'walls,', JSON.parse(text).buildings.length - rows.length, 'older entries,', text.length, 'bytes');
