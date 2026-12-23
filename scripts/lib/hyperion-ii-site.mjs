// Three street parcels share one landmark mesh per side of the courtyard.
// Check the six original polygons and skyline boxes before fitting the lobby.
// Preserve the separate street addresses, all worker indices and road bytes.
import {mountSigns} from './highrise-site.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {decodeChunk,decodeHLOD,encodeChunk,encodeHLOD} from '../../src/chunk-format.js';
import {fixed,installRetail} from './retail-install.mjs';

const read=f=>readFileSync('public/'+f);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const original='목동 현대 하이페리온2',podium=6.5;
const tiles={
  west:['-20_9',[
    [201,128,-9550,4745,36,123,125,8,'218eadf6e7de3765020298ba41642dd5b002ff32f812b7542dfc2515722be064'],
    [203,107,-9535,4676,32,109.7,109.7,31,'7b948162ff323bc2d8a15cb2d0f2ee6576aad86cbab85008b60db1e69210a9f7'],
    [205,106,-9516,4616,31,113.9,113.9,7,'9afdb5d41c69dd9523a890febe228f29e812248f16bfb094db20bb2065d3a7ad'],
  ]],
  east:['-19_9',[
    [202,345,-9470,4759,40,134.6,134.6,38,'34bb16a5f3e26a2784224875547dd561db323dba7868955fe05422ea24383111'],
    [204,343,-9458,4691,40,134.6,134.6,38,'06b32f6a1707c433f0626562449901aef7c3325ce763c9903d242530227b6b70'],
    [206,342,-9448,4630,40,144.5,144.5,0,'1cfe68f703fee761a718c97e6f356459bca31733a1c570bb5040b3e02ef050d2'],
  ]],
};

export function rowAt(side,ground){
  const [tile,rows]=tiles[side];
  const ry=-Math.PI/18,c=Math.cos(ry),s=Math.sin(ry);
  const addresses=rows.map(([number,index,x,z,floors,h,old,door,key])=>({
    number,tile,index,x,z,floors,h,old,door,key,ground,ry,
    name:original+' '+number+'동',english:'Mokdong Hyperion II '+number,
  }));
  const {x,z}=addresses[1],dem=ground(x,z),id='mokdong-hyperion-ii-'+side;
  for(const site of addresses){
    const u=site.x-x,v=site.z-z;
    site.shift=[u*c-v*s,ground(site.x,site.z)-dem,u*s+v*c];
    site.world=(a,b)=>[site.x+c*a+s*b,site.z+c*b-s*a];
  }
  return {side,id,x,z,ry,dem,tile,addresses};
}

function updateLots({tile,addresses},manifest,updates){
  const k=tile.replace('_',','),info=manifest.chunks[k],file='chunks/'+info.file;
  const chunk=read(file),{tx,tz,buildings,roads}=decodeChunk(chunk);
  const encode=()=>Buffer.from(encodeChunk(tx,tz,buildings,roads));
  assert.equal(chunk.length,info.bytes);
  assert.ok(encode().equals(chunk));
  const table='data/arch-map/index.json',data=read(table).toString();
  const inst='data/arch-inst/'+tile+'.bin',arch=read(inst);
  const before=hash(chunk);
  assert.equal(JSON.parse(data).chunks[info.file].chunkSha256,before);
  assert.equal(data.split(before).length,2);
  assert.equal(arch.toString('ascii',0,4),'ARCH');
  assert.equal(arch.toString('hex',16,48),before);
  assert.equal(arch.length,48+28*arch.readUInt16LE(12));
  assert.equal(arch.readUInt16LE(14),buildings.length);
  const far=manifest.hlod.file,sky=read(far);
  const boxes=decodeHLOD(Uint8Array.from(sky).buffer);
  const pack=()=>Buffer.from(encodeHLOD(boxes));
  assert.ok(pack().equals(sky));
  const fitted=manifest.roofParts[k]??={};
  for(const {index,number,x,z,h,old,name,key,porch} of addresses){
    const b=buildings[index],estimated=number===201?1:0;
    assert.ok((b.h===old && b.hEst===estimated)||(b.h===podium && b.hEst===1));
    assert.equal(hash(JSON.stringify({...b,h:old,hEst:estimated})),key,'review lot '+number);
    for(let i=48;i<arch.length;i+=28)assert.notEqual(arch.readUInt16LE(i+26),index);
    const mean=axis=>b.pts.reduce((n,v,i)=>n+(i%2===axis?v:0),0)*2/b.pts.length;
    const cx=mean(0),cz=mean(1);
    const list=boxes.filter(t=>Math.hypot(t.cx-cx,t.cz-cz)<.01);
    assert.equal(list.length,1);
    assert.equal(list[0].kind,b.k);
    assert.equal(list[0].h.toFixed(1),b.h.toFixed(1));
    list[0].h=b.h=podium;
    b.hEst=1;
    const part={height:podium,fitted:true,porch,glassLobby:true};
    if(fitted[index])assert.deepEqual(fitted[index],part);
    fitted[index]=part;
    if(index===342)mountSigns(tile,b,{12:[0,22]},manifest);
    if(index===106)mountSigns(tile,b,{1:[0,22],16:[24,0]},manifest);
    const pins=manifest.namedBuildings.filter(row=>row[0]===x&&row[1]===z);
    assert.equal(pins.length,1);
    assert.ok(pins[0][3]===original||pins[0][3]===name);
    pins[0].splice(2,4,Math.round(h),name,...porch.slice(0,2));
  }
  const bytes=encode(),after=hash(bytes);
  assert.deepEqual(decodeChunk(bytes).roads,roads);
  assert.equal(bytes.length,chunk.length);
  info.maxH=Math.round(Math.max(...buildings.map(b=>b.h)));
  arch.write(after,16,'hex');
  updates.set(inst,arch);
  updates.set(table,Buffer.from(data.replace(before,after)));
  updates.set(file,bytes);
  updates.set(far,pack());
  updates.set('chunks/manifest.json',Buffer.from(JSON.stringify(manifest)));
}

export function installRow(row,asset,coll,far,walls,roofLift){
  const {id,side,x,z,ry,dem,addresses}=row;
  const source=read('chunks/manifest.json').toString(),manifest=JSON.parse(source);
  assert.equal(JSON.stringify(manifest),source);
  const fitHeight=updates=>updateLots(row,manifest,updates);
  const west=side==='west',name=original+(west?' 서측':' 동측');
  const h=Math.max(...coll.map(p=>p.h));
  installRetail({x,z,dem,addresses,fitHeight,origin:manifest.origin},{
    id,name,gu:'양천구',h,r:107,ry,near:1250,pre:330,ev:750,
    walkableRoof:true,coll,roofLift,emissiveNight:1.05,
  },asset,far.map(shape=>shape.map(v=>typeof v==='number'?fixed(v):v)),
  'Mokdong Hyperion II '+(west?'West':'East'),walls);
}
