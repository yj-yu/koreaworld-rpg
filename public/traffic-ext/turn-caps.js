// Short paired B2 501s between a stop line and a marked U-turn opening.
// Require a different B2 525 endpoint on each side of the stop, and
// match the 502 along its tangent. A plain median gap is not sufficient.
import {paintStroke,simplifyStroke} from './guide-curves.js';
const {abs,ceil,hypot,max,min}=Math;

export function turnCaps({lanes,stops,survey}) {
  if(!survey?.turns?.length || !survey.paths?.length || !stops?.length)return;
  const short=[];
  for(const row of lanes||[])if(row && row[4]===501 && row[5]===111) {
    const [x,z,X,Z]=row;
    const d=hypot(X-x,Z-z);
    if(d>2 && d<9)short.push({x,z,X,Z,d,u:(X-x)/d,v:(Z-z)/d});
  }
  if(short.length<2)return;
  const ends=[],atGuide=(x,z)=>survey.paths.find(p=>
    hypot(x-p[1],z-p[2])<.16 || hypot(x-p.at(-2),z-p.at(-1))<.16);
  for(const p of survey.turns)for(const step of [1,-1]) {
    const i=step>0?1:p.length-2,x=p[i],z=p[i+1];
    const dx=p[i+2*step]-x,dz=p[i+1+2*step]-z,d=hypot(dx,dz);
    if(d<1.5)continue;
    const u=dx/d,v=dz/d;
    let a,b,ambiguous=false;
    for(const q of short) {
      const dot=q.u*u+q.v*v;
      if(dot>.985 && hypot(q.X-x,q.Z-z)<.46) {
        if(a)ambiguous=true;
        a=q;
      }
      if(dot<-.985 && hypot(q.x-x,q.z-z)<.46) {
        if(b)ambiguous=true;
        b=q;
      }
    }
    if(ambiguous || !a || !b || abs(a.d-b.d)>.58 || a.u*b.u+a.v*b.v>-.995)continue;
    // The two directions can report the same 502 with different
    // segment lengths. Each physical pair of 501s is painted once.
    if(ends.some(e=>e.a===a || e.b===b))continue;
    const w=(a.x-b.X)*v-(a.z-b.Z)*u,W=(a.X-b.x)*v-(a.Z-b.z)*u;
    const first=atGuide(a.x,a.z),second=atGuide(b.X,b.Z);
    if(w*W<=0 || min(abs(w),abs(W))<.19 || max(abs(w),abs(W))>.55 ||
        !first || !second || first===second)continue;
    const X=(a.x+b.X)/2,Z=(a.z+b.Z)/2;
    if(!stops.some(([A,B,C,D])=>min(hypot(A-X,B-Z),hypot(C-X,D-Z))<.38 &&
        abs((A-C)*v-(B-D)*u)>.97*hypot(A-C,B-D)))continue;
    ends.push({x,z,u,v,a,b,anchors:[]});
  }
  if(ends.length)return ends;
}

// Ease only the approach into the unpainted box. The station on the
// U-turn side has a measured position. A default centre inside the
// junction should not pull that end of the white dashes sideways.
export function pinBays(caps,P,rows,hw,n,start,pos,width) {
  for(const {x,z,u,v,anchors} of caps)for(let i=0;i<rows.length;i++) {
    const row=rows[i];
    if(!row?.bay?.open || row.bus)continue;
    const a=3*(start+i*n),b=a+3*(n-1);
    const nx=(pos[a]-pos[b])/width,nz=(pos[a+2]-pos[b+2])/width;
    const dx=P[i][0]+nx*(row.target-hw)-x,dz=P[i][1]+nz*(row.target-hw)-z;
    if(hypot(dx,dz)>4 || abs(dx*v-dz*u)>.25 || abs(u*nz-v*nx)<.97)continue;
    const step=u*nz>v*nx?-1:1;
    anchors.push({row,step,target:row.target});
    let anchored=i;
    for(let j=i+step;rows[j];j+=step) {
      const q=rows[j];
      if(q.bus || q.opening || q.tentative || !q.wide || hypot(P[j][0]-P[i][0],P[j][1]-P[i][1])>22)break;
      const prev=rows[anchored].target,d=.2*hypot(P[j][0]-P[anchored][0],P[j][1]-P[anchored][1]);
      q.target=max(prev-d,min(prev+d,q.target));
      anchored=j;
    }
  }
}

export function paintCaps(caps,{out,base,limit,surface,occupied}) {
  for(const {a,b,anchors} of caps) {
    // A simplified road tile may carry just one arm, or its centre
    // may miss the survey by several metres. Both final lane frames
    // must still meet this opening, including after smoothing.
    let sides=0;
    for(const {row,step,target} of anchors)if(abs(row.target-target)<.2)sides|=step>0?1:2;
    if(sides!==3)continue;
    const strokes=[];
    for(const [x,z,u,v,d] of [[a.x,a.z,a.u,a.v,a.d],[b.X,b.Z,-b.u,-b.v,b.d]]) {
      const path=[],n=ceil(d/.28);
      for(let i=0;i<=n;i++) {
        const s=d*i/n,X=x+u*s,Z=z+v*s;
        if(s<.38 || occupied(X,Z,.12)) {
          if(s<.7)continue;
          break;
        }
        const y=surface(X,Z,false,true,null,true);
        if(y==null || path.length && abs(path.at(-1).y-y)>.16*d/n+.02)break;
        const lo=surface(X-.08*v,Z+.08*u,false,true);
        const hi=surface(X+.08*v,Z-.08*u,false,true);
        if(lo==null || hi==null || abs(y-lo)>.02 || abs(y-hi)>.02)break;
        path.push({x:X,y,z:Z,s});
      }
      if(path.length>2 && path.at(-1).s>=d-1.2)strokes.push(simplifyStroke(path));
    }
    if(strokes.length===2 && out.detail.length+2*(strokes[0].length+strokes[1].length)<=limit)
      for(const points of strokes)paintStroke(out,base,points,.075,3,[.70,.44,.03]);
  }
}
