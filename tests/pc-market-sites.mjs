// A real road, building and shopfront sweep runs with --country. The fast
// checks also cover a neighbouring 500 m owner and cancelled terrain reads.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as street from '../src/street-props.js';
import { facesFromShop } from '../src/projecting-signs.js';
import { ChunkCollider,decodeSurfaceTile,sampleTri } from '../src/streamer.js';
import { make as makeArcades } from '../public/props/market-arcades.js';
import { make as makeGates,NAMES } from '../public/props/market-gates.js';
import { MARKET_GATES } from '../public/props/market-gates-data.js';
import { MARKET_STREETS } from '../public/props/market-streets-data.js';
import { SOKCHO,JUKDO,SEOMUN,DONGMUN,CHILSEONG,SEONGNAM } from '../public/props/sokcho-market.js';
import { make as makeStreets,ARCADE_STALLS,LABEL } from '../public/props/market-streets.js';
import { localWorker } from '../tools/pc/world/local-worker.mjs';
import { manifest,openMap } from '../tools/pc/world/terrain.mjs';
import { hasMarketSites,marketSites,marketNames } from '../tools/pc/world/market-sites.mjs';
import { sampleSites,siteFinish,firstSite } from '../tools/pc/world/site-surfaces.mjs';

const utc=Date.UTC(2026,6,17,3),arcade=makeArcades({THREE,...street});
const circles=arcade.circlesOf({manifest}),vault=arcade.buildVault(),box=new THREE.BoxGeometry();
const noRead=()=>assert.fail('A distant market read terrain');
for (const [tx,tz] of [[0,0],[188,268],[3.5,32],[Infinity,188]]) {
  assert.equal(hasMarketSites(tx,tz),false);
  assert.deepEqual(marketSites({tx,tz,heightAt:noRead,coverAt:noRead}),[]);
}
const near=(x,z)=>assert(hasMarketSites(Math.floor(x/1000),Math.floor(z/1000)),x+','+z);
for (const {x,z} of circles) near(x,z);
for (const {lat,lon} of [SOKCHO,DONGMUN,CHILSEONG,SEONGNAM]) {
  const o=manifest.origin;
  near((lon-o.lon)*o.kx,(o.lat-lat)*o.kz);
}
for (const [x,z] of [...MARKET_GATES,...MARKET_STREETS.gates]) near(x,z);
assert.equal(new Set(marketNames).size,marketNames.length);

function validate({key,part:p,labels=[]}) {
  const [kd,level]=({'market-stalls':[0,0],'market-roofs':[13,.5],'market-lamps':[0,1.2]})[key];
  const n=p.pos.length/3;
  assert(n>0 && p.idx instanceof Uint32Array && p.idx.length>0 && p.idx.length%3===0);
  assert(p.idx.every(i=>i<n));
  for (const [name,width] of Object.entries({pos:3,norm:3,col:3,uv:2,finish:2})) {
    const a=p[name];
    assert(a instanceof Float32Array && a.length===n*width && a.every(Number.isFinite),key+' '+name);
  }
  const {siteTags}=siteFinish(p,utc);
  for (let i=0;i<n;i++) {
    assert.equal(siteTags[i*2],firstSite+kd);
    assert.equal(siteTags[i*2+1],Math.fround(level));
    assert(Math.abs(Math.hypot(p.norm[i*3],p.norm[i*3+1],p.norm[i*3+2])-1)<1e-5);
  }
  assert(p.col.every(v=>v>=0 && v<=1));
  for (const {text,x,y,z,yaw,w,h} of labels) {
    assert.equal(key,'market-stalls');
    assert(marketNames.includes(text),text);
    assert([x,y,z,yaw,w,h].every(Number.isFinite) && w>0 && h>0);
  }
  return Object.values(p).reduce((sum,a)=>sum+a.byteLength,0);
}

