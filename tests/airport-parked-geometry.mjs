import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from '../src/three-ns.js';
import { decode } from '../public/app-ext/craft-pack.js';
import { parkedJets } from '../public/airports/stands.js';
import { elbow, jetZ } from '../public/airports/boarding.js';

// Independent non-indexed reference. Partition every polygon, including
// wholly distant faces, and compare the final triangles in draw order.
const craft = decode(Uint8Array.from(gunzipSync(readFileSync('public/craft/airliner.bin'))));
const root = new T.Group();
parkedJets(T, craft, root, []);
const jets = root.children[0], geometry = jets.geometry;
const { position, normal, color } = geometry.attributes;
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
function check(mesh, offset = [0,0,0]) {
  const vertex = index => {
    const start = index*3;
    return [0,1,2].map(k => mesh.pos[start+k]+offset[k])
      .concat(...[mesh.norm,mesh.col].map(a => Array.from(a.subarray(start,start+3))));
  };
  for (let i = (mesh.near || 0)*3; i < mesh.idx.length; i += 3) {
    const tri = [0,1,2].map(k => vertex(mesh.idx[i+k]));
    if (mesh === craft.body) clip(tri);
    else emit(tri);
  }
}
check(craft.body);
if (craft.glass) check(craft.glass);
for (const part of craft.parts) check(part.mesh, part.at);
assert.ok(cuts > 0);
assert.equal(cursor, geometry.index.count);
geometry.dispose();
jets.material.dispose();
jets.dispose();
console.log('Parked airliner matches the full triangle clipper across', cursor/3, 'faces');
