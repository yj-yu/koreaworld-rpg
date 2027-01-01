// Junction name plates outside Seoul in play: the real road tiles, the real traffic manager and the committed names in provincial towns.
// The plates carry the names of the junctions around the player, in the mesh that draws the Seoul plates. Nothing is asked for on the
// Seoul map. Run: node tests/junction-names-live.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { regionalCity } from './helpers/regional-city.mjs';
import { decodeTile, tileOf } from '../public/traffic-ext/junction-names/codec.js';
import { REACH } from '../public/traffic-ext/junction-names/index.js';

const { origin: O } = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), xz = (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];
const TOWNS = [['Jinju', 35.1805, 128.1200, 2], ['Andong', 36.5630, 128.7000, 1], ['Suncheon', 34.9545, 127.4870, 2], ['Daejeon', 36.3515, 127.3845, 6]];
const city = await regionalCity(), serve = globalThis.fetch, asked = [];
globalThis.fetch = url => { if (String(url).includes('junction-names')) asked.push(String(url).split('/').pop()); return serve(url); };
try {
  const mesh = () => city.traffic.root.getObjectByName('traffic-road-signs'), meshes = () => { let n = 0; city.traffic.root.traverse(o => { if (/sign|plate|junction/.test(o.name)) n++; }); return n; };
  city.st.pos.set(0, 0, 0); // City Hall, Seoul
  for (let k = 0; k < 40; k++) { city.traffic.update(1 / 30, city.st.pos, null, null); if (k % 8 === 0) await new Promise(r => setTimeout(r, 5)); }
  const seoul = city.traffic.getSignalState().junctions, list = JSON.parse(fs.readFileSync('public/data/intersections.json', 'utf8')).rows, before = meshes();
  assert.ok(seoul.length > 5 && seoul.every(n => list.some(r => r[0] === n)), 'Seoul plates come from the Seoul list');
  assert.deepEqual(asked, [], 'nothing is asked for on the Seoul map');
  for (const [town, lat, lon, least] of TOWNS) {
    const [x, z] = xz(lat, lon), rows = [];
    await city.go([x, z]);
    for (let k = 0; k < 60; k++) { city.traffic.update(1 / 30, city.st.pos, null, null); if (k % 8 === 0) await new Promise(r => setTimeout(r, 5)); }
    const { junctions, activeHeads } = city.traffic.getSignalState(), lights = city.lights().filter(L => Math.hypot(L[0] - x, L[1] - z) < 650);
    for (const id of new Set([tileOf(x - 700, z - 700), tileOf(x + 700, z - 700), tileOf(x - 700, z + 700), tileOf(x + 700, z + 700)])) {
      const f = `public/data/junction-names/${id}.json`;
      if (fs.existsSync(f)) rows.push(...decodeTile(id, JSON.parse(fs.readFileSync(f, 'utf8'))).filter(r => Math.hypot(r[2] - x, r[3] - z) < 600));
    }
    const lit = rows.filter(r => lights.some(L => Math.hypot(L[0] - r[2], L[1] - r[3]) < REACH));
    console.log(`[info] ${town}: ${lights.length} lights, ${rows.length} names within 600 m, ${lit.length} at a light, plates: ${[...new Set(junctions)].join(', ')}`);
    assert.ok(new Set(junctions).size >= least, `${town}: ${junctions.length} plates`);
    assert.ok(junctions.length <= 48 && mesh().count === activeHeads + junctions.length, 'in the mesh of the Seoul plates');
    assert.equal(meshes(), before, 'no sign mesh of its own');
  }
  assert.ok(asked.length <= 1 + TOWNS.length * 4 && new Set(asked).size === asked.length, 'each file once: ' + asked);
} finally { globalThis.fetch = serve; city.close(); }
console.log('[PASS] junction names: plates in provincial towns, none asked for in Seoul');
