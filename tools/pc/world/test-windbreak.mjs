// Check every source corner and the colour headroom before any live
// instances are accepted. --art runs the original browser paint too.
import assert from 'node:assert/strict';
import { NodeIO } from '@gltf-transform/core';
import sharp from 'sharp';
import * as T from 'three';
import { makeStem } from '../../../public/app-ext/north-belt-wood.js';
import { encodeMesh } from '../ue-mesh.mjs';
import { surfaceCoordinates } from '../ue-textures.mjs';
import { stands,stemModel,windbreakGroups } from './windbreak-models.mjs';

export async function checkWindbreakArt(live=false) {
  const io=new NodeIO(),images=[];
  async function compare(slot,src) {
    const {attributes:a,index}=makeStem(T,slot===0);
    const root=(await io.readBinary(src)).getRoot(),node=root.listNodes()[0];
    assert.equal(node.getName(),stands[slot]);
    const p=node.getMesh().listPrimitives()[0],material=p.getMaterial();
    assert.equal(material.getAlphaMode(),'MASK');
    assert.equal(material.getAlphaCutoff(),.386);
    assert.equal(material.getDoubleSided(),true);
    assert.deepEqual(p.getIndices().getArray(),index.array);
    for (const [semantic,key] of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']])
      assert.deepEqual(p.getAttribute(semantic).getArray(),a[key].array);
    const data=encodeMesh(node,p,true,surfaceCoordinates(p),true);
    assert.equal(data.readUInt32LE(4),a.position.count);
    assert.equal(data.readUInt32LE(8),index.count);
    const shade=p.getAttribute('COLOR_0').getArray();
    a.color.array.forEach((v,i)=>assert.ok(Math.abs(1.25*shade[i]-v)<.000001));
    images.push(material.getBaseColorTexture().getImage());
    return {parts:[{sourceNode:node.getName()}]};
  }
  if (live) {
    const groups=await windbreakGroups((id,tier,meta,type,src)=>compare(images.length,src));
    assert.deepEqual(groups.map(g=>g.windbreakSlot),[0,1]);
    assert.ok(groups.every(g=>g.variants[0].parts[0].windbreak));
    assert.deepEqual(images[0],images[1]);
    const {width,height}=await sharp(images[0]).metadata();
    assert.deepEqual([width,height],[1024,1024]);
    const patches=[];
    for (let i=0;i<4;i++) {
      const patch=await sharp(images[0]).extract({left:64+512*(i&1),top:512*(i>>1),width:446,height:250}).raw().toBuffer();
      assert.ok(patch.some(v=>v!==0) && !patches.some(p=>p.equals(patch)));
      patches.push(patch);
    }
  } else {
    const blank=await sharp({create:{width:1,height:1,channels:4,background:'#0000'}}).png().toBuffer();
    for (const [slot] of stands.entries()) await compare(slot,await stemModel(slot,blank));
  }
  console.log('[PASS] Original roadside and field geometry, paint UVs and highlights',live?'with four seasons':'');
}
