// Feed the editor mould a real temple layout without launching a GPU
// or fetching art. KWM carries the UVs even on the canvasless build.
import { writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { yardModel } from '../../../tools/pc/world/landmark-yards.mjs';
import { encodeMesh } from '../../../tools/pc/ue-mesh.mjs';

const {glb}=await yardModel('bongeunsa-yard',false);
const root=(await new NodeIO().readBinary(glb)).getRoot();
for (const name of ['place-bongeunsa-yard-glow','yard-bell-lamp','yard-bell-chime']) {
  const node=root.listNodes().find(n=>n.getName()===name);
  const prim=node.getMesh().listPrimitives()[0];
  const encode=()=>encodeMesh(node,prim,true,null,true);
  if (name==='yard-bell-lamp') writeFileSync('yard-unpainted.kwm',encode());
  // The unpainted preview uses 18% opacity. A mapped, masked temple
  // uses a unit factor, with coverage in the texture instead.
  prim.getMaterial().setBaseColorFactor([1,1,1,1]);
  writeFileSync(name+'.kwm',encode());
}
