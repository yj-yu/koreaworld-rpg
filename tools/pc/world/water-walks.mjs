// Regional waterway lines can stamp a river wider than its drawn banks.
// Ordinary unbridged footways still run 6.5 cm above those exact terrain
// triangles. Dress only their submerged surroundings. Never change a path
// anchor, street collision, road height, terrain, flood or gameplay rule.
import { decodeChunk } from '../../../src/chunk-format.js';
import { decodeSurfaceTile,sampleTri } from '../../../src/streamer.js';
import { gridIndex,isBldg,pip,segD } from '../../../src/street-props.js';
import { onTrack } from '../../../src/track-index.js';
import { SKYWALKS } from '../../../public/props/skywalks-data.js';
import { waterSources } from './water-sources.mjs';
import { finishWalk } from './water-fittings.mjs';
import { bridgePaint } from './bridge-paint.mjs';
import { roadEdges } from './road-edges.mjs';

const width=2.6,half=width*.5,offset=.065,grids=new WeakMap();
const ordinary=r=>r.c===7 && !r.f && !r.bridge && !r.ys && Math.abs(r.w-width)<.001;
function ground(buffer) {
  const source=waterSources(buffer);
  if(!source) return;
  if(!grids.has(buffer)) grids.set(buffer,{...decodeSurfaceTile(buffer),...source});
  return grids.get(buffer);
}
function waterway(g,x,z) {
  for(const p of g.polygons) {
    if(x<p.x0 || x>p.x1 || z<p.z0 || z>p.z1) continue;
    if(p.o.some(r=>pip(x,z,r.pts)) && !p.h.some(r=>pip(x,z,r.pts))) return false;
  }
  // One 10 m neighbour on each side of a canal or river stamp. Include
  // the half cell of rounding at either end. Test the original polyline.
  const reach=2.2*g.cell;
  for(const line of g.lines) {
    if(x<line.x0-reach || x>line.x1+reach || z<line.z0-reach || z>line.z1+reach) continue;
    const p=line.pts;
    for(let j=2;j<p.length;j+=2)
      if(segD(x,z,p[j-2],p[j-1],p[j],p[j+1])<=reach) return true;
  }
  return false;
}

function sample(surfaces,x,z) {
  const g=surfaces.get(Math.floor(x/1000)+','+Math.floor(z/1000));
  if(!g) return;
  const {x0,z0,n,cell,heights,cover}=g;
  if(cover[Math.round((x-x0)/cell)+Math.round((z-z0)/cell)*n]!==3 || !waterway(g,x,z)) return;
  // At low elevations the renderer can lower water independently of
  // collision (whOf). Leave that cell alone, including coastal margins.
  const i=Math.floor((x-x0)/cell)+Math.floor((z-z0)/cell)*n;
  for(const q of [i,i+1,i+n,i+n+1]) if(cover[q]===3 && heights[q]<5.8) return;
  return sampleTri(heights,n,n,x0,z0,cell,x,z,cover);
}

// A straight edge can cross a height discontinuity in slope between two
// DEM vertices. Its lower rim follows the same triangulation as sampleTri,
// including either diagonal of a shore cell. There is no change to the top.
function profile(p,a,b,levels,surfaces) {
  const x=p[3*a],z=p[3*a+2],y=p[3*a+1];
  const dx=p[3*b]-x,dz=p[3*b+2]-z,dy=p[3*b+1]-y;
  const {cell}=surfaces.get(Math.floor(x/1000)+','+Math.floor(z/1000));
  const cuts=new Set(),tol=.0006/Math.hypot(dx,dz);
  for(const [start,d] of [[x,dx],[z,dz],[x+z,dx+dz],[x-z,dx-dz]]) {
    const lo=Math.min(start,start+d),hi=Math.max(start,start+d);
    for(let v=(Math.floor(lo/cell)+1)*cell;v<hi;v+=cell) cuts.add((v-start)/d);
  }
  const knots=[[0,levels.get(a)]];
  for(const k of [...cuts].sort((a,b)=>a-b)) {
    if(k-knots.at(-1)[0]<tol || k>1-tol) continue;
    const gap=y+k*dy-sample(surfaces,x+k*dx,z+k*dz);
    if(!(gap>.01 && gap<.21)) return;
    knots.push([k,gap]);
  }
  knots.push([1,levels.get(b)]);
  // Discard only collinear grid cuts. Keep sub-millimetre clearance even
  // after casting the tile-local vertices to float.
  for(let i=knots.length-2;i>0;i--) {
    const [s,h]=knots[i-1],[k,y]=knots[i],[t,g]=knots[i+1];
    if(Math.abs(y-h-(g-h)*(k-s)/(t-s))<.0001) knots.splice(i,1);
  }
  return knots;
}

