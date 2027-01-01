// Juche Tower. The outside radii and setback elevations follow the paired
// OSM parts. In this drawing frame +Z faces the Taedong, and +X points south.
// The camera, rotation, grade and 170 m datum remain those of w31647011.
import { TEX, PI, TAU, sin, cos, max, min, abs, round, hypot, mix, tint, add, diff, scale } from './model-kit.mjs';
import { burnish, shell, profile, sweep, line, flap } from './bronze.mjs';

const sides=[-1,1],seq=n=>Array.from({length:n},(_,i)=>i);
const ash=0xe1ddd6,white=0xf1eee8,granite=0xc9c5bf,gray=0xb4b1ac,shadow=0x746f6d;
const amber=0xd9a348,brass=0xb57e31,basalt=0x615657;
const speck=k=>sin(12.47*k+cos(k*2.19)*87.163);
const lift=(p,y)=>[p[0],y,p[2]];
const facade=(m,x,z,w,y,h,c,tex=0,nx=1,ny=1)=>m.wall(
  [x-w/2,y,z],[x+w/2,y,z],[x-w/2,y+h,z],[x+w/2,y+h,z],c,tex,nx,ny);

// One upper surface per tread. Laying out the four flights this way keeps
// the cap paving separate from the cheeks and avoids hidden stacked decks.
function landing(m,x,z,w,d,y,c,texture=TEX.paving) {
  m.tread(x,z,w,d,y);
  const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2;
  m.wall([l,y,b],[r,y,b],[l,y,a],[r,y,a],c,texture,
    m.near?w/1.96:1,m.near?d/1.328:1);
}

function stair(m,x,z,w,d,hi,lo,n,c,ends=true){
  const l=x-w/2,r=x+w/2,rise=(hi-lo)/n;
  if(lo>=.1)facade(m,x,z+d,w,lo-.553,.553,gray);
  if(!m.near){
    m.face([l,hi,z],[r,hi,z],[r,lo,z+d],[l,lo,z+d],c);
    if(ends)for(const u of [l,r])
      m.face([u,hi,z],[u,lo,z+d],[u,lo-.61,z+d],[u,lo-.61,z],gray);
    return;
  }
  for(let i=0;i<n;i++){
    const a=z+d*i/n,b=z+d*(i+1)/n,h=hi-rise*(i+1);
    const col=tint(c,1+.032*speck(i+z));
    m.tread(x,(a+b)/2,w,b-a,h);
    const k=max(1,round(w/2.36));
    // Each long stone has a slightly lighter leading edge.
    m.wall([l,h,b],[r,h,b],[l,h,a],[r,h,a],col,TEX.paving,k,1);
    facade(m,x,a,w,h,rise,tint(col,.815),TEX.paving,k,1);
    if(b-a<1){
      m.face([l,h+.026,b-.067],[r,h+.026,b-.067],[r,h+.026,b],[l,h+.026,b],tint(col,1.034));
    }
    if(ends)for(const u of [l,r])m.face([u,h,a],[u,h,b],[u,lo-.61,b],[u,lo-.61,a],gray);
  }
}

function cheek(m,x,z,w,d,hi,lo,base,c){
  const p=(s,h,a)=>[x+s*w*.5,h,z+a*d];
  const a=p(-1,hi,0),b=p(1,hi,0),q=p(-1,lo,1),r=p(1,lo,1);
  m.face(a,b,r,q,c);
  m.face(q,r,lift(r,base),lift(q,base),tint(c,.89));
  m.face(a,b,lift(b,base),lift(a,base),gray);
  for(const s of sides){
    const u=p(s,hi,0),v=p(s,lo,1);
    m.wall(lift(u,base),lift(v,base),u,v,granite,TEX.stone,m.near?d/2.2:1,m.near?4:1);
    if(m.near)m.beam(u,v,.135,white);
  }
  m.rect(x,z+d*.5,w,d,hi);
}

// On the aerial views, pairs of long raised gardens with inset floodlight
// arrays mark the four corners of the square. Their heights are estimates.
function garden(m,x,z){
  m.rect(x,z,16.8,35.9,5.26);
  m.box(x,z,16.8,35.9,-2.19,4.804,granite,TEX.stone,m.near?2.78:32,m.near?.976:7);
  m.box(x,z,16.96,36.01,4.767,5.093,white);
  m.box(x,z,15.621,34.706,5.092,5.17,0x5a6938);
  if(!m.near)return;
  const s=Math.sign(z);
  for(const j of [-1,0,1]){
    const a=z+s*(10.47+j*1.98);
    m.box(x,a,12.72,1.814,5.132,5.748,0x385937);
    for(let i=0;i<9;i++){
      const u=x+(i-4)*1.383,h=5.79+.097*speck(i*5+j);
      m.ring(u,a,.933,1.03,5.508,.617,.623,h,
        tint(0x436435,1+.086*speck(17*i+j)),5,0x59763a);
    }
  }
  const v=z-s*10.322;
  m.box(x,v,7.724,7.142,5.134,5.602,0x575550);
  m.box(x,v,7.048,6.53,5.601,5.674,0x888885);
  for(let i=0;i<5;i++)for(let j=0;j<4;j++){
    const u=x+(i-2)*1.261,b=v+(j-1.5)*1.461;
    m.ring(u,b,.426,.457,5.668,.349,.361,5.951,0x555655,4,0xe5e3d8);
  }
  for(const s of sides)m.box(x+s*5.782,z,1.208,12.41,5.149,5.662,0x41532c);
}

// The promenade falls both towards the water and across its width. Its
// two shoulders follow the embankment grade, leaving a low step at the
// outer edge. The fitted breaks and small returns are walking estimates.
function shoulder(m,s){
  const run=51.64/16;
  let previous=[];
  for(let i=3;i<16;i++)for(let j=0;j<2;j++){
    const h=-.024-.579*min(i+1,6)/6-1.796*max(0,i-5)/10;
    const v=59.222+(i+j*.5)*run,b=v+run*.5,a=max(v,70.38);
    if(b-a<.2)continue;
    const grade=s<0?-.629-.046*(a-70.38)-.0377*max(0,a-96.5):
      -.588-.0208*(a-70.38)-.04295*max(0,a-75.5);
    const drop=h-grade-.038,n=Math.ceil(drop/.2),next=[];
    let above=h;
    for(let k=0;k<n;k++){
      const u=s*(44.7+1.26*k/n),w=s*(44.7+1.26*(k+1)/n),y=h-drop*(k+1)/n;
      landing(m,(u+w)*.5,(a+b)*.5,abs(w-u),b-a,y,0xc5bfb4);
      m.face([u,y,a],[u,y,b],[u,above,b],[u,above,a],gray);
      if(k===n-1)m.face([w,y,a],[w,y,b],[w,y-.39,b],[w,y-.39,a],granite);
      const l=min(u,w),r=max(u,w);
      next.push([l,r,y]);
      for(const [x1,x2,p]of previous){
        const e=max(l,x1),f=min(r,x2);
        if(f-e>.023 && abs(y-p)>.022)m.face([e,p,a],[f,p,a],[f,y,a],[e,y,a],gray);
      }
      if(i===15&&j)facade(m,(l+r)*.5,b,r-l,y-.411,.411,gray);
      above=y;
    }
    previous=next;
  }
}

function nosings(m){
  facade(m,0,123.002,86.26,-3.584,.142,gray);
  const lips=[[-43.13,43.13,0,-3.584],[-43.13,-14.55,1,-3.688],
    [-43.13,-22.184,2,-3.829],[-43.13,-29.413,3,-4.007],[-43.13,-37.214,4,-4.121],
    [17.67,43.13,1,-3.678],[26.443,43.13,2,-3.826],[35.716,43.13,3,-3.961]];
  for(const [l,r,j,y]of lips){
    const x=(l+r)*.5,z=123.002+(j+.5)*.438,w=r-l;
    m.tread(x,z,w,.438,y);
    m.box(x,z,w,.438,-5.22,y,gray,TEX.stone,2.169,1,0xc9c3b6);
  }
}

const court=4.746;
function plaza(m){
  // w594906036 and w594906046 run to either side of the statue. The
  // access to the rear entrance comes from the eastern footpath.
  landing(m,0,.23,89.4,91.46,court,0xd2cfc9);
  for(const s of sides){
    stair(m,s*26.296,45.96,36.808,13.262,court,-.024,27,0xbdbab3);
    m.frame(s*44.7,0,-s*PI*.5,()=>{
      stair(m,0,0,39.84,12.65,court,.134,26,granite);
      for(const t of sides){
        cheek(m,t*20.636,0,1.432,12.77,court+.673,.821,-.76,ash);
        m.box(t*33.336,0,23.968,.256,-1.679,court,granite,TEX.stone,m.near?2.82:30,m.near?1.18:8);
      }
    });
    garden(m,s*53.1,52.43);
    garden(m,s*53.1,-52.64);
  }
  m.frame(0,-45.5,PI,()=>stair(m,0,0,89.4,12.983,court,.126,26,granite));

  // The river promenade is on a different level. Broad shallow paving
  // courses meet the shore flight without lifting the river bed or road.
  stair(m,0,59.222,89.4,19.365,-.024,-.603,6,0xbdb4a9,!m.near);
  stair(m,0,78.587,89.4,32.275,-.603,-2.399,10,0xbdb4a9,!m.near);
  stair(m,0,110.862,86.26,12.14,-2.399,-3.442,8,0xb7b2a8);
  if(m.near)nosings(m);
  for(const s of sides){
    cheek(m,s*44.018,110.862,1.716,12.14,-1.813,-2.865,-5.517,ash);
    if(m.near)shoulder(m,s);
    if(m.near){
      for(const u of [-28.632,28.632]){
        m.box(s*44.744,u,.668,14.568,court-.019,court+.678,ash);
        m.rect(s*44.744,u,.668,14.568,court+.678);
      }
    }
  }
}

