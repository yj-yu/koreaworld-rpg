// Run the actual Jamsil supporter builder against the same seating table.
// A single five-person model and ordered transforms preserve the game's
// incremental draw. No second layout, occupancy model or cheer clock.
import * as THREE from 'three';
import { supporters } from '../../../public/sites/jamsil-football/stands.js';

export function standFans(seating,accept) {
  if (!seating.supporters) return;
  const scene=new THREE.Scene(),entry={x:0,y:0,z:0,seating};
  const live=supporters({THREE,scene,st:{pos:{x:0}}},entry);
  const material=new THREE.MeshStandardMaterial({roughness:.9,metalness:0,vertexColors:true,side:THREE.DoubleSide});
  try {
    let crowd,prior=-1;
    for (let tick=0;tick<128;tick++) {
      live.draw({tick,goalTick:-1,added:[0,0]},60);
      crowd=scene.getObjectByName('Jamsil supporters');
      if (!crowd?.isInstancedMesh || !crowd.visible || !crowd.instanceColor ||
          crowd.count<1 || crowd.count>4096) throw Error('Unsupported supporter batch');
      if (crowd.count===prior) break;
      prior=crowd.count;
    }
    const mesh=new THREE.Mesh(crowd.geometry,material);
    mesh.name=crowd.name;
    const {geometry}=mesh;
    if (!geometry.index) geometry.setIndex(Array.from({length:geometry.attributes.position.count},(_,i)=>i));
    if (geometry.index.count%3 || geometry.attributes.position.count>8192)
      throw Error('Invalid supporter mould');
    const rows=Buffer.alloc(20*crowd.count),matrix=new THREE.Matrix4(),paint=new THREE.Color();
    for (let i=0;i<crowd.count;i++) {
      crowd.getMatrixAt(i,matrix);
      crowd.getColorAt(i,paint);
      const m=matrix.elements,at=i*20;
      const xyz=[-m[14]*100,m[12]*100,m[13]*100];
      if (!xyz.every(x=>Math.abs(x)<16000) || !(xyz[2]>=0 && xyz[2]<6000) ||
          !(Math.abs(m[0]**2+m[8]**2-1)<.00001 && m[0]===m[10] && m[2]===-m[8]) ||
          m[5]!==1 || m[1] || m[4] || m[6] || m[9]) throw Error('Unsupported supporter pose');
      for (let j=0;j<3;j++) rows.writeFloatLE(xyz[j],at+4*j);
      rows.writeUInt16LE(Math.round(Math.atan2(-m[8],m[0])*65536/(2*Math.PI))&65535,at+12);
      const rgb=paint.toArray();
      if (!rgb.every(x=>x>=0 && x<=1)) throw Error('Invalid supporter colour');
      for (let j=0;j<3;j++) rows.writeUInt16LE(Math.round(rgb[j]*65535),at+14+2*j);
    }
    accept(mesh);
    return rows.toString('base64');
  } finally {
    material.dispose();
    live.dispose();
  }
}

// Reuse the seated frames of nine existing citizens. Keep one original
// geometry on disk and vary the close and middle moulds at cook time.
// Re-link even on a seating cache hit. The originals can change by themselves.
const rows=[
  ['youth-m_24','office-f_27','senior-m_26','youth-f_25','office-m_25'],
  ['senior-f_27','child-boy_25','worker_24','office-m_26','youth-f_26'],
  ['office-f_26','worker_26','youth-m_25','child-girl_24','senior-f_24'],
  ['office-m_24','senior-f_26','youth-f_27','youth-m_26','office-f_24']
];
export const casts=rows.length;

export function bindSeatedFans(groups,sha) {
  const stand=groups.find(g=>g.id==='models/heroes/jamsil-stadium')?.variants.find(v=>v.supporters);
  if (!stand) return 0;
  const part=stand.parts.at(-3);
  if (part?.sourceNode!=='Jamsil supporters') throw Error('Missing Jamsil fan model');
  const staged=stand.parts.filter(p=>p.sourceNode===part.sourceNode).length;
  const choices=[];
  for (const names of rows) {
    const seated=[];
    for (const name of names) {
      const key='crowd/kr-'+name;
      const pose=groups.find(g=>g.id===key)?.variants.find(v=>v.tier==='base')?.parts;
      if (pose?.length!==1 || pose[0].sourceNode!==key || !/^SM_1_prop_Both_[0-9a-f]{24}$/.test(pose[0].name)) {
        console.warn('Keeping the seats without close fans. Missing original citizen',key);
        stand.parts.splice(-2-staged,staged);
        delete stand.supporters;
        return -staged;
      }
      seated.push(pose[0].name.slice(-24));
    }
    choices.push({...part,seated,wardrobe:sha(seated.join('/')).slice(0,24)});
  }
  stand.parts.splice(-2-staged,staged,...choices);
  return choices.length-staged;
}
