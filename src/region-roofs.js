import earcut from './earcut.js';

// SKRB footprints contain at most 15 corners. A simplified outline can
// cross itself, leaving an ordinary ear cut spanning the space between
// wings. Only the cap needs new vertices. Keep the original walls and
// the exact even-odd containment rule used for collisions.
export function crossedRoof(points, inside, rings = []) {
  // Match decodeChunk before testing for intersections. Rounding to
  // Float32 can either close or open a narrow gap on a distant tile.
  // Reuse one scratch ring per length. No result retains its storage.
  const n = points.length, p = rings[n] ??= new Float32Array(n);
  p.set(points);
  const epsilon = 1e-7;
  let nodes;
  function vertex(x, z) {
    // Several segments may meet at the same point. Match the roundoff
    // of the intersection calculation, well below the 10 cm input grid.
    for (const v of nodes) if (Math.abs(x-v.x)+Math.abs(z-v.z)<epsilon) return v;
    const v = { x, z, id: nodes.length, near: [], seen: new Set() };
    nodes.push(v);
    return v;
  }
  for (let a=0; a<n-4; a+=2) {
    const x=p[a], z=p[a+1], dx=p[a+2]-x, dz=p[a+3]-z;
    const xmin=Math.min(x,p[a+2]), xmax=Math.max(x,p[a+2]);
    for (let c=a+4; c<(a ? n : n-2); c+=2) {
      const d=(c+2)%n;
      if ((p[c]<xmin && p[d]<xmin) || (p[c]>xmax && p[d]>xmax)) continue;
      const ex=p[d]-p[c], ez=p[d+1]-p[c+1], det=dx*ez-dz*ex;
      if (!det) continue;
      const u=p[c]-x, v=p[c+1]-z, t=(u*ez-v*ex)/det, s=(u*dz-v*dx)/det;
      if (t<0 || t>1 || s<0 || s>1) continue;
      nodes ??= [];
      vertex(x+dx*t,z+dz*t);
    }
  }
  if (!nodes) return;
  for (let i=0; i<n; i+=2) vertex(p[i],p[i+1]);

  // Split edges in contour order. Keep a single undirected connection
  // for a retraced bridge to a courtyard.
  function join(a,b) {
    if (a.near.includes(b)) return;
    a.near.push(b);
    b.near.push(a);
  }
  for (let i=0,j=n-2; i<n; j=i,i+=2) {
    const x=p[j],z=p[j+1],dx=p[i]-x,dz=p[i+1]-z;
    const sq=dx*dx+dz*dz;
    if (!sq) continue;
    const along=v=>(v.x-x)*dx+(v.z-z)*dz;
    const eps=epsilon*Math.sqrt(sq);
    // Include intermediate corners on collinear, partially retraced edges.
    const row=nodes.filter(v=>Math.abs((v.x-x)*dz-(v.z-z)*dx)<=eps &&
      along(v)>=-eps && along(v)<=sq+eps).sort((a,b)=>along(a)-along(b));
    for (let k=1; k<row.length; k++) join(row[k-1],row[k]);
  }
  for (const {x,z,near} of nodes) {
    const angle=v=>Math.atan2(v.z-z,v.x-x);
    near.sort((a,b)=>angle(a)-angle(b));
  }

  // Walk the face on the left of each directed edge. At a junction
  // turn clockwise from the reverse edge. Exclude the exterior face.
  const pos=Float32Array.from(nodes.flatMap(v=>[v.x,v.z])), tris=[];
  for (const start of nodes) for (const first of start.near) {
    if (start.seen.has(first)) continue;
    const face=[];
    let a=start, b=first, area=0;
    do {
      a.seen.add(b);
      face.push(a);
      area+=(a.x-start.x)*(b.z-start.z)-(b.x-start.x)*(a.z-start.z);
      const next=b.near.at(b.near.indexOf(a)-1);
      a=b; b=next;
    } while (a!==start || b!==first);
    if (area<=0) continue;
    const t=earcut(face.flatMap(v=>[v.x,v.z]));
    for (let i=0; i<t.length; i+=3) {
      const a=face[t[i]], b=face[t[i+1]], c=face[t[i+2]];
      if (!inside((a.x+b.x+c.x)/3,(a.z+b.z+c.z)/3,p)) continue;
      // A sub-centimetre sliver can collapse when sent to the GPU.
      const j=a.id*2, k=b.id*2, l=c.id*2;
      if ((pos[k]-pos[j])*(pos[l+1]-pos[j+1]) > (pos[k+1]-pos[j+1])*(pos[l]-pos[j]))
        tris.push(a.id,b.id,c.id);
    }
  }
  return [pos,Uint16Array.from(tris)];
}
