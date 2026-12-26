// Sidewalk corners at junctions (worker only, loaded with road-structs.js outside the Vite bundle).
// The worker lays each sidewalk as a straight strip along one road and stops it where it would run onto another
// carriageway, so every junction showed square sidewalk ends sticking into the corner, a bare patch between them and a
// kerb that stopped short. Real Korean junction corners are one paved corner behind a curved kerb (보도 연석 곡선부).
// For each strip end, the first carriageway its kerb line runs into (a road of this chunk or of a neighbour chunk) gives the
// corner: the kerb follows a circular fillet tangent to both kerb lines, a straight piece joins the strip end to the
// fillet (or the strip is cut back to where the fillet starts), the paving fills the band between the kerb and a concentric
// inner edge, and the wedge between the fillet and the sharp kerb corner becomes asphalt, as on the street.
// Each end draws its own half of the corner, up to the middle of the fillet. The fillet depends only on the two roads'
// centrelines and widths, so the two halves meet even when the two roads belong to different chunks, and no corner is
// drawn twice. A half is skipped (and its strip left as it was) when it would cross a carriageway or a building.
// Fillet radius by the wider road: 12 m (25 m and wider), 10 m, 8 m, 6 m, and smaller for sharp corners so the curve
// starts the same distance back. Typical urban design values, not surveyed per corner (estimate).
import {sejongKerb} from './road-paint.js';
const { min, max, hypot, ceil, floor, abs, atan2, cos, sin, tan, acos, sign, round, PI } = Math;
const MAX_REACH = 24, STEP = 1.2;
const rOf = W => W >= 25 ? 12 : W >= 15 ? 10 : W >= 9 ? 8 : 6;
// sidewalk width where two halves meet, from the road width only so both sides agree (the worker's class widths 4, 3, 1.8)
const wOf = W => W >= 15 ? 4 : W >= 9 ? 3 : 1.8;

// The kerb search advances at most MAX_REACH. A tangent may extend
// another 12 m along a candidate plus the one metre end tolerance.
const gridKey=(x,z)=>x*65536+z;
let S = new Map(), cx0 = 0, cz0 = 0, B = null, TB, ht, F = [], XS = null, D = new Set();
let verge,sections,shoulders,innerWalk,arc,fitWalk,halves=[];
// per chunk: B the road geometry builder, ways the chunk's roads (null for Mid chunks), T worker tables, h terrain height
// hd: surveyed paint of this chunk (traffic-ext/hd-roads.js), or null
export const reset = (b, ways, ch, T, h, hd, station, register) => {
  fitWalk=register;
  halves=[];
  verge=station?.verge;
  arc=station?.arc;
  const [wi,x,z]=station?.innerWalk||[];
  innerWalk=wi!=null && hd.survey?.platforms?.some(({profile:[p]})=>
    hypot(p[0]-x,p[1]-z)<.02)?wi:-1;
  sections=verge?[]:null;
  shoulders=verge?.[3]?.west?[]:null;
  B = b; TB = T; ht = h; cx0 = ch.tx * 500; cz0 = ch.tz * 500; S = new Map(); F = []; D = new Set(); XS = hd?.crossings?.length ? hd.crossings : null;
  (ways || []).forEach((r, wi) => {
    if (r.c < 1 || (r.c > 4 && !r.entrance) || r.b) return;
    const pad=MAX_REACH+13+r.w*.5;
    for (let i=1;i<r.pts.length;i++) {
      const [x,z]=r.pts[i-1],[u,v]=r.pts[i],row=[x,z,u,v,r.w*.5,wi,r.entrance,r.c];
      for (let a=Math.floor((min(x,u)-pad)/64);a<=Math.floor((max(x,u)+pad)/64);a++)
        for (let b=Math.floor((min(z,v)-pad)/64);b<=Math.floor((max(z,v)+pad)/64);b++) {
          const key=gridKey(a,b), group=S.get(key);
          if(group)group.push(row);else S.set(key,[row]);
        }
    }
  });
};

const cr = (ax, az, bx, bz) => ax * bz - az * bx;

