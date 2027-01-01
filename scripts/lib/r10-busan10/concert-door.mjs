// Four existing curved lobby bays become a chord with a shallow recess.
// u increases clockwise along the doors. v runs out toward the northeast.
// In the GLB x is east, z south. Keep the original origin and ry = 0.
import { readFileSync, writeFileSync } from 'node:fs';
export const id = 'busan-concert-hall';

// Outline in metres: two straight sides tangent to a round end, closed by a flat west end.
const R = 36.7, CX = 9, CZ = -.7, XW = -46, n1 = [-.27, -.963], n2 = [-.217, .976];
const B = [CX + R * n1[0], CZ + R * n1[1]], K = [CX + R * n2[0], CZ + R * n2[1]];
const a0 = Math.atan2(n1[1], n1[0]) + Math.PI * 2, a1 = Math.atan2(n2[1], n2[0]) + Math.PI * 2, ARC = a1 - a0;
const zN = (x, i) => { const p = [B[0] - n1[0] * i, B[1] - n1[1] * i]; return p[1] + (x - p[0]) * -n1[0] / n1[1]; };
const zS = (x, i) => { const p = [K[0] - n2[0] * i, K[1] - n2[1] * i]; return p[1] + (x - p[0]) * -n2[0] / n2[1]; };
const SIDE = B[0] - XW, L1 = SIDE, L2 = L1 + ARC * R, L3 = L2 + (K[0] - XW), LEN = L3 + zS(XW, 0) - zN(XW, 0);
/** Plan point at running length p (0 at the north west corner, clockwise seen from above), i metres inside the outline. */
export function at(p, i = 0) {
  p = (p % LEN + LEN) % LEN;
  if (p < L1) { const x = Math.max(XW + i, XW + p - n1[0] * i); return [x, zN(x, i)]; }
  if (p < L2) { const a = a0 + (p - L1) / R; return [CX + (R - i) * Math.cos(a), CZ + (R - i) * Math.sin(a)]; }
  if (p < L3) { const x = Math.max(XW + i, K[0] - (p - L2) - n2[0] * i); return [x, zS(x, i)]; }
  const t = (p - L3) / (LEN - L3), x = XW + i; return [x, zS(x, i) + (zN(x, i) - zS(x, i)) * t];
}
export const LENGTH = LEN;
const sides = [[[L1 + 25, L1 - 2.5], [L1 - 8, L1 - 17], [L1 - 18.2, L1 - 27], [L1 - 28.2, 1.5]], [[L2 - 13, L2 + 2.5], [L2 + 8, L2 + 17], [L2 + 18.2, L2 + 27], [L2 + 28.2, L3 - 1.5]]];
export const shell = {R, L1, L2, L3, LEN, zN, zS, sides};
const first=a0-2*Math.PI, unit=ARC/34;
const angle=first+14*unit, radius=R-4.2;
const c=Math.cos(angle), s=Math.sin(angle);
const r=radius*Math.cos(2*unit), w=radius*Math.sin(2*unit);
// The outer half of the apron blends into the park. The game takes the
// higher of this plane and its active 10 m ground triangles.
const edge=7.52, lip=2.25, datum=3.45, lift=.44, back=-.56;
const cross=.03, inner=.027, outer=.077, base=.141+inner*datum-lift;
// Let people cross from the grass as well as approach the doors head-on.
// Both wings fade below grade before their outside edge, including on
// the overview terrain where an ungraded side curb would stand 22 cm tall.
const wing=3.4, taper=.086, returnV=-1.12;
const q=n=>+n.toFixed(5);
export const front=(u,v)=>[q(CX+(r+v)*c-u*s),q(CZ+(r+v)*s+u*c)];
export const local=(x,z)=>[(z-CZ)*c-(x-CX)*s,(x-CX)*c+(z-CZ)*s-r];
export const landing=(u,v)=>base-cross*u-inner*v-(outer-inner)*Math.max(0,v-lip)-taper*Math.max(0,Math.abs(u)-w);
const arch=(i,rad=radius)=>[q(CX+rad*Math.cos(first+unit*i)),q(CZ+rad*Math.sin(first+unit*i))];
const rect=(u,U,v,V)=>[[u,v],[U,v],[U,V],[u,V]].map(p=>front(...p));
export const plan={c,s,r,w,edge,lip,back,first,unit,left:12,right:16,base,cross,inner,outer,wing,taper,returnV};
export function concertSite(previous) {
  if (previous.id!==id || previous.ry!==0 || previous.yOff!==0 || previous.r!==50 ||
      ![1,17].includes(previous.coll?.length)) throw Error('Review Busan Concert Hall placement');
  const body=[at(0,4.2).map(q)];
  for (let i=0;i<=34;i++) {
    if (i===plan.left) body.push(front(-w,0),front(-w,back+.1),front(w,back+.1),front(w,0));
    if (i<plan.left || i>plan.right) body.push(arch(i));
  }
  body.push(at(L3,4.2).map(q));
  const canopy=[];
  for (let i=8;i<=28;i++) canopy.push(arch(i,36.3));
  for (let i=28;i>=8;i--) canopy.push(arch(i));
  const header=[front(-w,back),front(w,back)];
  for (let i=plan.right;i>=plan.left;i--) header.push(arch(i));
  const coll=[{pts:body,h:17.8},{pts:canopy,h:3.55,low:2.94},
    {pts:header,h:17.8,low:3},{pts:rect(-w,w,back,.03),h:3.03,low:2.66}];
  for (let j=-2;j<=2;j++) {
    const u=j*w/2;
    coll.push({pts:rect(u-.069,u+.069,back,.03),h:2.66});
  }
  // The eight existing brick skirts flare well beyond the glass cylinder.
  // Leave the breaks between them open. Follow the original arc segments.
  for (const [k,side] of sides.entries()) side.forEach(([a,b],j)=>{
    const n=j?1:k?5:8, pts=[];
    for (let t=0;t<=n;t++) pts.push(at(a+(b-a)*t/n,j?0:1.2).map(q));
    for (let t=n;t>=0;t--) pts.push(at(a+(b-a)*t/n,4.2).map(q));
    coll.push({pts,h:8.6});
  });
  const [x,z]=front(0,0);
  const plat=[];
  for (const k of [0,-1,1]) {
    const tilt=cross+k*taper, width=k ? wing/2 : w, u=k*(w+width);
    for (const [from,to,fall] of [[k ? returnV : back,lip,inner],[lip,edge,outer]]) {
      const dx=tilt*s-fall*c, dz=-tilt*c-fall*s;
      const h=landing(u,from)+tilt*u+fall*from-dx*x-dz*z;
      plat.push({pts:rect(u-width,u+width,from,to),slope:[q(h),q(dz),0,q(dx)]});
    }
  }
  return {...previous,coll,plat,walkSlope:1,viewColl:coll.map((_,i)=>i),
    groundOffset:[...front(0,datum),-lift],emissiveNight:1.05};
}

// Preserve unrelated properties and every other entry byte for byte.
export function writeWalk(siteId) {
  const table = new URL('../../../public/data/landmarks-meta.json', import.meta.url);
  const src = readFileSync(table, 'utf8');
  const rows = JSON.parse(src).meta.filter(e => e.id === siteId);
  if (rows.length !== 1) throw Error('Expected one Busan Concert Hall');
  const before = JSON.stringify(rows[0]), after = JSON.stringify(concertSite(rows[0]));
  if (!src.includes(before)) throw Error('Unexpected landmark catalogue format');
  if (before !== after) writeFileSync(table, src.replace(before, () => after));
}
