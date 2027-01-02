// Palace stonework shares the web builder, including island cutouts,
// bridge decks, rail openings, painter and tree transforms. A resident
// display cell owns the result. It never installs collision or a visit.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as T from 'three';
import { Document } from '@gltf-transform/core';
import { PONDS } from '../../../public/palaces/pond-plan.js';
import { paintDocument } from './transport-paint.mjs';
import { append } from './landmark-stands.mjs';

const files=['palaces/pond-plan.js','palaces/ponds.js','lib/build-turn.js'];
const source=file=>readFileSync(new URL('../../../public/'+file,import.meta.url));
const credit='KO-OP palace gardens, Overture Maps, © OpenStreetMap contributors (ODbL). Heights and details estimated.';
const license='Review LICENSE-DATA.md and https://www.openstreetmap.org/copyright';

export function gardens(sites) {
  const owners=new Set(sites.map(({row})=>row.id));
  const result=new Map();
  for (const p of PONDS) {
    if (!owners.has(p.land)) continue;
    const tile=[Math.floor(p.x/1000),Math.floor(p.z/1000)];
    const id='exhibits/pond-'+p.id+'/0';
    if (result.has(id)) throw Error('Duplicate palace pond');
    result.set(id,{id,plan:p,display:[...tile,(tile[1]*1000-p.z)*100,(p.x-tile[0]*1000)*100,0]});
  }
  return [...result.values()];
}

// Use the isolated local paint page. Do not change the game, use the
// network, or run the canvas painter on the Unreal game thread.
export async function paintGardens(rows) {
  return paintDocument(add=>{
    for (const file of files) add(file,source(file));
  },page=>page.evaluate(async ids=>{
    const load=path=>import(new URL(path,document.baseURI).href);
    const T=await load('three.module.js');
    const {createPonds}=await load('palaces/ponds.js');
    const {PONDS}=await load('palaces/pond-plan.js');
    const result=[],lakeUniforms={};
    const wire=array=>{
      const bytes=new Uint8Array(array.buffer,array.byteOffset,array.byteLength);
      let binary='';
      for (let i=0;i<bytes.length;i+=16384) binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
      return btoa(binary);
    };
    let granite=null;
    for (const id of ids) {
      const p=PONDS.find(x=>x.id===id),scene=new T.Scene(),trees=[];
      // The streamer's existing lakes already fill the three mapped
      // basins. Only the isolated pools ask the builder for a water sheet.
      const lake=new T.Mesh();
      lake.material.uniforms=lakeUniforms;
      scene.add(lake);
      const streamer={lakeUniforms,addTrees(kind,matrices) {
        if (kind!=='pine') throw Error('Unsupported garden species');
        trees.push(...matrices);
        return {};
      }};
      globalThis.__game={streamer};
      const spans=[];
      const place=createPonds(T,scene,[p],(name,from,to)=>spans.push([name,from,to]));
      place.update(p);
      const meshes=[];
      for (const {name,geometry:g,material} of place.group.children) {
        if (name==='palace-pond-stone') granite=material.map;
        const attributes={};
        for (const [key,a] of Object.entries(g.attributes)) {
          if (!(a.array instanceof Float32Array) || a.normalized) throw Error('Unexpected garden layout');
          attributes[key]=[a.itemSize,wire(a.array)];
        }
        meshes.push({name,attributes,spans:name==='palace-pond-stone'?spans:null,indices:wire(Uint32Array.from(g.index.array)),roughness:material.roughness});
      }
      result.push({id,trees,meshes});
    }
    // The painter finishes its grain through the original build queue.
    for (let i=0;i<120 && granite?.version===1;i++) await new Promise(requestAnimationFrame);
    if (!granite || granite.version<2 || !granite.flipY) throw Error('Incomplete garden stone');
    return {paint:granite.image.toDataURL('image/png').split(',')[1],result};
  },rows.map(r=>r.plan.id)));
}

const bytes=(b64,type=Float32Array)=>{
  const a=Buffer.from(b64,'base64');
  return new type(a.buffer,a.byteOffset,a.byteLength/4);
};

function asTrees(plan,matrices,tile) {
  const n=plan.islands.reduce((sum,i)=>sum+(i.pines||0),0);
  if (matrices.length!==n*16 || n>128) throw Error('Incomplete garden trees');
  return treeTransforms(matrices,tile);
}

// Tree instances for the shared world cell, in Unreal cm.
export function treeTransforms(matrices,tile,northCm=0) {
  const trees=[];
  if (matrices.length%16 || matrices.length>128*16)
    throw Error('Invalid tree matrices');
  for (let i=0;i<matrices.length;i+=16) {
    const m=matrices.slice(i,i+16);
    const yaw=-Math.atan2(m[8],m[0])*180/Math.PI;
    const root=[(tile[1]*1000-m[14])*100,(m[12]-tile[0]*1000)*100,m[13]*100,m[5],yaw];
    if (!root.every(Number.isFinite) || root[0]<-100000 || root[0]>northCm ||
        Math.abs(root[1]-50000)>50000 || m[5]<=0 || m[5]>100) throw Error('Garden tree outside cell');
    trees.push(root);
  }
  return trees;
}

