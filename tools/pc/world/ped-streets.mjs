// The seven original regional shopping streets. OSM defines the lines,
// not the inferred planter, flag, colour or stone layout. Keep the same
// owner, road clearance and footprint checks as public/props/ped-streets.
import * as THREE from 'three';
import { make,planting } from '../../../public/props/ped-streets.js';
import { PED_STREETS } from '../../../public/props/ped-streets-data.js';
import { PED_STREETS_MORE } from '../../../public/props/ped-streets-more-data.js';
import { PED_STREETS_CHUNCHEON } from '../../../public/props/ped-streets-chuncheon-data.js';
import { PED_STREETS_INCHEON } from '../../../public/props/ped-streets-incheon-data.js';
import { toGeometry } from '../../../public/props/shop-alley-kit.js';
import { shape } from '../../../public/props/shop-alley-shapes.js';
import { gridIndex,isBldg,pip } from '../../../src/street-props.js';
import { pickY } from '../../../src/streamer.js';
import { signMount } from '../../../src/signs.js';
import { sitePlacement,siteRoads,solidSite } from './site-geometry.mjs';
import { manifest } from './terrain.mjs';
import { footprint,paving } from './ped-surface.mjs';

const cells=new Map(),pieces=[];
for(const data of [PED_STREETS,PED_STREETS_MORE,PED_STREETS_CHUNCHEON,PED_STREETS_INCHEON]) {
  pieces.push(...data.p);
  for(const type of ['p','e']) for(const [x,z] of data[type]) {
    const a=Math.floor(x/500),b=Math.floor(z/500);
    if(manifest.chunks[a+','+b]) continue;
    const key=Math.floor(a/2)+'_'+Math.floor(b/2);
    if(!cells.has(key)) cells.set(key,new Map());
    cells.get(key).set(a+','+b,[a,b]);
  }
}
export function hasPedStreets(tx,tz) {
  return Number.isSafeInteger(tx) && Number.isSafeInteger(tz) && cells.has(tx+'_'+tz);
}

function owners(tx,tz) {
  const rows=new Map();
  for(const [cx,cz] of cells.get(tx+'_'+tz)?.values()??[]) {
    for(let z=cz-1;z<=cz+1;z++) for(let x=cx-1;x<=cx+1;x++) rows.set(x+','+z,[x,z]);
  }
  return rows;
}
// Only the original 3x3 neighbourhood of an active 500 m owner.
export function pedNeighbours(tx,tz) {
  const set=new Set();
  for(const [key,[x,z]] of owners(tx,tz))
    if(Math.floor(x/2)!==tx || Math.floor(z/2)!==tz) set.add(key);
  return set;
}

