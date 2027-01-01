// The same uniform and people packs used by public/people/levels.js.
// This runs on a private worker. It never constructs another match.
import { BufferAttribute,BufferGeometry } from 'three';
import { model } from './activity-kit.mjs';
import { checkPerson,kit } from './person.mjs';

export async function fieldKit(look,rig) {
  checkPerson(look);
  const {parts,rigs}=await kit();
  await rigs();
  const fitted=await parts.build(look,3);
  if (fitted.rig!==rig) throw Error('Changed shared skeleton');
  const {position,normal,color,joints,index,solid}=fitted.mesh;
  const count=position.length/3;
  if (!solid || solid>index.length || count>8192 || solid>36000 ||
      [normal,color,joints].some(row=>row.length!==count*4)) throw Error('Unexpected sports uniform');
  const g=new BufferGeometry(),normals=new Float32Array(position.length),colours=new Float32Array(position.length);
  for (let i=0;i<count;i++) for (let k=0;k<3;k++) {
    normals[3*i+k]=Math.max(-1,normal[4*i+k]/127);
    colours[3*i+k]=color[4*i+k]/255;
  }
  g.setAttribute('position',new BufferAttribute(position,3));
  g.setAttribute('normal',new BufferAttribute(normals,3));
  g.setAttribute('color',new BufferAttribute(colours,3));
  g.setIndex(new BufferAttribute(index.subarray(0,solid),1));
  // model() expects the second weight. The shader in batch.js stores
  // the first. Only the first solid indices draw the full silhouette.
  return model([{geometry:g,skin(i) {
    return [joints[4*i],joints[4*i+1],1-joints[4*i+2]/255];
  }}],{bones:27});
}
