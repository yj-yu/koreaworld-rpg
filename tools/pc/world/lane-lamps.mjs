// The original game estimates post positions on regional lanes, paved
// squares and park paths. No surveyed lamp positions, second collider or
// duplicate light planes. The head of each original three-box fixture
// supplies the only possible native light.
import {BoxGeometry} from 'three';
import * as street from '../../../src/street-props.js';
import {SEOUL_HERO_LANDMARKS,heroLandmarkExclusion} from '../../../src/districts.js';
import {make as makeLanes,GAP} from '../../../public/props/downtown-lamps.js';
import {make as makeOpen} from '../../../public/props/open-lamps.js';
import {make as makeLots} from '../../../public/props/apt-lots.js';
import {SMALL_PARKS} from '../../../public/props/small-parks-data.js';
import {decodeGates} from '../../../public/traffic-ext/toll-gates/codec.js';
import {readFileSync,existsSync} from './build-inputs.mjs';
import {siteRoads,solidSite} from './site-geometry.mjs';
import {clearance} from './park-clearance.mjs';
import {approachOverlap} from './bridge-paint.mjs';

const lanes=makeLanes(street),open=makeOpen(street),unit=new BoxGeometry();
const file=name=>new URL('../../../public/'+name,import.meta.url);
const data=name=>JSON.parse(readFileSync(file(name)));
const inputs=new WeakMap();
export const laneLampLimit=256;
// KWR retains exact float tags. Every value still selects the existing
// 9 * NightAmount warm LED, including in a half precision UV stream.
export const laneLampTag=Object.freeze({town:9+1/1024,plaza:9+2/1024,path:9+3/1024,vil:9+4/1024,park:9+5/1024});

// Mirror open-lamps.js's KTX track loader, including the all-circles
// fallback if the source has no complete railway data. No runtime fetch.
function stationTracks(ktx) {
  const stations=ktx.s.map(q=>[q[1],q[2]]),out=[];
  const keys=new Set(stations.map(([x,z])=>Math.floor(x/16000)+'_'+Math.floor(z/16000)));
  for(const k of keys) {
    const path='korea/rw_'+k+'.json';
    if(!existsSync(file(path))) return null;
    for(const [,a] of data(path).t??[]) {
      let x=0,z=0;
      for(let i=0;i+2<a.length;i+=3) {
        const u=x,v=z;x+=a[i];z+=a[i+1];
        if(i && stations.some(([cx,cz])=>Math.hypot(x/10-cx,z/10-cz)<800)) out.push([u/10,v/10,x/10,z/10]);
      }
    }
  }
  return out;
}

function references(manifest) {
  if(inputs.has(manifest)) return inputs.get(manifest);
  const O=manifest.origin,ktx=data('props-ext/ktx-stations.json');
  const gates=decodeGates(readFileSync(file('data/toll-gates.bin')));
  const ex=open.exOf([ktx,data('data/lot-gates.json'),data('props/rest-areas.json')]);
  for(const g of gates) ex.push([g.x,g.z,Math.max(60,(g.hi-g.lo)/2+10)]);
  const parks=data('props/park-walks.json');
  const refs={O,ex,spots:lanes.spotsOf(O),rails:stationTracks(ktx),
    garden:open.gardenOf([parks,data('props/garden-walks.json')]),
    lit:open.litOf(['props/river-parks.json','traffic-ext/bike-paths.json','props/seafronts.json','props/promenades.json'].map(data)),
    mk:makeLots(street).circlesOf({manifest}),parks:open.parksOf(SMALL_PARKS),
    yardExclusions:SEOUL_HERO_LANDMARKS.filter(l=>l.excludeYards)
      .map(l=>heroLandmarkExclusion(l,x=>(x-O.lon)*O.kx,z=>(O.lat-z)*O.kz).poly).filter(Boolean)};
  inputs.set(manifest,refs);
  return refs;
}

function near(x,z) {
  const keys=[];
  for(let j=z-1;j<=z+1;j++) for(let i=x-1;i<=x+1;i++) keys.push(i+','+j);
  return keys;
}
// Preserve the source's traversal order and its coll target. In particular,
// a nearby road is not permission to light a chunk with no fitted owners.
function context(refs,ctx,x,z) {
  const roads=[],blds=[];
  for(const k of near(x,z)) {
    roads.push(...ctx.roadsByChunk.get(k)??[]);
    for(const b of ctx.coll.byChunk.get(k)??[]) if(!b.bx && !b.tank && !b.ledge) blds.push(...ctx.coll.quads(b));
  }
  return {...refs,tx:x,tz:z,blds,roads,rd:siteRoads(roads),coll:ctx.coll.byChunk.get(x+','+z),
    bAt:street.gridIndex(blds,b=>[b.x0-.4,b.z0-.4,b.x1+.4,b.z1+.4]),H:ctx.heightAt,cover:ctx.coverAt};
}

