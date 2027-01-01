// Project surveyed ground markings onto the actual road triangles, once per near chunk.
// Keep the worker's road material and collision mesh. No elevation guesses at stacked roads.
import {junctionPaint} from './junction-paint.js';
import * as stripes from './street-lines.js';
import {lineNormal} from './guide-curves.js';
import {arrowParts} from './lane-arrows.js';
import {crossingKey,cycleStrips,diagonalPads,diagonalPerimeter,diagonalStrips,outerPair,outlineBox,platformPads,raisedPads,raisedStrips,streetPads} from './crossing-paint.js';
const { abs, floor, min, max, hypot } = Math;
const FLAT = [0,1,0], WHITE = [.67, .66, .62], YELLOW = [.70, .44, .03], BLUE = [.055, .28, .65];
const TYPES = new Set([111,112,121,122,123,124,211,212,221,222,223,224]);
const BLUES = new Set([311,312,321,322,323,324]);
export const TRIPLE_STOP_STEP=.012;
export const TURN_BAY_FIT=!!stripes.compactPaintEdges;
export const KERBED_FIT=!!stripes.KERBED_STREET;
const LIMIT = 4608; // additional vertices per chunk
const ARROWS = 3072; // and at most this many more for lane arrows, which come last
const lineKey = (x,z,u,v,k,t) => x<u || x===u && z<v ? [x,z,u,v,k,t].join(',') : [u,v,x,z,k,t].join(',');
const cell = (i, j) => i * 131072 + j;
// Flag 4 alone is a roundabout. Flags 2 and 4 together mean curbside bus lane.
const oneWay = code => (code&1) || (code&6)===4;

const laneCount=(code,span,one)=>(code-floor(code))*32 || max(1,floor(span/(one?3.2:3.15)+.35));

// Clip in marking coordinates. The third coordinate is elevation, interpolated on
// the source face, so even across sloping triangle seams paint never bridges air.
function clip(poly, out, length, u, v, limit) {
  let a=length-3, da=limit-u*poly[a]-v*poly[a+1], n=0;
  for (let b=0; b<length; b+=3) {
    const db = limit-u*poly[b]-v*poly[b+1];
    if (da*db < 0) {
      const t = da/(da-db);
      for (let k=0; k<3; k++) out[n++] = poly[a+k] + t*(poly[b+k]-poly[a+k]);
    }
    if (db>=0) { out[n++]=poly[b]; out[n++]=poly[b+1]; out[n++]=poly[b+2]; }
    a=b; da=db;
  }
  return n;
}

// Opposite carriageways sometimes survey one yellow stripe twice with
// different longitudinal cuts. Require both reversed endpoints within 60 cm
// and the full centreline within one paint half-width. Never pair split lines.
function reverseCentre(centres, row, len) {
  const [x,z,u,v,,type]=row;
  for (let i=floor(x-.6); i<=floor(x+.6); i++) for (let j=floor(z-.6); j<=floor(z+.6); j++) {
    const p=centres.get(cell(i,j));
    if (!p || p[5]!==type || hypot(p[2]-x,p[3]-z)>.6 || hypot(p[0]-u,p[1]-v)>.6) continue;
    const dx=u-x, dz=v-z;
    if (abs((p[2]-x)*dz-(p[3]-z)*dx)<=.08*len &&
        abs((p[0]-u)*dz-(p[1]-v)*dx)<=.08*len) return true;
  }
  centres.set(cell(floor(u),floor(v)),row);
  return false;
}

// A tile can list the middle of a B2 stripe before its start. Resolve directed,
// unbranched chains independently of row order. At a 500 m chunk seam both
// neighbours have the crossing segment in their halo, but not always the same
// preceding metres. Align their dash origin at each shared segment.
// Bus lanes, no lane change and reversible lanes outside Seoul come apart from the others (solids, road-marks/source.js).
function dashPhases(rows,solids) {
  const n=min(rows?.length||0,1200), starts=new Map(), ends=new Map();
  const phase=new Float64Array(n), lengths=new Float64Array(n), next=new Int16Array(n);
  const stretch=new Float32Array(n), first=new Uint8Array(n), seen=new Set(), centres=new Map();
  phase.fill(-1);
  const key=(x,z)=>Math.round(x*10)*20000000 + Math.round(z*10);
  for (let i=0; i<n; i++) {
    if (!rows[i]) continue;
    const [x,z,u,v,k,t]=rows[i];
    if (solids ? !TYPES.has(t) && !BLUES.has(t) : (k!==501 && k!==503) || !TYPES.has(t)) continue;
    // Reverse copies in the survey are not separate branches.
    const sig=lineKey(x,z,u,v,k,t);
    if (seen.has(sig)) continue;
    seen.add(sig);
    const len=hypot(u-x,v-z);
    if (!(len>.3 && len<=130)) continue;
    if (k===501 && (t===111 || t===112) && len>=10 && reverseCentre(centres,rows[i],len)) continue;
    phase[i]=0;
    if (t%10===1) continue;
    const a=key(x,z), b=key(u,v);
    starts.set(a,starts.has(a) ? -1 : i);
    ends.set(b,ends.has(b) ? -1 : i);
    lengths[i]=len;
    first[i]=1;
  }
  for (const [a,i] of starts) {
    const j=ends.get(a);
    if (i<0 || !(j>=0)) continue;
    const p=rows[j], q=rows[i];
    if (p[4]!==q[4] || p[5]!==q[5]) continue;
    const dot=(p[2]-p[0])*(q[2]-q[0])+(p[3]-p[1])*(q[3]-q[1]);
    if (dot<.94*lengths[i]*lengths[j]) continue;
    next[j]=i+1;
    first[i]=0;
  }
  // The second pass covers closed rings with no head, once each.
  for (let pass=0; pass<2; pass++) for (let i=0; i<n; i++) if (lengths[i] && (first[i] || pass)) {
    let arc=0, origin=0, offset=0, prev=-1, last=0;
    for (let k=i; k>=0; k=next[k]-1) {
      if (k===i && arc>0) break;
      const [x,z,u,v]=rows[k];
      if (floor(x/500)!==floor(u/500) || floor(z/500)!==floor(v/500)) {
        if (prev<0) offset=origin=arc;
        else {
          // A through stripe can cross two tile borders. Fit a whole number
          // of 8 m periods between them, leaving both shared 40 m halos at
          // true scale. Only the dash UV changes, never the surveyed path.
          const span=arc-origin, drift=Math.round(span/8)*8-span;
          let a=next[prev]-1, d=lengths[prev];
          while (a!==k && d<lengths[prev]+40) { d+=lengths[a]; a=next[a]-1; }
          let end=a, room=0;
          while (end!==k && d+room+lengths[end]<=arc-last-40) {
            room+=lengths[end];
            end=next[end]-1;
          }
          if (room>0 && abs(drift)<=.04*room) {
            for (let j=a; j!==end; j=next[j]-1) stretch[j]=drift/room;
            origin=arc;
          }
        }
        prev=k; last=arc;
      }
      arc+=lengths[k];
    }
    arc=(8-offset%8)%8;
    for (let k=i; k>=0 && lengths[k]; k=next[k]-1) {
      phase[k]=arc;
      arc=(arc+lengths[k]*(1+stretch[k]))%8;
      lengths[k]=0;
    }
  }
  return {phase,stretch};
}

// Overlapping carriageways double-count part of a crossing or stop bar.
// Verify the union on three transverse sections. A kerb can clip an end,
// but a gap in the middle or a split in height must not pass as asphalt.
function sharedSpan(out,first,hw,firstVertex,length,planes,depth,full=false) {
  const {idx,pos,uv}=out;
  const sections=[.1*length,.5*length,.9*length];
  if(full)sections.push(.0001,length-.0001);
  for(const v of sections) {
    const spans=[];
    for(let j=first;j<idx.length;j+=3) {
      let x,y;
      for(let k=0;k<3;k++) {
        const a=idx[j+k]-firstVertex,b=idx[j+(k+1)%3]-firstVertex;
        const s=uv[2*a+1],t=uv[2*b+1];
        if((s>v)===(t>v))continue;
        const f=(v-s)/(t-s),u=uv[2*a]*(1-f)+uv[2*b]*f,h=pos[3*a+1]*(1-f)+pos[3*b+1]*f;
        if(x===undefined){x=u;y=h;continue;}
        if(abs(x-u)>1e-6)spans.push(x<u?[x,u,y,h]:[u,x,h,y]);
        break;
      }
    }
    if(!spans.length)return false;
    spans.sort((a,b)=>a[0]-b[0]);
    const [left]=spans[0];
    let [a,b,ha,hb]=spans[0];
    for(let i=1;i<spans.length;i++) {
      const [c,d,hc,hd]=spans[i],s=min(b,d);
      if(c>b+(full?.0001:.02))return false;
      if(c>b) {
        if(abs(hb-hc)>.12)return false;
      } else if(abs(ha+(hb-ha)*(c-a)/(b-a)-hc)>.12 ||
          abs(ha+(hb-ha)*(s-a)/(b-a)-hc-(hd-hc)*(s-c)/(d-c))>.12)return false;
      if(d>b)[a,b,ha,hb]=spans[i];
    }
    // At skewed kerbs a slice near one edge is shorter and shifted.
    // Apply the same coverage test to that section of the actual band.
    let lo=-hw,hi=hw;
    if(planes)for(const [p,q,limit] of planes) {
      const h=limit-q*depth*(2*v/length-1);
      if(p>0)hi=min(hi,h/p);
      if(p<0)lo=max(lo,h/p);
    }
    const width=hi-lo;
    if(full && (left>lo+.0001 || b<hi-.0001))return false;
    if(width<hw || b-left<.75*width || left>lo+.21*width || b<hi-.21*width)return false;
  }
  return true;
}

// A one-lane stop bar can be staggered back from the rest of the
// approach, beyond the keep-clear perimeter. Require the measured
// width, orientation and offset from a pair of ground bus lanes.
function busBar(paths,x,z,ux,uz,hw) {
  if(!paths || hw<1.2 || hw>2)return false;
  for(const path of paths) {
    const [gap,width]=path;
    if(abs(width-2*hw)>.55)continue;
    for(let i=4;i<path.length;i+=2) {
      const a=path[i-2],b=path[i-1],u=path[i]-a,v=path[i+1]-b;
      const dot=u*ux+v*uz;
      if(!dot || dot*dot<.955*(u*u+v*v))continue;
      const t=((x-a)*ux+(z-b)*uz)/dot;
      if(max(0,-t,t-1)*abs(dot)>3)continue;
      const across=abs(((x-a)*v-(z-b)*u)/dot);
      if(abs(across-hw-gap*.5)<.45)return true;
    }
  }
  return false;
}

