// Measured and estimated safety areas. Only use a closed, verified box,
// a turning road and a corresponding A2 movement. A box on an ordinary
// four-way intersection does not imply the presence of a painted island.
const {abs,hypot,min,max,ceil}=Math;

// The small paved gore between a through lane and a ramp follows the
// measured heights at its two edges. The chevrons are a material pattern,
// so long merges do not spend a separate set of vertices on each stripe.
export function noses(areas,{out,base,limit,surface,occupied,nearDeck}) {
  for(const [,,,,points] of areas) {
    const rows=[];
    for(const [x,z,X,Z,w,d] of points) {
      const a=surface(x,z,true),b=surface(X,Z,true);
      const row=rows.at(-1);
      if(a==null || b==null || !(abs(a-b)<.075*w+.07) || row && (abs(a-row[1])>.24 || abs(b-row[4])>.24) ||
         occupied((x+X)/2,(z+Z)/2,w/2+.6) || nearDeck(x,z,w+1))break;
      rows.push([x,a,z,X,b,Z,w*.5,d]);
    }
    if(!rows.length || rows.at(-1)[7]<5 || rows.at(-1)[6]<.82 || out.detail.length+2*rows.length>limit)continue;
    const [x,,z,X,,Z]=rows[0];
    const flip=(X-x)*(rows[1][2]-z)-(Z-z)*(rows[1][0]-x)>0;
    for(let k=0;k<rows.length;k++) {
      const [x,a,z,X,b,Z,w,d]=rows[k],i=base+out.detail.length;
      out.pos.push(x,a,z,X,b,Z);
      out.col.push(.05,w,.06,.05,w,.06);
      out.norm.push(0,1,0,0,1,0);
      out.uv.push(-w,d,w,d);
      out.detail.push(8,8);
      if(k) {
        if(flip)out.idx.push(i-2,i,i-1,i-1,i,i+1);
        else out.idx.push(i-2,i-1,i,i-1,i+1,i);
      }
    }
  }
}

export function corners(hd,ring,sides,inward,{out,base,limit,surface,occupied,nearDeck}) {
  if(!hd.slips || !hd.movements?.length)return;
  for(let i=0;i<4;i++) {
    const a=sides[i],b=sides[i+3&3];
    if(min(a.h,b.h)<9 || abs(a.u*b.u+a.v*b.v)>.21)continue;
    if(hd.station?.safety && surveyCorner(hd,ring[i],{out,base,limit,surface,occupied,nearDeck}))continue;
    const ux=-a.u,uz=-a.v,vx=b.u,vz=b.v,det=ux*vz-uz*vx;
    const x=ring[i][0]+3.5*(ux+vx),z=ring[i][1]+3.5*(uz+vz);
    if(nearDeck(x,z,12))continue;
    let route=Infinity,link=Infinity;
    const paths=[];
    function observe(X,Z,Y,W,mode) {
      if(abs(X-x)>75 || abs(Z-z)>75)return;
      const s=((X-x)*vz-(Z-z)*vx)/det,t=((Z-z)*ux-(X-x)*uz)/det;
      const dx=Y-X,dz=W-Z,ds=(dx*vz-dz*vx)/det,dt=(dz*ux-dx*uz)/det;
      const dd=ds*ds+dt*dt;
      if(!(dd>.01))return;
      if(mode)paths.push([s,t,ds,dt,dd]);
      if(mode>1 || ds*dt>-.23*dd)return;
      const k=max(0,min(1,(t-s)/(ds-dt)));
      const u=s+ds*k,v=t+dt*k;
      if(min(u,v)<1.2 || abs(u-v)>4 || u+v>28)return;
      if(mode)link=min(link,u+v);
      else route=min(route,u+v);
    }
    for(const p of hd.slips)for(let j=1;j<p.length;j++)observe(...p[j-1],...p[j],0);
    if(!Number.isFinite(route))continue;
    for(const row of hd.movements)observe(row[0],row[1],row[2],row[3],row[4]===1?1:2);
    if(!(abs(link-route)<6))continue;
    const size=min(13,min(link,route)-3.8);
    if(size<3.6)continue;
    const n=ceil(size/1.3),points=[],idx=[],blocked=[];
    if(out.detail.length+(n+1)*(n+2)/2>limit)continue;
    // All three borders must sit on connected paving at the same level.
    // A curved slip can leave a triangular hole *inside* those borders.
    const first=base+out.detail.length;
    const triangle=(a,b,c)=>inward>0?idx.push(a,c,b):idx.push(a,b,c);
    build:for(let k=0;k<=n;k++)for(let j=0;j<=n-k;j++) {
      const u=size*k/n,v=size*j/n,X=x+ux*u+vx*v,Z=z+uz*u+vz*v;
      if(occupied(X,Z,.9))blocked.push([u,v]);
      for(const [s,t,ds,dt,dd] of paths) {
        const f=max(0,min(1,((u-s)*ds+(v-t)*dt)/dd));
        if((s+ds*f-u)**2+(t+dt*f-v)**2<3.61)break build;
      }
      let y=surface(X,Z);
      if(y===undefined && j && k && j+k<n) {
        // Do not extrapolate or bridge gaps outside the island. Require
        // support on both axes and matching slopes across the opening.
        const a=points[points.length-j][1],b=surface(x+ux*u+vx*(size-u),z+uz*u+vz*(size-u));
        const c=points[j][1],d=surface(x+ux*(size-v)+vx*v,z+uz*(size-v)+vz*v);
        if(b==null || d==null || abs(a-b)>.08*(size-u)+.1 || abs(c-d)>.08*(size-v)+.1)break build;
        const lo=a+(b-a)*v/(size-u),hi=c+(d-c)*u/(size-v);
        if(abs(lo-hi)>.24)break build;
        y=(lo+hi)/2;
      }
      if(y==null || j && abs(points.at(-1)[1]-y)>.24 ||
          k && abs(points[points.length-(n+2-k)][1]-y)>.24)break build;
      const q=first+points.length;
      if(j<n-k) {
        triangle(q,q+n-k+1,q+1);
        if(j<n-k-1)triangle(q+1,q+n-k+1,q+n-k+2);
      }
      points.push([X,y,Z,u,v]);
    }
    if(points.length!==(n+1)*(n+2)/2)continue;
    // Keep the same diagonal and shrink away from the end of a stop bar.
    // Exclude the painted triangle if no small inset clears every stop.
    const step=size/n;
    const safe=[[0,0],[step,0],[0,step],[step,step],[2*step,0],[0,2*step]].find(
      ([a,b])=>size-a-b>=3.6 && !blocked.some(([u,v])=>u>=a && v>=b));
    if(!safe)continue;
    const [a0,b0]=safe;
    for(const [x,y,z,u,v] of points) {
      out.pos.push(x,y,z);
      out.col.push(size-a0-b0,.44,.04);
      out.norm.push(0,1,0);
      out.uv.push(u-a0,v-b0);
      out.detail.push(7);
    }
    out.idx.push(...idx);
  }
}