// the corner this end runs into, or null
function corner(E, S) {
  const [d1x, d1z] = E.d, [m1x, m1z] = E.m, [kx, kz] = E.k;
  let best = null;
  for (const [ax, az, bx, bz, half, wi, entrance, cls] of S) {
    if (wi === E.wi) continue;
    const ux0 = bx - ax, uz0 = bz - az, L = hypot(ux0, uz0);
    if (L < .5) continue;
    const ux = ux0 / L, uz = uz0 / L, X = cr(d1x, d1z, ux, uz);
    if (abs(X) < .3) continue;
    // Some alleys flare at the zebra. Use the opening only at this
    // junction, never as the width of the parking aisle further in.
    const hw=Array.isArray(entrance) && abs((kx-entrance[0])*m1x+(kz-entrance[1])*m1z)<4 ?
      entrance[2] : half;
    // the kerb of that road on this end's side
    const side = sign(cr(ux, uz, kx - ax, kz - az)), off = cr(ux, uz, kx - ax, kz - az) * side;
    if (off < hw + .2) continue;
    const m2x = -uz * side, m2z = ux * side, lx = ax + m2x * hw, lz = az + m2z * hw;
    const t = cr(lx - kx, lz - kz, ux, uz) / X;
    if (!(t > -.5 && t < MAX_REACH)) continue;
    const adjacent = best && wi >= 0 && wi === best.wi && abs(t - best.t) <= 1;
    if (best && !adjacent && t >= best.t) continue;
    const K = [kx + d1x * t, kz + d1z * t], s = (K[0] - lx) * ux + (K[1] - lz) * uz;
    // along that road, toward the corner from its sidewalk side
    const d2 = m1x * ux + m1z * uz < 0 ? [ux, uz] : [-ux, -uz];
    if (d1x * m2x + d1z * m2z > -.2) continue;
    const th = acos(max(-1, min(1, d1x * d2[0] + d1z * d2[1]))), tn = tan(th / 2), Rw = entrance ? 2.6 : rOf(max(E.W, hw * 2));
    const R = Rw * min(1, tn), Lt = R / tn;
    // the fillet's far tangent point must lie on this piece: a piece across the junction (the same street going on, maybe at
    // another width) also meets this kerb line but does not bound this corner
    const sT = s - Lt * (d2[0] * ux + d2[1] * uz);
    if (sT < -1 || sT > L + 1) continue;
    // On a bend two adjacent segments may both reach this corner.
    // Prefer the one containing the true tangent, then the nearer kerb.
    const outside = max(0, -sT, sT - L);
    if (adjacent && (outside > best.outside || outside === best.outside && t >= best.t)) continue;
    best = { entrance, wi, cls, hw, outside, neighbour: wi === -1, t, K, d2, m2: [m2x, m2z], R, Lt, R0: R, Lt0: Lt, tn, wm: entrance ? 1.5 : min(wOf(E.W), wOf(hw * 2)) };
  }
  // Surveyed zebras end at the real kerb: the curve may not start before a zebra that lands on either kerb line
  if (best && XS) for (const row of XS) {
    if (!row) continue;
    const [x, z, u, v, r, h] = row;
    if (hypot(x - best.K[0], z - best.K[1]) > r + best.Lt + h + 4) continue;
    for (const e of [-1, 1]) {
      const px = x + e * r * v, pz = z - e * r * u;
      for (const [d, k] of [[E.d, E.k], [best.d2, best.K]]) {
        if (abs(cr(px - k[0], pz - k[1], d[0], d[1])) > 1.5) continue;
        const st = (best.K[0] - px) * d[0] + (best.K[1] - pz) * d[1];
        if (st > 0 && st - h - .3 < best.Lt) { best.Lt = max(0, st - h - .3); best.R = best.Lt * best.tn; }
      }
    }
  }
  return best;
}

// The neighbour road index skips all buildings. For a corner past its
// owner's boundary decode each relevant neighbour at most once.
// These buffers are already in the worker. No extra tile request.
export function outside(buffers, decode, contains, bounds, grid) {
  if (!buffers?.length) return;
  let tiles, add, at;
  return ([x,z], band) => {
    if (!tiles) {
      [add, at] = grid();
      tiles = buffers.map(b => {
        // All three chunk formats share the same tile header.
        const d = new DataView(b.buffer || b, b.byteOffset, b.byteLength);
        return {b, x: d.getInt16(6,true)*500, z: d.getInt16(8,true)*500};
      });
    }
    let owner = false;
    for (const tile of tiles) {
      const dx = abs(x - tile.x - 250), dz = abs(z - tile.z - 250);
      if (max(dx,dz) < 250) owner = true;
      // A large building can span a second boundary. Include a corner
      // neighbour before deciding that an empty point is clear.
      if (!tile.b || max(dx,dz) > 340) continue;
      for (const {pts} of decode(tile.b).buildings) add(...bounds(pts), pts);
      tile.b = null;
    }
    if (!owner) return true;
    return band.some(([a,b,u,v,w]) => [0,.5,1].some(f => {
      const X = a + u*w*f, Z = b + v*w*f;
      return at(X,Z).some(p => contains(X,Z,p));
    }));
  };
}

