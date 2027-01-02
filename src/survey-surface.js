export { refineMeter, refineSteps, patchHalf } from './meter-mesh.js';

// YDM1 stores signed centimetre deltas split into low and high byte planes.
export function decodeMeter(buf, offset, heights, cover) {
  if(buf.byteLength<offset+4) return;
  const v=new DataView(buf.buffer||buf,buf.byteOffset||0,buf.byteLength), bytes=new Uint8Array(v.buffer,v.byteOffset,v.byteLength);
  const fine=new Map();
  // HBM1 follows optional YDM1. Eight 2-bit surface codes per extra word.
  // Keep the codes on the array so transfer to a worker retains the distinction.
  for(const tag of [0x59444d31,0x48424d31]){
    if(offset+4>v.byteLength || v.getUint32(offset)!==tag) continue;
    const count=v.getUint16(offset+4,true), words=tag===0x48424d31?326:0;
    offset+=6;
    if(offset+count*(5206+words*2)>v.byteLength) throw Error('Invalid terrain section');
    for(let i=0;i<count;i++){
      const key=v.getInt16(offset,true)*2048+v.getInt16(offset+2,true);
      if(fine.has(key)) throw Error('Duplicate terrain patch');
      const h=new Int16Array(2601+words);
      offset+=4;
      // Each row goes on from the start of the row above it.
      for(let row=0,j=0,low=offset,high=offset+2601;row<51;row++){
        let last=row?h[j-51]:0;
        for(const end=j+51;j<end;j++) h[j]=last+=bytes[low++]|bytes[high++]<<8;
      }
      offset+=5202;
      for(let j=0;j<words;j++,offset+=2) h[2601+j]=v.getInt16(offset,true);
      fine.set(key,h);
    }
  }
  if(!fine.size) return;
  // HTM1 contains sparse replacement heights for the adjoining 10 m mesh.
  // Index the full lattice including the two rows of shared halo vertices.
  if(offset+6<=v.byteLength && v.getUint32(offset)===0x48544d31){
    const count=v.getUint16(offset+4,true);
    offset+=6;
    if(offset+count*4!==v.byteLength) throw Error('Invalid terrain transition');
    let last=-1;
    for(let k=0;k<count;k++,offset+=4){
      const idx=v.getUint16(offset,true);
      if(idx<=last || idx>=(heights?.length??11025)) throw Error('Invalid transition vertex');
      if(heights) {
        heights[idx]=v.getInt16(offset+2,true)/100;
        // A dry surveyed bank takes precedence over the smoothed 10 m shoreline.
        if(cover?.[idx]===3 && heights[idx]>3.55) cover[idx]=2;
      }
      last=idx;
    }
  }
  if(offset!==v.byteLength) throw Error('Invalid terrain size');
  return fine;
}

export function fineHeight(t,x,z,yeouidoOnly=false) {
  if(!t.fine) return;
  const i=Math.floor(x/50),j=Math.floor(z/50),key=i*2048+j;
  let h=t.fine.get(key),u=x-i*50,v=z-j*50;
  if(!h && !u && (h=t.fine.get(key-2048))) u=50;
  if(!h && !v && (h=t.fine.get(key-1))) v=50;
  if(!h && !u && !v && (h=t.fine.get(key-2049))) u=v=50;
  if(!h || (yeouidoOnly && h.length!==2601)) return;
  const a=Math.min(49,Math.floor(u)),b=Math.min(49,Math.floor(v)),n=b*51+a;
  u-=a;v-=b;
  return (u+v<=1?h[n]*(1-u-v)+h[n+1]*u+h[n+51]*v:
    h[n+52]*(u+v-1)+h[n+1]*(1-v)+h[n+51]*(1-u))/100;
}

export function applySurvey(buf,tile,transitions=true){
  const {n,heights,cover}=tile;
  const offset=16+n*n*3;
  tile.fine=decodeMeter(buf,offset,transitions ? heights : undefined,cover);
  // The top and foot of the outer lane at western Yeouido run
  // northwest to southeast. Connect the dry posts along the bank.
  if (transitions && tile.tx===-7 && tile.tz===3 && tile.cell===10 && tile.fine) {
    const crest = cover.crest = Object.create(null);
    for (let z = 3450; z <= 3500; z += 10) {
      const x = -6270 + (z - 3450);
      const i = (z-tile.z0)/10*n + (x-tile.x0)/10;
      crest[i] = crest[i+1] = true;
    }
  }
  // Leave the original sections intact for tools editing the base DEM.
  if(tile.fine&&!transitions)tile.detailBytes=new Uint8Array(buf.buffer||buf,(buf.byteOffset||0)+offset,buf.byteLength-offset);
}

