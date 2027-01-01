// GT Tower East sits above two retained Gangnam storefront volumes. Only
// metadata changes. No ground mask, relabelled shop, second HLOD or new road.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { landmarkPlan } from './lib/landmark-plan.mjs';
const root = path.resolve(import.meta.dirname, '..');
const check = process.argv.includes('--check');
const { item, far, finishes, dem } = process.argv.includes('--stdin')
  ? JSON.parse(readFileSync(0, 'utf8'))
  : landmarkPlan('scripts/blender/gt_tower_plan.py');
const { id, name } = item;
const changes = [];
function update(file, mutate) {
  const f = path.join(root, 'public', file + '.json');
  const text = readFileSync(f, 'utf8'), doc = JSON.parse(text);
  const emit = () => JSON.stringify(doc,
    (key,v) => Object.is(v,-0) ? JSON.rawJSON('-0') : v, text.startsWith('{\n') ? 2 : 0)
    + (text.endsWith('\n') ? '\n' : '');
  assert.equal(emit() === text, true, file + ' needs a lossless JSON round trip');
  mutate(doc);
  const next = emit();
  if (next !== text) changes.push([f,next]);
}
update('data/landmarks-meta', ({ meta, farShapes, skyline }) => {
  const found = meta.filter(e => e.id === id || e.glb === item.glb || e.name === name);
  assert.ok(found.length <= 1 && (!found.length || found[0].id === id && found[0].glb === item.glb),
    'Reconcile a second GT Tower before adding an asset');
  if (found.length) meta[meta.indexOf(found[0])] = item;
  else meta.push(item);
  farShapes[id] = far;
  skyline.walls[id] = finishes;
});
update('data/world-static', ({ landmarkDemY, heroLandmarks }) => {
  assert.ok(!heroLandmarks.some(e => e.id === id || e.name === name), 'Keep the podium');
  landmarkDemY[id] = dem;
});
// Preserve the unrelated translation block's existing whitespace.
const english = path.join(root,'public/i18n/en.json');
const en = readFileSync(english,'utf8');
if (!JSON.parse(en)[name]) {
  const next = en.replace(/\n}(\n?)$/, ',\n  '+JSON.stringify(name)+': "GT Tower"\n}$1');
  assert.equal(JSON.parse(next)[name], 'GT Tower');
  changes.push([english,next]);
}
if (check && changes.length) throw Error('Out of sync ' + changes.map(([f]) => f).join(', '));
for (const [file, text] of changes) writeFileSync(file, text);
console.log(id, item.h + 'm', changes.length, 'metadata files changed');