// Compose independently with the original Quaternions and inspect all
// vertices, including the curved roof, steel pitch and gate arch roll.
function compare(parts,ctx,source,geometry,key) {
  const part=parts.find(row=>row.key===key)?.part;
  const {position}=geometry.attributes;
  assert(source.length>0 && part);
  assert.equal(part.pos.length,3*source.length*position.count);
  const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1);
  const expected=new THREE.Vector3(),actual=new THREE.Vector3();
  for (const [i,b] of source.entries()) {
    const q=new THREE.Quaternion().setFromAxisAngle(Y,b.yaw);
    if (b.pt) q.multiply(new THREE.Quaternion().setFromAxisAngle(X,-b.pt));
    if (b.rl) q.multiply(new THREE.Quaternion().setFromAxisAngle(Z,b.rl));
    const centre=new THREE.Vector3(b.x-ctx.tx*1000,b.y,b.z-ctx.tz*1000);
    const m=new THREE.Matrix4().compose(centre,q,new THREE.Vector3(...b.s));
    for (let j=0;j<position.count;j++) {
      expected.fromBufferAttribute(position,j).applyMatrix4(m);
      actual.fromArray(part.pos,(i*position.count+j)*3);
      assert(expected.distanceTo(actual)<.00015,key+' vertex drift');
    }
  }
}

// A 30 m road in the Jeonju source circle crosses the east edge by 6 m.
// Put both walls in the neighbouring worker to catch missing input there.
const x=14991,z=194617,coll=new ChunkCollider();
function building(z0,z1) {
  const x0=x-17,x1=x+17;
  return {x0,x1,z0,z1,k:3,top:18,pts:[x0,z0,x1,z0,x1,z1,x0,z1]};
}
const pair=[building(z-10,z-4),building(z+4,z+10)];
coll.setChunk('30,389',pair);
const roads=[{w:4,c:4,pts:[[x-15,z],[x+15,z]]}];
const owner={tx:14,tz:194,coll,roads,heightAt:(px,pz)=>5+(px-x)*.03+(pz-z)*.01,utc};
const rows=marketSites(owner);
const src=arcade.place({tx:29,tz:389,roads,H:owner.heightAt,bAt:()=>pair,mk:circles});
assert.equal(src.filter(it=>!it.t).length,10);
rows.forEach(validate);
compare(rows,owner,src.filter(it=>it.t),box,'market-stalls');
compare(rows,owner,src.filter(it=>!it.t),vault,'market-roofs');
assert.deepEqual(marketSites({...owner,tx:15}),[]);
assert.deepEqual(marketSites({...owner,coll:new ChunkCollider()}),[]);
assert.deepEqual(marketSites({...owner,roads:[{...roads[0],bridge:true}]}),[]);
assert.deepEqual(marketSites({...owner,utc:utc+43200000}),rows);

// Two equal-width approaches put the same entrance on different sides of
// the road exclusion. The north-east owner precedes the central cell in
// street-props.near, even if that neighbour finished loading last.
{
  const o=manifest.origin,x=(SOKCHO.lon-o.lon)*o.kx,z=(o.lat-SOKCHO.lat)*o.kz;
  const tx=Math.floor(x/500),tz=Math.floor(z/500);
  const major=d=>({c:1,w:14,pts:[[x-15,z+d],[x+15,z+d]]});
  const main=major(0),local=[{c:4,w:4,pts:[[x,z],[x,z+12]]},major(-3)];
  const at={tx:Math.floor(tx/2),tz:Math.floor(tz/2),heightAt:()=>5};
  const roads=[...local,main],expected=marketSites({...at,roads:[main,...local]});
  const roadsByChunk=new Map([[tx+','+tz,local],[(tx+1)+','+(tz-1),[main]]]);
  assert.equal(expected[0].labels.length,2);
  assert.deepEqual(marketSites({...at,roads}),[]);
  assert.deepEqual(marketSites({...at,roads,roadsByChunk}),expected);
  assert.deepEqual(marketSites({...at,roads,roadsByChunk:new Map([...roadsByChunk].reverse())}),expected);
}

const gateTile={tx:141,tz:188,roads:[],heightAt:()=>7};
const original=makeGates({THREE,...street}),gateRows=marketSites(gateTile),gates=[];
for (let j=0;j<2;j++) for (let i=0;i<2;i++)
  gates.push(...original.placeGates({tx:282+i,tz:376+j,H:gateTile.heightAt,bAt:()=>[],rd:()=>false}));
