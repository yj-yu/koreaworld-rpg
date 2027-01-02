// The simple cups, wedges and parasols in the street GLBs are placeholders
// for the original game's street-planters and cafe-terraces. Resolve them
// once, at their existing metre anchors. This optional tier changes neither
// the location of the street nor the live game's placement and collision.
import { createHash } from 'node:crypto';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import * as THREE from 'three';
import { dress,findPlanters,FRAMES,planter,sign,wordFor } from '../../../public/props-ext/street-planters.js';
import { CLOTH,SEAT,findSets,served,terraceSet } from '../../../public/props-ext/cafe-terraces.js';
import { shape } from '../../../public/props/shop-alley-shapes.js';
import { shade,toGeometry } from '../../../public/props/shop-alley-kit.js';
import { loadWorkerData,shopRows } from '../../../src/worker-init-data.js';
import { existsSync,readFileSync } from './build-inputs.mjs';
import { readModel } from '../gltf.mjs';

const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const geometry=new Map();
const finish=job=>{
  let r;
  do r=job.next(); while(!r.done);
  return r.value;
};

// Same connected components as street-clear.js, before the mobile mesh
// folds them away. Keep the full precision of the world position for the
// game's plant and colour selectors, including in distant provinces.
function pieces(node,prim,row) {
  const pos=prim.getAttribute('POSITION'),rgb=prim.getAttribute('COLOR_0'),index=prim.getIndices()?.getArray();
  if (!rgb || !pos || !index || prim.getMode()!==4 || prim.listTargets().length) return;
  const parent=Int32Array.from({length:pos.getCount()},(_,i)=>i);
  const root=i=>{while(i!==parent[i]) i=parent[i]=parent[parent[i]];return i;};
  for(let i=0;i<index.length;i+=3) {
    const a=root(index[i]);
    parent[root(index[i+1])]=a;
    parent[root(index[i+2])]=a;
  }
  const matrix=new THREE.Matrix4().fromArray(node.getWorldMatrix()),v=new THREE.Vector3();
  const bounds=new Map(),scratch=[];
  for(let i=0;i<parent.length;i++) {
    const key=root(i);
    v.fromArray(pos.getElement(i,scratch)).applyMatrix4(matrix);
    const x=v.x+row.x,y=v.y,z=v.z+row.z,b=bounds.get(key);
    if (!b) bounds.set(key,[x,y,z,x,y,z,i]);
    else {
      b[0]=Math.min(b[0],x); b[1]=Math.min(b[1],y); b[2]=Math.min(b[2],z);
      b[3]=Math.max(b[3],x); b[4]=Math.max(b[4],y); b[5]=Math.max(b[5],z);
    }
  }
  const colour=i=>rgb.getElement(i,[]);
  const pots=finish(findPlanters(bounds,colour)),tables=finish(findSets(bounds,colour));
  if (!pots.length && !tables.length) return;
  // Two seats may touch the same foot. As in street-clear.js, each part
  // is hidden once even if several neighbouring sets identify it.
  const drop=new Set([...pots,...tables].flatMap(item=>item.roots));
  // A component consists of whole triangles. Never touch the position,
  // attributes or order of the surviving corners, including lamp faces.
  const kept=index.filter(i=>!drop.has(parent[i]));
  if (kept.length%3) throw Error('Incomplete street mesh');
  if(kept.length) prim.setIndices(prim.getIndices().clone().setArray(kept));
  else if(node.getMesh().listPrimitives().length>1) node.getMesh().removePrimitive(prim);
  else node.setMesh(null);
  return {pots,tables,removed:(index.length-kept.length)/3};
}

// Only the game's category reaches the art. No store name, schedule or
// address is written into the model. An absent list gets a plain slate.
async function nearby(boards) {
  if (!boards.length) return [];
  const {manifest,openMap}=await import('./terrain.mjs');
  const cells=new Map();
  for(const {x,z} of boards)
    for(let a=Math.floor((x-14)/500);a<=Math.floor((x+14)/500);a++)
      for(let b=Math.floor((z-14)/500);b<=Math.floor((z+14)/500);b++)
        cells.set(a+','+b,[a,b]);
  const map=await openMap();
  try {
    const {commSigns}=await loadWorkerData(path=>path),shops=[];
    for(const [key,[x,z]] of cells) {
      const local=manifest.chunks[key];
      let list;
      if (local) {
        if (local.sFile && /^s_-?\d+_-?\d+\.json$/.test(local.sFile)) {
          const file=new URL('../../../public/chunks/'+local.sFile,import.meta.url);
          if (existsSync(file)) list=JSON.parse(readFileSync(file));
        }
      } else {
        const block=await map.korea.buildChunk(x,z);
        if (!block.missing) list=map.korea.krSigns(block.signs);
      }
      for(const shop of shopRows(commSigns.get(key),list)??[]) shops.push(shop);
    }
    return shops;
  } finally { map.restore(); }
}

