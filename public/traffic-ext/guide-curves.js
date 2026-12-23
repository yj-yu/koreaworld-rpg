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
// The road shader widens lines that are thinner than a pixel (data/shaders/streamer-shaders/misc.gl.5.glsl). A thin line tells it
// the way across, x and z of unit length, and how many metres the vertex lies off its middle. Kept in the normal, whose tilt of
// 0.2 degrees no light shows, so that roads need no further vertex data. Every number survives 16 bits an axis between -1 and 1
// (src/shell-pool.js).
export const lineNormal=(x,z,u)=>[x*.004,.98+u*.1,z*.004];
export function paintStroke(out,base,kept,width,code,rgb=white,guide) {
  for(let i=0;i<kept.length;i++) {
    const {x,y,z,s}=kept[i],a=kept[max(i-1,0)],b=kept[min(i+1,kept.length-1)];
    const scale=width/max(.01,hypot(b.x-a.x,b.z-a.z)),dx=(b.z-a.z)*scale,dz=(a.x-b.x)*scale;
    const n=base+out.detail.length;
    out.pos.push(x-dx,y,z-dz,x+dx,y,z+dz);
    out.norm.push(...lineNormal(dx/width,dz/width,-width),...lineNormal(dx/width,dz/width,width));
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

// B2 records the junction path as white even where A058_L 017/002
// identifies a bus guide. Take the colour from the city only on a
// through path from a blue 504 to the other arm's short 531 cap.
const cityOnly=-2;
export function busGuide(path,lanes,arms=[]) {
  const [,a,b]=path,A=path.at(-2),B=path.at(-1);
  const dx=A-a,dz=B-b,L=hypot(dx,dz);
  const close=(x,z)=>abs((x-a)*dz-(z-b)*dx)<2*L && hypot(x-a,z-b)<L+3 && hypot(x-A,z-B)<L+3;
  const lane=lanes.findIndex(([x,z,X,Z])=>close(x,z) && close(X,Z));
  if(lane<0)return -1;
  for(let i=3;i<path.length-2;i+=2)if(!close(path[i],path[i+1]))return -1;
  // The municipal line still owns this corridor if the B2 endpoints
  // changed or cached station data predates the opposing approaches.
  const first=arms.find(arm=>arm.paths.some(p=>p[0]===311 && hypot(a-p.at(-2),b-p.at(-1))<.03));
  if(!first || !arms.some(arm=>arm!==first && arm.paths.some(p=>p[0]===211 && p.length===5 &&
    hypot(p[1]-A,p[2]-B)<.03 && hypot(p[1]-p[3],p[2]-p[4])<1)))return cityOnly;
  return lane;
}

export function guideCurves(hd,out,base,limit,surface,occupied,busLanes) {
  const segments=[],bay=hd.station?.turn;
  function along(x,z,ux,uz,[a,b,A,B],d) {
    const dx=A-a,dz=B-b,l=hypot(dx,dz);
    if(abs(dx*ux+dz*uz)<.9*l)return false;
    const t=((x-a)*dx+(z-b)*dz)/l;
    return t>=-d && t<=l+d && abs((x-a)*dz-(z-b)*dx)<l*d;
  }
  function emit(points,path,bus) {
    if(points.length<2 || points.at(-1).s-points[0].s<.35)return;
    const kept=simplifyStroke(points);
    if(out.detail.length+kept.length*2>limit)return;
    paintStroke(out,base,kept,.1,4,bus?blue:white,{segments,path});
  }
  for(const path of hd.survey.paths) {
    let bus=path[0]===1;
    if(!bus && busLanes) {
      const lane=busGuide(path,busLanes,hd.station.busArms);
      if(lane===cityOnly)continue;
      bus=lane>=0;
    }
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
          emit(points,path,bus);
          points=[];
        }
        if(ok)points.push({x,z,y,s:s+len*t});
      }
      s+=len;
    }
    emit(points,path,bus);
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
