import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { ChunkCollider } from '../src/streamer.js';
import * as street from '../src/street-props.js';
import { fitFixedStops } from '../src/props/bus-stop-placement.js';
import { createPropBlocker } from '../src/props/streetlights.js';
import { createKoreaStops } from '../public/props-ext/korea-stops.js';
import { make as makeKtx } from '../public/props/ktx-forecourts.js';
import { make as makeFront,LABELS,BUS_GAP } from '../public/props/station-fronts.js';
import { make as makeTerminal,BAY_L } from '../public/props/terminal-bays.js';
import { localWorker } from '../tools/pc/world/local-worker.mjs';
import { manifest,openMap } from '../tools/pc/world/terrain.mjs';
import { sampleSites,siteFinish,firstSite } from '../tools/pc/world/site-surfaces.mjs';
import { stationSites,hasStationSites,stationNames } from '../tools/pc/world/station-sites.mjs';
import { marketSites,hasMarketSites } from '../tools/pc/world/market-sites.mjs';

const base=new URL('../public/',import.meta.url),utc=Date.UTC(2026,6,17,3);
const entries=JSON.parse(readFileSync(new URL('props-ext/ktx-stations.json',base))).s;
const ktx=makeKtx(street).groupsOf(entries),st=makeFront(street).stationsOf(manifest.origin);
const sites=[...entries.map(([name,x,z,doors])=>({name,x,z,doors})),
  ...st.map(s=>({name:LABELS[s.name],x:s.x,z:s.z,doors:[]}))];

function reference({tx,tz,heightAt,coll,roads}) {
  const a=makeKtx(street),b=makeFront(street),c=makeTerminal(street);
  const rd=street.run(street.roadIndex(roads,9,undefined,.3));
  const groups={'ktx-forecourts':[],'station-fronts':[],'terminal-bay-lines':[]};
  const labels=[],bays=[];
  for (let j=0;j<2;j++) for (let i=0;i<2;i++) {
    const x=tx*2+i,z=tz*2+j,buildings=[];
    for (let dz=-1;dz<=1;dz++) for (let dx=-1;dx<=1;dx++)
      for (const p of coll.byChunk.get((x+dx)+','+(z+dz))??[])
        if (!p.bx && !p.tank && !p.ledge) buildings.push(...coll.quads(p));
    const bAt=street.gridIndex(buildings,p=>[p.x0-.4,p.z0-.4,p.x1+.4,p.z1+.4]);
    const ctx={tx:x,tz:z,rd,roads,bAt,H:heightAt};
    groups['ktx-forecourts'].push(...a.place({...ctx,ktx}));
    for (const p of b.place({...ctx,st})) {
      if (p.t===0) groups['station-fronts'].push(p);
      else labels.push({text:LABELS[p.g],x:p.x,y:p.y,z:p.z,yaw:p.yaw,w:p.s[0],h:p.s[1]});
    }
    const {bus,taxi}=b.placeSteps.last;
    if (bus || taxi) {
      assert(bus && taxi);
      assert(Math.hypot(bus.x-taxi.x,bus.z-taxi.z)>=BUS_GAP);
    }
    const terminal=c.bays(ctx);
    for (const row of terminal.boxes) if (row.s[2]===BAY_L) groups['terminal-bay-lines'].push(row);
    bays.push(...(terminal.bays['dongdaegu-terminal']??[]));
  }
  return {groups,labels,bays};
}

