// Fit the two wings to the original post office. Keep its surveyed outline,
// tenants, entrances, neighbouring roads and chunk indices. The ordinary
// extrusion becomes the lower lobby. The landmark supplies the upper storeys.
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { decodeChunk, encodeChunk, decodeHLOD, encodeHLOD, BFLAG_GLASS } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';

const file = p => resolve('public',p);
const read = p => readFileSync(file(p));
const sha = b => createHash('sha256').update(b).digest('hex');
const id = 'seoul-post-tower', name = '서울중앙우체국', en = 'Seoul Central Post Office';
const X=368, Z=542, H=89.8, podium=10.2;
const glb='models/heroes/'+id+'.glb';
assert.ok(lstatSync(file(glb)).isFile(), 'Build the post office first');
const datum=+heightAt(X,Z).toFixed(5);
const pending=new Map();
function update(p,content) {
  const b=Buffer.from(content);
  if(!read(p).equals(b)) pending.set(p,b);
}
function edit(p,apply) {
  const src=read(p).toString(), data=JSON.parse(src);
  const encode=()=>JSON.stringify(data,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v,
    src.startsWith('{\n')?2:undefined).replaceAll('"__NEG_ZERO__"','-0')+(src.endsWith('\n')?'\n':'');
  assert.equal(encode()===src,true, 'Unexpected format for '+p);
  apply(data);
  update(p,encode());
}

const manifest=JSON.parse(read('chunks/manifest.json'));
const item=manifest.chunks['0,1'], chunk='chunks/'+item.file;
assert.equal(item.file,'c_0_1.bin');
const prev=read(chunk);
const {tx,tz,buildings,roads}=decodeChunk(prev);
const pack=()=>Buffer.from(encodeChunk(tx,tz,buildings,roads));
assert.ok(pack().equals(prev) && item.bytes===prev.length,'Chunk codec changed');
const index=326, building=buildings[index];
const offset=buildings.slice(0,index).reduce((n,b)=>n+6+2*b.pts.length,20);
const bytes=6+building.pts.length*2;
const original=Buffer.from(prev.subarray(offset,offset+bytes));
const before=sha(original);
assert.ok([898,102].includes(original.readUInt16LE(0)));
original.writeUInt16LE(898,0);
original[2]=3;
original[3]=16;
assert.equal(sha(original),'3cb63e5662d6d57ac8c2ace01690ee1bc870ad772cea490ae549596b17d5dc8c',
  'Recheck boundary at the post office');
building.h=podium;
building.hEst=1;
building.flags|=BFLAG_GLASS;
assert.equal(building.flags,18);
const next=pack();
assert.equal(next.length,prev.length);
assert.ok(next.equals(prev) || before===sha(original),'Review previous post office flags');
assert.equal(Math.round(Math.max(...buildings.map(b=>b.h))),item.maxH);
update(chunk,next);

const arch='data/arch-inst/0_1.bin', inst=read(arch);
assert.equal(inst.toString('ascii',0,4),'ARCH');
assert.equal(inst.readUInt16LE(14),buildings.length);
assert.equal(inst.toString('hex',16,48),sha(prev));
for (let i=48;i<inst.length;i+=28) assert.notEqual(inst.readUInt16LE(i+26),index);
inst.write(sha(next),16,'hex');
update(arch,inst);
edit('data/arch-map/index.json',map=>{
  const r=map.chunks[item.file];
  assert.equal(r.chunkSha256,sha(prev));
  r.chunkSha256=sha(next);
});
const distant=read(manifest.hlod.file);
const blocks=decodeHLOD(Uint8Array.from(distant).buffer);
const encode=()=>Buffer.from(encodeHLOD(blocks));
assert.ok(encode().equals(distant));
const proxies=blocks.filter(b=>Math.hypot(b.cx-364.9077,b.cz-541.5923)<.02);
assert.equal(proxies.length,1);
const [proxy]=proxies;
assert.ok(proxy.kind===3 && [898,102].includes(Math.round(proxy.h*10)));
proxy.h=podium;
update(manifest.hlod.file,encode());