// B3 may split one crossing into two or three bands, in either direction.
// Use the widest band as a stable origin. Walk the connected neighbours
// so a narrower band can join its peers via a band sorted after it.
function alignCrossings(out,rows) {
  const bands=rows.map(b=>({...b,...b.fit}));
  bands.sort((a,b)=>b.w-a.w || a.x-b.x || a.z-b.z || b.h-a.h || a.u-b.u || a.v-b.v);
  const queue=[];
  for(let j=0;j<bands.length;j++) {
    const r=bands[j];
    if(r.ref)continue;
    queue.length=0;
    queue.push(r);
    for(let i=0;i<queue.length;i++) {
      const b=queue[i];
      for(let k=j+1;k<bands.length;k++) {
        const a=bands[k];
        if(a.ref || a.lo>b.hi+.5 || b.lo>a.hi+.5 ||
          a.lo>r.hi+.85 || r.lo>a.hi+.85)continue;
        const dot=a.u*b.u+a.v*b.v,dir=a.u*r.u+a.v*r.v;
        if(abs(dot)<.998 || abs(dir)<.998 || r.w-a.w>min(2.5,.25*r.w))continue;
        const dx=a.x-b.x,dz=a.z-b.z,across=abs(dx*b.v-dz*b.u);
        const gap=abs(dx*b.u+dz*b.v)-a.h-b.h;
        // Distinct same-facing approaches may be staggered. Only accept
        // adjacent, closely centred bands unless both span overlapping
        // pavement. Reject any drift along a long chain of small shifts.
        const shared=a.shared&&b.shared,narrow=min(a.w,b.w);
        if(gap>.85 || across>min(shared?3.2:2,.24*narrow) ||
          !shared && dot>0 && (abs(gap)>.85 || across>min(1.1,.12*narrow)) && hypot(dx,dz)>.35)continue;
        const delta=(a.x-r.x)*r.v-(a.z-r.z)*r.u;
        if(abs(delta)>min(3.2,.25*a.w) ||
          abs((a.x-r.x)*r.u+(a.z-r.z)*r.v)>a.h+r.h+5)continue;
        a.ref=r;
        queue.push(a);
      }
    }
    if(queue.length>1)stripeGrid(out,queue,r);
  }
}

// Bars of the road shader: n half steps of 48 cm, stretched so that the outermost bars end 10 cm from the kerb.
// The extra 5 mm keep widths in whole centimetres away from the step between two counts.
const halfSteps=w=>floor((w+.385)/.48);
// Neighbouring bands follow the grid of the widest one. Each band ends with a whole bar at its own kerb, so its grid is
// stretched between the two bars of the shared grid that lie nearest to its ends.
function stripeGrid(out,bands,r) {
  const n=halfSteps(r.w),grid=(.48*n-.24)/(r.w-.1),odd=n%2?0:.48;
  for(const a of bands) {
    if(a===r)continue;
    const delta=(a.x-r.x)*r.v-(a.z-r.z)*r.u,dir=a.u*r.u+a.v*r.v;
    const reach=abs(dir)*(a.w-.1)-abs(a.u*r.v-a.v*r.u)*a.h;
    // Bar centres lie at odd + .96 j on the shared grid. Bands that end within 20 cm of its bars keep it as it is.
    const from=(delta-reach)*grid,to=(delta+reach)*grid;
    let left=.96*Math.round((from+.24-odd)/.96)+odd-.24,right=.96*Math.round((to-.24-odd)/.96)+odd+.24;
    if(abs(left-from)<.2 && abs(right-to)<.2) {left=from;right=to;}
    if(!(right>left) || !(reach>0))continue;
    const scale=(right-left)/(2*reach),shift=.48*(n-halfSteps(a.w));
    const middle=(left+right)/2+shift,rest=middle-.96*Math.round(middle/.96);
    // Keep the pedestrian centre U=0, V=1.8. Negative green holds
    // the grid, linear in U. The stop flag is unused on these polygons,
    // so blue can delimit the complete stripes without clipping a bar.
    for(let k=a.start;k<a.end;k++) {
      const u=(out.pos[3*k]-a.x)*r.v-(out.pos[3*k+2]-a.z)*r.u;
      out.col[3*k+1]=-4+Math.sign(dir)*(scale*u+rest)-out.uv[2*k];
      out.col[3*k+2]=4+u/(reach+.1);
    }
  }
}

// Clip the synthetic through lanes to the inside of the measured zebra
// perimeter. The stop and guide overlays are separate. A missing arm or
// a partial download must never create an unmarked approach.
function clearJunction({pos,col,detail},deckStart,edges,pads,retire,level) {
  if(edges.some(e=>!e) || edges.length<3)return;
  let x=0,z=0,r=0;
  for(const e of edges){x+=e.x;z+=e.z;}
  x/=edges.length;
  z/=edges.length;
  const planes=[];
  for(const e of edges) {
    const a=e.x-x,b=e.z-z,d=a*e.u+b*e.v;
    if(abs(d)<5)return;
    const s=Math.sign(d);
    planes.push([s*e.u,s*e.v,abs(d)]);
    r=max(r,hypot(a,b)+e.w*.5);
  }
  // A short internal link can stamp a worker pad from each end. Only
  // retire estimates enclosed by accepted crossings on all four sides
  // and at the same height. Preserve short registered pads.
  if(pads && edges.length>=4 &&
      planes.every(([u,v])=>planes.some(([U,V])=>u*U+v*V<-.84)) &&
      planes.some(([u,v])=>abs(u*planes[0][0]+v*planes[0][1])<.45)) {
    const lo=min(...edges.map(e=>e.lo)),hi=max(...edges.map(e=>e.hi));
    for(const pad of pads) {
      const X=pad.x+1.8*pad.dx-x,Z=pad.z+1.8*pad.dz-z,Y=pad.y+1.8*pad.dy;
      if(pad.len>4 && Y>=lo-.5 && Y<=hi+.5 &&
          planes.every(([u,v,d])=>u*X+v*Z<d-1))retire(pad);
    }
  }
  for(let j=0;j<deckStart;j++) {
    if(detail[j]<10 || detail[j]&8)continue;
    const k=j*3,a=pos[k]-x,b=pos[k+2]-z;
    if(abs(a)>r+4 || abs(b)>r+4)continue;
    if(level && (pos[k+1]>level.hi+1 || pos[k+1]<level.lo-1))continue;
    let out=hypot(a,b)-r;
    for(const [u,v,d] of planes)out=max(out,u*a+v*b-d);
    // Ramp the ordinary junction distance through the band. This keeps
    // lane ends square on skew crossings, even between sparse mesh rows.
    col[k+1]=min(col[k+1],max(.20,.30+.15*out));
  }
}

const REACH=6; // how far past its measured end a crossing may run on to our kerb

