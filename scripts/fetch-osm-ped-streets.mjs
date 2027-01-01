#!/usr/bin/env node
// 지방 도심 보행 거리 4곳(대구 동성로, 부산 광복로, 광주 충장로, 대전 은행동 으능정이 거리): Overpass(OSM, ODbL)에서 그 이름 길(highway)을 받아
//   raw/osm/ped-streets-korea.json 에 적음(gitignore). 다음 단계: node scripts/bake-ped-streets.mjs
//   이름 글은 저장하지 않음(고르기에만 씀): 거리 id별 길 종류, 폭 태그(m, 없으면 0), 면 여부, 꼭짓점 [경도, 위도]
import fs from 'node:fs';
// [BLDG-B] --set more: more streets (M_MORE) to raw/osm/ped-streets-more-korea.json (scripts/bake-ped-streets.mjs --set more); the four
//   streets above and their raw file stay as they are. Cheongju Seongan-gil (gpu-a shots-1215-d): the OSM pedestrian ways of the V73
//   car-free zone by their names (Seongan-ro, Jungang-ro and the Sangdang-ro side lanes), in the zone's box
const MORE = process.argv.includes('--set') && process.argv[process.argv.indexOf('--set') + 1] === 'more';
const M_MORE = [['seongan', '^(성안로|중앙로|상당로55번길|상당로81번길|상당로91번길)$', [36.630, 127.482, 36.641, 127.495]]];
// [id, 이름 정규식(정확히), 상자(남, 서, 북, 동)]
const M0 = [
  ['dongseong', '^동성로$', [35.86, 128.59, 35.875, 128.6]],
  ['gwangbok', '^광복로$', [35.095, 129.025, 35.103, 129.04]],
  ['chungjang', '^충장로$', [35.143, 126.905, 35.155, 126.92]],
  ['eunhaeng', '^(중앙로164번길|중앙로204번길|으능정이 스카이로드)$', [36.325, 127.42, 36.333, 127.435]],
];
const M = MORE ? M_MORE : M0;
const q = `[out:json][timeout:120];\n` + M.map(([, nm, b]) => `way["highway"]["name"~"${nm}"](${b.join(',')});out geom tags;`).join('\n');
// 서버 셋을 돌아가며 최대 5바퀴(바퀴 사이 60초), JSON으로 풀리고 네 거리 모두 길이 있는 답만 받음
let j = null;
for (let round = 0; round < 5 && !j; round++) {
  if (round) await new Promise(r => setTimeout(r, 60000));
  for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
    const r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-ped-streets-fetch' } }).catch(e => ({ ok: false, status: String(e) }));
    if (!r.ok) { console.log(u, r.status); continue; }
    const t = await r.text(); let v = null;
    try { v = JSON.parse(t); } catch { console.log(u, 'not JSON:', t.slice(0, 200).replace(/\s+/g, ' ')); continue; }
    const miss = M.filter(([, nm]) => !v.elements.some(e => new RegExp(nm).test(e.tags?.name || ''))).map(([id]) => id);
    if (!miss.length) { j = v; break; }
    console.log(u, 'incomplete, no ways for', miss.join(','));
  }
}
if (!j) process.exit(1);
const out = Object.fromEntries(M.map(([id]) => [id, []])), st = {};
const seen = new Set();
for (const e of j.elements) {
  if (seen.has(e.id) || !e.geometry || e.geometry.length < 2) continue; seen.add(e.id);
  const m = M.find(([, nm]) => new RegExp(nm).test(e.tags?.name || '')); if (!m) continue;
  const t = e.tags, w = parseFloat(t.width);
  out[m[0]].push({ hw: t.highway, w: Number.isFinite(w) && w > 1 && w < 40 ? w : 0, area: t.area === 'yes' ? 1 : 0, g: e.geometry.map(p => [+p.lon.toFixed(6), +p.lat.toFixed(6)]) });
  st[m[0]] = (st[m[0]] || 0) + 1;
}
fs.mkdirSync('raw/osm', { recursive: true });
fs.writeFileSync(MORE ? 'raw/osm/ped-streets-more-korea.json' : 'raw/osm/ped-streets-korea.json', JSON.stringify({ copyright: j.osm3s?.copyright, timestamp: j.osm3s?.timestamp_osm_base, ids: M.map(m => m[0]), streets: out }));
console.log(`[fetch-osm-ped-streets] ${JSON.stringify(st)} -> raw/osm/ped-streets${MORE ? '-more' : ''}-korea.json`);
