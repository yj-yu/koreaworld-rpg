// 소래습지생태공원. Incheon Tour ITD21121615132555085, photos 59320
// and 59828 (2021-09-28), Incheon guidebook 2026 p.23. Estimated sizes
// and placement. The southwest mill faces the reed-bed approach.
// [latitude, longitude, bearing clockwise from north, angle of the cross]
import { model } from './steel.js';

const mills = [
  [37.40977, 126.74699, 205, -2],
  [37.40952, 126.74707, 220, -30],
  [37.40958, 126.74737, 221, 0],
];
const { sin, cos, PI } = Math, deg = PI / 180, side = PI / 3;
const pad = 2.62, eaves = 6.22, hub = 6.84;
const timber = [0x704830, 0x795133, 0x6b452b, 0x755037, 0x705031, 0x7b5130,
  0x654429, 0x725038, 0x6a432a, 0x7e5331, 0x775231, 0x664429, 0x754e32];
const cap = 0xb44b36, trim = 0x593923, ivory = 0xf1ecd9, spar = 0x933c32;

function sites(xz) {
  return mills.map(([a,b,yaw,angle]) => {
    const [x,z] = xz(a,b), u = sin(yaw*deg), v = -cos(yaw*deg);
    const at = (r,d) => [x + v*r + u*d, z - u*r + v*d];
    return { at, angle, feet: [at(-pad,-pad), at(pad,-pad), at(pad,pad), at(-pad,pad), [x,z]] };
  });
}
export function samples({ xz }) { return sites(xz).flatMap(m => m.feet); }

export function build({ THREE, x, z, xz, height }) {
  const kit = model(THREE,x,z);
  // Use the local NNE to SSW grade axis for the three plinths. Fit each
  // separately and keep the towers upright as better elevations arrive.
  const axis = [-sin(12*deg), cos(12*deg)];
  const along = ([a,b]) => (a-x)*axis[0] + (b-z)*axis[1];
  for (const { at, angle, feet } of sites(xz)) {
    const levels = feet.map(p => height(...p)), middle = along(feet[4]);
    const offsets = feet.map(p => along(p)-middle);
    // The four squared distances along the axis sum to 4*pad*pad.
    const fall = offsets.reduce((sum,d,i) => sum + d*(levels[i]-levels[4]), 0) / (4*pad*pad);
    const grade = Math.max(-.035, Math.min(.035, fall));
    const y = Math.max(...levels.map((h,i) => h - grade*offsets[i])) + .04;
    const low = Math.min(...levels)-.14, reach = Math.max(...offsets);
    const floor = kit.solid(feet.slice(0,4), low, y+Math.abs(grade)*reach);
    floor.walkableRoof = true;
    if (grade) floor.rise = [middle-reach,y-grade*reach,middle+reach,y+grade*reach];
    platform(kit.face, (r,d) => {
      const q=at(r,d);
      return [q[0],y+grade*(along(q)-middle),q[1]];
    },low);
    // Embed the lowest course under the boards even on the low side.
    const point = (r,h,d) => {
      const [a,b] = at(r,d);
      return [a,y+(h===0 ? -.11 : h),b];
    };
    const wall = (pts,h,k) => kit.solid(pts.map(([a,,b]) => [a,b]),h===0 ? low : y+h,y+k);
    tower(kit.face,wall,point);
    sails(kit.face,point,angle*deg);
  }
  return { ...kit.finish(), axis };
}

function platform(face,p,low) {
  const corners = [p(-pad,-pad),p(pad,-pad),p(pad,pad),p(-pad,pad)];
  for (let i=0; i<4; i++) {
    const a=corners[i], b=corners[(i+1)%4];
    face(a,b,[b[0],low,b[2]],[a[0],low,a[2]],trim);
  }
  for (let i=0; i<24; i++) {
    const a=pad*(i/12-1), b=pad*((i+1)/12-1);
    face(p(a,-pad),p(a,pad),p(b,pad),p(b,-pad),[0x99816b,0xa28a75,0xa78b72][i%3]);
  }
}

function tower(face,wall,p) {
  const radius = y => 2.24 - .88*y/eaves;
  const ring = (i,h,r) => p(r*sin(i*side),h,r*cos(i*side));
  // Split the taper into three collision sections. Keep the rest of the
  // plinth and the walking clearance below the blades open.
  for (const [a,b,r] of [[0,2.24,2.22],[2.24,eaves,1.82],[eaves,7.63,1.35]]) {
    wall(Array.from({length:6},(_,i)=>ring(.5-i,0,r)),a,b);
  }
  for (let i=0; i<6; i++) {
    const c=cos(i*side), s=sin(i*side);
    const front=(u,h,v)=>p(u*c+v*s,h,v*c-u*s);
    const span=(a,b,r,t,k)=>face(ring(i-.5,a,r),ring(i+.5,a,r),ring(i+.5,b,t),ring(i-.5,b,t),k);
    // Horizontal courses taper with the six timber posts.
    for (let j=0; j<40; j++) {
      const a=eaves*j/40, b=eaves*(j+1)/40;
      span(a,b,radius(a),radius(b),timber[(i*3+j)%timber.length]);
    }
    const post = (h,w,depth=.025) => {
      const r=radius(h)+depth;
      return front(r/2+w*cos(side/2),h,r*cos(side/2)-w/2);
    };
    face(post(0,-.081),post(0,.081),post(eaves,.081),post(eaves,-.081),0x865533);
    for (const w of [-.081,.081]) {
      face(post(0,w,-.055),post(0,w),post(eaves,w),post(eaves,w,-.055),trim);
    }
    span(eaves,eaves,1.36,1.61,trim);
    span(eaves,6.33,1.61,1.61,0x843729);
    span(6.33,7.63,1.61,.44,cap);
    const tip=p(0,7.63,0);
    face(ring(i-.5,7.63,.44),ring(i+.5,7.63,.44),tip,tip,0x933d2d);
    if (i===0 || i===1 || i===5) {
      const upper=i!==0;
      const y=upper ? 3.82 : 1.02, d=radius(y)*cos(side/2)+.075;
      windowBay(face,front,y,upper ? .33 : .55,d,upper);
    }
    if (i===1) {
      const l=-.52, r=.52, d=2.28;
      wall([front(l,0,1.57),front(r,0,1.57),front(r,0,d),front(l,0,d)],0,2.16);
      for (const u of [l,r]) face(front(u,0,1.57),front(u,0,d),front(u,2.04,d),front(u,2.04,1.57),trim);
      pane(face,front,l,r,0,2.04,d,trim);
      pane(face,front,-.45,.45,.04,1.97,d+.012,0x977051);
      pane(face,front,-.4,.4,.08,1.92,d+.024,0x3c2a20);
      awning(face,front,.68,2.03,1.58,d+.18);
    }
  }
}

