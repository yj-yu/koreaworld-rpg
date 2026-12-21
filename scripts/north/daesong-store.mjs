// Daesong. The glass court faces Sanwon Street. Its five bays end in
// six bright steel ribs. The low wing turns along the north edge of the drive.
import { PI, TAU, cos, sin, tint } from './model-kit.mjs';
import { pair, panel, patch, roundel, sconce, rail, stairs, strip, white } from './sport-kit.mjs';

const pearl=0xebeae7, ivory=0xf6f2e4, tin=0xa8b0b2, ash=0x878b88, slate=0x505c63;
const amber=0xe86f2e, coral=0xd45c29, wine=0xaa2f36, caramel=0xa86736, leaf=0x426545;
const brass=0xc7a157, iron=0x303a43, dark=0x20262f, glass=0x4c829c, blue=0x2d5265;
const lobby=.57, gallery=5.73, roof=21.89, left=-9.05, right=16.25, pitch=5.06;

function light(m,x,z,w,y,t,col=white){
  panel(m,x,z,w,y,t,col,7);
}
function skin(m,x,z,w,d,y,t,c,top=c){
  m.box(x,z,w,d,y,t,c,m.near?3:0,2.32,1.24,top);
}
function body(m,x,z,w,d,y,t,c,top=c){
  skin(m,x,z,w,d,y,t,c,top);
  if(y<0){
    m.rect(x,z,w,d,t);
    m.loft(x,z,w,d,t,t-.188);
  }else m.loft(x,z,w,d,t,y);
}
function deck(m,x,z,w,d,h){
  m.box(x,z,w,d,h-.31,h,ivory,0,1,1,pearl);
  m.loft(x,z,w,d,h,h-.31);
}
// A small service door under a grille. All rear elevations are estimates.
function roller(m,x,z,w,y,h){
  panel(m,x,z,w,y,y+h,white,15);
  for(const s of pair)m.box(x+s*w/2,z+.057,.115,.15,y,y+h+.11,slate);
  m.box(x,z+.088,w+.25,.231,y+h-.019,y+h+.17,tin);
}
function frame(m,x,z,w,a,b,cell=8){
  panel(m,x,z,w,a,b,white,cell);
  if(!m.near)return;
  for(const s of pair)m.box(x+s*w/2,z+.025,.081,.142,a,b,tin);
  for(const y of [a,b])m.box(x,z+.039,w+.16,.173,y-.062,y+.059,pearl);
}
function ribbon(m,x,z,w,y,t){
  panel(m,x,z,w,y,t,amber,3);
  if(!m.near)return;
  for(let j=0;j<5;j++){
    const h=y+(j+.5)*(t-y)/5;
    m.box(x,z+.092,w,.188,h-.16,h+.16,j===4?0xf29254:amber);
    panel(m,x,z+.202,w,h-.176,h-.129,coral);
  }
}
function crown(m,x,z,w){
  m.box(x,z+.128,w,.53,21.13,21.41,slate);
  m.box(x,z+.38,w,.83,21.41,21.69,tin);
  m.box(x,z+.44,w,.85,21.69,roof,ivory);
  light(m,x,z+.887,w,21.714,21.836);
  if(!m.near)return;
  light(m,x,z+.411,w,21.164,21.279,0xffb967);
  m.loft(x,z+.42,w,.89,roof,21.13);
}
function cladding(m,a,b,z,n){
  const w=b-a,x=(a+b)/2;
  ribbon(m,x,z+.018,w,7.48,9.61);
  panel(m,x,z+.039,w,14.44,15.16,amber,3);
  for(let i=0;i<n;i++)frame(m,a+w*(i+.5)/n,z+.067,w/n-.05,16.33,18.66);
  crown(m,x,z,w);
}
function frontage(m){
  // Upper block is set back from the brushed steel frame.
  body(m,-1.54,15.56,55.02,25.12,10.67,roof,pearl,ash);
  body(m,-1.54,2.89,55.02,1.18,-1.35,roof,pearl,ash);
  body(m,-27.35,15.66,3.4,24.92,-1.44,10.67,pearl);
  body(m,-23.51,26.45,4.28,3.34,-1.38,10.67,ivory);
  body(m,21.1,15.46,9.74,25.32,-1.35,10.67,pearl);
  // Recess below the fascia over the shopfronts.
  body(m,-15.19,27.61,12.3,1.02,5.44,10.67,pearl);
  cladding(m,-29.05,-9.05,28.12,5);
  cladding(m,16.25,25.97,28.12,3);
  for(const s of pair)m.frame(s<0?-29.05:25.97,15.32,-s*PI/2,()=>{
    cladding(m,-12.8,12.8,0,7);
    if(!m.near)return;
    for(let j=0;j<6;j++)frame(m,-10.4+j*4.16,.056,3.03,1.34,4.12,2);
  });
  for(const [x,w] of [[-25.22,7.55],[21.1,9.6]]){
    frame(m,x,28.216,w,.71,4.37,2);
    m.box(x,28.405,w+.069,.609,4.37,4.58,tin);
    light(m,x,28.721,w,4.411,4.502);
    if(m.near)for(let i=1;i<5;i++)m.box(x+w*(i/5-.5),28.279,.08,.128,.69,4.37,slate);
  }
  panel(m,-18.92,28.198,10.03,10.323,13.847,white,6);
  if(!m.near)return;
  for(const x of [-22.48,-15.39]){
    m.box(x,28.242,.251,.21,9.73,9.89,slate);
    m.beam([x,9.84,28.29],[x,9.87,28.51],.086,tin);
    m.box(x,28.53,.38,.13,9.809,9.92,tin);
  }
  for(let j=0;j<3;j++){
    const x=-18+j*16.4;
    m.box(x,15.9,9.8,6.8,roof-.1,roof+.47,slate);
    m.box(x,15.9,9.6,6.61,roof+.47,roof+.71,tin,0,1,1,blue);
    m.loft(x,15.9,9.8,6.8,roof+.71,roof-.3);
    for(let i=0;i<8;i++)m.box(x+(i-3.5)*1.179,15.9,.087,6.61,roof+.71,roof+.78,pearl);
  }
  for(const z of [6.46,23.78])for(let i=0;i<4;i++){
    const x=-24.82+13.38*i;
    m.box(x,z,3.61,1.524,roof,roof+1.1,tin);
    m.loft(x,z,3.61,1.52,roof+1.1,roof-.1);
    for(const s of pair)m.disc(x+s*.84,z,.541,roof+1.1,roof+1.154,slate,12);
  }
}


