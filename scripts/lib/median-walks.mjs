const {abs,hypot,min,max,round}=Math;
const cm=x=>round(x*100)/100,axis=x=>round(x*1e6)/1e6;

// A few platforms have only municipal points, with no pedestrian
// polygons. Demand both measured stop bars and a break between two
// surveyed bus medians. The points set the walk axis. The stops set
// the outer edges and limit the estimated depth of the paired bands.
export function medianWalks(city,{crossings,stops,survey},tx,tz) {
  const split=city.filter(([,,kind])=>kind.startsWith('이단')),out=[];
  for(let i=0;i<split.length;i++)for(let j=i+1;j<split.length;j++) {
    const [a,b]=split[i],[A,B]=split[j],len=hypot(A-a,B-b);
    const x=(a+A)*.5,z=(b+B)*.5;
    if(len<9 || len>25 || abs(x-tx*500-250)>262 || abs(z-tz*500-250)>262)continue;
    const u=(B-b)/len,v=(a-A)/len;
    const at=(X,Z)=>[(X-x)*u+(Z-z)*v,(Z-z)*u-(X-x)*v];
    if(crossings.some(([X,Z,U,V,w])=>{
      const [t,s]=at(X,Z);
      return abs(t)<6.25 && abs(s)<len*.65+w && abs(U*u+V*v)>.91;
    }))continue;
    const ends=[null,null];
    let through=false;
    for(const p of survey.medians)for(let k=4;k<p.length;k+=2) {
      const [l,d]=at(p[k-2],p[k-1]),[r,e]=at(p[k],p[k+1]);
      if(abs(r-l)<.962*hypot(r-l,e-d) || max(abs(d),abs(e))>16)continue;
      if(l*r<=0){through=true;continue;}
      const [t,s]=abs(l)<abs(r)?[l,d]:[r,e],h=+(t>0);
      if(abs(t)>14 || abs(s)>.34*len)continue;
      if(!ends[h] || abs(t)<abs(ends[h][0]))ends[h]=[t,s];
    }
    if(through || ends.some(q=>!q || abs(q[0])<1))continue;
    const [[t,s],[T,S]]=ends;
    if(abs(s-S)>1.9 || T-t>24 || T-t<7.2)continue;
    // Leave 3.6 m on both sides of the estimated centre. The edge
    // of a stripe can cover the last half metre of a yellow line.
    const shift=min(T-3.6,max(t+3.6,0));
    if(abs(shift)>2.6)continue;
    let lo=Infinity,hi=-Infinity,depth=4.1,left=false,right=false;
    for(const [a,b,A,B] of stops) {
      const [l,d]=at(a,b),[r,e]=at(A,B),L=hypot(r-l,e-d),m=(l+r)*.5;
      if(L<2.2 || abs(r-l)>.29*L || abs(m-shift)>15 || abs(m-shift)<4 || abs(d+e)>len*2.48)continue;
      left ||= m<0 && max(d,e)>len*.45;
      right ||= m>0 && min(d,e)<-len*.45;
      lo=min(lo,d,e);
      hi=max(hi,d,e);
      depth=min(depth,abs(l-shift)-.65,abs(r-shift)-.65);
    }
    if(!left || !right || lo>-len/2 || hi<len/2 || hi-lo>45 || depth<2.8)continue;
    const mid=(hi+lo)*.5;
    out.push([cm(x-v*mid+shift*u),cm(z+u*mid+shift*v),axis(u),axis(v),cm((hi-lo)*.5-.3),cm((depth-.2)*.5),1,
      cm(x+u*t-v*s),cm(z+v*t+u*s),cm(x+u*T-v*S),cm(z+v*T+u*S)]);
  }
  return out;
}
