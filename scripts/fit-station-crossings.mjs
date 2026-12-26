// Hangang-daero 23-gil and 29-gil, Yongsan Station. OSM contributors,
// https://www.openstreetmap.org/way/849367528 and /way/849367526 (ODbL).
// Also fit the approaches on Teheran-ro from processed B3 records.
// Run with --check or --write. The main crossing compiler calls this too.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../src/chunk-decode.js';
import { CROSSING_FITS } from '../public/structs/road-paint.js';
import { clearParkedTile, parkingClearZones } from './lib/parking-clear.mjs';
import { paintKey } from '../public/traffic-ext/paint-key.js';

const publicFile=name=>new URL('../public/'+name,import.meta.url);
const out=publicFile('data/seoul-crossings.bin');
const tile=()=>decodeChunk(Uint8Array.from(fs.readFileSync(publicFile('chunks/c_-3_8.bin'))).buffer);
const point=(r,k)=>[0,1].map(i=>Math.round(r.pts[2*k+i]*10)/10);
const mid=(a,b)=>a.map((x,i)=>(x+b[i])/2);
const tangent=([x,z],[u,v])=>[u-x,v-z];
const size=([u,v])=>Math.hypot(u,v);
const decimetres=x=>Math.round(x*10);

// Rebuild the same pad signatures independently of the worker. Validate
// the compiled lookup when the road tile or the crossing source changes.
function panel(x,z,dx,dz,half,len,flags) {
  return paintKey(2,half,flags,[x-dz*half,z+dx*half,x+len*dx+dz*half,z+len*dz-dx*half,len].map(Math.fround));
}
function measured(row) {
  const u=row.readInt16LE(8)/1e4,v=row.readInt16LE(10)/1e4;
  const x=row.readInt32LE(0)/10-u*1.8,z=row.readInt32LE(4)/10-v*1.8;
  return panel(...[x,z,u,v,row[12]/10].map(Math.fround),3.6,0);
}
function estimate(junction,marked,width,flags) {
  const [x,z]=junction,[u,v]=tangent(junction,marked),len=Math.hypot(u,v);
  const dx=u/len,dz=v/len;
  // At the specific 5.2 m arm the worker starts at 6 m, ends 1 m before
  // the next vertex and emits one oncoming stop bar on the inbound road.
  assert.ok(len>16 && len<17);
  return panel(x+6*dx,z+6*dz,dx,dz,width/2,len-7,flags);
}