// One sidewalk strip about to be drawn: q its centreline points (along the road), s its side (+1 left of q, -1 right), w its
// width, hw half the carriageway width, ry the road lift, col the asphalt colour, wi the road's index. Draws the corner
// halves at both ends and returns q cut back to where each drawn fillet starts.
// ends(q, s, e): the measured width at an end (public/structs/footways), where it differs from w.
export function strip(q, s, w, hw, ry, col, wi, street, hitsBldg, nbHit, ends) {
  if (!B) return q;
  if (s<0 && wi===innerWalk) return [];
  const gate=s===1 && verge?.[4];
  const bend=gate && (wi===gate.main || wi===gate.side)?gate:s===1 && verge?.[3];
  const full=s===1 && verge && (w===4 || bend && wi===bend.side && w===bend.width);
  const north=bend?.east && (wi===bend.main || wi===bend.lead);
  const east=full && (north?bend.east:verge[2]?.[wi]);
  const side=bend && wi===bend.side && bend.edge;
  let out = q;
  for (let e = 0; e < 2; e++) {
    // A short pinch between two full strips is part of the same
    // footway. It has no free end from which to turn a corner.
    if (q.prev && q.next && q.length < 3) continue;
    const n = out.length, a = out[e ? n - 2 : 0], b = out[e ? n - 1 : 1], dx = b[0] - a[0], dz = b[1] - a[1], L = hypot(dx, dz);
    if (!L) continue;
    const ax = dx / L, az = dz / L, mx = -az * s, mz = ax * s, p = e ? b : a;
    // A strip cut at the tile edge continues in the next tile. A road
    // whose real end is across that edge still owns half of its corner.
    const reach = max(abs(p[0] - cx0 - 250), abs(p[1] - cz0 - 250));
    // The east walk continues in the next tile. Only that strip
    // reaches the side road and owns its corner.
    if(east && e && reach>250)continue;
    if (abs(reach - 250) < 2 || reach > 315) continue;
    const E = { k: [p[0] + mx * hw, p[1] + mz * hw], d: e ? [ax, az] : [-ax, -az], m: [mx, mz], w: ends?.(out, s, e) ?? w, W: hw * 2, ry, col, wi };
    const near = [];
    for (const f of [0, .5, 1]) for (const g of nbHit.at(E.k[0] + E.d[0] * MAX_REACH * f, E.k[1] + E.d[1] * MAX_REACH * f)) near.push([g[0], g[1], g[2], g[3], g[4], -1]);
    // The cut can lie metres beyond the nominal tile edge. An exact
    // continuation already owns the next kerb. Do not reach through
    // it to a distant junction and pave over its side streets.
    if (reach > 250 && near.some(([x,z,u,v,h]) => {
      if (abs(h-hw)>.01) return false;
      const dx=u-x,dz=v-z,d=dx*E.d[0]+dz*E.d[1];
      if (abs(d)<.5 || abs(d)<.999*hypot(dx,dz)) return false;
      return hypot((d>0?x:u)-p[0],(d>0?z:v)-p[1])<.01;
    })) continue;
    const local=S.get(gridKey(Math.floor(E.k[0]/64),Math.floor(E.k[1]/64)));
    const c = corner(E, local ? (near.length ? local.concat(near) : local) : near);
    // Whether and where to cut the strip uses the radius without surveyed paint (R0, Lt0), so the strips (and the props
    // placed along them) are the same whether or not the chunk's HD tile has arrived; the paint only tightens the arc.
    // Two roads that part at a sharp angle leave a tight curve. A pavement wider than its radius still turns there if it has room to
    // narrow on the way: without the corner bare ground ran out to a point between the roads.
    if (!c || c.R0 < c.wm + .3) continue;
    const tight = c.R0 < E.w + .3;
    if (tight && E.w - c.wm > c.t - c.Lt0) continue;
    const check = reach > 250;
    if (check && (!c.neighbour || !nbHit.outside)) continue;
    const cut = c.Lt0 - c.t;
    let q2 = out;
    if (cut > 0) {
      q2 = trim(out, e, cut);
      if (!q2) continue;
      E.k = [c.K[0] - E.d[0] * c.Lt0, c.K[1] - E.d[1] * c.Lt0]; c.t = c.Lt0;
      if (ends) E.w = ends(q2, s, e) ?? w;
    }
    const key = round(E.k[0] * 4) + ',' + round(E.k[1] * 4) + ',' + round(c.K[0] * 4) + ',' + round(c.K[1] * 4);
    if (D.has(key)) continue;
    const g0 = fit(half(E, { ...c, R: c.R0, Lt: c.Lt0 }), street, hitsBldg, nbHit);
    if (!g0) continue;
    let g = g0;
    if (c.Lt < c.Lt0) {
      const R = max(c.R, (tight ? c.wm : max(E.w, c.wm)) + .3);
      g = fit(half(E, { ...c, R, Lt: R / c.tn }), street, hitsBldg, nbHit) || g0;
    }
    if (check && (nbHit.outside(c.K,g) || g.some(([x,z,u,v,w]) =>
        hitsBldg(x,z) || hitsBldg(x + u*w*.5, z + v*w*.5)))) continue;
    D.add(key);
    if(arc && s===1 && g.length===arc.length && (
        wi===60 && hypot(g[0][0]+491.97,g[0][1]-3589.85)<.04 ||
        wi===8 && hypot(g[0][0]+342.90,g[0][1]-3456.93)<.04))
      for(let i=0;i<g.length;i++)[g[i][0],g[i][1]]=arc[i];
    const bridge=bend?.lead!=null && wi===bend.lead && c.wi===bend.side;
    if(full && bend && (side && c.wi===bend.main || (bridge || wi===bend.main) && c.wi===bend.side)) {
      // The curved approach and the straight road see different
      // tangents. Replace the two paving edges with one A4 turn.
      // Keep the separate asphalt fans under it.
      const [x,z,nx,nz]=g[0],ox=x+w*nx,oz=z+w*nz;
      // A second strip can approach the same turn from behind. Join
      // the two straight strips once at the start of the main one.
      const [X,Z,t]=bridge?bend.seam:bend.back;
      const path=bridge?[[sejongKerb(east,t),t]]:side?bend.sidePath:bend.mainPath;
      const first=side?[x,sejongKerb(side,x)]:[sejongKerb(east,z),z];
      if(first.every(Number.isFinite)) {
        const arc=[first,...path];
        let d=0;
        for(let j=0;j<arc.length;j++) {
          const [a,b]=arc[j],f=j/path.length;
          const u=ox+f*(X-ox)-a,v=oz+f*(Z-oz)-b;
          const len=hypot(u,v);
          if(j)d+=hypot(a-arc[j-1][0],b-arc[j-1][1]);
          g[j]=[a,b,u/len,v/len,len,d];
        }
        g.length=arc.length;
        if(bend.apex) {
          // Both road fans must share the same apex too. The original
          // split roads can disagree about its position by several metres.
          g.arc=bridge?[]:g.slice();
          g.apex=bend.apex;
        }
      }
    } else if(east) {
      // Widen toward the measured kerb. Keep the outside of the
      // paving and rejoin the other half at its original tangent.
      const x=sejongKerb(east,g[0][1]),length=g.at(-1)[5];
      if(x<g[0][0] && length>0) {
        const shift=x-g[0][0];
        for(const p of g) {
          const d=shift*(1-p[5]/length),u=p[2]*p[4]-d,v=p[3]*p[4];
          p[0]+=d;
          p[4]=hypot(u,v);
          p[2]=u/p[4];p[3]=v/p[4];
        }
      }
    }
    // The corner belongs to the larger road, whose asphalt is darker. In the tone of a small street it lay there as a pale triangle.
    const tone = TB[4][c.cls]?.map(v => v ** 2.2);
    if (tone && tone[0] < E.col[0]) E.col = tone;
    draw(E, c, g);
    halves.push([E, c, g, !check && street, hitsBldg, nbHit]);
    out = q2;
  }
  // Share rows only on the narrow side. A corner that moved the
  // endpoint already fills this space, including the kerb ramp.
  if(q.prev && q[0]===out[0])out.unshift(q.prev);
  if(q.next && q.at(-1)===out.at(-1))out.push(q.next);
  if(full && (east || side || wi===verge[0]))sections.push([B.p.length/3,out,east,side,wi]);
  return out;
}