// The recessed sides are carved with two baskets, each with 35 magnolias.
// The arrangement and relief depth are estimated from oblique views.
function flowerBasket(m){
  const pale=0xe7e2d8,dull=0xaaa79d;
  facade(m,0,21.682,15.263,5.731,4.959,granite,TEX.stone,5,2);
  if(!m.near)return;
  function petal(x,y,z,a,r,w,c) {
    const p=(u,v,t)=>[x+r*cos(a)*v+w*sin(a)*u,y+r*sin(a)*v-w*cos(a)*u,z+t];
    const h=p(0,.518,.145),edge=[p(0,0,0),p(1,.485,.041),p(.61,.89,.028),
      p(0,1,0),p(-.72,.845,.037),p(-1,.481,.021)];
    for(let i=0;i<6;i++)m.tri(edge[i],edge[(i+1)%6],h,tint(c,i<3?1.07:.875));
  }
  for(const s of sides){
    let p;
    for(let i=0;i<=12;i++){
      const t=i/12,q=[s*(2.714+.683*sin(PI*t)),6.221+2.82*t,21.89+.1*t];
      if(p)m.beam(p,q,.151,dull,5);
      p=q;
    }
    m.beam([s*.344,6.637,22.085],[s*5.51,6.499,21.858],.185,pale);
    m.beam([s*5.51,6.499,21.858],[s*6.72,6.985,21.803],.159,pale);
    for(let j=0;j<9;j++){
      const x=s*(3.061+j*.39),y=6.728+.316*sin(j*.718);
      petal(x,y,21.751,.332+(s<0?2.23:0),.916,.224,0xbdbbb0);
    }
  }
  for(let j=0;j<5;j++){
    const w=3.824+.574*j,h=5.88+.236*j;
    m.box(0,21.923,w,.55,h,h+.224,j%2?pale:0xc7beb1);
    for(let k=0;k<8;k++){
      const x=(k-3.62)*w/8;
      m.beam([x,h,22.23],[x+.203,h+.22,22.23],.066,dull);
    }
  }
  for(const [j,n]of [8,9,10,8].entries()){
    for(let i=0;i<n;i++){
      const u=2*i/(n-1)-1,x=u*[4.843,5.887,5.424,4.31][j];
      const y=7.522+.742*j-.48*u*u+.079*speck(i+4*j),z=21.899+.088*(3-j);
      m.beam([x*.618,6.85,21.78],[x,y,z],.098,dull);
      for(let a=0;a<6;a++)petal(x,y,z,(a+.126*j)*PI/3,.544+.051*speck(i*7+a),.182,
        a%2?pale:0xdad3c6);
      m.box(x,z+.102,.188,.213,y-.093,y+.093,0xaca08c);
    }
  }
}

function crownBand(m,z,w,y,h,n){
  facade(m,0,z,w,y,h,gray,TEX.stone,n*.613,1);
  if(!m.near)return;
  const d=w/n;
  for(let j=0;j<n;j++){
    const x=(j-(n-1)/2)*d,z1=z+.065;
    const a=[x,y+.052,z1],b=[x,y+.82*h,z1+.09];
    for(const s of sides){
      const p=[x+s*.352*d,y+.433*h,z1+.048],q=[x+s*.413*d,y+.894*h,z1],
        r=[x+s*.157*d,y+.626*h,z1+.089];
      m.tri(a,p,r,0xd4cec2);m.tri(p,q,r,white);m.tri(a,r,b,ash);
    }
    if(d>.82)m.beam([x-.465*d,y+.162,z1],[x-.465*d,y+h-.082,z1],.053,shadow);
  }
}

function tabletFace(m) {
  // The size and column rhythm of the front slab are retained. There is
  // deliberately no text on the individual cuts or on the rear plaques.
  m.box(0,20.724,15.44,.34,6.133,10.45,white);
  facade(m,0,20.921,15,6.237,4,0xebe5dc);
  if(!m.near)return;
  for(let i=0;i<53;i++){
    const x=(i-26)*.265,y=9.941+.035*speck(i);
    if(i%6===0)continue;
    const n=9+round((1+speck(23+i)) * 3.34);
    for(let j=0;j<n;j++){
      const v=x+.02*speck(i+j),h=y-j*.202;
      const c=tint(0x8a3930,.943+.176*speck(i*43+j));
      facade(m,v,20.959,.105+.034*speck(i*7+j),h,.124,c);
      if((i+j)%3===0)facade(m,v-.036,20.975,.152,h+.088,.044,c);
    }
  }
  crownBand(m,20.999,15.611,10.384,.521,29);
}

function entrance(m){
  const r=2.657,outer=3.349,spring=8.024,ceil=11.713;
  const z=20.743,start=5.787,wall=18.206;
  for(const s of sides){
    const w=8.241-r;
    m.box(s*(r+w/2),z-.691,w,1.382,4.682,ceil,ash,TEX.stone,2.64,1.77);
    m.box(s*(r+.253),19.46,.506,z-wall,start,spring,granite);
    m.box(s*(r+.322),z+.082,.644,.188,start,spring,white);
  }
  const count=m.near?22:6;
  const arch=(a,d,t)=>[d*cos(a),spring+d*sin(a),t];
  for(let i=0;i<count;i++){
    const a=i*PI/count,b=(i+1)*PI/count,c=arch(a,r,z),d=arch(b,r,z);
    // The curved soffit extends all the way back to the inset stone screen.
    m.face(c,d,arch(b,r,wall),arch(a,r,wall),tint(gray,.71));
    m.face(c,d,lift(d,ceil),lift(c,ceil),ash);
    if(!m.near)continue;
    m.face(arch(a,r,z+.18),arch(b,r,z+.18),arch(b,outer,z+.18),arch(a,outer,z+.18),
      tint(white,.936+.074*speck(i)));
    m.face(c,d,arch(b,r,z+.18),arch(a,r,z+.18),gray);
    const p=arch(a,r+.26,z+.228),q=arch((a+b)/2,outer-.089,z+.287),t=arch(b,r+.26,z+.228);
    m.tri(p,q,t,0x969187);
    m.tri(p,q,arch((a+b)/2,r+.14,z+.293),0xdfdccd);
    m.beam(arch(a,outer,z+.196),arch(b,outer,z+.196),.081,gray);
    m.beam(arch(a,r+.076,z+.196),arch(b,r+.076,z+.196),.064,granite);
    const m0=(a+b)*.5;
    for(const s of sides){
      const e=arch(m0+s*.045,r+.386,z+.254);
      m.tri(e,q,arch(m0+s*.06,outer-.161,z+.212),s<0?ash:gray);
      m.tri(e,arch(m0,r+.128,z+.262),arch(m0+s*.06,r+.209,z+.226),white);
    }
  }
  facade(m,0,wall,5.528,start,4.93,0x454241);
  if(!m.near)return;
  for(const s of sides){
    m.box(s*4.566,z+.039,.059,.094,start,ceil,gray);
    m.box(s*(r+.668),z+.163,.08,.116,start,spring,gray);
    m.box(s*(r+.074),z+.163,.068,.116,start,spring,granite);
  }
  const colors=[0xb0a897,0xafa390,0x786f65,0x6c6961,0x969487,0x625c52,0x4d4847];
  for(let j=0;j<17;j++)for(let k=0;k<8;k++){
    const x=(k-3.5)*.661,h=start+.053+.276*j;
    if((abs(x)+.304)**2+max(0,h+.263-spring)**2>r*r)continue;
    facade(m,x,wall+.023,.641,h,.254,colors[(j*13+k*5+j*k)%7]);
    if((j+k)%3!==0){
      facade(m,x,wall+.055,.451,h+.151,.032,0x554a44);
      facade(m,x,wall+.055,.301,h+.079,.034,0x605450);
    }
  }
  for(const s of sides)for(let i=0;i<5;i++){
    const x=s*(r+.337),y=start+.209+i*.451;
    m.beam([x-.144,y-.14,z+.23],[x,y+.122,z+.24],.065,gray);
    m.beam([x+.144,y-.14,z+.23],[x,y+.122,z+.24],.065,gray);
  }
}

