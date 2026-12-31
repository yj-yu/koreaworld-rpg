// Footprints inset from OSM 183203596, 718493753 and 718493754.
// Keep the paths down both sides of the bend open. NORTH_PHOTOS.md.
const plots=[
 [[-31.1,-24.81],[34.211,-24.81],[31.561,25.135],[-34.147,25.115]],
 [[10.1,-28.65],[47.8,-28.013],[97.044,-28.32],[95.8,-20.82],[97.141,-4.1],[90.9,9.77],[85.17,14.341],[6.033,-13.787]],
 [[6.21,-7.418],[81.291,19.112],[72.114,30.12],[61.142,36.77],[51.635,37.81],[28.067,31.73],[20.676,26.815],[17.822,15.83],[7.016,-.537]]
];

const {min,max,hypot}=Math;
function field(i){
  const pts=plots[i],edges=pts.map(([x,z],j)=>{
    const [u,v]=pts[(j+1)%pts.length],w=hypot(u-x,v-z);
    return {x,z,u,v,w,c:(u-x)/w,s:(v-z)/w};
  });
  for(let j=0;j<edges.length;j++){
    const e=edges[j],n=edges.length;
    const offset=a=>(a.s*e.c-a.c*e.s)/(1+e.c*a.c+e.s*a.s);
    e.start=offset(edges[(j+n-1)%n]);e.end=offset(edges[(j+1)%n]);
  }
  const [dx,dz]=i===2?[.9428,.33336]:[1,0];
  const c=dx/hypot(dx,dz),s=dz/hypot(dx,dz);
  const to=(x,y,z)=>[c*x-s*z,y,c*z+s*x];
  const poly=pts.map(([x,z])=>[c*x+s*z,c*z-s*x]);
  const levels=poly.map(p=>p[1]).sort((a,b)=>a-b);
  function cut(z){
    let l=Infinity,r=-Infinity;
    for(let j=0;j<poly.length;j++){
      const [a,b]=poly[j],[u,v]=poly[(j+1)%poly.length];
      if(b===v||z<min(b,v)||z>max(b,v))continue;
      const x=a+(z-b)/(v-b)*(u-a);
      l=min(l,x);r=max(r,x);
    }
    return [l,r];
  }
  return {i,pts,edges,to,levels,cut};
}
export const plotsAt=west=>west?[field(1),field(2)]:[field(0)];

export function bank(p,j,d,y){
  // Miter at the bends. The short shoulders should meet even on
  // the pointed end of the lower Cheolsan field.
  const {edges}=p,n=edges.length;
  const {x,z,c,s}=edges[j%n],a=edges[(j+n-1)%n];
  const w=d/(1+c*a.c+s*a.s);
  return [x+(s+a.s)*w,y,z-(c+a.c)*w];
}
