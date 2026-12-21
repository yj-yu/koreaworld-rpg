// Offline only. Recover the ends of oblique B3 markings without
// carrying a polygon mesh or a second copy of the survey into the game.
import {crossingKey,overlap} from '../../public/traffic-ext/crossing-paint.js';

const {abs,atan2,ceil,cos,hypot,max,round,sin}=Math;
function chain(points) {
  const a=[];
  for(const p of points) {
    while(a.length>1) {
      const [x,z]=a.at(-2),[u,v]=a.at(-1);
      if((u-x)*(p[1]-z)>(v-z)*(p[0]-x))break;
      a.pop();
    }
    a.push(p);
  }
  a.pop();
  return a;
}

// Intersect a road triangle with a convex envelope in stripe coordinates.
// Keep every surveyed vertex, except where the packed box already ends.
// This also avoids picking one of the two handednesses of a skewed ring.
export function cornerPlanes(ring,[x,z,u,v,w,h],twiceArea) {
  const points=[];
  let a=0,b=0;
  for(let i=0;i<ring.length;i+=3) {
    a+=ring[i]; b+=ring[i+1];
    points.push([a,b]);
  }
  points.sort(([a,b],[c,d])=>a-c || b-d);
  const boundary=chain(points).concat(chain(points.reverse()));
  if(twiceArea) {
    // A taper must be nearly convex. Never fill the missing middle of
    // a split or notched band simply because its bounding box matches.
    let area=0;
    for(let i=0;i<boundary.length;i++) {
      const [a,b]=boundary[i],[c,d]=boundary[(i+1)%boundary.length];
      area+=a*d-b*c;
    }
    if(twiceArea<.98*abs(area))return;
  }
  const hull=boundary.map(([a,b])=>[(a/100-x)*v-(b/100-z)*u,(a/100-x)*u+(b/100-z)*v]);
  if(hull.length<3)return;
  const planes=[];
  for(let i=0;i<hull.length;i++) {
    const [a,b]=hull[i],[c,d]=hull[(i+1)%hull.length];
    const angle=round(10000*atan2(a-c,d-b)),p=cos(angle/10000),q=sin(angle/10000);
    const limit=ceil(1000*max(...hull.map(([X,Z])=>X*p+Z*q)));
    if(limit<100 || limit>32767)return;
    if(abs(p)*w+abs(q)*h-limit/1000>.01)planes.push([angle,limit]);
  }
  if(planes.length && planes.length<=12)return planes;
}

function match(a,rows) {
  const near=rows.filter(([x,z,u,v,w,h])=>hypot(a.x-100*x,a.z-100*z)<10 &&
    abs(u*a.u+v*a.v)>.99995 && abs(100*w-a.w)<10 && abs(100*h-a.h)<10);
  if(near.length!==1)return;
  const [row]=near,[x,z,u,v,w,h]=row;
  return {x,z,u,v,w,h,row,ring:a.ring,twiceArea:a.twiceArea};
}

export async function crossingOutlines(sites,read) {
  const result=new Map();
  for(const [,a,b,...arms] of sites) {
    const rows=await read(a.x/100,a.z/100);
    const pair=[match(a,rows),match(b,rows)];
    if(!pair.every(Boolean))continue;
    for(const arm of arms) {
      const side=match(arm,rows);
      if(!side)continue;
      // Two bands in the same facility may meet normally at a corner.
      // Include both outlines when the packed boxes touch, and retain
      // strongly skewed sides even when they just miss the central X.
      const hit=pair.some(q=>overlap(q,side));
      if(a.date!==arm.date && !hit)continue;
      for(const q of hit?[...pair,side]:[side]) {
        const key=crossingKey(q.row);
        if(result.has(key))continue;
        const planes=cornerPlanes(q.ring,q.row,q.twiceArea);
        if(!planes || !hit && !planes.some(([k,d])=>
            abs(cos(k/10000))*q.w+abs(sin(k/10000))*q.h-d/1000>.42))continue;
        result.set(key,[q.x,q.z,key,planes]);
      }
    }
  }
  return [...result.values()].sort((a,b)=>a[2]-b[2]);
}
