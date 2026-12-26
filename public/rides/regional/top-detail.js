// The park photo shows a red and yellow axle, black collars and a four-lobed
// yellow detail on each headrest. The small motifs are drawn with original faces.
// https://seoulland.co.kr/_File/facility/attraction//listImgFile_1621829898_0.webp
import { BULB } from './parts.js';
const { PI, sin, cos } = Math;
const sun = 0xffad13, ember = 0xe44615, red = 0xba1e29, dark = 0x24243a, rim = 0x60626d;

// A small nameplate on the existing queue fence. Lettering, layout and placement
// are estimates. The right edge stays to the left of the admission reader.
export function nameplate({ box, face }) {
  const x = -1.5, y = 1.19;
  box(dark, x,y,5.67, 3.6,.93,.16);
  const tile = (t, a,b,w,h,z) => {
    const p = (i,j) => [x + a + w*i/2, y + b + h*j/2, z];
    face(t, p(-1,-1), p(1,-1), p(1,1), p(-1,1));
  };
  tile(sun, 0,0,3.53,.86,5.76);
  tile(0x841f38, 0,0,3.46,.8,5.77);
  for (const side of [-1,1]) {
    for (let i=-9; i<=9; i++) tile(BULB, i*.18,.34*side,.058,.053,5.78);
    const p = (a,b) => [x + side*a, y+b, 5.78];
    for (const a of [1.42,1.56]) {
      const tip = [p(a-.05,0), p(a,.19), p(a+.05,0), p(a,-.19)];
      face(sun, ...(side > 0 ? tip.reverse() : tip));
    }
  }
  // 도 깨 비 바 람. Each stroke is one enamel rectangle, in a seven-unit square.
  const b = ['0006','3036','0333','0636'], a = ['5056','5363'];
  const glyphs = [
    ['0060','0002','0262','3436','0666'],
    ['0010','1014','2030','3034','4046','6066','4363'],
    [...b,'5056'], [...b,...a],
    ['0030','3031','0131','0103','0333','5053','5161','0464','0406','6466','0666'],
  ];
  glyphs.forEach((g,i) => {
    for (const line of g) {
      const [u,v,r,s] = [...line].map(Number);
      const U = n => i === 1 && n <= 3 ? n*.86 : n;
      tile(0xfff1c3, (i-2)*.53 + (U(u)+U(r)-6)*.035, (6-v-s)*.039, (U(r)-U(u))*.07+.047, (s-v)*.078+.049, 5.79);
    }
  });
}

// Twelve sectors wrap the axle. Radial bearings rotate with the arm, below
// the existing support caps. The paint and the bolt circles use the same bone.
export function axle({ rod, face }) {
  rod(sun, [-7,0,0], [7,0,0], .23, 12);
  const ends = [2.2,4.3,3.5,4.8,3.9,4.8,2.8,4.7,3.3,4.5,3.5,4.2,2.2];
  for (const d of [-1,1]) {
    const layer = (t,x,r,to) => rod(t, [x*d,0,0], [to*d,0,0], r, 12);
    const point = (x,r,i) => [d*x,r*sin(i*PI/6),r*cos(i*PI/6)];
    const panel = (t,...p) => face(t, ...(d > 0 ? p : p.reverse()));
    rod(dark, [d*6.69,0,0], [d*6.31,0,0], .31, 12, .31, 'end');
    layer(rim, 6.33,.33,6.39);
    layer(dark, 6.62,.86,6.81);
    for (let i=0; i<12; i++) {
      const p = (x,j) => point(x,.25,j);
      panel(red, p(ends[i],i), p(6.34,i), p(6.34,i+1), p(ends[i+1],i+1));
      panel(ember, p(ends[i]-.67,i), p(ends[i],i), p(ends[i+1],i+1));
      const f = (r,j) => point(6.62,r,j);
      panel(i%2 ? red : dark, f(.31,i), f(.86,i), f(.86,i+1), f(.31,i+1));
      const bolt = (r,j) => point(6.6,r,j);
      panel(0xc1bdb2, bolt(.62,i+.5), bolt(.68,i+.31), bolt(.74,i+.5), bolt(.68,i+.69));
    }
  }
}

export function headrest(face, x,y,z) {
  // Leave the rider's head and the first-person eye clear.
  for (let j=0; j<4; j++) {
    const a=j*PI/2, p=(u,v) => [x+u*cos(a)-v*sin(a), y+.79+u*sin(a)+v*cos(a), z-.12];
    face(0xffc637, p(0,0), p(.054,-.041), p(.107,0), p(.054,.041));
  }
}

// The outside of the bearing is fixed. Low slats on the motor cover and a
// maintenance rail keep the silhouette within the width of the two pylons.
export function service({ rod, face }, x,h,d) {
  for (const j of [-1,1]) {
    const grate = (t,y,w,r,z) => {
      const point = (u,v) => [x+u*j,h+y+v,z*j];
      face(t, point(-w,-r), point(w,-r), point(w,r), point(-w,r));
    };
    grate(rim,.14,.51,.72,.95);
    grate(dark,.14,.46,.67,.96);
    for (let i=-2; i<=2; i++) grate(0x9f9da3,i*.19+.19,.35,.038,.98);
    grate(sun,-.39,.18,.04,.98);
    rod(rim,[x+d*.32,h+.9,j*.78],[x+d*.32,h+1.68,j*.78],.043,5);
  }
  for (const y of [1.33,1.68]) rod(0xb9bbc1,[x+d*.32,h+y,-.78],[x+d*.32,h+y,.78],.034,5);
}
