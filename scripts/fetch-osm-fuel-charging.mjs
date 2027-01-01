#!/usr/bin/env node
// 전국 주유소(OSM amenity=fuel)와 전기차,수소 충전소(amenity=charging_station, ODbL) 위치를 Overpass에서 받아 raw/osm/fuel-charging-korea.json으로 저장한다.
// scripts/fetch-osm-emergency.mjs와 같은 방식(Copy-First). 다음 단계: node scripts/bake-regional-chargers.mjs
// 이름,상표(brand, operator, name) 같은 자유 글은 저장하지 않음: 종류, 위치, 자리 수(capacity), 수소 여부, 건물 안(indoor/covered/level)만
import fs from 'node:fs';
const B = '(33.0,124.5,38.7,131.0)';
const q = `[out:json][timeout:300];
(nwr["amenity"="fuel"]${B};nwr["amenity"="charging_station"]${B};);
out center tags;`;
let r;
for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
  r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-fuel-charging-fetch' } }).catch(e => ({ ok: false, status: String(e) }));
  if (r.ok) break; console.log(u, r.status);
}
if (!r.ok) process.exit(1);
const j = JSON.parse(await r.text()), out = [];
for (const e of j.elements) {
  const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon, t = e.tags || {}; if (la == null) continue;
  const cap = parseInt(t.capacity, 10), h2 = t['fuel:h2'] === 'yes' || t['fuel:hydrogen'] === 'yes' || t.hydrogen === 'yes' ? 1 : 0;
  const inside = t.indoor === 'yes' || t.covered === 'yes' || /^-|^[1-9]/.test(t.level || '') || t.location === 'underground' ? 1 : 0;
  out.push([t.amenity === 'fuel' ? 'f' : 'c', +la.toFixed(6), +lo.toFixed(6), Number.isFinite(cap) ? Math.min(cap, 99) : 0, h2, inside, e.type[0]]);
}
fs.mkdirSync('raw/osm', { recursive: true });
fs.writeFileSync('raw/osm/fuel-charging-korea.json', JSON.stringify({ copyright: j.osm3s?.copyright, timestamp: j.osm3s?.timestamp_osm_base, cols: ['kind f|c', 'lat', 'lon', 'capacity (0 unknown)', 'hydrogen 1|0', 'indoor/covered/level 1|0', 'osm type n|w|r'], elements: out }));
console.log(`[fetch-osm-fuel-charging] ${out.filter(e => e[0] === 'f').length} fuel, ${out.filter(e => e[0] === 'c').length} charging (${out.filter(e => e[0] === 'c' && e[4]).length} hydrogen, ${out.filter(e => e[0] === 'c' && e[5]).length} indoor) -> raw/osm/fuel-charging-korea.json`);
