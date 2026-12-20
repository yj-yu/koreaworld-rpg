// Regional exteriors, measured plans in landmarks.json. Dimensions of smaller
// members, the colours and the arrangement of the lamps are photo estimates.
import { TEX, PI, sin } from './model-kit.mjs';
import { seaWalk } from '../../public/app-ext/north-land.js';
import { wonsanPier } from './wonsan-pier.mjs';
const faces=[-1,1], dark=0x354046;
const steel=0x718b97, shade=0x435d6c, rail=0xe9e4d6, concrete=0xaaa799;

// The gate in Kaesong keeps its terrain pad in landmarks.json. The new
// survey-based gate, stairs and bell are in kae-civic.mjs.

// In Wonsan the west end hangs between two ochre portals. The longer
// approach along the sea wall widens at four paved outcrops.
function suspended(m,len) {
  const y=6.92, x=len*.29, gold=0xd9a04c;
  for (const s of faces) {
    m.box(s*x,0,.78,5.6,y-.38,y,gold);
    m.box(s*x,0,1.52,5.5,-5.1,-.58,concrete);
    for (const z of [-2.37,2.37]) {
      m.box(s*x,z,.76,.67,-.62,y,gold);
      m.beam([s*x,y,z],[s*len*.49,.59,z],.14,shade);
    }
  }
  for (const z of [-2.32,2.32]) {
    const h=i=>3.22+(y-3.22)*(i/8)**2;
    for (let i=-8;i<8;i++) {
      m.beam([x*i/8,h(i),z],[x*(i+1)/8,h(i+1),z],.132,shade);
      if(m.near) m.beam([x*i/8,-.18,z],[x*i/8,h(i),z],.063,shade);
    }
  }
}

function quay(m, len, width, span) {
  m.box(0,0,len+1.06,width,-.49,0,concrete,TEX.stone,3,1,0xcac5b8);
  const n=Math.ceil(len/10), half=width/2;
  for (const s of faces) {
    const z=s*(half-.12);
    m.box(0,z,len+.74,.29,-.23,.17,rail);
    m.box(0,z,len+.56,.12,1,1.14,rail);
    m.rect(0,z,len+.6,.16,1.17);
    if(m.near) {
      m.box(0,z,len+.56,.086,.56,.66,0x6797a2);
      const posts=Math.ceil(len/2.6);
      for(let i=0;i<posts;i++)m.box(-len/2+i*len/posts,z,.125,.146,0,1.13,rail);
    }
    if(!span) for(let i=0;i<n;i++) {
      const x=len*((i+.5)/n-.5);
      m.disc(x,z*.74,.43,-6,-.44,0x828582,8);
      m.box(x,z*.74,1.42,1.38,-1.02,-.44,concrete);
      if (m.near && s===1 && !(i%3)) {
        m.disc(x,z,.084,.03,3.45,shade,6);
        m.ring(x,z,.18,.18,3.36,.245,.245,3.74,0xeae8cd,8);
        m.disc(x,z,.267,3.74,3.85,shade,8);
      }
    }
  }
  if(span)suspended(m,len);
}

export function walkway(m) {
  const [[x,z],[a,b]]=seaWalk;
  m.frame((x+a)/2,(z+b)/2,Math.atan2(b-z,a-x),()=>quay(m,Math.hypot(a-x,b-z),4.08,true));
  wonsanPier(m);
}

export function wonsan(m) {
  quay(m,91,11.46,false);
  m.box(45.4,0,.26,11.45,-.15,.44,concrete);
  m.rect(45.4,0,.26,11.45,.44);
  for(const x of [-36,-18,0,18,36]) for(const s of faces) {
    m.disc(x,4.8*s,.22,0,.56,dark,8);
    m.disc(x,4.8*s,.29,.5,.63,dark,8);
  }
}

// Combined railway and road crossing. Mapped centre lines at local z=3.1
// and z=-2.4 respectively. Share a common deck height with the road worker.
export function friendship(m) {
  const span=968.4/11, start=-484.2;
  const chord=j=>11.5+4.1*sin(PI*j/8);
  m.box(0,0,968.4,13.55,-1.34,-.048,0x4c6169);
  m.box(0,3.12,968.4,5.42,-.14,.016,0x60594e);
  // P'yongui Line, standard gauge. The street layer ends at the KP boundary.
  m.box(-273.82,-2.42,420.76,5.6,-.09,0,0x464846);
  for(const z of [2.36,3.88])m.box(0,z,968.4,.102,.085,.228,0x9da2a5);
  m.box(0,-5.57,968.4,.95,-.11,.079,0xa3a197);
  if (m.near) for(let i=-536;i<=536;i++) {
    const x=i*.9;
    m.face([x-.12,.097,1.78],[x+.12,.097,1.78],[x+.12,.097,4.46],[x-.12,.097,4.46],
      i%3?0x8b7863:0x766753);
  }
  for (const s of faces) {
    const z=6.47*s;
    m.box(0,z,968.4,.54,-1.25,.24,steel);
    m.rect(0,z,968.4,.52,1.17);
    if(m.near) {
      m.box(0,z,968.4,.12,1.12,1.28,steel);
      m.box(0,z,968.4,.1,.57,.68,shade);
    }
  }
  for(let k=0;k<=11;k++) {
    const a=start+k*span;
    m.box(a,0,4.1,14.4,-12,-2,0x858886,TEX.stone,2.5,2);
    m.box(a,0,5.3,15,-2.1,-1.36,0xb1aea2);
    if(k===11) {
      // Close the end portal where the last pair of diagonal braces meet.
      for(const s of faces) {
        m.box(a,s*6.24,.67,.64,-.98,chord(0)+.2,steel);
        m.beam([a,chord(0)-3.2,s*6.24],[a,chord(0),s*3.4],.42,steel);
      }
      m.box(a,0,.56,12.46,chord(0)-.26,chord(0)+.27,steel);
      break;
    }
    for(let j=0;j<8;j++) {
      const x=a+span*j/8, b=x+span/8, h=chord(j), t=chord(j+1);
      for(const s of faces) {
        const z=s*6.24;
        m.beam([x,h,z],[b,t,z],.69,steel);
        m.box(x,z,.57,.56,-.98,h+.2,steel);
        m.beam([j<4?x:b,0,z],[j<4?b:x,j<4?t:h,z],.36,shade);
        if (m.near) {
          m.beam([x,h,z],[b,t,-z],.19,shade);
          m.box(x,z,.79,.83,-.18,1.24,shade);
          m.beam([x,h-3.2,z],[x,h,s*3.4],.42,steel);
        }
      }
      m.box(x,0,.5,12.46,h-.26,h+.27,steel);
    }
  }
}
