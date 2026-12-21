// B3 measurements are in centimetres in survey-3d. Rebuild the rectangle
// from the ring just as build-hd-roads does, keeping the height range,
// survey date and polygon fill ratio to distinguish neighbouring facilities.
const {min,max,abs,hypot,floor}=Math;
function rectangle(path,date,allowTaper=false) {
  const pts=[];
  let lo=Infinity,hi=-Infinity,area=0;
  for(let i=0,x=0,z=0,h=0;i<path.length;i+=3) {
    area+=x*path[i+1]-z*path[i];
    x+=path[i];z+=path[i+1];h+=path[i+2];
    lo=min(lo,h);
    hi=max(hi,h);
    pts.push([x,z]);
  }
  let best=Infinity,box;
  for(let i=1;i<pts.length;i++) {
    const [x,z]=pts[i-1],dx=pts[i][0]-x,dz=pts[i][1]-z,d=hypot(dx,dz);
    if(d<25)continue;
    let u=dx/d,v=dz/d,n=Infinity,s=-Infinity,l=Infinity,r=-Infinity;
    for(const [a,b] of pts) {
      const t=(a-x)*u+(b-z)*v,q=(b-z)*u-(a-x)*v;
      n=min(n,t);s=max(s,t);l=min(l,q);r=max(r,q);
    }
    const w=r-l,h=s-n;
    if(w*h>=best)continue;
    best=w*h;
    const X=x+(n+s)*u/2-(l+r)*v/2,Z=z+(n+s)*v/2+(l+r)*u/2;
    if(w<h)[u,v]=[-v,u];
    box={x:X,z:Z,u,v,w:max(w,h)/2,h:min(w,h)/2,y:(lo+hi)/2,date};
  }
  if(!box || box.w<=200 || box.w>=3200 || hi-lo>=60+.22*box.w)return;
  if(abs(area)>=1.64*best)return box;
  // Some oblique ends fill only 70 to 82 percent of their box. They
  // can trim an existing arm, but cannot establish any facility.
  if(allowTaper && abs(area)>=1.4*best)return {...box,twiceArea:abs(area)};
}

// The local reader expands the original centimetre deltas to metres.
// Use the same bounds and fill test as the nationwide pack.
export function crossingBox(points) {
  let x=0,z=0,h=0;
  const path=[];
  for(const [a,b,y] of points) {
    const X=Math.round(100*a),Z=Math.round(100*b),H=Math.round(100*y);
    path.push(X-x,Z-z,H-h);
    x=X;z=Z;h=H;
  }
  const q=rectangle(path);
  if(q)return [q.x/100,q.z/100,q.u,q.v,q.w/100,q.h/100];
}

const cell=(x,z)=>floor(x/1200)*1e6+floor(z/1200);
export function surveyCrossings(scan,city=[]) {
  const bikes=[],raised=[],walks=new Map(),corners=new Set(),tapers=[];
  // A raw ring is needed only near a registered diagonal facility.
  for(const [,x,z] of city)for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++)
    corners.add(cell(x+1200*a,z+1200*b));
  scan('B3',(_,[,kind,type,,date],parts)=>{
    if(type!=='5' || !(+date>20000000) || !['5321','534','533','544'].includes(kind))return;
    for(const [ring] of parts) {
      if(!ring?.length)continue;
      const a=rectangle(ring,date,kind==='5321' && corners.size>0);
      if(!a)continue;
      if(a.twiceArea) {
        if(corners.has(cell(a.x,a.z)))tapers.push({...a,ring});
        continue;
      }
      if(kind==='534') {
        if(a.h>=44 && a.h<=190 && a.w>=2*a.h)bikes.push(a);
      } else {
        a.kind=kind;
        const id=cell(a.x,a.z);
        if(kind==='5321' && corners.has(id))a.ring=ring;
        if(!walks.has(id))walks.set(id,[]);
        walks.get(id).push(a);
        if(kind==='533')raised.push(a);
      }
    }
  });
  const cornersBySite=[];
  return {bikes:bicycleCrossings(walks,bikes),raised:raisedCrossings(walks,raised),
    diagonals:diagonalCrossings(walks,city,cornersBySite,tapers),cornersBySite};
}

