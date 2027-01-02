// Compare independent visits in the source game with the actual cook,
// including the signs of both axes and every plate in the camera window.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { Group, Matrix4, Vector3 } from 'three';
import { stadiumSeats } from '../../../src/landmarks/jamsil-seats.js';
import { visitWorldcup } from '../../../src/landmarks/worldcup.js';
import { sangam, stadiumDetail } from '../../../tools/pc/world/landmark-stands.mjs';
import { encodeMesh } from '../../../tools/pc/ue-mesh.mjs';
import { verifyDome } from './hall.mjs';
import { verifyParks } from './parks.mjs';
import { verifyGate } from './gates.mjs';

function index(bytes,stride) {
  assert.equal(bytes.readUInt32LE(12),stride);
  const table=bytes.readUInt32LE(8);
  let offset=16+8*table;
  const positions=new Map();
  for (let at=16;at<16+8*table;at+=8) {
    const origin=[0,2,4].map(k=>bytes.readInt16LE(at+k)*65536);
    for (let i=0;i<bytes.readUInt16LE(at+6);++i,offset+=stride) {
      const key=origin.map((a,k)=>a+bytes.readUInt16LE(offset+2*k)).join(',');
      assert.ok(!positions.has(key));
      positions.set(key,offset);
    }
  }
  assert.equal(positions.size,bytes.readUInt32LE(4));
  return {positions,offset};
}

const {doc,bytes}=stadiumDetail();
assert.equal(bytes.toString('ascii',0,4),'KST1');
const {positions,offset}=index(bytes,16);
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

function checkSangam() {
  const {doc,bytes}=stadiumDetail(sangam);
  assert.equal(bytes.toString('ascii',0,4),'KST2');
  const {positions,offset}=index(bytes,18);
  const e={nearGroup:new Group()}, eye=new Vector3(0,180,0);
  visitWorldcup(e,eye,1,true);
  const group=e.nearGroup.children[0];
  const [steps,far,mid,near,tags]=group.children;
  const [terrace,chair]=doc.getRoot().listNodes().map(m=>m.getMesh().listPrimitives()[0]);
  assert.equal(positions.size,far.count);
  assert.equal(terrace.getIndices().getCount(),steps.geometry.index.count);
  assert.equal(chair.getIndices().getCount(),near.geometry.index.count+6);
  for (const [mesh,prim] of [[steps,terrace],[near,chair]]) {
    assert.deepEqual(prim.getMaterial().getEmissiveFactor(),
      mesh.material.emissive.clone().multiplyScalar(mesh.material.emissiveIntensity).toArray());
  }
  let ptr=offset;
  for (const mesh of [mid,far]) {
    const length=bytes.readUInt32LE(ptr);
    ptr+=4;
    assert.equal(bytes.toString('ascii',ptr,ptr+4),'KWM1');
    const p=mesh.geometry.attributes.position;
    assert.equal(bytes.readUInt32LE(ptr+4),p.count);
    assert.equal(bytes.readUInt32LE(ptr+8),mesh.geometry.index.count);
    for (let i=0;i<p.count;i++) {
      const at=ptr+16+56*i;
      assert.ok(Math.abs(bytes.readFloatLE(at)+100*p.getZ(i))<.0001);
      assert.ok(Math.abs(bytes.readFloatLE(at+4)-100*p.getX(i))<.0001);
      assert.ok(Math.abs(bytes.readFloatLE(at+8)-100*p.getY(i))<.0001);
    }
    ptr+=length;
  }
  assert.equal(ptr,bytes.length);

  // Compare every far transform and colour, then project the plate
  // from the exported mould back into fresh, unrelated close-up visits.
  const find=(m,i)=>positions.get([-m[16*i+14],m[16*i+12],m[16*i+13]].map(x=>Math.round(x*4096)).join(','));
  const m=far.instanceMatrix.array;
  for (let i=0;i<far.count;i++) {
    const at=find(m,i);
    assert.ok(at);
    const yaw=bytes.readInt16LE(at+6)*Math.PI/32768;
    const width=bytes.readUInt16LE(at+16)/32768;
    assert.ok(Math.abs(Math.sin(yaw)+m[16*i+8])<.00005 && Math.abs(Math.cos(yaw)-m[16*i+10])<.00005);
    assert.ok(Math.abs(width*Math.cos(yaw)-m[16*i])<.00007 && Math.abs(width*Math.sin(yaw)-m[16*i+2])<.00007);
    for (let c=0;c<3;c++)
      assert.ok(Math.abs(bytes.readUInt16LE(at+8+2*c)/32768-far.instanceColor.array[3*i+c])<.000016);
  }
  const p=chair.getAttribute('POSITION'), vertex=new Vector3(), matrix=new Matrix4();
  const corner=new Vector3().fromArray(p.getArray(),(p.getCount()-4)*3);
  const {position,uv}=tags.geometry.attributes;
  let checked=0;
  const eyes=[2100,16288,29317,39106,53205,65430].map(i=>new Vector3().fromArray(m,16*i+12));
  for (const target of eyes) {
    eye.copy(target);
    visitWorldcup(e,eye,.55,true);
    const plates=[];
    for (let i=0;i<near.count;i++) {
      near.getMatrixAt(i,matrix);
      const at=find(near.instanceMatrix.array,i);
      assert.ok(at);
      plates.push([corner.clone().applyMatrix4(matrix),bytes.readUInt16LE(at+14)]);
    }
    assert.ok(tags.geometry.drawRange.count>0);
    for (let j=0;j<tags.geometry.drawRange.count/6;j++) {
      vertex.fromBufferAttribute(position,j*4);
      const hit=plates.find(([v])=>v.distanceToSquared(vertex)<1e-8);
      assert.ok(hit);
      assert.equal(hit[1],Math.floor(uv.getX(4*j)*8)+8*Math.floor(uv.getY(4*j)*8));
      ++checked;
    }
  }
  visitWorldcup(e,eye,0,false);
  assert.equal(e.nearGroup.children.length,0);
  writeFileSync('sangam.kst',bytes);
  console.log('[PASS] Sangam three moulds, poses, night tint and projected plates',positions.size,checked);
}
checkSangam();
verifyGate();
verifyDome(index);
await verifyParks(index);
