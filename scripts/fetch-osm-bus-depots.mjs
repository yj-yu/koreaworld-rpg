#!/usr/bin/env node
// [BLDG-A] V46 전국 버스 차고지 후보(OpenStreetMap, ODbL) 윤곽을 Overpass에서 받아 raw/osm/bus-depots-korea.json으로 저장한다.
//   이름에 '차고지'가 든 면, amenity=bus_station 면, landuse=depot 면, amenity=bus_depot 면. 이름은 저장하지 않고 플래그만 남김:
//   depotName('차고지'), nameBus('버스'), nameOther(화물,트럭,물류,택시,건설기계: 버스 차고지가 아님).
// 다음 단계: node scripts/bake-bus-depots.mjs (차고지 안 시내버스 줄 세우기, 밤에만, 추정 배치)
import fs from 'node:fs';
const q = `[out:json][timeout:240];
(way["name"~"차고지"](33.0,124.5,38.7,131.0);way["amenity"="bus_station"](33.0,124.5,38.7,131.0);way["landuse"="depot"](33.0,124.5,38.7,131.0);way["amenity"="bus_depot"](33.0,124.5,38.7,131.0););
out geom tags;`;
let r;
for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
  r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-bus-depot-fetch' } }).catch(e => ({ ok: false, status: String(e) }));
  if (r.ok) break; console.log(u, r.status);
}
if (!r.ok) process.exit(1);
// 굽기에 쓰는 태그만 남긴다(자유 글인 이름은 저장하지 않음: 저장소 문장부호 검사 대상이고 상호일 수 있음)
const j = JSON.parse(await r.text()), keep = ['amenity', 'landuse', 'railway', 'bus', 'access'];
for (const e of j.elements) { const t = e.tags || {}, o = {}; for (const k of keep) if (t[k]) o[k] = t[k]; const nm = t.name || ''; if (/차고지/.test(nm)) o.depotName = 'yes'; if (/버스/.test(nm)) o.nameBus = 'yes'; if (/화물|트럭|물류|택시|건설기계/.test(nm)) o.nameOther = 'yes'; e.tags = o; }
fs.mkdirSync('raw/osm', { recursive: true }); fs.writeFileSync('raw/osm/bus-depots-korea.json', JSON.stringify({ copyright: j.osm3s?.copyright, timestamp: j.osm3s?.timestamp_osm_base, elements: j.elements }));
console.log(`[fetch-osm-bus-depots] ${j.elements.length} ways -> raw/osm/bus-depots-korea.json`);
