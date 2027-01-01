// Keep the three occupied footprints and all street data. Replace only the
// height words used by the ordinary building worker and the skyline instances.
// The setbacks and roof lanterns live above that roof in the landmark layer.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';

const id = 'samseong-ipark', file = 'c_14_10.bin', hash = b => createHash('sha256').update(b).digest('hex');
const path = name => new URL('../public/' + name, import.meta.url);
const round = x => Math.round(x * 100) / 100;
const X = 7165, Z = 5365, Y = heightAt(X,Z);
const specs = [ // index, previous height, lower terrace, crown, storeys, storeys below the setback, hash of the unchanged ring
  [82,179.2,143,156,45,43,'1853eaf25dfec64dda57781fc238d0e8343b33e8e330295aba46a25a8e9eaed5'],
  [83,199.6,142,160,46,42,'afd8bdc7214f935f104014d2a04f090e210f00e3e33031664bd27154c1d686d9'],
  [87,197.7,102,133,39,31,'eaf39da1f373a8d865d47c49adbc7092c9915a90a85192674984f8f0274aafe3'],
];
const raw = readFileSync(path('chunks/'+file));
const { buildings } = decodeChunk(Uint8Array.from(raw).buffer);
assert.equal(raw.toString('ascii',0,4),'SEOU');
export const towers = specs.map(([index,old,h,top,n,floors,check]) => {
  const { pts } = buildings[index];
  let offset = 20;
  for (let j=0; j<index; j++) offset += 6+4*raw.readUInt16LE(offset+4);
  assert.equal(pts.length,56);
  assert.equal(hash(raw.subarray(offset+2,offset+6+pts.length*2)),check);
  const p = Array.from({ length:28 },(_,i)=>[pts[i*2],pts[i*2+1]]);
  const mean = f => p.reduce((s,q)=>s+f(...q),0)/p.length;
  const x = mean(a=>a), z = mean((a,b)=>b);
  // Same roof datum as the chunk worker. The three foundations are not level.
  const y = Math.min(mean((u,v)=>heightAt(u,v)),heightAt(x,z))-Y;
  // 45 degrees clockwise. +u points southeast, +v southwest.
  const origin = [0,1].map(i=>{
    const a=p.map(([a,b])=>b+(i ? -a : a));
    return (Math.min(...a)+Math.max(...a))/2;
  });
  const at = (u,v)=>[(origin[0]-origin[1])/2-X+(u-v)*Math.SQRT1_2,
    (origin[0]+origin[1])/2-Z+(u+v)*Math.SQRT1_2];
  const ring = p.map(([a,b])=>[(a+b-origin[0])*Math.SQRT1_2,(b-a-origin[1])*Math.SQRT1_2]);
  const shoulder=top-6.2;
  return {index,offset,old,x,z,h,n,floors,top,shoulder,y,ring,at};
});

