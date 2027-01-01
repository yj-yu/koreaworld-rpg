#!/usr/bin/env node
// 지방 큰 전통시장 4곳(대구 서문시장, 부산 국제시장, 광주 양동시장, 대전 중앙시장) 범위: Overpass(OSM, ODbL)에서
//   그 이름의 면(way/relation, landuse=retail 또는 amenity=marketplace)과 '시장 이름 + 지구' 같은 시장 점(amenity=marketplace node)을 받아 raw/osm/market-gates-korea.json 에 적음(gitignore).
//   다음 단계: node scripts/bake-market-gates.mjs. 이름 글은 저장하지 않음(고르기에만 씀): 시장 id별 면 꼭짓점 [경도, 위도]와 점만
//   2026-12 OSM: 국제시장,양동시장은 landuse=retail 면, 서문시장은 시장 점과 지구 점, 대전 중앙시장은 면,점 없음(정류장 이름뿐: 원 추정은 public/props/market-arcades.js)
import fs from 'node:fs';
// [id, 이름, 상자(남, 서, 북, 동)]
const M = [
  ['seomun', '서문시장', [35.85, 128.56, 35.89, 128.6]],
  ['gukje', '국제시장', [35.09, 129.01, 35.11, 129.04]],
  ['yangdong', '양동시장', [35.14, 126.89, 35.165, 126.91]],
  ['jungang', '중앙시장', [36.32, 127.42, 36.34, 127.44]],
];
const q = `[out:json][timeout:120];\n` + M.map(([, nm, b]) => `(way["name"="${nm}"]["landuse"="retail"](${b.join(',')});way["name"="${nm}"]["amenity"="marketplace"](${b.join(',')});relation["name"="${nm}"]["landuse"="retail"](${b.join(',')});node["amenity"="marketplace"]["name"~"^${nm}"](${b.join(',')}););out geom tags;`).join('\n');
// 서버 셋을 돌아가며 최대 5바퀴(바퀴 사이 60초), JSON으로 풀리고 서문시장 점(위키데이터 붙은 큰 점)이 든 답만 받음(빈 답 서버 거름)
let j = null;
for (let round = 0; round < 5 && !j; round++) {
  if (round) await new Promise(r => setTimeout(r, 60000));
  for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
    const r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-market-gates-fetch' } }).catch(e => ({ ok: false, status: String(e) }));
    if (!r.ok) { console.log(u, r.status); continue; }
    const t = await r.text(); let v = null;
    try { v = JSON.parse(t); } catch { console.log(u, 'not JSON:', t.slice(0, 200).replace(/\s+/g, ' ')); continue; }
    if (v.elements.some(e => e.type === 'node' && e.tags?.name === '서문시장')) { j = v; break; }
    console.log(u, 'incomplete, no Seomun market node');
  }
}
if (!j) process.exit(1);
const g6 = p => [+p.lon.toFixed(6), +p.lat.toFixed(6)];
const out = Object.fromEntries(M.map(([id]) => [id, { areas: [], points: [] }])), st = {};
const seen = new Set();
for (const e of j.elements) {
  const key = e.type + e.id, nm = e.tags?.name || '';
  if (seen.has(key)) continue; seen.add(key);
  const m = M.find(([, n]) => nm === n || (e.type === 'node' && nm.startsWith(n)));
  if (!m) continue;
  const o = out[m[0]];
  if (e.type === 'node') { o.points.push(g6(e)); st[m[0] + 'Pt'] = (st[m[0] + 'Pt'] || 0) + 1; }
  else if (e.type === 'way' && e.geometry?.length >= 4) { o.areas.push(e.geometry.map(g6)); st[m[0] + 'Area'] = (st[m[0] + 'Area'] || 0) + 1; }
  else if (e.type === 'relation') for (const mb of e.members || []) if (mb.role === 'outer' && mb.geometry?.length >= 4) { o.areas.push(mb.geometry.map(g6)); st[m[0] + 'Area'] = (st[m[0] + 'Area'] || 0) + 1; }
}
fs.mkdirSync('raw/osm', { recursive: true });
fs.writeFileSync('raw/osm/market-gates-korea.json', JSON.stringify({ copyright: j.osm3s?.copyright, timestamp: j.osm3s?.timestamp_osm_base, ids: M.map(m => m[0]), markets: out }));
console.log(`[fetch-osm-market-gates] ${JSON.stringify(st)} -> raw/osm/market-gates-korea.json`);
