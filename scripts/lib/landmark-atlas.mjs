import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { weldPrimitive } from '@gltf-transform/functions';
import { exportHeritageGlb } from './heritage-park-kit.mjs';

// Keep positions in centimetres, preserving the site pivot and hard edges.
// Bucket 1 holds the surfaces with paired day and night PNGs.
export async function exportLandmarkAtlas(b,id,file,uv,maps){
  const io=new NodeIO().registerExtensions([KHRMeshQuantization]);
  const stats=await exportHeritageGlb(b,{prefix:id,outPath:file});
  const doc=await io.read(file),root=doc.getRoot();
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  const [day,night]=maps.map(image=>doc.createTexture().setMimeType('image/png').setImage(image));
  for(const node of root.listNodes()){
    const prim=node.getMesh().listPrimitives()[0],mat=prim.getMaterial();
    const pos=prim.getAttribute('POSITION'),norm=prim.getAttribute('NORMAL'),color=prim.getAttribute('COLOR_0');
    if(mat.getName().endsWith('_water')){
      if(uv.length!==2*pos.getCount())throw Error('UV count');
      prim.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setArray(new Float32Array(uv)).setBuffer(root.listBuffers()[0]));
      mat.setBaseColorTexture(day).setEmissiveTexture(night).setEmissiveFactor([1,1,1]).setExtras({receiveShadow:true});
    }
    if(pos.getArray().some(v=>Math.abs(v)>327.67))throw Error('Centimetre range');
    pos.setArray(Int16Array.from(pos.getArray(),v=>Math.round(100*v)));
    norm.setArray(Int8Array.from(norm.getArray(),v=>Math.round(127*v))).setNormalized(true);
    color.setArray(Uint8Array.from(color.getArray(),v=>Math.round(255*v))).setNormalized(true);
    weldPrimitive(prim,{overwrite:true});
    node.setScale([.01,.01,.01]);
  }
  await io.write(file,doc);
  return stats;
}
