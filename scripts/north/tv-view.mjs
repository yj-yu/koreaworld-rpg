// Moran Hill, Pyongyang. OSM gives the foot, shaft and four platform
// levels. The curved glazing replaces the older observation drum seen in
// the map. Radii between levels, window spacing and trim are estimates.
import { PI, TAU, sin, cos, tint, TEX } from './model-kit.mjs';
import { burnish } from './bronze.mjs';

const stone=0xd1cabc,shade=0xaa9e8d,metal=0x666865,cream=0xede9df;
const spot=(r,y,t)=>[r*sin(t),y,r*cos(t)];
const decks=[34.5,65,67.5,85];

// Horizontal strips cover the polygon including its two short end chords.
// Collisions follow the flared base and leave room under the high gallery.
function floor(m,r,h,low,n=7) {
  const half=PI/2-PI/(2*n);
  for(let i=0;i<n-1;i++){
    const a=-half+i*PI/n,b=a+PI/n;
    const x=r*sin(a),z=r*cos(a),u=r*sin(b),v=r*cos(b);
    if(low!=null)(m.lofts??=[]).push(m.obstacles.length);
    m.block([[x,-z],[u,-v],[u,v],[x,z]],h,low);
  }
}

function sleeve(m,y,a,h,b,c,n,cap=null) {
  m.ring(0,0,a,a,y,b,b,h,c,n,cap);
}

function rail(m,r,y,n,h,step=1) {
  const ring=(d,t,w,c)=>sleeve(m,t,d,t+w,d,c,n);
  ring(r,y+h-.06,.06,0x8c8779);
  ring(r,y+h*.54,.038,metal);
  for(let j=0;j<n;j+=step){
    const a=TAU*j/n;
    m.beam(spot(r-.04,y,a),spot(r,y+h,a),.066,metal);
  }
}

// The window frames are normal to the inclined concrete face.
function port(m,a,y,r) {
  const n=14,k=.219,q=1/Math.hypot(1,k),s=sin(a),c=cos(a);
  function p(i,w,d){
    const f=i*TAU/n,v=w*sin(f),x=w*cos(f);
    const z=r+q*(d-k*v);
    return [s*z+c*x,y+q*(v+k*d),c*z-s*x];
  }
  for(let j=0;j<n;j++){
    const b=j+1;
    m.face(p(j,.534,-.08),p(b,.534,-.08),p(b,.534,.14),p(j,.534,.14),shade);
    m.face(p(j,.534,.14),p(b,.534,.14),p(b,.41,.135),p(j,.41,.135),cream);
    m.face(p(j,.41,.135),p(b,.41,.135),p(b,.39,.03),p(j,.39,.03),0x686157);
    m.tri(p(j,.392,.031),p(b,.392,.031),p(0,0,.031),j<7?0x476070:0x284351);
  }
}

function base(m) {
  const n=m.near?48:14;
  sleeve(m,-2,6.32,.86,6.32,shade,n);
  sleeve(m,.86,6.32,15.27,3.16,stone,n);
  sleeve(m,15.27,3.16,85.7,3.02,0xc8c4b8,n);
  if(!m.near)return;
  floor(m,6.24,1.72);
  floor(m,5.61,5.79,1.72);
  floor(m,4.76,9.87,5.79);
  floor(m,3.97,15.27,9.87);
  floor(m,3.15,87.22,15.27);
  const r=h=>6.32-(h-.86)*.219;
  m.disc(0,0,6.48,.68,.91,0xe3decd,n);
  for(const h of [1.14,3.16,5.21,7.29,9.37,11.42,13.39]){
    sleeve(m,h,r(h)+.032,h+.051,r(h)+.028,0xb8b3a1,n);
  }
  for(let i=0;i<14;i++){
    const a=TAU/14*i;
    if(i!==0)port(m,a,2.21,r(2.21));
    port(m,a,4.18,r(4.18));
  }
  for(let j=0;j<12;j++){
    const a=j*TAU/12;
    for(const y of [15.3,35.47,68.53]){
      const h=y<24?34.64:y<64?64.97:85;
      m.beam(spot(3.18-(y-15)*.002,y,a),spot(3.18-(h-15)*.002,h,a),.066,0xbab6ac);
    }
  }
  for(let y=16.22;y<85;y+=2.17){
    const a=3.18-(y-15)*.002;
    sleeve(m,y,a,y+.04,a,0xb0aca1,n);
  }
}

