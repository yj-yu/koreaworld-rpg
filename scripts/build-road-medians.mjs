// Print an offline candidate with node scripts/build-road-medians.mjs tx tz.
// Review from both approaches before adding a row to MEDIANS. No downloads.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { decodeChunk } from '../src/chunk-decode.js';
import { hdNear } from '../public/traffic-ext/hd-roads.js';
import { paintKey } from '../public/traffic-ext/paint-key.js';
import { medianSignature } from '../public/structs/road-paint.js';

const {abs,max,min,hypot,round}=Math;
const key=r=>paintKey(r.c,r.w,r.flags,r.pts);
const unit=({pts:[x,z,u,v]})=>{const L=hypot(u-x,v-z);return [(u-x)/L,(v-z)/L,L];};
const fixed=(x,n=1000)=>round(x*n)/n;
const straight=r=>r?.pts?.length===4 && r.flags===2 && (r.c===1 || r.c===2) && r.w>=9 && r.w<=16;

// Only whole ribbons can share a new material code. Changing it halfway
// through a triangle interpolates flags and would invent bus markings.
export function compileMedian(ch,hd,a,b) {
  if(!straight(a)||!straight(b)||a.c!==b.c || !hd?.links || !hd.lanes || !hd.stops || !hd.crossings || !hd.bumps)return;
  const [ax,az,al]=unit(a),[bx,bz,bl]=unit(b);
  if(min(al,bl)<60 || ax*bx+az*bz>-.9998)return;
  const l=hypot(ax-bx,az-bz),dx=(ax-bx)/l,dz=(az-bz)/l;
  const [x,z]=a.pts;
  const along=(u,v)=>(u-x)*dx+(v-z)*dz, right=(u,v)=>(v-z)*dx-(u-x)*dz;
  const angle=ax*dx+az*dz, slope=(az*dx-ax*dz)/angle;
  const near=a.w/(2*angle),far=right(...b.pts)+slope*along(...b.pts)-b.w/(2*angle);
  const mid=(near+far)/2,half=s=>(near-far)/2+slope*s;
  // The bisector makes the two kerb slopes opposite. The middle stays
  // straight while the width varies. No relation to terrain elevation.
  const project=([u,v,r,t,k,h])=>{
    const s=along(u,v),e=along(r,t),d=right(u,v)-mid,g=right(r,t)-mid;
    return {s,e,d,g,k,h,lo:min(s,e),hi:max(s,e),at:q=>d+(q-s)*(g-d)/(e-s)};
  };
  const A=project(a.pts),B=project(b.pts);
  const first=max(A.lo,B.lo),last=min(A.hi,B.hi);
  if(abs(A.lo-B.lo)>6||abs(A.hi-B.hi)>6)return;
  for(const s of [first,last]){
    const overlap=(a.w+b.w)/angle-2*half(s);
    if(half(s)<6.1 || overlap<1 || overlap>6)return;
    const x0=x+s*dx-mid*dz-500*ch.tx,z0=z+s*dz+mid*dx-500*ch.tz;
    if(min(x0,z0,500-x0,500-z0)<half(s)+16)return;
  }
  // The same two stop bars must anchor different sides, leaving no route
  // ambiguity at the ends and no further stops within the approach.
  const stops=hd.stops.map(project).filter(p=>p.hi>first&&p.lo<last&&min(p.d,p.g)<half(p.s)&&max(p.d,p.g)>-half(p.s));
  if(stops.length!==2)return;
  const [left,rightBar]=stops.sort((p,q)=>p.s-q.s);
  for(const p of stops)if(abs(p.e-p.s)>.6||abs(p.d)>.9||abs(p.g)<.7*half(p.s))return;
  if(left.g>=0||rightBar.g<=0)return;
  const start=left.s,end=rightBar.s;
  if(end-start<45||min(start-first,last-end)<5||max(start-first,last-end)>23)return;
  for(const [u,v,ex,ez,w,h] of [...hd.crossings,...hd.bumps]){
    const s=along(u,v),d=right(u,v)-mid,c=abs(ex*dx+ez*dz),t=abs(ex*dz-ez*dx);
    if(abs(d)<=half(s)+w*c+h*t && s+w*t+h*c>=start-2.7 && s-w*t-h*c<=end+2.7)return;
  }
  const enters=(p,pad=0)=>p.lo<end-pad&&p.hi>start+pad&&min(p.d,p.g)<half(p.s)+1&&max(p.d,p.g)>-half(p.s)-1;
  for(const r of ch.roads)if(r!==a&&r!==b&&r.c<=5){
    for(let n=0;n<r.pts.length-3;n+=2){
      const p=project(r.pts.slice(n,n+4)),m=r.w/2+1;
      if(p.lo<end+m&&p.hi>start-m&&min(p.d,p.g)<half(p.s)+m&&max(p.d,p.g)>-half(p.s)-m)return;
    }
  }
  const ctr=[[],[]],links=[[],[]],white=new Set();
  const straightLine=p=>abs(p.g-p.d)<.08*abs(p.e-p.s);
  for(const r of hd.links) {
    const p=project(r);
    if(!enters(p,.6))continue;
    if(!straightLine(p)||p.k<1||p.k>4||p.h)return;
    if(p.s<p.e ? min(p.d,p.g)<=.6 : max(p.d,p.g)>=-.6)return;
    (links[+(p.s<p.e)][p.k-1]??=[]).push(p);
  }
  const n=links[0].length;
  if(n<2 || n!==links[1].length)return;
  for(const s of [start,end])if((half(s)-.5)/n<2.8 || (half(s)-.5)/n>3.8)return;
  for(const r of hd.lanes) {
    const p=project(r);
    if(!enters(p,.6))continue;
    if(!straightLine(p))return;
    if(p.k===501&&p.h===111)ctr[+(p.s<p.e)].push(p);
    else if(p.k===503&&p.h===212) {
      for(const s of [max(p.lo,start),min(p.hi,end)]){
        const unit=(half(s)-.5)/n,m=round(abs(p.at(s))/unit);
        if(m<1||m>=n||abs(abs(p.at(s))-m*unit)>.8)return;
        white.add(Math.sign(p.at(s))*m);
      }
    } else return;
  }
  if(white.size!==2*(n-1))return;
  // A missing interior segment or branch invalidates the entire pair.
  for(const chain of [...ctr,...links[0],...links[1]]){
    if(!chain?.length)return;
    chain.sort((p,q)=>p.lo-q.lo);
    if(chain[0].lo>start+.6||chain.at(-1).hi<end-.6)return;
    for(let i=1;i<chain.length;i++){
      const p=chain[i-1],q=chain[i];
      if(abs(p.hi-q.lo)>.001||abs(p.at(p.hi)-q.at(q.lo))>.001)return;
    }
  }
  for(const side of links)for(const lane of side)for(const p of lane){
    for(const s of [max(start,p.lo),min(end,p.hi)]) {
      const wanted=(p.k-.5)*(half(s)-.5)/n;
      if(abs(abs(p.at(s))-wanted)>.8)return;
    }
  }
  // Both bars start on surveyed endpoints on opposite sides.
  for(const [j,s] of [start,end].entries()){
    const p=j?ctr[1].at(-1):ctr[0][0];
    if(abs(p.e-s)>.001||abs(p.g-[left,rightBar][j].d)>.001)return;
  }
  for(const q of [...ctr[0],...ctr[1]])for(const s of [max(q.lo,start+.6),min(q.hi,end-.6)]) {
    const [d,g]=ctr.map(list=>list.find(p=>p.lo<=s&&p.hi>=s)?.at(s));
    if(!(g-d>.22&&g-d<1.2&&abs(d+g)<1.4))return;
  }
  const len=end-start;
  return [medianSignature(ch,hd),[key(a),key(b)],fixed(x+start*dx-mid*dz),fixed(z+start*dz+mid*dx),
    fixed(dx,1e7),fixed(dz,1e7),round(10*half(start+len/2)),n,[[0,fixed(len),0,0,fixed(half(start)),fixed(slope,1e7),1.5]]];
}

