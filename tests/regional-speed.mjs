// The baked posted speed limits outside Seoul (public/data/regional-speed, scripts/bake-regional-speed.mjs).
//  1. bake --check: the committed tiles, index and report are what the bake writes from the committed OSM snapshot
//  2. every file has the declared shape, no sample lies on the Seoul map (Seoul keeps public/data/speed-limits.json)
//  3. size: what a player downloads and keeps stays small
//  4. coverage per province, and known limits at known places
// Run: node tests/regional-speed.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { decodeSpeed } from '../public/traffic-ext/speed-survey/codec.js';
import { limitAt } from '../public/traffic-ext/speed-survey/core.js';
import { validateTile, validateIndex, validateCoverage } from '../scripts/lib/regional-speed/schema.mjs';
import { decodeSnapshot } from '../scripts/lib/regional-speed/snapshot.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';

const root = new URL('../', import.meta.url), DIR = new URL('public/data/regional-speed/', root), json = f => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
execFileSync(process.execPath, ['scripts/bake-regional-speed.mjs', '--check'], { cwd: root, stdio: 'pipe' });
console.log('[PASS] 1. bake --check');

const files = readdirSync(DIR), index = json('public/data/regional-speed/index.json'), report = json('data/roads/regional-speed-coverage.json'), note = json('data/roads/osm-maxspeed-kr.json');
const { chunks } = json('public/chunks/manifest.json');
validateIndex(index, files); validateCoverage(report);
let samples = 0, bytes = 0, largest = 0;
for (const id of index.tiles) {
  const b = readFileSync(new URL(id + '.bin', DIR)), S = validateTile(id, b);
  assert.ok(existsSync(new URL(`public/korea/r_${id}.bin`, root)), 'a road tile under ' + id);
  for (const s of S) assert.ok(!chunks[Math.floor(s.x / 500) + ',' + Math.floor(s.z / 500)], 'no sample on the Seoul map');
  samples += S.length; bytes += b.length; largest = Math.max(largest, b.length);
}
bytes += readFileSync(new URL('index.json', DIR)).length;
assert.deepEqual([samples, bytes, largest], [report.samples, report.bytes, report.largest], 'the report counts these files');
const ways = decodeSnapshot(readFileSync(new URL('data/roads/osm-maxspeed-kr.bin.gz', root)));
assert.equal(ways.length, note.waysKept); assert.equal(note.license, 'ODbL-1.0'); assert.equal(report.osmBase, note.osmBase);
const broken = Buffer.from(readFileSync(new URL(index.tiles[0] + '.bin', DIR))); broken[broken.length - 1] = 0x0c; // 120 km/h, on no Korean sign
assert.throws(() => validateTile(index.tiles[0], broken));
assert.throws(() => validateIndex({ ...index, tiles: index.tiles.slice(1) }, files), /differ/);
console.log(`[PASS] 2. ${index.tiles.length} tiles, ${samples} samples, ${ways.length} OSM ways`);

// one tile is asked for as the player nears it, four are kept: a quarter of a second on a slow phone line
assert.ok(largest < 40_000, `largest tile ${largest} bytes`);
assert.ok(bytes < 2_000_000, `all tiles ${bytes} bytes`);
assert.ok(readFileSync(new URL('index.json', DIR)).length < 6_000);
console.log(`[PASS] 3. largest tile ${(largest / 1000).toFixed(1)} kB, all ${(bytes / 1e6).toFixed(2)} MB`);

// main roads with a posted limit: a floor under what the bake reached, so that a wrong match or a lost box shows
const FLOOR = { 부산: .18, 대구: .3, 인천: .2, 광주: .3, 대전: .3, 울산: .4, 세종: .2, 경기: .4, 강원: .5, 충북: .45, 충남: .55, 전북: .4, 전남: .3, 경북: .45, 경남: .3, 제주: .1 };
for (const [name, share] of Object.entries(FLOOR)) {
  const r = report.provinces[name];
  assert.ok(r.mainShare >= share, `${name}: ${r.mainShare} of the main roads`);
  assert.ok(r.matchRate >= .8, `${name}: ${r.matchRate} of the tagged OSM length found its road`);
}
assert.ok(report.total.matchRate >= .88 && report.total.mainShare >= .4);
const tiles = new Map(), tileAt = (gx, gz) => {
  const id = gx + '_' + gz;
  if (!tiles.has(id)) tiles.set(id, index.tiles.includes(id) ? decodeSpeed(readFileSync(new URL(id + '.bin', DIR))) : null);
  return tiles.get(id);
};
// limits found within 15 m of a place, over all directions
const near = (lat, lon) => { const [x, z] = xz(lon, lat), out = new Set(); for (let a = 0; a < 8; a++) for (let d = -15; d <= 15; d += 3) { const ux = Math.cos(a * Math.PI / 8), uz = Math.sin(a * Math.PI / 8), v = limitAt(tileAt, x - uz * d, z + ux * d, ux, uz); if (v) out.add(v); } return [...out]; };
for (const [name, lat, lon, kmh] of [
  ['Seohaean Expressway', 37.2791, 126.8979, 110], ['Jungbu Expressway', 37.4222, 127.2982, 110], ['Jungang Expressway', 37.2564, 128.0459, 100], ['Yeongdong Expressway', 37.7705, 128.8170, 100],
  ['national road 32 past Yesan', 36.6777, 126.8296, 80], ['national road 35 into Gangneung', 37.7436, 128.8583, 80], ['Sajik-daero, Cheongju', 36.6362, 127.4813, 50], ['Gangnam-ro back street, Jinju', 35.1842, 128.0944, 30],
]) assert.ok(near(lat, lon).includes(kmh), `${name}: ${kmh}, found ${near(lat, lon)}`);
console.log(`[PASS] 4. ${(report.total.mainShare * 100).toFixed(0)} % of main road length posted, ${(report.total.matchRate * 100).toFixed(0)} % of the tagged length matched, eight known places`);
