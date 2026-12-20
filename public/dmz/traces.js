import { guides } from './guides.js';

// Frames follow increasing station from west to east. Positive offsets
// are on the southern side. Break the guides into short draped runs without
// putting the entire 245 km into scene objects or a per-frame spatial grid.
const { min, max, hypot, ceil, floor }=Math;
const axes=[];
for (const [kind,path] of guides.entries()) {
  let station=0;
  for (let i=2;i<path.length;i+=2) {
    const x=10*path[i-2],z=10*path[i-1],a=10*path[i],b=10*path[i+1];
    const dx=a-x,dz=b-z,len=hypot(dx,dz);
    if (!len) continue;
    const count=ceil(len/3.25);
    axes.push({ x,z, minX:min(x,a), maxX:max(x,a), minZ:min(z,b), maxZ:max(z,b),
      kind,station,len,count,ds:len/count,u:dx/len,v:dz/len,id:axes.length });
    station+=len;
  }
}

export function offset(axis,s,r=0) {
  return [axis.x+s*axis.u-r*axis.v, axis.z+s*axis.v+r*axis.u];
}

export function nearby(x,z,radius) {
  const runs=[];
  let closest=Infinity, side=1, marker;
  for (const q of axes) {
    const r=q.kind ? radius : 2400;
    if(x<q.minX-r || x>q.maxX+r || z<q.minZ-r || z>q.maxZ+r) continue;
    const along=(x-q.x)*q.u+(z-q.z)*q.v;
    const t=min(q.len,max(0,along)), [px,pz]=offset(q,t), d=hypot(x-px,z-pz);
    if (!q.kind && d<closest) {
      closest=d;
      // At a bend the nearest point can be shared by two segments. Use
      // their angle bisector so the side is independent of traversal order.
      const next=t===0 ? axes[q.id-1] : t===q.len ? axes[q.id+1] : null;
      const join=next?.kind===0 ? next : q;
      side=(z-pz)*(q.u+join.u)-(x-px)*(q.v+join.v)<0?-1:1;
      marker=q;
    }
    if (d>radius) continue;
    const span=q.ds*22;
    for(let j=max(0,floor((t-radius)/span));j*22<q.count && j*span<t+radius;j++) {
      const start=j*22,end=min(start+22,q.count),a=start*q.ds,b=end*q.ds;
      const [cx,cz]=offset(q,(a+b)*.5);
      const [sx,sz]=offset(q,min(b,max(t,a)));
      const dist=hypot(x-sx,z-sz);
      if (dist<=radius) runs.push({q,start,end,cx,cz,dist,key:q.id+'/'+j});
    }
  }
  return {runs,marker,distance:closest*side};
}
