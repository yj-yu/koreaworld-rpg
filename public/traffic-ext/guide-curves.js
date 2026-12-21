// B2 525 junction guides. The national survey supplies the axis and colour.
// Estimate a 20 cm stroke with 1 m paint and 1 m space. Keep distance along
// the whole curve even when a crossing or missing pavement interrupts it.
const {abs,ceil,hypot,max,min}=Math;

// Retain bends and changes of grade within a small fraction of a stripe.
// Adjacent sections share vertices. Heights follow the road surface.
export function simplifyStroke(points,span=5) {
  const kept=[points[0]];
  for(let i=1;i<points.length;) {
    const a=kept.at(-1);
    let j=i;
    extend:while(j+1<points.length && points[j+1].s-a.s<=span) {
      const b=points[j+1];
      for(let k=i;k<=j;k++) {
        const p=points[k],f=(p.s-a.s)/(b.s-a.s);
        if(abs(p.y-a.y-f*(b.y-a.y))>.009 ||
           hypot(p.x-a.x-f*(b.x-a.x),p.z-a.z-f*(b.z-a.z))>.023)break extend;
      }
      j++;
    }
    kept.push(points[j]);
    i=j+1;
  }
  return kept;
}

const white=[.67,.66,.62],blue=[.055,.28,.65];
export function paintStroke(out,base,kept,width,code,rgb=white,guide) {
  for(let i=0;i<kept.length;i++) {
    const {x,y,z,s}=kept[i],a=kept[max(i-1,0)],b=kept[min(i+1,kept.length-1)];
    const scale=width/max(.01,hypot(b.x-a.x,b.z-a.z)),dx=(b.z-a.z)*scale,dz=(a.x-b.x)*scale;
    const n=base+out.detail.length;
    out.pos.push(x-dx,y,z-dz,x+dx,y,z+dz);
    out.norm.push(0,1,0,0,1,0);
    out.col.push(...rgb,...rgb);
    out.detail.push(code,code);
    if(guide)out.uv.push(2,s*4,3,s*4);
    else out.uv.push(-width,s,width,s);
    if(i) {
      out.idx.push(n-2,n,n-1,n-1,n,n+1);
      if(guide)guide.segments.push([a.x,a.z,x,z,rgb===blue,guide.path]);
    }
  }
}

export function guideCurves(hd,out,base,limit,surface,occupied,busLanes) {
  const segments=[],bay=hd.station?.turn;
  function along(x,z,ux,uz,[a,b,A,B],d) {
    const dx=A-a,dz=B-b,l=hypot(dx,dz);
    if(abs(dx*ux+dz*uz)<.9*l)return false;
    const t=((x-a)*dx+(z-b)*dz)/l;
    return t>=-d && t<=l+d && abs((x-a)*dz-(z-b)*dx)<l*d;
  }
  function emit(points,path) {
    const bus=path[0]===1;
    if(points.length<2 || points.at(-1).s-points[0].s<.35)return;
    const kept=simplifyStroke(points);
    if(out.detail.length+kept.length*2>limit)return;
    paintStroke(out,base,kept,.1,4,bus?blue:white,{segments,path});
  }
  for(const path of hd.survey.paths) {
    const bus=path[0]===1;
    // In Gangnam the February city bus survey identifies two straight
    // guides classified as ordinary white in B2. Keep just the bus axis
    // when both ends agree and the municipal outline passed validation.
    if(!bus && busLanes && busLanes.some(([x,z,X,Z])=>{
      const a=path[1],b=path[2],dx=path.at(-2)-a,dz=path.at(-1)-b,L=hypot(dx,dz);
      const close=(u,v)=>abs((u-a)*dz-(v-b)*dx)<2*L && hypot(u-a,v-b)<L+3 &&
        hypot(u-a-dx,v-b-dz)<L+3;
      return close(x,z) && close(X,Z);
    }))continue;
    let points=[],s=0;
    for(let j=3;j<path.length;j+=2) {
      const a=path[j-2],b=path[j-1],dx=path[j]-a,dz=path[j+1]-b,len=hypot(dx,dz);
      if(!(len<=131))break;
      if(len<.01)continue;
      const count=ceil(len/.7),u=dx/len,v=dz/len;
      for(let i=s?1:0;i<=count;i++) {
        const t=i/count,x=a+dx*t,z=b+dz*t;
        const y=occupied(x,z,.55) || bay && along(x,z,u,v,bay,.7) ? null : surface(x,z,false,true);
        const lo=y==null?null:surface(x-.1*v,z+.1*u,false,true);
        const hi=y==null?null:surface(x+.1*v,z-.1*u,false,true);
        const ok=y!=null && lo!=null && hi!=null && abs(lo-y)<.02 && abs(hi-y)<.02;
        const prev=points.at(-1);
        if(!ok || prev && abs(y-prev.y)>.16*len/count+.02) {
          emit(points,path);
          points=[];
        }
        if(ok)points.push({x,z,y,s:s+len*t});
      }
      s+=len;
    }
    emit(points,path);
  }
  // Older city lines can describe different movements through the same
  // junction. Prefer a group of three supported curves over a stray dash.
  // A separately surveyed bus line can run beside a white one.
  return (x,z,u,v,bus)=>{
    let first,second;
    for(const p of segments) {
      if(abs(x-p[0])>15 || abs(z-p[1])>15)continue;
      if(along(x,z,u,v,p,bus?(p[4]?3:.55):5))return true;
      if(bus || p[5]===first || p[5]===second || hypot(x-p[0],z-p[1])>10)continue;
      if(!first)first=p[5];
      else if(!second)second=p[5];
      else return true;
    }
    return false;
  };
}
