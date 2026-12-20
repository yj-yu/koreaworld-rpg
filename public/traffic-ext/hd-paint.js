// Project surveyed ground markings onto the actual road triangles, once per near chunk.
// Keep the worker's road material and collision mesh. No elevation guesses at stacked roads.
import {junctionPaint} from './junction-paint.js';
const { abs, floor, min, max, hypot } = Math;
const WHITE = [.67, .66, .62], YELLOW = [.70, .44, .03];
const TYPES = new Set([111,112,121,122,123,124,211,212,221,222,223,224]);
const LIMIT = 4096; // additional vertices per chunk
const lineKey = (x,z,u,v,k,t) => x<u || x===u && z<v ? [x,z,u,v,k,t].join(',') : [u,v,x,z,k,t].join(',');
const cell = (i, j) => i * 131072 + j;
// Flag 4 alone is a roundabout. Flags 2 and 4 together mean curbside bus lane.
const oneWay = code => (code&1) || (code&6)===4;

// Clip in marking coordinates. The third coordinate is elevation, interpolated on
// the source face, so even across sloping triangle seams paint never bridges air.
function clip(poly, out, length, axis, sign, limit) {
  let a=length-3, da=limit-sign*poly[a+axis], n=0;
  for (let b=0; b<length; b+=3) {
    const db = limit-sign*poly[b+axis];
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
function dashPhases(rows) {
  const n=min(rows?.length||0,1200), starts=new Map(), ends=new Map();
  const phase=new Float64Array(n), lengths=new Float64Array(n), next=new Int16Array(n);
  const stretch=new Float32Array(n), first=new Uint8Array(n), seen=new Set(), centres=new Map();
  phase.fill(-1);
  const key=(x,z)=>Math.round(x*10)*20000000 + Math.round(z*10);
  for (let i=0; i<n; i++) {
    if (!rows[i]) continue;
    const [x,z,u,v,k,t]=rows[i];
    if ((k!==501 && k!==503) || !TYPES.has(t)) continue;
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

export function applyHdPaint(road, hd, deckStart, bridges=[], remove=new Set(), sources) {
  const stats = { stops: 0, crossings: 0, bumps: 0, lanes: 0, replaced: 0 };
  if (!hd || !road?.idx?.length || !road.detail ||
      !(hd.lanes?.length || hd.crossings?.length || hd.bumps?.length || hd.stops?.length || hd.guides?.length || hd.gores?.length)) return stats;
  const { pos: p, col: c, idx: ix, detail: d, uv } = road;
  const grid = new Map(), pads = [], seen = new Set();
  // Index only cells reached by markings, not every street in a 500 m chunk.
  for (const key of ['crossings','bumps','stops','lanes','guides','gores']) {
    const rows = hd[key];
    for (let i=0; i<min(rows?.length||0,1200); i++) {
      if (!rows[i]) continue;
      const [x,z,a,b,w,h] = rows[i], box = key==='crossings' || key==='bumps';
      const pad=hd.slips && key==='guides' && w===14?20:.25;
      const rx = box ? abs(b)*w+abs(a)*h : pad, rz = box ? abs(a)*w+abs(b)*h : pad;
      const x0 = box ? x-rx : min(x,a)-rx, x1 = box ? x+rx : max(x,a)+rx;
      const z0 = box ? z-rz : min(z,b)-rz, z1 = box ? z+rz : max(z,b)+rz;
      if (!Number.isFinite(x0+x1+z0+z1) || x1-x0>135 || z1-z0>135) continue;
      for (let tx=floor(x0/16); tx<=floor(x1/16); tx++) for (let tz=floor(z0/16); tz<=floor(z1/16); tz++)
        grid.set(cell(tx,tz), null);
    }
  }
  if (!grid.size) return stats;
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i], b = ix[i+1], f = ix[i+2], code = d[a];
    if (code < 10) continue; // exclude sidewalks, dirt, structures and old markings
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
        const dx = p[3*u] - p[3*v], dz = p[3*u+2] - p[3*v+2], len = hypot(dx,dz);
        if (!(len > .1)) continue;
        const center = (uv[2*u] > uv[2*v] ? 5 : -5)*uv[2*u];
        tri = { a,b,f,source, positive:uv[2*u]>uv[2*v], dx:dx/len, dz:dz/len, code, x0,x1,z0,z1, mark:0,
          offset: center - (p[3*u]*dx + p[3*u+2]*dz)/len };
      }
      if (!bucket) grid.set(key, bucket = []);
      bucket.push(tri);
    }
  }

  // Worker pads have four transverse rows. Keep nonmatching fallback pads and
  // never remove a pedestrian crossing until its measured replacement is usable.
  for (let i = 0; i < d.length; i++) if (d[i] === 2 && uv[2*i+1] === 0 && uv[2*i] < 0) {
    let n = 1;
    while (n < 6 && d[i+n] === 2 && uv[2*(i+n)+1] === 0) n++;
    const end = i+4*n-1, k = i+floor(n/2), t = k+3*n;
    if ((n !== 3 && n !== 5) || d[end] !== 2) continue;
    const dx = p[3*t]-p[3*k], dz = p[3*t+2]-p[3*k+2], len = hypot(dx,dz);
    if (len > 0) pads.push({ i,end, x:p[3*k], z:p[3*k+2], dx:dx/len, dz:dz/len, hw:-uv[2*i],
      len, y:p[3*k+1], dy:(p[3*t+1]-p[3*k+1])/len });
    i = end;
  }

  // A clipped triangle has at most seven vertices. Reuse the buffers across all
  // candidate triangles. Intern the seams of adjacent faces on each marking.
  const poly = new Float64Array(24), scratch = new Float64Array(24);
  const vertices = new Map(), ring = new Int32Array(8), touched = [];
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
    const count=(code-floor(code))*32 || max(1,floor(span/(one?3.2:3.15)+.35));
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
  function planarStripe(start,startI,x,z,ux,uz,hw,hdp) {
    let bits=0;
    for (let i=start; i<out.detail.length; i++) {
      const u=out.uv[2*i], v=out.uv[2*i+1]-phase-hdp;
      if (abs(abs(u)-hw)>1e-6 || abs(abs(v)-hdp)>1e-6) continue;
      const k=(u>0?1:0)+(v>0?2:0);
      bits|=1<<k;
      corners[k]=out.pos[3*i+1];
    }
    if (bits!==15) return;
    const cu=(corners[1]-corners[0])/(2*hw), cv=(corners[2]-corners[0])/(2*hdp);
    for (let i=start; i<out.detail.length; i++) {
      const y=corners[0]+(out.uv[2*i]+hw)*cu+(out.uv[2*i+1]-phase)*cv;
      if (abs(y-out.pos[3*i+1])>.001) return;
    }
    out.detail.length=start+4;
    out.pos.length=out.norm.length=out.col.length=(start+4)*3;
    out.uv.length=(start+4)*2;
    for (let k=0;k<4;k++) {
      const u=k&1?hw:-hw, v=k&2?hdp:-hdp, j=start+k;
      out.pos[3*j]=x+uz*u+ux*v;
      out.pos[3*j+1]=corners[k];
      out.pos[3*j+2]=z-ux*u+uz*v;
      out.uv[2*j]=u; out.uv[2*j+1]=phase+v+hdp;
    }
    const a=d.length+start;
    out.idx.length=startI;
    out.idx.push(a,a+2,a+3,a,a+3,a+1);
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
  function stamp(x,z,ux,uz,hw,hdp,detail,color,mask=0,style=0) {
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
    const stop=detail===3 && !mask;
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
          t.mark = serial;
          const aligned = abs(t.dx*uz-t.dz*ux) >= (mask ? .95 : .82);
          const row=t.source || t;
          const elevated = deckStart==null ? t.code & 8 : row.a>=deckStart;
          // Fast roads can take surveyed lane paint but never an inferred
          // surface crossing or speed hump at a grade-separated junction.
          if (!elevated && !mask && (t.code & 8)) continue;
          if (!aligned && !elevated) continue;
          if (mask && !elevated) {
            // Avoid drawing a second parallel curb line or a white lane divider
            // over a two-way centre line when the base map and survey diverge.
            const side = abs(x*t.dx+z*t.dz+t.offset), half = floor(t.code/16)*.1;
            if (mask===2 && (oneWay(t.code) || side>min(2,half*.42))) continue;
            if (mask===4 && (side>half-.9 || (!oneWay(t.code) && side<.9))) continue;
          }
          local(t.a,0); local(t.b,3); local(t.f,6);
          if (min(poly[0],poly[3],poly[6])>hw || max(poly[0],poly[3],poly[6])<-hw) continue;
          let n = clip(poly,scratch,9,0,1,hw);
          if (n>=9) n = clip(scratch,poly,n,0,-1,hw);
          if (n>=9) n = clip(poly,scratch,n,1,1,hdp);
          if (n>=9) n = clip(scratch,poly,n,1,-1,hdp);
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
          if (detail===2) clearance(row,x,z,ux,uz,hw,hdp);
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
            if (vertex===undefined) {
              vertex=d.length+out.detail.length;
              vertices.set(key,vertex);
              out.pos.push(x+uz*u+ux*v,h+.022,z-ux*u+uz*v);
              out.norm.push(0,1,0);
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
    const ratio = area/(4*hw*hdp);
    if (mask && !invalid && abs(ratio-1)<1e-6 && out.detail.length>start+4)
      planarStripe(start,startI,x,z,ux,uz,hw,hdp);
    if (invalid || ratio<.48 || ratio>1.18 || hi-lo>.65+.24*max(hw,hdp) || out.detail.length>LIMIT) {
      out.pos.length=out.col.length=out.norm.length=start*3;
      out.uv.length=start*2; out.detail.length=start; out.idx.length=startI;
      return false;
    }
    if (detail===4 && adjust) for (let j=start*2+1; j<out.uv.length; j+=2)
      out.uv[j]+=(out.uv[j]-phase)*adjust;
    if (detail===2 || stop) {
      const bar=stop ? null : {x,z,ux,uz};
      // Commit only after this marking survives the area, level and budget checks.
      // Three (index, margin) pairs per axis. The transverse byte and the
      // longitudinal 7 bits fit above the old flags in a float, at 8 steps/m.
      for (let i=0;i<touched.length;i+=2) {
        const b=3*touched[i]+2, u=i%12<6, offset=u?8:16, limit=u?255:127;
        const q=(limit+1)/2+Math.ceil(8*touched[i+1]);
        // Same vertex, V margin six slots after U. Only a committed zebra
        // can lend its approach mask to a nearby one-way stop triangle.
        if (!stop && u && (d[touched[i]]&15)===1 && touched[i+1]>=0 && touched[i+7]>=-2) outgoing.set(touched[i],bar);
        if (q>((c[b]>>offset)&limit)) c[b]=(c[b]&~(limit<<offset)) | min(q,limit)<<offset;
      }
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
        for (let j=i; j<=end; j++) remove.add(j);
        stats.replaced++;
      } else if (abs(along-5.3)<=5) {
        for (let j=i; j<=end; j++) c[j*3+2]=0; // suppress estimated stop, retain zebra
      }
    }
  }
  let artsWest=false, artsEast=false;
  const unplaced=[];
  // Phase is measured over the complete survey, even where a parallel
  // section is drawn directly by the asphalt material.
  const {phase:dash,stretch}=dashPhases(hd.phaseRows || hd.lanes);
  for (const key of ['crossings','bumps','stops','lanes']) {
    const rows = hd[key];
    if (!rows) continue;
    seen.clear();
    for (let i=0; i<min(rows.length,1200) && out.detail.length<LIMIT-20; i++) {
      const row = rows[i];
      if (!row || row.length<4) continue;
      const [a,b,u,v,w,h] = row;
      if (key==='lanes') {
        if (dash[i]<0) continue;
      } else {
        const sig=key==='stops' ? lineKey(a,b,u,v,w,h) : [a,b,abs(u),abs(v),w,h].join(',');
        if (seen.has(sig)) continue;
        seen.add(sig);
      }
      if (key === 'crossings' || key === 'bumps') {
        const zebra = key === 'crossings', first=out.idx.length;
        if (!(w >= 1 && h >= .3 && h <= 10 && w >= h)) continue;
        if (!stamp(a,b,u,v,w,h,zebra ? 2 : 5,zebra ? [w/30,0,0] : WHITE)) continue;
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
          const color = floor(h/100)===1 ? YELLOW : WHITE;
          const mask = w===501 ? 2 : 4;
          if (mask===2) {
            if (!stamp(x,z,dx,dz,.08,len/2,3,color,mask,h)) continue;
          } else if (floor(h/10)%10 === 2) {
            const one = stamp(x+.145*dz,z-.145*dx,dx,dz,.075,len/2,h%10===2 || h%10===4 ? 4 : 3,color,mask);
            const two = stamp(x-.145*dz,z+.145*dx,dx,dz,.075,len/2,h%10===2 || h%10===3 ? 4 : 3,color,mask);
            if (!one && !two) continue;
          } else if (!stamp(x,z,dx,dz,.08,len/2,h%10===2 ? 4 : 3,color,mask)) continue;
        }
      }
      stats[key]++;
    }
  }
  if(hd.guides?.length || hd.gores?.length)junctionPaint(hd,road,out,{grid,cell,deckStart,bridges,pads,remove,stats,limit:LIMIT,unplaced,clearPads});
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
  for (const key of Object.keys(out)) {
    const src = road[key], extra = out[key];
    let n = 0;
    if (key === 'idx' && remove.size) {
      for (let i=0; i<src.length; i+=3) if (!remove.has(src[i])) n+=3;
    } else n=src.length;
    const dst = new src.constructor(n+extra.length);
    if (n === src.length) dst.set(src);
    else for (let i=0,j=0; i<src.length; i+=3) if (!remove.has(src[i])) {
      dst[j++]=src[i]; dst[j++]=src[i+1]; dst[j++]=src[i+2];
    }
    dst.set(extra,n);
    road[key]=dst;
  }
  if (road.bs) road.bs[3]+=.025;
  return stats;
}