async function busSource(site) {
  const before=globalThis.document,scene=new THREE.Group();
  let stops;
  try {
    globalThis.document={baseURI:base.href};
    stops=createKoreaStops(scene);
    stops.update(site.x,site.z);
    // The game's local-asset reader resolves all tile responses in this
    // process. Never point this inspection at a production origin.
    for (let i=0;i<8;i++) await new Promise(resolve=>setImmediate(resolve));
    assert(scene.userData.xs?.length,site.name+' regional stop data');
    return scene.userData.xs.slice();
  } finally {
    stops?.dispose();
    if (before===undefined) delete globalThis.document;
    else globalThis.document=before;
  }
}
function nearestFace(it,x,z) {
  const c=Math.cos(it.yaw),s=Math.sin(it.yaw),dx=x-it.x,dz=z-it.z;
  const u=Math.max(0,Math.abs(dx*c-dz*s)-it.s[0]/2);
  const v=Math.max(0,Math.abs(dx*s+dz*c)-it.s[2]/2);
  return Math.hypot(u,v);
}
function reserve(site,fixed,{roads,coll,heightAt,coverAt},korea) {
  const streamer={korea,hasTerrainAt:()=>true};
  const isBlocked=createPropBlocker({manifest,streamer,coll,heightAt});
  const fit=fitFixedStops(fixed,{cx:site.x,cz:site.z,R:420,roads,coverAt,isBlocked});
  const points=[];
  for (const s of [...fit.placed,...fit.compact]) {
    const {tx,tz}=s.f??s,d=Math.hypot(tx,tz),ux=tx/d,uz=tz/d;
    const spots=s.k===2?[[-2.3,-.2],[-3.4,-.2],[-1.2,-.2],[-4.5,-.2]]:
      s.k===1?[[-1,-.2],[1,-.2],[0,.3],[-2.2,-.4]]:[[-2.4,-.3],[-.8,-.3],[.8,-.3],[2.4,-.3]];
    for (const [u,w] of spots) for (const v of [w,w-.5,w+.5])
      points.push([s.x+ux*u-uz*v,s.z+uz*u+ux*v]);
  }
  return {fit,points};
}
function gap(it,site,points) {
  let exit=Infinity,bus=Infinity;
  for (const [x,z,yaw] of site.doors) {
    const a=yaw*Math.PI/180;
    for (let i=-12;i<=210;i++) exit=Math.min(exit,nearestFace(it,x-Math.sin(a)*i/10,z-Math.cos(a)*i/10));
  }
  for (const [x,z] of points) bus=Math.min(bus,nearestFace(it,x,z));
  return {exit,bus};
}


// The station-flow source uses the same door axis for each passenger. A
// transverse street deliberately produces a line of posts across it.
const denied=()=>assert.fail('Unrelated station requested terrain');
for (const [tx,tz] of [[0,0],[145,186],[181,271],[145.5,187],[1e8,1e8]]) {
  assert.equal(hasStationSites(tx,tz),false);
  assert.deepEqual(stationSites({tx,tz,heightAt:denied}),[]);
}
assert.deepEqual(stationNames,LABELS);
const daejeon=sites.find(s=>s.name==='대전역');
const {cx,cz,ux,uz,ox,oz}=ktx.find(s=>s.name===daejeon.name);
const synthetic={tx:40,tz:136,heightAt:()=>5,coll:new ChunkCollider(),utc,
  roads:[{c:4,w:6,pts:[-60,60].map(d=>[cx+ox*9+ux*d,cz+oz*9+uz*d])}]};
const placed=stationSites(synthetic),unfiltered=reference(synthetic).groups['ktx-forecourts'];
const kept=unfiltered.filter(it=>gap(it,daejeon,[]).exit>=.45);
assert(kept.length>0 && kept.length<unfiltered.length);
assert.equal((unfiltered.length-kept.length)%3,0);
assert.equal(placed[0].part.idx.length,kept.length*36);
const failed=new Error('Adjacent terrain not ready');
let reads=0;
assert.throws(()=>stationSites({...synthetic,heightAt:()=>{if (++reads===5) throw failed;return 5;}}),
  error=>error===failed);
assert.deepEqual(stationSites(synthetic),placed);
assert.deepEqual(stationSites({...synthetic,utc:utc+43200000}),placed);
console.log('[PASS] Station ownership, original posts, clear door axis, interrupted bake and repeated visits');

