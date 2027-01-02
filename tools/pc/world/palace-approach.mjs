// Deoksugung fits the deck and both abutments to the loaded terrain.
// Run the same fitting pass offline. The game owns the walking surface.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createHash } from 'node:crypto';
import { connect } from '../../../public/palaces/grounds.js';
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { surfaceAt } from '../surface.mjs';
import { append } from './landmark-stands.mjs';
import { locations,placements } from './landmarks.mjs';
import { openMap } from './terrain.mjs';
import { readFileSync } from './build-inputs.mjs';

// The shared builder shears each block along both axes. Applying the
// whole matrix here preserves those slopes through glTF TRS conversion.
function paving(blocks) {
  const copies=[],pose=new T.Matrix4(),colour=new T.Color();
  for (let i=0;i<blocks.count;++i) {
    const g=blocks.geometry.clone();
    blocks.getMatrixAt(i,pose);
    blocks.getColorAt(i,colour);
    g.applyMatrix4(pose);
    const rgb=new Float32Array(g.attributes.position.count*3);
    for (let j=0;j<rgb.length;j+=3) colour.toArray(rgb,j);
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    copies.push(g);
  }
  const result=new T.Mesh(mergeGeometries(copies),blocks.material);
  result.name=blocks.name;
  result.applyMatrix4(blocks.matrixWorld);
  for (const g of copies) g.dispose();
  return result;
}

export async function fitApproach(id,obj,name) {
  const owners=locations.filter(({row})=>row.asset===id);
  if (owners.length!==1 || name!=='deoksu-bridge') throw Error('Ambiguous bridge host');
  const {row}=owners[0];
  const map=await openMap();
  try {
    const ground=await map.mesh(...row.tile);
    const owner=placements(...row.tile,ground).find(p=>p.asset===id);
    if (!owner || row.scale!==1) throw Error('Missing bridge reference');
    const base=new T.Group();
    base.position.set(row.x,owner.location[2]*.01,row.z);
    base.rotation.y=row.ry;
    base.add(obj);
    const sample=surfaceAt(ground);
    // These joints lie inside the host tile. Stop on a changed layout
    // instead of using an unrelated tile or extrapolating zero height.
    connect(T,obj,name,(x,z)=>{
      if (Math.floor(x/size)!==row.tile[0] || Math.floor(z/size)!==row.tile[1])
        throw Error('Approach crossed tile');
      const y=sample(x,z);
      if (!Number.isFinite(y)) throw Error('Missing ground at bridge');
      return y;
    });
    base.remove(obj);
    obj.updateMatrixWorld(true);
    const blocks=obj.getObjectByName('palace-join-'+name);
    if (!blocks?.isInstancedMesh || !blocks.instanceColor || !blocks.count) throw Error('Missing bridge joints');
    const key=createHash('sha256').update(JSON.stringify(obj.children[0].matrixWorld.elements));
    key.update(blocks.instanceMatrix.array).update(blocks.instanceColor.array);
    for (const path of ['./palace-approach.mjs','./landmark-stands.mjs','../../../public/palaces/grounds.js'])
      key.update(readFileSync(new URL(path,import.meta.url)));
    return {
      key:key.digest('hex'),
      appendTo(doc) {
        const mesh=paving(blocks);
        append(doc,doc.getRoot().listScenes()[0],mesh);
        mesh.geometry.dispose();
      }
    };
  } finally { map.restore(); }
}
