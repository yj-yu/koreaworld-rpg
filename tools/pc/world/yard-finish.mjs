// Resolution is optional. The base mesh, UV map, anchor and play rules
// remain those of the live place. Never load this generator in the game.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { Document } from '@gltf-transform/core';
import { readModel } from '../gltf.mjs';
import { finish } from './yard-surface.mjs';
import { casting } from './yard-casting.mjs';
import { clay } from './yard-clay.mjs';
import * as hyo from '../../../public/places/hyochang-park-art.js';
import * as temple from '../../../public/places/bongeunsa-yard-art.js';

const art=new Map([
  ['hyochang-park',{...hyo,name:'place-hyochang-park'}],
  ['bongeunsa-yard',{...temple,name:'place-bongeunsa-yard-levels'}]
]);

// Recover complete four-corner patches by their original painted cells.
// Small partial UVs and unrelated surfaces must not acquire fittings.
function panels(node,{C,uv},kind) {
  if (!Object.hasOwn(C,kind)) return [];
  const [u0,v0,u1,v1]=uv(C[kind]);
  const p=node.getMesh().listPrimitives()[0],verts=p.getAttribute('POSITION');
  const tex=p.getAttribute('TEXCOORD_0'),norm=p.getAttribute('NORMAL'),idx=p.getIndices();
  const close=(a,b)=>Math.abs(a-b)<1e-5;
  const corner=j=>{
    const [u,v]=tex.getElement(j,[]);
    const x=close(u,u0)?0:close(u,u1)?1:-1;
    const y=close(1-v,v1)?0:close(1-v,v0)?1:-1;
    return x<0 || y<0 ? -1 : 2*y+x;
  };
  const panels=[];
  for (let i=0;i+5<idx.getCount();i+=3) {
    if (corner(idx.getScalar(i))<0) continue;
    const ids=new Set(Array.from({length:6},(_,j)=>idx.getScalar(i+j)));
    if (ids.size!==4) continue;
    const corners=new Map([...ids].map(j=>[corner(j),j]));
    if (corners.size!==4 || corners.has(-1)) continue;
    const [a,b,c,d]=[0,1,2,3].map(k=>new Vector3(...verts.getElement(corners.get(k),[])));
    const e=b.clone().sub(a),f=d.clone().sub(c),h=c.clone().sub(a);
    const w=(e.length()+f.length())/2,l=(h.length()+b.distanceTo(d))/2;
    const n=new Vector3(...norm.getElement(corners.get(0),[])).normalize();
    const at=(u,v)=>a.clone().addScaledVector(h,v).addScaledVector(e,(1-v)*u).addScaledVector(f,u*v);
    const span=(u1-u0)*4;
    const cell=t=>.5+(t/256-.5)/span;
    if (w>.05 && l>.05) panels.push({a,b,c,d,w,l,n,at,cell,span});
    i+=3;
  }
  return panels;
}

// Coordinates in the original painter's 256 unit cell. Only long
// upright faces get metalwork or painted rafter ends, never box tops.
const upright=f=>f.w>.65 && f.l>.45 && Math.abs(f.n.y)<.1;
function handles(faces,metal) {
  const doors=faces.filter(upright);
  let studs=0,handles=0;
  for (const {at,a,b,w,l,n,cell,span} of doors) {
    const across=b.clone().sub(a).normalize();
    const spacing=(w+l)/(512*span),s=4.28*spacing;
    for (const y of [26,92,160,224]) for (let i=0;i<16;i++) {
      const u=cell(i*16+8);
      if (u<.015 || u>.985) continue;
      const p=at(u,cell(y));
      metal.turn(p,n,across,10,[[s,-.001,0x2b2724],[s,.006,0x46433f],
        [s*.77,s*.66,0x665f58],[s*.3,s*.88,0x858179],[0,s*.93,0x969287]]);
      studs++;
    }
    for (const x of [112,144]) {
      const r=spacing*8,bar=spacing*1.81,p=at(cell(x),.5);
      const ring=Array.from({length:13},(_,j)=>{
        const angle=j*Math.PI/6;
        return [r+bar*Math.cos(angle),.045+bar*Math.sin(angle),0x625c55];
      });
      metal.turn(p,n,across,32,ring);
      metal.turn(p.addScaledVector(a.clone().sub(at(0,1)).normalize(),r),n,across,18,
        [[r*.55,0,0x27211c],[r*.42,.012,0x524d45],[r*.28,.017,0x7f7869],
          [r*.16,.021,0x514e4a],[r*.16,.064,0x48433f],[0,.069,0x918570]]);
      handles++;
    }
  }
  return {handles,studs};
}

