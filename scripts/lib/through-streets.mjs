import {accessClearance} from './platform-walks.mjs';

// A minor street can share a node with one carriageway of a divided
// avenue. Confirm that the two opposing A2 bus lanes and their B2
// centre lines pass the mouth without a junction or median opening.
const {abs,hypot,min,max,round}=Math;
function throughAxis(paths,x,z,u,v,hw) {
  const pieces=[];
  for(const p of paths)for(let i=4;i<p.length;i+=2) {
    const A=p[i-2]-x,B=p[i-1]-z,C=p[i]-x,D=p[i+1]-z;
    const t=u*A+v*B,s=u*C+v*D,lo=min(t,s),hi=max(t,s);
    if(lo>13 || hi< -13 || hi-lo<.001)continue;
    const l=A*v-B*u,r=C*v-D*u;
    if(abs(l-r)>.28*(hi-lo) || min(l,r)<4 || max(l,r)>hw+10)continue;
    pieces.push({lo,hi,l:t<s?l:r,r:t<s?r:l});
  }
  pieces.sort((a,b)=>a.lo-b.lo);
  let end=-12,offset,dist;
  for(const {lo,hi,l,r} of pieces) {
    if(lo>end+.35 || hi<=end)continue;
    if(offset!=null && abs(offset-l)>.5)return;
    if(lo<=.35 && hi>=-.35)dist=l-lo*(r-l)/(hi-lo);
    end=hi;
    offset=r;
    if(end>=12)return dist;
  }
}

export function throughStreets(roads,hd,city) {
  const segments=[],arms=[],result=[];
  roads.forEach(({c,w,pts:p,flags:f},id)=>{
    if(c<1 || c>4 || f&1 || !p)return;
    const main=c<=3 && w>=9 && (f===6 || f===2 || f===10);
    if(!main && !(c>=3 && w<=8.5 && (f===0 || f===2)))return;
    for(let j=0;j<p.length-2;j+=2) {
      const [x,z,X,Z]=p.slice(j,j+4),d=hypot(X-x,Z-z);
      if(d<1)continue;
      const u=(X-x)/d,v=(Z-z)/d;
      if(main)segments.push({id,x,z,X,Z,u,v,w,c});
      else {
        if(j===0)arms.push({id,x,z,u,v});
        if(j===p.length-4)arms.push({id,x:X,z:Z,u:-u,v:-v});
      }
    }
  });
  const stops=hd.stops.concat(hd.border?.filter(p=>p.length===4)||[]);
  for(const {id,x,z,u:U,v:V} of arms) {
    const first=segments.filter(s=>x===s.X && z===s.Z);
    const next=segments.filter(s=>x===s.x && z===s.z);
    if(first.length!==1 || next.length!==1)continue;
    const [a]=first,[b]=next;
    if(a.c!==b.c || a.u*b.u+a.v*b.v<.962)continue;
    const dx=a.u+b.u,dz=a.v+b.v,len=hypot(dx,dz),u=dx/len,v=dz/len;
    // Only outward branches. A link across the median is a junction.
    if(u*V-v*U<.85)continue;
    const hw=max(a.w,b.w)/2,dist=throughAxis(hd.survey.medians,x,z,u,v,hw);
    if(!dist)continue;
    const near=(a,b)=>{
      const t=(a-x)*u+(b-z)*v,s=(b-z)*u-(a-x)*v;
      return abs(t)<=17 && s<hw+2 && s> -dist-2.5;
    };
    // Preserve worker crossings if a source could describe the same
    // arm, even when the measured mark fails to reach the pavement.
    const keep=hd.crossings.some(([A,B,Q,R])=>abs(Q*u+R*v)>.8 && near(A,B)) ||
      stops.some(([A,B,C,D])=>abs((C-A)*u+(D-B)*v)<hypot(C-A,D-B)*.5 && near((A+C)*.5,(B+D)*.5)) ||
      city.some(([A,B])=>near(A,B));
    result.push([id,a.id,b.id,round(x*10)/10,round(z*10)/10,
      round(u*1e4)/1e4,round(v*1e4)/1e4,round(dist*100)/100,+keep]);
  }
  return result;
}

