// Take the order, occupancy, height and actual atlas frame from the
// game's supporter builder. Keep a single quad and an ordered seat file.
// The close models still come from the same sitting citizens as before.
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { supporters } from '../../../public/sites/jamsil-football/stands.js';

const atlas=new URL('../../../public/sites/jamsil-football/supporters.webp',import.meta.url);

export function standFans(seating,accept) {
  if (!seating.supporters) return;
  const scene=new THREE.Scene(),row=[];
  const entry={x:0,y:0,z:0,seating:{*supporters(n){
    if (!Number.isInteger(n) || n<1 || n>16384) throw Error('Invalid stand capacity');
    for (const q of seating.supporters(n)) { row.push(q);yield q; }
  }}};
  // The painter only needs the offline image handle while filling its
  // vertex arrays. No browser, renderer or URL from the playing session.
  const previous=Object.getOwnPropertyDescriptor(globalThis,'Image');
  const live=supporters({THREE,scene,st:{pos:{x:0}},night:()=>0},entry);
  let crowd,plate;
  try {
    globalThis.Image=class { removeAttribute(){} };
    let prior=0;
    for (let tick=0;tick<128;tick++) {
      live.draw({tick,goalTick:-1,added:[0,0]},60);
      crowd=scene.getObjectByName('Jamsil supporters');
      if (!crowd?.isMesh || !row.length || row.length>16384 ||
          crowd.geometry.drawRange.count!==6*row.length) throw Error('Unsupported supporter batch');
      if (row.length===prior) break;
      prior=row.length;
    }
    const a=crowd.geometry.attributes,rows=Buffer.alloc(20*row.length);
    for (const [i,{x,y,z,yaw}] of row.entries()) {
      const start=i*4,at=i*20,xyz=[-z*100,x*100,y*100];
      const u=Math.round((a.uv.getX(start)+a.uv.getX(start+1))*256);
      const v=512-Math.round((a.uv.getY(start)+a.uv.getY(start+2))*256);
      const rise=Math.round((a.position.getY(start+2)-a.position.getY(start))*crowd.scale.y*1000);
      if (!xyz.every(n=>Math.abs(n)<16000) || !(xyz[2]>=0 && xyz[2]<6000) ||
          !Number.isFinite(yaw) || u<0 || u>=512 || u%64!==32 || v<0 || v>=512 || v%128!==64 ||
          !(rise>=1400 && rise<=1800)) throw Error('Invalid supporter frame');
      for (let j=0;j<3;j++) rows.writeFloatLE(xyz[j],at+4*j);
      rows.writeUInt16LE(Math.round(-yaw*65536/(2*Math.PI))&65535,at+12);
      rows.writeUInt16LE(u,at+14);
      rows.writeUInt16LE(v,at+16);
      rows.writeUInt16LE(rise,at+18);
    }
    // Bound the whole card. The material crops the top to the source
    // height without scaling the legs or seat height of a nearby model.
    plate=new THREE.Mesh(new THREE.PlaneGeometry(1.08,1.80).translate(0,.915,.08),
      new THREE.MeshStandardMaterial({roughness:.9,metalness:0,side:THREE.DoubleSide}));
    plate.name=crowd.name;
    accept(plate,readFileSync(atlas),crowd.material.alphaTest);
    return rows.toString('base64');
  } finally {
    if (previous) Object.defineProperty(globalThis,'Image',previous);
    else delete globalThis.Image;
    plate?.geometry.dispose();plate?.material.dispose();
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
  ['office-m_24','senior-f_26','youth-f_24','youth-m_26','office-f_24']
].flat();
export const casts=rows.length;

export function bindSeatedFans(groups,sha) {
  const stand=groups.find(g=>g.id==='models/heroes/jamsil-stadium')?.variants.find(v=>v.supporters);
  if (!stand) return 0;
  const part=stand.parts.at(-3);
  if (part?.sourceNode!=='Jamsil supporters') throw Error('Missing Jamsil fan model');
  const staged=stand.parts.filter(p=>p.sourceNode===part.sourceNode).length;
  const choices=[];
  for (const name of rows) {
    const key='crowd/kr-'+name;
    const pose=groups.find(g=>g.id===key)?.variants.find(v=>v.tier==='base')?.parts;
    if (pose?.length!==1 || pose[0].sourceNode!==key || !/^SM_1_prop_Both_[0-9a-f]{24}$/.test(pose[0].name)) {
      console.warn('Keeping the seats without close fans. Missing original citizen',key);
      stand.parts.splice(-2-staged,staged);
      delete stand.supporters;
      return -staged;
    }
    const hash=pose[0].name.slice(-24);
    choices.push({...part,seated:[hash],wardrobe:sha(hash).slice(0,24)});
  }
  stand.parts.splice(-2-staged,staged,...choices);
  return choices.length-staged;
}
