// Reapply after regenerating Seoul chunks. The old two solids cover pedestrian links
// at Parc.1. Preserve both building indices, all roads, searches and resident links.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { landmarkPlan } from './lib/landmark-plan.mjs';
import { decodeChunk } from '../src/chunk-decode.js';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';
import { hideBuildings } from './lib/hide-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const check = process.argv.includes('--check');
const plan = landmarkPlan('scripts/blender/station_yeouido_plan.py', '-');
const metaFile = path.join(ROOT, 'public/data/landmarks-meta.json');
const prev = readFileSync(metaFile, 'utf8'), data = JSON.parse(prev);
for (const {farShapes, ...site} of plan) {
  const m = data.meta.find(m => m.id === site.id);
  Object.assign(m, site);
  data.farShapes[m.id] = farShapes;
  delete data.fpRects[m.id];
}
// Preserve the signed zero in unrelated park footprints, as in register-reusable.mjs.
const next = JSON.stringify(data, (_k, v) => Object.is(v, -0) ? '__NEG_ZERO__' : v)
  .replaceAll('"__NEG_ZERO__"', '-0') + (prev.endsWith('\n') ? '\n' : '');
const read = f => readFileSync(path.join(ROOT, 'public/chunks', f));
const manTxt = read('manifest.json').toString(), manifest = JSON.parse(manTxt);
const chunks = new Map(), targets = [];
function load(ck) {
  const meta = manifest.chunks[ck], buf = read(meta.file);
  const dec = decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
  chunks.set(ck, { ck, meta, buf, dec });
  return dec;
}
const ck = '-9,8';
const { buildings } = load(ck);
for (const [bi, h, x, z, n] of [[21,186.3,-4421.09,4367.21,7], [22,220,-4479.67,4419.9,4]]) {
  const b = buildings[bi], P = b.pts;
  let cx = 0, cz = 0;
  for (let i = 0; i < P.length; i += 2) { cx += P[i] / n; cz += P[i+1] / n; }
  if (P.length !== n*2 || b.h !== h || Math.hypot(cx-x, cz-z) > .1) {
    throw Error('Verify changed Parc.1 footprint #' + bi + ' before replacing it');
  }
  if (!isHiddenFootprint(P)) targets.push({ ck, bi, h, cx, cz, P });
}
if (check && (targets.length || next !== prev)) throw Error('Parc.1 or IFC geometry is out of sync');
if (targets.length) {
  for (const key of Object.keys(manifest.chunks)) if (key !== ck) load(key);
  hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'Parc.1' });
}
if (next !== prev) writeFileSync(metaFile, next);