// The lower ends of the fins are orange, widening again above the eaves.
// Model a real void behind the curtain, open to both lower floors.
function court(m){
  const end=22.37,ridge=24.32;
  for(let i=0;i<5;i++){
    const a=left+i*pitch,b=a+pitch,x=(a+b)/2;
    panel(m,x,34.91,pitch,.11,end,white,1);
    m.face([a,end,34.91],[b,end,34.91],[b,ridge-.122,32.5],[a,ridge-.122,32.5],white,2);
    m.face([a,ridge-.122,32.5],[b,ridge-.122,32.5],[b,ridge-.122,27.31],[a,ridge-.122,27.31],white,2);
    m.rect(x,34.88,pitch,.2,end);
    for(let j=0;j<4;j++){
      const y=end+(j+.5)*(ridge-end)/4;
      m.loft(x,34.91-(j+.5)*.6025,pitch,.61,y,y-.67);
    }
    m.loft(x,29.898,pitch,5.2,ridge,ridge-.41);
    if(!m.near)continue;
    for(const [u,z] of [[a+.31,34.64],[b-.31,34.64]]){
      m.box(u,z,.157,.29,lobby,22.3,pearl);
      for(let k=0;k<5;k++){
        const h=.81+4.178*k;
        m.beam([u,h,34.61],[u,h+3.98,33.98],.092,tin);
        m.beam([u,h+3.98,34.61],[u,h,33.98],.092,tin);
      }
    }
    for(let j=0;j<4;j++){
      const u=a+pitch*(j+.5)/4;
      m.box(u,34.996,.03,.062,.148,22.37,tint(blue,1.3));
    }
    for(const z of [28.88,30.91,32.45])
      m.box(x,z,pitch,.11,ridge-.138,ridge-.054,pearl);
  }
  for(let i=0;i<=5;i++){
    const x=left+pitch*i;
    m.box(x,35.094,.277,.473,.069,end,pearl);
    light(m,x,35.345,.121,.752,end);
    m.beam([x,end-.041,35.097],[x,ridge-.121,32.58],.245,pearl);
    m.box(x,29.96,.3,5.43,ridge-.32,ridge,pearl);
    if(!m.near)continue;
    m.box(x,35.041,.539,.617,.084,.82,tin);
    m.face([x-.332,.115,35.404],[x+.332,.115,35.404],[x+.09,1.91,35.404],[x-.09,1.91,35.404],amber);
    for(const s of pair){
      const u=x+s*.194;
      m.face([u,.125,35.385],[u,.125,34.91],[u,1.85,34.91],[u,1.85,35.246],amber);
      m.box(x+s*.106,35.348,.04,.047,1.84,end,ash);
    }
    m.face([x-.061,end,35.345],[x+.061,end,35.345],[x+.061,ridge+.011,32.61],[x-.061,ridge+.011,32.61],white,7);
    // One contact covers the outer fin and both inward-facing braces.
    m.rect(x,34.67,.78,1.47,end);
  }
  for(const s of pair){
    const x=s<0?left:right;
    m.frame(x,31.52,-s*PI/2,()=>{
      for(const delta of pair)frame(m,delta*1.704,.004,3.405,.103,end,2);
      m.rect(0,0,6.9,.196,end);
      if(!m.near)return;
      for(let i=0;i<7;i++)m.box(-3.4+i*1.133,.07,.072,.11,.25,end,tin);
      for(let k=0;k<5;k++)m.box(0,.091,6.79,.131,.55+k*4.322,.764+k*4.322,pearl);
      for(const u of [-3.414,3.411])light(m,u,.195,.094,.59,end);
      m.box(-s*3.42,.081,.32,.219,.39,end,tin);
    });
    const p=(z,h)=>[x,h,z];
    m.face(p(27.31,end),p(34.91,end),p(32.5,ridge-.122),p(27.31,ridge-.122),white,2);
    m.beam(p(34.93,end),p(32.52,ridge-.09),.267,pearl);
  }
  m.box(3.6,31.501,25.41,6.932,-.62,lobby,pearl);
  m.tread(3.6,31.501,25.41,6.932,lobby);
  m.box(3.6,35.134,25.72,.411,-.61,.426,ivory);
  m.rect(3.6,35.1,25.72,.418,.427);
  for(let i=1;i<18;i++){
    const h=.54+1.253*i;
    m.box(3.6,34.922,25.239,.084,h,h+.036,tin);
  }
  if(!m.near)return;
  for(let j=1;j<4;j++){
    const h=lobby+j*5.16;
    m.box(3.6,28.4,25.3,.683,h-.35,h-.04,pearl);
    for(let i=0;i<=5;i++){
      const x=left+i*pitch;
      m.box(x,31.63,.154,6.29,h-.19,h+.01,ivory);
    }
    m.box(3.6,34.18,25.51,.264,h-.17,h+.02,ivory);
  }
}


