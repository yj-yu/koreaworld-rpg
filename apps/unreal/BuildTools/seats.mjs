// Compare independent visits in the source game with the actual cook,
// including the signs of both axes and every plate in the camera window.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { stadiumSeats } from '../../../src/landmarks/jamsil-seats.js';
import { stadiumDetail } from '../../../tools/pc/world/landmark-stands.mjs';
import { encodeMesh } from '../../../tools/pc/ue-mesh.mjs';

const {doc,bytes}=stadiumDetail();
assert.equal(bytes.toString('ascii',0,4),'KST1');
const table=bytes.readUInt32LE(8);
let offset=16+8*table;
const positions=new Map();
for (let at=16;at<16+8*table;at+=8) {
  const origin=[0,2,4].map(k=>bytes.readInt16LE(at+k)*65536);
  for (let i=0;i<bytes.readUInt16LE(at+6);++i,offset+=16) {
    const key=origin.map((a,k)=>a+bytes.readUInt16LE(offset+2*k)).join(',');
    assert.ok(!positions.has(key));
    positions.set(key,offset);
  }
}
assert.equal(offset,bytes.length);
const [bowl,shell]=doc.getRoot().listNodes();
const chair=encodeMesh(shell,shell.getMesh().listPrimitives()[0]);
const it=stadiumSeats();
let result=it.next();
while (!result.done) result=it.next();
const detail=result.value;
assert.equal(positions.size,detail.count);
assert.equal(bytes.readUInt32LE(4),detail.count);
const terrace=bowl.getMesh().listPrimitives()[0];
assert.ok(terrace.getIndices().getCount()>=detail.count*18);
const {seats}=detail;
assert.equal(chair.readUInt32LE(8),seats.geometry.index.count);
const p=seats.geometry.getAttribute('position'), uv=seats.geometry.getAttribute('uv');
for (let i=0;i<p.count;++i) {
  const at=16+56*i;
  assert.ok(Math.abs(chair.readFloatLE(at)+100*p.getZ(i))<.0001);
  assert.ok(Math.abs(chair.readFloatLE(at+4)-100*p.getX(i))<.0001);
  assert.ok(Math.abs(chair.readFloatLE(at+8)-100*p.getY(i))<.0001);
  assert.equal(chair.readFloatLE(at+24),uv.getX(i));
  assert.equal(chair.readFloatLE(at+28),uv.getY(i));
  assert.equal(2*chair.readFloatLE(at+40),seats.geometry.getAttribute('color').getX(i));
}
let matches=0;
for (const eye of [[-69,10,11],[-90,25,15],[0,12,-107],[64,5,-6],[0,18,118]]) {
  detail.update(new Vector3(...eye));
  const m=seats.instanceMatrix.array;
  assert.ok(seats.count>100);
  for (let j=0;j<seats.count;++j) {
    const v=16*j;
    const at=positions.get([-m[v+14],m[v+12],m[v+13]].map(x=>Math.round(x*4096)).join(','));
    assert.ok(at);
    const yaw=bytes.readInt16LE(at+6)*Math.PI/32768;
    assert.ok(Math.abs(Math.sin(yaw)+m[v+8])<.00005 && Math.abs(Math.cos(yaw)-m[v+10])<.00005);
    for (let k=0;k<3;++k)
      assert.ok(Math.abs(bytes.readUInt16LE(at+8+2*k)/32768-seats.instanceColor.array[3*j+k])<.000016);
    assert.equal(bytes.readUInt16LE(at+14),seats.geometry.getAttribute('numberId').getX(j));
    ++matches;
  }
}
detail.dispose();
writeFileSync('seats.kst',bytes);
console.log('[PASS] Jamsil seat positions, angles, colours and numbers',matches);