export function applyHdPaint(road, hd, deckStart, bridges=[], remove=new Set(), sources, below, padEnd=road?.detail?.length) {
  const stats = { stops: 0, crossings: 0, bumps: 0, lanes: 0, replaced: 0 };
  const raised=hd?.survey?.raised;
  if (!hd || !road?.idx?.length || !road.detail ||
      !(hd.words?.length || hd.arrows?.length || hd.undivided || raised?.length || hd.lanes?.length || hd.solids?.length || hd.crossings?.length || hd.bumps?.length || hd.stops?.length || hd.guides?.length || hd.gores?.length || hd.station?.walks || hd.station?.edges || hd.streets?.length || hd.survey?.paths?.length)) return stats;
  const {edges,perimeters,duplicates}=hd.station||{};
  let {walks,sides}=hd.station||{};
  // An existing B3 band carries only its centre. Append a full fitted
  // band only while the original street and median signature matches.
  for(const row of hd.streets||[])if(row[9]?.length>2) {
    const mark=row[9];
    walks=(walks||[]).concat([mark]);
    sides=(sides||[]).concat([[mark[0],mark[1],2*mark[4]]]);
  }
  const reserved=edges?(walks||[]).concat(edges):walks;
  let walkBoxes=raised?.length?(reserved||[]).concat(raised.flat()):reserved;
  if(hd.station?.arms)walkBoxes=(walkBoxes||[]).concat(hd.station.arms.flatMap(a=>a.slice(1)));
  const { pos: p, col: c, idx: ix, detail: d, uv } = road;
  const grid = new Map(), pads = [], seen = new Set();
  // Index only cells reached by markings, not every street in a 500 m chunk.
  for (const key of ['crossings','walks','bumps','stops','lanes','solids','guides','gores','bikes','words']) {
    const rows = key==='walks'?walkBoxes:key==='bikes'?hd.survey?.bikes:hd[key];
    for (let i=0; i<min(rows?.length||0,1200); i++) {
      if (!rows[i]) continue;
      const [x,z,a,b,w,depth,split] = rows[i], box = key==='crossings' || key==='walks' || key==='bumps' || key==='bikes' || key==='words';
      const h=key==='walks' && split?2*depth+.2:depth;
      const reach=key==='crossings'?w+REACH:w;
      const pad=hd.slips && key==='guides' && w===14?20:.25;
      const rx = box ? abs(b)*reach+abs(a)*h : pad, rz = box ? abs(a)*reach+abs(b)*h : pad;
      const x0 = box ? x-rx : min(x,a)-rx, x1 = box ? x+rx : max(x,a)+rx;
      const z0 = box ? z-rz : min(z,b)-rz, z1 = box ? z+rz : max(z,b)+rz;
      if (!Number.isFinite(x0+x1+z0+z1) || x1-x0>135 || z1-z0>135) continue;
      for (let tx=floor(x0/16); tx<=floor(x1/16); tx++) for (let tz=floor(z0/16); tz<=floor(z1/16); tz++)
        grid.set(cell(tx,tz), null);
    }
  }
  for(const [x,z] of hd.arrows||[])
    for(let i=floor((x-3)/16);i<=floor((x+3)/16);i++)
      for(let j=floor((z-3)/16);j<=floor((z+3)/16);j++)grid.set(cell(i,j),null);
  const fitted=hd.undivided ? [].concat(hd.undivided) : [];
  for(const paths of [hd.survey?.paths,...fitted.map(r=>r.paths)])for(const path of paths||[])for(let i=3;i<path.length;i+=2) {
    const x=path[i-2],z=path[i-1],X=path[i],Z=path[i+1];
    if(!(hypot(X-x,Z-z)<=131))continue;
    for(let a=floor((min(x,X)-.15)/16);a<=floor((max(x,X)+.15)/16);a++)
      for(let b=floor((min(z,Z)-.15)/16);b<=floor((max(z,Z)+.15)/16);b++)grid.set(cell(a,b),null);
  }
  for(const area of hd.station?.safety||[]) {
    const xs=area.map(a=>a[0]),zs=area.map(a=>a[1]);
    for(let i=floor(min(...xs)/16);i<=floor(max(...xs)/16);i++)
      for(let j=floor(min(...zs)/16);j<=floor(max(...zs)/16);j++)grid.set(cell(i,j),null);
  }
  if (!grid.size) return stats;
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i], b = ix[i+1], f = ix[i+2], code = d[a];
    let width;
    // On terrain cuts the first vertex may lie halfway across the
    // street. Only the original ribbon carries the uncut width.
    const corner=code===0 && hd.cornerFace?.(sources?.get(i)?.a ?? a);
    if (code < 10 && !corner) {
      if(code!==0 || !sides)continue;
      const parent=sources?.get(i);
      // A wide access road has a middle vertex. Either outer edge
      // carries its full half-width, including at a cut face.
      width=10*max(abs(uv[2*(parent?.a??a)]),abs(uv[2*(parent?.b??b)]),abs(uv[2*(parent?.f??f)]));
      if(!sides.some(([x,z,w])=>abs(width-w)<.01 && abs(p[3*a]-x)<12 && abs(p[3*a+2]-z)<12))continue;
    }
    const x0 = min(p[3*a],p[3*b],p[3*f]), x1 = max(p[3*a],p[3*b],p[3*f]);
    const z0 = min(p[3*a+2],p[3*b+2],p[3*f+2]), z1 = max(p[3*a+2],p[3*b+2],p[3*f+2]);
    if (x1 - x0 > 120 || z1 - z0 > 120) continue;
    let tri;
    for (let x = floor(x0/16); x <= floor(x1/16); x++) for (let z = floor(z0/16); z <= floor(z1/16); z++) {
      const key = cell(x,z);
      let bucket = grid.get(key);
      if (bucket === undefined) continue;
      if (!tri) {
        // A ribbon triangle's equal-V edge runs across traffic.
        // A terrain cut can remove that pair. Read the axis and row
        // masks on the parent, then project onto the actual cut face.
        const source=sources?.get(i), A=source?.a??a, B=source?.b??b, F=source?.f??f;
        const u = uv[2*A+1] === uv[2*B+1] ? A : F;
        const v = uv[2*A+1] === uv[2*F+1] ? A : B;
        // Corner wedges have no traffic axis and use a constant UV.
        const dx = p[3*u] - p[3*v], dz = p[3*u+2] - p[3*v+2], len = corner?1:hypot(dx,dz);
        if (!(len > .1)) continue;
        const center = (uv[2*u] > uv[2*v] ? 5 : -5)*uv[2*u];
        tri = { a,b,f,source,width,corner, positive:uv[2*u]>uv[2*v], dx:dx/len, dz:dz/len, code, x0,x1,z0,z1, mark:0,
          offset: center - (p[3*u]*dx + p[3*u+2]*dz)/len };
      }
      if (!bucket) grid.set(key, bucket = []);
      bucket.push(tri);
    }
  }

  // Worker pads have four transverse rows. Keep nonmatching fallback pads and
  // never remove a pedestrian crossing until its measured replacement is usable.
  for (let i = 0; i < padEnd; i++) if (d[i] === 2 && uv[2*i+1] === 0 && uv[2*i] < 0) {
    let n = 1;
    while (n < 6 && i+n < padEnd && d[i+n] === 2 && uv[2*(i+n)+1] === 0) n++;
    const end = i+4*n-1, k = i+floor(n/2), t = k+3*n;
    if ((n !== 3 && n !== 5) || end >= padEnd || d[end] !== 2) continue;
    const dx = p[3*t]-p[3*k], dz = p[3*t+2]-p[3*k+2], len = hypot(dx,dz);
    if (len > 0) pads.push({ i,end, x:p[3*k], z:p[3*k+2], dx:dx/len, dz:dz/len, hw:-uv[2*i],
      len, y:p[3*k+1], dy:(p[3*t+1]-p[3*k+1])/len });
    i = end;
  }

  // A face gains at most one vertex per clipping plane. Four sides of
  // the rectangle, plus up to twelve supporting edges from the B3 ring.
  const outlines=hd.survey?.outlines?.length && new Map(hd.survey.outlines);
  const capacity=outlines?20:8;
  const poly = new Float64Array(3*capacity), scratch = new Float64Array(3*capacity);
  function cut(n,planes) {
    for(let j=0;j<planes.length && n>=9;j++) {
      const [u,v,limit]=planes[j];
      n=j&1 ? clip(scratch,poly,n,u,v,limit) : clip(poly,scratch,n,u,v,limit);
    }
    if(n>=9 && (planes.length&1))poly.set(scratch.subarray(0,n));
    return n;
  }
  function targetArea(hw,h,planes) {
    poly.set([-hw,-h,0,hw,-h,0,hw,h,0,-hw,h,0]);
    const n=cut(12,planes);
    let twice=0;
    for(let j=0,k=n-3;j<n;k=j,j+=3)twice+=poly[k]*poly[j+1]-poly[j]*poly[k+1];
    return abs(twice)/2;
  }
  const vertices = new Map(), ring = new Int32Array(capacity), touched = [];
  const out = { pos:[], norm:[], col:[], uv:[], detail:[], idx:[] };
  let serial = 0, phase = 0, adjust = 0;
  let displaced=false, edgeTaper=false;
  const outgoing=new Map();
  // Interpolate the signed road UV at the clipped polygon's centroid. A
  // taper can traverse multiple dividers, and survey direction is arbitrary.
  // Match the road shader's repeating divider bits across both directions.
  function dividerBit({a,b,f,code},x,z,ux,uz,cu,cv,hdp,parallelDash,n) {
    const ax=p[3*a], az=p[3*a+2], bx=p[3*b]-ax, bz=p[3*b+2]-az, fx=p[3*f]-ax, fz=p[3*f+2]-az;
    const det=bx*fz-bz*fx, dx=x+uz*cu+ux*cv-ax, dz=z-ux*cu+uz*cv-az;
    const wb=(dx*fz-dz*fx)/det, wf=(bx*dz-bz*dx)/det;
    const ac=5*((1-wb-wf)*uv[2*a]+wb*uv[2*b]+wf*uv[2*f]);
    const one=oneWay(code), half=floor(code/16)*.1;
    const span=one ? max(2.8,2*half-1) : max(2.2,half-.5);
    const count=laneCount(code,span,one);
    const across=one ? ac+half-.5 : abs(ac), nr=Math.round(across*count/span);
    // Always reject misplaced parallel lines. On a two-way road with
    // a single divider per side, defer skewed dashes until all clipped
    // faces have been checked for a taper through the edge stripe.
    const singleSlot=n && !(code&15) && count===2;
    if ((parallelDash || singleSlot) && (nr<1 || nr>=count || abs(across-nr*span/count)>.35)) {
      if (parallelDash || nr<1) return -1;
      displaced=true;
    }
    // A skewed white survey can cross a fixed edge or bus stripe even
    // when its midpoint is inside the road. Restrict the test to painted
    // parts of the clipped centreline. Preserve gaps and interior tapers.
    if (n && half>=3 && (code&6)!==4 && (1-wb-wf)*c[3*a+1]+wb*c[3*b+1]+wf*c[3*f+1]>.5) {
      let lo=Infinity, hi=-Infinity;
      for (let j=0,k=n-3; j<n; k=j,j+=3) {
        if ((poly[j]<0)===(poly[k]<0)) continue;
        const v=poly[j+1]+poly[j]*(poly[k+1]-poly[j+1])/(poly[j]-poly[k]);
        lo=min(lo,v); hi=max(hi,v);
      }
      // Road U is affine across the face. Project the visible interval
      // onto that axis, including phase stretch across survey joins.
      const du=5*(uv[2*b]-uv[2*a])/det, dv=5*(uv[2*f]-uv[2*a])/det;
      const gx=du*fz-dv*bz, gz=dv*bx-du*fx, rate=(gx*ux+gz*uz)/(1+adjust);
      const u0=5*uv[2*a]+(x-ax)*gx+(z-az)*gz-rate*(phase+hdp*(1+adjust));
      const from=phase+(lo+hdp)*(1+adjust), to=phase+(hi+hdp)*(1+adjust);
      // A crossing can lie on just one face of a long stroke. Any
      // painted overlap still rejects the entire stroke below.
      const edge=half-.52;
      if (singleSlot && from<to && (abs(u0+from*rate)<edge)!==(abs(u0+to*rate)<edge)) edgeTaper=true;
      for (let k=floor(from/8)*8; k<to; k+=8) {
        const start=max(from,k), end=min(to,k+3);
        if (end-start<1e-6) continue;
        const u=u0+start*rate, v=u0+end*rate;
        const left=u*v<=0 ? 0 : min(abs(u),abs(v)), right=max(abs(u),abs(v));
        // Shader half widths plus the single white stripe's .08 m.
        if (right>edge-.165 && left<edge+.165) return -1;
        if ((code&2) && !(code&8) && count>=2 && ((code&4) || half>=6.5)) {
          const curb=code&4, bus=curb ? span-span/count : span/count, width=curb?.155:.265;
          if ((one ? min(u,v)+half-.5 : left)<bus+width &&
              (one ? max(u,v)+half-.5 : right)>bus-width) return -1;
        }
      }
    }
    if (nr<1 || nr>=count) return 0;
    const slot=one || ac<0 ? nr-1 : -nr;
    return 4<<((slot%3+3)%3);
  }
  // Interior ribbon cuts waste the vertex budget on long, flat lane stripes.
  // A fully supported stripe can be one quad only if all clipped heights are
  // coplanar to within a millimetre. Keep every cut over crowns and bends.
  const corners = new Float64Array(4);
  function planarStripe(start,startI,x,z,ux,uz,hw,hdp,walk,level) {
    // Walking bands use the same 0..3.6 UV range at every physical
    // depth. Check their plane in UV space, then restore metric XZ.
    const half=walk?1.8:hdp,from=walk?0:phase;
    let bits=0;
    for (let i=start; i<out.detail.length; i++) {
      const u=out.uv[2*i], v=out.uv[2*i+1]-from-half;
      if (abs(abs(u)-hw)>1e-6 || abs(abs(v)-half)>1e-6) continue;
      const k=(u>0?1:0)+(v>0?2:0);
      bits|=1<<k;
      corners[k]=out.pos[3*i+1];
    }
    if (bits!==15) return;
    if(level!=null)corners.fill(level);
    else {
      const cu=(corners[1]-corners[0])/(2*hw), cv=(corners[2]-corners[0])/(2*half);
      for (let i=start; i<out.detail.length; i++) {
        const y=corners[0]+(out.uv[2*i]+hw)*cu+(out.uv[2*i+1]-from)*cv;
        if (abs(y-out.pos[3*i+1])>.001) return;
      }
    }
    out.detail.length=start+4;
    out.pos.length=out.norm.length=out.col.length=(start+4)*3;
    out.uv.length=(start+4)*2;
    for (let k=0;k<4;k++) {
      const u=k&1?hw:-hw, v=k&2?hdp:-hdp, j=start+k;
      out.pos[3*j]=x+uz*u+ux*v;
      out.pos[3*j+1]=corners[k];
      out.pos[3*j+2]=z-ux*u+uz*v;
      out.uv[2*j]=u; out.uv[2*j+1]=from+(k&2?2*half:0);
      if(hw<=.1)out.norm.splice(3*j,3,...lineNormal(uz,-ux,u));
    }
    const a=d.length+start;
    out.idx.length=startI;
    out.idx.push(a,a+2,a+3,a,a+3,a+1);
    return true;
  }
  // Every two-way ribbon has equal lane widths on both sides of U=0.
  // Use a compatible survey for the pattern only. Projecting its world XZ
  // onto a different asphalt footprint pulls the centre into a traffic lane.
  // Set the same style across the row, even if the survey hit an outer face.
  function centreRow(a,bits) {
    const code=d[a], v=uv[2*a+1];
    while(a && d[a-1]===code && uv[2*a-1]===v && uv[2*a-2]>uv[2*a])a--;
    if((c[3*a+2]&bits)===bits)return;
    do {
      c[3*a+2]=(c[3*a+2]|0)|bits;
      a++;
    } while(d[a]===code && uv[2*a+1]===v && uv[2*a]<uv[2*a-2]);
  }
  // Store the signed clearance to a zebra above the existing 8 paint bits.
  // A narrow marking can lie entirely between two rows of the road mesh.
  // On each axis, the chord joining the extremes bounds interpolated abs(d).
  // If the face straddles zero, allow the chord's excess at the far edge.
  // This covers the clipped polygon without masking entire approach triangles.
  function clearance({a,b,f},x,z,ux,uz,hw,h,sign=0) {
    for(let axis=0;axis<2;axis++) {
      const dx=axis?ux:uz,dz=axis?uz:-ux,half=axis?h:hw;
      const da=(p[3*a]-x)*dx+(p[3*a+2]-z)*dz;
      const db=(p[3*b]-x)*dx+(p[3*b+2]-z)*dz;
      const df=(p[3*f]-x)*dx+(p[3*f+2]-z)*dz;
      // At a stop bar, clip only downstream. Linear interpolation preserves its angle.
      if (axis && sign) {
        touched.push(a,sign*da,b,sign*db,f,sign*df);
        continue;
      }
      const lo=-min(da,db,df),hi=max(da,db,df),near=min(lo,hi),far=max(lo,hi);
      const edge=near>0 && far>half ? half+2*near*(far-half)/(near+far) : half;
      touched.push(a,edge-abs(da),b,edge-abs(db),f,edge-abs(df));
    }
  }
  // The survey measures a crossing on the real carriageway. Ours can be metres wider or narrower there, and its corners are
  // rounded, so follow the asphalt from each measured end to the kerb. Returns the new centre and half width, or nothing.
  function onAsphalt(x,z,y,u,v) {
    let best;
    for(const t of grid.get(cell(floor(x/16),floor(z/16)))||[]) {
      if(x<t.x0 || x>t.x1 || z<t.z0 || z>t.z1 || t.code&8 || !t.corner && (t.code<10 || abs(t.dx*v-t.dz*u)<.82))continue;
      const a=3*t.a,b=3*t.b,f=3*t.f,bx=p[b]-p[a],bz=p[b+2]-p[a+2],fx=p[f]-p[a],fz=p[f+2]-p[a+2];
      const det=bx*fz-bz*fx,q=((x-p[a])*fz-(z-p[a+2])*fx)/det,r=(bx*(z-p[a+2])-bz*(x-p[a]))/det;
      if(!(q>=-1e-6 && r>=-1e-6 && q+r<=1.000001))continue;
      const h=p[a+1]*(1-q-r)+p[b+1]*q+p[f+1]*r;
      if(y==null ? !(best>=h) : abs(h-y)<.4 && !(abs(best-y)<=abs(h-y)))best=h;
    }
    return best;
  }
  function toKerbs(row) {
    const [x,z,u,v,w,h]=row;
    if(outlines && outlines.has(crossingKey(row)))return;
    // Roads are cut at the edges of a tile, every 500 m. That is no kerb: a crossing there keeps its surveyed ends, so that
    // both tiles draw the same stripes.
    const near=n=>abs(n-500*Math.round(n/500))<2.5;
    // The other half of a crossing with a refuge in the middle keeps its own ground.
    const others=hd.crossings.filter(q=>q && q!==row && abs(q[2]*u+q[3]*v)>.8 && hypot(q[0]-x,q[1]-z)<w+q[4]+REACH);
    const taken=(X,Z)=>others.some(([a,b,c,d,r,k])=>abs((X-a)*d-(Z-b)*c)<r && abs((X-a)*c+(Z-b)*d)<k);
    const ends=[-1,1].map(s=>{
      const edges=[];
      for(const f of [-.8*h,0,.8*h]) {
        let y,last,open=true;
        for(let t=max(.5,w-3);t<w+min(REACH,w);t+=.1) {
          const X=x+s*t*v+f*u,Z=z-s*t*u+f*v;
          if(t>w && taken(X,Z))return w;
          const n=onAsphalt(X,Z,y,u,v);
          if(n!=null) {y=n;last=t;}
          else if(last!=null && (t>=w || t-last>.6)) {open=false;break;}
        }
        if(last!=null && !open)edges.push(last+.05);
      }
      if(edges.length<2)return w;
      edges.sort((a,b)=>a-b);
      const end=min(edges.at(-1),edges[edges.length>>1]+1.5);
      return near(x+s*end*v) && abs(v)>.3 || near(z-s*end*u) && abs(u)>.3 ? NaN : end;
    });
    // Whole centimetres, so that rounding in the shader never changes the number of bars.
    const [a,b]=ends,half=Math.round(50*(a+b))/100,shift=(b-a)/2;
    if(abs(a-w)<.05 && abs(b-w)<.05 || !(half>=1))return;
    return [x+shift*v,z-shift*u,half];
  }
  function rewind(start,startI) {
    out.pos.length=out.col.length=out.norm.length=start*3;
    out.uv.length=start*2; out.detail.length=start; out.idx.length=startI;
  }
  function stamp(x,z,ux,uz,hw,hdp,detail,color,mask=0,style=0,pending,edgeOnly=false,diagonal=false,part,wedge=false) {
    // ux,uz along traffic. u is transverse and v longitudinal.
    if (!(hw > .04 && hw <= 45 && hdp > .05 && hdp <= 65 &&
          Number.isFinite(x) && Number.isFinite(z) && abs(ux*ux + uz*uz - 1) < .02)) return false;
    const rx = abs(ux)*hdp + abs(uz)*hw, rz = abs(uz)*hdp + abs(ux)*hw;
    // Han decks are separate meshes, so a missing deck in the triangle
    // grid is not evidence of a single level. Keep existing deck paint.
    for (const b of bridges) {
      if (x+rx<b.x0 || x-rx>b.x1b || z+rz<b.z0 || z-rz>b.z1b) continue;
      const dx=x-b.x1, dz=z-b.z1, s=dx*b.ux+dz*b.uz, margin=hypot(hw,hdp)+.5;
      if (s<b.sA-margin || s>b.sB+margin) continue;
      if (abs(dz*b.ux-dx*b.uz-(b.off?.[Math.round(s)]||0))<b.w/2+margin) return false;
    }
    const stop=detail===3 && !mask && !part;
    let planes=detail===2 && outlines && outlines.get(crossingKey([x,z,ux,uz,hw,hdp]));
    let target=4*hw*hdp;
    if(planes) {
      // Tapered arms may fill only 70 percent of their box. Ignore
      // a truncated or incompatible outline after HDR1 rounding.
      const area=planes.length<=12 && targetArea(hw,hdp,planes);
      if(area>=.70*target && area<=target*1.00001)target=area;
      else planes=null;
    }
    if(part) {
      target=part.area;
      if(part.planes.length)planes=part.planes;
    }
    const start = out.detail.length, startI=out.idx.length;
    vertices.clear(); touched.length=0;
    displaced=edgeTaper=false;
    let area=0, lo=Infinity, hi=-Infinity, invalid=false;
    const local = (j,k) => {
      const dx = p[3*j]-x, dz = p[3*j+2]-z;
      poly[k]=dx*uz-dz*ux; poly[k+1]=dx*ux+dz*uz; poly[k+2]=p[3*j+1];
    };
    serial++;
    for (let tx = floor((x-rx)/16); tx <= floor((x+rx)/16); tx++) {
      for (let tz = floor((z-rz)/16); tz <= floor((z+rz)/16); tz++) {
        const bucket = grid.get(cell(tx,tz));
        if (!bucket) continue;
        for (const t of bucket) {
          if (t.mark === serial || t.x1 < x-rx || t.x0 > x+rx || t.z1 < z-rz || t.z0 > z+rz) continue;
          if(t.corner) {
            if(!diagonal?.corner && !wedge)continue;
          } else if(!t.code && !(detail===2 && sides.some(([a,b,w,fit])=>
              (!fit || pending) && abs(x-a)<.05 && abs(z-b)<.05 && abs(t.width-w)<.01)))continue;
          t.mark = serial;
          const aligned = abs(t.dx*uz-t.dz*ux) >= (mask ? .95 : .82);
          const row=t.source || t;
          const elevated = deckStart==null ? t.code & 8 : row.a>=deckStart;
          if(!mask && below?.has(row.a))continue;
          // Fast roads can take surveyed lane paint but never an inferred
          // surface crossing or speed hump at a grade-separated junction.
          if (!elevated && !mask && (t.code & 8)) continue;
          if (!aligned && !elevated && !diagonal) continue;
          if (mask && !elevated) {
            // A surveyed divider may have moved together with the road
            // to clear a building. Keep the original line off this arm.
            // A road with a bus lane of its own draws the blue lines itself.
            if(style>=300 && t.code&2)continue;
            if(mask===4 && style>=200 && style<300 &&
              hd.materialDividers?.some(r=>row.a>=r.start && row.a<r.end))continue;
            if(mask===4 && projected?.covered.some(r=>row.a>=r.start && row.a<r.end))continue;
            // Avoid drawing a second parallel curb line or a white lane divider
            // over a two-way centre line when the base map and survey diverge.
            const side = abs(x*t.dx+z*t.dz+t.offset), half = floor(t.code/16)*.1;
            if (mask===2 && (oneWay(t.code) || side>min(2,half*.42))) continue;
            if (mask===4 && (side>half-.9 || (!oneWay(t.code) && side<.9))) continue;
          }
          local(t.a,0); local(t.b,3); local(t.f,6);
          if (min(poly[0],poly[3],poly[6])>hw || max(poly[0],poly[3],poly[6])<-hw) continue;
          let n = clip(poly,scratch,9,1,0,hw);
          if (n>=9) n = clip(scratch,poly,n,-1,0,hw);
          if (n>=9) n = clip(poly,scratch,n,0,1,hdp);
          if (n>=9) n = clip(scratch,poly,n,0,-1,hdp);
          if(planes && n>=9)n=cut(n,planes);
          if (n<9) continue;
          let twice=0, cu=0, cv=0;
          for (let j=0,k=n-3; j<n; k=j,j+=3) {
            const cross=poly[j]*poly[k+1]-poly[j+1]*poly[k];
            twice+=cross;
            if (mask===4) {
              cu+=(poly[j]+poly[k])*cross;
              cv+=(poly[j+1]+poly[k+1])*cross;
            }
          }
          if (abs(twice)<.0002) continue;
          if (elevated) { invalid=true; continue; }
          area+=abs(twice)*.5;
          if (detail===2 && t.code) clearance(row,x,z,ux,uz,hw,hdp);
          else if (stop && (t.code&15)===1) {
            const sign=(t.dz*ux-t.dx*uz>0)===t.positive ? 1 : -1;
            const near=i=>{
              const bar=outgoing.get(i);
              if (!bar || abs(bar.ux*ux+bar.uz*uz)<.95 ||
                  ((bar.x-x)*ux+(bar.z-z)*uz)*sign<=hdp) return false;
              const s=((p[3*i]-x)*ux+(p[3*i+2]-z)*uz)*sign;
              return s>hdp && s<3.5;
            };
            if (near(row.a)||near(row.b)||near(row.f))
              clearance(row,x,z,ux,uz,hw,hdp,sign);
          }
          if(edgeOnly) {
            for(let j=2;j<n;j+=3){lo=min(lo,poly[j]);hi=max(hi,poly[j]);}
            continue;
          }
          if (mask===2) {
            // 2 surveyed, 32 double, 64/128 broken on negative/positive U.
            // For a mixed pair follow the survey direction, not triangle winding.
            const last=style%10, pair=floor(style/10)%10===2;
            const forward=(t.dx*uz-t.dz*ux>0)===t.positive;
            const dash=last===2 ? 192 : last===1 ? 0 : (last===4)===forward ? 128 : 64;
            touched.push(2 | (pair?32:0) | dash,row.a,row.b,row.f);
            for(let j=2;j<n;j+=3){lo=min(lo,poly[j]);hi=max(hi,poly[j]);}
            continue;
          }
          let bit=mask;
          if (mask===4) {
            cu/=3*twice; cv/=3*twice;
            const single=detail===4 && hw===.08 && color===WHITE;
            bit=dividerBit(t,x,z,ux,uz,cu,cv,hdp,detail===4 && abs(t.dx*ux+t.dz*uz)<.03,single?n:0);
            if(bit<0){invalid=true;continue;}
          }
          if (bit) touched.push(bit,row.a,row.b,row.f);
          for (let j=0; j<n; j+=3) {
            const u=poly[j], v=poly[j+1], h=poly[j+2];
            lo=min(lo,h); hi=max(hi,h);
            const key=Math.round(u*1000)*200000+Math.round(v*1000);
            let vertex=vertices.get(key);
            if (vertex!==undefined && (detail===2 || stop) && abs(out.pos[3*(vertex-d.length)+1]-h-.022)>.12)
              invalid=true;
            if (vertex===undefined) {
              vertex=d.length+out.detail.length;
              vertices.set(key,vertex);
              out.pos.push(x+uz*u+ux*v,h+.022,z-ux*u+uz*v);
              out.norm.push(...hw<=.1 ? lineNormal(uz,-ux,u) : FLAT);
              out.col.push(color[0],color[1],color[2]);
              out.detail.push(detail);
              out.uv.push(u,detail===2 ? (v/hdp+1)*1.8 : phase+v+hdp);
            }
            ring[j/3]=vertex;
          }
          for (let j=2; j<n/3; j++) {
            const a=ring[0], b=ring[j-1], f=ring[j];
            if (a!==b && b!==f && f!==a) out.idx.push(a,twice<0?f:b,twice<0?b:f);
          }
        }
      }
    }
    if (displaced && !edgeTaper) invalid=true;
    const ratio = area/target;
    if(edgeOnly) {
      if(!invalid && ratio>0 && ratio<1.25 && hi-lo<=.65+.24*max(hw,hdp))
        commit({x,z,ux,uz},touched);
      return;
    }
    // Consecutive measured approaches share the same paint budget.
    // Only recut complete planar rectangles. Keep clipped or shared
    // crossing faces and their original pedestrian clearance masks.
    const flat=hd.station?.verge?.[3]?.west && !planes && (stop || detail===2);
    if ((mask || flat || part && !planes) && !invalid && abs(ratio-1)<1e-6 && out.detail.length>start+4) {
      planarStripe(start,startI,x,z,ux,uz,hw,hdp,detail===2);
      if(mask===4)stripes.compactStripe(out,d.length,start,startI,hw);
    }
    const fittedStop=stop && hd.station?.works?.bars.some(([a,b,c,d])=>abs(a+c-2*x)+abs(b+d-2*z)<.05);
    const measuredStop=stop && ratio>1.18 && hw<2 && busBar(hd.survey?.medians,x,z,ux,uz,hw);
    // A turning lane can overlap both through roads. Paint one B2 530
    // above the highest surface only if the whole bar has support on
    // one level, including its four corners and both long edges.
    const word=detail===9 || !!part;
    const triple=stop && !invalid && hw>=2 && ratio>=2.01 && ratio<3.01 && hi-lo<=TRIPLE_STOP_STEP &&
      sharedSpan(out,startI,hw,d.length,2*hdp,null,hdp,true) &&
      planarStripe(start,startI,x,z,ux,uz,hw,hdp,false,hi+.022);
    if (invalid || ratio<(word ? .97 : pending ? .68 : .48) || hi-lo>.65+.24*max(hw,hdp) || out.detail.length>(part ? LIMIT+ARROWS : LIMIT) ||
        !word && !triple && (pending || ratio>1.18) && !((detail===2 && (pending || hw>=2) || stop && hw>=2 || measuredStop) &&
          ratio<(pending || fittedStop?3.01:2.01) &&
          sharedSpan(out,startI,hw,d.length,stop?2*hdp:3.6,planes,hdp))) {
      rewind(start,startI);
      return false;
    }
    if (detail===4 && adjust) for (let j=start*2+1; j<out.uv.length; j+=2)
      out.uv[j]+=(out.uv[j]-phase)*adjust;
    // Keep the final cycle crossings even if city crossings or the
    // lane pack have yet to arrive. Only compact individual stamps
    // on the fitted footway, after the dash phase has been assigned.
    if((detail===2 || stop || mask===4) && hd.station?.verge?.[4])
      stripes.compactPaintEdges?.(out,d.length,start,startI);
    if (detail===2 || stop) {
      const bar=stop ? null : {x,z,ux,uz};
      if(!stop) {
        // Float32 world positions in Jeju can be 3 cm apart. Use these
        // same coordinates for the zebra and the pedestrian inverse.
        // A narrow clipped triangle otherwise amplifies rounding and
        // loses an entire walking route near the centre of a band.
        for(let i=start;i<out.detail.length;i++) {
          const dx=Math.fround(out.pos[3*i])-x,dz=Math.fround(out.pos[3*i+2])-z;
          out.uv[2*i]=dx*uz-dz*ux;
          out.uv[2*i+1]=1.8*(1+(dx*ux+dz*uz)/hdp);
        }
        bands.push({x,z,u:ux,v:uz,w:hw,h:hdp,lo,hi,start,end:out.detail.length,shared:ratio>1.18});
      }
      if(pending)pending.push([bar,touched.slice()]);
      else commit(bar,touched);
      return true;
    }
    if (mask===2) {
      for(let i=0;i<touched.length;i+=4)for(let j=i+1;j<=i+3;j++)centreRow(touched[j],touched[i]);
      return true;
    }
    // Surface shaders use the blue channel as per-vertex fallback paint suppression bits.
    for (let i=0; i<touched.length; i+=4) for (let j=i+1; j<i+4; j++) {
      const b=touched[j]*3+2;
      c[b]=(c[b]|0) | touched[i];
    }
    return true;
  }
  // The lanes that the road shader draws by itself, decoded from the vertex colour as the shader does.
  // start is where the first lane begins, in metres from the centre of the road.
  function ownLanes(code,red,blue) {
    let bits=floor(max(0,-4*red));
    const one=oneWay(code),bus=bits>=131072;
    if(bus)bits-=131072;
    const m=floor(bits/512),band=floor((m-1)/9);
    let gap=3+(m-1)%9;
    gap+=max(0,gap-7)+max(0,gap-8);
    if(gap>=11)gap++;
    const w=floor(bits/256)%2-(bus?11+gap:m),median=max(0,-.05*(w+1));
    const wide=bus?.5*(band-13+max(0,band-20)):0,shift=.5*wide,half=floor(code/16)*.1+shift;
    const shared=one && median>=.49,island=!one && blue&32?median:0;
    const span=one?max(2.8,2*half-1):max(2.2,half-.5-island),lane=span/laneCount(code,span,one);
    if(!shared)return {one,start:one?.5-half:island,lane,count:Math.round(span/lane),shift};
    const x=(blue&1?2:floor(bits/64)%2)-(bus?max(3,-w-11):0),origin=x<-1.5?median-.05*x:median;
    return {one,start:origin-half,lane:3.15,shift,
      count:min(laneCount(code,span,one)+max(0,floor(wide/3.15+.5)),floor((span+.5-origin)/3.15+.35))};
  }
  // Only paint laid before the arrows can centre them. Filter the fixed
  // triangle prefix once per tile, retaining the original order and precision.
  function surveyLines() {
    const lines=[],p=out.pos;
    for(let i=0;i<out.idx.length;i+=3) {
      if(abs(out.detail[out.idx[i]-d.length]-3.5)>.6)continue;
      const a=3*(out.idx[i]-d.length),b=3*(out.idx[i+1]-d.length),c=3*(out.idx[i+2]-d.length);
      lines.push(i,min(p[a],p[b],p[c]),max(p[a],p[b],p[c]),
        min(p[a+2],p[b+2],p[c+2]),max(p[a+2],p[b+2],p[c+2]));
    }
    return lines;
  }
  // A candidate edge must pass less than three metres to one side. Allow
  // extra room for unit vector rounding and fall back for shorter vectors.
  function linedBySurvey(x,z,u,v,lines) {
    const r=u*u+v*v>=.75?4:Infinity;
    for(let j=0;j<lines.length;j+=5) {
      if(x+r<lines[j+1] || x-r>lines[j+2] || z+r<lines[j+3] || z-r>lines[j+4])continue;
      const i=lines[j];
      for(let k=0;k<3;k++) {
        const a=3*(out.idx[i+k]-d.length),b=3*(out.idx[i+(k+1)%3]-d.length);
        const ax=out.pos[a]-x,az=out.pos[a+2]-z,bx=out.pos[b]-x,bz=out.pos[b+2]-z;
        const s=ax*u+az*v,t=bx*u+bz*v;
        if((s>0)===(t>0))continue;
        const side=(ax*v-az*u)*t/(t-s)-(bx*v-bz*u)*s/(t-s);
        if(abs(side)<3)return true;
      }
    }
    return false;
  }
  // Where the survey has no lane lines the road draws its own, up to half a lane off the city's arrows.
  // Move an arrow to the middle of its drawn lane. One on a line goes to the other side if that is taken.
  function arrowSpot([x,z,u,v],laid) {
    for(const t of grid.get(cell(floor(x/16),floor(z/16)))||[]) {
      if(t.corner || t.code<10 || t.code&8 || abs(t.dx*u+t.dz*v)>.17)continue;
      const {a,b,f}=t,ax=p[3*a],az=p[3*a+2],bx=p[3*b]-ax,bz=p[3*b+2]-az,fx=p[3*f]-ax,fz=p[3*f+2]-az;
      const det=bx*fz-bz*fx,wb=((x-ax)*fz-(z-az)*fx)/det,wf=(bx*(z-az)-bz*(x-ax))/det;
      if(!(wb>=0 && wf>=0 && wb+wf<=1))continue;
      const {one,start,lane,count,shift}=ownLanes(t.code,c[3*a],c[3*a+2]);
      // Signed metres from the centre, in the direction (t.dx, t.dz) and in the road's own.
      const s=x*t.dx+z*t.dz+t.offset,sign=one?(t.positive?1:-1):s<0?-1:1;
      const across=(one?sign*s+shift:abs(s))-start,at=across/lane;
      if(count<2 || at<=0 || at>=count)return [x,z];
      const nr=max(1,min(count-1,Math.round(at)));
      const slot=one || sign*(t.positive?1:-1)<0?nr-1:-nr,bit=4<<((slot%3+3)%3);
      if([a,b,f].some(i=>c[3*i+2]&bit))return [x,z];
      const first=floor(at),near=abs(at-nr)*lane<.95;
      for(const n of near?[first,2*nr-1-first]:[first]) {
        const move=sign*((n+.5)*lane-across),X=x+move*t.dx,Z=z+move*t.dz;
        if(!laid.some(([q,r])=>hypot(q-X,r-Z)<1.8))return [X,Z];
      }
      return [];
    }
    return [x,z];
  }
  // Our centre line can lie a lane or more off the surveyed one. An arrow would then point against the traffic of its side.
  function wrongSide(x,z,u,v) {
    for(const t of grid.get(cell(floor(x/16),floor(z/16)))||[]) {
      if(t.corner || t.code<10 || t.code&8 || oneWay(t.code) || abs(t.dx*u+t.dz*v)>.3)continue;
      const {a,b,f}=t,ax=p[3*a],az=p[3*a+2],bx=p[3*b]-ax,bz=p[3*b+2]-az,fx=p[3*f]-ax,fz=p[3*f+2]-az;
      const det=bx*fz-bz*fx,wb=((x-ax)*fz-(z-az)*fx)/det,wf=(bx*(z-az)-bz*(x-ax))/det;
      if(!(wb>=0 && wf>=0 && wb+wf<=1))continue;
      // Metres to the right of the centre line, as the driver sees it.
      return (x*t.dx+z*t.dz+t.offset)*(t.dz*u-t.dx*v)<.9;
    }
    return false;
  }
  // Three (index, margin) pairs per axis. The transverse byte and the
  // longitudinal 7 bits fit above the old flags in a float, at 8 steps/m.
  function commit(bar,mask) {
    for(let i=0;i<mask.length;i+=2) {
      const b=3*mask[i]+2,u=i%12<6,offset=u?8:16,limit=u?255:127;
      const q=(limit+1)/2+Math.ceil(8*mask[i+1]);
      // Same vertex, V margin six slots after U. Only a committed zebra
      // can lend its approach mask to a nearby one-way stop triangle.
      if(bar && u && (d[mask[i]]&15)===1 && mask[i+1]>=0 && mask[i+7]>=-2)outgoing.set(mask[i],bar);
      if(q>((c[b]>>offset)&limit))c[b]=(c[b]&~(limit<<offset)) | min(q,limit)<<offset;
    }
  }
  // At wide junctions the surveyed zebra can lie on the arrows of the
  // estimated approach, well past its stop bar. Check the accepted triangles
  // across that same approach, never just the bounds of an unclipped survey.
  function approachHits(pad,along,first,cx,cz) {
    const s=min(along,pad.len-.2), y=pad.y+s*pad.dy;
    let hits=0;
    for (let i=first; i<out.idx.length; i+=3) {
      const a=3*(out.idx[i]-d.length), b=3*(out.idx[i+1]-d.length), f=3*(out.idx[i+2]-d.length);
      const pos=out.pos, bx=pos[b]-pos[a], bz=pos[b+2]-pos[a+2], fx=pos[f]-pos[a], fz=pos[f+2]-pos[a+2];
      const det=bx*fz-bz*fx;
      // The fourth sample is the crossing centre used for pedestrian paths.
      for(let j=0;j<4;j++) {
        const u=(j-1)*.55*pad.hw;
        const x=(j===3 ? cx : pad.x+s*pad.dx+u*pad.dz)-pos[a];
        const z=(j===3 ? cz : pad.z+s*pad.dz-u*pad.dx)-pos[a+2];
        const q=(x*fz-z*fx)/det, r=(z*bx-x*bz)/det;
        if(q>=-1e-6 && r>=-1e-6 && q+r<=1.000001 &&
            abs(pos[a+1]*(1-q-r)+pos[b+1]*q+pos[f+1]*r-y)<.5) hits|=1<<j;
      }
      if(hits===15) break;
    }
    return hits;
  }
  function clearPads(x,z,ux,uz,hw,depth=0,first=0) {
    for (const pad of pads) {
      const {i,end,dx,dz} = pad;
      const alignment=abs(ux*dx+uz*dz);
      if (alignment < .85 || remove.has(i)) continue;
      const across = abs((x-pad.x)*dz-(z-pad.z)*dx), along = (x-pad.x)*dx+(z-pad.z)*dz;
      // Half of the shorter transverse span must overlap. Split carriageways
      // often get two estimated pads under one long measured crossing.
      if (across > max(hw,pad.hw)) continue;
      if (depth) {
        if (abs(along-1.8)>5) {
          if (alignment<=.985 || along<0 || pad.len<=6 || along>=pad.len+depth-.2) continue;
          const hits=approachHits(pad,along,first,x,z);
          if (hits!==15) {
            // Both centres and one incoming lane, but not the opposite edge.
            // Keep the old pedestrian pad. A separate stop bar can stay if
            // the nearest surveyed edge clears it across the entire pad.
            if (c[3*i+2]>.5 && (hits===14 || hits===11 && c[3*i+1]>.5)) {
              const keep=along-depth*alignment-hw*abs(dx*uz-dz*ux)>5.52;
              // Linear blue crosses the shader's .5 gate at V=6, between bar and arrows.
              for (let j=i; j<=end; j++) c[j*3+2]=keep ? .5+(6-uv[2*j+1])/14 : 0;
            }
            continue;
          }
        }
        retire(pad);
      } else if (abs(along-5.3)<=5) {
        for (let j=i; j<=end; j++) c[j*3+2]=0; // suppress estimated stop, retain zebra
      }
    }
  }
  function retire({i,end}) {
    if(remove.has(i))return;
    for(let j=i;j<=end;j++)remove.add(j);
    // Curved kerb wings start at V=.001, a new pad at V=0.
    for(let j=end+1;j<padEnd && d[j]===2 && uv[2*j+1]!==0;j++)remove.add(j);
    stats.replaced++;
  }
  // City records report a centre and a single or split crossing. Use
  // only the audited fits. Each pair is atomic, including its clearances.
  function stationWalks(arms) {
    let count=0;
    for(const [x,z,u,v,w,h,split,median] of arms||walks) {
      const pending=[],start=out.detail.length,first=out.idx.length,before=bands.length;
      const offsets=split?[-h-.2,h+.2]:[0];
      if(!offsets.every(t=>stamp(x+t*u,z+t*v,u,v,w,h,2,[w/30,0,0],0,0,pending)) ||
          arms && split && outerPair(bands,before)) {
        rewind(start,first);
        bands.length=before;
        continue;
      }
      for(const [bar,mask] of pending)commit(bar,mask);
      for(const pad of pads) {
        const a=pad.x+1.8*pad.dx-x,b=pad.z+1.8*pad.dz-z;
        if(arms) {
          const y=pad.y+1.8*pad.dy;
          if(pad.len<3.61 && hypot(a,b)>3 || abs(a*v-b*u)>min(2.5,.6*w) ||
              bands[before].lo>y+.45 || bands[before].hi<y-.45)continue;
        }
        const through=median!=null && pad.len>4 && pad.hw>=4 &&
          abs(a*v-b*u)+.6*pad.hw<w && abs(pad.dx*u+pad.dz*v)>.985;
        if(abs(pad.dx*u+pad.dz*v)>.9 && abs(a*u+b*v)<(through?18.5:min(15,4+pad.hw)) &&
            abs(a*v-b*u)<max(pad.hw,w))retire(pad);
      }
      stats.crossings+=offsets.length;
      count++;
    }
    if(arms)return;
    // Internal junction links must not each grow a second zebra. Only
    // retire the estimates after the entire measured perimeter is present.
    if(count===walks.length && hd.station?.works)
      clearJunction(road,deckStart,hd.station.works.bounds.map(([x,z,u,v,w])=>({x,z,u,v,w})));
    if(count===walks.length && hd.station?.junction) {
      const [x,z,r]=hd.station.junction;
      for(const pad of pads)if(pad.len>3.61 && hypot(pad.x+1.8*pad.dx-x,pad.z+1.8*pad.dz-z)<r)retire(pad);
    }
  }
  // Require a continuous strip of surface at both kerbs and across the
  // centre of every band. Defer masks, pad removal and pedestrian paths
  // until both members have passed, even on opposite sides of a seam.
  const apart=(a,b)=>b.lo>a.hi+.4 || a.lo>b.hi+.4;
  function groupedWalks(group,diagonal=false,skew=false,corner=!!hd.cornerFace) {
    const pending=[],start=out.detail.length,first=out.idx.length,before=bands.length;
    const fit=(diagonal || skew) && {corner};
    const ok=group.every(([x,z,u,v,w,h])=>stamp(x,z,u,v,w,h,2,[w/30,0,0],0,0,pending,false,fit));
    const a=bands[before],b=bands[before+1];
    const replace=ok && (fit?[]:raisedPads(bands.slice(before),pads,remove));
    if(!replace || b && apart(a,b) || skew && pairs.at(-1).some(q=>apart(q,a) || apart(q,b))) {
      rewind(start,first);
      bands.length=before;
      // A sharply graded wedge can be a poor fit even if the main
      // carriageways are continuous. Retry the complete pair on them.
      if(fit && corner)return groupedWalks(group,diagonal,skew,false);
      return;
    }
    for(const [bar,mask] of pending)commit(bar,mask);
    for(const pad of replace)retire(pad);
    if(diagonal) {
      outlineBox(out,a,b);
      pairs.push([a,b]);
    }
    if(skew) {
      // At an oblique mouth an estimated pad points along traffic.
      // Require a nearby replacement on the same arm and level. Leave
      // mid-block crossings and pads on the far side of the X alone.
      for(const pad of pads)if(pad.len>3.61) {
        const y=pad.y+1.8*pad.dy;
        for(const q of [a,b])if(abs(q.u*pad.dx+q.v*pad.dz)>.72 &&
            hypot(pad.x+1.8*pad.dx-q.x,pad.z+1.8*pad.dz-q.z)<3 &&
            q.lo<=y+.45 && q.hi>=y-.45)retire(pad);
      }
    } else for(const [x,z,u,v,w,h] of group)clearPads(x,z,u,v,w,h,first);
    stats.crossings+=group.length;
    return true;
  }
  let artsWest=false, artsEast=false;
  const unplaced=[],bands=[],pairs=[];
  const paired=hd.diagonals && hd.crossings && diagonalStrips(hd,groupedWalks);
  // Phase is measured over the complete survey, even where a parallel
  // section is drawn directly by the asphalt material.
  let {phase:dash,stretch}=dashPhases(hd.phaseRows || hd.lanes);
  let projected;
  for (const key of ['crossings','bumps','stops','lanes','solids']) {
    if(key==='bumps' && (hd.station || walks)) {
      if(walks)stationWalks();
      // Use the supplemental city points only after both B3 diagonals
      // have found continuous pavement at this same junction.
      if(paired?.size && hd.station?.arms) {
        const keys=new Set(Array.from(paired,crossingKey));
        for(const [id,...arms] of hd.station.arms)if(keys.has(id))stationWalks(arms);
      }
      // The owning tile paints the entire pair. Clip only the stripe
      // clearances on the confirmed continuation in the adjacent tile.
      for(const [x,z,u,v,w,h] of edges||[])for(const t of [-h-.2,h+.2])
        stamp(x+t*u,z+t*v,u,v,w,h,2,null,0,0,null,true);
      const band=([x,z])=>bands.find(a=>hypot(a.x-x,a.z-z)<2);
      for(const edge of perimeters||[])clearJunction(road,deckStart,edge.map(band),pads,retire);
      // Some arms have a stop bar but no pedestrian crossing. A complete
      // pair across the divided road anchors the other surveyed limits.
      // Keep the normal junction markings if either band failed to land.
      for(const [first,last,...stops] of hd.station?.openings||[]) {
        const a=band(first),b=band(last);
        if(!a || !b || a===b || apart(a,b))continue;
        const {lo,hi}=a;
        clearJunction(road,deckStart,[a,...stops.map(([x,z,u,v,w])=>({x,z,u,v,w,lo,hi}))],pads,retire,a);
      }
      for(const [x,z,a,b,u,v] of duplicates||[]) {
        if(!band([a,b]) || u!=null && !band([u,v]))continue;
        for(const pad of pads)if(pad.len>4 && hypot(pad.x+1.8*pad.dx-x,pad.z+1.8*pad.dz-z)<.35)retire(pad);
      }
      // A sub-6 m branch may also have an SXWK point snapped to the
      // main road. Only replace an explicitly paired point and the 6 m
      // worker offsets once the side walk has landed on the same level.
      for(const [a,b,x,z,u,v,X,Z,w] of hd.station?.sidePads||[]) {
        const q=bands.find(r=>hypot(r.x-a,r.z-b)<.05 && abs(r.u*u+r.v*v)<.5);
        if(!q)continue;
        for(const pad of pads) {
          const dot=u*pad.dx+v*pad.dz,h=pad.y+1.8*pad.dy;
          if(abs(dot)<.985 || h<q.lo-.85 || h>q.hi+.85)continue;
          const m=pad.x+1.8*pad.dx,n=pad.z+1.8*pad.dz;
          if(pad.len<3.61 ? X!=null && hypot(m-X,n-Z)<.1 && abs(pad.hw-w)<.02 :
            pad.len>6 && abs((m-x)*v-(n-z)*u)<.65 &&
            abs(((m-x)*u+(n-z)*v)*dot-7.8)<.2)retire(pad);
        }
      }
    }
    if(key==='bumps') {
      if(raised?.length)raisedStrips(hd,bands,reserved,groupedWalks);
      if(pairs.length)diagonalPads(pairs,bands,pads,remove,retire);
      for(const pair of pairs) {
        const edge=diagonalPerimeter(pair,bands,hd.lanes);
        if(edge)clearJunction(road,deckStart,edge,null,null,pair[0]);
      }
    }
    // Dense intersections must keep their measured guidance even when
    // the remaining lane overlays would exhaust the tile budget.
    if(key==='lanes' && (hd.undivided || hd.guides?.length || hd.gores?.length || hd.survey?.paths?.length))
      projected=junctionPaint(hd,road,out,{grid,cell,deckStart,bridges,pads,remove,stats,limit:LIMIT,unplaced,clearPads,bands,fitted});
    const rows = hd[key];
    if (!rows) continue;
    if(key==='solids')({phase:dash,stretch}=dashPhases(rows,true));
    seen.clear();
    for (let i=0; i<min(rows.length,1200) && out.detail.length<LIMIT-20; i++) {
      const row = rows[i];
      if (!row || row.length<4 || key==='crossings' && paired?.has(row)) continue;
      const [a,b,u,v,w,h] = row;
      if (key==='lanes' || key==='solids') {
        if (dash[i]<0 || projected?.seen.has(row)) continue;
      } else {
        const sig=key==='stops' ? lineKey(a,b,u,v,w,h) : [a,b,abs(u),abs(v),w,h].join(',');
        if (seen.has(sig)) continue;
        seen.add(sig);
      }
      if (key === 'crossings' || key === 'bumps') {
        const zebra = key === 'crossings', first=out.idx.length;
        if (!(w >= 1 && h >= .3 && h <= 10 && w >= h)) continue;
        const wide=zebra && toKerbs(row);
        const lay=(x,z,w,wedge)=>stamp(x,z,u,v,w,h,zebra ? 2 : 5,zebra ? [w/30,0,0] : WHITE,0,0,undefined,false,false,undefined,wedge);
        // Other marks look the band up by its surveyed place and size. Only its stripes need the fitted ones.
        if (wide && (lay(...wide,true) || lay(...wide)))Object.assign(bands.at(-1),{x:a,z:b,w,fit:{x:wide[0],z:wide[1],w:wide[2]}});
        else if (!lay(a,b,w)) continue;
        if (zebra) {
          clearPads(a,b,u,v,w,h,first);
          // Seoul Arts Center. Require painted crossings on both sides of
          // Banpo-daero before dropping estimates inside the divided junction.
          if (w>=15 && abs(u)>.9) {
            if (hypot(a-3078,b-9536)<4) artsWest=true;
            if (hypot(a-3121,b-9515)<4) artsEast=true;
          }
        }
      } else {
        const x=(a+u)*.5, z=(b+v)*.5, len=hypot(u-a,v-b), dx=(u-a)/len, dz=(v-b)/len;
        if (!(len>.3)) continue;
        if (key === 'stops') {
          if (len<1)continue;
          if (!stamp(x,z,-dz,dx,len/2,.225,3,WHITE)) {
            if(hd.guides?.length)unplaced.push(row);
            continue;
          }
          clearPads(x,z,-dz,dx,len/2);
        } else {
          phase=dash[i]; adjust=stretch[i];
          const color = h<200 ? YELLOW : h<300 ? WHITE : BLUE;
          const mask = w===501 ? 2 : 4;
          if (mask===2) {
            if (!stamp(x,z,dx,dz,.08,len/2,3,color,mask,h)) continue;
          } else if (floor(h/10)%10 === 2) {
            const one = stamp(x+.145*dz,z-.145*dx,dx,dz,.075,len/2,h%10===2 || h%10===4 ? 4 : 3,color,mask,h);
            const two = stamp(x-.145*dz,z+.145*dx,dx,dz,.075,len/2,h%10===2 || h%10===3 ? 4 : 3,color,mask,h);
            if (!one && !two) continue;
          } else if (!stamp(x,z,dx,dz,.08,len/2,h%10===2 ? 4 : 3,color,mask,h)) continue;
        }
      }
      stats[key]=(stats[key]||0)+1;
    }
  }
  // Words on the bus lanes. Opposing carriageways overlap along the yellow line, so a set may rest on two coplanar strips.
  if(hd.words?.length) {
    const last=phase;
    phase=0;
    for(const [x,z,u,v,w,h] of hd.words)stamp(x,z,u,v,w,h,9,WHITE);
    phase=last;
  }
  // Keep the existing priority of stop bars, crossing paths and guides.
  // A negative blue attribute carries the depth of a red surface. Only
  // genuine pedestrian bands retain detail 2 and its walking axis.
  const red=hd.station?.redBand?.map(([x,z])=>bands.find(a=>hypot(a.x-x,a.z-z)<.05));
  if(red?.length===3 && red.every(Boolean)) {
    const [a,b]=red,t=(a.x-b.x)*b.u+(a.z-b.z)*b.v;
    const start=b.h+.06,end=abs(t)+a.h-abs(a.u*b.v-a.v*b.u)*a.w;
    if(end-start>1.6 && end-start<2.5) {
      // The enclosing rectangles overlap at the inner edge. Clip the
      // red surface to the pedestrian edge without moving the UVs.
      for(let i=a.start;i<a.end;i++) {
        const s=(out.pos[3*i]-b.x)*b.u+(out.pos[3*i+2]-b.z)*b.v;
        out.col[3*i+1]=Math.sign(t)*s-start;
        out.col[3*i+2]=-(end-start)/2;
      }
      bands.splice(bands.indexOf(a),1);
    }
  }
  if(hd.survey?.platforms?.length)platformPads(hd,bands,pads,remove,retire);
  if(hd.approaches)streetPads(hd.approaches,pads,remove,retire,bands);
  alignCrossings(out,bands);
  if(hd.survey?.bikes?.length)cycleStrips(hd,bands,(x,z,u,v,w,h,adjacent)=>{
    const pending=[],first=out.idx.length;
    if(!stamp(x,z,u,v,w,h,2,[w/30,0,-h],0,0,pending))return false;
    const a=bands.pop();
    if(a.lo>adjacent.hi+.4 || a.hi<adjacent.lo-.4) {
      rewind(a.start,first);
      return false;
    }
    commit(null,pending[0][1]);
    for(let i=a.start;i<a.end;i++) {
      out.detail[i]=3;
      out.pos[3*i+1]+=.006;
    }
    return true;
  });
  // Surveyed lane arrows, last so that they never use up the room of the lines. An arrow is laid whole or not at all.
  const laid=[],lines=hd.arrows?.length&&surveyLines();
  for(const row of hd.arrows||[]) {
    const [a,b,u,v,kind]=row,[x,z]=linedBySurvey(a,b,u,v,lines)?row:arrowSpot(row,laid);
    // Two in one lane side by side mean that a lane is missing here. Keep the first.
    if(!Number.isFinite(x) || laid.some(([q,r])=>hypot(q-x,r-z)<1.8) || bands.some(b=>abs((b.x-x)*b.u+(b.z-z)*b.v)<b.h+2.5 && abs((b.x-x)*b.v-(b.z-z)*b.u)<b.w))continue;
    if(row[5] && wrongSide(x,z,u,v))continue;
    // An estimated crossing brings its own stop bar and arrows.
    if(pads.some(b=>{
      const s=(x-b.x)*b.dx+(z-b.z)*b.dz;
      return !remove.has(b.i) && s>-2.5 && s<b.len+2.5 && abs((x-b.x)*b.dz-(z-b.z)*b.dx)<b.hw;
    }))continue;
    const start=out.detail.length, startI=out.idx.length;
    if(!arrowParts(kind).every(part=>
      stamp(x+v*part.u+u*part.v,z-u*part.u+v*part.v,u,v,part.w,part.h,3,WHITE,0,0,undefined,false,false,part)))rewind(start,startI);
    else if(out.detail.length>start) {
      stats.arrows=(stats.arrows||0)+1;
      laid.push([x,z]);
    }
  }
  if (!out.idx.length && !remove.size) return stats;
  // Two short Nambusunhwan-ro links each stamp a zebra from both ends.
  // Their centres overlap. OSM ways 1232404746 and 1232404769 cross outside.
  if (artsWest && artsEast) for (const {i,end,x,z,dx,dz} of pads) {
    if (remove.has(i) || abs(dx)<.9) continue;
    if (hypot(x+1.8*dx-3098,z+1.8*dz-9533)>3 &&
        hypot(x+1.8*dx-3093,z+1.8*dz-9520)>3) continue;
    for (let j=i; j<=end; j++) remove.add(j);
    stats.replaced++;
  }
  // A cut triangle can start at a new vertex. Retire its parent's
  // entire pad, including the wings, only after a successful survey fit.
  const retired=i=>remove.has(ix[i]) ||
    (ix[i]>=padEnd && d[ix[i]]===2 && remove.has(sources?.get(i)?.a));
  for (const key of Object.keys(out)) {
    const src = road[key], extra = out[key];
    let n = 0;
    if (key === 'idx' && remove.size) {
      for (let i=0; i<src.length; i+=3) if (!retired(i)) n+=3;
    } else n=src.length;
    const dst = new src.constructor(n+extra.length);
    if (n === src.length) dst.set(src);
    else for (let i=0,j=0; i<src.length; i+=3) if (!retired(i)) {
      dst[j++]=src[i]; dst[j++]=src[i+1]; dst[j++]=src[i+2];
    }
    dst.set(extra,n);
    road[key]=dst;
  }
  if (road.bs) road.bs[3]+=.025;
  return stats;
}
// Markings and roads take different paths across a terrain crease. A pad
// can clear the ground and still fall below the asphalt between vertices.
// Check the overlap in pad barycentric coordinates. The height difference
// is linear on each clipped polygon, so its corners give the constraints.
export function clearPadFaces({pos:p,idx,detail,bs},deckStart,end,cutEnd,pads=i=>i>=deckStart && detail[i]===2,gap=.012) {
  const grid=new Map(), lift=new Map();
  // Only retained worker pads and their terrain cuts. A surveyed layer
  // added after cutEnd already has an exact support face.
  for(let m=0;m<idx.length;m+=3) {
    const i=idx[m];
    if(i>=cutEnd || !pads(i))continue;
    const j=idx[m+1],k=idx[m+2],a=3*i,b=3*j,c=3*k;
    const x=p[a],z=p[a+2],ux=p[b]-x,uz=p[b+2]-z,vx=p[c]-x,vz=p[c+2]-z;
    if(!(ux*vz-vx*uz))continue;
    const x0=min(x,p[b],p[c]),x1=max(x,p[b],p[c]);
    const z0=min(z,p[b+2],p[c+2]),z1=max(z,p[b+2],p[c+2]);
    // Store the index offset, not a second copy of the triangle.
    // No heights change until the final pass over the lift constraints.
    const low=min(p[a+1],p[b+1],p[c+1]);
    const pad={m,x0,x1,z0,z1,low,seen:-1};
    for(let u=floor(x0/8);u<=floor(x1/8);u++)for(let v=floor(z0/8);v<=floor(z1/8);v++) {
      const key=cell(u,v);
      let bucket=grid.get(key);
      if(!bucket)grid.set(key,bucket=[]);
      bucket.push(pad);
    }
  }
  if(!grid.size)return;
  // Two triangles meet in a polygon of at most six vertices.
  const poly=new Float64Array(18), buf=new Float64Array(18);
  function raise(i,h) {
    if(h>0)lift.set(i,max(lift.get(i)||0,h));
  }
  for(let m=0;m<idx.length;m+=3) {
    const i=idx[m],code=detail[i];
    // Decks start at deckStart. Only ground ribbons receive terrain cuts.
    if((code!==0 && code<10) || (i>=deckStart && i<end) || i>=cutEnd)continue;
    const a=3*i,b=3*idx[m+1],c=3*idx[m+2];
    const x0=min(p[a],p[b],p[c]),x1=max(p[a],p[b],p[c]);
    const z0=min(p[a+2],p[b+2],p[c+2]),z1=max(p[a+2],p[b+2],p[c+2]);
    const high=max(p[a+1],p[b+1],p[c+1])+gap;
    for(let u=floor(x0/8);u<=floor(x1/8);u++)for(let v=floor(z0/8);v<=floor(z1/8);v++) {
      const bucket=grid.get(cell(u,v));
      if(!bucket)continue;
      for(const t of bucket) {
        // Elevation on each face is a convex combination of its three
        // vertices. If even its highest point clears the lowest paint,
        // clipping cannot produce a lift. Keep near-ties for exact clipping.
        if(high+1e-6<t.low || t.seen===m || t.x0>x1 || t.z0>z1 || t.x1<x0 || t.z1<z0)continue;
        t.seen=m;
        const I=idx[t.m],J=idx[t.m+1],K=idx[t.m+2],X=p[3*I],Z=p[3*I+2];
        const ux=p[3*J]-X,uz=p[3*J+2]-Z,vx=p[3*K]-X,vz=p[3*K+2]-Z,det=ux*vz-vx*uz;
        for(let n=0;n<9;n+=3) {
          const l=n===0?a:n===3?b:c,x=p[l]-X,z=p[l+2]-Z;
          poly[n]=(x*vz-z*vx)/det;
          poly[n+1]=(z*ux-x*uz)/det;
          poly[n+2]=p[l+1];
        }
        let n=clip(poly,buf,9,-1,0,0);
        if(n>=9)n=clip(buf,poly,n,0,-1,0);
        if(n>=9)n=clip(poly,buf,n,1,1,1);
        if(n<9)continue;
        for(let l=0;l<n;l+=3) {
          const q=buf[l],r=buf[l+1],s=1-q-r;
          const h=buf[l+2]+gap-(s*p[3*I+1]+q*p[3*J+1]+r*p[3*K+1]);
          if(h<=0)continue;
          // Distribute only the missing clearance. The weighted increase
          // is h. Maxima on shared vertices preserve every earlier bound.
          const w=h/(s*s+q*q+r*r);
          raise(I,w*s);raise(J,w*q);raise(K,w*r);
        }
      }
    }
  }
  if(!lift.size)return;
  let radius=bs[3]**2;
  for(const [v,h] of lift) {
    const i=3*v;
    p[i+1]+=h;
    radius=max(radius,(p[i]-bs[0])**2+(p[i+1]-bs[1])**2+(p[i+2]-bs[2])**2);
  }
  bs[3]=Math.sqrt(radius);
}