// An intersection of two B3 rectangles alone isn't proof of an X crossing.
// Require one city record, two conventional bands in the same survey and
// a continuous elevation at the shared centre before dropping height.
function diagonalCrossings(walks,city,cornersBySite,tapers) {
  const result=[];
  const box=a=>[a.x,a.z,a.u*1e4,a.v*1e4,a.w,a.h].map(Math.round);
  for(const [id,x,z] of city) {
    const near=[],arms=[];
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++) {
      const group=walks.get(cell(x+1200*i,z+1200*j));
      for(const a of group||[])if(a.kind==='5321') {
        const r=hypot(x-a.x,z-a.z);
        if(r<500)near.push(a);
        else if(r<4000)arms.push(a);
      }
    }
    if(near.length!==2 || near.some(a=>a.w<500 || a.h<=100 || a.w<=2*a.h))continue;
    const [a,b]=near;
    if(a.date!==b.date || abs(a.y-b.y)>80 || hypot(a.x-b.x,a.z-b.z)>=500 ||
        abs(a.u*b.u+a.v*b.v)>=.68 || min(a.w,b.w)<=.47*max(a.w,b.w))continue;
    result.push([id,box(a),box(b)]);
    for(const q of tapers) {
      const r=hypot(x-q.x,z-q.z);
      if(r>=500 && r<4000)arms.push(q);
    }
    // Adjacent survey sheets may have different dates. A different
    // sheet can only refine its own existing arm, never identify an X.
    cornersBySite.push([id,a,b,...arms.filter(q=>floor(q.date/10000)===floor(a.date/10000) &&
      abs(q.y-a.y)<90 && abs(q.y-b.y)<90)]);
  }
  return result.sort(([a],[b])=>a-b);
}

// Match a 534 bicycle crossing to an adjacent 5321 pedestrian band from
// the same survey. Return a pair only if the walking route is unambiguous.
// The two polygons can belong to different tiles.
function bicycleCrossings(walks,bikes) {
  const result=[],used=new Set();
  check:for(const a of bikes) {
    let anchor;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++) {
      const near=walks.get(cell(a.x+1200*i,a.z+1200*j));
      if(!near)continue;
      for(const b of near) {
        if(b.kind!=='5321')continue;
        const dx=a.x-b.x,dz=a.z-b.z,dot=abs(a.u*b.u+a.v*b.v);
        if(dot<=.95 || abs(a.y-b.y)>=125)continue;
        const offset=abs(dx*a.v-dz*a.u),gap=abs(dx*a.u+dz*a.v)-a.h-b.h;
        if(gap< -38 && offset<a.w)continue check;
        if(a.date!==b.date || abs(a.y-b.y)>=60 || dot<=.996 || abs(gap)>=65 ||
          offset>=min(200,.26*a.w) || abs(a.w-b.w)>=max(120,.23*a.w))continue;
        if(anchor)continue check;
        anchor=b;
      }
    }
    if(anchor && !used.has(anchor)) {
      used.add(anchor);
      result.push([a,anchor]);
    }
  }
  return result;
}

// A 533 can be a single raised crossing or one of two parallel bands.
// Use the measured gap and both widths. An adjacent 544 is the ramp,
// never a third walking band. Reject overlaps with conventional B3 and
// ambiguous revisions before reducing to 2D.
function raisedCrossings(walks,rows) {
  function partner(a) {
    if(a.h<75 || a.h>460 || a.w<1.13*a.h)return;
    let other,ramps=0;
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++) {
      const near=walks.get(cell(a.x+1200*i,a.z+1200*j));
      if(!near)continue;
      for(const b of near) {
        if(a===b || abs(a.y-b.y)>=125)continue;
        const dx=b.x-a.x,dz=b.z-a.z,dot=abs(a.u*b.u+a.v*b.v);
        if(dot<.9)continue;
        const t=dx*a.u+dz*a.v,side=abs(dx*a.v-dz*a.u),gap=abs(t)-a.h-b.h;
        if(side>=a.w+b.w-35 || gap>105)continue;
        if(b.kind==='544') {
          if(a.date===b.date && abs(gap)<60 && side<min(a.w,250) && dot>.98 && abs(a.y-b.y)<65)
            ramps|=t>0?1:2;
          continue;
        }
        if(gap< -18)return;
        if(b.kind!=='533' || side>min(a.w,b.w))continue;
        if(other || a.date!==b.date || dot<.995 || abs(a.y-b.y)>60 || gap<7 || gap>90 ||
            side>min(220,.4*a.w) || abs(a.w-b.w)>max(100,.21*a.w) || abs(a.h-b.h)>38)return;
        other=b;
      }
    }
    // A narrow orphan can be the intact half of a rejected pair.
    return other || (ramps===3 || a.h>=139 && a.w>=1.35*a.h?a:undefined);
  }
  const result=[],used=new Set();
  for(const a of rows) {
    if(used.has(a))continue;
    const b=partner(a);
    if(!b)continue;
    if(b===a)result.push([a]);
    else if(partner(b)===a) {
      // Fit one heading, weighted by the length of each observed edge.
      // Preserve staggered kerbs, including the shorter side of a taper.
      const s=a.u*b.u+a.v*b.v<0?-1:1;
      const x=a.w*a.u+s*b.w*b.u,z=a.w*a.v+s*b.w*b.v,d=hypot(x,z),u=x/d,v=z/d;
      const gap=abs((b.x-a.x)*u+(b.z-a.z)*v)-a.h-b.h;
      if(gap<7 || gap>90)continue;
      result.push([{...a,u,v},{...b,u:-u,v:-v}]);
      used.add(b);
    }
  }
  return result;
}
