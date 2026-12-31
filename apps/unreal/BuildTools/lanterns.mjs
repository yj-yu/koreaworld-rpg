// Feed the editor mould a real temple layout without launching a GPU
// or fetching art. KWM carries the UVs even on the canvasless build.
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { NodeIO } from '@gltf-transform/core';
import { yardModel } from '../../../tools/pc/world/landmark-yards.mjs';
import { encodeMesh } from '../../../tools/pc/ue-mesh.mjs';
import { measureBell } from '../../../tools/pc/world/yard-casting.mjs';

const {glb}=await yardModel('bongeunsa-yard',false);
const root=(await new NodeIO().readBinary(glb)).getRoot();
{
  const levels=root.listNodes().find(n=>n.getName()==='place-bongeunsa-yard-levels');
  const body=levels.getMesh().listPrimitives()[0];
  const fit=measureBell(body);
  assert.equal(fit.rings.length,10);
  assert.ok(Math.abs(fit.h-2.04)<.001);
  assert.equal(fit.studs.length,4);
  assert.ok(fit.studs.every(s=>Math.abs(s.r-.13)<.001));
  const pos=body.getAttribute('POSITION');
  const moved=pos.getArray().slice();
  // A relocated pavilion needs no second centre or hand-authored yaw.
  for (let j=0;j<moved.length;j+=3) {
    moved[j]-=500;
    moved[j+1]+=3;
    moved[j+2]-=500;
  }
  pos.setArray(moved);
  const shifted=measureBell(body);
  assert.ok(shifted.centre.sub(fit.centre).toArray().every((x,i)=>Math.abs(x-(i===1?3:-500))<.001));
  const normal=body.getAttribute('NORMAL');
  normal.setArray(new Float32Array(normal.getArray().length));
  assert.equal(measureBell(body),undefined,'Never synthesize a missing set of bosses');
}
for (const name of ['place-bongeunsa-yard-glow','yard-bell-lamp','yard-bell-chime','yard-bell-log','yard-bell-ladle']) {
  const node=root.listNodes().find(n=>n.getName()===name);
  const prim=node.getMesh().listPrimitives()[0];
  const encode=()=>encodeMesh(node,prim,true,null,true);
  if (name==='yard-bell-lamp') writeFileSync('yard-unpainted.kwm',encode());
  // The unpainted preview uses 18% opacity. A mapped, masked temple
  // uses a unit factor, with coverage in the texture instead.
  prim.getMaterial().setBaseColorFactor([1,1,1,1]);
  writeFileSync(name+'.kwm',encode());
}
