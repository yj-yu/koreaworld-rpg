// Native presentation of the existing regional market placement modules.
// Market circles, inferred awnings and shopfronts are estimates in the
// source. Keep the original 500 m owners, shop masks and road clearances.
import * as THREE from 'three';
import { hash,isBldg,pip,run,segD } from '../../../src/street-props.js';
import { facesFromShop } from '../../../src/projecting-signs.js';
import { make as makeArcades } from '../../../public/props/market-arcades.js';
import { make as makeGates,NAMES } from '../../../public/props/market-gates.js';
import { make as makeStreets,LABEL,ARCADE_STALLS } from '../../../public/props/market-streets.js';
import { make as makeLocal,SOKCHO,JUKDO,SEOMUN,SEONGNAM,DONGMUN,CHILSEONG,
  LABEL as SOKCHO_NAME } from '../../../public/props/sokcho-market.js';
import { MARKET_GATES } from '../../../public/props/market-gates-data.js';
import { MARKET_STREETS } from '../../../public/props/market-streets-data.js';
import { SEONGNAM as youth } from '../../../public/props/ulsan-sites-data.js';
import { DONGMUN as blocks,CHILSEONG as lanes } from '../../../public/props/jeju-market-data.js';
import { manifest } from './terrain.mjs';
import { sitePlacement,siteRoads,solidSite } from './site-geometry.mjs';

const deps={THREE,hash,isBldg,pip,run,facesFromShop};
const base=makeArcades(deps),box=new THREE.BoxGeometry(),vault=base.buildVault();
const circles=base.circlesOf({manifest});
const arcadeStalls=circles.filter(m=>ARCADE_STALLS.includes(m.id));
const lin=rgb=>rgb.map(v=>v**2.2);
const STEEL=lin([.42,.44,.46]),SHEET=lin([.9,.91,.86]),LAMP=lin([.95,.9,.78]);

// The create() wrapper in market-arcades.js adds these bounds to its two
// Jeju layers and the Ulsan pedestrian district. A shared arcade cell can
// belong to Dongmun or Chilseong, never both.
function nearLine(x,z,path,pad,closed=false) {
  const length=path.length;
  for (let i=0;i<(closed?length:length-2);i+=2) {
    const j=(i+2)%length;
    if (segD(x,z,path[i],path[i+1],path[j],path[j+1])<pad) return true;
  }
  return false;
}
const dongmun=(x,z)=>blocks.rings.some(r=>pip(x,z,r) || nearLine(x,z,r,blocks.pad,true));
const chilseong=(x,z)=>!dongmun(x,z) && lanes.lines.some(p=>nearLine(x,z,p,lanes.pad));
const seongnam=(x,z)=>youth.retail.some(r=>pip(x,z,r)) || youth.youth.some(p=>nearLine(x,z,p,youth.arcPad));
const districts=[
  [SOKCHO,{label:SOKCHO_NAME}],
  [JUKDO,{label:'죽도시장',roofs:false}],
  [SEOMUN,{label:'서문시장',roofs:false,halls:true,gates:false}],
  [SEONGNAM,{label:'젊음의거리',clip:seongnam}],
  [DONGMUN,{label:'동문시장',halls:true,goods:'jeju',clip:dongmun}],
  [CHILSEONG,{label:'칠성로',goods:'jeju',clip:chilseong}]
];
export const marketNames=Object.freeze([...new Set([...NAMES,LABEL,...districts.map(([,o])=>o.label)])]);

// Only these cells need the additional 3 by 3 chunk road and building view.
const active=new Set(),cells=new Map();
const ARCADE=1,STREET=2,GATE=4;
function mark(left,top,right,bottom,flags,local) {
  for (let tx=Math.floor(left/500);tx<=Math.floor(right/500);tx++)
    for (let tz=Math.floor(top/500);tz<=Math.floor(bottom/500);tz++) {
      const key=tx+','+tz;
      if (manifest.chunks[key]) continue;
      active.add(Math.floor(tx/2)+','+Math.floor(tz/2));
      if (!cells.has(key)) cells.set(key,{flags:0,local:[]});
      const c=cells.get(key);
      c.flags|=flags;
      if (local) c.local.push(local);
    }
}
function radius({x,z,r},flags,local) {
  mark(x-r-60,z-r-60,x+r+60,z+r+60,flags,local);
}
for (const m of circles) radius(m,ARCADE | (ARCADE_STALLS.includes(m.id)?STREET:0));
for (const [site,opt] of districts) {
  const m=makeLocal(deps,base,site,opt).circleOf(manifest.origin);
  radius(m,0,{site,opt,m});
}
for (const {x0,z0,x1,z1} of makeStreets(deps).MK) mark(x0-20,z0-20,x1+20,z1+20,STREET);
for (const [x,z] of MARKET_STREETS.gates) mark(x,z,x,z,STREET);
for (const [x,z] of MARKET_GATES) mark(x,z,x,z,GATE);

