// Narrow, replayable update of a streamed parcel. Never suppress its worker
// shops, doors, collision footprint, signs or road data with a hero exclusion.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync, realpathSync, lstatSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { decodeChunk, encodeChunk, decodeHLOD, encodeHLOD } from '../../src/chunk-format.js';
import { heightAt } from '../bake-props.mjs';

const read=f=>readFileSync(resolve('public',f));
const hash=buf=>createHash('sha256').update(buf).digest('hex');
const bin=b=>Uint8Array.from(b).buffer;
const tile='c_0_0.bin';
export const fixed=v=>+v.toFixed(5);

export function parcelAt(index,fingerprint,lower){
  const raw=read('chunks/'+tile);
  const {buildings,roads}=decodeChunk(bin(raw));
  const block=buildings[index];
  const accepted=lower && block.h===lower && block.hEst ? {...block,h:45.1,hEst:0}:{...block};
  assert.equal(hash(JSON.stringify(accepted)),fingerprint,'review the parcel and placement');
  const pts=accepted.pts;
  const p=Array.from({length:pts.length/2},(_,i)=>[pts[2*i],pts[2*i+1]]);
  const mean=fn=>p.reduce((sum,v)=>sum+fn(...v),0)/p.length;
  const x=mean(x=>x),z=mean((_,z)=>z),dem=heightAt(x,z);
  const base=Math.min(dem,mean(heightAt))-dem;
  const high=base+accepted.h, low=lower ? base+lower:high;
  assert.ok(p.every(([u,v])=>heightAt(u,v)+2.6<dem+low),'terrain changes the street roof');
  const manifest=JSON.parse(read('chunks/manifest.json'));
  function fitHeight(updates){
    if(!lower)return;
    const item=Object.values(manifest.chunks).find(o=>o.file===tile);
    const encode=()=>Buffer.from(encodeChunk(0,0,buildings,roads));
    assert.ok(encode().equals(raw),'review changed chunk format');
    block.h=lower;
    block.hEst=1;
    const next=encode();
    assert.equal(Math.round(Math.max(...buildings.map(b=>b.h))),item.maxH);
    assert.equal(next.length,item.bytes);
    const check=decodeChunk(bin(next));
    assert.deepEqual(check.roads,roads);
    assert.deepEqual(check.buildings,buildings);
    updates.set('chunks/'+tile,next);
    const idx='data/arch-map/index.json',inst='data/arch-inst/0_0.bin';
    const table=read(idx).toString(),arch=read(inst);
    const src=hash(raw),dst=hash(next);
    assert.equal(JSON.parse(table).chunks[tile].chunkSha256,src);
    assert.equal(table.split(src).length,2);
    assert.equal(arch.toString('ascii',0,4),'ARCH');
    assert.equal(arch.toString('hex',16,48),src);
    assert.equal(arch.readUInt16LE(14),buildings.length);
    for(let i=48;i<arch.length;i+=28)
      assert.notEqual(arch.readUInt16LE(i+26),index,'review new facade instance');
    arch.write(dst,16,'hex');
    updates.set(inst,arch);
    updates.set(idx,Buffer.from(table.replace(src,dst)));
    const path=manifest.hlod.file, distant=read(path), lod=decodeHLOD(bin(distant));
    const packed=()=>Buffer.from(encodeHLOD(lod));
    assert.ok(packed().equals(distant));
    const proxy=lod.filter(b=>Math.hypot(b.cx-x,b.cz-z)<.01);
    assert.equal(proxy.length,1);
    const [b]=proxy;
    assert.ok(b.kind===3 && b.w>87 && b.d>35 &&
      [accepted.h,lower].includes(+b.h.toFixed(1)),'review changed HLOD bounds');
    b.h=lower;
    updates.set(path,packed());
  }
  return {p,x,z,dem,high,low,fitHeight,origin:manifest.origin};
}

export function installRetail(site,definition,asset,farShapes,english,wallTags){
  const {x,z,dem,fitHeight,origin:o}=site;
  const {id,name}=definition;
  const path='models/heroes/'+id+'.glb';
  const landmark={
    id,name,gu:'중구',inline:true,
    lat:+(o.lat-z/o.kz).toFixed(11),lon:+(o.lon+x/o.kx).toFixed(11),ry:0,
    approxDims:true,approxFacade:true,glb:path,far:!!farShapes,
    ...definition,
  };
  const updates=new Map([[path,Buffer.from(asset.buffer)]]);
  fitHeight(updates);
  function edit(file,change){
    const source=read(file).toString();
    const content=JSON.parse(source);
    const encode=()=>JSON.stringify(content,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v,
      source.startsWith('{\n')?2:undefined).replaceAll('"__NEG_ZERO__"','-0')+(source.endsWith('\n')?'\n':'');
    assert.equal(encode(),source,'refusing to reformat '+file);
    change(content);
    updates.set(file,Buffer.from(encode()));
  }
  edit('data/landmarks-meta.json',data=>{
    const prior=data.meta.filter(m=>m.id===id || m.glb===path || m.name===name);
    assert.ok(!prior.length || prior.length===1 && prior[0].id===id && prior[0].glb===path);
    if(prior.length)Object.assign(prior[0],landmark);
    else data.meta.push(landmark);
    if(farShapes)data.farShapes[id]=farShapes;
    if(wallTags){
      assert.equal(wallTags.length,farShapes.length);
      data.skyline.walls[id]=wallTags;
    }
  });
  edit('data/world-static.json',data=>{
    assert.ok(!data.heroLandmarks.some(m=>m.id===id || m.name===name));
    data.landmarkDemY[id]=fixed(dem);
  });
  const dict='i18n/en.json';
  let text=read(dict).toString();
  const names=JSON.parse(text);
  for(const {name:key,english:value} of [{name,english},...(site.addresses??[])]){
    assert.ok(key && value);
    if(!Object.hasOwn(names,key)){
      text=text.replace(/\n}(\n?)$/,(_,end)=>',\n  '+JSON.stringify(key)+': '+JSON.stringify(value)+'\n}'+end);
      assert.equal(JSON.parse(text)[key],value,'could not add '+key);
      names[key]=value;
    }
    assert.equal(names[key],value);
  }
  updates.set(dict,Buffer.from(text));
  const changed=[...updates].filter(([p,b])=>!existsSync(resolve('public',p))||!b.equals(read(p)));
  if(process.argv.includes('--check')){
    assert.deepEqual(changed.map(([p])=>p),[],'rebuild '+id);
  }else if(process.argv.includes('--write')){
    for(const [p] of changed){
      const file=resolve('public',p);
      assert.equal(realpathSync(dirname(file)),dirname(file),'private directory required for '+p);
      if(!existsSync(file) && p===path)continue;
      const stat=lstatSync(file);
      assert.ok(realpathSync(file)===file && stat.isFile() && stat.nlink===1,'private copy required for '+p);
    }
    for(const [p,b] of changed)writeFileSync(resolve('public',p),b);
  }
  console.log(english,{x,z,dem,h:definition.h,bytes:asset.buffer.length,tris:asset.tris,changed:changed.map(([p])=>p)});
}