function pedestal(m){
  // The east arched alcove and the west inscribed slab have separate stairs.
  // The sloping cheeks leave both landings accessible without clipping.
  m.rect(0,1.327,16.578,38.842,145);
  for(const s of sides){
    m.rect(s*16.603,0,16.813,50.38,11.48);
    m.rect(s*5.486,-19.475,5.766,2.778,11.68);
    m.box(s*16.654,0,16.72,50.38,court-.02,5.568,gray,TEX.stone,3.25,1);
    m.box(s*16.654,0,16.77,50.487,5.507,5.753,ash);
    const p=(x,y,z)=>[s*x,y,z];
    const v=(x,z)=>p(x,5.679,z),u=(x,z)=>p(x,10.736,z);
    for(const sign of sides){
      const a=v(8.287,sign*21.525),b=v(22.967,sign*21.525);
      const c=u(21.639,sign*20.587),d=u(8.287,sign*20.587);
      m.wall(a,b,d,c,ash,TEX.stone,m.near?6:1,m.near?3:1);
      m.face(a,d,u(8.287,0),v(8.287,0),granite);
      m.face(d,c,u(21.639,0),u(8.287,0),white);
    }
    m.wall(v(22.967,21.525),v(22.967,-21.525),u(21.639,20.587),u(21.639,-20.587),
      ash,TEX.stone,m.near?16:1,m.near?3:1);
    m.box(s*21.748,0,1.196,16.06,5.69,11.175,ash);
    m.frame(s*.692,0,-s*PI/2,()=>flowerBasket(m));
  }
  m.box(0,1.238,16.588,38.8,4.64,11.668,ash,TEX.stone,m.near?2.92:18,m.near?1.328:9);
  m.box(0,0,40.797,40.797,10.673,11.715,granite,TEX.stone,m.near?3.4:24,1);
  m.box(0,0,41.136,41.136,11.699,11.933,white);
  m.box(0,0,33.741,33.741,11.925,12.319,gray);
  m.box(0,0,31.852,31.852,12.299,12.688,white);
  m.box(0,0,29.984,29.984,12.658,14.107,granite);
  m.box(0,0,30.214,30.214,14.082,14.866,ash,TEX.stone,m.near?2.51:31,1);
  m.box(0,0,30.328,30.328,14.852,15.044,white);
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    crownBand(m,15.028,29.926,12.722,1.359,24);
    if(m.near)for(const s of sides){
      const x=s*16.873;
      m.box(x,18.724,1.219,1.181,11.929,12.432,gray);
      m.box(x,18.724,.955,.92,12.419,12.702,basalt);
    }
  });
  tabletFace(m);
  landing(m,0,21.573,16.582,1.798,5.826,white);
  stair(m,0,22.472,16.572,2.715,5.826,court,6,ash);
  m.frame(0,0,PI,()=>{
    entrance(m);
    landing(m,0,20.267,16.577,4.22,5.787,ash);
    stair(m,0,22.377,16.566,2.813,5.787,court,6,ash);
  });
}

// Each ledge has two measured outlines, a square recessed 70 cm below the
// top of a cross. Connect them with a single contiguous, tapered contour.
// This also gives the highest gallery its eight returning corners.
const levels=[
  [15,9.34],[26,9.01],[36,8.68],[45.75,8.31],[54.75,7.98],
  [63.5,7.64],[72,7.36],[80,7.057],[87.5,6.795],[94.5,6.492],
  [101.25,6.245],[107.75,5.95],[114,5.62],[120,5.335],[125.75,5.088],
  [131.25,4.785],[136.25,4.487],[144.75,4.24]
];
const strain=i=>i%2?[1.012,.988]:[.988,1.012];
const stone=(y,r,bevel=0,lip=0)=>({y,r:r+bevel,w:.555*r,k:.78*r+lip});
function outline({y,r,w,k},i){
  const [u,v]=strain(i);
  return [[-w*u,y,r*v],[w*u,y,r*v],[w*u,y,k*v],[k*u,y,k*v],[k*u,y,w*v], [r*u,y,w*v]];
}
function trim(m,i,A,B,c,textured=false,front){
  const a=outline(A,i),b=outline(B,i);
  const h=(B.y-A.y)/.549;
  for(let j=0;j<5;j++){
    const w=hypot(a[j][0]-a[j+1][0],a[j][2]-a[j+1][2]);
    const col=j===1||j===4?tint(c,.884):j!=0?tint(c,.945):c;
    // Share all edge vertices between the flank and the wider front.
    // Limiting the width to one atlas cell avoids T junctions along lips.
    const bays=min(8,max(1,round(w/(j===0?1.071:1.16))));
    if(front && j===0){
      const v=y=>(y-front.low)/(front.high-front.low)*.25;
      m.face(a[0],a[1],b[1],b[0],front.color,TEX.stone,
        [[0,v(A.y)],[bays/8,v(A.y)],[bays/8,v(B.y)],[0,v(B.y)]]);
    }else if(textured)m.wall(a[j],a[j+1],b[j],b[j+1],col,TEX.stone,bays,h);
    else m.face(a[j],a[j+1],b[j+1],b[j],col);
  }
}

// Preserve both glyphs and their lit UVs on the two axial faces. Extrude
// the gilt strokes, including the curved terminals, clear of the masonry.
function tablet(m,A,B,upper){
  const y1=upper?25:139,y2=upper?131:248,x1=45,x2=211;
  const uv=(x,y)=>[(x-2.3)/251.4,(253.7-y)/251.4];
  const at=(x,y,d)=>{
    const t=(y2-y)/(y2-y1),w=(A.w+(B.w-A.w)*t)*.972;
    return [(x-128)*w/(128-x1),A.y+(B.y-A.y)*t,(A.r+(B.r-A.r)*t)*1.012+d];
  };
  const rect=(l,t,r,b)=>[[l,b],[r,b],[r,t],[l,t]];
  const corners=rect(x1,y1,x2,y2),rgb=0xffffff;
  m.face(...corners.map(p=>at(...p,.049)),rgb,TEX.tower,corners.map(p=>uv(...p)));
  if(!m.near)return;
  function stroke(pts,d=.212,shared=false){
    // A strip of pairs (left and right along the pen path).
    const p=(j,k,t=d)=>at(pts[j][k*2],pts[j][k*2+1],t);
    const pair=(j,k)=>uv(pts[j][k*2],pts[j][k*2+1]);
    for(let j=1;j<pts.length;j++){
      m.face(p(j-1,0),p(j-1,1),p(j,1),p(j,0),rgb,TEX.tower,
        [pair(j-1,0),pair(j-1,1),pair(j,1),pair(j,0)]);
      for(let k=shared&&j===1?1:0;k<2;k++)m.face(p(j-1,k),p(j,k),p(j,k,.041),p(j-1,k,.041),k?brass:0x845621);
    }
    for(const j of [0,pts.length-1])m.face(p(j,0),p(j,1),p(j,1,.041),p(j,0,.041),j?brass:amber);
  }
  const bar=(x,y,u,v,d)=>stroke([[x,y,u,y],[x,v,u,v]],d);
  if(upper){
    bar(72,42,183,51);
    for(const s of sides)stroke([[128,50,128+s*12,50],[128,60,128+s*21,60],
      [128+s*15,70,128+s*37,66],[128+s*53,79,128+s*61,70]],.201,s===1);
    bar(60,84,195,93);
    bar(117,93,138,121);
  }else{
    bar(87,155,107,166);
    bar(64,166,130,176);
    for(const s of sides)stroke([[97,176,97+s*10,176],[97,196,97+s*14,192],
      [97+s*10,210,97+s*24,203],[97+s*26,220,97+s*39,211]],.201,s===1);
    bar(121,184,138,194);
    bar(138,154,158,233);
    bar(168,152,188,236);
  }
}

function dentils(m,A,i){
  const [u,v]=strain(i);
  const w=(A.k-A.w)*u,n=round(w/.367),pitch=w/n;
  for(const s of sides)for(let j=0;j<n;j++){
    const x=s*(A.w*u+(j+.5)*pitch),z=A.k*v+.015,h=A.y-.258;
    const p=[x,h,z+.092],a=[x-.433*pitch,h-.176,z],b=[x+.433*pitch,h-.176,z];
    const r=[x+.433*pitch,h+.179,z],l=[x-.433*pitch,h+.179,z];
    m.tri(a,b,p,0x928c81);m.tri(b,r,p,granite);m.tri(l,a,p,ash);m.tri(r,l,p,white);
  }
}

function shaft(m){
  for(let side=0;side<4;side++)m.frame(0,0,side*PI/2,()=>{
    for(let j=1;j<levels.length-1;j++){
      const [y,r]=levels[j-1],[end,next]=levels[j];
      const at=(h,b,k)=>stone(h,r+(next-r)*(h-y)/(end-y),b,k);
      const c=tint(ash,.972+.027*speck(j+side));
      const a=at(y),b=at(end-.114,.073),d=at(end);
      if(m.near){
        const f=at(end-1.19,.061),g=at(end-.728,.066);
        const p=at(end-.644,.067,.15),q=at(end-.427,.069,.193);
        const t=at(end-.318,.069,.013);
        const front={low:f.y,high:b.y,color:c};
        trim(m,side,a,f,c,true);
        trim(m,side,f,g,granite,true,front);
        trim(m,side,g,p,shadow,false,front);
        trim(m,side,p,q,granite,false,front);
        trim(m,side,q,t,white,false,front);
        trim(m,side,t,b,c,false,front);
        dentils(m,g,side);
        trim(m,side,b,d,basalt);
      }else{
        // Distant masonry keeps a continuous silhouette and dark seams.
        trim(m,side,a,d,c);
        const [v,w]=outline(d,side);
        m.face([v[0],end-.131,v[2]+.081],[w[0],end-.131,w[2]+.081],
          [w[0],end,w[2]+.081],[v[0],end,v[2]+.081],shadow);
      }
      if(side%2===0 && (end===114 || end===131.25))tablet(m,a,b,end===131.25);
    }
  });
}