function pane(face,p,l,r,a,b,d,k) {
  face(p(l,a,d),p(r,a,d),p(r,b,d),p(l,b,d),k);
}
function awning(face,p,w,y,start,end) {
  const ridge=p(0,y+.19,end), top=p(0,y+.19,end-.09);
  face(p(-w,y,end-.09),p(w,y,end-.09),top,top,trim);
  for (const a of [-w,w]) {
    face(ridge,p(a,y,end),p(a,y,start),p(0,y+.19,start),cap);
    face(ridge,p(a,y,end),p(a,y-.054,end),p(0,y+.136,end),0xe68b65);
  }
}
function windowBay(face,p,y,w,d,upper) {
  const h=y+.84;
  for (const a of [-w,w]) face(p(a,y,d-.21),p(a,y,d),p(a,h,d),p(a,h,d-.21),trim);
  face(p(-w,y,d-.21),p(w,y,d-.21),p(w,y,d),p(-w,y,d),trim);
  pane(face,p,-w,w,y,h,d,ivory);
  for (const s of [-1,1]) {
    const mid=w*s/2;
    pane(face,p,mid-w/2+.046,mid+w/2-.046,y+.055,h-.055,d+.012,0x374043);
    if (!upper) pane(face,p,mid-.014,mid+.014,y+.055,h-.055,d+.022,ivory);
  }
  if (!upper) for (let i=1;i<4;i++) {
    const t=y+.055+i*.1825;
    pane(face,p,-w+.046,w-.046,t-.012,t+.012,d+.035,ivory);
  }
  awning(face,p,w+.125,h,d-.27,d+.155);
}

function sails(face,p,angle) {
  // The white lattice trails each red tapered arm. Narrow crossed strips
  // keep the white edge visible from the boardwalk beside the mills.
  for (let i=0; i<4; i++) {
    const c=cos(angle+i*PI/2), s=sin(angle+i*PI/2);
    const arm=(r,w,d)=>p(r*c-w*s,hub+r*s+w*c,2.02+d);
    const strip=(r,t,a,b,d)=>face(arm(r,a,d),arm(t,a,d),arm(t,b,d),arm(r,b,d),ivory);
    for (const d of [-.058,.058]) face(arm(.16,-.16,d),arm(2.72,-.039,d),arm(2.72,.039,d),arm(.16,.16,d),spar);
    for (const k of [-1,1]) face(arm(.16,k*.16,-.058),arm(2.72,k*.039,-.058),arm(2.72,k*.039,.058),arm(.16,k*.16,.058),0x703026);
    face(arm(2.72,-.039,-.058),arm(2.72,.039,-.058),arm(2.72,.039,.058),arm(2.72,-.039,.058),trim);
    for (let j=0; j<5; j++) {
      const a=j*.216-.204;
      strip(.62,3.54,a-.016,a+.016,-.066);
      face(arm(.62,a,-.081),arm(3.54,a,-.081),arm(3.54,a,-.051),arm(.62,a,-.051),ivory);
    }
    for (let j=0; j<15; j++) {
      const r=.64+j*.206;
      strip(r-.015,r+.015,-.222,.678,-.091);
      face(arm(r,-.222,-.106),arm(r,.678,-.106),arm(r,.678,-.076),arm(r,-.222,-.076),ivory);
    }
  }
  const axis=(i,r,d)=>p(r*cos(i*PI/4),hub+r*sin(i*PI/4),d);
  for (let i=0; i<8; i++) {
    for (const [a,b,r,t,k] of [[.59,1.91,.19,.19,0x722e26],[1.91,1.91,.19,.29,0x702b22],
      [1.91,2.12,.29,.29,spar],
      [2.12,2.14,.29,.132,spar],[2.14,2.16,.132,.052,ivory]]) {
      face(axis(i,r,a),axis(i+1,r,a),axis(i+1,t,b),axis(i,t,b),k);
    }
    const mid=axis(0,0,2.16);
    face(axis(i,.052,2.16),axis(i+1,.052,2.16),mid,mid,trim);
  }
}
