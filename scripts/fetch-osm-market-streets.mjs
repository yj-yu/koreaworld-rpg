#!/usr/bin/env node
// 지방 전통시장 골목 차양 줄,입구 문(public/props/market-streets.js) 범위: Overpass(OSM, ODbL)에서 부산 자갈치시장, 광주 대인시장 면(landuse=commercial 또는 retail, 이름 그대로)과
//   대인시장 문 어귀 점(교차로 이름 '대인시장 …문…', '…입구', 주차장 입구 제외)을 받아 raw/osm/market-streets-korea.json 에 적음(gitignore). 다음: node scripts/bake-market-streets.mjs
//   이름 글은 저장하지 않음(고르기에만 씀). 2026-12 OSM: 자갈치시장 면 way 502017125(위키데이터 Q490809), 대인시장 면 way 485774207, 대인시장 문 교차로 점 3개
//   대구 서문시장은 면이 없어 public/props/market-arcades.js 원을 그대로 씀(이 자료에 없음)
import fs from 'node:fs';
// [id, 이름, 상자(남, 서, 북, 동)]
export const M = [
  ['jagalchi', '자갈치시장', [35.09, 129.02, 35.1, 129.04]],
  ['daein', '대인시장', [35.145, 126.905, 35.16, 126.925]],
];
const q = `[out:json][timeout:120];\n(` + M.map(([, nm, b]) => `way["name"="${nm}"]["landuse"~"^(commercial|retail)$"](${b.join(',')});node["junction"]["name"~"^${nm} "](${b.join(',')});`).join('') + `);\nout geom tags;`;
let j = null;
for (let round = 0; round < 5 && !j; round++) {
  if (round) await new Promise(r => setTimeout(r, 60000));
  for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
    const r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-market-streets-fetch' } }).catch(e => ({ ok: false, status: String(e) }));
    if (!r.ok) { console.log(u, r.status); continue; }
    const t = await r.text(); let v = null;
    try { v = JSON.parse(t); } catch { console.log(u, 'not JSON:', t.slice(0, 160).replace(/\s+/g, ' ')); continue; }
    // 두 시장 면이 다 든 답만(빈 답 서버 거름)
    if (M.every(([, nm]) => v.elements?.some(e => e.type === 'way' && e.tags?.name === nm))) { j = v; break; }
    console.log(u, 'incomplete');
  }
}
if (!j) process.exit(1);
const g6 = p => [+p.lon.toFixed(6), +p.lat.toFixed(6)];
const out = Object.fromEntries(M.map(([id]) => [id, { areas: [], gates: [] }])), st = {};
for (const e of j.elements) {
  const nm = e.tags?.name || '', m = M.find(([, n]) => nm === n || nm.startsWith(n + ' '));
  if (!m) continue;
  if (e.type === 'way' && e.geometry?.length >= 4) out[m[0]].areas.push(e.geometry.map(g6));
  // 문 어귀 점: 이름에 '문' 또는 '입구'(주차장 입구 제외)
  else if (e.type === 'node' && /문|입구/.test(nm) && !/주차/.test(nm)) out[m[0]].gates.push(g6(e));
  else continue;
  st[m[0]] = `${out[m[0]].areas.length} areas, ${out[m[0]].gates.length} gate points`;
}
for (const o of Object.values(out)) { o.areas.sort((a, b) => a[0][0] - b[0][0] || a[0][1] - b[0][1]); o.gates.sort((a, b) => a[0] - b[0] || a[1] - b[1]); }
fs.mkdirSync('raw/osm', { recursive: true });
fs.writeFileSync('raw/osm/market-streets-korea.json', JSON.stringify({ copyright: j.osm3s?.copyright, timestamp: j.osm3s?.timestamp_osm_base, ids: M.map(m => m[0]), markets: out }));
console.log('[fetch-osm-market-streets]', JSON.stringify(st), '-> raw/osm/market-streets-korea.json');