function overlap(a,b) {
  const c=Math.cos(a.yaw),s=Math.sin(a.yaw),u=Math.cos(b.yaw),v=Math.sin(b.yaw);
  const dx=a.x-b.x,dz=a.z-b.z;
  for (const [x,z] of [[c,-s],[s,c],[u,-v],[v,u]]) {
    const ha=Math.abs(c*x-s*z)*a.s[0]+Math.abs(s*x+c*z)*a.s[2];
    const hb=Math.abs(u*x-v*z)*b.s[0]+Math.abs(v*x+u*z)*b.s[2];
    if (Math.abs(dx*x+dz*z)*2>=ha+hb) return false;
  }
  return true;
}
function shelters(fit) {
  return [...fit.placed,...fit.compact].map(p=>{
    const {tx,tz}=p.f??p,yaw=Math.atan2(-tz,tx);
    // Include the separate stop sign, canopy and the strip to the kerb.
    return {x:p.x,z:p.z,yaw,s:[p.k?5:10,3.4,3]};
  });
}
function verify(site,items,rows,waiting,source,args) {
  const shields=shelters(waiting.fit),seen=[];
  for (const [key,originals] of Object.entries(source.groups)) {
    const intended=originals.filter(it=>gap(it,site,[]).exit>=.45);
    assert.equal((originals.length-intended.length)%3,0);
    const got=items.filter(it=>it.key===key);
    assert.equal(got.length,intended.length,site.name+' '+key);
    for (const [i,it] of got.entries()) {
      const p=intended[i];
      for (let j=0;j<3;j++) assert(Math.abs(it.s[j]-p.s[j])<.0002,key+' scale');
      // Only a blocked station approach can choose another legal position.
      if (key!=='station-fronts' || site.name!=='강릉역') {
        assert(Math.hypot(it.x-p.x,it.y-p.y,it.z-p.z)<.00015,key+' shifted');
        assert(Math.abs(Math.cos(it.yaw-p.yaw)-1)<1e-6,key+' rotation');
      }
      assert(!shields.some(shield=>overlap(it,shield)),site.name+' item obstructs a shelter');
      if (key==='terminal-bay-lines') {
        assert.equal(it.s[1].toFixed(2),'0.02');
        assert(!source.bays.some(b=>nearestFace(it,b.x,b.z)<1.6),'Covered coach lane');
        // Sample both edges and the middle every half metre. The upright
        // cross section remains 2 cm thick and centred 3 cm above ground.
        const c=Math.cos(it.yaw),s=Math.sin(it.yaw);
        for (const u of [-.06,0,.06]) for (let w=-BAY_L/2;w<=BAY_L/2;w+=.5) {
          const dx=c*u+s*w,dz=c*w-s*u;
          const offset=it.y+it.slope(dx,dz)-args.heightAt(it.x+dx,it.z+dz);
          assert(Math.abs(offset-.03)<.001,'Terminal markings separated from their pavement by '+offset);
        }
      }
    }
    if (key==='ktx-forecourts') {
      for (const p of originals) if (gap(p,site,[]).exit<.45) {
        assert([.18,.2].includes(p.s[0]));
        seen.push(p.x+','+p.z);
      }
      for (const k of new Set(seen)) assert.equal(seen.filter(s=>k===s).length,3);
    }
  }
  const labels=rows.flatMap(r=>r.labels??[]);
  assert.deepEqual(labels.map(s=>s.text),source.labels.map(s=>s.text));
  if (labels.length) {
    assert.equal(labels.length,6);
    assert.deepEqual(new Set(labels.map(s=>s.text)),new Set([site.name,'택시','버스']));
    const unaffected=p=>site.name!=='강릉역' || p.text==='버스';
    assert.deepEqual(labels.filter(unaffected),source.labels.filter(unaffected));
    for (let i=0;i<labels.length;i+=2) {
      const p=labels[i],q=labels[i+1];
      assert.equal(p.text,q.text);
      assert(Math.abs(Math.abs(p.yaw-q.yaw)-Math.PI)<1e-7);
      assert(Math.abs(Math.hypot(p.x-q.x,p.z-q.z)-.28)<1e-6);
      const board=items.find(it=>Math.hypot(it.x-(p.x+q.x)*.5,it.z-(p.z+q.z)*.5,it.y-p.y)<.001);
      assert(board && board.s[0]>p.w && board.s[1]>p.h,'Text plane detached from its beam');
    }
    const byWidth=w=>items.find(it=>Math.abs(it.s[0]-w)<.001);
    const sign=byWidth(3.4),rail=byWidth(6),shelter=byWidth(4.2);
    const taxi={x:rail.x+Math.sin(rail.yaw)*.8,z:rail.z+Math.cos(rail.yaw)*.8};
    assert(Math.hypot(sign.x-site.x,sign.z-site.z)<=40);
    assert(Math.hypot(shelter.x-taxi.x,shelter.z-taxi.z)>=BUS_GAP-.001);
    const rd=street.run(street.roadIndex(args.roads,9,undefined,.3));
    for (const it of items) if (Math.abs(it.s[1]-3.2)<.001)
      assert(!rd(it.x,it.z,.2,5),site.name+' sign post on the roadway');
  }
  return seen.length/3;
}