// The upper rim surrounds a narrow outdoor viewing deck. Its slit piers,
// rail and uplights are exterior details only, with no cutaway interior.
function gallery(m){
  const end=stone(144.75,4.24),base=stone(...levels.at(-2));
  for(let side=0;side<4;side++)m.frame(0,0,side*PI/2,()=>{
    const [u,v]=strain(side);
    if(m.near){
      const a=stone(140.502,4.364,.087),b=stone(140.617,4.36);
      const c=stone(142.576,4.302,.079),d=stone(142.68,4.297);
      trim(m,side,base,a,ash,true);
      trim(m,side,a,b,basalt);
      trim(m,side,b,c,ash,true);
      trim(m,side,c,d,shadow);
      trim(m,side,d,end,granite,true);
      for(let j=-4;j<=4;j++) {
        const x=j*u*.526;
        m.box(x,4.243*v,.462,.137,142.672,144.756,ash,TEX.stone,.5,.231);
        if(j%2===0)m.box(x,4.076*v,.098,.098,144.732,145.24,0xa69e8d);
      }
      m.beam([-2.384*u,145.227,4.076*v],[2.384*u,145.227,4.076*v],.079,gray);
      for(const s of sides){
        const x=s*2.847*u,z=2.76*v;
        m.box(x,z,.54,.561,144.72,144.97,basalt);
        m.beam([x,144.922,z],[x-s*.193,145.173,z-.154],.374,0x989183,6);
      }
    }else trim(m,side,base,end,ash);
    const rim=outline(end,side);
    for(let j=0;j<5;j++)m.tri([0,144.75,0],rim[j],rim[j+1],gray);
  });
}

function cup(m){
  gallery(m);
  const rows=m.near?[
    [144.694,2.832,brass],[145.124,2.784,amber],[146.429,2.784,amber],
    [146.508,2.909,0xfad37e],[147.623,2.909,brass],[147.726,3.05,amber],
    [147.866,3.48,0xb78437],[148.171,3.943,0xe4ae56],[148.647,4.369,0xf7ca67],
    [149.108,4.58,0xdd9d3d],[149.204,4.601,0xf9cb7a],[149.272,4.518,0x77501d],
    [149.381,4.716,0x815824],[149.935,4.716,0xf7c460],[150,4.713,0xf0c471]
  ]:[
    [144.716,2.834],[147.676,2.89,amber],[148.542,4.284,amber],[150,4.713,0xf2b449]
  ];
  const n=m.near?40:12;
  for(let j=1;j<rows.length;j++){
    const [y,r]=rows[j-1],[h,u,c]=rows[j];
    m.ring(0,0,r,r,y,u,u,h,c,n,null);
  }
  for(let i=0;i<n;i++){
    const p=j=>[4.713*cos(j*TAU/n),150,4.713*sin(j*TAU/n)];
    m.tri([0,150,0],p(i),p(i+1),brass);
  }
  if(!m.near)return;
  for(let j=0;j<24;j++)m.frame(0,0,j*TAU/24,()=>{
    const lip=(x,y)=>[x,y,2.983-.056*x*x];
    const rows=[[-.295,147.49],[-.264,146.853],[-.17,146.679],[0,146.61],
      [.17,146.679],[.264,146.853],[.295,147.49]];
    for(let i=1;i<rows.length;i++)m.beam(lip(...rows[i-1]),lip(...rows[i]),.066,0xf8ce78);
    const p=lip(0,146.721),a=lip(-.154,147.455),b=lip(.154,147.455);
    const q=[0,147.585,3.064],r=[0,147.093,3.132];
    m.tri(a,p,r,amber);m.tri(b,p,r,0xffdf84);
    m.tri(a,r,q,brass);m.tri(b,r,q,0xf0b959);
  });
}

// Four offset tongues twist around a continuous glass shell. Long saddle
// seams, shorter transverse joints and the ridges under them are separate
// from the lit panes. The light UVs stay on the capital atlas's bottom strip.
function flame(m){
  const rows=[
    [149.913,4.201,0,0,-.894],[151.437,5.058,.124,0,-.574],
    [153.147,5.805,.205,.063,-.167],[154.829,6.109,.074,.198,.247],
    [156.558,5.716,-.107,.274,.663],[158.087,5.068,-.294,.109,1.091],
    [159.879,4.169,-.898,-.174,1.437],[161.302,3.739,-1.238,-.562,1.71],
    [162.675,3.212,-1.183,-.689,1.833],[163.969,2.972,-.529,-.554,1.91],
    [165.47,2.893,.687,-.278,2.066],[166.852,2.973,1.329,.056,2.323],
    [168.277,2.184,1.941,.104,2.668],[170,1.775,2.171,.285,2.842]
  ];
  const stride=m.near?8:3,n=4*stride;
  const ribs=m.near?[.713,.837,1.029,1.095,1.052,.964,.879,.76]:[.748,1.095,.929];
  const indices=m.near?seq(rows.length):[0,2,4,6,8,10,11,13];
  const top=m.near?[1.232,.876,.411,0,.21,.517,.801,.984]:[1.232,0,.638];
  const glass=[0x6f1828,0x92233b,0xd44347,0xbb3041,0xb12135,0x9a1d30,0x923140,0x681e32];
  const point=(j,k)=>{
    const [y,r,x,z,t]=rows[j],i=k%stride,a=t+k*TAU/n;
    const factor=j===0?.2:j===1?.63:1;
    const radius=r*(1+(ribs[i]-1)*factor);
    const lift=j===13?-(m.near?.032:0)-top[i]-.378*((k/stride|0)%4):
      (j===0?0:factor)*min(1,r/3.85)*(.513*sin(4*a-4*t-1.328)+.426*sin(2*a-t+.794));
    return [x+radius*sin(a),y+lift,z+radius*cos(a)];
  };
  const rib=(a,b,p,q,edge)=>{
    const p1=mix(a,p,min(.192,.071/hypot(...p.map((v,i)=>v-a[i]))));
    const p2=mix(b,q,min(.192,.071/hypot(...q.map((v,i)=>v-b[i]))));
    const raise=v=>[v[0]*1.007,v[1]+.019,v[2]*1.007];
    m.face(raise(a),raise(b),raise(p2),raise(p1),edge);
  };
  for(let k=0;k<n;k++){
    const ridge=k%stride===(m.near?3:1);
    for(let i=1;i<indices.length;i++){
      const j=indices[i],v=indices[i-1];
      const a=point(v,k),b=point(v,k+1),p=point(j,k),q=point(j,k+1);
      const shade=glass[m.near?k%8:[0,3,5][k%3]];
      const color=tint(shade,1+.121*speck(3*k-i));
      const lit=ridge||(3*k+7*j)%5===1;
      m.face(a,b,q,p,color,lit?TEX.flame:0);
      if(!m.near)continue;
      rib(a,b,p,q,0x542f2e);
      if(ridge)m.beam(a,p,.106,0xae6d41);
      else rib(a,p,b,q,k%2?0x683e35:0x533134);
    }
    const p=point(13,k),q=point(13,k+1);
    m.tri(p,q,[1.248,168.428,.285],ridge?0xd52826:0x7f2532,ridge?TEX.flame:0);
    if(m.near)m.beam(p,q,.072,0x6a382d);
  }
}

// The shallow notch in the river flight fixes the footprint of the cast
// group. Continue its last seven treads uninterrupted below the plinth.
const west=50.872,sole=11.342;
function statueBase(m){
  const rise=(court+.024)/27;
  stair(m,0,45.96+13.262*20/27,15.784,13.262*7/27,court-rise*20,-.024,7,0xbdbab3,false);
  m.frame(0,west,0,()=>{
    m.rect(0,0,15.784,9.825,10.354);
    m.rect(0,0,8.936,10.128,10.385);
    m.box(0,0,15.784,9.825,1.104,5.317,granite);
    m.box(0,0,12.516,9.915,1.133,10.143,ash);
    m.box(0,0,8.936,10.128,1.157,10.385,white);
    if(!m.near)return;
    for(const angle of [0,PI])m.frame(0,0,angle,()=>{
      // A large central dressed slab and its two shallow returns.
      for(const s of sides){
        const x=s*1.766;
        m.box(x,5.068,.043,.046,1.255,10.376,0xc3bfb8);
        facade(m,s*5.34,4.998,1.815,3.972,.049,0x9a938c);
        facade(m,s*5.34,4.998,1.815,4.036,6.072,0xddd8d1);
        m.box(s*6.919,4.941,.053,.108,1.244,5.308,0xbfbab3);
        if(!angle)for(let i=0;i<8;i++){
          const z=i*1.158-4.061;
          m.box(s*6.282,z,.047,.029,5.353,10.113,0xc4bfb5);
        }
      }
    });
  });
}