// A reviewed B2 531 corner. Retain the old estimate when the box no
// longer matches, a surface is missing or a deck obscures the roadway.
function surveyCorner(hd,node,{out,base,limit,surface,occupied,nearDeck}) {
  const dist=([x,z],[a,b])=>hypot(x-a,z-b);
  const area=hd.station.safety.find(r=>dist(node,r[0])<6);
  if(!area)return;
  const [c,...arc]=area;
  const corner=(p)=>[(p[0]-c[0])/dist(c,p),(p[1]-c[1])/dist(c,p)];
  const [ax,az]=corner(arc[0]),[bx,bz]=corner(arc.at(-1)),dir=Math.sign(ax*bz-az*bx);
  const cumulative=[0];
  for(let i=1;i<arc.length;i++)cumulative.push(cumulative.at(-1)+dist(arc[i],arc[i-1]));
  const len=cumulative.at(-1),n=ceil(len/2);
  if(out.detail.length+(n+1)*(n+2)/2>limit || nearDeck(c[0],c[1],len))return;
  function rim(t) {
    const d=len*t;
    let i=1;while(i<arc.length-1 && d>cumulative[i])i++;
    const f=(d-cumulative[i-1])/(cumulative[i]-cumulative[i-1]);
    return [arc[i-1][0]+(arc[i][0]-arc[i-1][0])*f,arc[i-1][1]+(arc[i][1]-arc[i-1][1])*f];
  }
  // Squared distance to the closest point on a segment.
  const near=(x,z,[a,b,X,Z])=>{
    const dx=X-a,dz=Z-b,u=x-a,v=z-b,t=max(0,min(1,(u*dx+v*dz)/(dx*dx+dz*dz||1)));
    return (u-t*dx)**2+(v-t*dz)**2;
  };
  const paths=[],edges=arc.slice(1).map((p,i)=>[...arc[i],...p]);
  for(const p of hd.slips)for(let j=1;j<p.length;j++)paths.push([...p[j-1],...p[j]]);
  for(const p of hd.movements)if(near(c[0],c[1],p)<len*len)paths.push(p);
  const pts=[],idx=[],first=base+out.detail.length,step=.39;
  const tri=(a,b,d)=>dir>0?idx.push(a,d,b):idx.push(a,b,d);
  // Subdivide from the inset corner towards equal arc-length samples.
  // The first two edge distances are linear. Interpolate the distance to
  // the bend separately and stop 1.72 m short of any vehicle centre.
  const x0=c[0]+(ax+bx)*step,z0=c[1]+(az+bz)*step;
  for(let i=0;i<=n;i++)for(let j=0;j<=i;j++) {
    const [X,Z]=rim(i?j/i:0),x=x0+(X-x0)*i/n,z=z0+(Z-z0)*i/n;
    let d=Infinity;
    for(let k=1;k<arc.length;k++)d=min(d,near(x,z,edges[k-1]));
    let travel=Infinity;
    for(const p of paths)travel=min(travel,near(x,z,p));
    const u=dir*(ax*(z-c[1])-az*(x-c[0]))-step;
    const v=dir*(bz*(x-c[0])-bx*(z-c[1]))-step;
    const w=min(Math.sqrt(d)-.15,Math.sqrt(travel)-1.72);
    const y=surface(x,z);
    if(y==null || occupied(x,z,.15) && min(u,v,w)>=0)return;
    if(j && abs(y-pts.at(-1)[1])>.36)return;
    if(i && abs(y-pts.at(-i-(j===i?1:0))[1])>.48)return;
    const k=first+pts.length;
    if(j<i) {
      tri(k-i,k,k+1);
      if(j+1<i)tri(k-i,k+1,k-i+1);
    }
    pts.push([x,y,z,u,v,w]);
  }
  for(const [x,y,z,u,v,w] of pts) {
    out.pos.push(x,y,z);
    // Reuse the third distance in the existing nested yellow pattern.
    out.col.push(max(.01,u+v+1.41421356*w),.44,.04);
    out.norm.push(0,1,0);
    out.uv.push(u,v);
    out.detail.push(7);
  }
  out.idx.push(...idx);
  return true;
}