// Only the outside vertex of a carriageway ribbon touches the pavement.
// Preserve the traffic axis and both inside edges of a divided street.
export function registerShoulder(r,ways,start,n) {
  if(!shoulders || r.beforeClip)return;
  const bend=verge[3];
  for(const wi of [verge[0],bend.lead,bend.main,verge[4]?.main])if(ways[wi]===r)
    shoulders.push([start,n,r.w>16?5:3,wi]);
}

// One lateral displacement for asphalt, paving and all kerb faces.
// Interpolate back to the unmodified width before the next junction.
function flare(wi,x,z) {
  const bend=verge[3],west=wi===verge[0];
  if(wi===verge[4]?.main) {
    const edge=verge[4].east,target=sejongKerb(edge,z);
    if(target==null)return 0;
    return max(0,target-x)*min(1,(z-edge[0][0])/10);
  }
  if(!bend?.west || !west && wi!==bend.lead && wi!==bend.main)return 0;
  const edge=west?bend.west:bend.east;
  const target=sejongKerb(edge,z);
  if(target==null)return 0;
  if(west)return min(0,target-x)*min(1,(z-edge[0][0])/18);
  return max(0,target-x)*min(1,(z-edge[0][0])/3);
}

// A4 footway cross sections for the plaza. Widen the existing sidewalk
// up to the measured kerb without moving the traffic or the asphalt axis.
// Only full-width paving sections with a corresponding A4 edge qualify.
export function fitFootway({pos,uv}) {
  if(!sections)return;
  const move=(j,d,z)=>{
    const p=j*3,x=pos[p],t=pos[p+2];
    pos[p]+=d;
    pos[p+2]=z;
    pos[p+1]+=ht(pos[p],z)-ht(x,t);
  };
  for(const [start,n,stride,wi] of shoulders||[])for(let k=0;k<n;k++) {
    const j=start+k*stride,z=pos[3*j+2],d=flare(wi,pos[3*j],z);
    if(d)move(j,d,z);
  }
  for(const [start,q,east,side,wi] of sections)for(let i=0;i<q.length;i++) {
    const u=start+2*i;
    // The side road turns east. Read the kerb at X there and Z
    // elsewhere. Preserve the normal at the seam of the east walk.
    const x=pos[3*u+3],Z=pos[3*u+5],d=flare(wi,x,Z);
    const z=east||side||d?Z:q[i][1];
    const target=sejongKerb(side||east||verge[1],side?x:z);
    if(target==null && !d)continue;
    const shift=d||target-(side?z:x);
    // At the refuge the two side streets run in opposite directions.
    // Widen the southern landing northward and the northern one southward.
    const negative=east || side && verge[4] && wi===verge[3].side;
    if(!d && (negative?-shift:shift)<.001)continue;
    // The worker emits the paving followed by each strip of its kerb
    // profile. Keep the profile, surface UVs and props on the same edge.
    const adjust=k=>move(k,side?0:shift,side?pos[3*k+2]+shift:east?pos[3*k+2]:z);
    if(!east && !side && !d)move(u,0,z);
    adjust(u+1);
    uv[2*u]+=d?-abs(d):abs(shift);
    for(let j=1;j<TB[17][16][11].length;j++) {
      adjust(u+2*j*q.length);
      adjust(u+2*j*q.length+1);
    }
  }
  sections=shoulders=verge=null;
}

