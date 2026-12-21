// A4 footways can be central bus platforms, traffic islands or ordinary
// sidewalks. Keep a platform only when ground A2 lanes on both sides
// and a measured 501 pair establish its position and direction.
import {grid,path,spread} from './bus-medians.mjs';
const {abs,min,max,ceil,hypot}=Math;

// Sample across the longest chord. Reject holes and concave sections
// with more than one occupied interval along a transverse line.
function sections(p) {
  let far=0,u,v,start;
  for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++) {
    const x=p[j][0]-p[i][0],z=p[j][1]-p[i][1],d=x*x+z*z;
    if(d>far){far=d;start=p[i];u=x;v=z;}
  }
  const len=Math.sqrt(far);
  if(len<1200 || len>16500)return;
  u/=len;v/=len;
  const [a,b]=start,n=ceil(len/150);
  const poly=p.map(([x,z,h])=>[(x-a)*u+(z-b)*v,(z-b)*u-(x-a)*v,h]);
  const rows=[];
  let sum=0;
  for(let k=0;k<=n;k++) {
    const t=3+(len-6)*k/n,cuts=[];
    for(let i=1;i<p.length;i++) {
      const [x,z,h]=poly[i-1],[X,Z,H]=poly[i];
      if((x>t)===(X>t))continue;
      const f=(t-x)/(X-x);
      cuts.push([z+f*(Z-z),h+f*(H-h)]);
    }
    if(cuts.length!==2)return;
    cuts.sort((a,b)=>a[0]-b[0]);
    const [[l,y],[r,Y]]=cuts,side=(l+r)/2;
    if(r-l>690)return;
    sum+=r-l;
    rows.push([a+t*u-v*side,b+t*v+u*side,(y+Y)/2,(r-l)/2]);
  }
  const w=sum/rows.length;
  if(w>=110 && w<=550 && len>=w*4)return {rows,u,v};
}

function fit({u,v,rows},axes,lanes) {
  let balance=0;
  for(const [x,z,h,r] of rows) {
    const a=[],b=[],bus=[];
    function hit(s) {
      const dot=u*s.u+v*s.v;
      if(abs(dot)<.94)return;
      const t=((x-s.x)*u+(z-s.z)*v)/dot;
      if(t<-.3 || t>s.len+.3 || abs(h-s.h-s.w*t)>65)return;
      return (s.z+t*s.v-z)*u-(s.x+t*s.u-x)*v;
    }
    for(const s of axes.at(x,z)) {
      const d=hit(s);
      if(abs(d)-r>=245 && abs(d)-r<=555)a.push(d);
    }
    for(const s of lanes.at(x,z)) {
      const t=min(s.len,max(0,(x-s.x)*s.u+(z-s.z)*s.v));
      if(abs(h-s.h-s.w*t)<=65 && hypot(x-s.x-s.u*t,z-s.z-s.v*t)<r+100)return;
      const d=hit(s),side=s.u*u+s.v*v>0?1:-1;
      if(abs(d)-r<106)return;
      if(!(abs(d)-r<=305))continue;
      if(s.type==='4' && d*side<0)bus.push({d,side,date:s.date});
      if(s.type==='6' && d*side>0)b.push({side,date:s.date});
    }
    // The axis is further inboard than the dedicated lane. A second
    // lane outside the footway must run in the same direction.
    const lane=bus.find(({d,side,date})=>date &&
      b.some(t=>side===t.side && date===t.date) &&
      a.some(q=>(d-q)*side>=110 && (d-q)*side<=310));
    if(lane)balance+=lane.side;
  }
  if(abs(balance)<.6*rows.length)return;
  if(balance<0){rows.reverse();u=-u;v=-v;}
  return rows.map(([x,z,,r])=>[x+v*r,z-u*r,x-v*r,z+u*r]);
}

