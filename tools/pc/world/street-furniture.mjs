// Reuse the game's street bake on near chunks outside its authored extent.
// This runs in the existing isolated offline/streaming worker. The colliders,
// the scene and even the transient obstacle list belong to that worker only.
import { Scene } from 'three';
import { createRooftopProps } from '../../../scripts/lib/street-props-place.mjs';
import { roadSurface } from '../../../scripts/lib/prop-surface.mjs';
import { circleIndex } from '../../../src/props/sidewalk-props-placement.js';
import { onShopWall } from '../../../public/app-ext/rooftops.js';
import { toEditor } from '../layout.mjs';
import { existsSync,readFileSync } from './build-inputs.mjs';
import { localAsset,northernTile } from './terrain.mjs';
import { regionalBoulevard } from './boulevard.mjs';
import { tileGround } from './groundcover.mjs';

const file=name=>new URL('../../../public/'+name,import.meta.url);
const {files}=JSON.parse(readFileSync(file('data/rooftop-props-meta.json')));
const roof=new Set([0,1,2,3,19]);
const lifted=new Set([10,11,12,16,20,21,22,23,24,25,26,27]);
const feet=[[0,0],[.4,0],[-.4,0],[0,.4],[0,-.4]];
const occupied={8:.6,9:3,10:1.1,11:.5,16:3.5,20:.7,21:1.1,22:1.5,23:1.2,24:.8,25:1.1,26:.7,27:.5};

// Same visibility decisions as public/app-ext/rooftops.js. Floating
// grates are retired. Newly planted boulevard trees bring their own.
export function visibleFurniture([slot,x,,z],coll) {
  const name=files[slot];
  if(name==='seoul-tree-grate') return false;
  const share=name==='parcel-locker'?.02:name==='seoul-postbox'?.2:1;
  if(share<1 && Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1>share) return false;
  if(name==='commercial-awning' || name==='building-glass-canopy')
    return !onShopWall(coll.byChunk.get(Math.floor(x/500)+','+Math.floor(z/500)),x,z);
  return true;
}

function shelterClearance(tx,tz) {
  // National stop anchors are stored in decimetres in 16 km files.
  // Include neighbouring files at the seam. The live bus system owns
  // the actual platforms, boarding positions, names and schedules.
  const avoid=[],ox=tx*1000,oz=tz*1000;
  for (let i=Math.floor((ox-12)/16000);i<=Math.floor((ox+1012)/16000);i++)
    for(let j=Math.floor((oz-12)/16000);j<=Math.floor((oz+1012)/16000);j++) {
      const path=file('korea/bs_'+i+'_'+j+'.json');
      if(!existsSync(path)) continue;
      for (const [u,v] of JSON.parse(readFileSync(path))) {
        const x=u/10,z=v/10;
        if(x>=ox-12 && x<=ox+1012 && z>=oz-12 && z<=oz+1012) avoid.push({x,z,r:5.5});
      }
    }
  return avoid;
}

function placementView({pages,roads,signs,coll,inside}) {
  const shop={},segments=[];
  for(const {pts,c,w} of roads) if(pts && c<=7)
    for(let i=1;i<pts.length;i++) {
      const [ax,az]=pts[i-1],[bx,bz]=pts[i];
      segments.push({ax,az,bx,bz,c,w});
    }
  const spots=signs.filter(item=>item[6]<=2).flatMap(([f,t,hw])=>[f[0]+f[8]*t,f[1]+f[9]*t,hw]);
  return {committedCount:0,hasTerrainAt:inside,collider:coll,isChunkLoaded:()=>true,
    roadWaysAround:()=>roads,
    roadSegsAround(x,z,r,max=9) {
      const d=(r+60)**2;
      return segments.filter(s=>s.c<=max && ((s.ax-x)**2+(s.az-z)**2<d || (s.bx-x)**2+(s.bz-z)**2<d));
    },
    mats:{shop},root:{
      traverse(cb) {
        for(const p of pages) if(p.shop) cb({material:shop,geometry:{attributes:{position:{array:p.shop}}}});
      },
      children:[{children:[{userData:{spots}}]}]
    }};
}

