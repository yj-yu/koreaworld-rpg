import {sampleTri} from '../../../src/streamer.js';

// The two regional owners of a border can disagree by decimetres.
// Sample the original DEM of the face, even at its far vertex. Asking
// for a new owner at that vertex would tilt or float the whole face.
export function faceHeight(ctx,grid,x,z) {
  return grid?sampleTri(grid.heights,grid.n,grid.n,grid.x0,grid.z0,grid.cell,x,z,grid.cover):ctx.heightAt(x,z);
}

// small-parks flush ground is a solid 30 cm box with its top 4 cm above
// the soil. Close only its exposed sides. The accepted metre grid includes
// both lawn and soil around the hubs, so no interior edge needs a wall.
export function bankEdges(ctx,rows,seen) {
  if(!rows.length) return;
  const lines=Array.from({length:4},()=>new Map()),edges=[];
  function offer(side,c,a) {
    const line=lines[side];
    if(!line.has(c)) line.set(c,[]);
    line.get(c).push(a);
  }
  for(const {x0,x1,z0,z1} of rows) {
    for(let x=x0;x<x1;x++) {
      if(!seen.has(x*1000000+z0-.5)) offer(0,z0,x);
      if(!seen.has(x*1000000+z1+.5)) offer(1,z1,x);
    }
    for(let z=z0;z<z1;z++) {
      if(!seen.has((x0-1)*1000000+z+.5)) offer(2,x0,z);
      if(!seen.has(x1*1000000+z+.5)) offer(3,x1,z);
    }
  }
  for(let side=0;side<4;side++) for(const [c,list] of lines[side]) {
    const horizontal=side<2,inside=c+(side%2?-.5:.5);
    let start,last,slope,grid;
    const at=a=>horizontal?[a,faceHeight(ctx,grid,a,c),c]:[c,faceHeight(ctx,grid,c,a),a];
    const flush=()=>edges.push(side===0||side===3?[start,last]:[last,start]);
    // The source DEM cell size is an integer number of metres. Both
    // choices of its diagonal cross these grid lines at integer metres.
    // Keep every change in slope, even on an otherwise straight edge.
    list.sort((a,b)=>a-b);
    for(const a of list) {
      if(!last || last[horizontal?0:2]!==a || a%1000===0) {
        if(last) flush();
        grid=horizontal?ctx.surfaceAt?.(a+.5,inside):ctx.surfaceAt?.(inside,a+.5);
        start=last=at(a);
      }
      const next=at(a+1),rise=next[1]-last[1];
      if(last!==start && Math.abs(rise-slope)>1e-9) {flush();start=last;}
      slope=rise;last=next;
    }
    flush();
  }
  // A contour has one outgoing segment at each corner. Share its top
  // and foot with the arriving segment. Where two cells only touch at a
  // corner, keep their normals separate instead of cancelling them.
  const key=([x,,z])=>x*1000000+z,starts=new Map(),points=[],links=[];
  for(const [a] of edges) {
    const id=key(a);
    starts.set(id,starts.has(id)?-1:points.length);
    points.push([...a,0,0]);
  }
  for(let i=0;i<edges.length;i++) {
    const [a,b]=edges[i],nx=Math.sign(b[2]-a[2]),nz=Math.sign(a[0]-b[0]);
    let j=starts.get(key(b));
    if(j===-1 || points[j][1]!==b[1]) j=points.push([...b,0,0])-1;
    for(const k of [i,j]) {points[k][3]+=nx;points[k][4]+=nz;}
    links.push([i,j]);
  }
  return {points,links};
}

// Same linear EARTH as public/props/small-parks.js. Tuck the foot 1 cm
// into the existing terrain. Reuse the soil finish on the visible band.
const earth=[.6,.52,.4].map(v=>v**2.2);
export function bankFaces(ctx,part,{points,links},base,k) {
  const ox=ctx.tx*1000,oz=ctx.tz*1000;
  let i=base;
  for(const [x,h,z,nx,nz] of points) {
    const m=Math.hypot(nx,nz);
    for(const y of [h+.04,h-.01]) {
      part.pos.set([x-ox,y,z-oz],3*i);
      part.norm.set([nx/m,0,nz/m],3*i);
      part.uv.set([12,12],2*i);
      part.col.set(earth,3*i);
      part.finish.set([5,2/4096],2*i);
      i++;
    }
  }
  for(const [u,v] of links) {
    const a=base+2*u,b=base+2*v;
    part.idx.set([a,b,b+1,a,b+1,a+1],k);
    k+=6;
  }
  return [i,k];
}