// The first and last rows of the gap come from the actual two walk
// ribbons. Span only the measured uninterrupted pavement, with no new
// furniture or extra crossings near the bus stop. Keep the outside of
// the 4 m worker strip fixed, just as fitFootway does on either side.
export function joinFootway() {
  const {main,east}=verge[4],runs=sections.filter(s=>s[4]===main);
  if(runs.length!==2)return;
  const a=runs[0][0]+2*(runs[0][1].length-1),b=runs[1][0];
  const from=B.p[3*a+5],to=B.p[3*b+5];
  if(from-to<3 || to<east[0][0]+10 || from>east.at(-1)[0]-4)return;
  const rows=Math.ceil((from-to)/3),rim=[];
  for(let i=0;i<=rows;i++) {
    const along=k=>B.p[3*a+k]+(B.p[3*b+k]-B.p[3*a+k])*i/rows;
    const z=along(5),x=sejongKerb(east,z);
    const top=(u,v)=>B.v(u,ht(u,v)+TB[5][1]+.13,v,0,1,0,TB[6],1,u-x,from-z);
    const j=top(x,z),k=top(along(0),along(2));
    if(i)B.q(rim[i-1][0],j,k,rim[i-1][1]);
    rim.push([j,k]);
  }
  kerbFaces(rim);
}

// A4 pedestrian refuges. Match the local road lift. The low section
// spanning both bands is an estimated kerb ramp. Never add a barrier
// or a traffic collider across the walking route.
export function refuges(islands) {
  for(const [left,right,profile] of islands) {
    const rim=[];
    let last;
    for(const [x,n,s] of profile) {
      const lift=TB[5][1]+.05+.08*min(1,max(0,left-x,x-right));
      const top=z=>B.v(x,ht(x,z)+lift,z,0,1,0,TB[6],1,abs(z-n),x);
      const i=top(n),j=top(s);
      if(last)B.q(last[0],i,j,last[1]);
      rim.push([i,j]);
      last=[i,j];
    }
    kerbFaces(rim);
  }
}

// Ignore unsupported kerbs in stale or incomplete road tiles. Use the
// inboard edge to find the adjacent surface in the direction of travel.
export function supportedPlatforms(hd,nearby,neighbours,dist) {
  const platforms=hd.survey.platforms.filter(({profile:p})=>{
    const [x,z,X,Z]=p[p.length>>1],w=hypot(X-x,Z-z);
    const u=(Z-z)/w,v=(x-X)/w;
    const along=s=>!s[9] && s[4]>=3.25 && s[5]*u+s[6]*v>.94 &&
      dist(x,z,s[0],s[1],s[2],s[3])<s[4]+6.5;
    return nearby(x,z).some(s=>s[8]<=3 && along(s)) || neighbours(x,z).some(along);
  });
  return {...hd,survey:{...hd.survey,platforms}};
}

// The two A4 edges do not have a constant offset. Walk both of them
// in the direction of the approaching bus. Drop the kerb across the
// span where a B3 pedestrian band meets the platform. Lifts and ramp
// lengths are estimates relative to the same terrain as the road.
export function busPlatforms({survey,crossings}) {
  for(const {profile,owned} of survey.platforms) {
    if(!owned)continue;
    const rim=[];
    let last,along=0;
    for(const [x,z,X,Z] of profile) {
      let ramp=1;
      for(const [a,b,u,v,w,h] of crossings||[]) {
        if(w<2.5)continue;
        const dx=(x+X)*.5-a,dz=(z+Z)*.5-b;
        if(abs(dx*v-dz*u)>w+3.6)continue;
        ramp=min(ramp,max(0,(abs(dx*u+dz*v)-h-.5)/1.5));
      }
      if(last)along+=hypot(x-last[0],z-last[1]);
      const lift=TB[5][1]+.045+.085*ramp;
      const i=B.v(x,ht(x,z)+lift,z,0,1,0,TB[6],1,0,along);
      const j=B.v(X,ht(X,Z)+lift,Z,0,1,0,TB[6],1,hypot(X-x,Z-z),along);
      if(last)B.q(i-2,i,j,j-2);
      rim.push([i,j]);
      last=[x,z];
    }
    kerbFaces(rim);
  }
}

function kerbFaces(rim) {
  const ring=rim.map(a=>a[0]).concat(rim.reverse().map(a=>a[1]));
  const edge=k=>B.p.slice(k*3,k*3+3);
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [x,y,z]=edge(ring[j]),[X,Y,Z]=edge(ring[i]);
    const L=hypot(X-x,Z-z);
    if(L<.001)continue;
    const face=(a,h,b,u,v)=>B.v(a,h,b,(Z-z)/L,0,(x-X)/L,TB[7],-1,u,v);
    B.q(face(x,y,z,1,0),face(X,Y,Z,1,L),
      face(X,Y-.22,Z,0,L),face(x,y-.22,z,0,0));
  }
}