compare(gateRows,gateTile,gates.filter(it=>it.t===0),box,'market-stalls');
const plates=gates.filter(it=>it.t===1).map(({x,y,z,yaw,s,g})=>({text:NAMES[g],x,y,z,yaw,w:s[0],h:s[1]}));
assert(plates.length && plates.length%2===0);
assert.deepEqual(gateRows[0].labels,plates);
for (let j=0;j<plates.length;j+=2) {
  const a=plates[j],b=plates[j+1];
  assert.equal(a.text,b.text);
  assert(Math.abs(Math.abs(a.yaw-b.yaw)-Math.PI)<1e-8);
  assert(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-.474)<1e-7);
}
const interrupt=new Error('Missing DEM');
let reads=0;
assert.throws(()=>marketSites({...gateTile,heightAt:()=>{if (++reads===3) throw interrupt;return 7;}}),
  error=>error===interrupt);
assert.deepEqual(marketSites(gateTile),gateRows);
console.log('[PASS] Original market vault, steel and gate transforms, matching name plates, ownership, exclusion and retry');

// Obtain the local placement callbacks through the browser's own proximity
// wrapper. Record canvas text commands without drawing or replacing fonts.
// This exercises the private Jeju and Ulsan masks independently of the PC
// adapter, including their decisions to omit a second roof or entrance.
function originalLayers() {
  const previous=globalThis.document,scene=new THREE.Group();
  let label;
  const deps={THREE,...street,facesFromShop,warm(){},
    createStreetProps({compute,geometry,material,onDispose}) {
      return {mesh:{},label,place:ctx=>street.run(compute(ctx)),update(){},
        dispose(){onDispose?.();geometry.dispose();material?.dispose();}};
    }};
  const districts=[];
  try {
    globalThis.document={createElement(tag) {
      assert.equal(tag,'canvas');
      return {getContext:()=>({fillText(text,x,y,w) {
        assert.deepEqual([x,y,w],[128,34,236]);
        assert.match(this.font,/bold 46px/);
        label=text;
      }})};
    }};
    const api=makeArcades(deps).create({manifest,scene});
    try {
      for (const [key,{lat,lon}] of Object.entries({sokcho:SOKCHO,jukdo:JUKDO,seomun:SEOMUN,
          seongnam:SEONGNAM,dongmun:DONGMUN,chilseong:CHILSEONG})) {
        const o=manifest.origin;
        api.update(1,{x:(lon-o.lon)*o.kx,z:(o.lat-lat)*o.kz});
        const {place,label}=api[key];
        assert(marketNames.includes(label));
        districts.push({place,label});
      }
      api.update(1,{x:0,z:0});
      assert.equal(api.sokcho,null);
      assert.equal(api.dongmun,null);
    } finally {api.dispose();}
  } finally {
    if (previous===undefined) delete globalThis.document;
    else globalThis.document=previous;
  }
  assert.equal(scene.children.length,0);
  return districts;
}