function level({heightAt,coll,centreCollider:centre},x,z) {
  const h=heightAt(x,z),a=coll.roadAt(x,z,h+1.4,h),b=centre?.roadAt(x,z,h+1.4,h)??-Infinity;
  return pickY(h,pickY(a,b,h),h);
}
function extent(it) {
  const p=footprint(it);
  return [Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),
    Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1])),it.y-it.s[1]/2,it.y+it.s[1]/2];
}
function overlap(a,b) {
  return a[0]<b[2] && a[2]>b[0] && a[1]<b[3] && a[3]>b[1] && a[4]<b[5] && a[5]>b[4];
}
function reserve({existing,signs,tx,tz}) {
  const boxes=[],ox=tx*1000,oz=tz*1000;
  for(const item of signs??[]) {
    const [f,t,w,,lo,hi,floor]=item,depth=signMount(item)+(floor===5?.12+2*(f[22]||.37):.2);
    boxes.push(extent({x:f[0]+f[8]*t+f[6]*depth/2,z:f[1]+f[9]*t+f[7]*depth/2,
      yaw:Math.atan2(f[6],f[7]),s:[floor===5?.26:2*w+.04,hi-lo,depth+.04],y:(lo+hi)/2}));
  }
  for(const {key,part} of existing??[]) {
    if(!key.startsWith('shop-awnings-') && !key.startsWith('market-') &&
       !['ktx-forecourts','station-fronts'].includes(key)) continue;
    const {idx,pos}=part;
    for(let i=0;i<idx.length;i+=3) {
      const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
      boxes.push([ox+Math.min(pos[a],pos[b],pos[c]),oz+Math.min(pos[a+2],pos[b+2],pos[c+2]),
        ox+Math.max(pos[a],pos[b],pos[c]),oz+Math.max(pos[a+2],pos[b+2],pos[c+2]),
        Math.min(pos[a+1],pos[b+1],pos[c+1]),Math.max(pos[a+1],pos[b+1],pos[c+1])]);
    }
  }
  const index=gridIndex(boxes,b=>[b[0]-2,b[1]-2,b[2]+2,b[3]+2]),placed=[];
  // Two consecutive pieces of street furniture often have intersecting
  // axis-aligned bounds on a diagonal street. Separate in each local frame.
  const apart=(a,b)=>{
    const u=Math.sin(a.yaw),v=Math.cos(a.yaw),x=b.x-a.x,z=b.z-a.z;
    const c=Math.abs(Math.cos(b.yaw-a.yaw)),s=Math.abs(Math.sin(b.yaw-a.yaw));
    return 2*Math.abs(x*v-z*u)>=a.s[0]+b.s[0]*c+b.s[2]*s ||
      2*Math.abs(x*u+z*v)>=a.s[2]+b.s[0]*s+b.s[2]*c;
  };
  return items=>{
    const boxes=items.map(extent);
    if(boxes.some((b,i)=>index(items[i].x,items[i].z).some(a=>overlap(a,b)) ||
       placed.some(([a,it])=>overlap(a,b) && !apart(it,items[i]) && !apart(items[i],it)))) return false;
    for(let i=0;i<boxes.length;i++) placed.push([boxes[i],items[i]]);
    return true;
  };
}

// Test a complete original fixture before adding any of its boxes. A
// hanging lamp arm may overhang the street, its pole may not. The bench
// has its own ground query, 2.3 metres away from the original planter.
function fit(ctx,group,bAt,rd,accept) {
  const {k,items}=group,{x,z,yaw}=items[0],base=items[0];
  const bed=k==='bench'?{x,z,yaw,s:[.5,.01,1.6]}:base;
  const probes=[[x,z],...footprint(bed)];
  let low=Infinity,high=-Infinity;
  const wall=(x,z)=>bAt(x,z).some(o=>isBldg(o) && pip(x,z,o.pts));
  for(const [u,v] of probes) {
    const h=level(ctx,u,v);
    if(!Number.isFinite(h) || wall(u,v) || rd(u,v,.15,5) ||
       ctx.coll.inTrafficLane(u,v,h) || ctx.centreCollider?.inTrafficLane(u,v,h) ||
       ctx.coll.onTrack(u,v,.1) || ctx.centreCollider?.onTrack(u,v,.1)) return false;
    low=Math.min(low,h);high=Math.max(high,h);
  }
  if(high-low>(k==='bench'?.105:.14)) return false;
  if(k==='lamp' && items.some(it=>footprint(it).some(([x,z])=>wall(x,z)))) return false;
  const ground=base.y-({planter:.225,bench:.45,lamp:2.825,bollard:.375})[k];
  const dy=high-ground;
  for(const it of items) {
    it.y+=dy;
    if(it.plant!=null) it.plant+=dy;
  }
  return accept(items);
}

