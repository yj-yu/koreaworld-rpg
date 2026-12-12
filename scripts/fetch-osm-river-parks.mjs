#!/usr/bin/env node
// 지방 강변 공원 4곳(울산 태화강, 대구 금호강, 광주 영산강, 대전 갑천): 강 중심선(waterway=river, 이름이 그 강), 강에서 220 m 안 산책,자전거 길
//   (highway cycleway, footway, path, pedestrian; 다리,터널,계단,보도,횡단보도 뺌), 250 m 안 운동 기구 자리(leisure=fitness_station), 의자(amenity=bench)를
//   Overpass(OSM, ODbL)에서 받아 raw/osm/river-parks-korea.json 에 적음(gitignore). 다음 단계: node scripts/bake-river-parks.mjs
//   이름 글은 저장하지 않음: 강 이름은 고르기에만 씀. 길은 종류(0 자전거, 1 보행), 폭 태그(m 숫자, 없으면 0), 포장 여부(1 포장, 0 비포장/모름), 점만
import fs from 'node:fs';
// [id, 강 이름, 상자(남, 서, 북, 동)]
const R = [
  ['taehwa', '태화강', [35.45, 129.15, 35.62, 129.42]],
  ['geumho', '금호강', [35.8, 128.45, 35.97, 128.75]],
  ['yeongsan', '영산강', [35.05, 126.7, 35.26, 126.95]],
  ['gapcheon', '갑천', [36.28, 127.3, 36.45, 127.45]],
];
const q = `[out:json][timeout:300];
${R.map(([id, nm, b]) => `way["waterway"="river"]["name"="${nm}"](${b.join(',')})->.${id};
.${id} out geom tags;
(way(around.${id}:220)["highway"~"^(cycleway|footway|path|pedestrian)$"];node(around.${id}:250)["leisure"="fitness_station"];way(around.${id}:250)["leisure"="fitness_station"];node(around.${id}:250)["amenity"="bench"];);
out geom tags;`).join('\n')}`;
// 서버 셋을 돌아가며 최대 5바퀴(바퀴 사이 60초), JSON으로 풀리고 강 넷 모두 중심선이 있는 답만 받음
let j = null;
for (let round = 0; round < 5 && !j; round++) {
  if (round) await new Promise(r => setTimeout(r, 60000));
  for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
    const r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-river-parks-fetch' } }).catch(e => ({ ok: false, status: String(e) }));
    if (!r.ok) { console.log(u, r.status); continue; }
    const t = await r.text(); let v = null;
    try { v = JSON.parse(t); } catch { console.log(u, 'not JSON:', t.slice(0, 200).replace(/\s+/g, ' ')); continue; }
    const miss = R.filter(([, nm]) => !v.elements.some(e => e.tags?.waterway === 'river' && e.tags?.name === nm)).map(([id]) => id);
    if (!miss.length) { j = v; break; }
    console.log(u, 'incomplete, no centreline for', miss.join(','));
  }
}
if (!j) process.exit(1);
const g6 = e => e.geometry.map(p => [+p.lon.toFixed(6), +p.lat.toFixed(6)]);
const out = { rivers: {}, paths: [], fitness: [], benches: [] }, st = { river: 0, path: 0, skipPath: 0, fitness: 0, bench: 0 };
const seen = new Set();
for (const e of j.elements) {
  const t = e.tags || {}, key = e.type + e.id;
  if (seen.has(key)) continue; seen.add(key);
  if (t.waterway === 'river') {
    const r = R.find(([, nm]) => nm === t.name); if (!r || !e.geometry) continue;
    (out.rivers[r[0]] ||= []).push(g6(e)); st.river++;
  } else if (t.highway) {
    if (!e.geometry || e.geometry.length < 2) continue;
    // 보도(footway=sidewalk), 횡단보도(crossing), 다리,터널,면,계단은 강변 공원 길이 아님
    if ((t.bridge && t.bridge !== 'no') || (t.tunnel && t.tunnel !== 'no') || t.area === 'yes' || t.highway === 'steps' || /^(sidewalk|crossing|traffic_island|access_aisle)$/.test(t.footway || '')) { st.skipPath++; continue; }
    const w = parseFloat(t.width), paved = /^(asphalt|concrete|paved|paving_stones|concrete:plates)$/.test(t.surface || '') ? 1 : 0;
    const kind = t.highway === 'cycleway' || t.bicycle === 'designated' ? 0 : 1;
    out.paths.push({ kind, w: Number.isFinite(w) && w > 0.8 && w < 12 ? w : 0, paved, g: g6(e) }); st.path++;
  } else if (t.leisure === 'fitness_station') {
    const p = e.type === 'node' ? [+e.lon.toFixed(6), +e.lat.toFixed(6)] : e.geometry ? g6(e)[0] : null;
    if (p) { out.fitness.push(p); st.fitness++; }
  } else if (t.amenity === 'bench' && e.type === 'node') { out.benches.push([+e.lon.toFixed(6), +e.lat.toFixed(6)]); st.bench++; }
}
fs.mkdirSync('raw/osm', { recursive: true });
fs.writeFileSync('raw/osm/river-parks-korea.json', JSON.stringify({ copyright: j.osm3s?.copyright, timestamp: j.osm3s?.timestamp_osm_base, ids: R.map(r => r[0]), ...out }));
console.log(`[fetch-osm-river-parks] ${JSON.stringify(st)} -> raw/osm/river-parks-korea.json`);
