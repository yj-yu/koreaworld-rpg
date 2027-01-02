// Keep model construction out of the live tile worker. Four immutable
// prototypes cover every bank, including the original Seoul preview.
import { createHash } from 'node:crypto';
import { Document,NodeIO } from '@gltf-transform/core';
import { IcosahedronGeometry } from 'three';
import { hash,reedClump,willow } from '../../../public/hanriver/banks.js';

function stones() {
  const p=[],n=[],c=[],idx=[];
  for (let i=0;i<7;i++) {
    const geo=new IcosahedronGeometry(1,i<3?1:0);
    const a=hash(i,1)*6.283,r=i===0?0:.28+hash(i,2)*.32;
    const px=Math.cos(a)*r,pz=Math.sin(a)*r,angle=hash(i,3)*Math.PI;
    const extent=i===0?.36:.08+.14*hash(i,4);
    const side=.64+.34*hash(i,5),rise=.45+.38*hash(i,6);
    const v=geo.attributes.position;
    for (let j=0;j<v.count;j++) {
      // Identical corners share the same deformation, even on the hard edges.
      const x=v.getX(j),y=v.getY(j),z=v.getZ(j);
      const wear=extent*(.8+.26*hash(x*2000,y*2000,z*2000));
      const l=wear*(x*1.16+y*.23),w=wear*z*side;
      v.setXYZ(j,px+Math.cos(angle)*l-Math.sin(angle)*w,
        wear*(y*rise+.13*x+.07)+.02,pz+Math.cos(angle)*w+Math.sin(angle)*l);
      const albedo=(.055+.103*hash(i,8))*(.78+.26*y);
      c.push(albedo*(1.02+.06*hash(i,9)),albedo,albedo*(.82+.21*hash(i,10)));
      idx.push(idx.length);
    }
    geo.computeVertexNormals();
    p.push(...v.array); n.push(...geo.attributes.normal.array);
    geo.dispose();
  }
  return {p,n,c,idx};
}

export async function bankModel(type) {
  const tree=type==='willow',grass=type==='sedge',rock=type==='gravel';
  const {p,n,c,idx}=tree?willow():rock?stones():reedClump();
  const color=[],uv=[],tag=[];
  for (let i=0;i<p.length;i+=3) {
    const k=tree?i/3*4:i,blade=tree?c[k+3]:!rock;
    const tip=Math.min(1,Math.max(0,p[i+1]/(tree?7.3:1.92)));
    if (grass) {
      p[i+1]*=.39;
      p[i]*=.84; p[i+2]*=.84;
    }
    const tint=!blade?[1,1,1]:tree?[.46,.93,.62]:grass?[.22,.52,.23]:
      i/3>=27*8?[.86,.91,.83]:[.49,.81,.5];
    color.push(...tint.map((gain,channel)=>c[k+channel]*gain));
    // Keep the root stationary. The willow trunk and limbs carry no flex.
    uv.push(tip,blade?1:0);
    tag.push(rock?3:tree?2:1,blade?(tree?.22+tip*.78:tip*tip):0);
  }
  const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene(type);
  doc.getRoot().setDefaultScene(scene);
  const attr=(kind,array)=>doc.createAccessor().setBuffer(buffer).setType(kind).setArray(new Float32Array(array));
  const material=doc.createMaterial('det').setDoubleSided(true).setMetallicFactor(0)
    .setRoughnessFactor(rock?.64:.87);
  const prim=doc.createPrimitive().setAttribute('POSITION',attr('VEC3',p))
    .setAttribute('NORMAL',attr('VEC3',n)).setAttribute('COLOR_0',attr('VEC3',color))
    .setAttribute('TEXCOORD_0',attr('VEC2',uv)).setAttribute('TEXCOORD_1',attr('VEC2',tag))
    .setIndices(doc.createAccessor().setBuffer(buffer).setType('SCALAR').setArray(new Uint16Array(idx)))
    .setMaterial(material);
  scene.addChild(doc.createNode(type).setMesh(doc.createMesh(type).addPrimitive(prim)));
  return Buffer.from(await new NodeIO().writeBinary(doc));
}

export async function bankGroups(parts) {
  const groups=[];
  for (const type of ['silvergrass','sedge','willow','gravel']) {
    const id='nature/'+type,bytes=await bankModel(type);
    const entry={sha256:createHash('sha256').update(bytes).digest('hex'),
      license:'AGPL-3.0-or-later',credit:'KO-OP (yj-yu/koreaworld-rpg), Han River banks and PC scenery'};
    // Map encoding preserves both native wind channels. The group itself
    // remains an instanced prop, with no collision or gameplay state.
    const base=await parts(id,'base',entry,'map',bytes);
    groups.push({id,category:'prop',variants:[base]});
  }
  return groups;
}
