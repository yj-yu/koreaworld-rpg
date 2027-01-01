import { sites } from './sites.js';
import { plan } from './gimpo-intl.js';
import { hubPlan, hubFloor } from './hubs.js';

// The same metre grid as the game manifest, including on Jeju.
const xz = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
export const point = (s, along, across = 0) => [s.x + along*s.u - across*s.v, s.z + along*s.v + across*s.u];
export const local = (s, x, z) => [(x-s.x)*s.u + (z-s.z)*s.v, (z-s.z)*s.u - (x-s.x)*s.v];
function segment([x,z], [ex,ez], width) {
  const length = Math.hypot(ex-x,ez-z);
  return {x,z,u:(ex-x)/length,v:(ez-z)/length,length,width};
}
// These landmark models are the whole building, so render.js adds no outside.
// The gate hall stands at the middle of the airside wall. Aircraft leave
// between the piers and turn at `ramp`. Floor strips are [x,z,x,z,width] in
// the terminal frame and keep the ground level under the model.
const shells = {
  T1: { ramp:350, apron:330, floor:[[-449,265,-363,153,54],[-337,198,-224,112,156],[-242,122,-111,67,156],
    [-131,73,10,54,156],[-10,54,131,73,156],[111,67,242,122,156],[224,112,337,198,156],[363,153,449,265,54]] },
  T2: { ramp:415, apron:400, floor:[[-305,82,305,82,212],[-342,195,-357,555,52],[-398,621,-256,621,156],
    [-325,-5,-395,-366,70],[322,195,352,555,52],[250,621,383,621,156],[330,-5,418,-372,76]] },
};
// Landmarks at the mapped outline of the whole terminal (half length, metres). The rooms a
// visitor walks through stand in one annex at the +along end, so no wing cuts the model.
const whole = { KWJ:45.6, RSU:60.2 }, ANNEX = 30;
const clamp = (x,a,b) => Math.min(b,Math.max(a,x));
function gap(s,x,z) {
  const a = (x-s.x)*s.u + (z-s.z)*s.v;
  return Math.max(-a,a-s.length,Math.abs((z-s.z)*s.u - (x-s.x)*s.v) - s.width/2);
}
export function distance(area,x,z) {
  let best = Infinity;
  for (const s of area) best = Math.min(best,gap(s,x,z));
  return best;
}

