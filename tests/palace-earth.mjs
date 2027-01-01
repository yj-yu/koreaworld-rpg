// The ground of the royal palaces and Jongmyo (scripts/paint-palace-grounds.mjs): sandy earth, rough granite in the throne hall courts and the
// king's stone ways, without asphalt, footway ribbons and parked cars. A second run of the script must leave every byte alone.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { COVER_COL } from '../src/chunk-format.js';
import { decodeChunk } from '../src/chunk-decode.js';
import { lotGrid } from '../src/lot-grid.js';
import { layLots, LOT_CELL } from '../public/app-ext/lot-lay.js';

const root = new URL('..', import.meta.url), read = f => fs.readFileSync(new URL('public/' + f, root));
// 1. The script finds nothing left to do: a bake that repaints tiles or adds parked cars must be followed by it.
execFileSync(process.execPath, ['scripts/paint-palace-grounds.mjs', '--check'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] });

// The ground follows the floors of the halls. They are read from the built models, and few halls may stand on a base higher than 1.8 m.
execFileSync(process.execPath, ['scripts/palaces/read-hall-floors.mjs', '--check'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] });
{
  const tiles = new Map(), soil = (x, z) => {
    const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), key = `chunks/height_${tx}_${tz}.bin`;
    if (!tiles.has(key)) tiles.set(key, read(key));
    const b = tiles.get(key), step = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14);
    return b.readInt16LE(16 + ((Math.round((z - tz * 1000) / step) + halo) * n + Math.round((x - tx * 1000) / step) + halo) * 2) / 10;
  };
  const { halls } = JSON.parse(fs.readFileSync(new URL('data/palaces/hall-floors.json', root)));
  const over = m => halls.filter(([floor, ...c]) => { for (let i = 0; i < c.length; i += 2) if (floor - soil(c[i], c[i + 1]) > m) return true; return false; }).length, high = over(1.8);
  assert.ok(halls.length > 500 && high < 135, `${high} halls of ${halls.length} stand too high above the ground`);
  assert.ok(over(6.5) === 0, 'a hall stands one storey above the ground, see scripts/palaces/lower-halls.mjs'); // 7.2 m before, 6.2 m is the pavilion in the pond
  console.log('halls over 1.8 m', high);
}

// 2. No heap of 2.5 m in front of Injeongjeon, where the visitor walks.
{
  const b = read('chunks/height_1_-2.bin'), n = b.readUInt16LE(12), halo = b.readUInt16LE(14), y = (x, z) => b.readInt16LE(16 + (((z + 2000) / 10 + halo) * n + (x - 1000) / 10 + halo) * 2) / 10;
  for (let z = -1440; z <= -1380; z += 10) for (let x = 1140; x < 1180; x += 10) assert.ok(Math.abs(y(x, z) - y(x + 10, z)) < .5, `step at ${x}, ${z}`);
}

// 3. What lies where. lat, lon of places everybody walks over.
const X = lon => (lon - 126.978) * 88237.38, Z = lat => (37.5665 - lat) * 110950;
const cover = (lat, lon) => {
  const x = X(lon), z = Z(lat), tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), b = read(`chunks/height_${tx}_${tz}.bin`);
  const step = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14);
  return b[16 + n * n * 2 + (Math.round((z - tz * 1000) / step) + halo) * n + Math.round((x - tx * 1000) / step) + halo];
};
for (const [name, lat, lon, want] of [
  ['Geunjeongjeon court', 37.5782, 126.9770, 6], ['Injeongjeon court', 37.5791, 126.9911, 6], ['Junghwajeon court', 37.5655, 126.9746, 6],
  ['Heungnyemun court', 37.5768, 126.9766, 34], ['east of Gyeonghoeru', 37.5795, 126.9767, 34], ['inside Donhwamun', 37.5781, 126.9901, 34], ['Seokjojeon garden side, a city street', 37.5672, 126.9769, 0],
]) assert.equal(cover(lat, lon), want, name);

// 4. The ribbons: 4 = left to the ground, 8 = stone. Both stay class 7, so people keep walking there.
const count = { 4: 0, 8: 0 };
for (let tx = -2; tx <= 4; tx++) for (let tz = -5; tz <= 1; tz++) {
  const b = read(`chunks/c_${tx}_${tz}.bin`), { roads } = decodeChunk(Uint8Array.from(b).buffer);
  for (const r of roads) if (r.c === 7 && r.flags & 12) { count[r.flags & 12]++; assert.ok(r.w > .5 && r.w < 12, 'width ' + r.w); }
}
assert.ok(count[4] > 60 && count[8] >= 8, JSON.stringify(count));
const worker = fs.readFileSync(new URL('src/chunk-worker.js', root), 'utf8');
assert.match(worker, /fw\?\.\(P, ry, r\.u\) \|\| \[P\]\) ribbon\(s, w, ry, \.\.\.s\.p \|\| \[rCol, e\]\)/);
assert.match(fs.readFileSync(new URL('public/structs/road-structs.js', root), 'utf8'), /\(P, dy, u\) => u \? u === 2 \? \[\] : \[Object\.assign\(P, \{ p: ROYAL \}\)\] : besideRoad\(/);

// 5. The measured crossings and lane lines beside the walls still fit the roads of their tile (public/structs/station-paint.js).
globalThis.fetch = async f => new Response(fs.readFileSync(f));
const { stationSignature } = await import('../public/structs/road-paint.js'), { STATIONS } = await import('../public/structs/station-paint.js');
const { hdChunk } = await import('../public/traffic-ext/hd-roads.js');
for (const key of ['-1,-3', '2,-3', '2,-2', '3,-4']) {
  const [tx, tz] = key.split(',').map(Number), { roads } = decodeChunk(Uint8Array.from(read(`chunks/c_${tx}_${tz}.bin`)).buffer);
  assert.equal(stationSignature({ tx, tz, roads }, await hdChunk({ tx, tz })), STATIONS[key].sig, 'street paint of tile ' + key);
}

// 6. The shader tells earth from slabs by colour, and rough granite by the third material.
const [r, g, b] = COVER_COL[34];
assert.ok(r / b > 1.42 && r / b < 1.58 && g < r, 'the terrain shader knows cover 34 by its red to blue');
assert.match(read('../data/shaders/streamer-shaders/terrain.1.glsl').toString(), /earth=S\(1\.36,1\.42,hue\)\*\(1\.-S\(1\.58,1\.64,hue\)\)/);
layLots(lotGrid, -1, -3);
const at = (x, z) => 4 * ((Math.floor(z / LOT_CELL) & 31) * 32 + (Math.floor(x / LOT_CELL) & 31));
assert.equal(lotGrid.image.data[at(X(126.9770), Z(37.5782)) + 1], 3, 'rough slabs before Geunjeongjeon');
assert.equal(lotGrid.image.data[at(X(126.9770), Z(37.5768)) + 1] === 3, false, 'none before Geunjeongmun');
console.log('palace-earth ok', count);
