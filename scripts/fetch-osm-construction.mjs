#!/usr/bin/env node
// 전국 공사장(OSM landuse=construction, ODbL) 윤곽을 Overpass에서 받아 raw/osm/construction-korea.json으로 저장한다.
// 다음 단계: node scripts/bake-site-vehicles.mjs (공사장 안 덤프트럭,소형 굴착기 자리, 추정 배치)
import fs from 'node:fs';
const q = `[out:json][timeout:240];
(way["landuse"="construction"](33.0,124.5,38.7,131.0);relation["landuse"="construction"](33.0,124.5,38.7,131.0););
out geom tags;`;
let r;
for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
  r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-construction-fetch' } }).catch(e => ({ ok: false, status: String(e) }));
  if (r.ok) break; console.log(u, r.status);
}
if (!r.ok) process.exit(1);
// 굽기에 쓰는 태그(opening_date)만 남긴다: 이름 등 자유 글은 저장하지 않음(저장소 문장부호 검사 대상, 쓰지 않는 자료)
const j = JSON.parse(await r.text());
for (const e of j.elements) { e.tags = e.tags?.opening_date ? { opening_date: e.tags.opening_date } : {}; for (const m of e.members || []) delete m.ref; }
fs.mkdirSync('raw/osm', { recursive: true }); fs.writeFileSync('raw/osm/construction-korea.json', JSON.stringify({ copyright: j.osm3s?.copyright, timestamp: j.osm3s?.timestamp_osm_base, elements: j.elements }));
console.log(`[fetch-osm-construction] ${j.elements.length} sites -> raw/osm/construction-korea.json`);