function layout([code,name,en,y,lat,lon,span,hero,rows]) {
  const strips = rows.map(([low,high,width,a,b,c,d]) =>
    ({...segment(xz(a,b),xz(c,d),width),low,high}));
  const taxis = [], terminals = [], aprons = [], floors = [];
  const taxi = (a,b) => { if (Math.hypot(b[0]-a[0],b[1]-a[1])>1) taxis.push(segment(a,b,24)); };
  const center = xz(lat,lon);
  const closest = p => strips.reduce((a,b) => gap(a,...p)<gap(b,...p) ? a : b);
  // Estimated civil taxi routes. Join the parallel strips in pairs, without
  // drawing a second parallel taxiway across the intersecting strip at Jeju.
  const links = new Map();
  for (const r of strips) {
    if (code==='CJU' && r!==strips[0]) continue;
    const sign = Math.sign(local(r,...center)[1]);
    const offset = sign * Math.min(154,Math.abs(local(r,...center)[1])*.4);
    const p = [90,r.length*.5,r.length-90];
    for(const a of p) taxi(point(r,a),point(r,a,offset));
    const line = segment(point(r,p[0],offset),point(r,p[2],offset),24);
    links.set(r,line);
    taxis.push(line);
  }
  // Link neighboring parallel taxi strips, including both pairs at ICN.
  for(let i=1;i<strips.length;i++) {
    if(code==='ICN' && i===2)continue;
    const r=links.get(strips[i-1]),s=links.get(strips[i]);
    if(!r || !s)continue;
    for(const f of [.22,.78]) {
      const p=point(r,r.length*f);
      taxi(p,point(s,clamp(local(s,...p)[0],0,s.length)));
    }
  }
  function terminal(pos,w,id,label,turn=0,own=null) {
    const r = code==='CJU' ? strips[0] : closest(pos);
    const [x,z] = pos, sign = Math.sign(local(r,x,z)[1]);
    const u = turn ? turn*r.v : sign*r.u, v = turn ? -turn*r.u : sign*r.v;
    // +across faces the public forecourt. The other side opens onto the apron.
    const shell=code==='ICN' && shells[label];
    const core=shell ? w/2 : whole[code] || (id ? ({ICN:70,GMP:100,CJU:78,CJJ:64,USN:40,PUS:84,TAE:44,KPO:69,HIN:36}[code]||26) : 0);
    const t = {x,z,u,v,w,id,label,core,ry:Math.atan2(-v,u)};
    // The elevated approach runs over one entrance at Jeju. Use the
    // ground-level walkway.
    t.shell=shell;
    t.whole=!!whole[code];
    t.end=t.whole ? core+ANNEX : w/2;
    t.ramp=shell?.ramp||128;
    t.plan=own;
    t.door=own?own.door:shell?0:id?(code==='CJU'?-1:1)*(t.end+core)/2:0;
    // The four terminals of Incheon and Gimpo have a whole inside of their own, entered from the road (hubs.js).
    const big=hubPlan(code,label);
    t.entry=big?point(t,...big.door.to(0,-7)):point(t,t.door,41);
    t.big=!!big;
    for(const [d0,k0,d1,k1] of big?.paving||[])aprons.push(segment(point(t,d0,(k0+k1)/2),point(t,d1,(k0+k1)/2),k1-k0));
    for(const [a,b,c,d,width] of big?hubFloor(big):[])floors.push(segment(point(t,a,b),point(t,c,d),width));
    terminals.push(t);
    const ramp = point(t,0,-t.ramp);
    // The bent landmark at Jeju covers everything east of the west concourse.
    t.bent=code==='CJU';
    if(shell) {
      const mid=-(shell.ramp+59)/2;
      aprons.push(segment(point(t,-shell.apron,mid),point(t,shell.apron,mid),shell.ramp+22));
      for(const [a,b,c,d,width] of shell.floor)floors.push(segment(point(t,a,b),point(t,c,d),width));
    } else if(own) {
      // The real terminal is drawn at its mapped outline, with paving on the apron side only.
      aprons.push(segment(point(t,-w*.55,-79),point(t,w*.55,-79),200));
      for(const [a,b,c,d,width] of own.floor)floors.push(segment(point(t,a,b),point(t,c,d),width));
    } else aprons.push(segment(point(t,-w*.55,-68),point(t,t.bent?245:w*.55,-68),222));
    const link = links.get(r);
    t.link=link; t.runway=r; t.remote=code==="WJU"||code==="KUV";
    const attach = p => point(link,clamp(local(link,...p)[0],0,link.length));
    // These two check-in buildings sit away from the movement area.
    // Do not run a speculative taxiway through the intervening streets.
    if (code==='WJU'||code==='KUV') {
      const end = attach(ramp);
      aprons.push(segment(end,point({...link,x:end[0],z:end[1]},code==='WJU'?-158:158),88));
    } else {
      taxi(ramp,attach(ramp));
      if (code==='ICN') {
        const other = links.get(strips[r===strips[1]?2:1]);
        taxi(ramp,point(other,clamp(local(other,...ramp)[0],0,other.length)));
      }
    }
  }
  terminal(center,span,hero,code==='ICN'?'T1':code,code==='ICN'?1:0);
  if(code==='ICN') terminal(xz(37.4670522,126.4351059),520,'incheon-airport-t2','T2',-1);
  if(code==='GMP') terminal(xz(37.566008,126.800761),plan.w,null,'INTL',1,plan);
  if(code==='PUS') terminal(xz(35.17028,128.94873),166,null,'DOM');
  const area = [...strips,...taxis,...aprons,...floors];
  // Level ground, without paving, for the kerbs in front of the bent terminal.
  if(code==='CJU') {
    const [x,z]=center, k=[[-45,140],[25,22],[250,22]].map(p=>[x+p[0],z+p[1]]);
    area.push(segment(k[0],k[1],44),segment(k[1],k[2],52));
  }
  // The control tower and its low buildings stand on level ground too.
  if(code==='ICN') area.push(segment(xz(37.4603,126.4397),xz(37.4617,126.4413),90));
  const xs = [], zs = [];
  for (const s of area) for(const a of [0,s.length]) {
    const [x,z]=point(s,a);
    xs.push(x-s.width/2,x+s.width/2); zs.push(z-s.width/2,z+s.width/2);
  }
  return {code,name,en,y,strips,terminals,taxis,aprons,floors,area,estimated:true,
    x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};
}
export const airports = sites.map(layout);
// A coarse index keeps the ordinary tree and road hot paths independent
// of the number of airports. Include the full prefetch margin.
const byCell = new Map(), cell = x=>Math.floor(x/8192);
for (const a of airports) {
  for (let i=cell(a.x0-6000);i<=cell(a.x1+6000);i++)
    for (let j=cell(a.z0-6000);j<=cell(a.z1+6000);j++) {
      const key=i*1024+j;
      if (!byCell.has(key)) byCell.set(key,[]);
      byCell.get(key).push(a);
    }
}
export function nearby(x,z,pad) {
  const group=byCell.get(cell(x)*1024+cell(z));
  if(group)for(const a of group)
    if(x>=a.x0-pad && x<=a.x1+pad && z>=a.z0-pad && z<=a.z1+pad)return a;
}