function exclusions(job,chunk) {
  const roads=[],solids=chunk.coll.filter(isBldg);
  const add=(x,z,u,v,w,allowed)=>roads.push({x,z,u,v,r:w*.5+(allowed ? .2 : 1.8),allowed});
  for(const r of chunk.roadSegs) {
    const allowed=ordinary(r);
    for(let i=1;i<r.pts.length;i++) {
      const [x,z]=r.pts[i-1],[u,v]=r.pts[i];
      add(x,z,u,v,r.w,allowed);
    }
  }
  // Only the eight neighbour buffers already needed by the near road
  // generator. Do not re-request tiles, launch another worker or extend
  // the cache footprint. Respect a bridge owned across the seam.
  for(const bytes of job.nbBufs??[]) {
    const adjacent=decodeChunk(bytes);
    for(const {c,flags,w,pts:p} of adjacent.roads) {
      if(c===7 && !flags && Math.abs(w-width)<.001) continue;
      for(let i=2;i<p.length;i+=2) add(p[i-2],p[i-1],p[i],p[i+1],w,false);
    }
    for(const {pts} of adjacent.buildings) {
      let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
      for(let i=0;i<pts.length;i+=2) {
        x0=Math.min(x0,pts[i]);x1=Math.max(x1,pts[i]);
        z0=Math.min(z0,pts[i+1]);z1=Math.max(z1,pts[i+1]);
      }
      solids.push({x0,x1,z0,z1,pts});
    }
  }
  const at=gridIndex(roads,({x,z,u,v,r})=>[Math.min(x,u)-r,Math.min(z,v)-r,Math.max(x,u)+r,Math.max(z,v)+r]);
  const huts=gridIndex(solids,c=>[c.x0,c.z0,c.x1,c.z1]);
  return (x,z)=>{
    let path=false;
    for(const r of at(x,z)) if(segD(x,z,r.x,r.z,r.u,r.v)<=r.r) {
      if(!r.allowed) return true;
      path=true;
    }
    return !path || huts(x,z).some(c=>pip(x,z,c.pts)) ||
      (chunk.road.tracks && onTrack(chunk.road.tracks,x,z,.4)) || SKYWALKS.some(([,p])=>pip(x,z,p));
  };
}

// A finish change through the diagonal of a ribbon quad looks like
// a triangular tear. A panel can contain several triangles after road
// clipping. Join them along original diagonals, and leave the full
// panel plain if one of its triangles is on land.
function completePanels(idx,uv,tops) {
  const span=uv.length/2,panels=new Map(),diagonals=new Map();
  const diagonal=(a,b)=>Math.abs(uv[2*a]-uv[2*b])>.001 &&
    Math.abs(uv[2*a+1]-uv[2*b+1])>.001 ? Math.min(a,b)*span+Math.max(a,b) : -1;
  for(const i of tops) {
    const panel=[i];
    panels.set(i,panel);
    for(let j=0;j<3;j++) {
      const k=diagonal(idx[i+j],idx[i+(j+1)%3]);
      if(k<0) continue;
      if(!diagonals.has(k)) diagonals.set(k,i);
      else {
        const other=panels.get(diagonals.get(k));
        if(other!==panel) for(const row of other) { panels.set(row,panel);panel.push(row); }
      }
    }
  }
  const dry=new Set();
  for(let i=0;i<idx.length;i+=3) {
    if(panels.has(i)) continue;
    for(let j=0;j<3;j++) {
      const k=diagonal(idx[i+j],idx[i+(j+1)%3]);
      if(k>=0 && diagonals.has(k)) dry.add(panels.get(diagonals.get(k)));
    }
  }
  return tops.filter(i=>!dry.has(panels.get(i)));
}

// Applying the final surface after cutPaint means no alternate road
// clipping path. The original index sequence identifies each triangle.
export function waterWalks(job,chunk,stats) {
  if(job.lod!=='near' || !job.demBuf || !chunk.road?.detail || !chunk.roadSegs?.some(ordinary)) return;
  const surfaces=new Map();
  for(const buf of [job.demBuf,...job.extraDemBufs??[]]) {
    const g=ground(buf);
    if(g) surfaces.set(g.tx+','+g.tz,g);
  }
  if(!surfaces.size) return;
  return (part,local)=>{
    const {idx,pos:p,detail:d,uv}=part;
    const tops=[],levels=new Map();
    let blocked;
    function level(j) {
      if(!levels.has(j)) {
        const h=sample(surfaces,p[3*j],p[3*j+2]);
        const gap=p[3*j+1]-h;
        levels.set(j,Math.abs(gap-offset)<.045?gap:0);
      }
      return levels.get(j);
    }
    const near=j=>Math.abs(d[j]-.052)<.00001 && Math.abs(uv[2*j])<=.261;
    for(let i=0;i<idx.length;i+=3) {
      const a=idx[i],b=idx[i+1],c=idx[i+2];
      if(!near(a) || !near(b) || !near(c) || !level(a) || !level(b) || !level(c)) continue;
      const mean=k=>(p[3*a+k]+p[3*b+k]+p[3*c+k])/3;
      const x=mean(0),z=mean(2),gap=mean(1)-sample(surfaces,x,z);
      if(!(gap>.015 && gap<.21)) continue;
      blocked??=exclusions(job,chunk);
      if(blocked(x,z) || blocked(p[3*a],p[3*a+2]) || blocked(p[3*b],p[3*b+2]) ||
         blocked(p[3*c],p[3*c+2])) continue;
      const wet=(i,j)=>{
        const u=(p[3*i]+p[3*j])*.5,v=(p[3*i+2]+p[3*j+2])*.5;
        const gap=(p[3*i+1]+p[3*j+1])*.5-sample(surfaces,u,v);
        return gap>.01 && gap<.21 && !blocked(u,v);
      };
      if(!wet(a,b) || !wet(b,c) || !wet(c,a)) continue;
      tops.push(i);
    }
    if(!tops.length) return part;
    const panels=completePanels(idx,uv,tops);
    if(!panels.length) return part;
    return finishWalk(part,local,panels,(a,b)=>profile(p,a,b,levels,surfaces),stats);
  };
}

// Each pass reads the untouched worker road and appends only to the
// local display copy. Keep the original paint triangles last.
export function roadFittings(job,chunk,clearings) {
  const passes=[waterWalks(job,chunk),roadEdges(job,chunk),bridgePaint(job,chunk,undefined,clearings)].filter(Boolean);
  if(passes.length<2) return passes[0];
  return (part,local)=>{
    let result=part;
    for(const finish of passes) result=finish(result,result===part?local:result.pos);
    return result;
  };
}
