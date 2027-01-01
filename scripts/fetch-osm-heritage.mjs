#!/usr/bin/env node
// 지방 유적,한옥 상가,바다 누각(OSM ODbL): Overpass에서 받아 raw/osm/heritage-korea.json 에 적음(gitignore). 이름 글은 저장하지 않음
//   고분: 경주 시내(반경 TUM_R m) tomb=tumulus 면(way 닫힌 고리)
//   한옥 상가: 황리단길 둘레(반경 SHOP_R m) shop=*, amenity=cafe|restaurant 점(종류만: c 카페, r 식당, s 가게)
//   바다 누각: PAVILIONS [id, 위도, 경도] 둘레 150 m 안 building 면(이름 정규식) + 다리 길(footway bridge, 이름 정규식)
// 가공: scripts/bake-heritage-sites.mjs
import fs from 'node:fs';
export const TUM = [35.836, 129.218], TUM_R = 5000, SHOP = [35.8372, 129.2105], SHOP_R = 700;
export const PAVILIONS = [['yeongildae', 36.0616, 129.383, '^영일대$', '^영일교$']];
const q = `[out:json][timeout:180];\n(way["tomb"="tumulus"](around:${TUM_R},${TUM[0]},${TUM[1]});`
  + `node["shop"](around:${SHOP_R},${SHOP[0]},${SHOP[1]});node["amenity"~"^(cafe|restaurant)$"](around:${SHOP_R},${SHOP[0]},${SHOP[1]});`
  + PAVILIONS.map(([, la, lo, b, w]) => `way["building"]["name"~"${b}"](around:150,${la},${lo});way["bridge"]["name"~"${w}"](around:150,${la},${lo});`).join('') + `);\nout geom tags;`;
let j = null;
for (let round = 0; round < 5 && !j; round++) {
  if (round) await new Promise(r => setTimeout(r, 60000));
  for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
    const r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-heritage-fetch' } }).catch(e => ({ ok: false, status: String(e) }));
    if (!r.ok) { console.log(u, r.status); continue; }
    const t = await r.text(); let v = null;
    try { v = JSON.parse(t); } catch { console.log(u, 'not JSON:', t.slice(0, 160).replace(/\s+/g, ' ')); continue; }
    if (v.elements?.length > 20) { j = v; break; }
    console.log(u, 'too few elements', v.elements?.length);
  }
}
if (!j) process.exit(1);
const ring = g => g && g.length >= 4 && g[0].lat === g.at(-1).lat && g[0].lon === g.at(-1).lon ? g.map(p => [+p.lon.toFixed(7), +p.lat.toFixed(7)]) : null;
const line = g => g.map(p => [+p.lon.toFixed(7), +p.lat.toFixed(7)]);
const tumuli = [], shops = [], pavilions = PAVILIONS.map(([id]) => ({ id, ring: null, bridge: null }));
for (const e of j.elements) {
  const t = e.tags || {};
  if (e.type === 'way' && t.tomb === 'tumulus') { const r = ring(e.geometry); if (r) tumuli.push({ id: 'w' + e.id, g: r }); continue; }
  if (e.type === 'node' && (t.shop || t.amenity === 'cafe' || t.amenity === 'restaurant')) { shops.push({ id: 'n' + e.id, p: [+e.lon.toFixed(7), +e.lat.toFixed(7)], k: t.amenity === 'cafe' ? 'c' : t.amenity === 'restaurant' ? 'r' : 's' }); continue; }
  if (e.type !== 'way') continue;
  PAVILIONS.forEach(([, , , b, w], i) => {
    if (t.building && new RegExp(b).test(t.name || '')) pavilions[i].ring ||= ring(e.geometry);
    if (t.bridge && new RegExp(w).test(t.name || '')) pavilions[i].bridge ||= line(e.geometry);
  });
}
tumuli.sort((a, b) => a.id.localeCompare(b.id)); shops.sort((a, b) => a.id.localeCompare(b.id));
fs.mkdirSync('raw/osm', { recursive: true });
fs.writeFileSync('raw/osm/heritage-korea.json', JSON.stringify({ copyright: j.osm3s?.copyright, timestamp: j.osm3s?.timestamp_osm_base, tum: [TUM, TUM_R], shop: [SHOP, SHOP_R], tumuli, shops, pavilions }));
console.log(`[fetch-osm-heritage] ${tumuli.length} tumuli, ${shops.length} shops, pavilions ${pavilions.map(p => `${p.id}:${!!p.ring}/${!!p.bridge}`).join(' ')} -> raw/osm/heritage-korea.json`);