// Read the actual packaged box centres and extents independently of the
// source placement arrays. The first face of BoxGeometry points along X.
function unpack(rows,tx,tz) {
  const items=[];
  for (const {key,part:p} of rows) {
    const n=p.pos.length/3;
    assert(n>0 && n%24===0 && p.idx.length===n*1.5);
    assert(p.idx.every(i=>i<n));
    for (const [k,width] of Object.entries({pos:3,col:3,norm:3,uv:2,siteTags:2}))
      assert(p[k] instanceof Float32Array && p[k].length===n*width && p[k].every(Number.isFinite));
    for (let i=0;i<n;i+=24) {
      const v=i*3,yaw=Math.atan2(-p.norm[v+2],p.norm[v]);
      const c=Math.cos(yaw),s=Math.sin(yaw);
      const mid=[0,0,0];
      for (let j=0;j<72;j++) mid[j%3]+=p.pos[v+j]/24;
      const [x,y,z]=mid,extent=[0,0,0];
      // Remove the slope of the original upper face before measuring
      // thickness. Check every repeated corner against the same plane.
      const up=v+8*3;
      assert(p.norm[up+1]>.99);
      const slope=(dx,dz)=>-(dx*p.norm[up]+dz*p.norm[up+2])/p.norm[up+1];
      for (let j=0;j<72;j+=3) {
        const dx=p.pos[v+j]-x,dy=p.pos[v+j+1]-y,dz=p.pos[v+j+2]-z;
        extent[0]=Math.max(extent[0],Math.abs(c*dx-s*dz)*2);
        const width=Math.abs(dy-slope(dx,dz))*2;
        if (key==='terminal-bay-lines') assert(Math.abs(width-.02)<.00002);
        extent[1]=Math.max(extent[1],width);
        extent[2]=Math.max(extent[2],Math.abs(s*dx+c*dz)*2);
        assert(Math.abs(Math.hypot(p.norm[v+j],p.norm[v+j+1],p.norm[v+j+2])-1)<1e-5);
        assert([0,1,6].includes(p.siteTags[i*2+j/3*2]-firstSite));
      }
      items.push({x:x+1000*tx,y,z:z+1000*tz,s:extent,yaw,key,slope});
    }
  }
  return items;
}
function camera(site,item,items,{coll,heightAt},shields) {
  const sign=item.key==='station-fronts';
  const bay=item.key==='terminal-bay-lines';
  const base=sign?item.yaw:bay?item.yaw+Math.PI/2:
    -Math.PI+site.doors.slice().sort((a,b)=>Math.hypot(a[0]-item.x,a[1]-item.z)-Math.hypot(b[0]-item.x,b[1]-item.z))[0][2]*Math.PI/180;
  const X=item.x,Y=item.y+(sign ? 0 : bay ? .1 : .45),Z=item.z;
  const target=[X,Y,Z];
  let best;
  for (const d of (bay?[31,40]:sign?[9,13]:[14,21])) for (const h of (bay?[16,24]:[1.8,3,5])) {
    for (const off of [0,20,-20,40,-40,60,-60,90,-90,180]) {
      const a=base+off*Math.PI/180,ux=Math.sin(a),uz=Math.cos(a);
      const x=X+d*ux,z=Z+d*uz,y=heightAt(x,z)+h;
      if (y<Y-.8 || Math.abs(y-Y)>d) continue;
      let clear=true;
      for (let i=1;i<=24;i++) {
        const k=i/24,u=X+(x-X)*k,v=Z+(z-Z)*k,w=Y+(y-Y)*k;
        if (coll.roofAt(u,v,1e6)>w-.15 || heightAt(u,v)>w-.05 ||
            (heightAt(u,v)+3.4>w && shields.some(s=>nearestFace(s,u,v)<.15))) {clear=false;break;}
      }
      if (!clear) continue;
      let count=0;
      for (const p of items) {
        const dx=p.x-x,dz=p.z-z,t=-dx*ux-dz*uz;
        if (t>2 && t<d+15 && Math.abs(dx*uz-dz*ux)<t*.63 && Math.abs((p.y-y)-t*(Y-y)/d)<t*.32) count++;
      }
      const score=count*.22-Math.abs(off)*.15-Math.abs(h-2)*.7-d*.08;
      const yaw=Math.atan2(-ux,uz)*180/Math.PI,pitch=Math.atan2(Y-y,d)*180/Math.PI;
      const o=manifest.origin;
      if (!best || score>best.score) best={score,count,world:[x,y,z],target,yaw,pitch,
        lat:+(o.lat-z/o.kz).toFixed(7),lon:+(o.lon+x/o.kx).toFixed(7)};
    }
  }
  return best;
}
function views(site,items,args,shields) {
  const results={};
  for (const key of new Set(items.map(it=>it.key))) {
    const group=items.filter(it=>it.key===key);
    const sign=group.find(it=>Math.abs(it.s[0]-3.4)<.001);
    const weight=it=>group.reduce((n,p)=>n+Math.max(0,15-Math.hypot(p.x-it.x,p.z-it.z)),0);
    const item=sign??group.map(it=>[it,weight(it)]).sort((a,b)=>b[1]-a[1])[0][0];
    const shot=camera(site,item,group,args,shields);
    if (shot) results[key]=shot;
  }
  return results;
}