// Stepped warehouse behind the retail wing. Keep the narrow service lane
// to the west clear of trim, loading docks and parked vehicles.
function service(m){
  const blocks=[
    [-20.11,-23.81,23.74,55.18,15.87],[-16.48,-60.17,27.02,17.64,12.18],
    [-23.33,-70.89,10.52,3.94,10.49],[-3.74,-2.56,9.89,11,14.49],
    [13.86,4.47,26.17,2.01,13.81],[26.27,7.82,1.77,6,13.48]
  ];
  for(const [x,z,w,d,h] of blocks){
    body(m,x,z,w,d,-2.14,h,0xd4d3ce,0x939591);
    m.box(x,z,w+.19,d+.26,h-.36,h-.119,pearl);
    if(!m.near)continue;
    m.box(x,z,w-.42,d-.58,h,h+.095,tin);
    for(const s of pair){
      m.frame(x+s*w/2,z,-s*PI/2,()=>{
        if(d>15)for(const h of [3.11,7.37])
          patch(m,0,.043,d-.49,h,h+1.38,white,8,d/4.3,1);
        if(d>42)patch(m,0,.043,d-.49,11.48,12.85,white,8,14,1);
        if(d>7)m.box(0,.081,d,.157,1.888,2.176,amber);
      });
    }
    if(d>15)for(const u of [-6.81,0,6.81]){
      m.box(x+u,z,4.16,2.13,h+.082,h+.62,ash);
      m.loft(x+u,z,4.16,2.13,h+.62,h-.17);
    }
  }
  if(!m.near)return;
  for(const z of [-48.31,-7.08]){
    body(m,-32.53,z,1.23,3.78,-1.64,16.83,pearl,tin);
    for(let j=0;j<6;j++)m.box(-33.24,z,.25,3.14,j*2.44+.4,j*2.44+1.23,blue);
  }
  m.frame(-16.5,-68.99,PI,()=>{
    for(let i=-1;i<=1;i++)roller(m,i*7,.068,5.7,-1.07,3.92);
    patch(m,0,.043,24.82,6.2,8.04,white,8,7,1);
  });
  m.frame(-1.89,2.27,PI,()=>{
    for(const x of [-18,-10,0,8,16,24])frame(m,x,.12,5.32,16.3,18.61);
    for(let i=-1;i<=2;i++){
      const x=-16.1+i*3.61;
      if(i>=0)roller(m,x,.032,3.27,-.16,3.75);
    }
    m.box(0,.14,54.45,.34,19.72,19.98,tin);
  });
}