// In the local frame the public entrance is at +Z, facing west. Boxes
// approximate the roof and the stair landing, not the open V above it.
const coll=[], far=[], walls=[];
function slab(l,r,b,t,h) {
  coll.push([l,r,b,t,h]);
}
function box(l,r,b,t,y,Y,color,tag=0) {
  // Far geometry is in world axes, unlike the local landing planes.
  far.push(['b',-(b+t)/2,y,(l+r)/2,t-b,Y-y,r-l,0,color]);
  walls.push(tag);
}
for (const s of [-1,1]) {
  const U=s<0?37.25:37.86, inner=11.7*s;
  const back=s<0?-12.2:-15.9, front=s<0?11.2:7.2;
  coll.push({pts:[[inner,s<0?14.86:14.36],[s*U,front],[s*U,back],[inner,s<0?-18.66:-19.93]],h:74.31});
  const lo=Math.min(14.35*s,s*(U-1.1)),hi=Math.max(14.35*s,s*(U-1.1));
  slab(lo,hi,-11.8,6.15,80.12);
  for (const x of [19.75*s,30.75*s]) slab(x-3.5,x+3.5,-7.7,-.3,81.5);
  const limits=a=>s<0?[-U,-a]:[a,U];
  box(...limits(4.5),-16,13.4,11.2,44.9,0x547590,-14);
  box(...limits(6.7),-15,12.8,44.9,59.4,0x51718b,-14);
  box(...limits(10.4),-14,12.3,59.4,74.3,0x51718b,-14);
  box(lo,hi,-11.8,6.15,74.3,80.12,0x59646e);
  box(...limits(17.9),9.2,11.1,74.3,84.4,0xb9c5ca);
  box(...(s<0?[-26,-17.9]:[17.9,26]),9.2,11.1,84.4,89.8,0xb9c5ca);
}
slab(-5,5,-18,16.12,44.91);
// At pavement height the circular centre of the revolving entrance
// projects beyond the footprint. Keep the two flanking doorways recessed.
// The stone bed, bronze plinth, postbox, low guardrails and open column
// are small enough that a shared bounding box would close the walkway.
const drum=[[0.02,18.6],[.02,18.7],[.23,19.46],[.79,20.02],[1.55,20.22],
  [2.31,20.02],[2.87,19.46],[3.08,18.7],[3.08,18.6]];
coll.push({pts:drum,h:3.4});
slab(-3.2,6.3,17.85,18.91,5.16);
for(const u of [-3.08,-.202,3.302,6.18]) slab(u-.12,u+.12,18.81,19.86,3.73);
for(const u of [-3.305,6.405]) slab(u-.115,u+.115,19.69,27.03,1.16);
slab(-12.36,-11.66,16.08,16.71,1.49);
slab(-11.89,-7.57,22.14,25.12,.31);
slab(-11.06,-9.92,23.14,24.2,3.57);
slab(-9.89,-8.13,23.58,24.32,.85);
slab(-7.13,-4.29,22.69,25.17,.69);
slab(-6.79,-4.63,22.86,25,5.5);
box(-4.5,4.5,-16,15.8,11.2,44.9,0xb3bcc1);
box(-37.25,37.86,-16.4,14.1,7.8,11.2,0x8997a6,9);
const {lat,lon,kx,kz}=manifest.origin;
const site={id,name,gu:'중구',inline:true,lat:+(lat-Z/kz).toFixed(11),lon:+(lon+X/kx).toFixed(11),
  ry:-Math.PI/2,h:H,r:47,far:true,near:1180,pre:235,ev:495,
  approxDims:true,approxFacade:true,walkableRoof:true,glb,coll};
edit('data/landmarks-meta.json',db=>{
  const hits=db.meta.filter(b=>b.id===id||b.glb===glb||b.name===name);
  assert.ok(!hits.length||hits.length===1&&hits[0].id===id&&hits[0].glb===glb);
  if(hits.length) Object.assign(hits[0],site);
  else db.meta.push(site);
  db.farShapes[id]=far;
  db.skyline.walls[id]=walls;
});
edit('data/world-static.json',db=>{
  assert.ok(!db.heroLandmarks.some(m=>m.id===id||m.name===name));
  db.landmarkDemY[id]=datum;
});
const dict='i18n/en.json', text=read(dict).toString();
const nextText=JSON.parse(text)[name]?text:text.replace(/\n}(\n?)$/,',\n  '+JSON.stringify(name)+': '+JSON.stringify(en)+'\n}$1');
assert.equal(JSON.parse(nextText)[name],en);
update(dict,nextText);

if (process.argv.includes('--write')) {
  for (const k of pending.keys()) {
    const path=file(k),stat=lstatSync(path);
    assert.ok(stat.isFile()&&realpathSync(path)===path&&stat.nlink===1,'Need private copy: '+k);
  }
  for(const [k,b] of pending) writeFileSync(file(k),b);
} else assert.deepEqual([...pending.keys()],[], 'Run node scripts/fit-post-tower.mjs --write');
console.log('Seoul Central Post Office',{X,Z,H,datum,files:pending.size});
