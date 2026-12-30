// More shop names for full tiles outside Seoul (public/korea/sn_*.json, scripts/build-regional-shops.mjs).   node tests/regional-shop-names.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createKoreaStreamer } from '../src/korea-stream.js';

const DIR = 'public/korea', files = fs.readdirSync(DIR).filter(f => f.startsWith('sn_'));
const atlas = JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')), listed = new Set();
for (let i = 0; i < atlas.shopTiles.length; i += 2) listed.add(`sn_${atlas.shopTiles[i]}_${atlas.shopTiles[i + 1]}.json`);
assert.deepEqual([...listed].sort(), [...files].sort(), 'the map catalogue lists every file');

// 1. Every row: a place inside its tile, a trade, a short name in Korean without the signs the project does not use
let shops = 0;
for (const f of files) for (const [slot, rows] of Object.entries(JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')))) {
  assert.ok(+slot >= 0 && +slot < 64 && rows.length > 0 && rows.length <= 480, `${f} ${slot}: ${rows.length}`);
  const at = new Map();
  for (const [x, z, , name] of rows) {
    for (const [a, b] of at.get(name) || []) assert.ok(Math.hypot(x - a, z - b) > 236, `${f} ${slot}: ${name} twice within 59 m`);
    at.set(name, [...at.get(name) || [], [x, z]]);
  }
  for (const [x, z, trade, name] of rows) {
    assert.ok(x >= 0 && x <= 2000 && z >= 0 && z <= 2000 && trade >= 0 && trade < 6 && Number.isInteger(trade), `${f} ${slot} ${name}`);
    assert.ok(/[가-힣]/.test(name) && name.length < 13 && !/[\u00b7\u2013\u2014]/.test(name) && !/(대학교?|학교|보건소|[시군구]청)$/.test(name), name);
    shops++;
  }
}
assert.ok(shops > 600000, `shops ${shops}`);

// 2. The stream adds them behind the shops of the building tile, and a missing file leaves the street as it was
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const tile = (lat, lon) => [Math.floor((lon - O.lon) * O.kx / 500), Math.floor(-(lat - O.lat) * O.kz / 500)];
const real = globalThis.fetch;
async function signs(lat, lon, broken) {
  globalThis.fetch = async url => {
    const s = String(url), i = s.indexOf('korea/'), j = s.indexOf('data/'), f = path.join('public', i >= 0 ? s.slice(i) : j >= 0 ? s.slice(j) : 'none');
    return broken && s.includes('sn_') || !fs.existsSync(f) ? new Response(null, { status: 404 }) : new Response(fs.readFileSync(f));
  };
  try {
    const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
    await kr.readyP;
    return (await kr.buildChunk(...tile(lat, lon))).signs;
  } finally { globalThis.fetch = real; }
}
const all = await signs(35.8693, 128.596), few = await signs(35.8693, 128.596, true);
assert.ok(few.length >= 70 && few.length <= 96, `without the file ${few.length}`);
assert.ok(all.length > few.length + 300 && all.length <= 600, `Dongseong-ro ${few.length} -> ${all.length}`);
assert.deepEqual(all.slice(0, few.length), few, 'the first shops stay the same');
const [tx, tz] = tile(35.8693, 128.596);
assert.ok(all.every(s => s[0] > tx * 500 - 9 && s[0] < tx * 500 + 509 && s[1] > tz * 500 - 9 && s[1] < tz * 500 + 509));
console.log(`[PASS] regional-shop-names ${shops} shops in ${files.length} files, Dongseong-ro ${few.length} -> ${all.length}`);