// The side wing has an orange stripe, a dark ribbon of glazing and
// a long open recess between black piers. Hidden walls are interpretive.
function annex(m){
  const x=36.53,z=35.22,w=20.63,d=48.04;
  body(m,x,z,w,d,4.31,12.15,pearl,ash);
  body(m,42.27,z,9.15,d,-1.42,4.31,ivory);
  body(m,31.81,17.34,11.36,12.23,-1.18,4.31,tin);
  body(m,31.81,57.34,11.34,3.7,-1.11,4.31,pearl);
  m.box(x,z,w+.39,d+.46,11.72,12.07,tin);
  m.frame(x,z,0,()=>{
    for(const [u,v,a,width,bays] of [[-w/2,0,PI/2,d,10],[w/2,0,-PI/2,d,10],[0,d/2,0,w,4],[0,-d/2,PI,w,4]]){
      m.frame(u,v,a,()=>{
        panel(m,0,.021,width,8.73,9.45,amber,3);
        for(let j=0;j<bays;j++)frame(m,width*((j+.5)/bays-.5),.062,width/bays-.147,6.24,8.62,8);
        if(!m.near)return;
        m.box(0,.169,width,.346,6.11,6.22,tin);
        m.box(0,.133,width,.303,10.93,11.32,pearl);
        light(m,0,.247,width,11.722,11.827);
      });
    }
  });
  for(let i=0;i<=5;i++){
    const b=23.74+6.24*i;
    m.box(26.88,b,.79,.81,-.87,4.31,0x3b4248);
    m.rect(26.88,b,.82,.84,4.31);
    if(m.near){
      m.box(26.88,b,.91,.97,3.864,4.344,slate);
      m.box(26.88,b,.918,.92,-.64,.57,tin);
    }
  }
  if(!m.near)return;
  m.frame(37.65,39.47,PI/2,()=>{
    for(let i=-2;i<=2;i++){
      roller(m,i*6.19,.015,5.27,.12,3.315);
      light(m,i*6.19,.21,2.01,3.77,3.88);
    }
  });
  for(let j=0;j<=5;j++){
    const b=23.74+6.24*j;
    m.box(32,b,10.72,.326,3.9,4.295,slate);
    for(const x of [29.4,34.56]){
      m.box(x,b,2.37,.28,4.163,4.307,tin);
      m.face([x-1.07,4.147,b-.106],[x+1.07,4.147,b-.106],
        [x+1.07,4.147,b+.106],[x-1.07,4.147,b+.106],white,7);
    }
  }
  for(let j=0;j<5;j++)frame(m,28.59+j*4.013,59.302,3.68,.931,3.558,2);
  for(let i=-1;i<=1;i++){
    const b=35.2+13.42*i;
    m.box(40,b,4.66,5.63,12,12.85,tin,0,1,1,iron);
    m.loft(40,b,4.66,5.63,12.85,11.72);
    for(let j=0;j<10;j++)m.box(40,b+(j-4.5)*.529,4.63,.127,12.85,12.94,pearl);
  }
}


// Three clipped evergreens in each planted island. Their tapered crowns
// have a darker core and overlapping tips instead of a single flat disc.
function cypress(m,x,z,k){
  const h=2.18+.36*sin(k*2.14),r=.743+.053*cos(k*2.86);
  m.disc(x,z,.081,.213,.799,caramel,7);
  m.ring(x,z,r*.76,r*.69,.422,r,r*.871,.946,0x335029,10,null);
  m.ring(x,z,r,r*.866,.941,.092,.091,h+.531,0x49632e,10,leaf);
  for(let j=0;j<4;j++)for(let u=0;u<9;u++){
    const a=(u+.44*j)*TAU/9,b=r*(.754-.153*j);
    const y=.419+j*.411+.172*Math.abs(cos(5*a+k)),s=.33-.045*j;
    const cx=x+b*sin(a),cz=z+b*cos(a)*.836,t=sin(7*a+j*7.17+k);
    const c=[0x3e6028,0x4f6d31,0x657530,0x59732e][(k+u+j*7)%4];
    m.ring(cx,cz,s,s*.834,y,.047,.043,y+.681+.117*t,c,5,c,a);
  }
  m.rect(x,z,1.37,1.248,h+.394);
}

// Steps run along the recessed branch of the L. The centre pair of
// doors stands open, with three shallow risers and a level threshold.
function entry(m){
  const x=-15.18,z=27.25;
  m.box(-1.1,34.12,56.01,13.92,-.67,.039,0xb8b3a9);
  m.tread(-1.1,34.12,56.01,13.92,.039);
  stairs(m,x,z,12.16,4.12,3,.451,.177,.039);
  m.box(-25.25,30.31,7.54,5.61,-.97,.157,0xcfc8b7);
  m.tread(-25.25,30.31,7.54,5.61,.157);
  m.box(x,29.276,11.98,3.99,4.56,4.88,blue,0,1,1,tin);
  m.loft(x,29.276,11.98,3.99,4.88,4.56);
  light(m,x,31.292,11.99,4.573,4.857,0x5dd2b7);
  for(const s of pair){
    const u=x+s*4.105;
    m.box(u,z,3.94,.254,lobby,4.56,0x203e48);
    m.rect(u,z,3.94,.27,4.56,lobby-.23);
    frame(m,u,z+.153,3.92,lobby+.065,3.86,4);
    m.box(x+s*6.038,29.437,.26,4.98,-.66,.813,pearl);
    m.rect(x+s*6.038,29.437,.269,4.98,.82);
    if(!m.near)continue;
    const a=x+2.081*s;
    m.box(a,z,.163,.41,lobby,4.56,slate);
    m.box(a+s*.071,28.13,.122,1.75,lobby+.041,3.39,slate);
    m.rect(a+s*.071,28.13,.182,1.751,3.39,lobby-.11);
    m.frame(a+s*.071,28.13,s*PI/2,()=>{
      frame(m,0,.074,1.73,lobby+.14,3.27,2);
      light(m,0,.081,1.734,1.388,1.483,0xc78858);
      m.box(s*.45,.159,.048,.093,1.417,2.153,brass);
    });
    for(const dx of [-.76,.79])m.box(u+dx,z+.208,.088,.156,lobby,4.15,pearl);
    for(const y of [.717,1.43,3.089,3.766])m.box(u,z+.233,3.81,.129,y,y+.085,tin);
    sconce(m,x+5.61*s,z+.309,2.41);
    for(let j=0;j<3;j++){
      const b=31.62+j*.445,h=.39-j*.177;
      m.box(x+6.009*s,b,.311,.505,-.3,h+.222,pearl);
    }
  }
  m.box(x,z,12.24,.32,3.794,4.56,blue);
  m.loft(x,z,12.24,.32,4.56,3.79);
  if(!m.near)return;
  light(m,x,z+.179,3.46,4.032,4.161,0xffedcb);
  for(const u of [x-4.48,x-2.21,x,x+2.21,x+4.48]){
    m.box(u,29.301,.086,4.14,4.55,4.942,tin);
    m.face([u-.075,4.514,28.3],[u+.075,4.514,28.3],[u+.075,4.514,30.29],[u-.075,4.514,30.29],white,7);
  }
  for(const [a,b] of [[-29.17,-14.32],[1.83,20.61]]){
    const w=b-a;
    strip(m,(a+b)/2,52.27,w,6.13,.174,leaf);
    m.rect((a+b)/2,52.27,w,6.13,.19);
    for(const s of pair)m.box((a+b)/2,52.27+s*3.108,w+.23,.178,-.231,.254,ivory);
    for(const u of [a-.087,b+.087])m.box(u,52.27,.189,6.37,-.264,.241,pearl);
    for(let i=0;i<3;i++){
      const u=a+w*(i+.5)/3;
      cypress(m,u,52.27,i+(a<0?3:7));
    }
  }
  for(let j=0;j<2;j++){
    const b=37.64+j*1.994;
    m.box(-1.073,b,55.911,.167,.039,.047,0xe3e0ce);
  }
  for(const x of [-20.4,-15.18,-9.79,3.65,18.98])
    m.box(x,37.41,.14,7.11,.049,.056,pearl);
}


