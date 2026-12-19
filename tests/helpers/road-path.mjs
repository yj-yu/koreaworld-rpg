import assert from 'node:assert/strict';
const {min,max,hypot}=Math;

// Keep a constant lateral distance on both sides of each bend.
// Switching normals abruptly samples across the bend in one frame.
export function parallel(path,off){
  const normals=[];
  for(let i=1;i<path.length;i++) {
    const [x,z]=path[i].pt,[a,b]=path[i-1].pt,L=hypot(x-a,z-b);
    assert.ok(L>0);
    normals.push([(b-z)/L,(x-a)/L]);
  }
  for(let i=0;i<path.length;i++) {
    const [a,b]=normals[max(i-1,0)],[u,v]=normals[min(i,normals.length-1)];
    const k=off/(1+a*u+b*v);
    assert.ok(Number.isFinite(k));
    path[i].x=path[i].pt[0]+(a+u)*k;
    path[i].z=path[i].pt[1]+(b+v)*k;
  }
  return path;
}
