#!/usr/bin/env node
// 지방 국립대 4곳(경북대 대구, 부산대 부산, 전남대 광주, 충남대 대전) 캠퍼스 윤곽(OSM amenity=university), 운동장(leisure=pitch/track/stadium),
//   정문 후보(barrier=gate, entrance=main; 정문 표시 1 = 이름이 정문, 2 = entrance=main만), 캠퍼스 안길(highway service,residential,unclassified,tertiary,living_street,pedestrian; 터널,다리,면 뺌, ODbL)를 Overpass에서 받아 raw/osm/campuses-korea.json으로 저장한다 (scripts/fetch-osm-fuel-charging.mjs와 같은 방식, Copy-First).
//   [BLDG-A] V37: 이름에 정문이 든 요금소(barrier=toll_booth)도 정문 후보(경북대 정문은 OSM에 문 점이 없고 '정문 요금소'만 있음; 추정 정문은 북문 상가 길이었음)
//   다음 단계: node scripts/bake-regional-campuses.mjs
//   이름 글은 저장하지 않음: 캠퍼스 윤곽은 이름이 그 대학인 것만 고를 때만 쓰고(name 일치 여부 1|0만 남김), 운동장은 종류,sport,윤곽만, 문은 위치,정문 표시(1 정문 이름, 2 entrance=main, 0)만
import fs from 'node:fs';
// [id, 중심 위도, 경도, 이름 일치 정규식(고를 때만, 저장 안 함)]
const U = [['knu', 35.8889, 128.6103, /경북대학교|Kyungpook/], ['pnu', 35.2332, 129.0798, /부산대학교|Pusan National/], ['jnu', 35.1762, 126.9076, /전남대학교|Chonnam/], ['cnu', 36.3685, 127.346, /충남대학교|Chungnam National/]];
const R = 1600;
const q = `[out:json][timeout:240];
(${U.map(([, la, lo]) => `nwr["amenity"="university"](around:${R},${la},${lo});nwr["leisure"~"^(pitch|track|stadium)$"](around:${R},${la},${lo});node["barrier"="gate"](around:${R},${la},${lo});node["barrier"="toll_booth"]["name"~"정문"](around:${R},${la},${lo});node["entrance"="main"](around:${R},${la},${lo});way["highway"~"^(service|residential|unclassified|tertiary|living_street|pedestrian)$"](around:${R},${la},${lo});`).join('')});
out geom tags;`;
// 서버가 200으로 XML 오류문을 줄 때가 있어 JSON으로 풀리는 답만 받음
let j = null;
for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
  const r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-campus-fetch' } }).catch(e => ({ ok: false, status: String(e) }));
  if (r.ok) { const t = await r.text(); try { j = JSON.parse(t); break; } catch { console.log(u, 'not JSON:', t.slice(0, 200).replace(/\s+/g, ' ')); continue; } }
  console.log(u, r.status);
}
if (!j) process.exit(1);
const out = [];
const ring = e => e.geometry ? e.geometry.map(p => [+p.lon.toFixed(6), +p.lat.toFixed(6)]) : null;
for (const e of j.elements) {
  const t = e.tags || {}, nm = `${t.name || ''} ${t['name:en'] || ''} ${t['name:ko'] || ''}`;
  if (t.amenity === 'university') {
    // 관계(multipolygon)는 바깥 고리 조각들을 그대로(굽기에서 이어 붙임)
    const parts = e.type === 'relation' ? (e.members || []).filter(m => m.role === 'outer' && m.geometry).map(m => m.geometry.map(p => [+p.lon.toFixed(6), +p.lat.toFixed(6)])) : [ring(e)];
    if (!parts.length || !parts[0]) continue;
    out.push({ k: 'u', ids: U.filter(u => u[3].test(nm)).map(u => u[0]), parts });
  } else if (t.highway) {
    // 캠퍼스 안길: 종류 0 일반(residential,unclassified,tertiary,living_street), 1 service(주차 통로,진입로 뺌), 2 보행(pedestrian). 폭 태그(m 숫자)만, 없으면 0
    if (t.highway === 'service' && /parking_aisle|driveway|drive-through/.test(t.service || '')) continue;
    if (t.tunnel && t.tunnel !== 'no' || t.bridge && t.bridge !== 'no' || t.area === 'yes') continue;
    const g = ring(e); if (!g || g.length < 2) continue;
    const w = parseFloat(t.width);
    out.push({ k: 'r', kind: t.highway === 'service' ? 1 : t.highway === 'pedestrian' ? 2 : 0, w: Number.isFinite(w) && w > 1 && w < 30 ? w : 0, g });
  } else if (t.leisure) {
    const g = ring(e); if (!g) continue;
    out.push({ k: t.leisure === 'track' ? 't' : t.leisure === 'stadium' ? 's' : 'p', sport: String(t.sport || '').split(';')[0].slice(0, 16), closed: e.type === 'way' && g.length > 3 && g[0][0] === g[g.length - 1][0] && g[0][1] === g[g.length - 1][1] ? 1 : 0, g });
  } else if (e.type === 'node') {
    // main: 1 이름이 정문(캠퍼스 정문), 2 entrance=main만(대개 건물 현관), 0 그 밖
    out.push({ k: 'g', main: /정문|main gate/i.test(nm) ? 1 : t.entrance === 'main' ? 2 : 0, la: +e.lat.toFixed(6), lo: +e.lon.toFixed(6) });
  }
}
fs.mkdirSync('raw/osm', { recursive: true });
fs.writeFileSync('raw/osm/campuses-korea.json', JSON.stringify({ copyright: j.osm3s?.copyright, timestamp: j.osm3s?.timestamp_osm_base, campuses: U.map(([id, la, lo]) => [id, la, lo]), elements: out }));
const c = k => out.filter(e => e.k === k).length;
console.log(`[fetch-osm-campuses] university areas ${c('u')} (${out.filter(e => e.k === 'u' && e.ids.length).length} named match), pitches ${c('p')}, tracks ${c('t')}, stadiums ${c('s')}, ways ${c('r')}, gates ${c('g')} (${out.filter(e => e.k === 'g' && e.main === 1).length} named main gate, ${out.filter(e => e.k === 'g' && e.main === 2).length} entrance=main) -> raw/osm/campuses-korea.json`);