// Until detailed terrain arrives, keep the wheels on the visible pavement.
export function pavementLevel(x,z) {
  // The shoulder extends along both local axes of each rotated strip.
  const a=nearby(x,z,8*Math.SQRT2);
  if(a) for(const s of a.area) if(gap(s,x,z)<=8) return a.y;
}

// One scratch row for the standard 10 m grid and two halo cells per side.
// Grading is synchronous and the row never escapes to the codec.
const gradeRow=new Float64Array(105);

// Local and packed DEM tiles must be graded before either the worker or
// renderer caches the bytes. The halo uses global coordinates at each seam.
export function grade(buf,tx,tz,decode,encode) {
  // Allow a 100 m halo and the diagonal reach of a rotated 95 m margin.
  const a = nearby(tx*1000+500,tz*1000+500,600+95*Math.SQRT2);
  if(!a) return buf;
  const t = decode(buf);
  // Each strip affects a rectangle extended by 95 m along both of
  // its local axes. Intersect a horizontal row with those two bands.
  // Keep the original gap() for the exact height and cover thresholds.
  const reach=95+1e-6, half=(t.n-1)*t.cell/2, mid=t.x0+half;
  // Reject whole tiles outside every strip in either local direction.
  let candidate=false;
  for(const s of a.area){
    if(gap(s,mid,t.z0+half)<reach+half*(Math.abs(s.u)+Math.abs(s.v))){
      candidate=true;
      break;
    }
  }
  if(!candidate)return buf;
  const nearest=t.n<=gradeRow.length?gradeRow:new Float64Array(t.n);
  let touched=false;
  for(let row=0;row<t.n;row++) {
    const z=t.z0+row*t.cell;
    let first=t.n,last=-1;
    nearest.fill(Infinity);
    for(const s of a.area){
      const dx=mid-s.x,dz=z-s.z;
      const along=dx*s.u+dz*s.v,across=dz*s.u-dx*s.v;
      const width=s.width/2+reach;
      if(Math.abs(across)>width+half*Math.abs(s.v) ||
         Math.max(-along,along-s.length)>reach+half*Math.abs(s.u))continue;
      let lo=-half,hi=half;
      if(Math.abs(s.u)>1e-9){
        const a=(-reach-along)/s.u,b=(s.length+reach-along)/s.u;
        lo=Math.max(lo,Math.min(a,b));
        hi=Math.min(hi,Math.max(a,b));
      }
      if(Math.abs(s.v)>1e-9){
        const a=(across-width)/s.v,b=(across+width)/s.v;
        lo=Math.max(lo,Math.min(a,b));
        hi=Math.min(hi,Math.max(a,b));
      }
      const begin=Math.ceil((lo+half)/t.cell),end=Math.floor((hi+half)/t.cell);
      if(begin>end)continue;
      first=Math.min(first,begin);
      last=Math.max(last,end);
      for(let col=begin;col<=end;col++){
        if(nearest[col]<8)continue;
        const d=gap(s,t.x0+col*t.cell,z);
        if(d<nearest[col])nearest[col]=d;
      }
    }
    for(let col=first;col<=last;col++) {
      const d=nearest[col];
      if(d>=95)continue;
      touched=true;
      const i=row*t.n+col;
      const f=clamp((d-22)/73,0,1);
      t.heights[i]=a.y+(t.heights[i]-a.y)*f*f*(3-2*f);
      // Grassed shoulders. Urban paving would seed parking stalls, trees
      // and lamp posts in the middle of the runway.
      if(d<22)t.cover[i]=d<8?14:2;
    }
  }
  return touched?encode(t):buf;
}

// Only aircraft called from the pavement use this heading. Preserve ordinary
// road placement elsewhere and select the closer end for reciprocal departures.
export function lineup(x,z) {
  const a = nearby(x,z,0);
  if(!a) return;
  for(const r of a.strips) if(gap(r,x,z)<=0) {
    const along = clamp(local(r,x,z)[0],55,r.length-55);
    const sign = along<r.length/2?1:-1;
    const [px,pz] = point(r,along);
    return {x:px,z:pz,dx:sign*r.u,dz:sign*r.v};
  }
}