const {min,max,abs,hypot}=Math, mix=(a,b,t)=>a+(b-a)*t;
// In the survey area the coarse overview can be several metres above a
// short branch's measured landfall. The two adjoining spans must agree on
// their common elevation, independent of which chunk builds them first.
export function fitRiverApproach(surveyed,points, heights, chain, ground, rise) {
  const last=points.length-1, length=chain[last];
  if (!length) return;
  let local=false;
  for(const i of [0,last]){
    const [x,z]=points[i];
    if(!surveyed(x,z)) continue;
    // Eastern Saetgang tie. The western approach has its own surveyed profile.
    if(x>=-3510 && x<=-3040 && z>=5220 && z<=5550) local=true;
    if(hypot(x+3424.9,z-5499)<.15) heights[i]=11.25;
  }
  if (!local) return;
  const a=heights[0], b=heights[last];
  let grade=max(.064,abs(a-b)/length);
  // Use the smallest increase needed to clear a raised bank from either end.
  for(let i=1;i<last;i++){
    const y=ground[i]+rise;
    if(chain[i]>.001) grade=max(grade,(y-a)/chain[i]);
    if(length-chain[i]>.001) grade=max(grade,(y-b)/(length-chain[i]));
  }
  // Propagate the clearance floor before limiting each interior elevation
  // from both ends, so a short ramp cannot inherit a high viaduct crest.
  const floor=ground.map(y=>y+rise);
  for(let i=1;i<=last;i++) floor[i]=max(floor[i],floor[i-1]-grade*(chain[i]-chain[i-1]));
  for(let i=last-1;i>=0;i--) floor[i]=max(floor[i],floor[i+1]-grade*(chain[i+1]-chain[i]));
  if(floor[0]>a+.025 || floor[last]>b+.025) return;
  for(let i=1;i<last;i++) heights[i]=max(heights[i],floor[i]);
  for(let i=1;i<last;i++) heights[i]=min(heights[i],heights[i-1]+grade*(chain[i]-chain[i-1]));
  for(let i=last-1;i>0;i--) heights[i]=min(heights[i],heights[i+1]+grade*(chain[i+1]-chain[i]));
  // Round the crest with non-uniform station spacing. Preserve both ends.
  for(let k=0;k<5;k++){
    let prev=a;
    for(let i=1;i<last;i++){
      const here=heights[i], span=chain[i+1]-chain[i-1];
      if(span>0) heights[i]=max(floor[i],mix(here,mix(prev,heights[i+1],(chain[i]-chain[i-1])/span),.45));
      prev=here;
    }
  }
}


export function replacesBuilding(ch,P,n,h){
    // The lifted Dongjak observatories replace these exact two shells.
    // Match their height and first corner as well as the tile and ring size.
    if (ch.tx===0 && ch.tz===13 && (
        n===15 && abs(h-10.4)<.05 && abs(P[0]-167.6)<.1 && abs(P[1]-6715.7)<.1 ||
        n===11 && h===7 && abs(P[0]-282.7)<.1 && abs(P[1]-6727.9)<.1)) return true;
    // Mulbit floating stage. Replace only the extruded shell, retain the chunk ID.
    if (ch.tx===-9 && ch.tz===7 && n===44 && h===12 &&
        abs(P[0]+4411.5)<.1 && abs(P[1]-3792.4)<.1) return true;
    // hideBuildings preserves ids by collapsing every corner to one point. Do not emit an invisible bollard.

    // Replaced by the curved Seoul Marina mesh in the park layer.
    if (ch.tx===-12 && ch.tz===7 && n===17 &&
        abs(P[0]+5863.3)<.1 && abs(P[1]-3529.8)<.1) return true;
    // Yeouido cruise terminals use detailed pontoons in yeouido-cruise.js.
    if (ch.tx===-7 && ch.tz===9 && [
      [55,-3488.6,4536.3],[10,-3420.6,4604.3],[6,-3429.1,4618.7],
      [4,-3454.4,4592.4],[4,-3423.9,4625.1]
    ].some(([count,x,z])=>n===count && abs(P[0]-x)<.1 && abs(P[1]-z)<.1)) return true;
}
// One predicate per surveyed tile. Keep the HD station override and
// the worker's procedural road markings on the same side of the boundary.
export function streetMask(ch,hd,structures,surveyed){
  if(hd && structures?.stationPaint?.(ch,hd))return;
  const inside=([x,z])=>surveyed(x,z);
  return {hd:clipPaint(hd,surveyed),covers:path=>path.every(inside)};
}

