// Match the actual Blender silhouettes on both sides of the streaming boundary.
// Reapply after generating the base map. Never change a chunk index or a street.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { landmarkPlan } from './lib/landmark-plan.mjs';
import { decodeChunk } from '../src/chunk-decode.js';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';
import { hideBuildings } from './lib/hide-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const check = process.argv.includes('--check');
const plan = landmarkPlan('scripts/blender/station_yeouido_geometry.py');
const pending = [];
function load(name) {
  const file = path.join(ROOT, 'public/data', name + '.json'), before = readFileSync(file, 'utf8');
  const data = JSON.parse(before);
  const serialize = () => JSON.stringify(data, (_,v) => Object.is(v, -0) ? '__NEG_ZERO__' : v,
    before.startsWith('{\n') ? 2 : undefined).replaceAll('"__NEG_ZERO__"', '-0') + (before.endsWith('\n') ? '\n' : '');
  assert.equal(serialize() === before, true, 'Refusing to reformat ' + name);
  pending.push({ file, before, serialize });
  return data;
}
const data = load('landmarks-meta'), world = load('world-static');
for (const id of [...Object.keys(plan), 'galleria-west']) {
  const m = data.meta.find(o => o.id === id);
  const landmark = world.heroLandmarks.find(o => o.id === id);
  assert.equal(m.glb, 'models/heroes/' + id + '.glb');
  m.approxFacade = true;
  if (!plan[id]) continue;
  const { coll, far, walls, radius, height } = plan[id];
  assert.ok(far.every(b => b.at(-2) === m.ry));
  assert.equal(far.length, walls.length);
  m.coll = coll;
  if (radius) m.r = radius;
  if (height) landmark.h = height;
  data.farShapes[id] = far;
  data.skyline.walls[id] = walls;
}

// The old four-corner estimate cuts through the conference hall's canopy.
// Replace just that solid, keeping its index for address and citizen records.
const read = f => readFileSync(path.join(ROOT, 'public/chunks', f));
const manTxt = read('manifest.json').toString(), manifest = JSON.parse(manTxt);
const chunks = new Map();
function chunk(ck) {
  const meta = manifest.chunks[ck], buf = read(meta.file);
  const dec = decodeChunk(Uint8Array.from(buf).buffer);
  chunks.set(ck, { ck, meta, buf, dec });
  return dec;
}
const ck = '-11,9', bi = 28;
const { pts: P, h } = chunk(ck).buildings[bi];
const cx = (P[0]+P[2]+P[4]+P[6])/4, cz = (P[1]+P[3]+P[5]+P[7])/4;
assert.ok(h === 16 && P.length === 8 && Math.hypot(cx+5063, cz-4895.625) < .08, 'Conference hall site changed');
if (!isHiddenFootprint(P)) {
  const outline = [-5070.6,4848.3, -5024.9,4914.9, -5058.7,4938.1, -5097.8,4881.2];
  assert.ok(P.every((v,i) => Math.abs(v-outline[i]) < .01), 'Conference hall footprint changed');
  assert.ok(!check, 'Conference hall still has a second building on top of it');
  for (const key of Object.keys(manifest.chunks)) if (key !== ck) chunk(key);
  hideBuildings({ ROOT, manifest, manTxt, chunks, targets: [{ck, bi, h, cx, cz, P}], tag: 'Yeouido' });
}
for (const { file, before, serialize } of pending) {
  const next = serialize();
  if (next === before) continue;
  assert.ok(!check, 'Station landmarks out of sync in ' + path.basename(file));
  writeFileSync(file, next);
}
console.log('Yeouido and Apgujeong Rodeo, station landmarks aligned');
