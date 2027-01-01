// Sorae Wetland Ecological Park. Test the three bases against the slopes
// on the entry path without a map server or the rest of the coast.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import * as kit from '../src/props/scenery-kit.js';
import { ChunkCollider } from '../src/streamer.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { surfaces } from '../public/coast/assemble.js';
import { build, samples } from '../public/coast/sorae-windmills.js';

const xz = (a,b) => [(b-126.978)*88237.38064104556,(37.5665-a)*110950];
const [x,z] = xz(37.409625,126.74714);
const points = samples({xz});
assert.equal(new Set(points.map(String)).size,15);
const centres = [[37.40977,126.74699],[37.40952,126.74707],[37.40958,126.74737]].map(p=>xz(...p));
const ray = new THREE.Raycaster(), coll = new ChunkCollider(), decks = coll.solids = createSolids();

// Rounded spot heights from cell -41,34. Fast and detailed bundled tiles
// agree locally. The online pair reverses the central mill's slope.
for (const levels of [
  [5.321,5.245,5.478,5.534,5.387, 6,6.073,6.073,6.01,6.005, 5.863,6.106,6.24,6.021,6.013],
  [6.678,6.719,6.844,6.877,6.805, 5.908,5.881,5.74,5.73,5.734, 5.645,5.631,5.897,5.822,5.712],
  [8.6,8.6,8.598,8.6,8.6, 8.5,8.5,8.5,8.503,8.5, 8.4,8.365,8.399,8.4,8.4],
]) {
  const readings = new Map(points.map((p,i)=>[String(p),levels[i]]));
  const height = (...p) => readings.get(String(p));
  const {mesh,solids,axis} = build({THREE:kit,x,z,xz,height});
  mesh.updateMatrixWorld();
  const g = mesh.geometry, {position,normal,color} = g.attributes;
  assert.ok(mesh.isMesh && !mesh.children.length && mesh.material.vertexColors && !mesh.material.map);
  assert.ok(!g.attributes.uv && g.index.count/3 <= 3500 && g.boundingSphere.radius < 27);
  assert.ok(position.array.every(Number.isFinite) && normal.normalized && color.normalized);
  const {walls,floors} = surfaces({x,z},solids,axis);
  assert.equal(floors.length,3);
  assert.equal(walls.length,12);
  coll.addExtra(walls);
  const deck = decks.add(floors);
  decks.move(deck,x,0,z,...axis);
  for (let i=0; i<3; i++) {
    const [u,v] = centres[i], base = decks.top(u,v,Infinity);
    assert.ok(Math.abs(base-height(u,v))<.21);
    assert.ok(coll.push({x:u,z:v},.35,base+.5), 'solid tower');
    assert.ok(!coll.push({x:u+5,z:v},.35,base+.5), 'free passage beside mill');
    for (const [a,b] of points.slice(5*i,5*i+4)) {
      const X=a+(u-a)*.045, Z=b+(v-b)*.045, top=decks.top(X,Z,Infinity);
      assert.ok(top-height(a,b)>.02 && top-height(a,b)<.21,'step at a plinth corner');
      assert.ok(!coll.push({x:X,z:Z},.35,top+.5),'walkable timber edge');
      ray.ray.origin.set(X,top+.5,Z);
      ray.ray.direction.set(0,-1,0);
      assert.ok(Math.abs(ray.intersectObject(mesh)[0].point.y-top)<.001,'deck and support agree');
    }
    const bearing = [205,220,221][i]*Math.PI/180;
    const s=Math.sin(bearing), c=Math.cos(bearing);
    ray.ray.origin.set(u+6*s,base+6.84,v-6*c);
    ray.ray.direction.set(-s,0,c);
    assert.ok(Math.abs(ray.intersectObject(mesh)[0].distance-3.84)<.002,'shaft faces southwest');
  }
  decks.remove(deck);
  coll.removeExtra(walls);
  assert.ok(!decks.list.length && !coll.extra.length);
  g.dispose();
  mesh.material.dispose();
}
console.log('Sorae wetland mill supports, clearances and hubs passed');