const counts={planter:2,bench:4,lamp:7,bollard:3};
const soil=[.27,.2,.15].map(x=>x**2.2);
function placements(street,ctx,cx,cz,slabs,fixtures,stats,accept) {
  const near=[];
  if(ctx.roadsByChunk) for(let z=cz-1;z<=cz+1;z++) for(let x=cx-1;x<=cx+1;x++)
    near.push(...(ctx.roadsByChunk.get(x+','+z)??[]));
  const bAt=sitePlacement(cx,cz,ctx.coll),rd=siteRoads(ctx.roadsByChunk?near:ctx.roads);
  const boxes=street.placeSteps({tx:cx,tz:cz,bAt,rd,H:ctx.heightAt});
  const {props}=street.placeSteps.last,source=street.of(cx,cz).p;
  let n=0,ordinal=0;
  for(let i=0;i<boxes.length;) {
    const it=boxes[i];
    if(it.s[1]===.3) {
      while(n<source.length && (source[n][0]!==it.x || source[n][1]!==it.z)) n++;
      if(n===source.length) throw Error('Unknown pedestrian paving owner');
      const row=source[n++],index=pieces.indexOf(row);
      const strips=[];
      for(i++;i<boxes.length && boxes[i].s[1]===.02;i++) strips.push(boxes[i]);
      if(index<0 || strips.length!==3-row[7]%2) throw Error('Unknown pedestrian paving layout');
      slabs.push({it,index,c:row[5],rect:footprint(it),strips});
      continue;
    }
    const prop=props[ordinal++],k=prop?.k,count=counts[k];
    if(!count || prop.x!==it.x || prop.z!==it.z) throw Error('Unknown pedestrian fixture');
    const items=boxes.slice(i,i+count).filter(x=>!x.pool);
    i+=count;
    stats.original[k]++;
    if(!fit(ctx,{k,items},bAt,rd,accept)) continue;
    stats.placed[k]++;
    fixtures.push({k,items});
  }
  if(ordinal!==props.length) throw Error('Incomplete pedestrian fixtures');
}

function shrubs(plants,ox,oz) {
  // Same original five clipped evergreens per planter as the close model.
  const geometry=toGeometry(THREE,shape(planting,2));
  const item=solidSite('ped-boxwood',plants,geometry,ox,oz,()=>[0,0]);
  const rgb=geometry.attributes.color.array;
  for(let i=0;i<plants.length;i++) item.part.col.set(rgb,i*rgb.length);
  return item;
}
export function pedStreets(ctx) {
  const {tx,tz,coll}=ctx;
  if(!hasPedStreets(tx,tz) || !coll) return [];
  const slabs=[],fixtures=[],accept=reserve(ctx);
  const tally=()=>({planter:0,bench:0,lamp:0,bollard:0});
  const stats={original:tally(),placed:tally()},street=make({isBldg,pip});
  for(const [cx,cz] of cells.get(tx+'_'+tz).values())
    placements(street,ctx,cx,cz,slabs,fixtures,stats,accept);
  const ox=tx*1000,oz=tz*1000,near=[];
  // Resolve inter-piece overlap in the same order on both sides of a
  // kilometre boundary. These rectangles need no extra terrain or chunk.
  for(const [index,[x,z,yaw,len,hw]] of pieces.entries()) {
    const pad=len+hw+1;
    if(x<ox-pad || x>ox+1000+pad || z<oz-pad || z>oz+1000+pad) continue;
    near.push({index,rect:footprint({x,z,yaw,s:[2*hw,.3,len+.3]})});
  }
  const out=[],paint=paving(ctx,slabs,near,owners(tx,tz).values());
  if(paint) out.push(paint);
  const boxes=[],plants=[];
  for(const {k,items} of fixtures) for(const it of items) {
    if(it.plant!=null) {
      plants.push({x:it.x,z:it.z,y:it.plant,yaw:it.yaw+(plants.length%2)*Math.PI,s:[1,1,1],col:[1,1,1]});
      boxes.push({...it,y:it.plant,s:[it.s[0],.03,it.s[2]],col:soil});
    } else boxes.push({...it,k});
  }
  if(boxes.length) out.push(solidSite('ped-fixtures',boxes,new THREE.BoxGeometry(),ox,oz,(_,it)=>
    [it.k==='bench' && it.s[2]===1.6?6:0,0]));
  if(plants.length) out.push(shrubs(plants,ox,oz));
  ctx.inspect?.({...stats,slabs,fixtures});
  return out;
}

