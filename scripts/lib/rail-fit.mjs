import {intersects} from './rail-obstacles.mjs';

// Try metre-scale lateral displacements on the rounded survey, keeping the
// first and last straight platform sections fixed. A path costs more for
// lateral travel, and much more for a sudden change of direction.
const step=2, limit=24, reach=step*limit;
const width=5.9;
const span=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
export function fit(points,near) {
  const n=points.length, active=new Uint8Array(n), walls=[];
  for(let i=1;i<n;i++) {
    const a=points[i-1],b=points[i];
    if(!a.kind && !b.kind) continue;
    const local=near(a,b,reach+width);
    walls[i]=local;
    if(local.some(w=>intersects(a,b,w,width))) active.fill(1,Math.max(2,i-14),Math.min(n-2,i+14));
  }
  let prev=[{...points[0],shift:0,dir:0,cost:0}];
  for(let i=1;i<n;i++) {
    const a=points[i-1],p=points[i],b=points[i+1]||p;
    const len=span(a,b),nx=(b.z-a.z)/len,nz=(a.x-b.x)/len;
    const radius=active[i]?Math.min(limit,Math.floor(Math.min(span(a,p),span(p,b))*.9/step)):0;
    const next=[],length=span(a,p);
    for(let k=-radius;k<=radius;k++) {
      const shift=k*step,x=p.x+nx*shift,z=p.z+nz*shift;
      const candidate={x,z,shift,cost:Infinity};
      for(const from of prev) {
        const slope=shift-from.shift;
        if(Math.abs(slope)>length*.17) continue;
        const dx=x-from.x,dz=z-from.z;
        if(dx*(p.x-a.x)+dz*(p.z-a.z)<length*length*.8) continue;
        const angle=Math.atan2(dz,dx);
        const turn=i===1?0:Math.atan2(Math.sin(angle-from.dir),Math.cos(angle-from.dir));
        if(Math.abs(turn)>.31 && (shift || from.shift)) continue;
        let cost=from.cost+.008*shift*shift+.09*slope*slope+1600*turn*turn;
        if(cost>=candidate.cost) continue;
        if(walls[i]?.some(w=>intersects(from,candidate,w,width))) cost+=2000;
        if(cost<candidate.cost) Object.assign(candidate,{cost,from,dir:angle});
      }
      if(candidate.from) next.push(candidate);
    }
    prev=next;
  }
  const offsets=[];
  for(let q=prev[0],i=n-1;i>=0;i--,q=q.from) if(q.shift) offsets.push([i,q.shift]);
  return offsets.reverse();
}