function collar(m,h,n) {
  sleeve(m,h,3.34,h+.41,3.92,0x958e80,n);
  m.disc(0,0,3.92,h+.41,h+.9,cream,n);
  if(!m.near)return;
  floor(m,3.93,h+.9,h);
  sleeve(m,h+.43,3.95,h+.54,3.95,metal,n);
  for(let j=0;j<12;j++){
    const a=TAU*j/12;
    m.beam(spot(3.07,h-.19,a),spot(3.82,h+.38,a),.136,shade);
  }
  rail(m,3.79,h+.89,n,.89,2);
}

const bulb=[
  [93.72,6.23,0x595347],[95.04,7.45,0x544f49],[96.43,8.26,0x52545a],
  [97.88,8.81,0x485666],[99.54,9.02,0x4e6578],[101.17,9,0x7192aa],
  [102.86,8.88,0x88a5b8],[104.32,8.48,0x617b8d],[105.6,7.56]
];
const warm=[[.39,.3],[.44,.3],[.44,.73],[.39,.73]];

function light(m,r,y,h,n) {
  for(let j=0;j<n;j++){
    const a=TAU*j/n,b=TAU*(j+1)/n;
    m.face(spot(r,y,a),spot(r,y,b),spot(r,y+h,b),spot(r,y+h,a),cream,TEX.flame,warm);
  }
}

function gallery(m,n) {
  sleeve(m,85.65,3.02,89.56,2.96,stone,n);
  sleeve(m,89.56,2.96,90.95,3.54,stone,n);
  sleeve(m,90.95,3.54,92,4.69,stone,n);
  sleeve(m,92,4.69,92.64,5.98,stone,n);
  sleeve(m,92.63,6.19,93.14,6.19,cream,n);
  sleeve(m,93.14,6.24,93.75,6.24,metal,n);
  light(m,6.29,93.18,.218,n);
  sleeve(m,105.53,7.62,105.91,7.62,metal,n);
  m.disc(0,0,7.48,105.91,106,shade,n);
  if(m.near){
    floor(m,3.27,91,87.22);
    floor(m,6.1,93.75,91);
    floor(m,7.67,95.52,93.75);
    floor(m,9.03,103.33,95.52,9);
    floor(m,8.16,105.44,103.33,9);
    floor(m,7.51,106,105.44,9);
    const rim=7.22;
    rail(m,rim,106,n,.85,2);
    // The annulus is a walkable landing. Keep its low rail above the
    // glass, with adjacent collision edges meeting at each upright.
    for(let j=0;j<n;j+=2){
      const a=(j+1)*TAU/n, r=rim*cos(TAU/n);
      m.frame(r*sin(a),r*cos(a),-a,()=>{
        m.loft(0,0,2*rim*sin(TAU/n)+.046,.127,106.85,106);
      });
    }
    for(let j=0;j<16;j++){
      const a=TAU*j/16;
      m.beam(spot(2.84,88.89,a),spot(4.61,91.69,a),.119,0xc0b9ab);
      m.beam(spot(4.61,91.69,a),spot(6.05,92.58,a),.126,cream);
    }
    for(let i=1;i<bulb.length;i++){
      const [y,r]=bulb[i-1],[h,b]=bulb[i];
      for(let j=0;j<n;j++){
        const a=TAU*j/n;
        m.beam(spot(r+.027,y,a),spot(b+.027,h,a),j%4?.072:.117,0x37434b);
      }
      sleeve(m,y,r+.041,y+.091,r+.041+(b-r)*.091/(h-y),0x38434a,n);
    }
    light(m,7.66,105.63,.177,n);
    // A few occupied panes. Use the same narrow light swatch as the
    // science hall so the schedule follows the rest of the city.
    for(let j=0;j<n;j++){
      if(![0,1,5,9].includes(j%13))continue;
      const a=(j+.104)*TAU/n,b=(j+.896)*TAU/n;
      const h=99.73+(j%4)*.081;
      m.face(spot(9.057,h,a),spot(9.057,h,b),spot(9.05,100.92,b),spot(9.05,100.92,a),
        0x354751,TEX.flame,warm);
      m.beam(spot(9.064,h+.36,a),spot(9.064,h+.36,b),.055,0x475968);
    }
  }

  const start=m.data.length,profile=m.near?bulb:[bulb[0],bulb[2],bulb[4],bulb[5],bulb[7],bulb[8]];
  for(let i=1;i<profile.length;i++){
    const [y,r,c]=profile[i-1],[h,b]=profile[i];
    for(let j=0;j<n;j++){
      const a=TAU*j/n,t=TAU*(j+1)/n;
      const color=tint(c,1+.061*sin(5*a)+.034*cos(22*a+i*6));
      m.face(spot(r,y,a),spot(r,y,t),spot(b,h,t),spot(b,h,a),color);
    }
  }
  burnish(m,start);
}