// One side turns slightly while the opposite side splits at a T junction.
// Never carry a material change through visible paint. A masked 3 m row
// at the start isolates a possible approach extending behind the first arm.
export function compileSplit(ch,hd,a,b,c) {
  if(!hd?.links || !hd.lanes || !hd.stops || !hd.crossings || !hd.bumps)return;
  if(a?.pts.length!==6||b?.pts.length!==6||c?.pts.length!==4)return;
  if(![a,b,c].every(r=>r.flags===2 && r.c===2 && r.w===a.w))return;
  if(a.w<10||a.w>12||b.pts[0]!==c.pts[2]||b.pts[1]!==c.pts[3])return;
  const [x,z]=a.pts,[dx,dz]=unit(a),hw=a.w/2;
  const along=(u,v)=>(u-x)*dx+(v-z)*dz, right=(u,v)=>(v-z)*dx-(u-x)*dz;
  const project=([u,v,r,t,k,h])=>{
    const s=along(u,v),e=along(r,t),d=right(u,v),g=right(r,t);
    return {s,e,d,g,k,h,lo:min(s,e),hi:max(s,e),at:q=>d+(q-s)*(g-d)/(e-s)};
  };
  const A=project(a.pts),D=project(a.pts.slice(2)),B=project(b.pts),C=project(c.pts);
  if(min(A.e,B.s,D.e-B.s)<60||B.e>-.3||B.e< -1||abs(B.s-A.e)>9||abs(D.e-C.s)>4)return;
  if(!(B.s>=A.e&&C.s>=D.e))return;
  const edges=[A,D,B,C];
  for(const p of edges) {
    if(abs(p.g-p.d)>.035*abs(p.s-p.e))return;
    for(const s of [p.s,p.e]){
      const u=x+s*dx-500*ch.tx,v=z+s*dz-500*ch.tz;
      if(min(u,v,500-u,500-v)<30)return;
    }
  }
  const enters=(p,margin=0)=>p.hi>=-margin&&p.lo<=D.e+margin&&min(p.d,p.g)<7+margin&&max(p.d,p.g)>-15-margin;
  // All four side roads must be narrow, orthogonal stubs at the exact
  // start, split or end. Worker pad placement at 6 m then leaves room
  // for a zebra on the outward end and a stop with arrows on the inward end.
  const nodes=[A,B,{s:D.e,d:D.g},C],used=new Set();
  for(const r of ch.roads)if(r!==a&&r!==b&&r!==c&&r.c<=5) {
    for(let i=0;i<r.pts.length-3;i+=2) {
      const p=project(r.pts.slice(i,i+4));
      const at=nodes.find(n=>p.s===n.s && p.d===n.d || p.e===n.s && p.g===n.d);
      if(at && r.w<=8 && !r.flags && r.c>=3 && abs(p.g-p.d)>2*abs(p.e-p.s)) {
        if((p.d+p.g-2*at.d)*(at===A||at===nodes[2]?1:-1)<=0)return;
        used.add(at);
        continue;
      }
      const lo=max(6,p.lo),hi=min(D.e-6,p.hi),m=r.w/2+1;
      if(lo>hi)continue;
      const u=p.s===p.e?p.d:p.at(lo),v=p.s===p.e?p.g:p.at(hi);
      if(min(u,v)<=hw+m && max(u,v)>=-15-m)return;
    }
  }
  if(used.size!==4)return;
  if(hd.stops.some(row=>enters(project(row),2)))return;
  for(const [u,v,,,w,h] of [...hd.crossings,...hd.bumps]){
    if(enters(project([u,v,u,v]),hypot(w,h)+2))return;
  }
  const grouping=new Map();
  for(const rows of [hd.links,hd.lanes])for(const row of rows) {
    const p=project(row);
    if(!enters(p))continue;
    if(abs(p.g-p.d)>.08*abs(p.s-p.e))return;
    if(rows===hd.links ? (p.k!==1&&p.k!==2||p.h) :
      !(p.k===501&&p.h===111||p.k===503&&p.h===212))return;
    const id=Math.sign(p.e-p.s)*p.k;
    if(!grouping.has(id))grouping.set(id,[]);
    grouping.get(id).push(p);
  }
  if(grouping.size!==8)return;
  for(const [id,chain] of grouping) {
    chain.sort((p,q)=>p.lo-q.lo);
    if(chain[0].lo>0||chain.at(-1).hi<(abs(id)===503?D.e-15:D.e))return;
    for(let i=1;i<chain.length;i++){
      const p=chain[i-1],q=chain[i];
      if(abs(p.hi-q.lo)>.001||abs(p.at(p.hi)-q.at(q.lo))>.001)return;
    }
  }
  const sections=[];
  // 6 m pad setback, 3.6 m zebra or 12.2 m pad with arrows. Reserve
  // 1.8 m beyond the paint, including the material's longer edge fade.
  for(const [p,q,start,end] of [[A,B,11.4,B.s-11.4],[D,C,B.s+20,D.e-20]]) {
    const f=r=>(r.g-r.d)/(r.e-r.s),slope=(f(p)+f(q))/2;
    const mid=(p.at(0)+q.at(0)+hw*(hypot(1,f(p))-hypot(1,f(q))))/2;
    if(end-start<35||start<p.lo+2||end>p.hi-2)return;
    let sum=0,span=0;
    for(const [id,lines] of grouping)for(const r of lines) {
      const lo=max(start,r.lo),hi=min(end,r.hi);
      if(hi<=lo)continue;
      for(const s of [lo,hi]) {
        const t=(r.at(s)-mid-s*slope)*Math.sign(id),w=p.at(s)-q.at(s);
        if(w<5||w>8)return;
        const j=abs(id);
        if(j===501){if(t<.05||t>.58)return;}
        else if(j===503){
          if(t<3||t>3.7)return;
          sum+=t*(hi-lo);span+=hi-lo;
        } else if(abs(t-(j-.5)*3.45)>.7)return;
      }
    }
    if(!span)return;
    // Scale the inner columns to measured dashes. The outermost columns
    // stay clamped to the real kerb, independent of the model's shoulders.
    const radius=2*hw/(hw-.5)*sum/span;
    sections.push([fixed(start),fixed(end),fixed(mid),fixed(slope,1e7),fixed(radius),0,3]);
  }
  return [medianSignature(ch,hd),[key(a),key(b),key(c)],fixed(x),fixed(z),fixed(dx,1e7),fixed(dz,1e7),round(10*hw),2,sections,0];
}