export function hasMarketSites(tx,tz) {
  return Number.isSafeInteger(tx) && Number.isSafeInteger(tz) && active.has(tx+','+tz);
}

// facesFromShop only needs these three worker streams. Preserve the exact
// source coordinates and avoid constructing or uploading a GPU geometry.
function shopFaces(shop) {
  if (!shop || shop.attributes) return shop;
  return {attributes:{position:{array:shop.pos},normal:{array:shop.norm},color:{array:shop.col}}};
}

// A name plate is already backed by a physical beam or facade in the solid
// group. Send just the original white text plane to the tile's KSG2 atlas.
// Its world-space front is (sin(yaw), 0, cos(yaw)), width along local X.
function plate(text,{x,y,z,yaw,s}) {
  return {text,x,y,z,yaw,w:s[0],h:s[1]};
}

// Match street-props.near exactly. When two arterial roads share their
// width, gatesOf uses the first one's distance to the end of the lane.
// Grouping the central four chunks first changes the Ulsan east gate.
function marketRoads(x,z,byChunk) {
  const ways=[];
  for (let dz=-1;dz<=1;dz++) for (let dx=-1;dx<=1;dx++)
    ways.push(...(byChunk.get((x+dx)+','+(z+dz))??[]));
  return ways;
}

export function marketSites({tx,tz,heightAt,coll,roads=[],roadsByChunk,shops}) {
  if (!hasMarketSites(tx,tz)) return [];
  // The original generators retain their last placement for diagnostics.
  // Keep that state and every produced label local to one retry.
  const arcade=makeArcades(deps),gates=makeGates(deps),streets=makeStreets(deps);
  const fallback=roadsByChunk ? null : siteRoads(roads);
  const roofs=[],solids=[],labels=[],lamps=[],out=[];
  function roof(it) {roofs.push({...it,col:SHEET});}
  for (let j=0;j<2;j++) for (let i=0;i<2;i++) {
    const x=2*tx+i,z=2*tz+j,key=x+','+z,cell=cells.get(key);
    if (!cell) continue;
    const ways=roadsByChunk ? marketRoads(x,z,roadsByChunk) : roads;
    const ctx={tx:x,tz:z,H:heightAt,roads:ways,rd:fallback??siteRoads(ways),bAt:sitePlacement(x,z,coll),
      coll:coll?.byChunk.get(key)??[],shop:shopFaces(shops?.get(key)),mk:circles};
    if (cell.flags&ARCADE) for (const it of arcade.place(ctx)) {
      if (it.t===0) roof(it);
      else solids.push({...it,col:STEEL});
    }
    if (cell.flags&GATE) for (const it of gates.placeGates(ctx)) {
      if (it.t===1) labels.push(plate(NAMES[it.g],it));
      else solids.push(it);
    }
    if (cell.flags&STREET) for (const it of streets.place({...ctx,arcadeStalls})) {
      if (it.t===1) labels.push(plate(LABEL,it));
      else if (it.t===2) lamps.push({...it,col:LAMP});
      else solids.push(it);
    }
    for (const {site,opt,m} of cell.local) {
      const local=makeLocal(deps,arcade,site,opt);
      for (const it of local.place({...ctx,m})) {
        if (it.t===0) roof(it);
        else if (it.t===2) labels.push(plate(opt.label,it));
        else solids.push(it);
      }
    }
  }
  const ox=tx*1000,oz=tz*1000;
  if (solids.length) out.push({...solidSite('market-stalls',solids,box,ox,oz,()=>[0,0]),labels});
  // The translucent roof and the light heads have distinct visibility and
  // material passes. Keep each in one independent surface per owner tile.
  if (roofs.length) out.push(solidSite('market-roofs',roofs,vault,ox,oz,()=>[13,.5]));
  if (lamps.length) out.push(solidSite('market-lamps',lamps,box,ox,oz,()=>[0,1.2]));
  return out;
}
