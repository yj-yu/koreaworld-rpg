// Artwork from the shared river is prepared once for both live and direct
// Unreal sessions. No second gameplay map or bridge coordinate table.
import { createHash } from 'node:crypto';
import { Worker } from 'node:worker_threads';
import { Document } from '@gltf-transform/core';
import { hanRevision } from './han-inputs.mjs';

export function bakeHan(tiles) {
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./han-scene.mjs',import.meta.url),{
      workerData:{tiles,bakeHan:true},execArgv:[],
    });
    let result;
    worker.once('message',value=>{ result=value; });
    worker.once('error',reject);
    worker.once('exit',status=>status===0 && result ? resolve(result) : reject(Error('Incomplete Han bake')));
  });
}

const bands=[['han-water'],['han-bridge-decks','han-bridge-steel'],['han-bridge-near']];
const id=n=>n<0?'n'+(-n):'p'+n;
const credit='KO-OP, Han River and shared bridge builders. See docs/ASSETS.md';
const license='Review LICENSE-DATA.md';

export function riverEntry(name,meshes) {
  const hash=createHash('sha256').update(name);
  for (const {name,xyz,normals,colors,uv,tags,indices,finish,tint} of meshes) {
    hash.update(JSON.stringify([name,finish,tint,xyz.length,indices.length]));
    for (const part of [xyz,normals,colors,uv,tags,indices]) hash.update(part);
  }
  return {sha256:hash.digest('hex'),credit,license};
}

export function hanDocument(meshes) {
  const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene('Han River');
  const attr=(kind,array)=>doc.createAccessor().setBuffer(buffer).setType(kind).setArray(array);
  for (const {name,xyz,normals,colors,uv,tags,indices,finish,tint} of meshes) {
    const mat=doc.createMaterial(name).setBaseColorFactor([...tint,1])
      .setRoughnessFactor(finish[0]).setMetallicFactor(finish[1]);
    const prim=doc.createPrimitive().setMaterial(mat)
      .setAttribute('POSITION',attr('VEC3',xyz)).setAttribute('NORMAL',attr('VEC3',normals))
      .setAttribute('COLOR_0',attr('VEC3',colors)).setAttribute('TEXCOORD_0',attr('VEC2',uv))
      .setAttribute('TEXCOORD_1',attr('VEC2',tags)).setIndices(attr('SCALAR',indices));
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
  }
  return doc;
}

// The long ribbon, superstructure and close fittings have independent
// residency. They all enter the normal 1 km upload queue. Keep the original
// concrete and steel colours even in a reader without the optional shaders.
export async function stageHan(tiles,cache,parts) {
  if (tiles?.size===0) return {groups:[]};
  const {cells,palette,level,deck,steel,bridges,shows}=await bakeHan(tiles);
  const revision=hanRevision();
  const groups=[];
  for (const {tx,tz,meshes} of cells) {
    for (const m of meshes) {
      const water=m.name==='han-water';
      m.finish=water?[.17,0]:m.name==='han-bridge-steel'?steel:deck;
      m.tint=water?palette[0].water[0]:[1,1,1];
    }
    for (const [i,names] of bands.entries()) {
      const rows=meshes.filter(m=>names.includes(m.name));
      if (!rows.length) continue;
      const name='exhibits/han-'+id(tx)+'-'+id(tz)+'/'+i;
      const source=riverEntry(name,rows);
      const hit=cache.get(name,'base',source);
      const art=hit??await parts(name,'base',source,'prop',null,hanDocument(rows));
      if (art.parts.length!==rows.length || art.parts.some((p,k)=>p.sourceNode!==rows[k].name))
        throw Error('Unmatched river surface '+name);
      // An edit to the web shader rebinds both cached and new spans.
      // Model bytes are unchanged when only the finish changes.
      for (const part of art.parts) {
        part.han=true;
        part.hanSource=revision;
      }
      groups.push({id:name,category:'prop',display:[tx,tz,-50000,50000,0],variants:[art],reused:!!hit});
    }
  }
  return {groups,river:groups.length?{palette,level,bridges,shows:{revision,...shows}}:undefined};
}
