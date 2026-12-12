#!/usr/bin/env node
// [BLDG-A] V51 Busan port freight anchors from OpenStreetMap (ODbL) via Overpass -> raw/osm/port-freight-busan.json:
//   motorway junction nodes (highway=motorway_junction) and port or container terminal areas (landuse=port, industrial=port,
//   landuse=harbour, or a landuse=industrial way whose name says container terminal or pier) in the Busan, Gimhae and Yangsan box.
//   Names are not stored (free text, may be a company name): only flags ic (name ends in IC), jc (JC or junction), term
//   (container terminal words), pier (pier words).
// Next: node scripts/bake-port-freight.mjs
import fs from 'node:fs';
const B = '(34.98,128.70,35.50,129.20)';
const q = `[out:json][timeout:180];
(node["highway"="motorway_junction"]${B};way["landuse"="port"]${B};way["industrial"="port"]${B};way["landuse"="harbour"]${B};
way["landuse"="industrial"]["name"~"컨테이너|터미널|부두|Container|Terminal"]${B};);
out geom tags;`;
let r;
for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
  r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-port-freight-fetch' } }).catch(e => ({ ok: false, status: String(e) }));
  if (r.ok) break; console.log(u, r.status);
}
if (!r.ok) process.exit(1);
const j = JSON.parse(await r.text()), keep = ['highway', 'landuse', 'industrial', 'ref'];
for (const e of j.elements) {
  const t = e.tags || {}, o = {}, nm = t.name || '';
  for (const k of keep) if (t[k]) o[k] = t[k];
  if (/IC$|IC\b|나들목/i.test(nm)) o.ic = 'yes';
  if (/JC|분기점|Junction/i.test(nm)) o.jc = 'yes';
  if (/컨테이너|터미널|Container|Terminal/i.test(nm)) o.term = 'yes';
  if (/부두|Pier|Wharf/i.test(nm)) o.pier = 'yes';
  e.tags = o;
}
fs.mkdirSync('raw/osm', { recursive: true });
fs.writeFileSync('raw/osm/port-freight-busan.json', JSON.stringify({ copyright: j.osm3s?.copyright, timestamp: j.osm3s?.timestamp_osm_base, elements: j.elements }));
const c = k => j.elements.filter(e => e.type === k).length;
console.log(`[fetch-osm-port-freight] ${c('node')} junction nodes, ${c('way')} port ways -> raw/osm/port-freight-busan.json`);