// Both escalators are stationary. Thirty tread contacts per lane let a
// traveller climb one way and descend the other without a teleport.
function escalators(m){
  const axis=-15.18,w=2.56,z=9.08,run=.381,n=30,rise=(gallery-lobby)/n;
  const foot=z+n*run;
  for(const s of pair){
    const x=axis+s*w/2;
    for(let j=0;j<n;j++){
      const a=z+(j+.5)*run,h=gallery-j*rise;
      m.box(x,a,2.34,run,lobby-.09,h,slate,0,1,1,ash);
      m.tread(x,a,2.35,run,h);
      const b=a+run/2;
      panel(m,x,b+.018,2.27,h-.151,h-.017,white,15);
      m.box(x,b-.015,2.3,.054,h-.038,h+.004,0xd3a35e);
    }
    for(const a of [foot+.348,z-.361]){
      const h=a>z?lobby:gallery;
      m.box(x,a,2.31,.663,h-.069,h+.018,tin);
      for(const d of pair)m.box(x+d*1.066,a,.036,.663,h+.017,h+.04,iron);
    }
  }
  for(let i=-1;i<=1;i++){
    const x=axis+i*w;
    for(const s of pair){
      const u=x+s*.127;
      m.face([u,lobby,z],[u,lobby+.067,foot],[u,lobby+.313,foot],[u,gallery+.276,z],slate);
      m.face([u,gallery+.232,z],[u,lobby+.284,foot],[u,lobby+.973,foot],[u,gallery+.969,z],0x6e9d9c);
      m.beam([u,gallery+.197,z],[u,lobby+.212,foot],.137,tin);
      m.beam([u,gallery+.953,z],[u,lobby+.953,foot],.062,pearl);
      for(let j=0;j<12;j++){
        const a=z+(j+.5)*(foot-z)/12,h=gallery-(j+.5)*(gallery-lobby)/12;
        m.beam([u,h+.274,a],[u,h+.943,a],.033,tin);
      }
    }
    m.beam([x,gallery+1.042,z],[x,lobby+1.042,foot],.23,iron,8);
    for(const s of pair){
      const a=s>0?foot:z,h=s>0?lobby:gallery;
      m.box(x,a+s*.237,.242,.471,h-.149,h+.973,tin);
      m.beam([x,h+1.042,a],[x,h+1.042,a+s*.46],.23,iron,8);
      for(let j=0;j<6;j++){
        const tip=k=>[x,h+.599+.441*cos(k*PI/6),a+s*(.46+.431*sin(k*PI/6))];
        m.beam(tip(j),tip(j+1),.193,iron,7);
      }
      m.box(x,a+s*.469,.254,.735,h-.137,h+.294,slate);
      m.rect(x,a+s*.369,.265,.903,h+1.072,h-.22);
    }
    for(let j=0;j<10;j++){
      const a=z+(j+.5)*(foot-z)/10,h=gallery-(j+.5)*(gallery-lobby)/10;
      m.rect(x,a,.286,(foot-z)/10,h+1.39,lobby-.121);
    }
  }
  m.box(axis,21.353,4.848,.273,4.133,4.903,blue);
  m.loft(axis,21.353,4.848,.29,4.903,4.13);
  panel(m,axis,21.512,4.734,4.193,4.862,white,10);
  for(const s of pair)m.box(axis+s*1.8,21.362,.066,.074,4.87,5.59,tin);
}