// A variable-width corridor has independent stop bars on the two ends,
// a side entrance and already projected HD white dashes. The projection
// budget can change which triangle strips are present. Only emit the
// reviewed cuts for exactly this source and confirm the slot digest again
// on the worker. A new location needs its own projection review.
export function compileCorridor(ch,hd) {
  if(ch.tx!==-1||ch.tz!==-2||!hd?.links||medianSignature(ch,hd)!==2227462288)return;
  const keys=[24620080,2295332707,2451313982,4119216388];
  const paths=keys.map(k=>ch.roads.find(r=>key(r)===k));
  if(!paths.every(Boolean))return;
  const [a,b]=paths,[x,z,X,Z]=a.pts.slice(2),len=hypot(X-x,Z-z),dx=(X-x)/len,dz=(Z-z)/len;
  const along=(u,v)=>(u-x)*dx+(v-z)*dz,right=(u,v)=>(v-z)*dx-(u-x)*dz;
  const point=(p,j)=>[along(p[j],p[j+1]),right(p[j],p[j+1])];
  const [turn,w]=point(b.pts,2);
  const slope=([s,t])=>(t-w)/(s-turn);
  const before=slope(point(b.pts,4))/2,after=slope(point(b.pts,0))/2;
  const mid=(w+a.w/2-b.w/2*hypot(1,2*before))/2;
  const centre=s=>mid+(s-turn)*(s<turn?before:after);

  // Only the full, untapered 4 + 4 through section sets the pitch.
  // At the driveway and fourth-lane merge keep the recorded openings.
  const start=109,end=195,chains=new Map();
  let sum=0,scale=0,links=0;
  for(const rows of [hd.links,hd.lanes])for(const r of rows) {
    const [s,d]=point(r,0),[e,g]=point(r,2),k=r[4],h=r[5];
    // Check all 82 neighbouring links, including the turning pockets and
    // merging lane outside the straight support used for the fit below.
    if(rows===hd.links&&min(s,e)<=270&&max(s,e)>=65&&min(d,g)<=11&&max(d,g)>=-23)
      for(const v of r)links=Math.imul(links^round(v*10),16777619);
    const lo=max(start,min(s,e)),hi=min(end,max(s,e));
    if(lo>hi||min(d,g)>11||max(d,g)< -18)continue;
    if(abs(g-d)>.08*abs(s-e)||s===e)return;
    if(rows===hd.links ? (k<1||k>4||h) : !(k===501&&h===111||k===503&&h===212))return;
    const dir=Math.sign(e-s),at=q=>d+(q-s)*(g-d)/(e-s);
    let slot=0;
    for(const q of [lo,hi]) {
      const t=dir*(at(q)-centre(q));
      if(k===503){
        const n=round(t/3.1);
        if(n<1||n>3||slot&&n!==slot||abs(t-3.1*n)>.65)return;
        sum+=t*n*(hi-lo);scale+=n*n*(hi-lo);
        slot=n;
      } else if(k===501 ? abs(t)>.8 : abs(t-(k-.5)*3.1)>.7)return;
    }
    const id=dir*(k+slot);
    if(!chains.has(id))chains.set(id,[]);
    chains.get(id).push({lo,hi,at});
  }
  if((links>>>0)!==2448125356||chains.size!==16 || !scale)return;
  for(const chain of chains.values()) {
    chain.sort((p,q)=>p.lo-q.lo);
    if(chain[0].lo!==start||chain.at(-1).hi!==end)return;
    for(let i=1;i<chain.length;i++){
      const p=chain[i-1],q=chain[i];
      if(abs(p.hi-q.lo)>.001||abs(p.at(p.hi)-q.at(q.lo))>.001)return;
    }
  }

  // Sejong-daero. The long strip only switches code in the two unpainted
  // junctions. Limits in metres follow actual stop bars at 65.9, 86.4,
  // 247.1 and 265.9. The outer lane tapers at 202.4 and ends at 224.2.
  // The slot masks suppress synthetic stripes only where HD projects.
  // Last three rows are [s0,s1,t0,t1,offset,rate] on those existing
  // white strips. Match a dash boundary without moving a single point.
  // First comes a digest of the projected mask slots. Each strip must
  // still have the same [rows,vertices per row,material including RPL1].
  // Controls are model distances in metres. They are not survey heights.
  const widths=[[134,5,1553],[53,3,881],[43,3,1153.125],[15,3,1009.125]];
  const controls=[872956892,widths,67,254,270,266.15,75,88.5,246.4,220,6.59,
    [[111,28],[217,0],[270,28]],[[102,28],[144,0],[177,16],[183,0],[214.5,8],[270,28]],
    [[81,108,-1,1.2,0,.04],[145,179,-14,-12,.75,0],[179,210,-11,-9,-.93,.03]]];
  return [medianSignature(ch,hd),keys,fixed(x),fixed(z),fixed(dx,1e8),fixed(dz,1e8),
    fixed(turn),fixed(mid,1e5),fixed(before,1e8),fixed(after,1e8),fixed((a.w-1)*scale/(8*sum),1e7),controls];
}

