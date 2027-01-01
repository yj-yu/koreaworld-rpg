// node tests/yonsei-quad.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { decodeChunk } from '../src/chunk-decode.js';
import { isHiddenFootprint } from '../scripts/lib/carriageway-buildings.mjs';

const meta = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
const id = 'yonsei-underwood';
const site = meta.meta.find(e => e.id === id);
const root = (await new NodeIO().registerExtensions(ALL_EXTENSIONS).read('public/'+site.glb)).getRoot();
const collides = (x,z) => site.coll.some(([a,b,c,d]) => x>=a && x<=b && z>=c && z<=d);
assert.ok(isHiddenFootprint(decodeChunk(readFileSync('public/chunks/c_-7_0.bin')).buildings[98].pts));
for (const [x,z] of [[-40,52],[36,54],[0,5],[-2.88,72]]) assert.ok(collides(x,z));
for (let z=25;z<=74;z++) {
  for (const x of [-30,23]) assert.ok(!collides(x,z));
}
for (let x=-32;x<29;x++) assert.ok(!collides(x,50));
const west=[],east=[],monument=[];
let draws=0;
for (const node of root.listNodes()) {
  const m=node.getWorldMatrix();
  for (const p of node.getMesh()?.listPrimitives() || []) {
    draws++;
    const pos=p.getAttribute('POSITION');
    assert.ok(p.getAttribute('COLOR_0'));
    for(let i=0;i<pos.getCount();i++) {
      const [a,b,c]=pos.getElement(i,[]);
      const [x,y,z]=[0,1,2].map(j=>a*m[j]+b*m[4+j]+c*m[8+j]+m[12+j]);
      assert.ok(Number.isFinite(x+y+z) && Math.hypot(x,z)<site.r);
      if(z>35 && z<72 && x<-32) west.push(y);
      if(z>35 && z<72 && x>28) east.push(y);
      if(Math.hypot(x+2.88,z-72.08)<1) monument.push(y);
      if(z>35 && z<68 && x< -27.3 && x> -32.55) assert.fail('Stimson encroaches on service lane');
    }
  }
}
assert.equal(draws,6);
assert.ok(west.length>2000 && east.length>2000);
assert.ok(Math.max(...west)>17 && Math.max(...east)>15 && Math.max(...monument)>5);
assert.equal(meta.farShapes[id].length,6);
console.log('[PASS] Yonsei quadrangle, three halls, monument, six draws and clear approaches');
