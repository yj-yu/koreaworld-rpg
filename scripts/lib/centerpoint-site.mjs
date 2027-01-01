// Match the game parcel, not the outline of the newer Overture polygon.
// https://stanford-hotel.com/myeongdong/kr/html/15 (hotel starts at 9F)
// Overture 2026-11-18 Buildings, OSM contributors, b8173d6a-2ed6-483d-b065-b1527cdac460:
// 90 m reported commercial block. Snapping its outline would swallow part of
// the adjacent shops. Keep all existing doors, walls, roads and IDs instead.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chunkCoords, chunkKey, decodeChunk, encodeChunk, decodeHLOD, encodeHLOD } from '../../src/chunk-format.js';
import { minAreaRect } from '../../src/footprint-metrics.js';
import { parcelAt } from './retail-install.mjs';

const read=p=>readFileSync('public/'+p);
const bin=b=>Uint8Array.from(b).buffer;
const digest=b=>createHash('sha256').update(b).digest('hex');
const index=8,height=90,tile='chunks/c_0_0.bin';

// https://stanford-hotel.com/myeongdong/kr/html/16 calls this the former
// bank HQ. The 2022 store spans the entire Namdaemun-ro frontage. Keep
// one existing shop at the entrance, rather than inventing a second one.
// https://www.apple.com/kr/retail/myeongdong/ (37.564659, 126.982678)
function fitFrontage(m,row,updates){
  assert.equal(row.sFile,'s_0_0.json');
  const file='chunks/'+row.sFile,source=read(file).toString(),shops=JSON.parse(source);
  assert.equal(JSON.stringify(shops),source);
  assert.equal(row.s,shops.length);
  const oldBank=[415.1,198.7,-18,5,'KB국민은행'];
  const store=shops.filter(s=>s[4]==='Apple 명동');
  const find=()=>shops.findIndex(s=>s[0]===oldBank[0] && s[1]===oldBank[1] && s[4]===oldBank[4]);
  const i=find(),o=m.origin;
  const x=+((126.982678-o.lon)*o.kx).toFixed(1),z=+((o.lat-37.564659)*o.kz).toFixed(1);
  assert.equal(store.length,1);
  if(i>=0){
    assert.deepEqual(shops[i],oldBank);
    assert.deepEqual(store[0],[431.2,215.9,-18,1,'Apple 명동']);
    store[0][0]=x;
    store[0][1]=z;
    // Resolve this entrance before the nearby financial-group listing.
    const j=shops.indexOf(store[0]);
    assert.ok(j>i);
    shops[i]=store[0];
    shops.splice(j,1);
    row.s--;
    m.stats.signs--;
  }
  assert.equal(find(),-1);
  assert.deepEqual(store[0],[x,z,-18,1,'Apple 명동']);
  assert.equal(m.stats.signs,Object.values(m.chunks).reduce((n,r)=>n+(r.s||0),0));
  updates.set(file,Buffer.from(JSON.stringify(shops)));
}

export function centerpointSite(){
  const raw=read(tile), {buildings,roads}=decodeChunk(bin(raw)), b=buildings[index];
  assert.ok(b.h===12 || b.h===height);
  assert.equal(digest(JSON.stringify({...b,h:12})),
    'dadce83f459f5b6d60545524505d1934b74b426a67ed71e208d29e839723fa5c',
    'review changes to #8 and its entrances');
  const parcel=parcelAt(index,digest(JSON.stringify(b)));
  const {x,z}=parcel,high=parcel.high-b.h+height;
  function fitHeight(updates){
    const world='chunks/manifest.json',src=read(world).toString(),m=JSON.parse(src);
    assert.equal(JSON.stringify(m),src);
    const row=m.chunks['0,0'];
    assert.deepEqual([row.file,row.b,row.r,row.bytes],['c_0_0.bin',buildings.length,roads.length,raw.length]);
    fitFrontage(m,row,updates);
    const encode=()=>Buffer.from(encodeChunk(0,0,buildings,roads));
    assert.ok(encode().equals(raw));
    b.h=height;
    const next=encode(),a=digest(raw),h=digest(next);
    assert.equal(next.length,raw.length);
    assert.equal(Math.round(Math.max(...buildings.map(o=>o.h))),row.maxH);
    const check=decodeChunk(bin(next));
    assert.deepEqual(check.roads,roads);
    assert.deepEqual(check.buildings,buildings);
    updates.set(tile,next);

    const table='data/arch-map/index.json',inst='data/arch-inst/0_0.bin';
    const data=read(table).toString(),arch=read(inst);
    assert.equal(JSON.parse(data).chunks[row.file].chunkSha256,a);
    assert.equal(data.split(a).length,2);
    assert.equal(arch.toString('ascii',0,4),'ARCH');
    assert.equal(arch.length,48+28*arch.readUInt16LE(12));
    assert.equal(arch.readUInt16LE(14),buildings.length);
    assert.equal(arch.toString('hex',16,48),a);
    for(let i=48;i<arch.length;i+=28)
      assert.notEqual(arch.readUInt16LE(i+26),index,'review new facade instance');
    arch.write(h,16,'hex');
    updates.set(inst,arch);
    updates.set(table,Buffer.from(data.replace(a,h)));

    // The former 12 m block had no skyline instance. Follow hlod-add-tall's
    // mean, minimum rectangle and kind. RGB matches recolor-hlod for this
    // parcel's glass palette. Do not rebake or reorder any other block.
    assert.equal(m.hlod.file,'chunks/hlod.bin');
    const before=read(m.hlod.file),blocks=decodeHLOD(bin(before));
    assert.ok(Buffer.from(encodeHLOD(blocks)).equals(before));
    assert.deepEqual([m.hlod.blocks,m.hlod.bytes],[blocks.length,before.length]);
    const {w,d,yaw}=minAreaRect(b.pts);
    const candidate={cx:x,cz:z,w,d,yaw,h:height,kind:b.k,r:163,g:176,b:189};
    const match=blocks.filter(o=>Math.hypot(o.cx-x,o.cz-z)<.6);
    if(match.length){
      assert.equal(match.length,1);
      assert.deepEqual(match[0],decodeHLOD(encodeHLOD([candidate]))[0]);
    }else blocks.push(candidate);
    const after=Buffer.from(encodeHLOD(blocks));
    assert.ok(after.subarray(12,before.length).equals(before.subarray(12)));
    Object.assign(m.hlod,{blocks:blocks.length,bytes:after.length});
    const s=m.stats;
    const spawn=m.places.find(p=>p.name==='서울대입구');
    const [sx,sz]=chunkCoords(spawn.x,spawn.z);
    let initial=0;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
      initial+=m.chunks[chunkKey(sx+i,sz+j)]?.bytes||0;
    assert.equal(s.initial3x3Bytes,initial);
    s.initialBootBytes=initial+s.initialTerrainBytes+after.length;
    s.hlodBlocks=blocks.length;
    s.hlodBytes=after.length;
    updates.set(m.hlod.file,after);
    updates.set(world,Buffer.from(JSON.stringify(m)));
  }
  return {...parcel,high,low:high,fitHeight};
}
