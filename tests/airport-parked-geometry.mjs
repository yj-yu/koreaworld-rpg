import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from '../src/three-ns.js';
import { decode } from '../public/app-ext/craft-pack.js';
import { parkedJets } from '../public/airports/stands.js';
import { cabinMesh } from '../public/airports/cabin.js';
import { elbow, jetZ, sill } from '../public/airports/boarding.js';

// Independent non-indexed reference. Partition every polygon, including
// wholly distant faces, and compare the final triangles in draw order.
const craft = decode(Uint8Array.from(gunzipSync(readFileSync('public/craft/airliner.bin'))));
const root = new T.Group();
const original=craft.body.pos.slice();
parkedJets(T, craft, root, [{t:{x:0,z:0,ry:0,u:1,v:0},d:0}]);
assert.deepEqual(craft.body.pos,original,'the flight model keeps its original cockpit floor');
const jets = root.children[0], geometry = jets.geometry;
const { position, normal, color } = geometry.attributes;
// At eye height, looking down on the entry mat must reach the carpet,
// including both edges of the open doorway and the forward aisle stop.
const cabin=cabinMesh(T);
cabin.position.set(0,sill,elbow);
cabin.scale.z=-1;
root.add(cabin);
root.updateMatrixWorld(true);
const ray=new T.Raycaster();
ray.ray.direction.set(0,-1,0);
for(const x of [0,.5,1,1.14,1.16])for(const z of [-.41,0,.22,.41]){
  ray.ray.origin.set(x,sill+1.6,elbow+z);
  const [hit]=ray.intersectObject(root,true);
  assert.ok(hit?.object===cabin && Math.abs(hit.point.y-sill)<.001,'carpet at '+[x,z]);
}
ray.ray.origin.set(0,sill+1.6,elbow+.46);
assert.equal(ray.intersectObject(root,true)[0]?.object,cabin);
for(const y of [.02,.13,.2,1.6]){
  ray.ray.origin.set(0,sill+y,elbow);
  ray.ray.direction.set(0,0,1);
  const [wall]=ray.intersectObject(jets);
  assert.ok(Math.abs(wall?.distance-.67)<.002,'sealed cockpit wall at '+y);
}
ray.ray.direction.set(0,-1,0);
ray.ray.origin.set(0,sill+1.6,elbow+1);
const [deck]=ray.intersectObject(jets);
assert.ok(Math.abs(deck.point.y-sill-.25)<.002,'raised cockpit deck stays intact');
cabin.geometry.dispose();
cabin.material.dispose();

const cut = elbow - jetZ;
const planes = [v => v[0]-1.15, v => v[2]-(cut-.56), v => cut+.56-v[2],
  v => v[1]-3.35, v => 5.46-v[1]];
let cursor = 0, cuts = 0;
function emit(polygon) {
  for (let i = 2; i < polygon.length; i++) {
    for (const v of [polygon[0], polygon[i-1], polygon[i]]) {
      const index = geometry.index.array[cursor++];
      let component = 0;
      for (const attr of [position, normal, color]) {
        for (let axis = 0; axis < 3; axis++) {
          assert.equal(attr.array[index*3+axis], Math.fround(v[component++]));
        }
      }
    }
  }
}
function clip(polygon, plane = 0) {
  if (polygon.length === 0 || plane === planes.length) return;
  const near = [], far = [], distance = planes[plane];
  polygon.forEach((v, i) => {
    const next = polygon[(i+1)%polygon.length];
    const a = distance(v), b = distance(next);
    (a >= 0 ? near : far).push(v);
    if ((a >= 0) === (b >= 0)) return;
    const t = a/(a-b);
    const intersection = v.map((x,k) => x*(1-t)+next[k]*t);
    near.push(intersection);
    far.push(intersection);
    cuts++;
  });
  emit(far);
  clip(near, plane+1);
}
// The independent reference identifies the twelve deck corners on the
// model's centimetre grid. Compare every emitted component, including
// the door intersections and the far end of the shortened deck.
const bevel=new Set();
for(const side of [-1,1])for(const [x,y,z] of [
  [130,364,1591],[129,365,1591],[129,364,1590],
  [130,360,1591],[129,359,1591],[129,360,1590]
])bevel.add([side*x,y,z].join());
const base=new Set(['125,357,1641','123,357,1643','123,355,1639','123,357,1637',
  '-125,357,1639','-123,355,1641','-123,357,1643','-123,357,1637']);
const moved=new Set();
function check(mesh, offset = [0,0,0]) {
  let deckFace;
  const vertex = index => {
    const start = index*3;
    const p=[0,1,2].map(k => mesh.pos[start+k]+offset[k]);
    if(mesh===craft.body){
      const key=p.map(x=>Math.round(x*100)).join();
      if(bevel.has(key)){
        deckFace=true;
        moved.add(key);
        p[2]+=.49;
      }else if(base.has(key)){
        moved.add(key);
        p[1]-=.18;
      }
    }
    return p
      .concat(...[mesh.norm,mesh.col].map(a => Array.from(a.subarray(start,start+3))));
  };
  for (let i = (mesh.near || 0)*3; i < mesh.idx.length; i += 3) {
    deckFace=false;
    const tri = [0,1,2].map(k => vertex(mesh.idx[i+k]));
    if (mesh === craft.body && !deckFace) clip(tri);
    else emit(tri);
  }
}
check(craft.body);
assert.deepEqual(moved,new Set([...bevel,...base]));
if (craft.glass) check(craft.glass);
for (const part of craft.parts) check(part.mesh, part.at);
assert.ok(cuts > 0);
assert.equal(cursor, geometry.index.count);
geometry.dispose();
jets.material.dispose();
jets.dispose();
console.log('Parked airliner matches the full triangle clipper across', cursor/3, 'faces');