function landing(m){
  const between=(a,b,z,t)=>deck(m,(a+b)/2,(z+t)/2,b-a,t-z,gallery);
  between(-25.67,16.233,3.42,9.08);
  between(-25.67,-17.74,9.08,21.84);
  between(-12.62,16.233,9.08,21.84);
  between(-25.67,16.233,21.84,27.1);
  // The rail facing the atrium stops between the two structural ends.
  rail(m,3.607,27.021,25.1,gallery);
  // The inclined handrail drops with the steps. Protect both level
  // gallery edges while leaving the aisle beneath them open.
  rail(m,-15.18,21.96,5.52,gallery);
  for(const x of [-17.94,-12.42])
    m.frame(x,15.5,PI/2,()=>rail(m,0,0,12.78,gallery));
  for(let i=-2;i<=2;i++){
    const x=3.6+pitch*i;
    panel(m,x,27.134,pitch-.104,gallery-.28,gallery-.109,white,7);
  }
  escalators(m);
  for(let j=0;j<5;j++){
    const h=lobby+(j+.5)*.931;
    for(const s of pair)m.box(-15.18+s*2.73,9.34,.114,.069,h,h+.49,0x717878);
  }
  for(const x of [-23.08,-7.54,.12,7.78,14.96]){
    for(const z of [7.1,15.08,23.1]){
      m.box(x,z,3.07,.22,gallery-.448,gallery-.291,tin);
      for(const h of [gallery-.46,10.524]){
        m.face([x-1.46,h,z-.104],[x+1.46,h,z-.104],[x+1.46,h,z+.104],[x-1.46,h,z+.104],white,7);
      }
    }
  }
}


// The rows of lights are recessed between pale ribs. Keep signatures and
// hanging lamps on the same emissive surface as the window strips.
function interiorFinish(m){
  const tile=(x,u,z,v,h)=>{
    m.wall([x,h,v],[u,h,v],[x,h,z],[u,h,z],0xd3cbbc,5,
      (u-x)/1.04,(v-z)/1.04);
  };
  tile(-25.551,16.23,3.561,27.078,lobby+.023);
  tile(-8.997,16.11,27.078,34.69,lobby+.023);
  tile(-25.53,16.16,3.484,9.08,gallery+.029);
  tile(-25.53,-17.74,9.08,21.86,gallery+.029);
  tile(-12.62,16.16,9.08,21.86,gallery+.029);
  tile(-25.53,16.16,21.86,27.02,gallery+.029);
  for(const y of [lobby+.046,gallery+.044]){
    for(const x of [-23.93,-19.949,-9.96,-7.95,13.98,15.23])
      m.box(x,15.287,.129,22.32,y-.017,y,0x9b8265);
    for(const z of [5.146,5.482,23.557,26.434])
      m.box(-4.519,z,41.829,.139,y-.021,y,0x8a7254);
  }
  for(const h of [gallery-.49,10.48]){
    for(const [a,b] of [[-25,-18.3],[-12,16.23]]){
      const n=Math.ceil((b-a)/2.43);
      for(let j=0;j<n;j++){
        const x=a+(j+.5)*(b-a)/n;
        m.box(x,15.224,.157,22.17,h-.083,h+.17,0xc4c4bb);
        m.face([x-.076,h-.097,4.298],[x+.076,h-.097,4.298],
          [x+.076,h-.097,26.227],[x-.076,h-.097,26.227],white,7);
      }
    }
    for(const z of [4.57,8.031,22.79,25.406]){
      m.box(-4.55,z,41.587,.156,h-.033,h+.099,0xb7a78a);
      light(m,-4.55,z+.092,41.568,h-.028,h+.043,0xffedbd);
    }
  }
}


// A household appliance on a counter. Controls, drum, rear cooling slots
// and cord remain visible when the player circles the display.
function machine(m,x,z){
  const y=gallery+.841;
  m.box(x,z,1.032,.89,y,y+1.136,pearl);
  m.box(x,z,1.081,.973,y+1.122,y+1.18,tin,0,1,1,ivory);
  m.box(x,z+.442,.997,.088,y+.91,y+1.096,slate);
  m.box(x-.088,z+.497,.283,.032,y+.952,y+1.081,dark);
  light(m,x-.088,z+.53,.119,y+.979,y+1.023,0x5bc1c9);
  m.frame(x,z+.445,0,()=>{
    roundel(m,0,.057,y+.47,.397,.067,slate,0,16);
    roundel(m,0,.101,y+.47,.328,.05,tin,0,16);
    roundel(m,0,.135,y+.47,.291,.036,blue,0,16);
    roundel(m,-.081,.167,y+.481,.147,.04,tint(blue,1.39),0,10);
    for(const u of [.153,.36])roundel(m,u,.087,y+.998,.063,.043,ivory,0,8);
    m.box(.285,.161,.132,.104,y+.395,y+.573,ivory);
    m.box(-.364,.062,.183,.033,y+.974,y+1.074,tin);
  });
  m.box(x,z-.474,.854,.038,y+.114,y+1.037,tin);
  m.box(x,z-.505,.581,.037,y+.396,y+.893,slate);
  for(let i=0;i<5;i++)m.box(x,z-.539,.531,.047,y+.43+i*.09,y+.469+i*.09,ash);
  for(const s of pair){
    m.box(x+.529*s,z,.067,.458,y+.918,y+1.008,slate);
    for(const dz of pair)m.box(x+s*.395,z+dz*.345,.128,.16,y-.01,y+.052,dark);
  }
  for(let i=0;i<9;i++){
    const tip=k=>[x-.318+.042*sin(k*.681),y+.625+.048*k,z-.542-.051*cos(k*.681)];
    m.beam(tip(i),tip(i+1),.037,dark);
  }
}

