#!/usr/bin/env node
// 지방 7개 광역,특별자치시 옛 도심(반경 3 km)의 작은 공원(OSM leisure=park, ODbL): Overpass에서 면(way, multipolygon relation 바깥 고리)을 받아
//   raw/osm/small-parks-korea.json 에 적음(gitignore). 넓이 거르기(1 ha 미만)는 scripts/bake-small-parks.mjs에서. 이름 글은 저장하지 않음
import fs from 'node:fs';
// [id, 위도, 경도] 옛 도심 가운데(추정: 원도심 구청,중심 상가 둘레)
export const DOWNTOWNS = [
  ['busan', 35.1035, 129.0345], ['daegu', 35.869, 128.596], ['incheon', 37.4745, 126.627], ['gwangju', 35.147, 126.918],
  ['daejeon', 36.328, 127.428], ['ulsan', 35.555, 129.3215], ['sejong', 36.6015, 127.2965],
];
const R = 3000;
const q = `[out:json][timeout:180];\n(` + DOWNTOWNS.map(([, la, lo]) => `way["leisure"="park"](around:${R},${la},${lo});relation["leisure"="park"]["type"="multipolygon"](around:${R},${la},${lo});`).join('') + `);\nout geom tags;`;
let j = null;
for (let round = 0; round < 5 && !j; round++) {
  if (round) await new Promise(r => setTimeout(r, 60000));
  for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
    const r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-small-parks-fetch' } }).catch(e => ({ ok: false, status: String(e) }));
    if (!r.ok) { console.log(u, r.status); continue; }
    const t = await r.text(); let v = null;
    try { v = JSON.parse(t); } catch { console.log(u, 'not JSON:', t.slice(0, 160).replace(/\s+/g, ' ')); continue; }
    if (v.elements?.length > 20) { j = v; break; }
    console.log(u, 'too few elements', v.elements?.length);
  }
}
if (!j) process.exit(1);
// 면 = 꼭짓점 [경도, 위도] 고리(닫힌 것만), relation은 바깥(outer) 고리마다
const parks = [], seen = new Set();
const ring = g => g && g.length >= 4 && g[0].lat === g.at(-1).lat && g[0].lon === g.at(-1).lon ? g.map(p => [+p.lon.toFixed(6), +p.lat.toFixed(6)]) : null;
for (const e of j.elements) {
  const id = e.type[0] + e.id; if (seen.has(id)) continue; seen.add(id);
  if (e.type === 'way') { const r = ring(e.geometry); if (r) parks.push({ id, g: r }); }
  else for (const m of e.members || []) if (m.type === 'way' && m.role === 'outer') { const r = ring(m.geometry); if (r) parks.push({ id: id + ':' + m.ref, g: r }); }
}
fs.mkdirSync('raw/osm', { recursive: true });
fs.writeFileSync('raw/osm/small-parks-korea.json', JSON.stringify({ copyright: j.osm3s?.copyright, timestamp: j.osm3s?.timestamp_osm_base, downtowns: DOWNTOWNS, radius: R, parks }));
console.log(`[fetch-osm-small-parks] ${parks.length} park rings -> raw/osm/small-parks-korea.json`);
