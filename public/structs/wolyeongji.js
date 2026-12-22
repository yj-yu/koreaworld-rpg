// Wolyeongji, Dream Forest. Two OSM ways in 11,-13 close around the
// water. Dimensions above the lake, slab joints and rail spacing are
// estimates from the approaches and the photo of Aewoljeong here.
// https://mediahub.seoul.go.kr/archives/1283081
const {abs,hypot,ceil,min,max}=Math;
const path=[[5684.3,-6138.8],[5674.2,-6126.4],[5662.6,-6135.8],
  [5672,-6147.7],[5677.7,-6143.2],[5679.5,-6141.9]];
const ring=path.flat(),link=[...path[5],...path[0]];
const matches=(a,b)=>a.length===b.length && b.every((v,i)=>abs(a[i]-v)<.05);
const stone=[.36,.33,.28],edge=[.5,.48,.43],iron=[.032,.036,.04];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const gap=(a,b)=>hypot(b[0]-a[0],b[2]-a[2]);

// Keep both ordinary ribbons if either way changes. Use the original
// start point objects to suppress just these two ribbons after subdivision.
export function wolyeongji(ch,ways,road,site,box,footway) {
  const find=p=>ch.roads.find(r=>r.c===7 && r.flags===1 && abs(r.w-2.6)<.01 && matches(r.pts,p));
  if(!find(ring)||!find(link))return footway;
  const near=!!ways;
  let starts;
  if(near) {
    const start=p=>ways.find(r=>r.c===7 && r.b && abs(r.w-2.6)<.01 && matches(r.pts.flat(),p))?.pts[0];
    starts=[start(ring),start(link)];
    if(!starts.every(Boolean))return footway;
  }
  const {wall,coll,step}=site && site.road===road ? site : {};
  const count=path.length;
  const normals=path.map(([x,z],i)=>{
    const [a,b]=path[(i+1)%count],d=hypot(a-x,b-z);
    return [(b-z)/d,(x-a)/d];
  });
  // Intersect adjacent slab edges. Averaging unit normals without the
  // miter correction narrows both sides at the three right angles.
  const rows=path.map(([x,z],i)=>{
    const [u,v]=normals.at(i-1),[a,b]=normals[i],k=1/(1+u*a+v*b);
    return offset=>[x+(u+a)*k*offset,i===0?38.19:i===4?38.06:38.11,z+(v+b)*k*offset];
  });
  function block(p,w,h,d,color,u,v) {
    box(wall,...p,w,h,d,color,u,v,0,false);
  }
  function strip(a,b,cutStart,cutEnd,outer) {
    const len=gap(a,b),left=mix(a,b,cutStart/len),right=mix(a,b,1-cutEnd/len);
    const d=gap(left,right),ux=(right[0]-left[0])/d,uz=(right[2]-left[2])/d;
    const n=ceil(d/(outer?2.4:.39));
    function at(t,h) {
      const p=mix(left,right,t);
      p[1]+=h;
      return p;
    }
    if(!outer) {
      // Low segmented coping along the inside leaves the pond open.
      for(let i=0;i<n;i++)block(at((i+.5)/n,-.02),d/n-.012,
        .068+.014*((i*7)%4),.17,i%3?edge:stone,ux,uz);
      return;
    }
    // These spans stop short of the park path and the pavilion stairs.
    for(let i=0;i<=n;i++) {
      if(i===0&&!cutStart)continue;
      if(near) {
        block(at(i/n,-.03),.077,1.03,.077,iron,ux,uz);
        block(at(i/n,.99),.099,.035,.099,iron,ux,uz);
        block(at(i/n,-.01),.135,.095,.135,iron,ux,uz);
      } else {
        const [x,y,z]=at(i/n,0);
        for(const k of [-1,1]) {
          const post=(u,v)=>wall.v(x+ux*u,y+v,z+uz*u,uz*k,0,-ux*k,iron);
          wall.q(post(-.04,0),post(.04,0),post(.04,1),post(-.04,1));
        }
      }
    }
    // One continuous bar follows the slope through all posts. At mid
    // distance keep only the outline of the upper rail and its supports.
    for(const h of (near?[.23,.46,.69,.92]:[.92])) {
      const r=h>.9 ? .022:.012;
      const slope=(right[1]-left[1])/d;
      for(const k of [-1,1]) {
        const side=(p,t)=>wall.v(p[0]+uz*k*r,p[1]+h+t*r,p[2]-ux*k*r,uz*k,0,-ux*k,iron);
        wall.q(side(left,-1),side(left,1),side(right,1),side(right,-1));
        if(!near)continue;
        const ny=k/hypot(1,slope);
        const cap=(p,t)=>wall.v(p[0]+uz*t*r,p[1]+h+k*r,p[2]-ux*t*r,
          -ux*slope*ny,ny,-uz*slope*ny,iron);
        wall.q(cap(left,-1),cap(left,1),cap(right,1),cap(right,-1));
      }
    }
    if(!coll)return;
    const pts=[];
    for(const [p,k] of [[left,1],[right,1],[right,-1],[left,-1]])
      pts.push(p[0]+uz*k*.05,p[2]-ux*k*.05);
    coll.push({pts,x0:min(left[0],right[0])-.05,x1:max(left[0],right[0])+.05,
      z0:min(left[2],right[2])-.05,z1:max(left[2],right[2])+.05,top:max(left[1],right[1])+1.03});
  }
  // Return to the level deck three metres from the dry landing. Keep
  // the approach grade separate from the span over the water.
  const [nx,nz]=normals[0];
  rows.splice(1,0,k=>[path[0][0]-3*nz+k*nx,38.11,path[0][1]+3*nx+k*nz]);
  normals.splice(1,0,normals[0]);
  let arc=0;
  for(let i=0;i<rows.length;i++) {
    const a=rows[i],b=rows[(i+1)%rows.length],d=gap(a(0),b(0)),[nx,nz]=normals[i];
    // The deck is the walking surface. Keep standard sidewalk detail
    // and metre UVs away from the kerb and tactile strip.
    const v=(row,k,l)=>road.v(...row(k),0,1,0,edge,1,k+4,l);
    road.q(v(a,-1.3,arc),v(a,1.3,arc),v(b,1.3,arc+d),v(b,-1.3,arc+d));
    arc+=d;
    if(!wall)continue;
    for(const k of [-1,1]) {
      const p=a(k*1.3),q=b(k*1.3);
      const side=(r,h)=>wall.v(r[0],r[1]+h,r[2],k*nx,0,k*nz,stone);
      wall.q(side(p,0),side(q,0),side(q,-.19),side(p,-.19));
    }
    // Pair the piers under each span, including the middle of long runs.
    const n=ceil(d/5);
    if(near)for(let j=0;j<n;j++)for(const k of [-.84,.84]) {
      const p=mix(a(k),b(k),j/n);
      p[1]-=.87;
      block(p,.39,.78,.39,stone,-nz,nx);
    }
    if(near)strip(a(-1.21),b(-1.21),0,0,false);
    const start=i===0?2.93:i===5?1.52:0;
    const end=i===4?1.52:i===6 ? .24:0;
    strip(a(1.2),b(1.2),start,end,true);
  }
  // Follow the two short outer edges to the bottom riser. Keep the
  // generic connector if the stairs or either end of the path changes.
  if(wall && step) {
    const approach=[...path[4],5681.1,-6146.7];
    const entry=ch.roads.find(r=>r.c===7 && !r.flags && abs(r.w-2.6)<.01 && matches(r.pts,approach));
    const walk=near && ways.find(r=>r.c===7 && !r.f && abs(r.w-2.6)<.01 && matches(r.pts.flat(),approach));
    if(entry && (!near||walk)) {
      if(near)starts.push(walk.pts[0]);
      const p=rows[5](1.3);
      const join=i=>{
        const q=rows[i](1.3);
        return mix(p,q,1.29/gap(p,q));
      };
      const v=(q,x,z)=>road.v(...q,0,1,0,edge,1,x,z);
      const ends=[join(4),p,join(6)],feet=[step[0],mix(...step,.5),step[1]];
      for(let i=0;i<2;i++)road.q(v(ends[i],i*1.3+3,0),v(ends[i+1],i*1.3+4.3,0),
        v(feet[i+1],i*1.3+4.3,2),v(feet[i],i*1.3+3,2));
      for(const j of [0,2]) {
        const a=ends[j],b=feet[j],f=(j-1)/gap(a,b);
        const side=(q,h)=>wall.v(q[0],q[1]+h,q[2],(a[2]-b[2])*f,0,(b[0]-a[0])*f,stone);
        wall.q(side(a,0),side(b,0),side(b,-.39),side(a,-.39));
      }
    }
  }
  return near?(P,dy)=>starts.includes(P[0])?[]:footway?.(P,dy):footway;
}
