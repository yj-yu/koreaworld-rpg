// Profiles checked against the waterfront, river bank and rotary
// views listed in audit/regional-landmarks/regional-apartments.md.
import { lathe, slab, walls } from '../leveled-kit.mjs';
import { panel } from '../regional-highrises/windows.mjs';

const white = 0xf1f2ef, zinc = 0xa4adb4, shade = 0x364557, black = 0x24323f;
const disk = (r,n) => Array.from({length:n}, (_,i) =>
  [r*Math.cos(i*2*Math.PI/n),r*Math.sin(i*2*Math.PI/n)]);
const frame = (w,l,angle) => {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [[-w,-l],[w,-l],[w,l],[-w,l]].map(([x,z])=>[c*x-s*z,s*x+c*z]);
};

function screen(L, ring, low, high, tone, isGrille = true) {
  const { b,d } = L;
  slab(b,ring,high,shade);
  walls(ring,(e,i) => {
    const { quad,len } = e;
    if (isGrille) {
      L.screen(b,panel(e,0,len,low,high),0,64,25,25,0xffffff);
      const n = Math.ceil(len/1.44);
      for (let j = 0; j < n; j++) {
        const t = len*j/n;
        quad(d,t,t+.14,low,high,.1,shade);
      }
      for (let j = 0; j < 8; j++) {
        const y = low + (high-low-.29)*j/8;
        quad(d,.09,len-.09,y,y+.087,.13,black);
      }
    } else quad(b,0,len,low,high,0,white);
    quad(b,0,len,high-.35,high,.21,white);
    L.light(b,panel(e,.18,len-.18,high-.63,high-.45,.25),tone);
    if (i%2) L.light(d,panel(e,len-.77,len-.34,high-.29,high,.26),'red');
  });
}

// Paint the landing circle, edge line and H directly on the roof mesh.
// The square rotates separately on the two cylindrical Ulsan crowns.
function marking(L, top, r, angle, round) {
  const { b,d } = L;
  const c = Math.cos(angle), s = Math.sin(angle);
  const point = (x,z) => [r*(c*x-s*z),r*(c*z+s*x)];
  const box = (a,u,v,w) => [point(a,u),point(v,u),point(v,w),point(a,w)];
  const border = (radius,n) => round ? disk(r*radius,n) : frame(r*radius,r*radius,angle);
  const h = top-.032;
  slab(b,border(.96,32),h,white,{holes:[border(.909,32)]});
  slab(b,disk(.51*r,24),h,white,{holes:[disk(.455*r,24)]});
  for (const [a,u] of [[-.27,-.179],[.179,.27]])
    slab(b,box(a,-.32,u,.32),top,white);
  slab(b,box(-.179,-.048,.179,.048),top,white);
  if (round) {
    slab(d,box(-.633,-.633,.633,.633),h,white,{holes:[box(-.601,-.601,.601,.601)]});
  }
}

// Four central Daejeon towers have a round projecting disc. Across
// the path the platforms are square. The low corner blocks have fins.
function lookout(L, { top, number, floors }) {
  const { b,d } = L;
  const central = number >= 105 && number <= 108;
  const angle = central ? .257 : -.67;
  if (floors < 50) {
    screen(L,frame(4.1,4.25,angle),top-10,top-1.75,'pearl');
    const rail = frame(1.24,5,angle);
    slab(b,rail,top,zinc);
    walls(rail,({quad,len}) => quad(b,0,len,top-10,top,0,zinc));
    return;
  }
  const edge = central ? disk(8.12,32) : frame(7.41,7.41,angle);
  const low = top - .96;
  screen(L,frame(3.62,3.54,angle),top-10,low,'pearl');
  slab(b,edge,low,black,{down:true});
  slab(b,edge,top-.077,0x538369);
  marking(L,top,central ? 8.12 : 7.41,angle,central);
  walls(edge,(e,i) => {
    const { len,quad } = e;
    quad(b,0,len,low,top-.077,0,white);
    L.light(b,panel(e,0,len,low+.18,low+.59,.04),'white');
    if (!central || i%4 === 0) L.light(d,panel(e,.11,.59,top-.22,top,.071),'red');
  });
  // Splayed external piers under the deck, visible from below.
  for (let i = 0; i < 8; i++) {
    const a = angle + Math.PI*i/4;
    const p = (r,y,s) => [r*Math.cos(a)-s*Math.sin(a),y,r*Math.sin(a)+s*Math.cos(a)];
    const end = !central && i%2 ? 9.39 : 7.15;
    for (const side of [-1,1]) {
      const sideA = p(3.49,top-9,side*.42), sideB = p(end,low,side*.36);
      const sideC = p(end-.67,low,side*.36), sideD = p(2.97,top-9,side*.42);
      const pts = [sideA,sideB,sideC,sideD];
      d.pushQuad(0,...(side > 0 ? pts : pts.reverse()),zinc);
    }
    b.pushQuad(0,p(3.49,top-9,-.42),p(3.49,top-9,.42),p(end,low,.36),p(end,low,-.36),white);
  }
}