export function clipPaint(hd,surveyed){
  // The survey overlay clips ground paint to mapped carriageways and
  // crosswalk outlines. Preserve elevated/deck paint and unrelated HD layers.
  if(hd){
    hd={...hd};
    for(const k of ['crossings','lanes','stops']) if(hd[k])
      hd[k]=hd[k].filter(([x,z,a,b])=>k==='crossings' ? !surveyed(x,z) : !surveyed((x+a)/2,(z+b)/2));
  }
  return hd;
}

const {round}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));
export function bridgeHit(I,overlaps,segN){
  function hanHit(x, z, ux, uz, m) {
  for (const b of I.hanBridges || []) {
    if (m == 1 && b.railOnly || !overlaps(x, z, 0, b.x0, b.z0, b.x1b, b.z1b) || m != 3 && abs(ux * b.ux + uz * b.uz) <= (m == 1 ? .3 : .72)) continue;
    const px = x - b.x1, pz = z - b.z1, s = px * b.ux + pz * b.uz, {sA,sB,D,sa,sb} = b;
    const lat = px * b.nx + pz * b.nz - (b.off?.[round(s)] || 0);
    let half = b.w * .5;
    if (b.bays) {
      // The parking ramps are part of the south deck. The cycle paths
      // directly below them are on the ground and must remain continuous.
      const edge = b.bays[+(lat>0)].edge;
      if (s < edge.at(-1)[0]) {
        if (m === 2) continue;
        let i = 1;
        while (edge[i][0] < s) i++;
        const [a,p] = edge[i-1], [z,q] = edge[i];
        half = mix(p,q,max(0,(s-a)/(z-a)));
      }
    }
    if (abs(lat) > half + [s > b.sw0 + 120 && s < b.sw1 - 120 ? 8 : -.5, 10, 18, 2.2][m]) continue;
    // Keep the oblique ground ribbons until the deck covers their full width.
    if (!(m & 1)) { if (s >= (m ? sA + 4 : b.junctionEnd ?? sA + 4) && s <= sB - 4) return 1; continue; }
    const mg = m == 3 ? 4 : 16;
    if (s < sA - mg || s > sB + mg) continue;
    const sc = clamp(s, sA, sB);
    return b.top?.[round(sc)] ?? (sc < sa ? D + (b.yA-D)*(sa-sc)/(sa-sA) : sc > sb ? D + (b.yB-D)*(sc-sb)/(sB-sb) : D);
  }
  return null;
  }
  // Use the same segment normal as the approach ribbon, including a
  // taper or a precomputed join. Mode 1 excludes rail-only spans.
  hanHit.end = (P,i)=>{
    const [nx,nz]=segN(P,i);
    return hanHit(P[i][0],P[i][1],nz,-nx,1);
  };
  hanHit.dongjak = I.hanBridges?.[12];
  return hanHit;
}

export function pathPaint(ch,pts,r,P,w,ry,ribbon,lin,dst){
  if (pts.liftPath) {
    // These are the narrow unmarked approaches. The main cycleway
    // keeps its two directions, borders and centreline.
    r.w = 1;
    ribbon(P,r.w,ry,lin([.59,.565,.53]),0);
    return true;
  }
  if(ch.tx===-9 && !r.b &&
        ((ch.tz===7 && dst(pts[0],[-4562,3790])<2 && dst(pts.at(-1),[-4250,3967])<2) ||
         (ch.tz===8 && dst(pts[0],[-4314,4040])<2 && dst(pts.at(-1),[-4006,4293])<2))) {
      // OSM footway 1455693890 and Han south cycleway 925101305/6 + 617983175.
      // Reuse the exact centreline and surface profile. Finish colours estimated.
      if (ch.tz===7) ribbon(P,w,ry,lin([.75,.69,.58]),1,0,0,1,2);
      else {
        const red=lin([.59,.29,.24]), white=lin([.92,.89,.77]);
        const span=w/2-.15;
        for (const side of [-1,1]) {
          ribbon(P,span,ry,red,0,0,side*(span/2+.05));
          ribbon(P,.10,ry,white,0,0,side*(w/2-.05));
        }
        ribbon(P,.10,ry,lin([.96,.73,.32]),0);
      }
    return true;
  }
}