// Jackets hang on rails at the far wall. Hangers and sleeves stay inside
// the case footprint. Fabric colours are estimates.
function outfits(m){
  const y=gallery;
  for(let k=0;k<3;k++){
    const z=9.49+k*5.58;
    m.frame(-24.538,z,-PI/2,()=>{
      m.box(0,0,4.697,1.54,y,y+.198,caramel);
      m.rect(0,0,4.737,1.683,y+2.361,y-.148);
      for(const s of pair)m.box(s*2.28,0,.106,.134,y+.167,y+2.307,brass);
      m.box(0,0,4.66,.114,y+2.199,y+2.305,brass);
      for(let j=0;j<6;j++){
        const x=(j-2.5)*.713,h=y+1.96;
        const c=[0x615a57,0x257879,0x866566,0xb58142,0x254062,0xa54e3e,0x465058,0x897871][(j+k*3)%8];
        m.box(x,0,.047,.077,h-.316,h+.267,tin);
        m.box(x,0,.417,.179,h-1.072,h-.089,c);
        for(const s of pair){
          m.beam([x,h,.006],[x+s*.294,h-.178,.006],.055,ivory);
          m.beam([x+s*.184,h-.169,0],[x+s*.277,h-.794,.013],.121,tint(c,.876));
          m.face([x,h-.412,.109],[x+s*.15,h-.186,.109],[x+s*.066,h-.061,.109],[x,h-.109,.109],ivory);
        }
        m.box(x,.119,.027,.022,h-1.068,h-.395,tint(c,.595));
      }
      m.box(0,-.045,4.76,.49,y+2.304,y+2.642,caramel);
      panel(m,0,.219,2.03,y+2.342,y+2.599,white,11);
    });
  }
}


// The photographs show hanging foliage above red collars at the foot of
// the escalators. Set the letters on four tangent faces for either view.
function planter(m,x,z,turn){
  m.disc(x,z,.501,lobby,5.43,pearl,20);
  m.disc(x,z,.534,lobby,lobby+.249,tin,20);
  m.rect(x,z,1.009,1.009,5.47);
  m.ring(x,z,.51,.51,3.32,.941,.941,3.73,slate,20);
  m.ring(x,z,.942,.942,3.72,1.076,1.076,4.354,wine,20);
  for(const y of [3.715,4.29])m.disc(x,z,y<4?.98:1.089,y,y+.064,pearl,20);
  m.disc(x,z,1.028,4.355,4.461,dark,20);
  for(let j=0;j<4;j++){
    m.frame(x,z,j*PI/2,()=>panel(m,0,1.042,1.347,3.79,4.224,white,9));
  }
  for(let k=0;k<38;k++){
    const a=turn+k*2.4,r=.995+.198*cos(k*2.53);
    m.frame(x,z,a,()=>{
      const b=4.64+.17*cos(k*.27),c=[0x56732d,0x9aa746,0x628c31,0x3c6521][k%4];
      m.face([-.069,4.32,.734],[.07,4.32,.734],[.19,b,r],[-.17,b,r],c);
      m.tri([-.17,b,r],[.19,b,r],[.011,4.188+.3*sin(k*.44),r+.12],tint(c,1.19));
      if(k%3===0)m.disc(0,r,.063,b-.077,b+.07,k%2?wine:ivory,5);
    });
  }
}

function produce(m,x,z,h,kind){
  const table=kind%2?0xdba951:caramel;
  m.box(x,z,3.78,1.46,h,h+.67,table);
  m.rect(x,z,3.84,1.53,h+1.07,h-.176);
  m.box(x,z,3.84,1.53,h+.61,h+.776,ivory);
  for(let j=-1;j<=1;j++){
    const a=x+j*1.235,c=[0xcb462c,0x7e9a42,0xe8bc5e,0xe5882f,0x983951][(j+1+kind)%5];
    m.box(a,z,1.17,1.39,h+.768,h+.9,table,0,1,1,leaf);
    for(let l=0;l<6;l++)for(let b=0;b<4;b++){
      const u=a+(b-1.5)*.247,v=z+(l-2.5)*.207,y=h+.921+.033*cos(b+l+kind);
      m.ring(u,v,.103,.095,y-.037,.071,.06,y+.109,tint(c,.96+.079*sin(b*5+l*3)),5);
    }
    m.box(a,z+.659,.399,.069,h+.986,h+1.144,ivory);
    panel(m,a,z+.71,.327,h+1.022,h+1.068,coral);
  }
}

