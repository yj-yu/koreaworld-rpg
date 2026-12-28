import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import { parkedJets } from '../public/airports/stands.js';
import { elbow, jetZ } from '../public/airports/boarding.js';

// Reuse local vertex numbers for the fuselage and the landing gear.
const z=elbow-jetZ;
function mesh(points,idx) {
  return {pos:points.flat(),idx:new Uint16Array(idx),
    norm:points.flatMap(()=>[0,0,1]),col:points.flatMap(([x])=>[x/2,0,0])};
}
const body=mesh([
  [0,4,z],[1,4,z],[0,5,z],             // outside
  [2,4,z],[2,5,z],[2,4,z+.1],         // inside
  [1,5,z],                             // one corner behind the cut
  [2,4,z+1],[2,5,z+1],[2,4,z+2],      // outside the aft jamb
], [0,1,2,3,4,5,6,3,4,7,8,9]);
const gear=mesh([[0,0,0],[1,0,0],[0,1,0]],[0,1,2]);
const original=structuredClone(body);
const root=new T.Group();
const stands=[{t:{x:0,z:0,u:1,v:0,ry:0},d:0}];
parkedJets(T,{body,parts:[{mesh:gear,at:[0,-1,0]}]},root,stands);
const [plane]=root.children;
const g=plane.geometry;
const {position,color,normal}=g.attributes;
assert.deepEqual([...g.index.array],[0,1,2,6,10,11,7,8,9,12,13,14]);
for(const i of [10,11]){
  assert.ok(Math.abs(position.getX(i)-1.15)<1e-6);
  assert.ok(Math.abs(color.getX(i)-1.15/2)<1e-6);
  assert.equal(normal.getZ(i),1);
}
assert.ok(position.getY(10)<position.getY(11),'cut preserves winding');
assert.equal(position.getY(12),-1);
assert.deepEqual(body,original,'the flying aircraft keeps a closed door');
plane.dispose();
g.dispose();
plane.material.dispose();
console.log('[PASS] Parked jet cut, interpolated edges and independent gear indices');
