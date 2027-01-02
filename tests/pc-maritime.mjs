// Comparison against the authored geometry and the original placement
// generators. --country also opens real coastal DEMs and 500 m workers.
import assert from 'node:assert/strict';
import { BoxGeometry,Matrix4,Quaternion,Vector3 } from 'three';
import * as THREE from 'three';
import { ChunkCollider,decodeSurfaceTile,sampleTri } from '../src/streamer.js';
import * as street from '../src/street-props.js';
import { SEA_BRIDGES,make as bridgeModel } from '../public/props/sea-bridges.js';
import { make as makePaths } from '../public/props/promenades.js';
import { BEACHES,make as makeBeach } from '../public/props/beaches.js';
import { make as ports } from '../public/props/ports.js';
import { readFileSync } from 'node:fs';
import { localWorker } from '../tools/pc/world/local-worker.mjs';
import { manifest,openMap } from '../tools/pc/world/terrain.mjs';
import { maritime,hasMaritime,hasMaritimeNeighbours } from '../tools/pc/world/maritime.mjs';

const json=key=>JSON.parse(readFileSync(new URL('../public/props/'+key+'.json',import.meta.url)));
const utc=Date.UTC(2026,6,17,3);
const denied=()=>assert.fail('Inland tile accessed the ground');
for (const [tx,tz] of [[0,0],[137,181],[-9999,10000]]) {
  assert.equal(hasMaritime(tx,tz),false);
  assert.equal(hasMaritimeNeighbours(tx,tz),false);
  assert.deepEqual(maritime({tx,tz,utc,heightAt:denied,coverAt:denied}),[]);
}
function validate({key,part:p}) {
  assert.match(key,/^[a-z0-9-]+$/);
  const n=p.pos.length/3;
  assert(n>0 && p.idx.length>0 && p.idx.length%3===0 && p.idx instanceof Uint32Array,key);
  for (const [attr,w] of Object.entries({pos:3,norm:3,col:3,uv:2,finish:2})) {
    const a=p[attr];
    assert(a instanceof Float32Array && a.length===n*w && a.every(Number.isFinite),key+' '+attr);
  }
  assert(p.idx.every(i=>i<n));
  assert(p.col.every(c=>c>=0 && c<=1));
  const expected=key.startsWith('sand-')?7:key.startsWith('basalt-')?8:
    key==='bridge-leds'?9:key==='jeju-walls'?1:null;
  for (let i=0;i<n;i++) {
    const norm=Math.hypot(p.norm[i*3],p.norm[i*3+1],p.norm[i*3+2]);
    assert(Math.abs(norm-1)<1e-4,key+' normal '+norm);
    const kd=p.finish[i*2],nl=p.finish[i*2+1];
    assert(expected===null?[0,1,6].includes(kd):kd===expected,key+' finish '+kd);
    assert(nl>=0 && nl<=100 && (kd!==9 || nl===7));
  }
  return Object.values(p).reduce((sum,a)=>sum+a.byteLength,0);
}

// Independently compose the source matrices, including Gwangan's suspended
// cables and the crossfall of wooden promenade planks. Check every corner.
const cube=new BoxGeometry(1,1,1),basis=cube.attributes.position;
function compareBoxes(tile,key,items,parts) {
  const p=parts.find(row=>row.key===key)?.part;
  assert(items.length && p,key);
  assert.equal(p.pos.length,items.length*24*3,key);
  const y=new Vector3(0,1,0),z=new Vector3(0,0,1),expected=new Vector3(),actual=new Vector3();
  for (const [i,b] of items.entries()) {
    const turn=new Quaternion().setFromAxisAngle(y,b.yaw).multiply(new Quaternion().setFromAxisAngle(z,b.p||0));
    const m=new Matrix4().compose(new Vector3(b.x-tile.tx*1000,b.y,b.z-tile.tz*1000),turn,new Vector3(...b.s));
    if (b.rise!=null) {m.elements[1]=b.rise;m.elements[9]=b.cross;}
    for (let j=0;j<24;j++) {
      expected.fromBufferAttribute(basis,j).applyMatrix4(m);
      actual.fromArray(p.pos,(i*24+j)*3);
      assert(expected.distanceTo(actual)<.0002,key+' vertex drift');
    }
  }
}
const empty={roads:[],coll:new ChunkCollider(),utc,coverAt:()=>0};
const bridge={...empty,tx:189,tz:268,heightAt:()=>1.25};
const route=SEA_BRIDGES.find(([key])=>key==='gwangan');
const model=bridgeModel(street).build(route,manifest.origin,1.25);
const sections=maritime(bridge);
sections.forEach(validate);
compareBoxes(bridge,'sea-bridges',model.parts,sections);
compareBoxes(bridge,'bridge-leds',[...model.cable,...model.deck],sections);
assert.equal(hasMaritimeNeighbours(bridge.tx,bridge.tz),false);
assert.deepEqual(maritime({...bridge,utc:utc+12*3600000}),sections);
for (const source of [ports(street).quaysOf(json('ports')).map(q=>[q.ox,q.oz]),BEACHES.map(s=>s[1])])
  for (const [x,z] of source) assert(hasMaritimeNeighbours(Math.floor(x/1000),Math.floor(z/1000)));

