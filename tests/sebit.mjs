// Verify the baked asset through the game loader, including the water bob,
// the two sloping shore approaches and the handrail gaps on all five spans.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import '../scripts/lib/world-static.mjs';
import { Scene } from '../src/three-ns.js';
import { halls, islands, spans } from '../src/landmarks/sebit-site.js';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const catalog = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
const { origin } = JSON.parse(readFileSync('public/chunks/manifest.json'));
const restore = localLandmarkFiles(), local = globalThis.fetch;
globalThis.fetch = async f => (f.url ?? f) === 'data/landmarks-meta.json'
  ? Response.json({ ...catalog, meta: catalog.meta.filter(m => m.id === 'sebit') })
  : local(f);
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  const manager = createLandmarkManager({ scene: new Scene(), heightAt: () => 3.55, origin });
  const e = manager.get('sebit');
  await manager.ensureNear(e);
  manager.update(e, null, 1);
  const group = e.nearGroup, meshes = group.children, y = group.position.y;
  group.updateMatrixWorld(true);
  assert.equal(meshes.length, 4);
  assert.equal(e.footprints.length, 3);
  assert.equal(e.plat.length, 8);
  assert.equal(manager.platformAt(e.x,e.z), -Infinity);
  assert.ok(y > e.demY);
  const areas = [4881,3477,1271];
  islands.forEach(([x,z],i) => {
    const p = e.plat[i].pts;
    const area = p.reduce((sum,[X,Z],j) => {
      const [a,b] = p[(j+1)%p.length];
      return sum+(X*b-Z*a)/2;
    },0);
    assert.ok(Math.abs(area-areas[i]) < 1);
    assert.equal(manager.platformAt(e.x+x,e.z+z), y);
    assert.equal(e.footprints[i].top, e.demY+halls[i][5]);
  });
  const ray = new Raycaster();
  for (const {len,w,at,h} of spans) {
    for (const side of [0, w/2-.55, .55-w/2]) {
      const [x,z] = at(.1,side), [X,Z] = at(len-.1,side);
      ray.set(new Vector3(e.x+x,y+h(.1)+.78,e.z+z),
        new Vector3(X-x,h(len-.1)-h(.1),Z-z).normalize());
      ray.far = len-.2;
      const obstruction = ray.intersectObjects(meshes)[0];
      assert.ok(!obstruction, 'blocked bridge at '+[x,z,side,obstruction?.distance]);
      for (let s=.1; s<len; s+=.5) {
        const [a,b] = at(s,side);
        const d = manager.platformAt(e.x+a,e.z+b)-y-h(s);
        assert.ok(Math.abs(d)<.09, 'platform gap at '+[a,b,d]);
      }
    }
  }
  const triangles = () => meshes.reduce((sum,m) =>
    sum+Math.min(m.geometry.drawRange.count,m.geometry.index.count)/3, 0);
  const near = triangles();
  assert.ok(near < 60000);
  manager.update({x:e.x+710,z:e.z}, null, 2);
  const far = triangles();
  assert.ok(far > 0 && far < near*.5);
  manager.update(e, null, 3);
  assert.equal(triangles(),near);
  console.log('Sevit, 5 walkways, 4 batches, triangles', {near,far});
} finally {
  restore();
}
