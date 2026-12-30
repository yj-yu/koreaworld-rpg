// More shop names for busy streets outside Seoul: public/korea/sn_{x}_{z}.json, one file for 4 km (8 x 8 tiles)
//   The building tiles (m_*.bin, scripts/upgrade-korea-signs.mjs) keep at most 80 shops for each 500 m tile, clinics first, so the middle of a
//   city lost most of its shops and nearly all of its clothes shops: Chungjangno in Gwangju has about 600 at street level. Only those full tiles
//   get more. Tiles below the limit already hold their whole street.
//   First the national shop register: ground floor, then floor not given, then the second and third floor, which is the order the walls are
//   filled in. Overture Maps places come before the upper floors.
//   A name is written as on the sign: a branch name is cut off, and a chain that registers under its company gets the name of the chain.
//   Places of Overture whose address was not found all lie on one point, the middle of their district: a point with more than CROWD places is
//   left out. Schools, colleges and offices of the state filed under a trade are left out too.
//   A name that is already there within SAME metres (the same, or one inside the other) is left out. No name is made up.
// Sources: 소상공인시장진흥공단 상가(상권)정보 (KOGL type 1), Overture Maps Foundation (CDLA Permissive 2.0, some ODbL).
// Use: python3 scripts/fetch-shop-register.py ZIP && python3 scripts/fetch-overture-places.py 2026-11-18.0 korea && node scripts/build-regional-shops.mjs [--dry]
import fs from 'node:fs';
import readline from 'node:readline';
import zlib from 'node:zlib';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { cleanSignName } from './lib/sign-names.mjs';
import { shopTrade } from './lib/overture-trades.mjs';
import { offCity, registerName, registerTrade } from './lib/register-shops.mjs';

const DRY = process.argv.includes('--dry'), FULL = 80, MORE = +(process.argv.find(a => a.startsWith('--more='))?.slice(7) || 480), STEP = 4, CROWD = 4, SAME = 60, PUBLIC = /(대학교?|학교|보건소|보건지소|[시군구도]청|행정복지센터|주민센터|경찰서|소방서|우체국|교회|성당)$/; // positions in quarter metres
const IN = process.argv.find(a => a.startsWith('--in='))?.slice(5) || 'raw/overture/places-korea.json';
const REG = process.argv.find(a => a.startsWith('--register='))?.slice(11) || 'raw/shops/register-korea.jsonl';
const { origin: O, chunks } = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const { rows, release } = JSON.parse(fs.readFileSync(IN, 'utf8'));

const found = new Map(); // tile -> candidates
const tileOf = (lat, lon) => {
  const x = (lon - O.lon) * O.kx, z = -(lat - O.lat) * O.kz, tx = Math.floor(x / CHUNK_SIZE), tz = Math.floor(z / CHUNK_SIZE);
  return [x - tx * CHUNK_SIZE, z - tz * CHUNK_SIZE, tx + ',' + tz];
};
function candidate(lat, lon, trade, name, order) {
  name = offCity(name);
  if (!/[가-힣]/.test(name) || name.length > 12 || Buffer.byteLength(name) > 36 || PUBLIC.test(name)) return;
  const [x, z, key] = tileOf(lat, lon);
  if (chunks[key] || !full.has(key)) return;
  found.has(key) || found.set(key, []);
  found.get(key).push({ x, z, trade, name, order });
}

// The shops of the building tiles. full: tile -> [x, z, name] where all 80 places are taken
const full = new Map(), maps = fs.readdirSync('public/korea').filter(f => /^m_.*\.bin$/.test(f)).map(f => f.slice(2, -4));
for (const key of maps) {
  const [gx, gz] = key.split('_').map(Number), raw = zlib.inflateRawSync(fs.readFileSync(`public/korea/m_${key}.bin`));
  const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  for (let slot = 0; slot < 1024; slot++) {
    let o = d.getUint32(4 + slot * 4, true); const end = d.getUint32(8 + slot * 4, true);
    if (end <= o + 2) continue;
    let n = d.getUint16(o, true); o += 2;
    while (n--) { const corners = d.getUint16(o, true) & 15; o += 4 + (corners ? corners * 4 : 6); }
    if (o >= end || (n = raw[o++]) < FULL) continue;
    const names = [];
    while (n--) { const l = raw[o + 5]; names.push([d.getUint16(o, true) / 64 - 250, d.getUint16(o + 2, true) / 64 - 250, raw.toString('utf8', o + 6, o + 6 + l)]); o += 6 + l; }
    full.set((gx * 32 + (slot & 31)) + ',' + (gz * 32 + (slot >> 5)), names);
  }
}

