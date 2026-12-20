// Run after scripts/blender/gen_hero_gongju_magoksa_pagoda.py.
// Estimate reflected courtyard light separately on stone and metal. No new draws.
import {NodeIO} from '@gltf-transform/core';
import {PNG} from 'pngjs';

const io=new NodeIO();
const path='public/models/heroes/gongju-magoksa-pagoda.glb';
const doc=await io.read(path);
const root=doc.getRoot();
const ramp=new PNG({width:128,height:2});
for(let i=0;i<256;i++){
  const v=Math.round(255*(i%128/127)**(1/2.2));
  ramp.data.set([v,v,v,255],i*4);
}
const texture=root.listTextures().find(t=>t.getName()==='Courtyard light') ?? doc.createTexture('Courtyard light');
texture.setImage(PNG.sync.write(ramp)).setMimeType('image/png');
for(const mesh of root.listMeshes())for(const prim of mesh.listPrimitives()){
  const mat=prim.getMaterial(),metal=mat.getName()==='Magoksa gilt bronze stupa';
  if(!metal && mat.getName()!=='Magoksa stone courses')throw Error(mat.getName());
  const pos=prim.getAttribute('POSITION'),normal=prim.getAttribute('NORMAL');
  const uv=new Uint16Array(pos.getCount()*2);
  for(let i=0;i<pos.getCount();i++){
    const [,y]=pos.getElement(i,[]);
    const [x,up,z]=normal.getElement(i,[]);
    const light=(.46+.24*z-.12*x+.38*up)*(.59+.4*Math.min(1,y/3));
    uv[i*2]=Math.round(65535*Math.max(.04,Math.min(.96,light)));
    uv[i*2+1]=32768;
  }
  const attr=prim.getAttribute('TEXCOORD_0')??doc.createAccessor().setType('VEC2').setBuffer(root.listBuffers()[0]);
  prim.setAttribute('TEXCOORD_0',attr.setArray(uv).setNormalized(true));
  mat.setEmissiveTexture(texture).setEmissiveFactor(metal?[.28,.14,.04]:[.17,.117,.071]).setExtras({receiveShadow:true});
}
await io.write(path,doc);