async function country() {
  const map=await openMap(),fixed=new Map();
  const covered=new Set(),postCounts={},totals={tiles:0,boxes:0,labels:0,bays:0,filtered:0};
  const previous={self:globalThis.self,postMessage:globalThis.postMessage};
  try {
    const send=await localWorker(manifest);
    for (let tx=-220;tx<=440;tx++) for (let tz=-124;tz<=506;tz++) {
      if (!hasStationSites(tx,tz)) continue;
      const dist=s=>Math.hypot(s.x-tx*1000-500,s.z-tz*1000-500);
      const site=sites.slice().sort((a,b)=>dist(a)-dist(b))[0];
      if (!fixed.has(site)) fixed.set(site,await busSource(site));
      const coll=new ChunkCollider(),roads=[],roadsByChunk=new Map(),shops=new Map(),built=new Set();
      async function worker(...params) {
        const chunk=await send(...params);
        assert(!built.has(chunk.key),'Duplicate station or market neighbour '+chunk.key);
        built.add(chunk.key);
        return chunk;
      }
      for (let i=0;i<=1;i++) for (let j=0;j<=1;j++) {
        const x=2*tx+i,z=2*tz+j;
        const chunk=await worker({id:1,...await map.cell(x,z,'near')},'built');
        coll.setChunk(chunk.key,chunk.coll,chunk.bounds);
        if (chunk.roadSegs?.length) roadsByChunk.set(chunk.key,chunk.roadSegs);
        if (chunk.shop) shops.set(chunk.key,chunk.shop);
        roads.push(...(chunk.roadSegs??[]));
      }
      let source,args,waiting,shots;
      function checked(ctx) {
        const result=stationSites(ctx);
        source=reference(ctx);
        waiting=reserve(site,fixed.get(site),ctx,map.korea);
        shots=views(site,unpack(result.map(row=>({...row,part:siteFinish(row.part,utc)})),tx,tz),ctx,shelters(waiting.fit));
        args=ctx;
        return result;
      }
      const result=await sampleSites({map,tx,tz,coll,roads,roadsByChunk,shops,utc,send:worker},
        [[hasMarketSites,marketSites,hasMarketSites],[hasStationSites,checked,hasStationSites]]);
      if (tx===40 && tz===137) {
        assert.equal(result.find(r=>r.key==='market-stalls')?.labels?.length,10);
        assert(result.find(r=>r.key==='market-stalls').labels.every(p=>p.text==='중앙시장'));
        assert.equal(result.find(r=>r.key==='market-roofs')?.part.idx.length,4780*3);
      }
      const rows=result.filter(r=>!r.key.startsWith('market-'));
      const start=performance.now(),again=stationSites({...args,utc:utc+43200000});
      const ms=performance.now()-start;
      assert.deepEqual(again.map(r=>({...r,part:siteFinish(r.part,utc+43200000)})),rows);
      const bytes=rows.reduce((n,r)=>n+Object.values(r.part).reduce((v,a)=>v+a.byteLength,0),0);
      const sizes=Object.fromEntries(rows.map(row=>[row.key,row.part.idx.length/3]));
      const items=unpack(rows,tx,tz);
      totals.tiles++;
      totals.boxes+=items.length;
      totals.labels+=source.labels.length;
      totals.bays+=source.bays.length;
      const removed=verify(site,items,rows,waiting,source,args);
      if (removed) postCounts[site.name]=(postCounts[site.name]??0)+removed;
      totals.filtered+=removed;
      assert(items.length>0 && waiting.points.length>0);
      if (Object.keys(shots).length) covered.add(site.name);
      let e=Infinity,q=Infinity;
      for (const it of items) {
        const {exit,bus}=gap(it,site,waiting.points);
        e=Math.min(e,exit);q=Math.min(q,bus);
        assert(exit>=.45 && bus>=.45,site.name+' walking or waiting position blocked');
      }
      console.log(tx+'_'+tz,site.name,JSON.stringify({sizes,labels:source.labels.length,
        bays:source.bays.length,full:waiting.fit.placed.length,compact:waiting.fit.compact.length,
        bytes,ms:+ms.toFixed(2),e,q}));
      for (const [key,shot] of Object.entries(shots))
        console.log('camera',site.name,tx+'_'+tz,key,JSON.stringify(shot,(_,v)=>typeof v==='number'?+v.toFixed(6):v));
    }
    assert.deepEqual(covered,new Set(sites.map(site=>site.name)));
    assert.deepEqual(postCounts,{'대전역':3,'동대구역':3});
    assert.equal(totals.labels,12);
    assert(totals.bays>0);
    console.log('[PASS] Six station approaches with original shelters, passenger queues and door paths',JSON.stringify(totals));
  } finally {
    map.restore();
    for (const [key,value] of Object.entries(previous)) {
      if (value===undefined) delete globalThis[key];
      else globalThis[key]=value;
    }
  }
}
if (process.argv.includes('--country')) await country();
