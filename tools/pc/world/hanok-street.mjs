// The source mesh covers both Taejo-ro and Eunhaeng-ro. Run its generator
// once in their common terrain tile, within the isolated PC map worker.
import * as THREE from 'three';
import { ChunkCollider } from '../../../src/streamer.js';
import { CS, run } from '../../../src/street-props.js';
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { createJeonju, dry, MID, TILES } from '../../../public/props-ext/jeonju-streets.js';

export const hasHanokStreet=(tx,tz)=>tx===Math.floor(MID[0]/size) && tz===Math.floor(MID[1]/size);

function build(coll,roads,heightAt) {
  // Copy the four source lists into a private query index. The street
  // generator collects all segments before probing the two polylines.
  const local=new ChunkCollider(),ways=new Map();
  for (const [x,z] of TILES) {
    const key=x+','+z,road=coll.hasRoad(x,z);
    if (!road) return;
    local.setRoad(key,road);
    local.setChunk(key,coll.byChunk.get(key)?.map(b=>({...b})));
    ways.set(key,[]);
  }
  const overhang=ways.values().next().value;
  for (const r of roads) if (r.pts?.length) {
    const [x,z]=r.pts[0];
    (ways.get(Math.floor(x/CS)+','+Math.floor(z/CS))??overhang).push(r);
  }
  const game={heightAt,streamer:{
    isChunkLoaded:(x,z)=>ways.has(x+','+z),roadsOfChunk:(x,z)=>ways.get(x+','+z),
    collider:{byChunk:local.byChunk,hasRoad:local.hasRoad.bind(local),
      roadAt:local.roadAt.bind(local),hits:local.hits.bind(local)},
  }};
  // Only build() reads the game binding. Cancel the browser's proximity
  // poll before stepping the synchronous generator. It never enters the
  // scene, starts a timer callback, fetches models or installs solids.
  const prior=Object.getOwnPropertyDescriptor(globalThis,'__game');
  Object.defineProperty(globalThis,'__game',prior && !prior.configurable
    ? {value:game} : {value:game,configurable:true});
  try {
    const layer=createJeonju({THREE},new THREE.Scene());
    const job=layer.build();
    layer.dispose();
    return run(job)?.geo;
  } finally {
    if (prior) Object.defineProperty(globalThis,'__game',prior);
    else delete globalThis.__game;
  }
}

// Clip a convex polygon on the source shader's interpolated values. This
// keeps carriageway gaps open even in the native opaque depth pass.
function clip(poly,distance) {
  const kept=[];
  let a=poly.at(-1),da=distance(a);
  for (const b of poly) {
    const db=distance(b);
    if (da*db<0) {
      const t=da/(da-db);
      kept.push(a.map((v,i)=>v+(b[i]-v)*t));
    }
    if (db>=0) kept.push(b);
    a=b;
    da=db;
  }
  return kept;
}

function convert(geo,ox,oz,winter) {
  const {position:p,normal:n,color:c,uv:u,aG:g}=geo.attributes;
  const pos=[],norm=[],col=[],uv=[],finish=[],idx=[],points=[];
  const point=i=>points[i]??=[p.getX(i)-ox,p.getY(i),p.getZ(i)-oz,n.getX(i),n.getY(i),n.getZ(i),
    c.getX(i),c.getY(i),c.getZ(i),u.getX(i),u.getY(i),g.getY(i)/1000,g.getZ(i)/1000,g.getW(i)/1000];
  function vertex(v,kind) {
    if (v.index!==undefined) return v.index;
    v.index=pos.length/3;
    pos.push(v[0],v[1],v[2]);
    norm.push(v[3],v[4],v[5]);
    col.push(v[6],v[7],v[8]);
    uv.push(v[9],v[10]);
    // The source rounds both edge distances to the nearest millimetre.
    const edge=kind===10?Math.max(0,Math.min(v[10]+v[11],v[12]-v[10])):0;
    finish.push(kind,kind===11?+winter:edge);
    return v.index;
  }
  function emit(poly,kind) {
    const a=poly[0];
    for (let j=1;j+1<poly.length;j++) {
      const b=poly[j],c=poly[j+1];
      // The source's clipped shrubs share coincident pole corners.
      const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
      if (ux*vy===uy*vx && ux*vz===uz*vx && uy*vz===uz*vy) continue;
      idx.push(vertex(a,kind),vertex(b,kind),vertex(c,kind));
    }
  }
  const ids=geo.index.array;
  for (let j=0;j<ids.length;j+=3) {
    const source=g.getX(ids[j])/1000;
    const tri=[point(ids[j]),point(ids[j+1]),point(ids[j+2])];
    if (source!==0) {
      emit(tri,source===6?11:source===5?12:0);
      continue;
    }
    const poly=clip(tri,v=>v[13]);
    if (poly.length<3) continue;
    // min(d+left,right-d) is linear on either side of this break.
    const side=v=>2*v[10]+v[11]-v[12];
    if (poly.some(v=>side(v)<0) && poly.some(v=>side(v)>0)) {
      emit(clip(poly,side),10);
      emit(clip(poly,v=>-side(v)),10);
    } else emit(poly,10);
  }
  return {pos:Float32Array.from(pos),norm:Float32Array.from(norm),col:Float32Array.from(col),
    uv:Float32Array.from(uv),idx:Uint32Array.from(idx),finish:Float32Array.from(finish)};
}

export function hanokStreet({tx,tz,coll,roads,heightAt,utc}) {
  if (!hasHanokStreet(tx,tz) || !coll || !roads) return [];
  const geo=build(coll,roads,heightAt);
  if (!geo) return [];
  try {
    const month=new Date((Number.isSafeInteger(utc)?utc:Date.now())+9*36e5).getUTCMonth()+1;
    const part=convert(geo,tx*size,tz*size,dry(month));
    return part.idx.length?[{key:'jeonju-streets',part}]:[];
  } finally {geo.dispose();}
}