// A narrow mapped strip can omit both the bus lane and a platform.
// Look for ordinary traffic on each side, at the same survey height
// and date. Keep the inner extension inside those traffic lanes and
// away from every other A4 footway or cycleway.
function corridor(run,traffic,areas,platforms) {
  const reach=[1050,1050],refs=new Set();
  for(let i=0;i<run.length;i++) {
    const [x,z,,,,,h,date]=run[i];
    const [a,b]=run[max(i-1,0)],[A,B]=run[min(i+1,run.length-1)];
    const len=hypot(A-a,B-b),u=(A-a)/len,v=(B-b)/len;
    if(!(len>1) || !date)return;
    let left=0,right=0;
    for(const s of traffic.at(x,z)) {
      const dot=s.u*u+s.v*v;
      if(abs(dot)<.965 || date!==s.date)continue;
      const t=((x-s.x)*u+(z-s.z)*v)/dot;
      if(t< -50 || t>s.len+50 || abs(h-s.h-s.w*t)>65)continue;
      const d=(s.z+t*s.v-z)*u-(s.x+t*s.u-x)*v;
      if(dot*d<=0 || abs(d)>1700)continue;
      if(dot>0)right=max(right,d);
      else left=max(left,-d);
    }
    reach[0]=min(reach[0],left-35);
    reach[1]=min(reach[1],right-35);
    if(min(...reach)<270)return;
    for(const s of areas.at(x,z)) {
      const dot=s.u*u+s.v*v,t=(x-s.x)*u+(z-s.z)*v;
      const along=abs(dot)>.001?max(0,min(s.len,t/dot)):0;
      if(abs(t-along*dot)>100)continue;
      const d=(s.z+along*s.v-z)*u-(s.x+along*s.u-x)*v,side=+(d>0);
      if(abs(d)>reach[side]+35)continue;
      // Every platform under which the pavement would continue must
      // also be present in the worker. Encode its first inboard point.
      const platform=platforms.get(s.id);
      if(platform)refs.add(platform);
      else reach[side]=abs(d)-35;
    }
    if(min(...reach)<270 || refs.size>2)return;
  }
  if(max(...reach)<590)return;
  return {reach:reach.map(Math.floor),refs:[...refs]};
}

export function busCorridors(scan,runs) {
  const axes=grid(),lanes=grid(),near=grid(),candidates=[],traffic=grid(),areas=grid();
  for(const run of runs) {
    let distance=0,prev;
    const p=run.map(([x,z,,,,,h])=>{
      if(prev)distance+=hypot(x-prev[0],z-prev[1]);
      return prev=[x,z,h,distance];
    });
    spread(axes,p,950);
  }
  scan('A4',(bounds,[id,type],parts)=>{
    const [x,z,X,Z]=bounds;
    if((type==='3' || type==='4') && axes.nearby(bounds,1150))
      for(const polygon of parts)spread(areas,path(polygon[0]),1100,{id});
    if(type!=='3' || parts.length!==1 || parts[0].length!==1 ||
      max(X-x,Z-z)>16500 || max(X-x,Z-z)<845 || parts[0][0].length>1350 ||
      !axes.nearby(bounds,0))return;
    const profile=sections(path(parts[0][0]));
    if(profile) {
      candidates.push({id,profile});
      near.add(bounds,510,true);
    }
  });
  scan('A2',(bounds,props,parts)=>{
    if(props[8]!=='1')return;
    const info={type:props[10],date:props.at(-1)};
    if(info.type==='6' && props[11]>0 && props[11]<20 && axes.nearby(bounds,1750))
      for(const line of parts)spread(traffic,path(line),1700,info);
    if(!near.nearby(bounds,0))return;
    for(const line of parts)spread(lanes,path(line),720,info);
  });
  const result=[];
  for(const {id,profile} of candidates) {
    const p=fit(profile,axes,lanes);
    if(p)result.push({id,p});
  }
  const ids=new Map(result.map(({id,p})=>[id,p[0].slice(0,2)]));
  const widths=runs.map(run=>corridor(run,traffic,areas,ids));
  return {platforms:result,widths};
}