export function tile(buf,decode,low){
  const t=decode(buf,1);
  if(buf.byteLength>16+t.n*t.n*3)applySurvey(buf,t);
  // Structured clone transfers the cover bytes without the local
  // index. Keep path sampling on the same diagonals as the mesh.
  if(t.cover.crest && low){
    const bank=low.find(b=>b.tx===t.tx && b.tz===t.tz);
    if(bank) bank.cover.crest=t.cover.crest;
  }
  return t;
}
export const has=(tiles,x,z,local)=>tiles.some(t=>t.fine && fineHeight(t,x,z,local)!=null);
export function apron(x,z,surveyed,ht){
  // The paved lip overhangs the 3.53 m bank. Do not lift the river bed.
  if(x>=-3292 && x<=-3248 && z>=4648 && z<=4652 && surveyed(x,4652))return max(3.53,ht(x,z));
}

// Dongjak south, OSM ways 538875772/3/4 and 919393792/3 (width 1 m).
// Two short spurs run from the lifts to motorway nodes on the deck.
// The upper links are part of the slab. End the ground paths at the
// actual lift doors instead of drawing three paths on top of each other.
function liftPath(b, pts) {
  const [a,p] = pts;
  const is = ([x,z],u,v) => abs(x-u)<.25 && abs(z-v)<.25;
  const west = q => is(q,191.2,6713.9), east = q => is(q,266.7,6731.3);
  if (west(a) && is(p,177.9,6761.2) || is(a,258.4,6779.7) && east(p) || east(a) && west(p)) {
    return pts.slice();
  }
  if (!west(a) && !east(a)) return;
  const i = +east(a), {cafe:[s,l],fit} = b.bays[i];
  if (fit?.[round(p[1])]?.[0] !== round(p[0])) return;
  const u = (i ? 1 : -1)*(l-5.6) + b.off[round(s)];
  return [a,[b.x1+b.ux*s+b.nx*u,b.z1+b.uz*s+b.nz*u]];
}

// Split the source line at both ends of a Han deck, keeping its paint key.
export function clipDeck(r,pts,hanHit,ht,sdir,lp,structures,original){
  if (r.c === 8 || pts.length < 2 || structures?.x(pts)) return original;
  // Keep the raw coordinates in the source and paint key. The same
  // endpoints in the traffic graph have been rounded to metres.
  const b = hanHit.dongjak;
  if (b?.bays && r.c===7 && !r.flags && pts.length===2) {
    const access = liftPath(b,pts);
    if (access) {
      access.liftPath = true;
      return [access];
    }
  }
  if (b?.fit && r.c<=1 && (r.flags&1)) pts = pts.map(p => {
    const q = b.fit[round(p[1])];
    return q && abs(q[0]-p[0])<=.51 ? [q[1],q[2]] : p;
  });
  const ceil=Math.ceil, INF=1e9, parts=[];
  const m = r.c > 4 ? 2 : 0; let run = [];
  const fls = () => { if (run.length > 1) parts.push(run); run = []; };
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], [ux, uz, L] = sdir(...a, ...b), n = max(1, ceil(L / 8));
    // 간선은 상판이 지면 위로 나온 곳부터만 지운다: 끝단 지중 매입 구간(최대 40 m)에서 지상 도로가 사라져 풀밭 틈이 보이던 문제
    const hit = ([x, z]) => {
      return !!hanHit(x, z, ux, uz, m) && (!!m || (hanHit(x, z, ux, uz, 3) ?? INF) >= ht(x, z) - .25);
    };
    let prev = a, ph = hit(prev);
    if (i == 1 && !ph) run.push(prev);
    for (let k = 1; k <= n; k++) {
      const cur = lp(a, b, k / n), h = hit(cur);
      if (h != ph) {
        let lo = 0, hi = 1, j = 6;
        for (; j--; ) { const md = (lo + hi) * .5; if (hit(lp(prev, cur, md)) == ph) lo = md; else hi = md; }
        const cp = lp(prev, cur, ph ? hi : lo);
        if (ph) run = [cp]; else run.push(cp), fls();
      }
      if (!h) run.push(cur);
      prev = cur; ph = h;
    }
  }
  fls();
  return parts;
}