function timber(faces,paint) {
  let ends=0;
  for (const {at,a,b,w,l,n,cell,span} of faces.filter(upright)) {
    const across=b.clone().sub(a).normalize(),r=Math.min(w*.026/span,l*.102);
    for (let i=0;i<16;i++) {
      const u=cell(i*16+8);
      if (u<.015 || u>.985) continue;
      const p=at(u,cell(34));
      paint.turn(p,n,across,14,[[r,-.002,0x264c3f],[r,.068,0x316155],
        [r*.91,.077,0x519278],[r*.66,.077,0xe7ddc2],[r*.44,.078,0xe7ddc2],
        [r*.40,.079,0xb4432f],[0,.079,0x983529]]);
      ends++;
    }
  }
  return ends;
}

export async function yardFinish(id,bytes) {
  const painter=art.get(id);
  if (!painter) return;
  const base=await readModel(bytes);
  const node=base.getRoot().listNodes().find(n=>n.getName()===painter.name);
  if (!node) throw Error('Missing outdoor surface '+id);
  const offset=new Vector3(...node.getTranslation());
  const doc=new Document(),scene=doc.createScene(id),buffer=doc.createBuffer();
  const carved=finish(doc,scene,offset,'yard-ceramics',.59);
  const sheet=finish(doc,scene,offset,'yard-forged',.34,.71);
  const beams=finish(doc,scene,offset,'yard-timber',.68);
  const tops=panels(node,painter,'tiles').filter(p=>p.n.y>.35);
  const counts={...clay(tops,carved,beams),...handles(panels(node,painter,'door'),sheet),
    ends:timber(panels(node,painter,'dan'),beams)};
  counts.triangles=carved.emit()+sheet.emit()+beams.emit();
  if (id==='bongeunsa-yard') {
    const cast=finish(doc,scene,offset,'yard-bronze',.368,.72);
    const bosses=casting(node,cast);
    if (bosses) {
      counts.bosses=bosses;
      counts.triangles+=cast.emit();
    }
  }
  if (!counts.triangles) throw Error('No near finish for '+id);
  for (const a of doc.getRoot().listAccessors()) a.setBuffer(buffer);
  return {doc,counts};
}

// The recipe is deliberately local to this attachment. A new rosette
// should not invalidate converted shells, maps or any other landmark.
export function yardRecipe(id,base) {
  if (!art.has(id)) return;
  const hash=createHash('sha256').update(base.sourceHash);
  for (const file of ['yard-finish.mjs','yard-clay.mjs','yard-ridges.mjs','yard-surface.mjs',
    ...(id==='bongeunsa-yard'?['yard-casting.mjs']:[]),'../../../public/places/'+id+'-art.js'])
    hash.update(readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n'));
  return {sha256:hash.digest('hex'),credit:base.credit+', KO-OP tools/pc/world/yard-finish.mjs',license:base.license};
}

export async function addYardFinish(id,glb,variants,parts,cache) {
  if (variants.some(v=>v.tier==='detail')) return;
  const at=variants.findIndex(v=>v.tier==='base');
  const base=variants[at],entry=yardRecipe(id,base);
  if (!entry) return;
  const asset='models/procedural/'+id;
  let detail=cache.get(asset,'detail',entry);
  let reused;
  if (detail?.yardFinish && detail.baseHash===base.sourceHash) {
    reused=detail.parts;
  } else {
    const {doc,counts}=await yardFinish(id,glb);
    detail=await parts(asset,'detail',entry,'prop',null,doc);
    detail.baseHash=base.sourceHash;
    detail.yardFinish=counts;
    detail.parts.unshift(...base.parts);
    reused=base.parts;
  }
  variants.splice(at,0,detail);
  return reused;
}