const walk=makePaths(street);
const lines=walk.linesOf(json('promenades'),null,json('seafronts'));
const samples=walk.samplesOf(lines),expected=[];
const board=lines.find(l=>l.deckWidth),[x,z]=board.P[0];
const promenade={...empty,tx:Math.floor(x/1000),tz:Math.floor(z/1000),
  heightAt:(a,b)=>2+.002*(a-x)-.004*(b-z)};
for (let j=0;j<2;j++) for (let i=0;i<2;i++)
  expected.push(...walk.place({tx:2*promenade.tx+i,tz:2*promenade.tz+j,samples,
    bAt:()=>[],rd:()=>false,H:promenade.heightAt,cover:promenade.coverAt}));
assert(expected.some(item=>Math.abs(item.cross)>.0001 && item.rise));
const deck=maritime(promenade);
deck.forEach(validate);
compareBoxes(promenade,'promenades',expected,deck);
const waiting=new Error('Ground not loaded');
assert.throws(()=>maritime({...promenade,heightAt:()=>{throw waiting;}}),error=>error===waiting);
assert.deepEqual(maritime(promenade),deck);
const sandTile={...empty,tx:-66,tz:462,heightAt:()=>2};
const hyeopjae=BEACHES.find(([name])=>name==='hyeopjae');
assert.equal(hyeopjae[8].lit,true);
const beach=maritime(sandTile);
assert.equal(hyeopjae[8].lit,true);
assert.deepEqual(beach.map(s=>s.key),['sand-hyeopjae','basalt-hyeopjae']);
beach.forEach(validate);
assert.throws(()=>maritime({...sandTile,heightAt:()=>{throw waiting;}}),error=>error===waiting);
assert.deepEqual(maritime(sandTile),beach);
console.log('[PASS] Maritime ownership, no inland samples, interrupted bake, bridge, day/night, wood and beach surfaces');

// Compare the split PC surfaces with a separate original scene. Keep the
// actual worker roads in their original chunks, including long beaches.
function checkBeach(site,{heightAt,tx,tz},byChunk,parts) {
  const [name,[x,z]]=site;
  const scene=new THREE.Group();
  const streamer={hasTerrainAt:()=>true,roadsOfChunk:(i,j)=>byChunk.get(i+','+j)};
  // With local ground enabled, verify the browser's rock mesh directly.
  // Also check every sand and rock vertex against the source fallback.
  if (site[8]?.lit) {
    const fallback=structuredClone(site);
    delete fallback[8].lit;
    checkBeach(fallback,{heightAt,tx,tz},byChunk,parts);
    parts=parts.filter(p=>p.key!=='sand-'+name);
  }
  const reference=makeBeach({THREE,pip:street.pip}).create({scene,streamer,heightAt},site);
  try {
    while(reference.busy) reference.update(.1,{x,z});
    const {position,aAt}=reference.ground.geometry.attributes;
    const found=['sand-','basalt-'].map(prefix=>parts.find(p=>p.key===prefix+name)?.part);
    const counts=[0,0];
    for (let j=0;j<position.count;j++) counts[aAt.getZ(j)]++;
    for (let i=0;i<2;i++) assert.equal((found[i]?.idx.length??0),counts[i],name+' surface '+i);
    const offset=[0,0];
    for (let j=0;j<position.count;j++) {
      const kind=aAt.getZ(j),part=found[kind],i=offset[kind]++;
      assert.equal(part.pos[i*3],Math.fround(x-tx*1000+position.getX(j)));
      assert.equal(part.pos[i*3+1],position.getY(j));
      assert.equal(part.pos[i*3+2],Math.fround(z-tz*1000+position.getZ(j)));
      assert.equal(part.uv[i*2],aAt.getX(j));
      assert.equal(part.uv[i*2+1],aAt.getY(j));
    }
  } finally {reference.dispose();}
  assert.equal(scene.children.length,0);
}