function department(m){
  for(const s of pair)planter(m,-15.18+s*4.52,23.125,s*1.81);
  for(const x of [-6.44,3.61,13.66]){
    m.disc(x,21.109,.395,lobby,10.67,pearl,16);
    m.rect(x,21.109,.813,.813,10.69);
    for(const h of [lobby,gallery]){
      m.disc(x,21.109,.424,h,h+.218,tin,16);
      m.ring(x,21.109,.397,.397,h+4.498,.643,.643,h+4.792,brass,16);
    }
  }
  // Food displays on the ground floor. Boxes and tins on the back wall
  // share three hand-drawn cells with the display windows.
  for(let i=0;i<5;i++){
    const x=-21.74+8.19*i;
    frame(m,x,3.549,7.61,lobby+.21,4.46,i%2?13:4);
    m.box(x,3.806,7.74,.62,lobby,1.116,caramel);
    m.rect(x,3.805,7.74,.68,4.49);
  }
  for(let j=0;j<3;j++){
    const x=-4.461+j*7.842;
    produce(m,x,17.4,lobby,j);
    for(const z of [9.24,12.71]){
      m.box(x,z,4.6,.873,lobby,lobby+1.87,ivory);
      m.rect(x,z,4.66,.937,lobby+1.911,lobby-.23);
      for(const s of pair)m.frame(x,z,s>0?0:PI,()=>{
        panel(m,0,.461,4.44,lobby+.196,lobby+1.794,white,z>11?4:13);
      });
      m.box(x,z,4.67,.98,lobby+1.828,lobby+1.94,amber);
    }
  }
  for(let j=0;j<4;j++){
    const x=-5.94+5.87*j;
    const z=32.06;
    m.box(x,z,2.82,.854,lobby,lobby+.35,ivory);
    m.rect(x,z,2.91,.921,2.119,lobby-.11);
    for(let i=0;i<4;i++){
      const u=x+(i-1.5)*.616;
      m.ring(u,z,.214,.211,lobby+.348,.298,.29,lobby+.897,caramel,8);
      for(let k=0;k<3;k++)
        m.ring(u,z,.256-k*.037,.249-k*.033,lobby+.79+k*.238,.19,.152,lobby+1.24+k*.181,k%2?0x729045:leaf,8);
    }
  }
  // A freestanding directory beside the glass. This diagram refers to
  // the playable space only. A panorama of mountains fills the TV wall.
  for(const [x,z,a] of [[-21.85,22.35,-1.1],[14.632,28.9,2.6]]){
    m.frame(x,z,a,()=>{
      m.box(0,0,1.044,.166,lobby,lobby+2.334,amber);
      m.rect(0,0,1.14,.426,lobby+2.35,lobby-.1);
      panel(m,0,.102,.985,lobby+.046,lobby+2.286,white,14);
      m.box(0,0,1.12,.429,lobby,lobby+.129,tin);
    });
  }
  for(const x of [-22.85,-19.52,-9.652,-6.32,-2.988,.344,3.676,7.008,10.34,13.672]){
    m.box(x,3.738,3.25,.39,gallery,gallery+3.88,dark);
    m.rect(x,3.98,3.26,.9,gallery+3.88,gallery-.091);
    for(let i=0;i<2;i++){
      const h=gallery+.311+i*1.768;
      m.box(x,3.998,3.142,.236,h,h+1.741,iron);
      panel(m,x,4.137,3.042,h+.058,h+1.698,white,12);
      m.box(x,4.108,3.26,.641,h-.11,h-.025,pearl);
    }
  }
  for(let i=0;i<2;i++)for(let k=0;k<3;k++){
    const x=-4.42+k*7.48,z=11.12+i*5.36;
    m.box(x,z,4.048,1.524,gallery,gallery+.776,pearl);
    m.box(x,z,4.137,1.631,gallery+.721,gallery+.844,brass);
    m.rect(x,z,4.127,1.629,gallery+2.031,gallery-.192);
    for(const s of pair){
      const u=x+s*1.11;
      if((k+i)%2===0){
        m.disc(u,z,.328,gallery+.841,gallery+.923,iron,12);
        m.box(u,z,.17,.157,gallery+.918,gallery+1.28,tin);
        m.box(u,z,1.739,.173,gallery+1.098,gallery+2.04,iron);
        panel(m,u,z+.107,1.677,gallery+1.141,gallery+2.001,white,12);
      }else{
        machine(m,u,z);
      }
    }
  }
}

export function daesongStore(m){
  service(m);
  annex(m);
  frontage(m);
  court(m);
  entry(m);
  m.box(-4.71,15.802,41.92,24.683,-.982,lobby,pearl);
  m.tread(-4.71,15.802,41.92,24.683,lobby);
  if(!m.near)return;
  landing(m);
  department(m);
  interiorFinish(m);
  outfits(m);
}