// Resolve the crossing by quantized paths, independent of chunk row order.
export function fitStationCrossings(bytes,ch=tile()) {
  const roads=new Map(ch.roads.map(r=>[paintKey(r.c,r.w,r.flags,r.pts),r]));
  const grab=(...ids)=>ids.map(id=>{
    assert.ok(roads.has(id),'Yongsan road geometry changed. Recheck crossing '+id);
    return roads.get(id);
  });
  const [walk,platform,west,link,branch,east,inbound,outbound,side]=
    grab(178134914,3722022625,2725324979,875871248,1957397302,3116848321,2765245250,103408498,2873820873);
  for(const [foot,i,road,j] of [
    [walk,1,outbound,1],[walk,2,inbound,6],[walk,3,east,4],[walk,4,platform,2],[walk,5,west,3],
    [branch,1,side,1],[link,0,inbound,7],[link,1,outbound,0],[link,1,side,0]
  ]) assert.deepEqual(point(foot,i),point(road,j));
  assert.equal(bytes.toString('ascii',0,4),'SXWK');
  assert.equal(bytes.readUInt16LE(4),1);
  const count=bytes.readUInt32LE(6);
  assert.equal(bytes.length,10+count*14);
  const rows=Array.from({length:count},(_,i)=>bytes.subarray(10+i*14,24+i*14));
  const center=b=>[b.readInt32LE(0)/10,b.readInt32LE(4)/10];
  const near=(p,r)=>rows.filter(b=>size(tangent(p,center(b)))<r);
  // An actual marked crossing on both main carriageways is essential.
  const main=[];
  for(const i of [1,2]){
    const list=near(point(walk,i),.25);
    assert.equal(list.length,1,'missing or ambiguous main crossing');
    assert.equal(list[0][12],45);
    assert.equal(list[0][13],4);
    main.push(measured(list[0]));
  }
  function insert(p,axis,width,cls) {
    const b=Buffer.alloc(14),len=size(axis);
    b.writeInt32LE(decimetres(p[0]),0); b.writeInt32LE(decimetres(p[1]),4);
    b.writeInt16LE(Math.round(1e4*axis[0]/len),8); b.writeInt16LE(Math.round(1e4*axis[1]/len),10);
    b[12]=Math.round(width*5); b[13]=cls;
    const matches=near(p,6);
    if(matches.length) {
      assert.ok(matches.length===1 && matches[0].equals(b),'new crossing near '+p);
      return measured(b);
    }
    const a=Math.floor(p[0]/500),k=Math.floor(p[1]/500);
    const before=rows.findIndex(r=>{
      const [x,z]=center(r),tx=Math.floor(x/500),tz=Math.floor(z/500);
      return tx>a || tx===a && (tz>k || tz===k && x>p[0]);
    });
    rows.splice(before<0?rows.length:before,0,b);
    return measured(b);
  }
  // OSM nodes 5887250110 and 5887250112 lie on parallel bus drives.
  // Their 6.5 m ribbons overlap. Paint their union once, across a level
  // boarding path. The width follows the in-game asphalt, not a survey.
  const a=point(walk,5),b=point(walk,3),[u,v]=tangent(a,b),span=Math.hypot(u,v);
  assert.equal(west.w,east.w);
  assert.ok(span<west.w);
  const bus=insert(mid(a,b),[-v,u],span+west.w,west.c);
  // OSM node 5161537004. The narrow side arm is below the normal 6 m gate.
  const small=insert(point(branch,1),tangent(point(side,0),point(side,1)),side.w,side.c);
  const fit={
    drop:[[main[1],estimate(point(link,0),point(walk,2),inbound.w,3)],
      [main[0],estimate(point(link,1),point(walk,1),outbound.w,1)]],
    // Fit against the rendered asphalt rather than the terrain. The bus
    // crossing was buried by 30 mm at the west side. See tests/road-paint.
    lift:[[bus,[42,37,0]],[small,[0,10,10]]]
  };
  assert.deepEqual(CROSSING_FITS[ch.tx]?.[ch.tz],fit,'recheck baked crossing keys');
  // OSM crossings on small branches of Teheran-ro were projected
  // onto the nearest eligible road, in these cases just one 22 m
  // carriageway. Use the same B3 centres as the near mesh even before
  // the HD pack arrives. A two-band crossing gets one SXWK fallback.
  const {bearing:[x,z,U,V]}=JSON.parse(fs.readFileSync(
    new URL('../data/roads/teheran-lines.json',import.meta.url)));
  for(const [X,Z,s,t,width,cls] of [
    [4573.7,7520.4,-111.35,-21.03,7,4], // B3234B612379,380
    [4610.9,7523.7,-81.4,21.94,3.4,5], // 378
    [4765.4,7465.7,83.9,20.1,3.6,5], // 377
    [4857.4,7409.1,190.94,.15,31,1], // 282,283 on both carriageways
    [4933,7380.4,272.9,-20.44,7.6,4], // 370,371
    [4941.6,7398.3,270.74,22.4,7.4,4] // 372,373
  ]) {
    const old=near([X,Z],2.5);
    assert.ok(old.length<=1,'ambiguous Teheran-ro projection');
    if(old.length) {
      const [r]=old,dx=r.readInt16LE(8)/1e4,dz=r.readInt16LE(10)/1e4;
      assert.ok(r[13]===1 && r[12]>=84 && r[12]<=110 && Math.abs(dx*U+dz*V)>.99,
        'changed main road crossing');
      rows.splice(rows.indexOf(r),1);
    }
    insert([x+s*U-t*V,z+s*V+t*U],cls===1?[U,V]:[-V,U],width,cls);
  }
  const head=Buffer.from(bytes.subarray(0,10));head.writeUInt32LE(rows.length,6);
  return Buffer.concat([head,...rows]);
}

// A realigned approach moves corner and stop exclusions even when
// the nearby SXWK record is unchanged. Include the narrow arms that
// affect the junction width before filtering simulated parking.
function* roadLists() {
  for(const f of fs.readdirSync(publicFile('chunks/')))if(/^c_-?\d+_-?\d+\.bin$/.test(f)) {
    const src=fs.readFileSync(publicFile('chunks/'+f));
    yield decodeChunk(Uint8Array.from(src).buffer).roads;
  }
}

export function syncCrossingParking(bytes,write,roads=roadLists()) {
  const dir=publicFile('data/parking/'), zone=parkingClearZones(roads,bytes);
  let removed=0;
  for(const f of fs.readdirSync(dir)) {
    const m=f.match(/^p_(-?\d+)_(-?\d+)\.bin$/);
    if(!m) continue;
    const file=new URL(f,dir), src=fs.readFileSync(file);
    const result=clearParkedTile(src,+m[1],+m[2],zone);
    if(src.equals(result)) continue;
    assert.ok(write,'parking on a path or near a crossing or corner in '+f+'. Run fit-station-crossings.mjs --write');
    replaceFile(file,result);
    removed+=(src.length-result.length)/6;
  }
  if(removed) console.log('Cleared simulated parking spaces along paths and at crossings',removed);
}

function replaceFile(file,result) {
  const tmp=new URL(file.href+'.'+process.pid+'.tmp');
  fs.writeFileSync(tmp,result,{flag:'wx'});
  fs.renameSync(tmp,file);
}

if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  assert.ok(['--check','--write'].includes(process.argv[2]));
  const src=fs.readFileSync(out),result=fitStationCrossings(src);
  const write=process.argv[2]==='--write';
  if(!write) assert.ok(result.equals(src),'run fit-station-crossings.mjs --write');
  else if(!result.equals(src)) replaceFile(out,result);
  syncCrossingParking(result,write);
  console.log('Yongsan and Teheran-ro checked, SXWK rows',result.readUInt32LE(6));
}