const hash=(x,z)=>{
  const q=Math.sin(Math.floor(x*4)*12.9898+Math.floor(z*4)*78.233)*43758.5453;
  return q-Math.floor(q);
};
function furniture(pots,tables,shops,bare) {
  // Keep the authored heights. They already contain the slope within the
  // landmark. Its live terrain offset belongs to the unchanged root.
  const plants=dress(pots,()=>false,null,()=>undefined,[],[],bare);
  const items=plants.map(item=>({...item,c:shade(item.c,.82+.3*(item.q*13%1))}));
  for(const {sign:board} of pots) if (board) {
    const {x,z}=board,q=hash(x+9,z),word=wordFor(shops,x,z);
    const key=word===0 || word===1?'s'+word:'slate';
    const c=shade(FRAMES[Math.floor(q*89)%FRAMES.length],.82+.3*(q*13%1));
    items.push({...board,key,c,s:1,yaw:board.yaw+(q<.5?Math.PI/2:0)+(q*7%1-.5)*.4});
  }
  for(const {x,y,z,yaw,kind} of tables) {
    if(!served(shops,x,z)) continue;
    if(items.some(q=>Math.hypot(q.x-x,q.z-z)<(q.r??.95)+.8)) continue;
    const q=hash(x,z),pal=kind?CLOTH:SEAT,c=shade(pal[Math.floor(q*97)%pal.length],.85+.25*(q*13%1));
    items.push({x,y,z,c,s:1,yaw:yaw+(q>.5?Math.PI:0),key:'t'+(kind && bare?2:kind)});
  }
  return items;
}

// White carries the instance paint in the game's sharedPaint. The other
// vertex colours already describe the soil, leaves, iron, cloth and chalk.
function form(key) {
  if (geometry.has(key)) return geometry.get(key);
  const simple=k=>{ k.text=()=>{}; sign(k,0); };
  const kit=key==='slate'?shape(simple,2):key[0]==='s'?shape(sign,2,+key[1]):
    key[0]==='t'?shape(terraceSet,2,+key[1]):shape(planter,2,{kind:+key[1],bare:key[2]==='b'});
  const g=toGeometry(THREE,kit);
  geometry.set(key,g);
  return g;
}

// One static Nanite section for a whole street, never one component per
// cup, leaf, chair or chalk stroke. Write directly into the final arrays.
function batch(doc,items,row) {
  const buffer=doc.getRoot().listBuffers()[0];
  let vertices=0,indices=0;
  for(const {key} of items) {
    const g=form(key);
    vertices+=g.attributes.position.count;
    indices+=g.index.count;
  }
  const pos=new Float32Array(vertices*3),norm=new Float32Array(pos.length);
  const rgb=new Uint8Array(pos.length),index=new Uint32Array(indices);
  const byte=x=>Math.round(255*Math.max(0,Math.min(1,x)));
  let v=0,j=0;
  for(const {key,x,y,z,yaw,s,c} of items) {
    const g=form(key),ca=Math.cos(yaw),sa=Math.sin(yaw);
    const {position:{array:P},normal:{array:N},color:{array:C}}=g.attributes;
    for(const i of g.index.array) index[j++]=i+v/3;
    for(let i=0;i<P.length;i+=3,v+=3) {
      pos[v]=x-row.x+s*(ca*P[i]+sa*P[i+2]);
      pos[v+1]=y+s*P[i+1];
      pos[v+2]=z-row.z+s*(ca*P[i+2]-sa*P[i]);
      norm[v]=ca*N[i]+sa*N[i+2]; norm[v+1]=N[i+1]; norm[v+2]=ca*N[i+2]-sa*N[i];
      const painted=Math.min(C[i],C[i+1],C[i+2])>=.985;
      for(let k=0;k<3;k++) rgb[v+k]=byte(painted?c[k]:C[i+k]);
    }
  }
  const attr=(type,array)=>doc.createAccessor().setType(type).setBuffer(buffer).setArray(array);
  const paint=doc.createMaterial('Street paint').setMetallicFactor(.05).setRoughnessFactor(.68);
  const part=doc.createPrimitive().setMaterial(paint).setIndices(attr('SCALAR',index))
    .setAttribute('POSITION',attr('VEC3',pos)).setAttribute('NORMAL',attr('VEC3',norm))
    .setAttribute('COLOR_0',attr('VEC3',rgb).setNormalized(true));
  const mesh=doc.createMesh('Street furniture').addPrimitive(part);
  doc.getRoot().listScenes()[0].addChild(doc.createNode('Street furniture').setMesh(mesh));
  return indices/3;
}

export async function furnitureDetail(id,bytes,row,season,fit) {
  if (!/^models\/heroes\/[a-z0-9-]+-street$/.test(id) || row?.asset!==id ||
      row.ry!==0 || row.scale!==1 || !Number.isFinite(row.x+row.z)) return;
  const doc=await readModel(bytes,id),root=doc.getRoot();
  if (root.listScenes().length!==1 || root.listAnimations().length || root.listSkins().length) return;
  fit?.apply(doc);
  const used=new Set(),pots=[],tables=[];
  let removed=0;
  for(const node of root.listNodes()) {
    const mesh=node.getMesh();
    if (!mesh) continue;
    if (used.has(mesh)) return;
    used.add(mesh);
    for(const prim of mesh.listPrimitives()) {
      const set=pieces(node,prim,row);
      if (!set) continue;
      pots.push(...set.pots); tables.push(...set.tables); removed+=set.removed;
    }
  }
  if (!removed) return;
  const boards=pots.map(p=>p.sign).filter(Boolean);
  const shops=await nearby([...boards,...tables]).catch(()=>null);
  const items=furniture(pots,tables,shops,season.k==='bare');
  if (!items.length) return;
  const added=batch(doc,items,row);
  for(const ext of root.listExtensionsUsed()) if(ext.extensionName==='EXT_meshopt_compression') ext.dispose();
  const glb=await io.writeBinary(doc);
  return {glb,replacement:true,removed,added,items,entry:{
    sha256:createHash('sha256').update(bytes).update(glb).digest('hex'),
    license:'CC-BY-SA-4.0',credit:'KO-OP (yj-yu/koreaworld-rpg), estimated street planters, signs and cafe terraces'}};
}
