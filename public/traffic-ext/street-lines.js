// Surveyed B2 lines on an asymmetric two-way street. Project the yellow
// line independently of the asphalt midpoint. The auxiliary lane may
// start on the centre line and then taper to a full lane at a stop.
import {simplifyStroke,paintStroke} from './guide-curves.js';
const {abs,ceil,hypot,min,max}=Math;
const yellow=[.70,.44,.03];

function sameDivider([a,b,A,B],paths) {
  const x=(a+A)/2,z=(b+B)/2,dx=A-a,dz=B-b;
  for(const row of paths) {
    if(row[0]<200)continue;
    for(let j=3;j<row.length;j+=2) {
      const u=row[j]-row[j-2],v=row[j+1]-row[j-1],l=hypot(u,v);
      if(abs(dx*u+dz*v)<.95*hypot(dx,dz)*l)continue;
      const X=x-row[j],Z=z-row[j+1],t=(X*u+Z*v)/l;
      if(t<=.1 && t>=-l-.1 && abs(X*v-Z*u)<.45*l)return true;
    }
  }
  return false;
}

// Intersect the centre of a stripe with the two expanded slabs of a
// stop or walking strip. Clipping on sample boundaries leaves visible
// gaps and short fragments, particularly after a shallow turn.
function cuts(x,z,dx,dz,length,boxes) {
  const result=[];
  for(const [X,Z,u,v,w,h] of boxes) {
    const a=x-X,b=z-Z;
    if(abs(a)>w+h+length+.2 || abs(b)>w+h+length+.2)continue;
    const s=a*u+b*v,t=a*v-b*u,r=dx*u+dz*v,q=dx*v-dz*u;
    let lo=0,hi=length;
    if(abs(r)<1e-7) {
      if(abs(s)>h+.1)continue;
    } else {
      lo=max(lo,-s/r-(h+.1)/abs(r));
      hi=min(hi,-s/r+(h+.1)/abs(r));
    }
    if(abs(q)<1e-7) {
      if(abs(t)>w+.1)continue;
    } else {
      lo=max(lo,-t/q-(w+.1)/abs(q));
      hi=min(hi,-t/q+(w+.1)/abs(q));
    }
    if(hi>lo)result.push([lo,hi]);
  }
  return result.sort((a,b)=>a[0]-b[0]);
}

export function streetLines(hd,detail,col,out,limit,surface,avoid,bands) {
  const {start,end,paths}=hd.undivided;
  const boxes=avoid.concat((hd.bumps||[]).filter(Boolean));
  for(const {x,z,u,v,w,h} of bands)boxes.push([x,z,u,v,w,h]);
  // At the tip of a new turn pocket the yellow line has priority.
  const dividers=boxes.slice();
  for(const path of paths)if(path[0]<200)for(let j=3;j<path.length;j+=2) {
    const x=path[j-2],z=path[j-1],dx=path[j]-x,dz=path[j+1]-z,l=hypot(dx,dz);
    if(!l)return;
    dividers.push([x+dx/2,z+dz/2,dx/l,dz/l,.12,l/2]);
  }
  const strips=[];
  let count=0;
  for(const path of paths) {
    const type=path[0],stripsAt=strips.length;
    let points=[],s=0;
    function flush() {
      if(points.length>=2 && points.at(-1).s-points[0].s>.3) {
        points=simplifyStroke(points);
        strips.push({type,points});
        count+=points.length*2;
      }
      points=[];
    }
    for(let j=3;j<path.length;j+=2) {
      const a=path[j-2],b=path[j-1],dx=path[j]-a,dz=path[j+1]-b,l=hypot(dx,dz);
      if(!(l>0 && l<=25))return;
      const u=dx/l,v=dz/l;
      const intervals=cuts(a,b,u,v,l,type<200?boxes:dividers);
      intervals.push([l,l]);
      let from=0;
      for(const [lo,hi] of intervals) {
        const n=ceil((lo-from)/.65);
        if(n>0)for(let k=points.length?1:0;k<=n;k++) {
          const dist=from+(lo-from)*k/n,x=a+u*dist,z=b+v*dist;
          const y=surface(x,z),t=s+dist,prev=points.at(-1);
          if(y==null || prev && abs(y-prev.y)>.06+.23*(t-prev.s))return;
          points.push({x,y,z,s:t});
        }
        if(lo<l)flush();
        from=max(from,hi);
      }
      s+=l;
    }
    flush();
    if(strips.length===stripsAt || out.detail.length+count>limit)return;
  }
  // Mark both lane clearance margins non-negative together. Suppress
  // only the estimated centre and dividers. Keep the actual junction
  // distance for lighting, wear and kerb paint.
  for(let i=3*start+2;i<3*end;i+=3)col[i]|=(128<<8)|(64<<16);
  const seen=new Set();
  for(const row of hd.lanes||[])if(row?.[4]===503 && sameDivider(row,paths))seen.add(row);
  for(const {type,points} of strips)
    paintStroke(out,detail.length,points,.08,type%10===2?4:3,type<200?yellow:undefined);
  return seen;
}