// Twin crowns at Taehwa Rotary carry bronze bands around a recessed
// drum. Curved ribs run over recessed glass, stopping below the beacon.
function rotunda(L, top) {
  const { b,d } = L;
  const ring = disk(8.88,24), brass = 0xc2ae8e;
  walls(ring,(e,i) => {
    const { len,quad } = e;
    L.screen(b,panel(e,0,len,top-10,top-2.43),i*2,i*2+2,29,29,0xf5e4c3);
    quad(d,0,.22,top-10,top-2.19,.21,brass);
    if (!(i%3)) L.light(b,panel(e,.26,.4,top-9.53,top-2.54,.17),'amber');
  });
  lathe(b,0,0,[[8.84,top-3.23],[9.12,top-2.9],[8.9,top-1.83],
    [8.48,top-1.05],[5.75,top-.89]],brass);
  slab(b,disk(5.76,24),top-.89,zinc);
  for (const h of [4.6,6.9,9.2]) {
    lathe(d,0,0,[[8.85,top-h],[9.23,top-h+.14],[8.85,top-h+.34]],zinc);
  }
  const cap = disk(9.24,24);
  walls(cap,e=>L.light(b,panel(e,0,e.len,top-3.13,top-2.88,.02),'white'));
  const angle = .478, pad = frame(6.05,6.05,angle);
  slab(b,pad,top-.074,0x4e806a);
  walls(pad,(e,i) => {
    e.quad(b,0,e.len,top-1.08,top-.074,0,white);
    for (let j = 0; j < 4; j++) {
      const u = .4+(e.len-.8)*j/4;
      L.light(d,panel(e,u,u+.24,top-.45,top-.16,.03),i%2 ? 'green' : 'white');
    }
  });
  marking(L,top,6.05,angle,false);
}

// Harbour blocks present a near-continuous white brow to the water.
// A pair of equipment rooms project on the land side. Long grilles at
// the front sit below the high rail, with a dark strip of roof glazing.
function harbour(L,unit,plan) {
  const { b,d } = L;
  const { top,number } = unit;
  const roof = top - 10;
  const front = number === 101 ? 13 : 11;
  walls(plan,(e,i)=>{
    const { len,quad,bar,p } = e;
    quad(b,0,len,roof,top-4.48,0,white);
    if (len>5.5) {
      const tall = i===front;
      const inset = tall ? 3.44 : .85;
      quad(b,inset,len-inset,roof+.87,top-5.31,.12,black);
      const slots = tall ? 10 : 4;
      for (let j=0;j<slots;j++) {
        const low = roof+.88+(top-roof-6.3)*j/slots;
        quad(d,inset,len-inset,low,low+.19,.21,zinc);
      }
      const bays = Math.round(len/4.1);
      for (let j=1;j<bays;j++) {
        const s = j*len/bays;
        quad(b,s-.11,s+.11,roof+.82,top-5.25,.29,white);
      }
      bar(b,0,len,top-5.23,top-4.51,-.076,.69,white);
      L.light(b,panel(e,.19,len-.19,top-5.49,top-5.21,.72),'white');
    }
    if (i!==front) return;
    // Roof strips face the bay. The north stair enclosures remain clear.
    for (let j=0;j<4;j++) {
      const x = 2+(len-4)*j/4;
      const v = 2+(len-4)*(j+1)/4-.23;
      for (let k=0;k<3;k++) {
        const z=-1.52-k*1.11;
        d.pushQuad(0,p(x,top-4.24,z),p(v,top-4.24,z),p(v,top-4.1,z-.94),p(x,top-4.1,z-.94),0x324661);
      }
    }
  });
  slab(b,plan,top-4.48,0xbec6c5);
  const angle = [0,.29,-.70,-.74][number-100];
  const c = Math.cos(angle),s = Math.sin(angle);
  const room = (x,z,w,h) => frame(w,h,angle).map(([u,v])=>[u+x*c-z*s,v+x*s+z*c]);
  screen(L,room(0,0,4.42,3.57),top-4.48,top,'pearl');
  for (const x of [-12.3,11.7])
    screen(L,room(x,-2.3,3.55,3.31),top-4.48,top-.64,'pearl',false);
}

function stair(L, unit) {
  const { top } = unit, { b,d } = L;
  const outer = frame(6.74,5.19,-.72);
  screen(L,outer,top-10,top,'pearl');
  walls(outer,(e,i) => {
    const { bar,quad,len } = e;
    bar(b,0,.79,top-10,top,0,.51,0xd9dade);
    if (i%2 === 0) {
      const x = .74*len;
      quad(b,x,x+.85,top-10,top,.29,0xb55d57);
      L.light(d,panel(e,x+.06,x+.18,top-8.73,top-.79,.34),'amber');
    }
  });
}

export function crown(L, unit, plan) {
  const { b,d } = L;
  const roof = unit.top-10;
  if (unit.district === 'sokcho') return harbour(L,unit,plan);
  slab(b,plan,roof,0x828f8b);
  walls(plan,e => {
    const { len,quad } = e;
    quad(b,0,len,roof-.46,roof+.92,.06,white);
    quad(d,len,0,roof,roof+.92,-.12,shade);
    if (len>4.84)
      L.light(b,panel(e,.42,len-.42,roof+.23,roof+.44,.16),unit.district === 'ulsan' ? 'white' : 'pearl');
  });
  if (unit.district === 'daejeon') lookout(L,unit);
  else if (unit.district === 'ulsan') rotunda(L,unit.top);
  else stair(L,unit);
}
