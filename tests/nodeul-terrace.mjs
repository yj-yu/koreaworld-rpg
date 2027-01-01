// Compare the walking deck with the visible meshes, including narrow obstructions
// that are absent from the building footprint and the road collider.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Scene, Raycaster, Vector3 } from 'three';
import '../scripts/lib/world-static.mjs';

const meta = JSON.parse(fs.readFileSync('public/data/landmarks-meta.json'));
const id = 'nodeul-island';
meta.meta = meta.meta.filter(m => m.id === id);
const { document, fetch } = globalThis;
globalThis.fetch = async () => Response.json(meta);
globalThis.document = { createElement: () => ({ getContext: () => ({
  fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }),
}) }) };
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const lm = createLandmarkManager({ scene: new Scene(), nearScale: () => .6 });
globalThis.document = document;
globalThis.fetch = fetch;
try {
  const e = lm.get(id);
  lm.update({ x:e.x, z:e.z });
  await e.nearPromise;
  lm.update({ x:e.x, z:e.z });
  const group = e.nearGroup;
  group.updateMatrixWorld(true);
  assert.ok(e.nearLoaded && group.visible);
  const triangles = group.children.reduce((n,m) => n + m.geometry.attributes.position.count/3,0);
  const { ry } = meta.specs.NODEUL_SPEC;
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const ray = (x,z) => {
    const [hit] = new Raycaster(new Vector3(x*cs+z*sn,16,z*cs-x*sn).add(group.position),
      new Vector3(0,-1,0)).intersectObjects(group.children);
    return hit ? 16-hit.distance : -Infinity;
  };
  const h = meta.meta[0].plat[0].h;
  let blocked = 0, steps = 0;
  for (let x=-35; x<=-13; x+=.5) for (let z=-11; z<=10; z+=.5) {
    if (Math.abs(ray(x,z)-h)>.01) blocked++;
    steps++;
  }
  console.log('Nodeul Bookstore terrace', {triangles, batches:group.children.length, blocked, steps});
  assert.ok(triangles < 3200 && group.children.length <= 5, 'shared materials and bounded triangles');
  assert.equal(blocked,0,'the rooftop should be level and open to the sky');
  for (let z=3.5; z<=8; z+=.25)
    assert.ok(Math.abs(ray(-12.65,z)-h)<.01, 'no rail across the footbridge at '+z);
  for (const [x,z] of [[-36.15,0],[-24,-12.25],[-24,11.25],[-12.65,0],[-12.65,10]])
    assert.ok(ray(x,z) > h+1, 'perimeter rail missing at '+x+','+z);
} finally { lm.dispose(); }
