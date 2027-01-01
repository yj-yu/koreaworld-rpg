// Only inside a measured intersection. Two opposite A2 pairs must cross
// all the way from one B2 stop to the other at the end of a bus pair.
// Use the second lanes as bounds, not a nominal width for the avenue.
const {abs,hypot,min,max,round}=Math;
const cm=x=>round(100*x)/100;

// Samgakji. Four corners of B3 524 B3198F020114. The other vertices
// stay within 4 cm of these edges (checked in fit-median-routes).
export const keepClear=[[-494.28,3589.98],[-465.56,3611.97],[-478.71,3628],[-506.4,3606.86]];

function box(hd,X,Z,u,v) {
  let near,far,length,inset,finish;
  const bars=[];
  for(const bar of hd.stops) {
    const [a,b,c,d]=bar;
    const t=(a-X)*u+(b-Z)*v,s=(b-Z)*u-(a-X)*v;
    const T=(c-X)*u+(d-Z)*v,S=(d-Z)*u-(c-X)*v;
    if(abs(t-T)>.25*abs(s-S) || abs(s-S)<7 || min(abs(s),abs(S))>1)continue;
    const at=abs(s)<abs(S)?t:T,side=abs(s)>abs(S)?s:S;
    if(abs(at)<2) {
      if(near)return;
      near=side;
      bars.push(bar.join(','));
      // The paired road already carries the approach bar. Begin the
      // fill beyond its 22.5 cm half-depth and allow 4.5 cm for rounding.
      inset=min(1,max(0,max(t,T)+.27));
    }
    if(at>16 && at<34) {
      if(far)return;
      far=side;
      bars.push(bar.join(','));
      length=at;
      finish=min(t,T)-.27;
    }
  }
  if(!(near>0 && far<0))return;
  const lanes=[[],[]];
  for(const [a,b,c,d,lane] of hd.movements||[]) {
    if(lane!==1 && lane!==2)continue;
    const t=(a-X)*u+(b-Z)*v,T=(c-X)*u+(d-Z)*v;
    const s=(b-Z)*u-(a-X)*v,S=(d-Z)*u-(c-X)*v;
    if(abs(min(t,T))>2 || abs(max(t,T)-length)>2 || abs(s-S)>1.8 ||
        min(abs(s),abs(S))<3 || (T-t)*s<=0)continue;
    const side=lanes[+(s>0)];
    if(side[lane-1])return;
    side[lane-1]=[abs(s),abs(S)];
  }
  const width=[];
  for(const [first,second] of lanes) {
    if(!first || !second || first.some((d,i)=>second[i]-d<2.45 || second[i]-d>4.4))return;
    width.push(min(...second)-.35);
  }
  const [left,right]=width;
  if(left> -far || right>near || max(left,right)>11)return;
  const covers=(a,b,r)=>{
    const t=(a-X)*u+(b-Z)*v,s=(b-Z)*u-(a-X)*v;
    return t>=-r && t<=length+r && s>=-left-r && s<=right+r;
  };
  for(const [a,b,,,w] of hd.crossings||[])if(covers(a,b,w))return;
  for(const {profile} of hd.survey.platforms||[])
    if(profile.some(([a,b,c,d])=>covers(a,b,1) || covers(c,d,1)))return;
  // Match the entire independent city 014 loop before widening the
  // support. Keep the old limits if any surface or city row is missing.
  const zone=(hypot(X+495.78,Z-3618.58)<.04 || hypot(X+480,Z-3597.5)<.04) &&
    keepClear.every(([x,z],i)=>{
      const [a,b]=keepClear[(i+1)%4];
      return hd.city?.some(([c,d,e,f,k])=>k===14 && hypot(c-x,d-z)<2.4 && hypot(e-a,f-b)<2.4);
    });
  const offsets=zone && keepClear.map(([x,z])=>(z-Z)*u-(x-X)*v);
  const l=zone?-min(...offsets)+.2:left,r=zone?max(...offsets)+.2:right;
  const shift=(r-l)/2;
  // With a complete box the opposite approach also owns its bar.
  const x=X-v*shift,z=Z+u*shift,end=zone?finish:length;
  return {zone,bars:bars.sort().join('/'),axis:[X,Z,cm(length/2)],
    strip:[x+inset*u,z+inset*v,x+end*u,z+end*v,l+r].map(cm)};
}

export function stopBoxes(roads,hd) {
  const out=[];
  for(const p of hd.survey.medians)if(p.refs?.length===0)for(const k of [2,p.length-2]) {
    const j=k===2?4:k-2,X=p[k],Z=p[k+1],dx=X-p[j],dz=Z-p[j+1];
    const d=hypot(dx,dz),u=dx/d,v=dz/d;
    if(d<3)continue;
    const pair=box(hd,X,Z,u,v);
    if(!pair)continue;
    // The section with both opposing road ends owns the fill, even
    // when the side street itself belongs to an adjacent tile.
    let ends=0;
    for(const {pts:q,w,flags,c} of roads) {
      if(c<1 || c>3 || w<9 || flags!==2 && flags!==6 || q.length<4)continue;
      for(const start of [true,false]) {
        const i=start?0:q.length-2,m=start?2:i-2,a=q[i]-X,b=q[i+1]-Z;
        const t=u*a+v*b,s=u*b-v*a;
        const A=q[i]-q[m],B=q[i+1]-q[m+1];
        if(t>2 && abs(t-pair.axis[2])<=7.5 && abs(s)>=w/2 && abs(s)<=w/2+10 &&
          (start?s<0:s>0) && A*u+B*v>.98*hypot(A,B))ends|=start?1:2;
      }
    }
    if(ends===3 && !out.some(r=>hypot(r.axis[0]-X,r.axis[1]-Z)<2))out.push(pair);
  }
  return out;
}
