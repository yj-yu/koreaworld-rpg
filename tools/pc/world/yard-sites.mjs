// Reuse block-yards' real per-chunk layout, including its school, apartment,
// landmark, green space and track exclusions. The source simulation still
// owns parking, interaction targets and the collision scene.
import * as THREE from 'three';
import * as props from '../../../src/street-props.js';
import { SEOUL_HERO_LANDMARKS,SEOUL_ORIGIN,heroLandmarkExclusion } from '../../../src/districts.js';
import { make as makeYards } from '../../../public/props/block-yards.js';
import { make as makeLots } from '../../../public/props/apt-lots.js';
import { SMALL_PARKS } from '../../../public/props/small-parks-data.js';
import { TERMINALS } from '../../../public/traffic-ext/terminals.js';
import { decodeGates } from '../../../public/traffic-ext/toll-gates/codec.js';
import { readFileSync } from './build-inputs.mjs';
import { sitePlacement,siteRoads,solidSite } from './site-geometry.mjs';
import { yardFittings } from './yard-fittings.mjs';
import { fixedParkObstacles } from './park-clearance.mjs';
import { approachOverlap } from './bridge-paint.mjs';

const lib={THREE,...props},yards=makeYards(lib),cube=new THREE.BoxGeometry(1,1,1);
const path=p=>new URL('../../../public/'+p,import.meta.url);
const data=p=>JSON.parse(readFileSync(path(p)));
const {lon,lat,kx,kz}=SEOUL_ORIGIN;
const exP=yards.EX_POLYS.concat(SEOUL_HERO_LANDMARKS.filter(l=>l.excludeYards)
  .map(l=>heroLandmarkExclusion(l,x=>(x-lon)*kx,z=>(lat-z)*kz).poly).filter(Boolean));
const parks=yards.parksOf(SMALL_PARKS);
function references(manifest,hanok) {
  const O=manifest.origin;
  const xy=(lat,lon)=>[(lon-O.lon)*O.kx,(O.lat-lat)*O.kz];
  const gates=decodeGates(readFileSync(path('data/toll-gates.bin')));
  const ex=[...yards.exOf(['props-ext/ktx-stations.json','data/lot-gates.json','props/rest-areas.json',
    'props-ext/station-halls.json'].map(data)),...yards.plazaEx(O),
    ...yards.siteEx(data('data/landmark-tree-clear.json'),O),
    ...gates.map(g=>[g.x,g.z,Math.max(60,(g.hi-g.lo)/2+10)]),
    ...(hanok??[]).filter(c=>c[3]).map(([lat,lon,r])=>[...xy(lat,lon),r])];
  return {ex,exP,parks,mk:makeLots(lib).circlesOf({manifest}),terms:TERMINALS.map(t=>xy(t.lat,t.lon))};
}

function finish(key,{col,lh}) {
  if(lh) return [0,9];
  // The module supplies linear albedo and uses the same colours throughout
  // the layout. Keep the thin white/yellow striping free of masonry seams.
  const [r,g,b]=col;
  if(r>g && g>b && Math.abs(r-.56**2.2)<1e-5) return [6,0]; // bench slats
  if(Math.abs(r-.20**2.2)<1e-5 && g>r && b<r) return [5,0]; // soil
  if(r>.2 && r<.54 && g>=b) return [1,0]; // kerb or stone
  return [0,0];
}

export function yardOwners(tx,tz,manifest,coll) {
  const owners=[];
  for(let j=0;j<2;j++) for(let i=0;i<2;i++) {
    const x=tx*2+i,z=tz*2+j,key=x+','+z;
    // All groups require local buildings, even detached gatehouses.
    if(!manifest.chunks[key] && coll.byChunk.get(key)?.some(props.isBldg)) owners.push([x,z]);
  }
  return owners;
}

// Collect the exact ground segments used for drawing, before rail.dispose()
// releases the renderer's spatial index. This includes stitched approaches.
export function yardTracks(owners) {
  const segments=new Map();
  function inspect({rail}) {
    for(const [x,z] of owners)
      segments.set(x+','+z,rail.segs(x*500-40,z*500-40,x*500+540,z*500+540));
  }
  return {segments,inspect};
}

export function yardProviders({tx,tz,owners,manifest,hanok,segments,trees,yardTrees,street=[],props=[],lamps,landmarks,inspect,bridgeClearings}) {
  if(!owners.length) return [];
  const approach=approachOverlap(bridgeClearings);
  const refs=references(manifest,hanok),ox=tx*1000,oz=tz*1000,placedStreet=street.slice();
  let fixed;
  return owners.map(([x,z])=>{
    const key=x+','+z,neighbours=new Set();
    for(let j=z-1;j<=z+1;j++) for(let i=x-1;i<=x+1;i++) neighbours.add(i+','+j);
    function build(options) {
      const {heightAt,coverAt,coll,roadsByChunk}=options;
      // Probe the 40 m margin before running the expensive flood fill. If a
      // height tile has yet to arrive, sampleSites retries only this owner.
      const x0=x*500-40,z0=z*500-40;
      for(const u of [x0,x0+579]) for(const v of [z0,z0+579]) coverAt(u,v);
      const roads=[],trunks=[];
      for(const k of neighbours) roads.push(...(roadsByChunk.get(k)??[]));
      for(const {location:[north,east]} of trees) {
        const u=ox+east/100,v=oz-north/100;
        if(u>=x0 && u<x0+580 && v>=z0 && v<z0+580) trunks.push(u,v);
      }
      const ctx={tx:x,tz:z,coll:coll.byChunk.get(key),bAt:sitePlacement(x,z,coll),
        rd:siteRoads(roads),roads,H:heightAt,cover:coverAt,trunks,...refs,
        lots:true,plazas:true,parkLights:true,bare:true,rails:()=>segments.get(key)??[]};
      const placed=yards.place(ctx);
      if(!placed.length) return [];
      const existing=options.existing.filter(({key})=>!key.startsWith('block-yards_') && !key.startsWith('yard-lines_'));
      const view={...options,existing,trees,street:placedStreet,props,lamps,landmarks,approach};
      view.fixedParkObstacles=fixed??=fixedParkObstacles(view);
      const {items,paint,plants,seats,lines}=yardFittings(view,placed,ctx.rd,x+'_'+z);
      const result=items.length?[solidSite('block-yards_'+x+'_'+z,items,cube,ox,oz,finish)]:[];
      if(lines) result.push(lines);
      inspect?.({key,ctx,view,items,paint,plants,seats,lines,records:yards.placeSteps.last});
      street.push(...seats);
      yardTrees.push(...plants);
      return result;
    }
    return [()=>true,build,()=>neighbours];
  });
}
