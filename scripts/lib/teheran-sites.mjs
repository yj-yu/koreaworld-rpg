// Existing office parcels, in metres along and across Teheran-ro.
// Preserve worker indices, signs, shops, doors, paths and the ground collider.
// Only the upper storeys move to the near model and the shared far skyline.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { decodeChunk, encodeChunk, decodeHLOD, encodeHLOD, decodeTerrainTile } from '../../src/chunk-format.js';
import { sampleTri } from '../../src/streamer.js';
import { fixed, installRetail } from './retail-install.mjs';
import { yeoksamGrade } from './yeoksam-grade.mjs';

const gs={
  id:'gs-tower',name:'GS타워',english:'GS Tower',
  tile:'10_14', index:166, previous:166.9, flags:48,
  key:'5dc67caeae65efae2a9050f772b74217fad3f0aac7a98fc6339a4e28a7dd572c',
  x:5260.9,z:7140.6,ry:Math.acos(.9365),h:177.1,r:96,
  floors:38,landing:[-24.7,10.35],
  porch:[5184.1,7183.3,15.8],lobby:167,
};
const db={
  id:'db-financial-center',name:'DB금융센터',english:'DB Financial Center',oldLabel:'동부금융센터',
  tile:'13_13',index:244,previous:122.5,flags:12,
  key:'21568333571150847c43f7a323caaa06860c71987ecf88cadafc4b6cbd1a3433',
  x:6771.4,z:6731.3,ry:Math.acos(.932),h:158.3,r:44,
  floors:35,landing:[-2.1,-.6],
  porch:[6767.2,6718.9,10.3],lobby:244,
};
const si={
  id:'seoul-international-tower',name:'서울 인터내셔널 타워',english:'Seoul International Tower',
  sign:'SI타워',oldLabel:'서울인터네셔널타워',
  tile:'10_14',index:168,previous:108.5,flags:20,
  key:'ed90586f9116ef5507a8d7083a87719ee88136c0324b62d7e6ba901ed50f2526',
  x:5270.9,z:7203.9,ry:Math.acos(.931),h:108.5,r:43,
  floors:25,landing:[0,-12.95],
  porch:[5278.5,7223.3,8],lobby:168,
};
const aju={
  id:'aju-building',name:'아주빌딩',english:'Aju Building',
  tile:'10_14',index:169,previous:886*.1,flags:12,
  key:'84540f8bae31e66613f56362df54159dfc2c65593dac5ac623c9b6113f0be5f6',
  x:5222.15,z:7232.65,ry:Math.acos(.93445),h:88.6,r:28,
  floors:20,landing:[13.6,0],
  porch:[5224.1,7245.5,6.6],lobby:169,
};
export const sites=[gs,db,si,aju];
const read=path=>readFileSync('public/'+path);
const hash=raw=>createHash('sha256').update(raw).digest('hex');
const podium=6.5;