// Load the same central workers and one extra chunk that a live market
// receives. Independently count roofs from each original 3 by 3 view.
async function country() {
  const districts=originalLayers(),streets=makeStreets({...street,THREE,facesFromShop});
  const arcadeStalls=circles.filter(m=>ARCADE_STALLS.includes(m.id));
  const map=await openMap();
  const previous={self:globalThis.self,postMessage:globalThis.postMessage};
  const regionKeys=new Set(),titles=new Set(),labelSpots=new Set(),roofSpots=new Set();
  const totals={owners:0,tiles:0,triangles:0,labels:0,roofs:0,sourceRoofs:0,maxBytes:0,peakMs:0};
  const point=(x,y,z)=>[x,y,z].map(v=>Math.round(v*100)).join(',');
  try {
    const send=await localWorker(manifest);
    for (let tx=-220;tx<=440;tx++) for (let tz=-124;tz<=506;tz++) {
      if (!hasMarketSites(tx,tz)) continue;
      totals.owners++;
      const coll=new ChunkCollider(),roads=[],shops=new Map(),byChunk=new Map(),terrain=new Map();
      const ulsan=tx===207 && tz===223 ? new Map() : null;
      for (let i=-1;i<=2;i++) for (let j=-1;j<=2;j++) {
        const x=tx*2+i,z=tz*2+j;
        if ((i===-1 || i===2 || j===-1 || j===2) && !await map.neighbour(x,z)) continue;
        const chunk=await send({id:1,...await map.cell(x,z,'near')},'built');
        assert.equal(chunk.key,x+','+z);
        ulsan?.set(chunk.key,chunk);
        coll.setChunk(chunk.key,chunk.coll,chunk.bounds);
        if (chunk.shop) shops.set(chunk.key,chunk.shop);
        byChunk.set(chunk.key,chunk.roadSegs??[]);
        roads.push(...(chunk.roadSegs??[]));
      }
      let missing;
      const heightAt=(x,z)=>{
        const a=Math.floor(x/1000),b=Math.floor(z/1000),t=terrain.get(a+','+b);
        if (!t) {missing={a,b};throw missing;}
        return sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
      };
      const args={tx,tz,roads,roadsByChunk:byChunk,coll,shops,heightAt,utc};
      let rows;
      for (;;) {
        try {rows=marketSites(args);break;}
        catch (e) {
          if (e!==missing) throw e;
          const {a,b}=e;
          assert(Math.abs(a-tx)<=1 && Math.abs(b-tz)<=1);
          assert(!terrain.has(a+','+b));
          terrain.set(a+','+b,decodeSurfaceTile(await map.ground(a,b)));
        }
      }
      const t0=performance.now(),again=marketSites({...args,utc:utc+43200000}),ms=performance.now()-t0;
      assert.deepEqual(rows,again);
      if (ulsan) {
        // Use the real four central lighting inputs, then the same lazy
        // extension as tile.mjs. Reuse worker replies for the second pass.
        const {roadLighting}=await import('../tools/pc/world/lamps.mjs');
        const light=roadLighting(manifest,map,tx,tz,await map.ground(tx,tz));
        for (let i=0;i<2;i++) for (let j=0;j<2;j++) {
          const key=(tx*2+i)+','+(tz*2+j);
          light.include(key,ulsan.get(key));
        }
        const {coll,roads,roadsByChunk,shops}=light,owners=new Map(roadsByChunk);
        const loaded=await sampleSites({tx,tz,utc,coll,roads,roadsByChunk,shops,
          map:{ground:map.ground,neighbour:(x,z)=>ulsan.has(x+','+z),cell:(x,z)=>({key:x+','+z})},
          send:({key})=>ulsan.get(key)},[[hasMarketSites,marketSites,hasMarketSites]]);
        assert.deepEqual(loaded,rows.map(r=>({...r,part:siteFinish(r.part,utc)})));
        assert.deepEqual(roadsByChunk,owners);
        assert.deepEqual(loaded.flatMap(row=>row.labels?.map(p=>p.text)??[]),['젊음의거리','젊음의거리']);
      }
      const names=[],sizes={},local=new Set();
      let bytes=0;
      for (const row of rows) {
        const {key,part,labels=[]}=row;
        assert(!Object.hasOwn(sizes,key));
        regionKeys.add(key);
        bytes+=validate(row);
        totals.triangles+=sizes[key]=part.idx.length/3;
        for (const {text,x,y,z,yaw} of labels) {
          const k=text+':'+point(x,y,z)+':'+Math.round(yaw*1000);
          assert(!labelSpots.has(k),'Duplicate market lettering '+k);
          labelSpots.add(k);titles.add(text);names.push(text);
          totals.labels++;
        }
        if (key!=='market-roofs') continue;
        const count=vault.attributes.position.count;
        assert.equal(part.pos.length%(count*3),0);
        for (let i=0;i<part.pos.length;i+=count*3) {
          const v=i+(count-1)*3;
          const x=tx*1000+(part.pos[i]+part.pos[v])/2,y=part.pos[i+1],z=tz*1000+(part.pos[i+2]+part.pos[v+2])/2;
          const k=point(x,y,z);
          assert(!roofSpots.has(k),'Duplicate market vault '+k);
          roofSpots.add(k);
          local.add([x,y,z]);
          totals.roofs++;
        }
      }
      const referenceLabels=[];
      let expectedBoxes=0,expectedLamps=0;
      const record=(it,text)=>referenceLabels.push({text,x:it.x,y:it.y,z:it.z,yaw:it.yaw,w:it.s[0],h:it.s[1]});
      function matchRoof(it) {
        const match=[...local].find(([a,b,c])=>Math.hypot(a-it.x,b-it.y,c-it.z)<.00015);
        assert(match,'Lost original roof at '+point(it.x,it.y,it.z));
        local.delete(match);
      }
      for (let j=0;j<=1;j++) for (let i=0;i<=1;i++) {
        const x=2*tx+i,z=2*tz+j,ways=[],buildings=[];
        for (let dz=-1;dz<=1;dz++) for (let dx=-1;dx<=1;dx++) {
          const key=(x+dx)+','+(z+dz);
          ways.push(...(byChunk.get(key)??[]));
          for (const b of coll.byChunk.get(key)??[]) if (!b.bx && !b.tank && !b.ledge)
            buildings.push(...coll.quads(b));
        }
        const bAt=street.gridIndex(buildings,b=>[b.x0-.4,b.z0-.4,b.x1+.4,b.z1+.4]);
        const raw=shops.get(x+','+z),shop=new THREE.BufferGeometry();
        if (raw) for (const [name,a] of [['position',raw.pos],['normal',raw.norm],['color',raw.col]])
          shop.setAttribute(name,new THREE.BufferAttribute(a,3));
        const rd=street.run(street.roadIndex(ways,9,undefined,.3));
        const ctx={tx:x,tz:z,H:heightAt,bAt,rd,roads:ways,mk:circles,arcadeStalls,
          coll:coll.byChunk.get(x+','+z)??[],shop:raw?shop:null};
        for (const it of arcade.place(ctx)) {
          if (it.t===0) {matchRoof(it);totals.sourceRoofs++;}
          else expectedBoxes++;
        }
        for (const it of original.placeGates(ctx)) {
          if (it.t===1) record(it,NAMES[it.g]);
          else expectedBoxes++;
        }
        for (const it of streets.place(ctx)) {
          if (it.t===1) record(it,LABEL);
          else if (it.t===2) expectedLamps++;
          else expectedBoxes++;
        }
        for (const {place,label} of districts) for (const it of place(ctx)) {
          if (it.t===0) matchRoof(it);
          else if (it.t===2) record(it,label);
          else expectedBoxes++;
        }
        shop.dispose();
      }
      assert.equal(local.size,0,tx+','+tz+' extra roofs');
      assert.equal(sizes['market-stalls']??0,expectedBoxes*12,tx+','+tz+' original solids');
      assert.equal(sizes['market-lamps']??0,expectedLamps*12,tx+','+tz+' original light heads');
      const order=(a,b)=>a.x-b.x || a.z-b.z || a.y-b.y || a.yaw-b.yaw;
      assert.deepEqual(rows.flatMap(row=>row.labels??[]).sort(order),referenceLabels.sort(order));
      if (rows.length) totals.tiles++;
      totals.maxBytes=Math.max(totals.maxBytes,bytes);
      totals.peakMs=Math.max(totals.peakMs,Math.ceil(ms));
      console.log(tx+'_'+tz,JSON.stringify({sizes,names:[...new Set(names)],labels:names.length,bytes,ms:Math.round(ms*10)/10}));
    }
    for (const k of ['market-stalls','market-roofs','market-lamps']) assert(regionKeys.has(k),k);
    assert.deepEqual(titles,new Set(marketNames));
    assert(totals.sourceRoofs>0 && totals.roofs>totals.sourceRoofs);
    console.log('[PASS] Regional markets, actual 3 by 3 workers, all base vaults, distinct gates, names, night and retry',
      JSON.stringify(totals),[...titles]);
  } finally {
    map.restore();
    for (const [key,value] of Object.entries(previous)) {
      if (value===undefined) delete globalThis[key];
      else globalThis[key]=value;
    }
  }
}
if (process.argv.includes('--country')) await country();
