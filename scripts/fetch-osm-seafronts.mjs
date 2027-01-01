#!/usr/bin/env node
// 지방 바닷가 산책로(해운대 마린시티,동백섬,미포, 광안리 민락,남천, 여수 종포,돌산): OSM(ODbL) 해안선(natural=coastline)과 보행 길(highway footway, pedestrian, path, cycleway)을
//   Overpass에서 받아 raw/osm/seafronts-korea.json 에 적음(gitignore). 선 고르기는 scripts/bake-seafronts.mjs. 이름 글은 저장하지 않음
import fs from 'node:fs';
// [id, 남, 서, 북, 동] 영역(추정: 해수욕장 둘레 해안 산책로가 있는 곳)
export const AREAS = [
  ['haeundae', 35.148, 129.135, 35.166, 129.178],
  ['gwangalli', 35.140, 129.105, 35.162, 129.138],
  ['yeosu', 34.722, 127.733, 34.748, 127.768],
];
const q = `[out:json][timeout:180];\n(` + AREAS.map(([, s, w, n, e]) => `way["natural"="coastline"](${s},${w},${n},${e});way["highway"~"^(footway|pedestrian|path|cycleway)$"](${s},${w},${n},${e});`).join('') + `);\nout geom tags;`;
let j = null;
for (let round = 0; round < 5 && !j; round++) {
  if (round) await new Promise(r => setTimeout(r, 60000));
  for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
    const r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-seafronts-fetch' } }).catch(e => ({ ok: false, status: String(e) }));
    if (!r.ok) { console.log(u, r.status); continue; }
    const t = await r.text(); let v = null;
    try { v = JSON.parse(t); } catch { console.log(u, 'not JSON:', t.slice(0, 160).replace(/\s+/g, ' ')); continue; }
    if (v.elements?.length > 20) { j = v; break; }
    console.log(u, 'too few elements', v.elements?.length);
  }
}
if (!j) process.exit(1);
const coast = [], walks = [];
for (const e of j.elements) {
  if (e.type !== 'way' || !e.geometry?.length) continue;
  const g = e.geometry.map(p => [+p.lon.toFixed(6), +p.lat.toFixed(6)]);
  if (e.tags?.natural === 'coastline') coast.push({ id: 'w' + e.id, g });
  else walks.push({ id: 'w' + e.id, hw: e.tags.highway, g });
}
fs.mkdirSync('raw/osm', { recursive: true });
fs.writeFileSync('raw/osm/seafronts-korea.json', JSON.stringify({ copyright: j.osm3s?.copyright, timestamp: j.osm3s?.timestamp_osm_base, areas: AREAS, coast, walks }));
console.log(`[fetch-osm-seafronts] coastline ${coast.length}, walkways ${walks.length} -> raw/osm/seafronts-korea.json`);