async function candidates(options,baked) {
  const {manifest,heightAt,coverAt,coll,tx,tz,inside}=options;
  const scene=new Scene(),streamer=placementView(options),rows=[];
  if(globalThis.fetch!==localAsset) throw Error('Street placement requires the isolated local map loader');
  const previous=coll.propObstacles;
  const props=createRooftopProps({scene,manifest,heightAt,coverAt,coll,streamer,isLowSpec:()=>false,cap:1024});
  try {
    await props.readyPromise;
    const meshes=scene.children.filter(m=>m.isInstancedMesh).map(m=>[files.indexOf(m.name),m])
      .filter(([i])=>roof.has(i) || (!baked && i>=4 && i<=27 && (i<=12 || i>=16)))
      .sort(([a],[b])=>a-b);
    if(meshes.length!==(baked?5:25)) throw Error('Incomplete source street model set: '+meshes.length);
    // The same half-open 250 m ownership cells as bake-street-props.
    // All roofs on a pre-baked tile fit the original 850 m radius.
    const step=baked ? 1000 : 250;
    for(let x0=tx*1000;x0<(tx+1)*1000;x0+=step)
      for(let z0=tz*1000;z0<(tz+1)*1000;z0+=step) {
        streamer.committedCount++;
        props.update(1,{x:x0+step/2,z:z0+step/2},'day');
        coll.propObstacles=previous;
        for(const [slot,mesh] of meshes) {
          const a=mesh.instanceMatrix.array;
          for(let i=0;i<mesh.count*16;i+=16) {
            const x=a[i+12],z=a[i+14];
            if(x<x0 || x>=x0+step || z<z0 || z>=z0+step || !inside(x,z)) continue;
            rows.push([slot,x,a[i+13],z,Math.atan2(a[i+8],a[i]),Math.hypot(a[i],a[i+2]),
              a[i+5],Math.hypot(a[i+8],a[i+10])]);
          }
        }
      }
  } finally {
    props.dispose();
    coll.propObstacles=previous;
  }
  return rows;
}

export async function streetFurniture(options) {
  const {tx,tz,roads,pages,lamps,coll,heightAt,coverAt}=options;
  const path=file('chunks/bake_'+tx+'_'+tz+'.json'),baked=existsSync(path);
  const source=baked ? JSON.parse(readFileSync(path)) : [];
  const props=toEditor(source,tx,tz).instances.filter(({row})=>visibleFurniture(source[row],coll));
  if(northernTile(tx,tz) || !pages) return {props,street:[],cover:[]};
  const shelters=shelterClearance(tx,tz);
  if(!roads.length && !coll.byChunk.size)
    return {props,street:[],...tileGround({...options,avoid:shelters})};
  const raw=(await candidates(options,baked)).filter(row=>visibleFurniture(row,coll));
  const avoid=baked ? [] : shelters;
  for(const {location:[n,e]} of lamps) avoid.push({x:tx*1000+e/100,z:tz*1000-n/100,r:.6});
  const index=circleIndex(avoid),rows=[];
  const anchors=raw.filter(([s])=>lifted.has(s)).map(([,x,,z])=>[x,z]);
  const surf=roadSurface(anchors,.5);
  if(anchors.length) for(const p of pages) surf.add(p.road);
  for(const row of raw) {
    const [slot,x,,z]=row;
    if(!roof.has(slot)) {
      if(coverAt(x,z)===3) continue;
      const r=occupied[slot];
      if(r) {
        const y=heightAt(x,z);
        if(index.hits(x,z,r) || coll.inTrafficLane(x,z,y) || coll.kindAt(x,z,false,y)===1) continue;
        if(lifted.has(slot)) {
          const floor=Math.max(...feet.map(([a,b])=>surf.at(x+a,z+b)??heightAt(x+a,z+b)));
          if(Math.abs(floor-y)>1) continue;
          row[2]=floor;
        }
        avoid.push({x,z,r});
        index.add(x,z,r);
      }
    }
    rows.push(row);
  }
  const street=toEditor(rows,tx,tz).instances.map(({row,...instance})=>instance);
  if(!baked) {
    const planted=await regionalBoulevard({...options,avoid});
    options.trees.push(...planted.trees);
    street.push(...planted.grates);
  }
  const clear=baked ? [...shelters,...avoid] : avoid;
  for(const {row} of props) {
    const [slot,x,,z]=source[row],r=occupied[slot];
    if(r) clear.push({x,z,r});
  }
  return {street,props,...tileGround({...options,avoid:clear})};
}
