// Static rail sites, generated only in kilometre cells touched by source
// tracks, station geometry or original railway facilities. This module
// reads terrain and roads. It never creates obstacles or changes a train.
import { CHUNK_SIZE as chunk,TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { ChunkCollider,createRoadQueries,createDeckSampler,decodeSurfaceTile,pickY,sampleTri } from '../../../src/streamer.js';
import { cgcFloorAt } from '../../../src/cheonggyecheon.js';
import { DEPOT_SHEDS,ROUND,YARD_AT } from '../../../public/props-ext/depot-sheds.js';
import { validTile } from './terrain.mjs';
import { railRange,readRails } from './rail-source.mjs';
import { railGeometry } from './rail-geometry.mjs';

const floor=Math.floor;
function survey(sources,paths,tx,tz) {
  const x0=tx*size,z0=tz*size,x1=x0+size,z1=z0+size;
  const near=(x,z,r)=>x>=x0-r&&x<=x1+r&&z>=z0-r&&z<=z1+r;
  const owners=new Set(),surfaces=new Set();
  function request(x,z,d,step,list) {
    for(let a=floor((x-d)/step);a<=floor((x+d)/step);a++)
      for(let b=floor((z-d)/step);b<=floor((z+d)/step);b++) list.add(a+','+b);
  }
  // The web source can bridge station gaps up to 450 metres long. A
  // station roof can span two platform strips and sheds have overhangs.
  let active=DEPOT_SHEDS.some(d=>near(...d.o,Math.hypot(d.l,d.w)+20)) ||
    near(ROUND.x,ROUND.z,ROUND.r+20) || near(...YARD_AT,500);
  for(const [i,data] of sources.entries()) {
    const seoul=paths[i].startsWith('rail/'),north=paths[i].startsWith('north/');
    const rows=k=>seoul?Object.values(data[k]??{}).flat():(data[k]??[]);
    for(const [type,line] of rows('t')) {
      let x=0,z=0,s=0;
      for(let j=0;j<line.length;j+=3) {
        x+=line[j];z+=line[j+1];s+=line[j+2];
        const a=x/10,b=z/10;
        if(!near(a,b,1900)) continue;
        if(near(a,b,250)) active=true;
        // 30 m for the original road queries, plus room for the rail
        // section, source point spacing and the offset of a post.
        if(near(a,b,60) && (seoul || (s&3)===1 || (s&3)===2 || north && type===1))
          request(a,b,60,chunk,owners);
        request(a,b,16,size,surfaces);
      }
    }
    for(const k of ['p','h']) for(const [outline] of rows(k)) {
      for(let j=0;j<outline.length;j+=2) {
        const u=outline[j]/10,v=outline[j+1]/10;
        if(near(u,v,50)) active=true;
        if(k!=='p') continue;
        const q=(j+2)%outline.length,a=outline[q]/10,b=outline[q+1]/10;
        const steps=Math.ceil(Math.hypot(a-u,b-v)/40);
        for(let t=0;t<steps;t++) {
          const x=u+(a-u)*t/steps,z=v+(b-v)*t/steps;
          if(near(x,z,60)) request(x,z,60,chunk,owners);
        }
      }
    }
    if(!active) active=rows('m').some(([x,z])=>near(x,z,5));
  }
  return {active,owners,surfaces};
}

async function inspectEdges({tx,tz,nearby,send,map},owners,loaded,extra,stats) {
  for(const key of owners) {
    const [a,b]=key.split(',').map(Number),u=floor(a/2),v=floor(b/2);
    if(u===tx&&v===tz || !validTile(u,v)) continue;
    let part=nearby?.get(key);
    if(!part && send) {
      if(!await map.neighbour(a,b)) continue;
      part=await send({id:1,...await map.cell(a,b,'near')},'built');
      stats.built++;
    }
    if(!part) continue;
    stats.adjacent++;
    extra.setChunk(key,part.coll,part.bounds);
    if(part.road) extra.setRoad(key,part.road,part.roadSegs,part.roadCells);
    if(part.roadSegs?.length) loaded.set(key,{tx:a,tz:b,lod:'near',rs:part.roadSegs});
  }
}

export async function railSites(options) {
  const {tx,tz,map,coll,roadsByChunk,utc,inspect}=options;
  if(!validTile(tx,tz)) throw Error('Rail site outside atlas');
  await map.prepare(tx,tz);
  const north=map.korea.north;
  if(!railRange(tx,tz,north)) return [];
  const loaded=new Map(),grids=new Map(),missed=new Set();
  for(const [key,rs] of roadsByChunk??[]) {
    const [a,b]=key.split(',').map(Number);
    loaded.set(key,{tx:a,tz:b,lod:'near',rs});
  }
  const extra=new ChunkCollider(),stats={adjacent:0,built:0,retries:0};
  const collider={
    // The original bank layer installs its blocks on show and releases
    // them on rebuild or disposal. Keep that ownership local to the bake.
    addExtra:(list,fixedXZ)=>extra.addExtra(list,fixedXZ),
    removeExtra:list=>extra.removeExtra(list),
    hits:(...args)=>!!coll?.hits(...args)||extra.hits(...args),
    roadAt:(x,z,y,ref)=>pickY(coll?.roadAt(x,z,y,ref)??-Infinity,extra.roadAt(x,z,y,ref),ref)
  };
  const streamer={collider,...createRoadQueries(loaded)},deck=createDeckSampler(loaded,()=>0);
  async function load(key) {
    if(grids.has(key)) return;
    const [a,b]=key.split(',').map(Number);
    if(!validTile(a,b)) return;
    await map.prepare(a,b);
    const grid=decodeSurfaceTile(await map.ground(a,b));
    if(grid.tx!==a || grid.tz!==b) throw Error('Mismatched rail elevation tile');
    grids.set(key,grid);
  }
  function gridAt(x,z) {
    const a=floor(x/size),b=floor(z/size),key=a+','+b,g=grids.get(key);
    if(!g && validTile(a,b)) missed.add(key);
    return g;
  }
  function heightAt(x,z) {
    const g=gridAt(x,z);
    return cgcFloorAt(x,z)??map.korea.north?.deck?.(x,z)??
      (g?sampleTri(g.heights,g.n,g.n,g.x0,g.z0,g.cell,x,z,g.cover):map.korea.macroHeightAt(x,z));
  }
  function coverAt(x,z) {
    if(map.korea.north?.deck?.(x,z)!=null) return 0;
    const g=gridAt(x,z);
    return g?g.cover[Math.round((z-g.z0)/g.cell)*g.n+Math.round((x-g.x0)/g.cell)]
      :map.korea.macroCoverAt(x,z);
  }
  function surfaceAt(x,z,y=Infinity,step=2.8) {
    const land=heightAt(x,z),road=pickY(land,collider.roadAt(x,z,y+step,y),y);
    return Math.max(land,pickY(road,deck(x,z,y,step),y));
  }
  async function prepare(sources,paths) {
    if(stats.retries) return true;
    const {active,owners,surfaces}=survey(sources,paths,tx,tz);
    if(!active) return false;
    await inspectEdges(options,owners,loaded,extra,stats);
    surfaces.add(tx+','+tz);
    for(const key of surfaces) await load(key);
    return true;
  }
  function visit(source) {
    // A tunnel mouth, offset pier or long approach can reach beyond the
    // initial survey. Never emit a local mesh made with provisional heights.
    if(missed.size) return null;
    stats.terrain=grids.size;
    const banks=[];
    if(source.scene.userData.offline.platforms?.length) {
      for(let a=tx*2-1;a<=tx*2+2;a++) for(let b=tz*2-1;b<=tz*2+2;b++) {
        const road=coll?.hasRoad(a,b)??extra.hasRoad(a,b);
        if(road) banks.push(road);
      }
    }
    const parts=railGeometry(source.scene,tx,tz,utc,stats,banks);
    inspect?.({...source,heightAt,coverAt,surfaceAt,streamer,parts,stats,banks});
    return parts;
  }
  while(true) {
    const result=await readRails({tx,tz,north,streamer,heightAt,coverAt,surfaceAt,prepare,visit});
    if(result) return result;
    if(++stats.retries>4) throw Error('Rail terrain probes did not converge');
    for(const key of missed) await load(key);
    missed.clear();
  }
}
