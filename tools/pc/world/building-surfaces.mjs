import earcut from '../../../public/app-ext/earcut.js';
import { pip,segD } from '../../../src/street-props.js';

const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function area(points) {
  let s=0;
  for(let i=2;i<points.length;i++) s+=cross(points[0],points[i-1],points[i]);
  return Math.abs(s*.5);
}

// Use actual concave outlines, not a bounding rectangle or a convex hull.
export function footprint(pts) {
  const points=[];
  for(let i=0;i<pts.length;i+=2) points.push([pts[i],pts[i+1]]);
  const surface=area(points);
  if(surface<1) return;
  const index=earcut(pts),triangles=[];
  let total=0;
  for(let i=0;i<index.length;i+=3) {
    const tri=[points[index[i]],points[index[i+1]],points[index[i+2]]];
    const signed=cross(...tri);
    if(signed<0) tri.reverse();
    total+=Math.abs(signed)*.5;
    triangles.push(tri);
  }
  if(Math.abs(surface-total)>.001) return;
  return {points,triangles,area:surface};
}
function clip(poly,a,b) {
  const result=[];
  let p=poly.at(-1);
  if(!p) return result;
  let s=cross(a,b,p);
  for(const q of poly) {
    const t=cross(a,b,q);
    if(s*t<0) {
      const f=s/(s-t);
      result.push([p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])]);
    }
    if(t>=0) result.push(q);
    s=t;
    p=q;
  }
  return result;
}
function covered(tri,ring) {
  let sum=0;
  for(const [a,b,c] of ring.triangles) sum+=area(clip(clip(clip(tri,a,b),b,c),c,a));
  return sum;
}
export function overlapArea(a,b) {
  return a.triangles.reduce((sum,t)=>sum+covered(t,b),0);
}

function enclosure(pts,x,z) {
  if(pip(x,z,pts)) return true;
  for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2)
    if(segD(x,z,pts[j],pts[j+1],pts[i],pts[i+1])<.001) return true;
  return false;
}
// Test each interval between true crossings, including reflex corners.
// Merely checking the endpoints would hide a wall spanning a courtyard.
function contained(a,b,ring,pts) {
  const marks=[0,1],x=b[0]-a[0],z=b[1]-a[1],q=x*x+z*z;
  if(q<.0001) return false;
  let p=ring.points.at(-1),s=cross(a,b,p);
  for(const next of ring.points) {
    const t=cross(a,b,next);
    if(s*t<0 || s===0) {
      const f=s===0?0:s/(s-t);
      const u=p[0]+(next[0]-p[0])*f-a[0],v=p[1]+(next[1]-p[1])*f-a[1];
      if(u*x+v*z>0 && u*x+v*z<q) marks.push((u*x+v*z)/q);
    }
    p=next;s=t;
  }
  marks.sort((l,r)=>l-r);
  for(let i=1;i<marks.length;i++) {
    const f=(marks[i]+marks[i-1])*.5;
    if(!enclosure(pts,a[0]+x*f,a[1]+z*f)) return false;
  }
  return true;
}
function close(a,b,r) {
  return (a[0]-b[0])**2+(a[1]-b[1])**2<=r*r;
}
function owner(row,points,cap,hi) {
  if(cap) return Math.abs(hi-row.c.top)<.002 &&
    points.every(p=>row.ring.points.some(q=>close(p,q,.001)));
  if(hi>row.c.top+.002) return false;
  // The source can inset a crowded edge 5 cm. Require both full ends of
  // that edge. Interior details, parapets and unrelated short faces stay.
  let a=row.ring.points.at(-1);
  for(const b of row.ring.points) {
    if((close(points[0],a,.085) && close(points[1],b,.085)) ||
       (close(points[0],b,.085) && close(points[1],a,.085))) return true;
    a=b;
  }
  return false;
}
function buried(row,primary,points,cap,lo,hi,nx,nz) {
  // top - source height is a conservative interior floor on slopes.
  // A steeper ground constraint can raise it but never lower it.
  if(lo<row.c.top-row.b.h-.001 || hi>row.c.top+.001) return false;
  if(cap) {
    if(primary && hi>=row.c.top-.001) return false;
    const A=area(points);
    return A>1e-5 && Math.abs(A-covered(points,row.ring))<A*1e-7;
  }
  if(!contained(points[0],points[1],row.ring,row.c.pts)) return false;
  if(!primary) return true;
  // Never remove both coincident outside faces. A preferred wall may
  // only disappear when its entire outward sample is also inside.
  const offset=([x,z])=>[x+.13*nx,z+.13*nz];
  return contained(offset(points[0]),offset(points[1]),row.ring,row.c.pts);
}

function omit(part,targets) {
  if(!part?.idx?.length) return part;
  const {pos:p,norm:n,idx}=part;
  let drop;
  const coincident=new Map();
  const mark=i=>(drop??=new Uint8Array(idx.length/3))[i/3]=1;
  for(let i=0;i<idx.length;i+=3) {
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3,cap=n[a+1]>.9999;
    let ambiguous=false;
    if(cap || Math.abs(n[a+1])<.0001) {
      for(const [record,others] of targets) {
        const r=record.c;
        if(p[a]<r.x0-.09 || p[a]>r.x1+.09 || p[a+2]<r.z0-.09 || p[a+2]>r.z1+.09) continue;
        const hi=Math.max(p[a+1],p[b+1],p[c+1]),lo=Math.min(p[a+1],p[b+1],p[c+1]);
        const pts=[[p[a],p[a+2]],[p[b],p[b+2]],[p[c],p[c+2]]];
        if(!cap && close(pts[0],pts[1],.001)) pts[1]=pts[2];
        if(!owner(record,pts,cap,hi)) continue;
        // A shared edge is ambiguous until the same oriented triangle
        // appears twice. Keep the preferred occurrence in worker order.
        for(const {other,preferred} of others) {
          if(owner(other,pts,cap,hi)) {
            const key=[a,b,c].map(j=>p[j]+','+p[j+1]+','+p[j+2]).sort().join('/')+
              '/'+n[a]+','+n[a+1]+','+n[a+2];
            const prior=coincident.get(key);
            if(prior==null) coincident.set(key,i);
            else if(preferred===(record.i<other.i)) mark(i);
            else {mark(prior);coincident.set(key,i);}
            ambiguous=true;
            break;
          }
          if(buried(other,preferred,pts,cap,lo,hi,n[a],n[a+2])) {mark(i);break;}
        }
        if(ambiguous || drop?.[i/3]) break;
      }
    }
  }
  if(!drop) return part;
  const next=new idx.constructor(idx.length-3*drop.reduce((a,b)=>a+b,0));
  let kept=0;
  for(let i=0;i<idx.length;i+=3) if(!drop[i/3]) {
    next[kept++]=idx[i];next[kept++]=idx[i+1];next[kept++]=idx[i+2];
  }
  return {...part,idx:next};
}

export function exposedFaces(visual,pairs,stats) {
  const targets=new Map();
  function pair(row,other,primary) {
    if(!targets.has(row)) targets.set(row,[]);
    targets.get(row).push({other,preferred:row===primary});
  }
  for(const {a,b,primary} of pairs) {pair(a,b,primary);pair(b,a,primary);}
  const wall=omit(visual.wall,targets),glass=omit(visual.glass,targets);
  if(stats) stats.hidden=((visual.wall?.idx.length??0)-(wall?.idx.length??0)+
     (visual.glass?.idx.length??0)-(glass?.idx.length??0))/3;
  return wall===visual.wall && glass===visual.glass?visual:{...visual,wall,glass};
}