// A straight block facing part of a longer, bent ribbon. The two stop
// bars enclose a crossing, then one auxiliary lane branches away. Only
// use the through section where two surveyed yellow lines and the same
// number of opposing traffic lanes agree. Do not extend around the bend.
export function compileApproach(ch,hd,a,b) {
  if(!straight(a)||!b||b.flags!==2||b.c!==a.c||b.w<9||b.w>16||
     b.pts.length<8||!hd?.links||!hd.lanes||!hd.stops||!hd.crossings||!hd.bumps)return;
  const [x,z]=a.pts,[dx,dz,len]=unit(a);
  if(len<75||len>300)return;
  const along=(u,v)=>(u-x)*dx+(v-z)*dz, side=(u,v)=>(v-z)*dx-(u-x)*dz;
  function project([u,v,r,t,k,h]){
    const s=along(u,v),e=along(r,t),d=side(u,v),g=side(r,t);
    return {s,e,d,g,k,h,lo:min(s,e),hi:max(s,e),at:q=>d+(g-d)*(q-s)/(e-s)};
  }
  const segs=r=>Array.from({length:r.pts.length/2-1},(_,j)=>project(r.pts.slice(2*j,2*j+4)));
  const seg=segs(b).find(p=>abs(p.s-len)<2&&abs(p.e)<2&&abs(p.d-p.g)<.012*len);
  if(!seg)return;
  const slope=(seg.g-seg.d)/(seg.e-seg.s);
  const low=s=>seg.at(s)-b.w*.5*hypot(1,slope),high=a.w/2;
  const mid=s=>(low(s)+high)/2;
  for(const s of [0,len]){
    const overlap=a.w+b.w-(high-low(s));
    if(overlap<1||overlap>6)return;
  }
  const crosses=p=>p.hi>0 && p.lo<len && min(p.d,p.g)<high && max(p.d,p.g)>low(p.s);
  const stops=hd.stops.map(project).filter(crosses).sort((p,q)=>p.s-q.s);
  if(stops.length!==2)return;
  const [near,far]=stops;
  if(near.g<=0||far.g>=low(far.s)+4||far.s-near.s<9||far.s-near.s>22)return;
  for(const p of stops)if(abs(p.s-p.e)>.6||abs(p.d-mid(p.s))>.75)return;
  const links=hd.links.map(project).filter(crosses);
  const [exit,...extra]=links.filter(p=>p.k===91&&p.lo<len-5).sort((p,q)=>p.lo-q.lo);
  if(!exit||exit.e<exit.s||exit.g>=exit.d||extra.some(p=>p.lo<exit.hi-.01))return;
  const start=far.hi,end=exit.lo;
  if(start<17||end-start<45||len-end<9)return;
  let stripes=0;
  for(const [u,v,ex,ez,w,h] of [...hd.crossings,...hd.bumps]){
    const s=along(u,v),d=side(u,v),c=abs(ex*dx+ez*dz),t=abs(ex*dz-ez*dx);
    const r=w*t+h*c;
    if(d>high+w*c+h*t||d<low(s)-w*c-h*t||s+r<near.lo||s-r>end)continue;
    if(s+r>start-1||s-r<near.hi||c<.98||w<5)return;
    stripes++;
  }
  if(stripes!==2)return;
  for(const r of ch.roads)if(r!==a&&r!==b&&r.c<=5){
    for(const p of segs(r)){
      const w=r.w/2+2;
      if(p.hi>start-w&&p.lo<end+w&&min(p.d,p.g)<high+w&&max(p.d,p.g)>low(p.s)-w)return;
    }
  }
  const active=p=>p.hi>start+.15&&p.lo<end-.15;
  const lanes=hd.lanes.map(project).filter(p=>crosses(p)&&active(p));
  const yellow=lanes.filter(p=>p.k===501&&p.h===111);
  const white=lanes.filter(p=>p.k===503&&p.h===212);
  if(yellow.length+white.length!==lanes.length)return;
  const through=links.filter(active);
  for(const p of [...lanes,...through])if(abs(p.g-p.d)>.04*abs(p.e-p.s))return;
  const n=through.filter(p=>p.lo<start+1&&p.hi>=start+1&&p.s<p.e).length;
  if(n<2||n>4||through.some(p=>p.k<1||p.k>n||p.h))return;
  function chain(parts){
    parts.sort((p,q)=>p.lo-q.lo);
    return parts.length && parts[0].lo<=start+.15 && parts.at(-1).hi>=end-.15 &&
      parts.slice(1).every((p,i)=>abs(parts[i].hi-p.lo)<.001 && abs(parts[i].at(parts[i].hi)-p.at(p.lo))<.001);
  }
  for(const forward of [true,false]){
    const on=p=>(p.s<p.e)===forward;
    if(!chain(yellow.filter(on)))return;
    for(let j=1;j<=n;j++)if(!chain(through.filter(p=>on(p)&&p.k===j)))return;
  }
  const at=(list,s)=>list.filter(p=>p.lo<=s&&s<p.hi).map(p=>p.at(s)).sort((p,q)=>p-q);
  const samples=[],pitches=[];
  for(let s=start+.25;s<end-.15;s+=.5){
    const [l,r,...other]=at(yellow,s),d=(l+r)/2,linksAt=at(through,s);
    if(!(r-l>.22&&r-l<.75)||other.length||abs(d-mid(s))>.65||linksAt.length!==2*n||
       abs(d-(linksAt[n-1]+linksAt[n])/2)>.15)return;
    const edges=at(white,s);
    if(edges.length>2*(n-1))return;
    for(const edge of edges){
      const i=linksAt.filter(t=>t<edge).length;
      if(i===0||i===2*n||i===n||min(edge-linksAt[i-1],linksAt[i]-edge)<1.25)return;
      pitches.push(abs((edge-d)/(i-n)));
    }
    samples.push({s,d,linksAt,edges});
  }
  if(samples.filter(q=>q.edges.length===2*(n-1)).length<samples.length*.6)return;
  // Fit one coordinate system to the two directions. The median is
  // measured between moving lanes. Unequal unmarked shoulders stay outside.
  const mean=f=>samples.reduce((v,p)=>v+f(p),0)/samples.length;
  const sm=mean(p=>p.s),dm=mean(p=>p.d);
  const k=mean(p=>(p.s-sm)*(p.d-dm))/mean(p=>(p.s-sm)**2),y=dm-k*sm;
  const pitch=pitches.reduce((x,y)=>x+y,0)/pitches.length;
  const hw=round((pitch*n+.5)*10),lane=(hw/10-.5)/n;
  if(!(lane>=2.9&&lane<=3.65))return;
  for(const {s,d,linksAt,edges} of samples){
    const m=y+k*s;
    if(abs(d-m)>.04||min(m-low(s),high-m)<hw/10||abs(m-seg.at(s))>=b.w/2-.6||abs(m)>=high-.6)return;
    for(const [j,x] of linksAt.entries())if(abs(x-m-lane*(j-n+.5))>.36)return;
    for(const e of edges)if(abs(e-m-round((e-m)/lane)*lane)>.32)return;
  }
  // Match the near worker subdivision. Leave both outside sections and
  // their projected dashes untouched. The seam lies in the unpainted gap.
  const windows=[];
  for(const r of [a,b]){
    const pts=[];
    for(const p of segs(r)){
      const m=Math.ceil(hypot(p.e-p.s,p.g-p.d)/3);
      for(let j=0;j<m;j++)pts.push(p.s+(p.e-p.s)*j/m);
    }
    pts.push(along(...r.pts.slice(-2)));
    const active=pts.flatMap((s,i)=>s>near.lo&&s<end+6?[i]:[]);
    const first=active[0],last=active.at(-1);
    if(!first||last>=pts.length-1||last-first+1!==active.length||
      min(pts[first],pts[last])>start-6||max(pts[first],pts[last])<end+3)return;
    windows.push([pts.length,first,last,round(r.w*5)*16+1]);
  }
  return [medianSignature(ch,hd),[key(a),key(b)],fixed(x),fixed(z),fixed(dx,1e7),fixed(dz,1e7),
    hw,n,[[fixed(start),fixed(end),fixed(y),fixed(k,1e7),hw/10,0,2]],null,windows];
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [tx,tz]=process.argv.slice(2).map(Number);
  const root=new URL('../public/',import.meta.url);
  const local=f=>fs.readFileSync(new URL(f,root));
  const tile=JSON.parse(local('chunks/manifest.json')).chunks[tx+','+tz];
  if(!tile)throw Error('Expected a Seoul tile tx tz');
  globalThis.fetch=async url=>{
    if(!url.href.startsWith(root.href))throw Error('Expected a local HD tile');
    return new Response(fs.readFileSync(url));
  };
  const ch=decodeChunk(new Uint8Array(local('chunks/'+tile.file)).buffer);
  const hd=await hdNear(tx*500+250,tz*500+250,250);
  const roads=ch.roads.filter(straight);
  const rows=roads.flatMap((a,j)=>roads.slice(j+1).map(b=>compileMedian(ch,hd,a,b))).filter(Boolean);
  const arms=ch.roads.filter(r=>r.c===2&&r.flags===2&&r.pts.length===6);
  for(const b of arms)for(const c of roads)if(c.pts[2]===b.pts[0]&&c.pts[3]===b.pts[1])for(const a of arms)if(a!==b){
    const fit=compileSplit(ch,hd,a,b,c);
    if(fit)rows.push(fit);
  }
  for(const a of roads)for(const b of ch.roads){
    const approach=compileApproach(ch,hd,a,b);
    if(approach)rows.push(approach);
  }
  const corridor=compileCorridor(ch,hd);
  if(corridor)rows.push(corridor);
  console.log(JSON.stringify({tx,tz,rows}));
}