// q shortened by len metres at its start (e 0) or end (e 1), or null when under 3 m would be left
function trim(q, e, len) {
  const P = e ? q.slice() : q.slice().reverse();
  let tot = 0;
  for (let i = 1; i < P.length; i++) tot += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  if (tot - len < 3) return null;
  while (P.length > 1) {
    const a = P.at(-2), b = P.at(-1), L = hypot(b[0] - a[0], b[1] - a[1]);
    if (L > len + .05) { const t = (L - len) / L; P[P.length - 1] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; break; }
    P.pop(); len -= L;
    if (len < .05) break;
  }
  if (P.length < 2) return null;
  return e ? P : P.reverse();
}

// Each road draws the half of a corner that begins at its own pavement. A short street, or one with houses at the kerb, may have no
// pavement, and then the kerb broke off in the middle of the curve and bare ground ran on to a point. Once all roads of the tile are
// laid, carry such corners round to the far end. Alleys under 5 m keep the open mouth that cars turn into.
export function closeCorners() {
  if (verge) return;
  for (const [E, c, g, street, hitsBldg, nbHit] of halves.slice()) {
    const { K, d2, m2, wm } = c;
    if (!street || c.entrance || c.hw < 2.5) continue;
    // Leave the pointed noses of medians (under 60 degrees) and mouths that hardly turn (over 148): their kerbs already meet.
    const turn = E.d[0] * d2[0] + E.d[1] * d2[1];
    if (turn > .5 || turn < -.85) continue;
    if (halves.some(([e, { K: k }]) => hypot(k[0] - K[0], k[1] - K[1]) < 3 && e.d[0] * d2[0] + e.d[1] * d2[1] > .95)) continue;
    const T = [K[0] - d2[0] * g.c[4], K[1] - d2[1] * g.c[4]];
    // The next tile draws its own pavement. Only where a road crosses right behind the corner is there surely none.
    if (c.neighbour && ![1, 2, 3].some(s => nbHit(T[0] - d2[0] * s + m2[0] * wm, T[1] - d2[1] * s + m2[1] * wm, 1.5))) continue;
    const far = { ...E, k: T, d: d2, m: m2, w: wm, wi: c.wi };
    const h = fit(half(far, { ...c, t: g.c[4], d2: E.d, m2: E.m, R: g.c[2], Lt: g.c[4] }), street, hitsBldg, nbHit);
    if (h) draw(far, { ...c, cls: 0, neighbour: false }, h);
  }
}

// kerb line path from the strip end to the middle of the fillet: [x, z, inward x, inward z, width, along]
function half(E, { t, K, d2, m2, R, Lt, wm, entrance }) {
  const [d1x, d1z] = E.d, [m1x, m1z] = E.m;
  const T1 = [K[0] - d1x * Lt, K[1] - d1z * Lt], T2 = [K[0] - d2[0] * Lt, K[1] - d2[1] * Lt];
  const cx = T1[0] + m1x * R, cz = T1[1] + m1z * R;
  if (abs(hypot(T2[0] - cx, T2[1] - cz) - R) > .05 * R || hypot(T2[0] + m2[0] * R - cx, T2[1] + m2[1] * R - cz) > .05 * R) return null;
  const a1 = atan2(T1[1] - cz, T1[0] - cx);
  let da = atan2(T2[1] - cz, T2[0] - cx) - a1;
  if (da > PI) da -= 2 * PI; else if (da < -PI) da += 2 * PI;
  const P = [[...E.k, m1x, m1z]], straight = t - Lt > .3;
  if (straight) P.push([...T1, m1x, m1z]);
  // An access drive has no opposite sidewalk strip to draw the
  // second half. Continue the curve all the way to its kerb.
  if (!entrance) da /= 2;
  const n = max(1, ceil(abs(da) * R / STEP)), i0 = P.length - (straight ? 1 : 0);
  for (let k = straight ? 1 : 0; k <= n; k++) {
    const a = a1 + da * k / n, x = cx + cos(a) * R, z = cz + sin(a) * R;
    P.push([x, z, (cx - x) / R, (cz - z) / R]);
  }
  let s = 0;
  const tot = max(0, t - Lt) + (R < E.w + .3 ? 0 : abs(da) * R); // a tight curve starts at its final width
  const g = P.map((p, i) => {
    if (i) s += hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]);
    return [...p, E.w + (wm - E.w) * min(1, s / (tot || 1)), s];
  });
  g.arc = g.slice(i0);
  g.c = [cx, cz, R, K, Lt];
  // the kerb line this half starts from, and the other one (none where one half draws the whole curve)
  g.c.own = E.d; g.c.other = entrance ? null : d2;
  g.c.tight = R < E.w + .3;
  return g;
}

