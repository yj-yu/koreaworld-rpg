#!/usr/bin/env node
// Bakes the light shape of the street's small saloon car into public/visit/reserve/grounds/wreck.js: the old car in the lane of the mock town.
//   One mesh with the rest of the town, so the car costs no draw call. Paint is dulled and dusty (estimated). Usage: node scripts/bake-reserve-wreck.mjs
import fs from 'node:fs';
globalThis.fetch = async u => new Response(fs.readFileSync('public/' + u));
const { setFleetSpecs } = await import('../src/fleet/specs.js'), { loadTrafficPack } = await import('../src/fleet/models.js');
setFleetSpecs(JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8')).fleetSpecs);
const pack = await loadTrafficPack('models/traffic-pack.fmb'), key = Object.keys(pack.models).find(k => /^sedan_c:.*~far$/.test(k)), g = pack.getGeo(pack.models[key]);
const { position: P, normal: N, color: C } = g.attributes, I = g.index ? [...g.index.array] : [...Array(P.count).keys()], seen = new Map(), v = [], idx = [], dull = [.30, .32, .33];
for (const i of I) {
  let c = [C.getX(i), C.getY(i), C.getZ(i)]; if (Math.min(...c) > .5) c = dull; // the white body becomes faded silver
  const dust = .16 * Math.max(0, N.getY(i)); c = c.map((q, k) => q * (1 - dust) + [.38, .33, .25][k] * dust);
  const r = [...[P.getX(i), P.getY(i), P.getZ(i)].map(q => Math.round(q * 1000)), ...[N.getX(i), N.getY(i), N.getZ(i)].map(q => Math.round(q * 127)), ...c.map(q => Math.round(Math.sqrt(Math.min(1, Math.max(0, q))) * 255))], k = r.join();
  if (!seen.has(k)) { seen.set(k, seen.size); v.push(r); } idx.push(seen.get(k));
}
const pos = new Int16Array(v.flatMap(r => r.slice(0, 3))), nor = new Int8Array(v.flatMap(r => r.slice(3, 6))), col = new Uint8Array(v.flatMap(r => r.slice(6))), b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
fs.writeFileSync('public/visit/reserve/grounds/wreck.js', `// Written by scripts/bake-reserve-wreck.mjs from ${key} of models/traffic-pack.fmb. pos: mm, nor: 1/127, col: square root of linear light, idx: triangles
export const WRECK = {\n  pos: '${b64(pos)}',\n  nor: '${b64(nor)}',\n  col: '${b64(col)}',\n  idx: '${b64(new Uint16Array(idx))}',\n};\n`);
console.log(key, v.length, 'points', idx.length / 3, 'triangles', fs.statSync('public/visit/reserve/grounds/wreck.js').size, 'bytes');