async function country() {
  const map=await openMap();
  const previous={self:globalThis.self,postMessage:globalThis.postMessage};
  try {
    const send=await localWorker(manifest);
    const sites=[
      ['gwangan',189,268],['gwangalli',188,268],['yeosu',68,313],
      ['sokcho',143,-69],['gyeongpo',169,-28],['haeundae',192,267],
      ['incheon',-34,13],['gwangyang',69,295],['busan',158,277],
      ['jeju-harbour',-39,448],['jeju-old',-40,449],['nohyeong',-44,452],
      ['seongeup',-16,463],['hyeopjae',-66,462]
    ];
    if (process.argv.includes('--beaches'))
      for (const [name,[x,z]] of BEACHES) if (name!=='hyeopjae')
        sites.push([name,Math.floor(x/1000),Math.floor(z/1000)]);
    const observed=new Set();
    let maxBytes=0,peak=0,triangles=0;
    for (const [place,tx,tz] of sites) {
      assert(hasMaritime(tx,tz),place);
      const pad=hasMaritimeNeighbours(tx,tz)?1:0;
      const coll=new ChunkCollider(),roads=[],tiles=new Map(),byChunk=new Map();
      for (let j=-pad;j<=1+pad;j++) for (let i=-pad;i<=1+pad;i++) {
        const x=tx*2+i,z=tz*2+j,cell=await map.cell(x,z);
        const chunk=await send({type:'build',id:1,lod:'near',...cell},'built');
        assert.equal(chunk.key,x+','+z);
        coll.setChunk(chunk.key,chunk.coll,chunk.bounds);
        roads.push(...(chunk.roadSegs??[]));
        byChunk.set(chunk.key,chunk.roadSegs??[]);
      }
      if (place==='gwangan') for (const [lat,lon] of [route[1],route[2]]) {
        const o=manifest.origin,x=(lon-o.lon)*o.kx,z=(o.lat-lat)*o.kz;
        assert(coll.roofAt(x,z,1e6)<100,'A tower was also emitted as an OSM building');
        const deck=roads.filter(r=>r.bridge && r.pts?.slice(1).some(([u,v],i)=>
          street.segD(x,z,...r.pts[i],u,v)<15));
        assert.equal(deck.length,0,'A second road deck covers the suspension bridge');
      }
      // As in live play a request just across the edge may need another DEM.
      // Retry on that signal alone and compare with the fully resident result.
      let missing;
      const terrain=(x,z)=>{
        const a=Math.floor(x/1000),b=Math.floor(z/1000);
        const t=tiles.get(a+','+b);
        if (!t) {missing={a,b};throw missing;}
        return t;
      };
      const heightAt=(x,z)=>{
        const t=terrain(x,z);
        return sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
      };
      const coverAt=(x,z)=>{
        const t=terrain(x,z);
        return t.cover[Math.round((z-t.z0)/t.cell)*t.n+Math.round((x-t.x0)/t.cell)];
      };
      const args={tx,tz,heightAt,coverAt,coll,roads,utc};
      let rows,retryMs=0;
      for (;;) {
        const started=performance.now();
        try {rows=maritime(args);break;}
        catch (err) {
          if (err!==missing) throw err;
          retryMs+=performance.now()-started;
          const {a,b}=err;
          assert(Math.abs(a-tx)<=4 && Math.abs(b-tz)<=4);
          assert(!tiles.has(a+','+b));
          tiles.set(a+','+b,decodeSurfaceTile(await map.ground(a,b)));
        }
      }
      const t0=performance.now(),again=maritime(args),ms=performance.now()-t0;
      assert.deepEqual(again,rows);
      const site=BEACHES.find(([name])=>name===place);
      if (site) {
        const [,[x,z],,,,,,box]=site;
        for (let i=Math.floor((x+box[0])/500);i<=Math.floor((x+box[2])/500);i++)
          for (let j=Math.floor((z+box[1])/500);j<=Math.floor((z+box[3])/500);j++) {
            if (byChunk.has(i+','+j)) continue;
            const chunk=await send({type:'build',id:1,lod:'near',...await map.cell(i,j)},'built');
            byChunk.set(chunk.key,chunk.roadSegs??[]);
          }
        checkBeach(site,args,byChunk,rows);
      }
      const sizes={};
      let bytes=0;
      for (const row of rows) {
        bytes+=validate(row);
        assert(!Object.hasOwn(sizes,row.key));
        sizes[row.key]=row.part.idx.length/3;
        triangles+=sizes[row.key];
        observed.add(row.key);
      }
      if (place==='gwangan') compareBoxes(args,'sea-bridges',
        bridgeModel(street).build(route,manifest.origin,Math.max(0,heightAt(...model.c))).parts,rows);
      if (place==='hyeopjae') assert(sizes['sand-hyeopjae'] && sizes['basalt-hyeopjae']);
      if (place==='jeju-harbour') assert(sizes['jeju-harbour'] && sizes['jeju-harbour-round']);
      if (place==='yeosu') assert(sizes['sea-walls']);
      if (['gwangalli','sokcho','gyeongpo','haeundae'].includes(place)) assert(sizes.promenades,place);
      if (['incheon','gwangyang','busan'].includes(place)) assert(sizes.ports,place);
      maxBytes=Math.max(maxBytes,bytes);
      peak=Math.max(peak,ms);
      console.log(place,tx,tz,JSON.stringify({sizes,bytes,ms:Math.round(ms*10)/10,retryMs:Math.round(retryMs*10)/10,grids:tiles.size}));
    }
    for (const key of ['ports','sea-bridges','bridge-leds','promenades','sea-walls','jeju-walls','jeju-harbour'])
      assert(observed.has(key),key);
    console.log('[PASS]',sites.length,'coastal tiles, original workers, no duplicate tower, repeated DEM loads',
      {triangles,maxBytes,peakMs:Math.ceil(peak)});
  } finally {
    map.restore();
    for (const [key,value] of Object.entries(previous)) {
      if (value===undefined) delete globalThis[key];
      else globalThis[key]=value;
    }
  }
}
if (process.argv.includes('--country')) await country();