// A building standing right at the corner: the inner edge of the curved paving band (radius R - w) cuts across the building's
// corner, which the straight strips never reach. Narrow the band there (down to 1.2 m) instead of dropping the whole corner;
// the ground between the narrowed band and the building is the plain paved terrain, as beside any straight strip.
function fit(g, street, hitsBldg, nbHit) {
  if (!g) return null;
  for (const p of g) {
    while (hitsBldg(p[0] + p[2] * p[4], p[1] + p[3] * p[4]) && p[4] > 1.2) p[4] -= .25;
  }
  // no width step over .4 m between neighbouring samples (the band edge stays a smooth line)
  for (let k = 0; k < 2; k++) for (let i = 0; i < g.length; i++) {
    const a = g[i - 1]?.[4] ?? 1e9, b = g[i + 1]?.[4] ?? 1e9;
    g[i][4] = min(g[i][4], a + .4, b + .4);
  }
  return clear(g, street, hitsBldg, nbHit) ? g : null;
}
function clear(g, street, hitsBldg, nbHit) {
  for (const [x, z, nx, nz, w] of g) for (const f of [.5, 1]) {
    const px = x + nx * w * f, pz = z + nz * w * f;
    if (street(px, pz, .1, -1) || nbHit(px, pz, .1) || f == 1 && hitsBldg(px, pz)) return false;
  }
  return true;
}

// TB: worker tables (6 paving colour, 7 kerb colour, 17[16][11] kerb profile, the same as the straight strips)
function draw(E, { K, entrance, cls, neighbour }, g) {
  // A long tangent before the fillet can span multiple DEM triangles.
  // Split the accepted strip and its kerb together, leaving the footprint,
  // the curved fan and the width checks at the junction unchanged.
  const a = g[0], b = g[1];
  const tangent = b && a[2] === b[2] && a[3] === b[3] ? b[5] : 0;
  if (tangent > 3) {
    const n = ceil(tangent / 2);
    const y = ht(a[0], a[1]), rise = ht(b[0], b[1]) - y;
    for (let k = 1; k < n; k++) {
      const t = k / n;
      const h = ht(a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]));
      if (abs(h - y - t * rise) <= .12) continue;
      for (let j = n - 1; j > 0; j--)
        g.splice(1, 0, a.map((v, i) => v + (b[i] - v) * j / n));
      break;
    }
  }
  F.push(g.c);
  const swY = E.ry + .13, up = [0, 1, 0], kerb = TB[7], KERB = TB[17][16][11];
  // paving band (same vertex layout as the worker's sidewalk ribbon: u = metres from the kerb, v = metres along)
  // The next kerb band starts on the exact same terrain sample.
  const edge=[];
  fitWalk?.(B.p.length / 3, g.length * 2, swY);
  let prev = -1;
  for (const [x, z, nx, nz, w, s] of g) {
    const ox = x + nx * w, oz = z + nz * w;
    const y=ht(x,z);
    edge.push(y);
    const a = B.v(x, y + swY, z, ...up, TB[6], 1, 0, s);
    B.v(ox, ht(ox, oz) + swY, oz, ...up, TB[6], 1, w, s);
    if (prev >= 0) B.q(prev, prev + 1, a + 1, a);
    prev = a;
  }
  // kerb (the straight strips' profile, offsets measured into the paving)
  for (let e = 0; e + 1 < KERB.length; e++) {
    const [oa, ya] = KERB[e], [ob, yb] = KERB[e + 1], L = hypot(ob - oa, yb - ya), ny = (ob - oa) / L, nh = -(yb - ya) / L;
    let p = -1, i=0;
    for (const [x, z, nx, nz, , s] of g) {
      const sh = kerb.map(v => v * (.72 + .16 * ny + .1 * abs(nx * nh)));
      const V = (o, y, u) => { const px = x + nx * o, pz = z + nz * o; return B.v(px, (u ? edge[i]=ht(px,pz) : edge[i]) + E.ry + y, pz, nx * nh, ny, nz * nh, sh, -1, u, s); };
      const va = V(oa, ya, 0);
      V(ob, yb, 1);
      i++;
      if (p >= 0) B.q(p, p + 1, va + 1, va);
      p = va;
    }
  }
  // asphalt wedge between the fillet and the sharp kerb corner, in rings toward the corner (a big fan let DEM bumps poke through)
  // drawn just under every carriageway ribbon (lowest lift TB[5][4]) so zebras and paint ending at the kerb corner stay on top
  const wy = TB[5][4] - .005;
  if(g.apex)K=g.apex;
  const RINGS = 4;
  g.c.push(B.p.length/3);
  // The other road draws the second half of the wedge along its own sidewalk. A narrow street often has none, and paving showed
  // through as a triangle in the mouth. Go on to the far end of the curve in a few rows: under a sidewalk they stay hidden.
  const rows = g.arc.slice(), n = rows.length;
  if ((cls === 4 || neighbour) && !entrance && !g.apex && n > 1) {
    const l = hypot(g.c[0] - K[0], g.c[1] - K[1]), u = (g.c[0] - K[0]) / l, v = (g.c[1] - K[1]) / l;
    for (const i of n > 2 ? [n >> 1, 0] : [0]) {
      const x = rows[i][0] - K[0], z = rows[i][1] - K[1], d = 2 * (x * u + z * v);
      rows.push([K[0] + d * u - x, K[1] + d * v - z]);
    }
  }
  fitWalk?.(B.p.length / 3, rows.length * (RINGS + 1), wy);
  let q = -1;
  for (const [x, z] of rows) {
    const v0 = B.p.length / 3;
    for (let r = 0; r <= RINGS; r++) {
      const px = x + (K[0] - x) * r / RINGS, pz = z + (K[1] - z) * r / RINGS;
      B.v(px, ht(px, pz) + wy, pz, ...up, E.col, 0, .06, -9); // -9 along the road: the shader gives it the tone of a carriageway
    }
    if (q >= 0) for (let r = 0; r < RINGS; r++) B.q(v0 + r + 1, v0 + r, q + r, q + r + 1);
    q = v0;
  }
  g.c.push(B.p.length / 3 - (rows.length - n) * (RINGS + 1)); // paint is laid on the first half only
}

