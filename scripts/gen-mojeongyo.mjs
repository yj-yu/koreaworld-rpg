// Keep the original road in both directions and add walkable side decks.
// node scripts/gen-mojeongyo.mjs --write, or --check to compare in memory.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { heightAt } from './bake-props.mjs';
import { retireMojeon } from './fit-seoullo-structures.mjs';
import { underMojeon } from './lib/mojeongyo.mjs';
import { parseGlbBuffer, buildGlbBuffer, watermarkGlbBuffer, passesLayer2Threshold } from './lib/glb-watermark.mjs';

const id='mojeongyo', name='모전교', model='models/heroes/'+id+'.glb';
const read = file=>readFileSync(resolve('public',file));
const json = file=>JSON.parse(read(file));
const world='data/world-static.json', channel='data/cheonggyecheon.json', lang='i18n/en.json',
  road='data/road-structures.bin', landmarks='data/landmarks-meta.json';

function pack(file) {
  const {json,bin}=parseGlbBuffer(readFileSync(file));
  const parts=json.meshes.flatMap(m=>m.primitives);
  const triangles=parts.reduce((sum,p)=>sum+json.accessors[p.indices].count/3,0);
  assert.ok(json.extensionsRequired.includes('EXT_meshopt_compression'));
  assert.ok(parts.length===3 && triangles<20000 && json.images.length===1);
  assert.equal(json.materials.filter(m=>m.name==='Bridge_paving').length,1);
  for(const mat of json.materials){
    assert.equal(mat.emissiveTexture?.texCoord,1,'the night UV set must survive compression');
    mat.extras={...mat.extras,receiveShadow:true};
    if(mat.name==='Bridge_paving') mat.extras.roadSurface=true;
  }
  const glb=watermarkGlbBuffer(buildGlbBuffer(json,bin),model);
  console.log(id,{triangles,draws:parts.length,bytes:glb.buffer.length,score:glb.zScore});
  assert.ok(glb.mode==='layer1+layer2' && passesLayer2Threshold(glb.geomBits,glb.matchRate,glb.zScore));
  assert.ok(glb.buffer.length<560*1024);
  return glb.buffer;
}

export function bake(folder,write=false) {
  const {anchor:[x,z,y],coll,plat}=JSON.parse(readFileSync(join(folder,id+'.json')));
  assert.ok(Math.abs(y-heightAt(x,z))<.002,'review north bank datum');
  const data=json(world), map=json(landmarks), o=json('chunks/manifest.json').origin;
  const encode=d=>Buffer.from(JSON.stringify(d,(_,v)=>Object.is(v,-0)?'_neg_0_':v)
    .replaceAll('"_neg_0_"','-0')+(d===data?'\n':''));
  assert.ok(encode(map).equals(read(landmarks)) && encode(data).equals(read(world)),'review JSON packing');
  assert.ok(data.heroLandmarks.every(a=>a.id!==id && a.name!==name));
  const old=map.meta.filter(a=>a.id===id || a.glb===model || a.name===name);
  assert.ok(!old.length || old.length===1 && old[0].id===id && old[0].glb===model);
  const e=old[0]||{id,name,gu:'종로구',inline:true,glb:model};
  Object.assign(e,{
    lat:+(o.lat-z/o.kz).toFixed(11),lon:+(o.lon+x/o.kx).toFixed(11),
    h:1.75,r:65,far:false,near:810,pre:155,ev:450,ry:0,
    approxDims:true,approxFacade:true,emissiveNight:1.23,emissiveDay:.11,coll,plat,
  });
  if(!old.length)map.meta.push(e);
  data.landmarkDemY[id]=y;
  const text=read(lang).toString();
  const translated=JSON.parse(text)[name]?text:text.replace(/\n}(\n?)$/,',\n  "모전교": "Mojeongyo Bridge"\n}$1');
  assert.equal(JSON.parse(translated)[name],'Mojeongyo Bridge');
  const files=new Map([
    [landmarks,encode(map)],[world,encode(data)],[lang,Buffer.from(translated)],
    [road,retireMojeon(read(road))],[channel,encode(underMojeon(json(channel)))],
    [model,pack(join(folder,id+'.glb'))],
  ]);
  const changed=[...files].filter(([path,v])=>!existsSync(resolve('public',path))||!v.equals(read(path)));
  console.log({platforms:plat.length,barriers:coll.length,changed:changed.map(([k])=>k)});
  if(!write)assert.equal(changed.length,0,'stale bridge');
  for(const [path] of changed){
    const p=resolve('public',path);
    assert.equal(realpathSync(dirname(p)),dirname(p));
    if(existsSync(p)){
      const s=lstatSync(p);
      assert.ok(s.isFile() && s.nlink===1 && realpathSync(p)===p);
    }
  }
  for(const [path,v] of changed)writeFileSync(resolve('public',path),v);
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const flag=process.argv[2];
  assert.ok(flag==='--write'||flag==='--check');
  const folder=mkdtempSync(join(tmpdir(),'mojeongyo-'));
  try{
    execFileSync('blender',['-b','--factory-startup','-t','1','--python-exit-code','1',
      '-P','scripts/blender/gen_mojeongyo.py','--',folder],
      {stdio:'inherit',env:{...process.env,OPENBLAS_NUM_THREADS:'1',PYTHONHASHSEED:'1'}});
    bake(folder,flag==='--write');
  }finally{
    rmSync(folder,{recursive:true,force:true});
  }
}