const cast=0x94583d,bright=0xac7150,mute=0x75422e,fold=0x593328;
function footstone(m){
  const plan=[[-1.781,4.72],[1.837,4.72],[4.254,3.754],[5.683,2.125],
    [5.683,-1.865],[4.234,-3.643],[1.855,-4.359],[-1.86,-4.359],
    [-4.514,-3.745],[-5.678,-2.247],[-5.678,1.961],[-4.225,3.694]];
  const bands=[[10.091,1.041],[10.871,1.002],[sole,.904]];
  const rows=(m.near?bands:[bands[0],bands[2]]).map(([y,r],j)=>
    plan.map(([x,z],i)=>[x*r,y+(j===1&&m.near?.084*speck(i):0),z*r]));
  shell(m,rows,(j,i)=>tint(mute,.913+.061*j+.039*speck(i*j)));
  const top=rows.at(-1);
  for(let i=0;i<top.length;i++)m.tri(top[i],top[(i+1)%top.length],[0,sole,0],mute);
}

// Sculpture coordinates are relative to the figures' soles. The cast is
// last in the vertex stream, so the optional near file and distant mesh
// retain independent normal ranges. Nothing on the monument is animated.
function place(m,x,y,z,yaw,k,tilt,fn){
  m.frame(x,z,yaw,()=>{
    const a=m.data,start=a.length,[u,v]=m.org;
    const dx=-sin(m.angle),dz=cos(m.angle);
    fn();
    for(let i=start;i<a.length;i+=6){
      const X=a[i]-u,Y=a[i+1],Z=a[i+2]-v,q=X*dx+Z*dz;
      const d=q*(cos(tilt)-1)-Y*sin(tilt);
      a[i]=u+k*(X+d*dx);
      a[i+1]=y+k*(Y*cos(tilt)+q*sin(tilt));
      a[i+2]=v+k*(Z+d*dz);
    }
  });
}
function lid(m,c,row,p){
  for(let i=0;i<row.length;i++)m.tri(p,row[i],row[(i+1)%row.length],c);
}
// Distinct triangle fans at both poles also survive 2 cm vertex rounding.
function bead(m,c,x,y,z,w,h,d,n=8){
  const small=min(w,h,d)<.092;
  const rows=profile(m,c,(small?[-.469,.383]:[-.865,-.366,.322,.838]).map(v=>{
    const a=Math.sqrt(1-v*v);
    return [y+h*v,x,z,w*a,d*a];
  }),small?4:n);
  lid(m,c,rows[0].reverse(),[x,y-h,z]);
  lid(m,c,rows.at(-1),[x,y+h,z]);
}

function face(m,style){
  const woman=style===1,man=style===-1;
  const hair=woman?0x67392a:man?0x75402c:0x7a432f;
  const warp=([x,y,z],a)=>{
    // Model the bony planes of cheeks, jaw, orbits, and the two brow ridges.
    const bump=(u,v,w,h)=>Math.exp(-(((abs(x)-u)/w)**2+((y-v)/h)**2));
    if(cos(a)>0)z+=cos(a)*(.095*bump(.307,.589,.164,.135)-.065*bump(.287,.901,.197,.123)
      +.058*bump(.233,1.057,.282,.116)+.052*bump(.062,.336,.251,.168)+.056*bump(.056,.107,.217,.12));
    return [x,y,z];
  };
  const sections=[[0,.284,.19,.302],[.081,.157,.343,.513],[.214,.091,.476,.629],
    [.321,.069,.521,.663],[.417,.071,.556,.654],[.509,.069,.589,.658],[.648,.039,.638,.677],
    [.781,.018,.641,.694],[.901,.004,.635,.704],[1.006,-.006,.644,.711],
    [1.104,-.012,.644,.711],[1.276,-.024,.617,.664],[1.427,-.073,.535,.56],
    [1.526,-.094,.371,.353],[1.58,-.094,.221,.219]];
  const skull=profile(m,bright,sections.map(([h,z,r,d])=>[h,0,z,r*(woman&&h<.53?.921:1),d,warp]),24);
  lid(m,mute,skull[0].reverse(),[0,.028,.264]);
  lid(m,cast,skull.at(-1),[0,1.624,-.095]);
  profile(m,bright,[[.486,0,.747,.061,.054],[.534,0,.852,.111,.115],[.602,0,.888,.106,.122],
    [.746,0,.776,.092,.112],[.968,0,.701,.078,.096],[1.088,0,.689,.097,.065]],10);
  for(const s of sides){
    bead(m,bright,s*.615,.676,.029,.135,.261,.146);
    bead(m,mute,s*.684,.683,.067,.09,.166,.096);
    const curl=(c,r,pts)=>line(m,c,r,pts.map(([x,y,z])=>[s*x,y,z]),4);
    curl(bright,.036,[[.631,.501,.154],[.712,.616,.161],[.709,.793,.151],[.642,.891,.075]]);
    bead(m,cast,s*.125,.544,.829,.086,.072,.103);
    bead(m,fold,s*.102,.513,.898,.05,.045,.047,5);
    curl(mute,woman?.038:.041,[[.108,woman?1.081:1.032,.749],[.246,1.073,.706],[.385,1.058,.633],[.526,.999,.475]]);
    curl(bright,.035,[[.126,.883,.681],[.273,.948,.649],[.392,.933,.593],[.478,.904,.516]]);
    curl(fold,.029,[[.144,.876,.684],[.252,.906,.656],[.379,.903,.587],[.456,.881,.532]]);
    curl(cast,.033,[[.147,.851,.668],[.292,.825,.633],[.462,.864,.508]]);
    bead(m,mute,s*.286,.88,.636,.057,.071,.061,6);
    if(!woman)curl(cast,.037,[[.174,.545,.816],[.249,.467,.759],[.314,.331,.686]]);
  }
  line(m,cast,.039,[[-.216,.341,.755],[-.089,.379,.811],[0,.367,.817],[.089,.379,.811],[.216,.341,.755]],4);
  line(m,fold,.031,[[-.219,.323,.754],[-.074,.327,.814],[0,.321,.825],[.074,.327,.814],[.219,.323,.754]],4);
  bead(m,bright,0,.277,.789,.189,.054,.051,9);
  const folds=woman?12:15;
  const curls=seq(7).map(i=>seq(30).map(j=>{
    const t=i/6,a=j*TAU/30,f=max(0,cos(a));
    const start=.928+(woman?.386:man?.318:.405)*f+.539*min(0,cos(a))+(man?.106:woman?.029:.063)*sin(3*a);
    const wave=sin(1.47*t),r=(1+.103*sin(PI*t))*cos(t*1.303);
    const ridge=1+(woman?.052:.037)*cos(folds*a+4*t);
    return [.679*sin(a)*ridge*r+(man?.12:-.092)*t,
      start+((woman?1.814:man?1.686:1.772)+.063*f-start)*wave+.036*r*cos(6*a),
      -.076-.143*t+.869*cos(a)*ridge*r];
  }));
  const edge=curls[0].map(([x,y,z])=>[x*.683,y-.103,z*.772]);
  shell(m,[edge,...curls],hair);
  lid(m,hair,curls.at(-1),[man?.12:-.092,woman?1.925:man?1.777:1.876,-.21]);
  for(let j=0;j<30;j+=woman?3:2){
    const pts=curls.slice(0,6).map((row,k)=>row[(j+(man?1:-1)*round(k*.412)+30)%30]);
    line(m,cast,.037,pts,4);
  }
  if(woman){
    bead(m,hair,.04,.71,-.781,.524,.459,.461,12);
    for(const s of sides){
      line(m,cast,.072,[[s*.451,.652,-.616],[s*.325,.519,-.811],[s*.084,.564,-1.081]]);
      flap(m,cast,[[s*.051,.725,-1.031],[s*.565,.809,-1.124],
        [s*.639,.618,-1.288],[s*.094,.576,-1.118]],.128);
    }
  }
}

function shoe(m,x,z,a,woman=false){
  place(m,x,0,z,a,woman?.925:1,0,()=>{
    const warp=([u,h,v],t)=>[u*(.889+.138*cos(t)),h,v];
    const band=[[.012,0,.237,.531,1.022,warp],[.144,0,.237,.543,1.022,warp],
      [.261,0,.213,.522,.979,warp],[.358,0,.164,.489,.916,warp],
      [.456,0,.021,.444,.762,warp],[.599,0,-.076,.372,.573],
      [.722,0,-.098,.351,.386],[.772,0,-.078,.312,.358]];
    const rows=profile(m,j=>j===1?fold:j===2?mute:cast,band,16);
    lid(m,fold,rows[0].reverse(),[0,-.06,.153]);
    lid(m,mute,rows.at(-1),[0,.74,-.067]);
    line(m,mute,.034,[[-.447,.261,.546],[-.223,.342,.772],[0,.381,.787],
      [.216,.342,.766],[.446,.267,.544]],4);
    if(!woman)for(let i=0;i<3;i++){
      const v=.341+i*.082,y=.578-i*.046;
      line(m,bright,.035,[[-.218,y-.041,v],[.015,y,v+.061],[.212,y-.034,v]],4);
    }
  });
}