// Only the asphalt triangles between the arc and the road. Keep
// sidewalk tops, vertical faces and neighbouring paths out of the mask.
export function cornerFace(i) {
  let l=0,r=F.length;
  while(l<r) {
    const m=(l+r)>>1;
    if(i<F[m][5])r=m;
    else if(i>=F[m][6])l=m+1;
    else return true;
  }
  return false;
}

// A zebra (crossing pad from the worker: start p0, along dx dz, half width hw across, lift dy) whose end lands where a drawn
// fillet has pulled the kerb back would stop short of the kerb on bare asphalt. Real markings run to the kerb, so the pad gets
// a piece as deep as the pad on that side reaching under the curved kerb. Its bars continue those of the pad, and it has no stop bar or arrows.
export function zebra(p0x, p0z, dx, dz, hw, dy, dLen, count) {
  // The worker has just finished the centre strip. Register it before
  // testing for optional wings, including corners with no flared kerb.
  if (count) fitWalk?.(B.p.length / 3 - count, count, dy);
  if (!F.length) return;
  // a surveyed zebra here replaces this pad (traffic-ext/hd-paint.js), and the corner already stops short of it
  const cxp = p0x + dx * 1.8, czp = p0z + dz * 1.8;
  if (XS?.some(r => r && hypot(r[0] - cxp, r[1] - czp) < 10)) return;
  const rx = dz, rz = -dx;
  for (const sd of [-1, 1]) {
    let ext = 0;
    for (const al of [0, dLen / 3, dLen * 2 / 3, dLen]) {
      const px = p0x + dx * al + rx * sd * hw, pz = p0z + dz * al + rz * sd * hw;
      for (const f of F) {
        const [cx, cz, R, K, Lt] = f, { own, other } = f;
        // At the tip of a tight corner the zebras of both roads meet already, and longer ones would cross.
        if (f.tight || hypot(px - K[0], pz - K[1]) > Lt + 1.5) continue;
        // Where shops stand right at the street its kerb is missing, and only the half from the other road is drawn.
        // Bars beyond the carriageway would then lie in front of the doors.
        // A third road at the junction has no part in this corner: its bars would run on across the mouth of the others.
        const along = abs(own[0] * dx + own[1] * dz);
        if (other && (along < .85 || along < abs(other[0] * dx + other[1] * dz))) continue;
        const ox = px - cx, oz = pz - cz, bq = ox * rx * sd + oz * rz * sd, cq = ox * ox + oz * oz - R * R;
        if (cq <= 0) continue;
        const disc = bq * bq - cq;
        if (disc < 0) continue;
        const e = -bq - Math.sqrt(disc);
        if (e > 0 && e < 8) ext = max(ext, e);
      }
    }
    if (!ext) continue;
    // The road shader stretches the bars of the pad by s. In units of s this piece has the same bars with s = 1:
    // its number k of half steps grows by whole pairs until it reaches under the kerb.
    let k = floor((hw + .385) / .48);
    const S = (hw - .1) / (.48 * k - .24), u0 = hw - .5;
    while ((.48 * k - .24) * S < hw + ext + .2) k += 2;
    const w = .48 * k - .14, H = w * S, col = [w / 30, 0, 0];
    // Follow the ground like the main pad and clear the kerb-side asphalt. The first row
    // starts at v 0.001, not 0: hd-paint.js finds worker pads by rows starting at v 0, and this is not one
    const nz = ceil(dLen), nx = ceil(H - u0);
    fitWalk?.(B.p.length / 3, (nz + 1) * (nx + 1), dy + .02);
    for (let iz = 0; iz <= nz; iz++) for (let ix = 0; ix <= nx; ix++) {
      const wv = max(1e-3, dLen * iz / nz), u = sd * (u0 + (H - u0) * ix / nx), x = p0x + dx * wv + rx * u, z = p0z + dz * wv + rz * u;
      const v = B.v(x, ht(x, z) + dy + .02, z, 0, 1, 0, col, 2, u / S, wv);
      if (iz && ix) B.q(v - nx - 2, v - nx - 1, v, v - 1);
    }
  }
}
