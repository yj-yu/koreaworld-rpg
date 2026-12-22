// A plan contains the approach length, sparse lateral shifts (metres) and
// inclusive covered ranges. Indices refer to the forward rounded median.
export function alignTracks(points,reverse,[,shifts,covered]) {
  const at=i=>points[reverse?points.length-1-i:i];
  const moves=[];
  for(const run of shifts) for(let j=1;j<run.length;j++) {
    const i=run[0]+j-1,a=at(i-1),b=at(i+1);
    const scale=run[j]/Math.hypot(b.x-a.x,b.z-a.z);
    moves.push([at(i),(b.z-a.z)*scale,(a.x-b.x)*scale]);
  }
  // Read all normals before moving the first point. This makes the
  // opposite service return along exactly the same curve.
  for(const [p,x,z] of moves) { p.x+=x; p.z+=z; }
  for(const [a,b] of covered) for(let i=a;i<=b;i++) at(i).kind=0;
}