// In the side view the three pairs of knees and ankles occupy different
// depth planes. In particular the rear shoe and coat move well behind the
// extended leg of the suited figure, clear of the central trouser crease.
const actors=[
  {role:-1,legs:[[-4.054,-2.445,-4.004,-1.549,-3.862,-1.17,.472],
    [-2.15,-.185,-2.256,.736,-2.676,-.983,-.059]],head:[-3.135,12.114,-.421,.172,.936,.139]},
  {role:0,legs:[[-.924,.26,-.833,1.459,-.648,1.995,.331],
    [.996,2.943,.893,3.301,.626,2.139,-.133]],head:[.118,12.648,2.625,-.109,1,.147]},
  {role:1,legs:[[2.464,.084,2.456,.229,2.733,-.801,.245],
    [4.066,-2.331,3.986,-1.433,3.646,-.946,-.445]],head:[3.245,11.821,-.405,-.339,.914,.119]}
];

function lower(m,actor,leg,j){
  const [x,z,u,v,l,b,a]=leg,suited=actor.role<0,woman=actor.role>0;
  const y=woman?3.439:suited?3.286:3.685;
  const h=woman?6.795:suited?6.834:7.174,s=j===0?-1:1;
  if(!m.near){
    profile(m,cast,[[0,x,z+.189,.495,.761],[y,u,v,.557,.621],[h+.199,l,b,.663,.666]],5);
    return;
  }
  shoe(m,x,z,a,woman);
  const pose=(Y,w,d,warp,dx=0,dz=0)=>{
    const q=Y<y?(Y-.56)/(y-.56):(Y-y)/(h-y);
    return [Y,(Y<y?x+(u-x)*q:u+(l-u)*q)+dx,(Y<y?z+(v-z)*q:v+(b-v)*q)+dz,w,d,warp];
  };
  if(woman){
    profile(m,cast,[pose(.624,.282,.329),pose(1.092,.256,.307),pose(1.742,.282,.359),
      pose(2.431,.399,.476,null,.031*s,-.094),pose(2.866,.415,.458),
      pose(3.33,.368,.41),pose(y+.184,.372,.443),pose(y+.847,.483,.538),
      pose(h,.632,.691)],14);
    return;
  }
  const crease=(p,t)=>{
    const [X,Y,Z]=p;
    const cuff=Math.exp(-(((Y-.767)/.491)**2));
    const knee=Math.exp(-(((Y-y)/.734)**2));
    const wave=.085*max(0,cos(t))**19-.039*cos(t*3)+.031*sin(t*5+Y*.707);
    return [X+(.046*sin(4*t-Y*.816)+cuff*.084*sin(t*3))*sin(t),
      Y-.167*cuff*(cos(2*t)+.269*sin(t))-.171*knee*sin(2*t-.632),
      Z+wave+.162*cuff*cos(t+Y*4.23)+.121*knee*cos(t*3-Y*1.521)];
  };
  const r=suited?.932:1;
  const a0=pose(.553,.574*r,.671*r,crease),a1=pose(.684,.592*r,.686*r,crease);
  const rows=profile(m,(k,i)=>tint(cast,.934+.037*cos(i*1.81+k*.256)),[a0,a1,
    pose(.898,.566*r,.603*r,crease),pose(1.208,.541*r,.549*r,crease),
    pose(2.571,.559*r,.58*r,crease),pose(y-.285,.57*r,.615*r,crease),
    pose(y,.595*r,.666*r,crease),pose(y+.33,.578*r,.606*r,crease),
    pose(5.39,.628*r,.692*r,crease),pose(6.45,.697*r,.755*r,crease),
    pose(h,.706*r,.776*r,crease),pose(h+.497,.729*r,.759*r,crease)],16);
  lid(m,mute,rows[0].slice().reverse(),[x,.683,z]);
  line(m,mute,.042,rows.map(r=>r[j?4:12]),4);
  line(m,bright,.032,rows.slice(2,10).map(r=>r[0]),4);
  for(const q of [6,2]){
    const f=rows[q],g=rows[q-1],e=rows[q+1];
    const p=f[15],t=f[1],d=mix(f[0],g[0],.345),b=[d[0],d[1],d[2]+.115];
    m.tri(p,t,b,mute);m.tri(t,b,e[1],cast);m.tri(p,b,e[15],bright);
  }
}

function strap(m,rows,sign){
  const points=rows.map(([x,y,z,w])=>[[sign*(x-w),y,z],[sign*(x+w),y,z-.073]]);
  shell(m,points,bright,false);
  for(let k=0;k<2;k++)line(m,cast,.047,points.map(r=>r[k]),4);
}
function stud(m,x,y,z,c){
  bead(m,mute,x,y,z,.119,.122,.073);
  bead(m,c,x,y,z+.032,.096,.098,.076);
}
function belt(m,x,y,z,w,d){
  const loop=(dy,e)=>[y+dy,x,z,w+e,d+e];
  profile(m,(j)=>j===3?bright:j===2?cast:fold,[loop(0,.01),loop(.038,.076),
    loop(.259,.071),loop(.308,.039)],24);
  m.box(x,z+d+.079,.542,.119,y+.009,y+.285,bright);
  m.box(x,z+d+.15,.447,.063,y+.059,y+.239,cast);
  for(const s of sides)for(let j=0;j<3;j++){
    const a=s*(.72+j*.989);
    line(m,bright,.053,[[x+(w+.086)*sin(a),y-.047,z+(d+.086)*cos(a)],
      [x+(w+.086)*sin(a),y+.347,z+(d+.086)*cos(a)]],4);
  }
}
function worker(m){
  const folds=([x,y,z],t)=>{
    const q=(y-8.426)*.654;
    return [x+.033*sin(t*7+q)*sin(t),y-.102*cos(t+q)*cos(t),z+.078*sin(t*5+q*2)*cos(t)];
  };
  const rows=[
    [6.79,-.022,1.985,1.188,.649],[7.108,-.034,2.041,1.317,.761,folds],
    [7.876,-.048,2.131,1.289,.779,folds],[8.713,-.066,2.269,1.188,.747,folds],
    [8.963,-.053,2.305,1.174,.729],[9.16,-.036,2.349,1.281,.838,folds],
    [9.48,.021,2.469,1.245,.789,folds],[10.231,.055,2.57,1.339,.867,folds],
    [10.991,.053,2.598,1.575,.976,folds],[11.475,-.039,2.595,1.616,.932,folds],
    [11.852,-.123,2.493,1.596,.844],[12.078,-.195,2.513,1.257,.71],
    [12.361,-.207,2.525,.927,.548],[12.421,.044,2.553,.562,.513]];
  const overalls=profile(m,cast,m.near?rows:[rows[0],rows[4],rows[9],rows[13]],m.near?24:7);
  if(!m.near)return;
  belt(m,-.058,8.781,2.305,1.224,.787);
  const bib=overalls.slice(5,9).map(row=>seq(7).map(i=>{
    const [x,y,z]=row[(i+21)%24];
    return [x,y,z+.072];
  }));
  shell(m,bib,cast,false);
  line(m,bright,.038,bib.at(-1),4);
  for(const j of [0,6])line(m,mute,.039,bib.map(r=>r[j]),4);
  for(const s of sides){
    strap(m,[[.88,10.825,3.482,.152],[.96,11.375,3.451,.138],
      [1.057,11.916-(s+1)*.065,3.182,.14],[1.107,12.102-(s+1)*.145,2.644,.126]],s);
    stud(m,s*.879,10.996,3.559,bright);
    const pts=[[s*.506,12.527,2.84],[s*.904,12.094,3.145],
      [s*.755,11.834,3.374],[s*.042,11.534,3.596]];
    flap(m,bright,pts,.129);
    line(m,mute,.042,pts.slice(1),4);
    line(m,mute,.041,[[s*.444,12.329,2.123],[s*1.018,11.672,1.768],
      [s*.834,10.049,1.856],[s*.86,9.076,1.791]],4);
  }
  line(m,mute,.04,[[0,6.895,2.906],[-.048,7.584,2.987],[-.085,8.818,3.085]],4);
  line(m,bright,.041,[[-1.062,9.437,2.971],[-.487,9.268,3.146],[.359,9.217,3.189]],4);
}

