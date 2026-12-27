// More shop names for busy streets outside Seoul: public/korea/ps_{gx}_{gz}.json
//   The building tiles (m_*.bin, scripts/upgrade-korea-signs.mjs) keep at most 80 shops for each 500 m tile, so the middle of a city lost most of
//   its names. Only those full tiles get more, from Overture Maps places. Tiles below the limit already hold their whole street.
//   Places whose address was not found all lie on one point, the middle of their district: a point with more than CROWD places is left out.
//   Schools, colleges and offices of the state filed under a trade are left out too.
//   A name that is already there (the same, or one inside the other) is left out. No name is made up.
// Source: Overture Maps Foundation (CDLA Permissive 2.0, some ODbL).
// Use: python3 scripts/fetch-overture-places.py 2026-11-18.0 korea && node scripts/build-regional-shops.mjs [--dry]
import fs from 'node:fs';
import zlib from 'node:zlib';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { cleanSignName } from './lib/sign-names.mjs';
import { shopTrade } from './lib/overture-trades.mjs';

const DRY = process.argv.includes('--dry'), FULL = 80, MORE = 80, STEP = 4, CROWD = 4, PUBLIC = /(대학교?|학교|보건소|보건지소|[시군구도]청|행정복지센터|주민센터|경찰서|소방서|우체국|교회|성당)$/; // positions in quarter metres
const IN = process.argv.find(a => a.startsWith('--in='))?.slice(5) || 'raw/overture/places-korea.json';
const { origin: O, chunks } = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const { rows, release } = JSON.parse(fs.readFileSync(IN, 'utf8'));

const crowd = new Map(), spot = (lat, lon) => lat.toFixed(5) + ',' + lon.toFixed(5);
for (const [lat, lon] of rows) crowd.set(spot(lat, lon), (crowd.get(spot(lat, lon)) || 0) + 1);
const found = new Map(); // tile -> candidates
for (const [lat, lon, kind, raw, sure] of rows) {
  const trade = shopTrade(kind), name = trade === undefined || raw.length > 16 ? '' : cleanSignName(raw);
  if (!/[가-힣]/.test(name) || Buffer.byteLength(name) > 36 || PUBLIC.test(name) || crowd.get(spot(lat, lon)) > CROWD) continue;
  const x = (lon - O.lon) * O.kx, z = -(lat - O.lat) * O.kz, tx = Math.floor(x / CHUNK_SIZE), tz = Math.floor(z / CHUNK_SIZE);
  if (chunks[tx + ',' + tz]) continue;
  const key = tx + ',' + tz; found.has(key) || found.set(key, []);
  found.get(key).push({ x: x - tx * CHUNK_SIZE, z: z - tz * CHUNK_SIZE, trade, name, sure });
}

let shops = 0, tiles = 0, bytes = 0;
const files = [];
for (const f of fs.readdirSync('public/korea').filter(f => /^m_.*\.bin$/.test(f))) {
  const [gx, gz] = f.slice(2, -4).split('_').map(Number), raw = zlib.inflateRawSync(fs.readFileSync('public/korea/' + f));
  const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), out = {};
  for (let slot = 0; slot < 1024; slot++) {
    let o = d.getUint32(4 + slot * 4, true); const end = d.getUint32(8 + slot * 4, true);
    if (end <= o + 2) continue;
    let n = d.getUint16(o, true); o += 2;
    while (n--) { const corners = d.getUint16(o, true) & 15; o += 4 + (corners ? corners * 4 : 6); }
    if (o >= end || (n = raw[o++]) < FULL) continue;
    const names = [];
    while (n--) { const l = raw[o + 5]; names.push(raw.toString('utf8', o + 6, o + 6 + l)); o += 6 + l; }
    const known = s => names.some(m => m === s || s.length > 2 && m.includes(s) || m.length > 2 && s.includes(m)), add = [];
    for (const s of (found.get((gx * 32 + (slot & 31)) + ',' + (gz * 32 + (slot >> 5))) || []).sort((a, b) => b.sure - a.sure || a.x - b.x || a.z - b.z)) {
      if (add.length === MORE) break;
      if (known(s.name)) continue;
      names.push(s.name); add.push([Math.round(s.x * STEP), Math.round(s.z * STEP), s.trade, s.name]);
    }
    if (add.length) { out[slot] = add; shops += add.length; tiles++; }
  }
  if (!Object.keys(out).length) continue;
  const text = JSON.stringify(out); bytes += zlib.gzipSync(text).length; files.push(gx + '_' + gz);
  if (!DRY) fs.writeFileSync(`public/korea/ps_${gx}_${gz}.json`, text);
}
if (!DRY) {
  const at = 'public/data/korea-atlas.json', atlas = JSON.parse(fs.readFileSync(at, 'utf8'));
  for (const f of fs.readdirSync('public/korea')) if (/^ps_.*\.json$/.test(f) && !files.includes(f.slice(3, -5))) fs.unlinkSync('public/korea/' + f);
  atlas.psTiles = files.flatMap(f => f.split('_').map(Number));
  fs.writeFileSync(at, JSON.stringify(atlas));
}
console.log(`overture ${release}: ${shops} more shops in ${tiles} full tiles, ${files.length} files, ${(bytes / 1024).toFixed(0)} KB gzip${DRY ? ' (dry run)' : ''}`);