function street(site,manifest,updates) {
  const {tile,index,previous,flags,key}=site;
  const info=manifest.chunks[tile.replace('_',',')], path='chunks/'+info.file;
  const raw=read(path), {tx,tz,buildings,roads}=decodeChunk(raw);
  const b=buildings[index];
  const encode=()=>Buffer.from(encodeChunk(tx,tz,buildings,roads));
  assert.ok(raw.equals(encode()) && raw.length===info.bytes);
  assert.ok(b.flags===flags && (b.h===previous && !b.hEst || b.h===podium && b.hEst));
  assert.equal(hash(JSON.stringify({...b,h:previous,hEst:0})),key,'refit the office footprint');
  const mean=axis=>b.pts.reduce((s,v,i)=>s+(i%2===axis?v:0),0)*2/b.pts.length;
  const cx=mean(0),cz=mean(1);
  b.h=podium;
  b.hEst=1;
  const next=encode();
  assert.deepEqual(decodeChunk(next).roads,roads);
  updates.set(path,next);
  info.maxH=Math.round(Math.max(...buildings.map(t=>t.h)));
  // Use the worker's existing fitted-roof and porch convention. The GS
  // lobby belongs to the west wing, while the office label is on the east.
  // Only the glazed frontage replaces automatic displays and awnings.
  const {lobby,porch}=site;
  const fitted=manifest.roofParts[tile.replace('_',',')]??={};
  const host=buildings[lobby];
  assert.equal(host.h,podium);
  for(const k of new Set([index,lobby])){
    const part={height:podium,fitted:true};
    if(k===lobby)Object.assign(part,{porch,glassLobby:true});
    // Older fitted entries did not distinguish glazing from paving.
    if(fitted[k])assert.deepEqual(k===lobby?{glassLobby:true,...fitted[k]}:fitted[k],part);
    fitted[k]=part;
  }
  const pins=manifest.namedBuildings.filter(([x,z,,name])=>
    name===site.name && Math.hypot(site.x-x,site.z-z)<15);
  assert.equal(pins.length,1);
  const [pin]=pins;
  if(pin.length>4)assert.deepEqual(pin.slice(4),porch.slice(0,2));
  pin.splice(2,4,Math.round(site.h),site.name,porch[0],porch[1]);
  updates.set('chunks/manifest.json',Buffer.from(JSON.stringify(manifest)));

  // These lots have no ARCH instances. Update only the source fingerprints.
  const table='data/arch-map/index.json', data=read(table).toString();
  const inst='data/arch-inst/'+tile+'.bin', bytes=read(inst);
  const from=hash(raw),to=hash(next);
  assert.equal(JSON.parse(data).chunks[info.file].chunkSha256,from);
  assert.equal(data.split(from).length,2);
  assert.equal(bytes.toString('ascii',0,4),'ARCH');
  assert.equal(bytes.toString('hex',16,48),from);
  assert.equal(bytes.readUInt16LE(14),buildings.length);
  assert.equal(bytes.length,48+bytes.readUInt16LE(12)*28);
  for(let i=48;i<bytes.length;i+=28)
    assert.notEqual(bytes.readUInt16LE(i+26),index,'review new office instance');
  bytes.write(to,16,'hex');
  updates.set(table,Buffer.from(data.replace(from,to)));
  updates.set(inst,bytes);

  const far=manifest.hlod.file, sky=read(far);
  const blocks=decodeHLOD(Uint8Array.from(sky).buffer);
  const packed=()=>Buffer.from(encodeHLOD(blocks));
  assert.ok(packed().equals(sky));
  const proxies=blocks.filter(t=>Math.hypot(t.cx-cx,t.cz-cz)<.01);
  assert.equal(proxies.length,1);
  const [proxy]=proxies;
  // Both codecs use decimetres but decode into different numeric types.
  assert.ok(proxy.kind===3 && [previous,podium].some(h=>h.toFixed(1)===proxy.h.toFixed(1)));
  proxy.h=podium;
  updates.set(far,packed());

  // build-tower-names excludes the retained podium by height. Retire only
  // its old elevation label. The street sign records are independent.
  const labels='data/tower-names.json', text=read(labels).toString();
  const source=JSON.parse(text);
  const line=rows=>JSON.stringify(rows)+'\n';
  assert.equal(line(source),text);
  const names=source.filter(([x,z,,,,,,name])=>!(
    Math.hypot(site.x-x,site.z-z)<.2 && name===(site.oldLabel??site.name)));
  assert.ok(source.length-names.length<=1);
  updates.set(labels,Buffer.from(line(names)));
}

export function installTower(site,asset,coll,far) {
  const {id,name,english,x,z,h,r,ry}=site;
  const source=read('chunks/manifest.json').toString(), manifest=JSON.parse(source);
  assert.equal(JSON.stringify(manifest),source,'preserve manifest formatting');
  const terrain=site.tile==='10_14'?'chunks/height_5_7.bin':'chunks/height_6_6.bin';
  const bytes=site===gs?yeoksamGrade(read(terrain)):read(terrain);
  const t=decodeTerrainTile(bytes);
  const dem=sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
  const fitHeight=updates=>{
    if(site===gs)updates.set(terrain,bytes);
    street(site,manifest,updates);
  };
  // The near group rotates around its anchor. Far shapes are assembled in
  // world axes so each centre needs the same rotation as the cladding.
  const c=Math.cos(ry),s=Math.sin(ry);
  const [u,v]=site.landing;
  const roofLift={floors:site.floors,x:fixed(x+c*u+s*v),z:fixed(z+c*v-s*u)};
  const shapes=far.map(([l,r,a,b,y,Y,color])=>{
    const u=(l+r)/2,v=(a+b)/2;
    return ['b',fixed(c*u+s*v),y,fixed(c*v-s*u),fixed(r-l),fixed(Y-y),fixed(b-a),ry,color];
  });
  // Negative tags align night courses across the high and low blocks.
  // Do not light the helipad or the plant rooms.
  const walls=site===gs?[-14,-14,0,9,9,9,...shapes.slice(6).map(()=>-14)]:
    site===db?[-14,-8,-8,-8,0]:site===si?[-14,0,0,6]:[-14,0];
  installRetail({x,z,dem,fitHeight,origin:manifest.origin},{
    id,name,gu:'강남구',h,r,ry,near:1250,pre:330,ev:750,
    emissiveNight:1.05,walkableRoof:true,coll,roofLift,
  },asset,shapes,english,walls);
}