function suit(m){
  const drape=([x,y,z],a)=>{
    const slack=max(0,8.16-y)*.472;
    const q=.049*sin(6*a+.545*y);
    const flare=slack*max(0,cos(a))**23;
    return [x+q*sin(a),y+.689*flare+.141*sin(a),z+(q-.177*flare)*cos(a)];
  };
  const rows=[[5.982,-3.305,-1.338,1.46,.983,drape],[6.253,-3.302,-1.302,1.432,.976,drape],
    [7.351,-3.248,-1.156,1.336,.831,drape],[8.291,-3.283,-.914,1.169,.73,drape],
    [8.879,-3.203,-.784,1.195,.716,drape],[9.356,-3.179,-.716,1.228,.783,drape],
    [10.341,-3.102,-.657,1.34,.883,drape],[10.939,-3.123,-.674,1.526,.823,drape],
    [11.307,-3.123,-.646,1.571,.702,drape],[11.654,-2.948,-.561,1.176,.583,drape],
    [11.904,-2.901,-.536,.785,.461],[11.978,-3.069,-.512,.525,.43]];
  const neck=profile(m,cast,m.near?rows:[rows[0],rows[4],rows[7],rows[11]],m.near?22:7);
  if(!m.near)return;
  lid(m,fold,neck[0].slice().reverse(),[-3.291,6.215,-1.364]);
  const x=-3.137;
  flap(m,mute,[[x-.374,11.613,.096],[x+.466,11.637,.136],
    [x+.301,10.756,.301],[x,9.458,.268],[x-.359,10.831,.294]]);
  for(const s of sides){
    const p=(u,y,z)=>[x+s*u,y+s*.106*u,z];
    const rev=[p(.436,11.918,-.19),p(.91,11.312,.087),p(.742,11.098,.19),
      p(1.124,10.98,.096),p(.83,10.55,.246),p(.018,9.219,.263),p(.227,10.385,.357)];
    flap(m,bright,rev,.13);
    line(m,mute,.053,rev.slice(1,6),4);
    flap(m,cast,[p(.068,11.457,.208),p(.416,11.945,-.031),
      p(.536,11.642,.05),p(.383,11.101,.286)]);
    const pockets=[[-3.26+s*.671,7.937,-.271],[-3.26+s*1.084,8.084,-.536],
      [-3.26+s*1.126,7.707,-.647],[-3.26+s*.725,7.592,-.331]];
    flap(m,mute,pockets,.307);
    line(m,cast,.053,pockets.slice(0,2));
    line(m,mute,.046,[[-3.247+s*1.16,8.582,-.993],[-3.25+s*1.256,7.378,-1.492],
      [-3.303+s*1.415,6.046,-1.66]],4);
    const seam=[p(.012,8.794,.103),p(.096,7.917,.013),p(.163,7.064,-.189),
      p(.282,6.398,-.309),p(.681,6.176,-.44),p(1.172,6.115,-.629)];
    line(m,mute,.051,seam,4);
  }
  flap(m,bright,[[x-.195,11.421,.256],[x+.169,11.412,.279],
    [x+.106,11.177,.357],[x-.107,11.192,.351]]);
  flap(m,cast,[[x-.093,11.216,.342],[x+.098,11.182,.347],[x+.156,10.221,.381],
    [x,9.533,.291],[x-.161,10.129,.376]]);
  stud(m,x,9.13,.271,cast);
  stud(m,x,8.355,.112,cast);
}

function dress(m){
  const pleat=([x,y,z],a)=>{
    const t=max(0,8.386-y)/5.1;
    const q=1+(.047+.038*t)*sin(10*a+1.531*t)+.049*cos(7*a-1.434*t);
    const center=3.224+.097*t;
    const h=y+.218*t*sin(3*a+.981)-.147*t*cos(7*a+.3)+.214*t*cos(a)+.18*t;
    return [center+(x-center)*q,h,z+(q-1)*2.11*cos(a)-.38*t*t*max(0,-cos(a))];
  };
  const blouse=([x,y,z],a)=>{
    const q=(.068*sin(7*a+.17*y)-.038*cos(13*a));
    return [x+q*sin(a),y+.069*cos(a*4),z+q*cos(a)];
  };
  const rows=[[3.039,3.293,-1.417,1.839,2.417,pleat],[3.285,3.297,-1.437,1.834,2.406,pleat],
    [3.879,3.329,-1.344,1.812,2.216,pleat],[4.843,3.319,-1.173,1.674,2.016,pleat],
    [5.757,3.295,-1.131,1.566,1.625,pleat],[6.849,3.257,-1.045,1.416,1.301,pleat],
    [7.423,3.239,-.994,1.273,1.057,pleat],[8.19,3.228,-.877,1.139,.831,pleat],
    [8.536,3.216,-.864,1.124,.791],[8.898,3.18,-.821,1.118,.72,blouse],
    [9.361,3.163,-.766,1.18,.739,blouse],[9.531,3.166,-.722,1.23,.836,blouse],
    [9.908,3.158,-.641,1.343,1.022,blouse],[10.254,3.147,-.612,1.378,1.01,blouse],
    [10.73,3.073,-.654,1.437,.787],[11.197,3.031,-.616,1.396,.657],
    [11.432,2.883,-.539,1.137,.543],[11.7,2.994,-.456,.574,.454]];
  const skirt=profile(m,cast,m.near?rows.slice(0,9):[rows[0],rows[4],rows[8]],m.near?40:8);
  profile(m,cast,m.near?rows.slice(8):[rows[8],rows[13],rows[17]],m.near?22:7);
  if(!m.near)return;
  const hem=skirt[0].map(([x,y,z])=>[3.293+(x-3.293)*.844,y+.116,-1.423+(z+1.423)*.899]);
  shell(m,[hem,skirt[0]],mute);
  lid(m,fold,hem.reverse(),[3.212,5.156,-1.317]);
  for(let i=0;i<40;i+=4)line(m,mute,.041,skirt.slice(2,8).map(r=>r[i]),4);
  belt(m,3.216,8.267,-.84,1.129,.838);
  const edge=[[2.683,11.639,-.203],[2.771,11.196,.056],[3.057,10.857,.339],
    [3.449,10.516,.449],[3.946,10.219,.398],[4.249,9.947,.187]];
  const seam=edge.map(([x,y,z])=>[x+.169,y+.271,z+.036]);
  shell(m,[edge,seam],bright,false);
  line(m,mute,.041,edge,4);line(m,bright,.044,seam,4);
  flap(m,bright,[[3.689,11.647,-.248],[3.715,11.324,-.083],
    [3.261,10.91,.336],[3.059,10.934,.307]],.153);
  // Two overlapping ribbons lift off the chest and trail to the right.
  bead(m,cast,4.009,10.234,.369,.177,.164,.124);
  const ribbons=[[[3.923,10.203,.362],[4.247,9.773,.292],[4.61,9.403,.149],[4.951,9.351,-.156]],
    [[4.046,10.253,.324],[4.327,10.226,.229],[4.848,10.287,.144],[5.28,10.546,-.191]]];
  for(const row of ribbons){
    const edge=row.map(([x,y,z],i)=>[x+.087,y-.09-.11*i,z+.076]);
    shell(m,[row,edge],bright,false);
    line(m,cast,.04,row,4);
  }
}

function person(m,actor){
  const {role,head}=actor;
  actor.legs.forEach((leg,j)=>lower(m,actor,leg,j));
  if(role===0)worker(m);
  else if(role===-1)suit(m);
  else dress(m);
  raised(m,role);lowered(m,role);
  const [x,y,z,,k]=head;
  if(m.near){
    profile(m,cast,[[y-.694,x,z-.103,.53*k,.537*k],[y-.209,x,z-.052,.443*k,.458*k],
      [y+.212,x,z,.432*k,.453*k],[y+.534,x,z-.059,.494*k,.473*k]],14);
    place(m,...head,()=>face(m,role));
  }else{
    const rows=profile(m,cast,[[y-.519,x,z,.382,.431],[y+.084,x,z,.486*k,.515*k],
      [y+1*k,x,z,.683*k,.732*k],[y+1.618*k,x,z-.075,.431*k,.5*k]],6);
    lid(m,mute,rows.at(-1),[x,y+1.783*k,z-.219]);
  }
}

function bronze(m){
  const mark=m.data.length;
  m.frame(0,west,0,()=>{
    footstone(m);
    const start=m.data.length;
    for(const actor of actors)person(m,actor);
    implementsHeld(m);
    for(let i=start+1;i<m.data.length;i+=6)m.data[i]+=sole;
  });
  burnish(m,mark);
}

// Each sleeve is lofted from deltoid through bent elbow to cuff. The
// exposed forearm narrows into the palm instead of ending at the handle.
function sleeve(m,rows,elbow){
  const n=rows.length;
  if(!m.near){
    sweep(m,cast,[rows[0],rows[elbow],rows.at(-1)],5);
    return;
  }
  // Work in a moving cross section so the piping stays on the fabric
  // along both sleeves even where a forearm swings towards the viewer.
  const center=i=>rows[i].slice(0,3);
  const axis=i=>{
    const v=diff(center(min(n-1,i+1)),center(max(0,i-1)));
    return scale(v,1/hypot(...v));
  };
  const sections=rows.map((row,i)=>{
    const [x,y,z]=axis(i),d=hypot(x,y);
    const right=[y/d,-x/d,0],front=[-x*z/d,-y*z/d,d];
    return seq(16).map(j=>{
      const t=j*TAU/16;
      const q=.046*sin(5*t+i*.641);
      const cuff=i===n-2?.032:0;
      const bulge=i===elbow?.039*cos(3*t):0;
      const r=(row[3]+q+cuff+bulge)*sin(t);
      const v=((row[4]??row[3])+q+cuff+bulge)*cos(t);
      return add(center(i),add(scale(right,r),scale(front,v)));
    });
  });
  shell(m,sections,cast);
  lid(m,cast,sections[0].slice().reverse(),add(center(0),scale(axis(0),-.198)));
  lid(m,cast,sections.at(-1),center(n-1));
  const seam=sections.slice(1,n-1).map(row=>row[1]);
  line(m,mute,.036,seam,4);
  const cuff=sections[n-2];
  const lip=t=>sections[n-3].map((p,j)=>{
    const ring=mix(p,cuff[j],t);
    return add(ring,scale(diff(cuff[j],center(n-2)),.089));
  });
  shell(m,[lip(.779),lip(.841),lip(.994),cuff],j=>j===1?mute:bright);
  for(const j of [elbow,elbow+1]){
    const a=sections[j],b=sections[j-1],q=sections[j+1];
    const t=add(a[15],scale(diff(a[15],center(j)),.213));
    const p=mix(b[14],a[14],.772),r=mix(a[1],q[1],.348);
    m.tri(p,t,r,bright);m.tri(p,a[0],t,mute);m.tri(a[0],r,t,cast);
  }
}

