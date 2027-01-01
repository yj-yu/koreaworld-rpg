// node scripts/audit-landmark-yards.mjs [--points] [--outline] [--check] id [another-id ...]
// Replay the regional yard layer over the shipped terrain. A replaced
// building leaves a hole in the street worker, so check the *landmark*
// solids separately, after generating the yards. A stall is a candidate,
// not an occupied parking space. No online terrain, optional rail index or
// streamed forest trunks. Report centres only, not bounding boxes. "nearby"
// counts the remaining objects within 200 m on the very same tiles. Optional
// points are offsets in world metres (east, south). --check fails on any hit.
// --outline also checks the landmark exclusion polygon, so benches in
// a doorway or a tree in the plaza can be found outside the building.
// Confirm candidates in play, especially raised walkways and underpasses.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {heroLandmarkExclusion} from '../src/districts.js';
import {WORLD_STATIC} from './lib/world-static.mjs';
import {kr,terrain,workerFor} from './lib/regional-worker.mjs';
import {CHUNK_SIZE,decodeChunk} from '../src/chunk-format.js';
import {ChunkCollider,sampleTri} from '../src/streamer.js';
import * as street from '../src/street-props.js';
import {make as yards} from '../public/props/block-yards.js';
import {make as lots} from '../public/props/apt-lots.js';
import {SMALL_PARKS} from '../public/props/small-parks-data.js';
import {TERMINALS} from '../public/traffic-ext/terminals.js';
import {decodeGates} from '../public/traffic-ext/toll-gates/codec.js';
import {loadYards} from '../public/countryside/works/yards.js';
import {loadYards as loadTermini} from '../public/countryside/termini/yards.js';

const points=process.argv.includes('--points');
const check=process.argv.includes('--check');
const outline=process.argv.includes('--outline');
const ids=process.argv.slice(2).filter(s=>!['--points','--check','--outline'].includes(s));
assert.ok(ids.length,'Pass at least one regional landmark id');
const file=s=>readFileSync(new URL('../public/'+s,import.meta.url));
const json=s=>JSON.parse(file(s));
const manifest=json('chunks/manifest.json'),O=manifest.origin;
const X=lo=>(lo-O.lon)*O.kx,Z=la=>(O.lat-la)*O.kz;
const meta=new Map(json('data/landmarks-meta.json').meta.map(h=>[h.id,h]));
const heroes=new Map(WORLD_STATIC.heroLandmarks.map(h=>[h.id,h]));
const L={...street,THREE}, layer=yards(L);
const exP=[...layer.EX_POLYS,...await loadYards(),...await loadTermini()];
for(const h of heroes.values())if(h.excludeYards) {
  const {poly}=heroLandmarkExclusion(h,X,Z);
  if(poly)exP.push(poly);
}
const ex=[
  ...layer.exOf(['props-ext/ktx-stations.json','data/lot-gates.json','props/rest-areas.json','props-ext/station-halls.json'].map(json)),
  ...layer.plazaEx(O),...layer.siteEx(json('data/landmark-tree-clear.json'),O),
  ...decodeGates(file('data/toll-gates.bin')).map(g=>[g.x,g.z,Math.max(60,(g.hi-g.lo)/2+10)]),
  ...json('data/korea-atlas.json').cfg.hanok.filter(c=>c[3]).map(([la,lo,r])=>[X(lo),Z(la),r]),
];
const common={exP,ex,mk:lots(L).circlesOf({manifest}),parks:layer.parksOf(SMALL_PARKS),
  terms:TERMINALS.map(t=>[X(t.lon),Z(t.lat)]),lots:true,plazas:true,parkLights:true,bare:true};