function occupiedLights(ctx,lights) {
  const ox=ctx.tx*1000,oz=ctx.tz*1000;
  const heads=lights.map(([n,e,u])=>[ox+e*.01,oz-n*.01,u*.01,5]);
  for(const {part:{pos,siteTags:t}} of ctx.existing) {
    if(!t || pos.length%72) continue;
    for(let i=0;i<t.length;i+=48) {
      if(t[i]!==32 || ![1.4,8,9].some(v=>Math.abs(t[i+1]-v)<.01)) continue;
      const p=i*1.5;
      heads.push([ox+(pos[p]+pos[p+18])*.5,oz+(pos[p+2]+pos[p+20])*.5,(pos[p+1]+pos[p+19])*.5,7]);
    }
  }
  return it=>heads.some(([x,z,y,r])=>Math.abs(y-it.y)<5 && (x-it.x)**2+(z-it.z)**2<r*r);
}

// Bound one opaque draw. In an exceptionally dense shopping area take
// one pass over the occupied 64 m squares before returning for seconds.
function limit(rows,ox,oz) {
  if(rows.length<=laneLampLimit) return rows;
  const cells=new Map(),out=[];
  for(const group of rows) {
    const {x,z}=group[0],k=Math.floor((x-ox)/64)+16*Math.floor((z-oz)/64);
    if(!cells.has(k)) cells.set(k,[]);
    cells.get(k).push(group);
  }
  for(let i=0;out.length<laneLampLimit;i++) for(const group of cells.values()) {
    if(group[i]) out.push(group[i]);
    if(out.length===laneLampLimit) break;
  }
  return out;
}

export function laneLampProvider(options) {
  const {tx,tz,manifest,coll,trees=[],yardTrees=[],parkTrees=[],parkSeats=[],street=[],props=[],lamps=[],lights=[],
    landmarks=[],bridgeClearings,inspect}=options;
  const ox=tx*1000,oz=tz*1000,owners=[],ring=new Set();
  for(let z=tz*2;z<tz*2+2;z++) for(let x=tx*2;x<tx*2+2;x++) {
    const key=x+','+z;
    if(!manifest.chunks || manifest.chunks[key] || !coll.byChunk.get(key)?.length) continue;
    owners.push([x,z]);
    for(const k of near(x,z)) ring.add(k);
  }
  function build(ctx) {
    // Resolve MissingSurface before the expensive original 2 m flood.
    for(const [x,z] of owners) for(const i of [-40,540]) for(const j of [-40,540]) ctx.coverAt(x*500+i,z*500+j);
    const refs=references(manifest),town=[],wide=[],queries=[];
    for(const [x,z] of owners) {
      const q=context(refs,ctx,x,z);
      const old=lanes.place(q),extra=open.place(q);
      for(const parts of [old,extra]) for(let i=0;i<parts.length;i+=3) {
        if(!parts[i+2]?.lh || parts[i].lh || parts[i+1].lh) throw Error('Unknown regional lamp kit');
        (parts===old?town:wide).push([parts.slice(i,i+3),q.rd]);
      }
      if(inspect) queries.push({q,old,extra});
    }
    const rows=[];
    if(town.length || wide.length) {
      const {accept}=clearance({...ctx,lamps,landmarks,props,trees:[...trees,...yardTrees,...parkTrees],street:[...street,...parkSeats]});
      const blocked=occupiedLights(ctx,lights),approach=approachOverlap(bridgeClearings);
      // Reserve half the source lane gap on each side of an independent
      // tile. Never snap a post to the boundary or create a second owner.
      for(const [parts,rd] of [...town,...wide]) {
        const [post,,head]=parts,{x,z}=post,gap=head.k?16:GAP;
        if(Math.min(x-ox,z-oz,ox+1000-x,oz+1000-z)<gap*.5 || blocked(head) || (approach && parts.some(approach))) continue;
        if(rows.some(([p])=>(p.x-x)**2+(p.z-z)**2<gap*gap)) continue;
        if(ctx.coverAt(head.x,head.z)===3 || ctx.coll.hits({x,z},.75) ||
           ctx.coll.hits(head,.26) || !accept('lamp',parts,rd)) continue;
        rows.push(parts);
      }
    }
    const selected=limit(rows,ox,oz);
    inspect?.({queries,selected,accepted:rows.length,ctx});
    if(!selected.length) return [];
    return [solidSite('lane-lamps',selected.flat(),unit,ox,oz,(_,it)=>[0,it.lh?laneLampTag[it.k??'town']:0])];
  }
  return [()=>owners.length>0,build,()=>ring];
}