const tools=[
  {p:[.003,16.017,1.746],axis:[.034,.998,.052],s:1},
  {p:[-.644,16.296,3.472],axis:[-.781,.622,-.056],s:-1},
  {p:[.181,15.373,2.487],axis:[.745,.664,.057],s:-1}
];
function palmPoint({p,axis,s},d,x,z){
  const [a,b,c]=axis;
  return [p[0]+d*a+s*x*b-z*a*c,p[1]+d*b-s*x*a-z*b*c,p[2]+d*c+z];
}
function grip(m,tool){
  const at=(d,x,z)=>palmPoint(tool,d,x,z);
  if(!m.near){
    sweep(m,cast,[[...at(-.396,0,0),.334],[...at(.382,0,0),.337]],5);
    return;
  }
  sweep(m,cast,[[...at(-.418,-.095,-.086),.176],[...at(-.251,-.148,-.092),.263],
    [...at(.143,-.181,-.052),.267],[...at(.422,-.118,-.084),.185]],10);
  for(let i=0;i<4;i++){
    const d=(i-1.5)*.177;
    const r=i===3?.086:.099;
    sweep(m,bright,[[...at(d-.023,-.291,-.088),r],[...at(d-.017,-.27,.109),.112],
      [...at(d,-.167,.231),r],[...at(d,.04,.288),r],[...at(d,.193,.177),r*.951],
      [...at(d+.012,.244,.012),r*.772]],7);
    bead(m,cast,...at(d,-.254,.122),.117,.108,.123,6);
  }
  sweep(m,cast,[[...at(-.36,-.177,-.049),.185],[...at(-.424,.184,-.094),.154],
    [...at(-.289,.333,.052),.133],[...at(-.111,.294,.212),.129],
    [...at(.059,.204,.253),.109]],8);
}

function raised(m,role){
  const [artist,worker,farmer]=tools;
  if(!role){
    sleeve(m,[[-1.237,11.376,2.451,.579,.695],[-1.426,11.953,2.593,.645,.635],
      [-1.54,12.421,2.761,.567],[-1.669,13.164,3.082,.493],
      [-1.723,13.897,3.236,.454],[-1.618,14.289,3.416,.474],
      [-1.446,14.926,3.589,.483],[-1.188,15.465,3.649,.376],
      [-1.009,15.853,3.564,.311],[-.834,16.224,3.421,.295]],5);
    grip(m,worker);
  }else if(role<0){
    sleeve(m,[[-1.965,10.891,-.588,.632],[-1.754,11.31,-.382,.625],
      [-1.627,11.707,-.216,.573],[-1.472,12.37,.245,.506],
      [-1.223,13.184,.674,.448],[-1.08,13.611,.893,.488],
      [-.822,14.086,1.118,.432],[-.621,14.76,1.333,.389],
      [-.309,15.452,1.568,.341],[-.151,15.92,1.684,.314]],5);
    grip(m,artist);
  }else{
    sleeve(m,[[1.965,10.64,-.58,.526],[1.746,11.021,-.334,.534],
      [1.571,11.583,-.036,.462],[1.393,12.247,.275,.438],
      [1.154,12.976,.568,.411],[.994,13.38,.872,.464],
      [.824,13.97,1.332,.413],[.662,14.505,1.863,.361],
      [.443,14.951,2.109,.293],[.228,15.275,2.372,.293]],5);
    grip(m,farmer);
  }
}

function book(m,x,y,z,s,yaw,tilt){
  if(!m.near)return;
  place(m,x,y,z,yaw,1,tilt,()=>{
    m.box(0,0,.356,1.787,.043,1.294,bright);
    m.box(0,-.86,.465,.121,0,1.347,mute);
    for(const d of sides)m.box(d*.207,0,.068,1.86,0,1.352,cast);
    for(const k of [-.109,.044,.119])m.box(k,.896,.032,.028,.071,1.285,mute);
    // Unlettered covers and the fingers curling under the lower edge.
    bead(m,cast,s*.363,-.031,.086,.312,.352,.477);
    for(let j=0;j<4;j++){
      const v=(j-1.5)*.175+.149;
      sweep(m,bright,[[s*.44,.097,v,.109],[s*.372,-.113,v,.107],
        [s*.171,-.157,v,.097],[-s*.047,-.121,v,.091],[-s*.188,-.064,v,.083]],6);
    }
    sweep(m,bright,[[s*.482,.016,.377,.129],[s*.368,.169,.427,.134],
      [s*.289,.346,.293,.111],[s*.274,.421,.151,.087]],7);
  });
}

function lowered(m,role){
  if(!role){
    sleeve(m,[[1.177,11.299,2.516,.586],[1.474,11.307,2.658,.571],
      [1.627,10.844,2.701,.527],[1.897,10.016,2.826,.473],
      [2.113,9.416,2.846,.453],[2.168,8.937,2.894,.474],
      [2.134,8.188,3.121,.404],[2.013,7.47,3.216,.321],
      [1.951,7.047,3.314,.309]],4);
    book(m,1.587,6.873,3.174,1,-.012,-.087);
  }else if(role<0){
    sleeve(m,[[-4.322,10.869,-.631,.604],[-4.589,10.698,-.665,.636],
      [-4.733,10.317,-.752,.532],[-5.014,9.64,-.962,.507],
      [-5.376,8.834,-1.287,.511],[-5.498,8.453,-1.586,.48],
      [-5.569,7.577,-1.746,.438],[-5.574,6.415,-1.907,.397],
      [-5.547,6.049,-1.8,.331]],5);
    book(m,-5.283,5.817,-1.779,-1,.069,.087);
  }else{
    sleeve(m,[[4.234,10.72,-.651,.483],[4.342,10.548,-.712,.524],
      [4.669,10.062,-.745,.461],[5.039,9.441,-.849,.383],
      [5.321,8.954,-.933,.382],[5.442,8.727,-.759,.387],
      [5.492,8.424,-.276,.337],[5.393,8.211,.058,.309],
      [5.331,8.068,.253,.271]],5);
    book(m,4.948,7.999,.349,1,.204,-.366);
  }
}

function implementsHeld(m){
  const n=m.near?12:5;
  for(const [i,tool] of tools.entries()){
    const lengths=[[-1.144,1.222],[-1.371,2.164],[-.743,2.794]][i];
    const [a,b]=lengths.map(d=>palmPoint(tool,d,0,0));
    const radius=i===0?.162:.17;
    sweep(m,cast,[[...a,radius],[...b,radius]],n);
  }
  // A faceted brush tip on the upright shaft.
  const [x,,z]=palmPoint(tools[0],1.177,0,0);
  const bristle=[[17.137,x,z,.156,.158],[17.311,x,z,.237,.232],
    [17.564,x+.016,z,.298,.305],[17.872,x+.025,z,.276,.267],
    [18.123,x+.026,z,.203,.204],[18.428,x+.008,z,.091,.089]];
  const rows=profile(m,bright,m.near?bristle:[bristle[0],bristle[2],bristle[4]],n);
  lid(m,bright,rows.at(-1),[x,30-sole,z]);
  if(m.near)for(let j=0;j<n;j+=2)line(m,cast,.034,rows.slice(1,5).map(r=>r[j]),4);

  // The two flattened striking faces are perpendicular to the handle.
  const corners=[[-1,-1],[-1,1],[1,1],[1,-1]];
  const head=(a,r)=>corners.map(([u,v])=>palmPoint(tools[1],2.161+u*r,a,v*r*1.126));
  const faces=m.near?[head(-.773,.24),head(-.688,.287),head(-.213,.308),
    head(.331,.324),head(.728,.309),head(.814,.256)]:[head(-.779,.283),head(.814,.29)];
  shell(m,faces,cast);
  m.face(...faces[0],bright);
  m.face(...faces.at(-1),bright);

  // A tapering crescent with a thin polished inner edge. Keep the very tip
  // a single point to avoid a folded quadrangle when reduced for distance.
  const flank=[[2.102,17.046,2.411,17.184],[2.242,17.188,2.509,17.324],
    [2.199,17.378,2.424,17.569],[2.047,17.54,2.162,17.775],
    [1.804,17.696,1.848,17.928],[1.516,17.836,1.477,18.012],
    [1.232,17.923,1.197,18.047]];
  const blade=(m.near?flank:[flank[0],flank[2],flank[4],flank[6]]).map(([a,b,c,d])=>{
    const v=2.579+a*.054,h=2.579+c*.054;
    return [[a,b,v-.063],[a,b,v+.063],[c,d,h+.118],[c,d,h-.118]];
  });
  shell(m,blade,(i,j)=>j===0?bright:cast);
  m.face(...blade[0],mute);
  lid(m,cast,blade.at(-1),[.863,18.039,2.619]);
}

export function juche(m){
  m.frame(0,0,PI/2,()=>{
    plaza(m);
    pedestal(m);
    shaft(m);
    cup(m);
    flame(m);
    statueBase(m);
    bronze(m);
  });
}