export function pondModel(plan,meshes,paint) {
  const doc=new Document(),scene=doc.createScene(plan.id);
  const expected=['palace-pond-stone','palace-pond-earth',...(plan.own?['water']:[])];
  if (meshes.length!==expected.length || meshes.some((m,i)=>m.name!==expected[i]))
    throw Error('Incomplete garden geometry');
  for (const {name,attributes,spans,indices,roughness} of meshes) {
    const geometry=new T.BufferGeometry();
    geometry.setIndex(new T.BufferAttribute(bytes(indices,Uint32Array),1));
    for (const [key,[size,array]] of Object.entries(attributes))
      geometry.setAttribute(key,new T.BufferAttribute(bytes(array),size));
    const water=name==='water',stone=name==='palace-pond-stone';
    const p=geometry.getAttribute('position');
    if (!p.count || !geometry.index.count || geometry.index.count%3 ||
        Object.values(geometry.attributes).some(a=>a.count!==p.count) ||
        !water && (!geometry.attributes.normal || !geometry.attributes.color) ||
        (stone || water) && !geometry.attributes.uv) throw Error('Empty garden channel');
    if (water) {
      geometry.computeVertexNormals();
      for (let i=0;i<p.count;i++) if (Math.abs(p.getY(i)-plan.water)>.001 || geometry.attributes.normal.getY(i)<.99)
        throw Error('Invalid garden water plane');
    }
    const material=new T.MeshStandardMaterial({roughness:water ? .12 : roughness});
    const mesh=new T.Mesh(geometry,material);
    mesh.name='KP '+(water?'palace-pond-water':name);
    mesh.position.set(-plan.x,0,-plan.z);
    const prim=append(doc,scene,mesh).getMesh().listPrimitives()[0];
    const mat=prim.getMaterial().setDoubleSided(false).setName(mesh.name);
    if (stone) {
      // The web has one stone/wood draw. Use the spare pair in the
      // existing KWM vertex to distinguish the original runs. No new map.
      const kinds=['stone','rail','coping','deck','wood','soil'];
      const tags=new Float32Array(p.count*2);
      let at=0;
      for (const [kind,from,to] of spans) {
        const role=kinds.indexOf(kind);
        if (role<1 || !Number.isInteger(from) || !Number.isInteger(to) || from<at || from>=to || to>p.count)
          throw Error('Invalid garden range');
        for (let j=from;j<to;j++) {
          tags[j*2]=role;
          tags[j*2+1]=j-from+1;
        }
        at=to;
      }
      prim.setAttribute('TEXCOORD_1',doc.createAccessor().setType('VEC2').setArray(tags));
      const uv=prim.getAttribute('TEXCOORD_0').getArray();
      for (let i=1;i<uv.length;i+=2) uv[i]=1-uv[i];
      const map=doc.createTexture().setImage(paint).setMimeType('image/png');
      mat.setBaseColorTexture(map);
      mat.getBaseColorTextureInfo().setWrapS(10497).setWrapT(10497);
    }
  }
  return doc;
}

export async function stageGardens(sites,parts,cache,paint=paintGardens) {
  const rows=gardens(sites);
  if (!rows.length) return [];
  const hash=createHash('sha256');
  for (const path of ['./palace-ponds.mjs','./landmark-stands.mjs','./transport-paint.mjs'])
    hash.update(readFileSync(new URL(path,import.meta.url)));
  for (const file of files) hash.update(source(file));
  const build=hash.digest('hex');
  const pending=[];
  for (const row of rows) {
    row.entry={credit,license,sha256:createHash('sha256').update(build+row.id).digest('hex')};
    row.art=cache.get(row.id,'base',row.entry);
    if (!row.art?.garden) pending.push(row);
  }
  if (pending.length) {
    const {paint:png,result}=await paint(pending);
    if (!png || result?.length!==pending.length) throw Error('Garden painter unavailable');
    const image=Buffer.from(png,'base64');
    for (const row of pending) {
      const {plan,id,display,entry}=row;
      const baked=result.find(r=>r.id===plan.id);
      if (!baked) throw Error('Missing garden '+id);
      try {
        const doc=pondModel(plan,baked.meshes,image);
        const art=await parts(id,'base',entry,'prop',null,doc);
        if (art.parts.length!==baked.meshes.length) throw Error('Missing garden surface');
        art.parts.forEach((p,i)=>{p.pond=['stone','earth','water'][i];});
        art.garden={owner:plan.land,level:plan.water,own:!!plan.own,trees:asTrees(plan,baked.trees,display)};
        row.art=art;
      } catch (error) { console.warn('Keeping terrain at',id,error.message); }
    }
  }
  return rows.filter(r=>r.art?.garden).map(({id,display,art})=>({id,category:'prop',display,variants:[art]}));
}
