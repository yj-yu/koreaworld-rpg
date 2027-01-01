#!/usr/bin/env node
// 전국 소방서(OSM amenity=fire_station)와 병원(amenity=hospital, ODbL) 위치를 Overpass에서 받아 raw/osm/emergency-korea.json으로 저장한다.
// scripts/fetch-osm-construction.mjs와 같은 방식(Copy-First). 다음 단계: node scripts/bake-regional-emergency.mjs
import fs from 'node:fs';
const B = '(33.0,124.5,38.7,131.0)';
const q = `[out:json][timeout:240];
(nwr["amenity"="fire_station"]${B};nwr["amenity"="hospital"]${B};);
out center tags;`;
let r;
for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
  r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-emergency-fetch' } }).catch(e => ({ ok: false, status: String(e) }));
  if (r.ok) break; console.log(u, r.status);
}
if (!r.ok) process.exit(1);
// 굽기에 쓰는 태그(amenity, emergency)만 남긴다: 이름 등 자유 글은 저장하지 않음
const j = JSON.parse(await r.text()), out = [];
for (const e of j.elements) {
  const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon; if (la == null) continue;
  out.push([e.tags.amenity === 'fire_station' ? 'f' : 'h', +la.toFixed(6), +lo.toFixed(6), e.tags.emergency === 'yes' ? 1 : e.tags.emergency === 'no' ? -1 : 0]);
}
fs.mkdirSync('raw/osm', { recursive: true }); fs.writeFileSync('raw/osm/emergency-korea.json', JSON.stringify({ copyright: j.osm3s?.copyright, timestamp: j.osm3s?.timestamp_osm_base, cols: ['kind f|h', 'lat', 'lon', 'emergency 1|0|-1'], elements: out }));
console.log(`[fetch-osm-emergency] ${out.filter(e => e[0] === 'f').length} fire stations, ${out.filter(e => e[0] === 'h').length} hospitals (${out.filter(e => e[0] === 'h' && e[3] > 0).length} emergency=yes) -> raw/osm/emergency-korea.json`);