function entrance(m) {
  // This small apron and doorway are estimates on the park-facing side.
  m.disc(0,0,10.33,-.69,.107,0xbdb5a4,48);
  // The tread index accepts rectangles. Adjacent chord strips keep both
  // ends of each strip on the apron without lifting the surrounding grass.
  for(let i=-13;i<13;i++){
    const a=10.31*sin(PI*i/26),b=10.31*sin(PI*(i+1)/26);
    const d=20.62*cos(PI*(i+.5)/26);
    m.tread((a+b)/2,0,b-a,d,.107);
  }
  for(let j=0;j<24;j++){
    const a=TAU*j/24,b=TAU*(j+1)/24;
    m.face(spot(7.52,.121,a),spot(7.52,.121,b),
      spot(10.1,.121,b),spot(10.1,.121,a),j%2?0xcfc7b8:0xd6cebd,TEX.paving);
  }
  m.box(0,5.85,3.03,1.74,-.86,3.96,shade);
  m.rect(0,5.85,3.03,1.74,3.96);
  m.box(0,6.74,2.64,.12,.49,3.31,0x44484a);
  for(const s of [-1,1]){
    m.box(s*1.55,6.26,.39,1.27,.534,3.73,cream);
    m.rect(s*1.55,6.26,.39,1.27,3.73);
    const x=.631*s;
    m.face([x-.564,.79,6.82],[x+.564,.79,6.82],[x+.564,3.16,6.82],[x-.564,3.16,6.82],
      0x758c93,TEX.glass,[[0,0],[.125,0],[.125,.125],[0,.125]]);
    m.box(.146*s,6.91,.067,.084,1.45,2.17,cream);
  }
  m.box(0,6.81,4.01,2.37,3.61,4.01,cream);
  m.loft(0,6.81,4.01,2.37,4.01,3.61);
  m.box(0,6.91,4.16,2.26,4,4.18,metal);
  m.loft(0,6.91,4.16,2.26,4.18,4);
  m.face([-.93,3.58,7.11],[.93,3.58,7.11],[.93,3.58,7.52],[-.93,3.58,7.52],cream,TEX.flame,warm);
  for(let i=0;i<3;i++){
    const z=9.34-i*.371,h=.107+.149*(i+1);
    m.box(0,z,4.13,.371,-.19,h,stone);
    m.tread(0,z,4.13,.371,h);
  }
  m.box(0,7.45,4.13,1.93,-.19,.554,0xe0dbd1);
  m.tread(0,7.45,4.13,1.93,.554);
}

function mast(m){
  // A few crossed strokes above the rim suggest the open silhouette.
  const n=m.near?16:6;
  m.disc(0,0,2.07,105.81,108.11,metal,n);
  m.disc(0,0,2.16,107.81,108.29,cream,n);
  for(let i=0;i<9;i++){
    const y=108.28+i*4.08;
    sleeve(m,y,1.02-.047*i,y+4.08,1.02-.047*(i+1),i%2?0x974e44:0xd4cebe,n);
  }
  m.disc(0,0,.34,145,149.53,stone,n);
  m.disc(0,0,.35,149.51,150,0xc55e48,n);
  if(!m.near)return;
  floor(m,2.12,108.29,106);
  floor(m,1.33,127,108.29);
  floor(m,1,145,127);
  floor(m,.4,150,145);
  for(let j=0;j<6;j++){
    const t=j*TAU/6;
    for(let i=0;i<18;i++){
      const a=108.21+2.04*i,r=1.51-.04*i;
      const color=i%4<2?0xaea796:0x8e4941;
      m.beam(spot(r,a,t),spot(r-.04,a+2.04,t),.125,color);
      m.beam(spot(r,a,t),spot(r-.04,a+2.04,t+PI/3),.072,color);
    }
  }
  for(let i=0;i<=9;i++){
    const y=108.24+4.08*i;
    sleeve(m,y,1.59-i*.08,y+.149,1.59-i*.08,metal,12,metal);
  }
}

export function tv(m) {
  const n=m.near?48:12;
  base(m);
  if(m.near)entrance(m);
  for(const h of decks)collar(m,h,m.near?32:8);
  mast(m);
  gallery(m,n);
}
