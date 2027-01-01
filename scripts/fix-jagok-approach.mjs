// node scripts/fix-jagok-approach.mjs [--write]
// Jagok-ro, Segokcheon to Heolleung-ro 569-gil. HD lane links 1 and 2 in
// both directions hit these footprints including the 2.5 m shuttle's outer lane (#24).
// The Segok Prugio frontage and Secheon Park are visible in the imagery.
// The long narrow blocks crossing the street do not match either side.
// Esri World Imagery for visual comparison only, acquisition date unknown.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/17/50803/111809
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/17/50804/111809
// OpenStreetMap contributors, ODbL https://www.openstreetmap.org/#map=18/37.4660/127.0949
// Ways 522332639 / 1509569952 are ordinary roads, only 969131797 / 1509569954 cross the stream.
// Keep both road polylines and traffic indices. Splitting the bridge needs separate grading.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';
import { isHiddenFootprint, propHostTest } from './lib/carriageway-buildings.mjs';
import { updateArchStorefrontCoverage } from './lib/arch-storefronts.mjs';
import { hideBuildings } from './lib/hide-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks');
const manTxt = fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'), manifest = JSON.parse(manTxt);
const ck = '20,22', meta = manifest.chunks[ck], file = path.join(DIR, meta.file), buf = fs.readFileSync(file);
const dec = decodeChunk(buf), indices = [24, 25, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 48, 49, 50, 54, 55];
if (indices.every(i => isHiddenFootprint(dec.buildings[i].pts))) {
  console.log('Jagok-ro already clear');
} else {
  const sha = createHash('sha256').update(buf).digest('hex');
  assert.equal(sha, 'a4b333d0971d611b7d4959a2f8309f259fd989bf8c6b8e7a03ab2fa0e1d611c9', 'Recheck changed footprints, bridge extent and HD alignment before applying');
  const hosts = propHostTest(ROOT, manifest.origin);
  const targets = indices.map(bi => {
    const { pts: P, h } = dec.buildings[bi];
    assert.ok(!isHiddenFootprint(P) && !hosts(P), 'Check attached prop at ' + bi);
    let cx = 0, cz = 0;
    for (let j = 0; j < P.length; j += 2) { cx += P[j]; cz += P[j + 1]; }
    return { ck, bi, P, h, cx: cx * 2 / P.length, cz: cz * 2 / P.length };
  });
  // All four signs are over 50 m west. Every target is at least 48 m from a tile boundary.
  const signs = JSON.parse(fs.readFileSync(path.join(DIR, meta.sFile), 'utf8'));
  assert.ok(signs.every(([x]) => x < 10200), 'review changed signs');
  if (process.argv.includes('--write')) {
    for (const p of ['chunks/' + meta.file, 'data/arch-map/index.json', 'data/arch-inst/20_22.bin', 'data/building-archetypes.json']) {
      assert.ok(!fs.lstatSync(path.join(ROOT, 'public', p)).isSymbolicLink(), 'Stage a regular local copy of ' + p);
    }
    const chunks = new Map([[ck, { ck, meta, dec, buf }]]);
    hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'jagok' });
    // hideBuildings updates instance and archetype counts. Synchronize their derived coverage.
    const file = path.join(ROOT, 'public/data/building-archetypes.json');
    const cat = JSON.parse(fs.readFileSync(file));
    const counts = new Map(cat.archetypes.map(a => [a.id, a.activatedAdditional]));
    const { records, files, bytes } = cat.instanceData;
    updateArchStorefrontCoverage(cat, counts, {}, records, files, bytes);
    fs.writeFileSync(file, JSON.stringify(cat, null, 2) + '\n');
  } else console.log('Jagok-ro', targets.length, 'crossing footprints. Pass --write to update.');
}
