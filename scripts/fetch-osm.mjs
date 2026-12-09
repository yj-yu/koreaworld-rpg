// 관악구 OSM 데이터 받기 (Overpass) → raw/osm.json
// 경계는 관악구 관계, 건물,길은 경계를 감싼 네모 전체 (가장자리가 비어 보이지 않게)
import fs from 'node:fs';
const B = '37.432,126.894,37.498,126.993';
const q = `[out:json][timeout:240];
area["name"="관악구"]["admin_level"]["boundary"="administrative"]->.g;
(
  relation(pivot.g);
  way["building"](${B});
  way["highway"](${B});
  way["natural"~"water|wood|scrub|bare_rock"](${B});
  way["landuse"~"forest|grass|park|cemetery|recreation_ground"](${B});
  way["leisure"~"park|pitch|golf_course"](${B});
  way["waterway"](${B});
  way["amenity"="university"](${B});
  relation["natural"~"wood|water"](${B});
  relation["landuse"~"forest"](${B});
  node["place"~"neighbourhood|quarter|suburb"](${B});
  node["railway"="station"](${B});
  node["natural"="peak"](${B});
);
out geom;`;
let r;
for (const [i,u] of ['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter'].entries()) { if (i) await new Promise(s=>setTimeout(s, 8000*i));
 r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'gwanak-world-prototype' } }).catch(e=>({ok:false,status:e.message,text:async()=>''}));
 if (r.ok) break; console.log(u, r.status); }
const t = await r.text();
if (!r.ok) { console.log(r.status, t.slice(0, 500)); process.exit(1); }
fs.writeFileSync('raw/osm.json', t);
const j = JSON.parse(t);
const c = {};
for (const e of j.elements) { const k = e.type + ':' + (e.tags?.building ? 'building' : e.tags?.highway ? 'highway' : 'other'); c[k] = (c[k] || 0) + 1; }
console.log((t.length / 1e6).toFixed(1) + 'MB', c);