const crowd = new Map(), spot = (lat, lon) => lat.toFixed(5) + ',' + lon.toFixed(5);
for (const [lat, lon] of rows) crowd.set(spot(lat, lon), (crowd.get(spot(lat, lon)) || 0) + 1);
for (const [lat, lon, kind, raw, sure] of rows) {
  const trade = shopTrade(kind);
  if (trade !== undefined && raw.length <= 16 && crowd.get(spot(lat, lon)) <= CROWD) candidate(lat, lon, trade, cleanSignName(raw), 3 - sure);
}
const ORDER = [1, 0, 4, 5]; // floor not given, first, second, third
const lines = [], near = new Map(); // near: words of the addresses of a full tile
for await (const line of readline.createInterface({ input: fs.createReadStream(REG) })) {
  const row = JSON.parse(line), key = tileOf(row[0], row[1])[2];
  if (!full.has(key)) continue;
  near.has(key) || near.set(key, new Set());
  for (const w of row[8]) near.get(key).add(w);
  row.push(key); lines.push(row);
}
for (const [key, words] of near) near.set(key, [...words].sort((a, b) => b.length - a.length));
for (const [lat, lon, floor, group, kind, sort, raw, branch, places, key] of lines)
  candidate(lat, lon, registerTrade(group, kind, sort), registerName(raw, branch, places, near.get(key)), ORDER[floor]);

let shops = 0, bytes = 0, capped = 0, big = 0;
const made = new Map(); // file -> { tile number in it: rows }
for (const [at, names] of [...full].sort((a, b) => a[0] < b[0] ? -1 : 1)) {
  const [tx, tz] = at.split(',').map(Number), add = [];
  const known = q => names.some(([x, z, m]) => (m === q.name || q.name.length > 2 && m.includes(q.name) || m.length > 2 && q.name.includes(m)) && Math.hypot(x - q.x, z - q.z) < SAME);
  for (const q of (found.get(at) || []).sort((a, b) => a.order - b.order || a.x - b.x || a.z - b.z || (a.name < b.name ? -1 : 1))) {
    if (known(q)) continue;
    if (add.length === MORE) { capped++; break; }
    names.push([q.x, q.z, q.name]); add.push([Math.round(q.x * STEP), Math.round(q.z * STEP), q.trade, q.name]);
  }
  if (!add.length) continue;
  const key = (tx >> 3) + '_' + (tz >> 3);
  made.has(key) || made.set(key, {});
  made.get(key)[(tz & 7) << 3 | tx & 7] = add; shops += add.length;
}
const files = [...made.keys()].sort();
if (!DRY) for (const f of fs.readdirSync('public/korea')) if (/^(ps|sn)_.*\.json$/.test(f)) fs.unlinkSync('public/korea/' + f);
for (const key of files) {
  const text = JSON.stringify(made.get(key)), n = zlib.gzipSync(text).length;
  bytes += n; big = Math.max(big, n);
  if (!DRY) fs.writeFileSync(`public/korea/sn_${key}.json`, text);
}
if (!DRY) {
  const at = 'public/data/korea-atlas.json', atlas = JSON.parse(fs.readFileSync(at, 'utf8'));
  delete atlas.psTiles;
  atlas.shopTiles = files.flatMap(f => f.split('_').map(Number));
  fs.writeFileSync(at, JSON.stringify(atlas));
}
console.log(`overture ${release}: ${shops} more shops in ${full.size} full tiles, ${capped} of them cut off at ${MORE}, ${files.length} files, ${(bytes / 1024).toFixed(0)} KB gzip, the largest ${(big / 1024).toFixed(0)} KB${DRY ? ' (dry run)' : ''}`);
