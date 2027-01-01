// OSM road reference from extract-regional-ways.py, in decimetres.
// Keep source directions. Only an explicit shared node defines a connection
// on a controlled-access route, never a crossing in the projected plane.
import {createReadStream} from 'node:fs';
import {createGunzip} from 'node:zlib';
import {createInterface} from 'node:readline';

export async function* referenceWays(file) {
  const input=createReadStream(file).pipe(createGunzip());
  for await(const line of createInterface({input,crlfDelay:Infinity})) {
    const [id,cls,link,one,bridge,tunnel,lanes,back,pts,ids,aisle]=JSON.parse(line);
    if(pts.length<4 || pts.length%2 || !pts.every(Number.isSafeInteger))throw Error('Invalid reference geometry');
    for(let i=0;i<pts.length;i++)pts[i]/=10;
    if(ids && ids.length*2!==pts.length)throw Error('Invalid reference node count');
    yield {id,cls,link,one,bridge,tunnel,lanes,back,pts,ids,aisle};
  }
}

export const nodeKey=(x,z)=>Math.round(x*10)*16777216+Math.round(z*10);
const {floor,min,max,hypot}=Math;
export function segmentGrid(size=64) {
  const cells=new Map(),q=x=>floor(x/size);
  let stamp=0;
  function add(r) {
    const p=r.pts;
    for(let k=2;k<p.length;k+=2) {
      const x=p[k-2],z=p[k-1],X=p[k],Z=p[k+1],dx=X-x,dz=Z-z,L=hypot(dx,dz);
      if(!L)continue;
      const s={r,k,x,z,X,Z,dx,dz,L,u:dx/L,v:dz/L,stamp:0};
      for(let i=q(min(x,X));i<=q(max(x,X));i++)for(let j=q(min(z,Z));j<=q(max(z,Z));j++) {
        const id=i*65536+j;
        if(!cells.has(id))cells.set(id,[]);
        cells.get(id).push(s);
      }
    }
  }
  function near(x,z,radius,visit) {
    const mark=++stamp;
    for(let i=q(x-radius);i<=q(x+radius);i++)for(let j=q(z-radius);j<=q(z+radius);j++) {
      const list=cells.get(i*65536+j);
      if(!list)continue;
      for(const s of list) {
        if(s.stamp===mark)continue;
        s.stamp=mark;
        const a=x-s.x,b=z-s.z,t=max(0,min(s.L,a*s.u+b*s.v)),d=(a-t*s.u)**2+(b-t*s.v)**2;
        if(d<=radius*radius)visit(s,Math.sqrt(d),t/s.L);
      }
    }
  }
  return {add,near};
}

export function samplePath(p,step,visit) {
  let d=0;
  for(let i=2;i<p.length;i+=2) {
    const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z,L=hypot(dx,dz);
    if(!L)continue;
    const n=Math.ceil(L/step);
    for(let j=0;j<n;j++) {
      const t=(j+.5)/n;
      visit(x+dx*t,z+dz*t,dx/L,dz/L,L/n,d+L*t);
    }
    d+=L;
  }
  return d;
}

export function pathLength(p) {
  let L=0;
  for(let i=2;i<p.length;i+=2)L+=hypot(p[i]-p[i-2],p[i+1]-p[i-1]);
  return L;
}
