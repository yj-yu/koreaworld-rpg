// Puts Suseo Station (public/models/heroes/suseo-station.glb) on the map:
//   1. landmarks-meta.json: near model, colliders, far silhouette
//   2. world-static.json: hero row (map pin, tree and rooftop exclusion) and ground height
//   3. chunk 22,17 building 61, its far block and the signs inside it: hidden in place, the index stays
//   4. i18n/en.json: English name
// Repeatable. Run after gen_suseo_station.py, or after the base map is rebuilt.
//   node scripts/register-suseo-station.mjs [--check]
// Colliders, outline and far shapes come from scripts/blender/gen_suseo_station.json,
// which the Blender generator writes together with the model.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { heightAt } from './bake-props.mjs';
import { decodeChunk } from '../src/chunk-decode.js';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';
import { hideBuildings } from './lib/hide-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), check = process.argv.includes('--check');
const at = f => path.join(ROOT, f), read = f => readFileSync(at(f), 'utf8');
const ID = 'suseo-station', KO = '수서역', EN = 'Suseo Station', CK = '22,17', BI = 61;
const fit = JSON.parse(read('scripts/blender/gen_suseo_station.json'));
const manTxt = read('public/chunks/manifest.json'), manifest = JSON.parse(manTxt), O = manifest.origin;
const x = (fit.lon - O.lon) * O.kx, z = (O.lat - fit.lat) * O.kz;
const stale = [];

function edit(file, change) {
  const before = read(file), data = JSON.parse(before);
  // Negative zeros in the older far shapes survive the round trip.
  const text = () => JSON.stringify(data, (_, v) => Object.is(v, -0) ? '__NEG_ZERO__' : v,
    before.startsWith('{\n  ') ? 2 : before.startsWith('{\n') ? 1 : undefined).replaceAll('"__NEG_ZERO__"', '-0') + (before.endsWith('\n') ? '\n' : '');
  const same = text() === before;
  change(data);
  const next = text();
  if (next === before) return;
  if (!same) console.warn('note: ' + file + ' is re-serialised');
  stale.push(file);
  if (!check) writeFileSync(at(file), next);
}
const put = (list, row) => { const i = list.findIndex(o => o.id === row.id); if (i < 0) list.push(row); else list[i] = row; };

edit('public/data/landmarks-meta.json', d => {
  put(d.meta, { id: ID, r: fit.r, far: true, near: 1100, pre: 330, ev: 700, approxDims: true, approxFacade: true,
    emissiveNight: 1.15, glb: 'models/heroes/' + ID + '.glb', ry: fit.ry, coll: fit.coll });
  d.farShapes[ID] = fit.far;
});
edit('public/data/world-static.json', d => {
  put(d.heroLandmarks, { id: ID, name: KO, gu: '강남구', lat: fit.lat, lon: fit.lon, h: 19, exclusionRadius: 30,
    exclusionOutline: fit.outline });
  d.landmarkDemY[ID] = +heightAt(x, z).toFixed(2);
});
edit('public/i18n/en.json', d => { d[KO] ??= EN; });

const chunks = new Map(), load = ck => {
  const meta = manifest.chunks[ck], buf = readFileSync(at('public/chunks/' + meta.file));
  chunks.set(ck, { ck, meta, buf, dec: decodeChunk(Uint8Array.from(buf).buffer) });
  return chunks.get(ck).dec;
};
const { pts: P, h } = load(CK).buildings[BI];
if (!isHiddenFootprint(P)) {
  let cx = 0, cz = 0;
  for (let i = 0; i < P.length; i += 2) { cx += P[i] * 2 / P.length; cz += P[i + 1] * 2 / P.length; }
  assert.ok(Math.abs(h - 6.8) < .05, 'Suseo Station footprint changed: refit the model');
  assert.ok(Math.hypot(cx - x, cz - z) < 40, 'chunk 22,17 building 61 is no longer the station');
  stale.push('public/chunks');
  if (!check) {
    for (const ck of Object.keys(manifest.chunks)) if (ck !== CK) load(ck);
    hideBuildings({ ROOT, manifest, manTxt, chunks, targets: [{ ck: CK, bi: BI, h, cx, cz, P }], tag: ID });
  }
}
// Six food counters inside the old block hung their signs from its middle. With the block gone
// they would float under the roof (audit-conflicts: orphanSigns), so they leave with it.
{
  const now = read('public/chunks/manifest.json'), man = JSON.parse(now), row = man.chunks[CK], file = 'public/chunks/' + row.sFile;
  const signs = JSON.parse(read(file)), O2 = fit.outline;
  const inside = ([sx, sz]) => {
    let c = false;
    for (let i = 0, j = O2.length - 1; i < O2.length; j = i++) {
      const [ax, az] = O2[i], [bx, bz] = O2[j], px = sx - x, pz = sz - z;
      if (az > pz !== bz > pz && px < (bx - ax) * (pz - az) / (bz - az) + ax) c = !c;
    }
    return c;
  };
  const kept = signs.filter(s => !inside(s));
  if (kept.length < signs.length) {
    stale.push(file);
    if (!check) {
      writeFileSync(at(file), JSON.stringify(kept));
      row.s = kept.length;
      if (man.stats && 'signs' in man.stats) man.stats.signs -= signs.length - kept.length;
      assert.equal(JSON.stringify(JSON.parse(now)), now, 'manifest formatting');
      writeFileSync(at('public/chunks/manifest.json'), JSON.stringify(man));
    }
  }
}
assert.ok(!check || !stale.length, 'Suseo Station is not registered in ' + stale.join(', ') + ': run node scripts/register-suseo-station.mjs');
console.log('Suseo Station', check || !stale.length ? 'in step' : 'written: ' + stale.join(', '));