// SXWK ignores roads narrower than 6 m. A crossing at a T can snap
// to the avenue instead. Follow the connected branch for the full
// depth of a walk, including a split in the road at the kerb.
function branch(roads,r,x,z,u,v) {
  const path=[[x,z,0]],seen=new Set();
  const touches=(p,a,b)=>p[0]===a && p[1]===b || p.at(-2)===a && p.at(-1)===b;
  while(r && !seen.has(r)) {
    seen.add(r);
    const [a,b]=path.at(-1),p=r.pts;
    const step=hypot(p[0]-a,p[1]-b)<.1?2:-2;
    if(step<0 && hypot(p.at(-2)-a,p.at(-1)-b)>.1)return;
    for(let k=step>0?2:p.length-4;k>=0 && k<p.length;k+=step) {
      const [X,Z,d]=path.at(-1),dx=p[k]-X,dz=p[k+1]-Z,l=hypot(dx,dz);
      if(l<.01 || u*dz-v*dx<.8*l || d>=23)break;
      path.push([p[k],p[k+1],d+l]);
    }
    const [X,Z,d]=path.at(-1);
    if(d>=23 || !touches(p,X,Z))break;
    const next=roads.filter(s=>!seen.has(s) && s.c===r.c && s.w===r.w &&
      s.flags===r.flags && touches(s.pts,X,Z));
    if(next.length!==1)break;
    r=next[0];
  }
  return d=>{
    if(d>=0)for(let i=1;i<path.length;i++) {
      const [A,B,L]=path[i];
      if(L<d)continue;
      const [a,b,l]=path[i-1],t=(d-l)/(L-l);
      return [a+t*(A-a),b+t*(B-b)];
    }
  };
}

// A registered side crossing cannot explain a stop or a second
// crossing on the avenue. A bar entirely beyond the measured median
// belongs to the opposing carriageway.
export function sideCrossing([id,i,j,x,z,u,v,dist],ch,hd,city) {
  const r=ch.roads[id],hw=max(ch.roads[i].w,ch.roads[j].w)/2,w=r.w/2;
  if(r.c<3 || r.c>4 || w>4 || r.flags&~2)return;
  const t=(a,b)=>(a-x)*u+(b-z)*v,s=(a,b)=>(b-z)*u-(a-x)*v;
  const near=(a,b)=>abs(t(a,b))<=17 && s(a,b)>-dist-2.5 && s(a,b)<hw+2;
  const points=city.filter(([a,b])=>near(a,b) ||
    abs(t(a,b))<w+2 && s(a,b)>=hw+2 && s(a,b)<hw+8);
  if(points.length!==1)return;
  const [[a,b,kind]]=points;
  if(!/^일단/.test(kind) || abs(t(a,b))>w+2 || s(a,b)<hw-1)return;
  const bars=hd.stops.concat(hd.border?.filter(p=>p.length===4)||[]);
  if(bars.some(([a,b,A,B])=>abs(t(a,b)-t(A,B))<.5*hypot(a-A,b-B) &&
      near((a+A)/2,(b+B)/2) && max(s(a,b),s(A,B))>-dist+.35))return;
  if(hd.crossings.some(([X,Z,U,V])=>abs(U*u+V*v)>.8 && near(X,Z)))return;
  const at=branch(ch.roads,r,x,z,u,v);
  const p=at?.(1);
  if(!p)return;
  const dx=p[0]-x,dz=p[1]-z;
  if(abs((a-x)*dz-(b-z)*dx)>min(4,w+1.4))return;
  const mapped=hd.crossings.filter(([A,B])=>hypot(A-a,B-b)<6);
  if(mapped.length) {
    const [[A,B,Q,R]]=mapped;
    if(mapped.length===1 && hypot(A-a,B-b)<2 && abs(Q*dx+R*dz)>.96)return [A,B];
    return;
  }
  // Fit a straight band to the chord over its own 3.6 m depth. Stop
  // before a fork and skip a bend if its midpoint misses by over 20 cm.
  const clear=accessClearance(ch,a,b),q=dx*(a-x)+dz*(b-z),h=1.8;
  for(let k=0;k<=35;k++) {
    const d=q+k*.1;
    const left=at(d-h),right=at(d+h);
    if(!left || !right)return;
    const [X,Z]=at(d),ax=right[0]-left[0],az=right[1]-left[1],l=hypot(ax,az);
    if(l<3.55 || hypot(X-(left[0]+right[0])/2,Z-(left[1]+right[1])/2)>.2)continue;
    const U=ax/l,V=az/l;
    if(abs(U*u+V*v)>.52)return;
    if(!clear(X,Z,U,V,w,h))continue;
    const along=(a,b)=>(a-X)*U+(b-Z)*V,across=(a,b)=>(a-X)*V-(b-Z)*U;
    const overlap=(f,k,a,b,A,B)=>min(f(a,b),f(A,B))<=k && max(f(a,b),f(A,B))>=-k;
    if(bars.some(p=>overlap(along,h+.6,...p) && overlap(across,w,...p)))return;
    return [round(X*100)/100,round(Z*100)/100,round(U*1e6)/1e6,round(V*1e6)/1e6,round(w*100)/100,h,0];
  }
}