function fit() {
  const changes = [];
  function update(name,fn) {
    const bytes=readFileSync(path(name)), out=Buffer.from(bytes);
    fn(out);
    if (!out.equals(bytes)) changes.push([path(name),out]);
  }
  function json(name,fn) {
    const text=readFileSync(path(name+'.json'),'utf8'), obj=JSON.parse(text);
    const emit=()=>JSON.stringify(obj,(_,v)=>Object.is(v,-0)?JSON.rawJSON('-0'):v,
      text.startsWith('{\n')?2:0)+(text.endsWith('\n')?'\n':'');
    assert.equal(emit()===text,true,'Prevent unrelated changes to '+name);
    fn(obj);
    if (emit()!==text) changes.push([path(name+'.json'),emit()]);
  }
  let digest;
  update('chunks/'+file,bin=>{
    for (const {offset,old,h} of towers) {
      assert.ok([old,h].includes(bin.readUInt16LE(offset)/10));
      bin.writeUInt16LE(h*10,offset);
    }
    digest=hash(bin);
  });
  update('chunks/hlod.bin',bin=>{
    assert.equal(bin.toString('ascii',0,4),'HLOD');
    assert.equal(bin.length,12+bin.readUInt32LE(8)*24);
    for (const {x,z,old,h} of towers) {
      const match=[];
      for (let i=12; i<bin.length; i+=24) {
        if (Math.hypot(bin.readFloatLE(i)-x,bin.readFloatLE(i+4)-z)<.01) match.push(i+16);
      }
      assert.equal(match.length,1);
      assert.ok([old,h].includes(round(bin.readFloatLE(match[0]))));
      bin.writeFloatLE(h,match[0]);
    }
  });
  update('data/arch-inst/14_10.bin',bin=>{
    assert.equal(bin.toString('ascii',0,4),'ARCH');
    assert.equal(bin.length,48+bin.readUInt16LE(12)*28);
    assert.ok([hash(raw),digest].includes(bin.toString('hex',16,48)));
    for (let i=48;i<bin.length;i+=28) assert.ok(!towers.some(t=>t.index===bin.readUInt16LE(i+26)));
    bin.write(digest,16,'hex');
  });
  json('data/arch-map/index',({chunks})=>{
    const r=chunks[file];
    assert.equal(r.count,buildings.length);
    assert.ok([hash(raw),digest].includes(r.chunkSha256));
    r.chunkSha256=digest;
  });
  const coll=[], far=[];
  for (const {y,h,shoulder,top,at} of towers) {
    // Ground collisions stay inside existing solid buildings. The two new
    // landing heights follow the shoulder and the centre of the roof.
    function box(u,v,w,d,low,high,c,solid) {
      const [a,b]=at(u,v).map(round);
      far.push(['b',a,round(y+low),b,w,round(high-low),d,-.7854,c]);
      if (solid) coll.push({pts:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([r,s])=>
        at(u+r*w*.5,v+s*d*.5).map(round)),h:round(y+high)});
    }
    box(1.5,-11,11.8,14,h-1,shoulder,0xa5b5bc,true);
    box(13.8,15.56,7.4,7.3,h-1,shoulder,0x659599,true);
    box(1.5,5.5,12.2,19,h-1,top,0x95acb5,true);
    box(1.5,5.5,22.4,22.6,top-.95,top,0xbcc8cf,false);
  }
  const name='삼성동 아이파크', glb='models/heroes/'+id+'.glb';
  let origin;
  json('chunks/manifest',m=>{
    origin=m.origin;
    const rec=m.chunks['14,10'];
    assert.equal(rec.file,file);
    assert.ok([200,143].includes(rec.maxH));
    const high=Math.max(...buildings.map((b,i)=>towers.find(t=>t.index===i)?.h??b.h));
    assert.equal(high,143);
    rec.maxH=high;
  });
  json('data/landmarks-meta',({meta,farShapes,skyline})=>{
    const matches=meta.filter(m=>m.id===id || m.glb===glb || m.name===name);
    assert.ok(matches.length<=1 && (!matches.length || matches[0].id===id && matches[0].glb===glb));
    const item={id,name,gu:'강남구',lat:origin.lat-Z/origin.kz,lon:origin.lon+X/origin.kx,
      inline:true,h:160,r:97,near:1380,pre:240,ev:550,far:true,approxDims:true,approxFacade:true,
      glb,emissiveNight:2.14,coll};
    if (matches.length) meta[meta.indexOf(matches[0])]=item;
    else meta.push(item);
    farShapes[id]=far;
    // Existing distant finishes carry the cool upper trim, sparse fins
    // and red cap line through the low-spec and outer skyline switch.
    skyline.walls[id]=towers.flatMap(()=>[6,6,10,3]);
  });
  json('data/world-static',({heroLandmarks,landmarkDemY})=>{
    assert.ok(!heroLandmarks.some(m=>m.id===id || m.name===name));
    landmarkDemY[id]=round(Y);
  });
  const en=path('i18n/en.json'), text=readFileSync(en,'utf8');
  if (!JSON.parse(text)[name]) {
    const next=text.replace(/\n}(\n?)$/,',\n  "'+name+'": "Samseong-dong I-Park"\n}$1');
    assert.ok(JSON.parse(next)[name]);
    changes.push([en,next]);
  }
  if (process.argv.includes('--check')) assert.equal(changes.length,0,'Run fit-samseong-ipark.mjs');
  for (const [dest,body] of changes) writeFileSync(dest,body);
  console.log(id,changes.length,'files updated',digest);
}
if (process.argv[1]===fileURLToPath(import.meta.url)) fit();
