// Fillet shallow survey chords only inside a measured road footprint.
// One centreline supplies the surface, lane markings, vehicle path and
// collisions. Never move a shared vertex or a measured end of a road.
import {nodeKey} from './road-reference.mjs';
import {surfaceGrid} from './road-surfaces.mjs';

const {abs,ceil,floor,hypot,min,max,round,acos,PI}=Math;
const dm=x=>round(x*10)/10;

function eligible(p,i) {
  const x=p[i],z=p[i+1],a=p[i-2]-x,b=p[i-1]-z,c=p[i+2]-x,d=p[i+3]-z;
  const L=hypot(a,b),M=hypot(c,d);
  if(min(L,M)<18)return;
  const dot=-(a*c+b*d)/(L*M);
  if(dot<.855 || dot>.998)return;
  // The original layout removed points within .75 m of the chord.
  // Limit the shift to that tolerance before 10 cm quantisation.
  const s=Math.sqrt((1-dot)/2),reach=min(29,.44*min(L,M),1.5/s);
  if(reach*s<.47)return;
  return {x,z,ax:a/L,az:b/L,bx:c/M,bz:d/M,reach,dot};
}

function inside(grid,x,z,ux,uz,w) {
  const spans=grid.sections(x,z,ux,uz,22);
  // A lane and its two neighbours must still fit the paved corridor.
  // One-way roads may include a wide shoulder. Do not turn that into
  // an instruction to occupy all of the polygon with driving lanes.
  const need=min(6,max(2,w*.3));
  return spans.some(([a,b])=>a<=-need && b>=need);
}

export function fillet(h,grid,width) {
  const {x,z,ax,az,bx,bz,reach,dot}=h;
  const L=hypot(bx-ax,bz-az);
  const count=max(3,ceil(2*reach/7));
  // Sample both boundaries and the middle. Reject the entire change at
  // roadside cutouts, unmapped land, separated medians and data gaps.
  const p=[];
  let worst=0,dx=-ax,dz=-az;
  for(let i=0;i<=count;i++) {
    const t=i/count,s=1-t;
    const X=dm(x+reach*(ax*s*s+bx*t*t)),Z=dm(z+reach*(az*s*s+bz*t*t));
    if(!inside(grid,X,Z,(bx-ax)/L,(bz-az)/L,width))return;
    if(i) {
      const u=X-p.at(-2),v=Z-p.at(-1),d=hypot(u,v);
      if(d<2)return;
      worst=max(worst,acos(min(1,(dx*u+dz*v)/d)));
      dx=u/d;dz=v/d;
    }
    p.push(X,Z);
  }
  worst=max(worst,acos(min(1,dx*bx+dz*bz)));
  if(worst<.68*acos(dot))return {p,before:acos(dot),after:worst};
}

function limitAtJunctions(tiles,r,h) {
  const {x,z}=h;
  for(let a=floor((x-245)/500);a<=floor((x+245)/500);a++)
    for(let b=floor((z-245)/500);b<=floor((z+245)/500);b++)
      for(const q of tiles.get(a+','+b)?.roads||[]) {
        if(q===r || (r.fl^q.fl)&65)continue;
        for(const i of [0,q.pts.length-2]) {
          const u=q.pts[i]-x,v=q.pts[i+1]-z;
          if(abs(u)>35 || abs(v)>35)continue;
          const d=hypot(u,v);
          if(d<h.reach+2 && (u*h.ax+v*h.az>0 && abs(u*h.az-v*h.ax)<1 ||
                           u*h.bx+v*h.bz>0 && abs(u*h.bz-v*h.bx)<1))
            h.reach=d-2;
        }
      }
}

export function curveApproaches(tiles,dir) {
  const grid=surfaceGrid(),marks=new Map(),candidates=new Map();
  const stats={tested:0,curves:0,roads:0,added:0,before:0,after:0};
  for(const tile of tiles.values())for(const r of tile.roads)if(r.c<=2 && r.w10>=70 && !(r.fl&192)) {
    const p=r.pts;
    for(let i=2;i<p.length-2;i+=2) {
      const h=eligible(p,i);
      if(!h)continue;
      marks.set(nodeKey(h.x,h.z),0);
      if(!candidates.has(r))candidates.set(r,[]);
      candidates.get(r).push([i,h]);
    }
  }
  for(const t of tiles.values())for(const r of t.roads) {
    const p=r.pts;
    for(let i=0;i<p.length;i+=2) {
      const k=nodeKey(p[i],p[i+1]),n=marks.get(k);
      if(n!=null)marks.set(k,n+1);
    }
  }
  for(const [r,row] of candidates)for(const [,h] of row) {
    if(marks.get(nodeKey(h.x,h.z))!==1)continue;
    limitAtJunctions(tiles,r,h);
    if(h.reach<7)continue;
    grid.include(h.x,h.z,h.reach+22);
    h.test=true;
    stats.tested++;
  }
  stats.footprints=grid.read(dir);
  for(const [r,row] of candidates) {
    const out=[];
    let start=0;
    for(const [i,h] of row)if(h.test) {
      const k=fillet(h,grid,r.w10/10);
      if(!k)continue;
      out.push(...r.pts.slice(start,i),...k.p);
      start=i+2;
      stats.curves++;
      stats.before+=k.before;
      stats.after+=k.after;
      stats.added+=k.p.length/2-1;
    }
    if(start) {
      stats.roads++;
      r.pts=out.concat(r.pts.slice(start));
    }
  }
  if(stats.curves)for(const k of ['before','after'])stats[k]=stats[k]*180/(stats.curves*PI);
  return stats;
}