// Centres in the outer 40 m can depend on buildings in any neighbour.
// Keep only the most recent neighbourhoods during a multi-site sweep.
const chunks=new Map(),cache=new Map(),f=Math.floor;
async function neighbour(tx,tz) {
  const key=tx+','+tz;
  if(!chunks.has(key)) {
    const region=manifest.chunks[key] ? null : await kr.buildChunk(tx,tz);
    assert.ok(!region?.missing,'Partial regional map at '+key);
    const raw=manifest.chunks[key] ? new Uint8Array(file('chunks/c_'+tx+'_'+tz+'.bin')).buffer : region?.raw;
    assert.ok(raw,'No map chunk '+key);
    const {roads}=decodeChunk(raw,true);
    const {run}=await workerFor({tx,tz,roads,raw});
    const {coll,roadSegs}=run(undefined,true);
    chunks.set(key,{coll,roads:roadSegs});
    if(chunks.size>24)chunks.delete(chunks.keys().next().value);
  }
  return chunks.get(key);
}
async function place(tx,tz) {
  const key=tx+','+tz;
  if(cache.has(key))return cache.get(key);
  assert.ok(!manifest.chunks[key],'Expected a regional tile at '+key);
  const cc=new ChunkCollider(),roads=[],blds=[];
  let own;
  const tiles=new Map();
  for(let j=tz-1;j<=tz+1;j++)for(let i=tx-1;i<=tx+1;i++) {
    const {coll,roads:segments}=await neighbour(i,j);
    cc.setChunk(i+','+j,coll);
    if(i===tx&&j===tz)own=coll;
    for(const b of coll)if(!b.bx&&!b.tank&&!b.ledge)blds.push(...cc.quads(b));
    roads.push(...segments);
    const a=i>>1,b=j>>1,t=a+','+b;
    if(!tiles.has(t))tiles.set(t,(await terrain(a,b)).t);
  }
  const tile=(x,z)=>tiles.get(f(x/1000)+','+f(z/1000));
  const H=(x,z)=>{const t=tile(x,z);return sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);};
  const cover=(x,z)=>{const t=tile(x,z);return t.cover[Math.round((z-t.z0)/t.cell)*t.n+Math.round((x-t.x0)/t.cell)];};
  const rd=street.run(street.roadIndex(roads,9,undefined,.3));
  const bAt=street.gridIndex(blds,b=>[b.x0-.4,b.z0-.4,b.x1+.4,b.z1+.4]);
  const result=layer.place({...common,tx,tz,coll:own,bAt,rd,H,cover,roads});
  const out={trees:result.filter(o=>o.tree),stalls:layer.placeSteps.last.stalls,bays:layer.placeSteps.last.bays,
    parts:result.filter(o=>!o.tree&&o.s[1]>.3)};
  cache.set(key,out);
  if(cache.size>8)cache.delete(cache.keys().next().value);
  return out;
}

// Same local metres and per-solid rotation as buildLandmarkFootprints.
// An upper storey or a platform over the street need not obstruct a car.
function solids(m,x,z) {
  return m.coll.flatMap(part=>{
    let {pts,ry,low,h}=part;
    if(Array.isArray(part)){
      const [a,b,c,d]=part;
      [h,ry,low]=part.slice(4);
      pts=[[a,c],[b,c],[b,d],[a,d]];
    }
    if(low>2.15||h<.35)return [];
    assert.ok(pts?.length>=3 && pts.every(p=>p.length===2 && p.every(Number.isFinite)),m.id+': invalid footprint');
    const r=ry??m.ry??0,c=Math.cos(r),s=Math.sin(r);
    return [new Float32Array(pts.flatMap(([u,v])=>[x+u*c+v*s,z+v*c-u*s]))];
  });
}
for(const id of new Set(ids)) {
  const h=heroes.get(id),m=meta.get(id);
  assert.ok(h?.kr&&m?.coll?.length,'Need mapped regional solids: '+id);
  const x=X(h.lon),z=Z(h.lat),polys=solids(m,x,z);
  assert.ok(polys.length,'No ground-level solids for '+id);
  const bounds=[...polys];
  if(outline) {
    const {poly}=heroLandmarkExclusion(h,X,Z);
    assert.ok(poly?.length>=6,'Need a site boundary: '+id);
    bounds.push(poly);
  }
  const Xs=[],Zs=[];
  for(const p of bounds)for(let j=0;j<p.length;j+=2){
    Xs.push(p[j]); Zs.push(p[j+1]);
  }
  const out={trees:[],stalls:[],bays:[],parts:[]},chunkKeys=[];
  const nearby={trees:0,stalls:0,bays:0,parts:0};
  for(let a=f(Math.min(...Xs)/CHUNK_SIZE);a<=f(Math.max(...Xs)/CHUNK_SIZE);a++)
    for(let b=f(Math.min(...Zs)/CHUNK_SIZE);b<=f(Math.max(...Zs)/CHUNK_SIZE);b++) {
      const data=await place(a,b); chunkKeys.push([a,b]);
      for(const k in out)for(const t of data[k]) {
        assert.ok(Number.isFinite(t.x)&&Number.isFinite(t.z),k+' centre in '+id);
        if(bounds.some(p=>street.pip(t.x,t.z,p)))out[k].push([+(t.x-x).toFixed(2),+(t.z-z).toFixed(2)]);
        else if(Math.hypot(t.x-x,t.z-z)<200)nearby[k]++;
      }
    }
  const counts=Object.fromEntries(Object.entries(out).map(([k,v])=>[k,v.length]));
  console.log(JSON.stringify({id,chunks:chunkKeys,solids:polys.length,...(outline?{outline}:{}),...counts,nearby,...(points?{points:out}:{})}));
  if(check&&Object.values(counts).some(n=>n>0))process.exitCode=1;
}
