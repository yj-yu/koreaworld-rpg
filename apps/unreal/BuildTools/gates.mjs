// Walk the source route over the converted triangles with no optional paint.
import assert from 'node:assert/strict';
import { Document } from '@gltf-transform/core';
import { BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, DoubleSide,
  Raycaster, Vector3 } from 'three';
import { base,doors,flights,landings,local } from '../../../public/sites/jamsil-plan.js';
import { appendGate,gateLayout,gateKey } from '../../../tools/pc/world/landmark-gate.mjs';
import { encodeMesh } from '../../../tools/pc/ue-mesh.mjs';

export function verifyGate() {
  const doc=new Document(),old=globalThis.document;
  doc.createScene();
  const ramp=[0,.55,1];
  assert.notEqual(gateKey(ramp),gateKey([0,.35,1]));
  const node=appendGate(doc,null,ramp);
  assert.equal(globalThis.document,old);
  assert.equal(node.getName(),'Jamsil east gates');
  const p=node.getMesh().listPrimitives()[0];
  assert.equal(p.getMaterial().getBaseColorTexture(),null);
  assert.equal(p.getMaterial().getEmissiveTexture(),null);
  const bytes=encodeMesh(node,p,false);
  const read=offset=>bytes.readFloatLE(offset);
  const nv=bytes.readUInt32LE(4),ni=bytes.readUInt32LE(8);
  const xyz=new Float32Array(3*nv),v=new Vector3(),n=new Vector3();
  const {mesh,dispose}=gateLayout();
  try {
    const {position,normal}=mesh.geometry.attributes;
    assert.equal(nv,position.count);
    assert.equal(ni,mesh.geometry.index.count);
    for (let i=0;i<nv;i++) {
      const at=16+56*i;
      v.set(read(at+4),read(at+8),-read(at)).multiplyScalar(.01).toArray(xyz,3*i);
      assert.ok(v.distanceTo(n.fromBufferAttribute(position,i).applyMatrix4(mesh.matrix))<.00001);
      v.set(read(at+16),read(at+20),-read(at+12));
      assert.ok(v.distanceTo(n.fromBufferAttribute(normal,i).transformDirection(mesh.matrix))<.00001);
    }
  } finally { dispose(); }

  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(xyz,3));
  g.setIndex(Array.from({length:ni},(_,i)=>bytes.readUInt32LE(16+56*nv+4*i)));
  const object=new Mesh(g,new MeshBasicMaterial({side:DoubleSide}));
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.1);
  let hits=0;
  function tread(x,y,z) {
    const q=local(x,z);
    ray.ray.origin.set(q.x,y+.05,q.z);
    const [hit]=ray.intersectObject(object,false);
    assert.ok(hit && Math.abs(hit.point.y-y)<.0001,'Missing landing at '+[x,y,z]);
    hits++;
  }
  for (const z of doors) tread(103.3,base,z);
  for (const [x,u,z,w,h] of landings) tread((x+u)/2,h,(z+w)/2);
  for (const f of flights) for (const {a,b,y} of f.steps)
    tread(...f.point((a+b)/2,y,0));
  console.log('[PASS] Jamsil east gates, walkable thresholds, landings and steps',nv,ni/3,hits);
}
