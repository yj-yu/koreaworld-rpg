// Rajin town centre. Local metres. The main Namsan facade faces +Z.
import { PI, TAU, cos, sin, tint } from './model-kit.mjs';
import { edge, pair, panel, white } from './sport-kit.mjs';

const sand=0xdec399,plaster=0xeadbc3,ivory=0xf5eedc,granite=0x9e9890,marble=0xcfbfa8;
const ink=0x303533,iron=0x495861,ocean=0x426879,stainless=0xb5babc,brass=0xbb9055;
const gold=0xe0b768,walnut=0x6e422f,elm=0xad8054,beech=0xd0a975,wine=0x9b3f32;
const pine=0x255445,spruce=0x48725a,leaf=0x77934f;
// Walkers probe 50 cm above their feet. Use the whole fixture for contact,
// including its mattress, cushion or panel, while keeping the drawn plinth.
function block(m,x,z,w,d,y,t,c,cap=c,contactTop=t){
  m.box(x,z,w,d,y,t,c,0,1,1,cap);
  m.rect(x,z,w,d,contactTop,y);
}
function span(m,x,z,w,d,y,t,c,cap=c){
  m.box(x,z,w,d,y,t,c,0,1,1,cap);
  m.loft(x,z,w,d,t,y);
}
function floor(m,x,z,w,d,h,c=marble){
  m.box(x,z,w,d,-2.46,h,granite,0,1,1,c);
  m.tread(x,z,w,d,h);
}
function walkUp(m,x,z,w,n,d,c=marble){
  for(let j=1;j<n;j++){
    const h=(n-j)*.15,b=z+(j-.5)*d;
    floor(m,x,b,w,d,h,c);
    if(m.near)m.box(x,b+d*.36,w-.04,.053,h,h+.011,ivory);
  }
}
function light(m,x,z,w,d,y,t,i=0){
  const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,v=(i+.5)/3;
  const base=[[a,y,l],[b,y,l],[b,y,r],[a,y,r]];
  const uv=[[.1,v-.05],[.9,v-.05],[.9,v+.05],[.1,v+.05]];
  m.face(...base,white,4,uv);
  for(let j=0;j<4;j++){
    const p=base[j],q=base[(j+1)%4];
    m.face(q,p,[p[0],t,p[2]],[q[0],t,q[2]],white,4,uv);
  }
}
function sign(m,x,z,w,y,t,cell,c=brass){
  m.box(x,z,w,.16,y,t,c);
  panel(m,x,z+.1,w-.083,y+.045,t-.045,white,cell);
}
function framed(m,x,z,w,y,h,cell=1,frame=ivory){
  panel(m,x,z,w,y,y+h,white,cell);
  if(!m.near)return;
  for(const s of pair)m.box(x+s*w/2,z,.12,.17,y-.11,y+h+.1,frame);
  m.box(x,z+.02,.076,.064,y,y+h,frame);
  m.box(x,z+.04,w,.09,y+h*.73,y+h*.73+.064,frame);
  m.box(x,z+.042,w+.25,.2,y+h,y+h+.1,frame);
  m.box(x,z+.047,w+.33,.34,y-.12,y,frame);
}
function glassDoors(m,x,z,y,w,h,c=brass){
  const top=y+h;
  for(const s of pair){
    const u=x+s*w/2;
    m.box(u,z,.19,.34,y,top,c);
    m.frame(u-s*.16,z-.594,.096*s,()=>{
      m.box(0,0,.07,1.12,y,top-.47,0x62909a);
      m.rect(0,0,.151,1.2,top-.38,y);
      if(!m.near)return;
      for(const a of [-.55,.55])m.box(0,a,.139,.083,y,top-.38,c);
      for(const a of [y+.11,y+.93,top-.49])m.box(0,0,.151,1.2,a-.084,a+.084,c);
      m.box(-s*.142,-.39,.074,.091,y+.77,y+1.33,gold);
    });
  }
  m.box(x,z,w,.25,top-.4,top,c);
  if(m.near)light(m,x,z+.138,w-.25,.06,top-.342,top-.079);
}

function potted(m,x,z,y,s=1){
  m.ring(x,z,.14*s,.14*s,y,.245*s,.245*s,y+.4*s,0x37302c,9);
  for(let j=0;j<9;j++){
    const a=TAU*j/9,dx=cos(a)*s,dz=sin(a)*s;
    const stem=[x,y+.37*s,z],c=y+(.74+j%3*.11)*s;
    const l=[x+.187*dx-.061*dz,c,z+.187*dz+.061*dx];
    const r=[x+.187*dx+.061*dz,c,z+.187*dz-.061*dx];
    const tip=[x+.47*dx,c+s*(j%2?.28:-.087),z+.47*dz];
    m.tri(stem,l,r,j%2?pine:spruce);
    m.tri(l,tip,r,j%2?leaf:spruce);
  }
}
function pendant(m,x,z,t,h){
  const y=t-h;
  m.box(x,z,.039,.039,y,t,walnut);
  m.ring(x,z,.298,.298,y,.11,.11,y+.345,wine,12);
  light(m,x,z,.412,.412,y-.096,y+.02);
  for(let i=0;i<10;i++){
    const a=TAU*i/10;
    m.beam([x+.318*cos(a),y,z+.318*sin(a)],[x+.126*cos(a),y+.349,z+.126*sin(a)],.036,gold);
  }
}
function chair(m,x,z,y,r=0){
  m.frame(x,z,r,()=>{
    if(!m.near){
      m.box(0,0,.512,.522,y,y+.51,walnut,0,1,1,wine);
      m.box(0,-.191,.51,.123,y+.49,y+.964,elm);
      return;
    }
    for(const dx of pair)for(const dz of pair)
      m.box(dx*.203,dz*.2,.067,.067,y,y+(dz<0?.976:.442),walnut);
    m.box(0,0,.51,.526,y+.42,y+.53,wine);
    m.box(0,-.214,.51,.078,y+.69,y+.934,elm);
    m.rect(0,0,.52,.55,y+.96,y);
  });
}
function setting(m,x,z,y){
  m.disc(x,z,.172,y,y+.035,ivory,12);
  m.ring(x,z,.072,.072,y+.035,.097,.097,y+.176,ivory,10,walnut);
  m.box(x+.116,z,.074,.06,y+.098,y+.154,ivory);
}
function service(m,x,z,y,w,c){
  block(m,x,z,w,.86,y,y+1.02,c);
  m.box(x,z,w+.176,1.03,y+.993,y+1.095,walnut,0,1,1,beech);
  m.box(x,z+.436,w,.062,y+.107,y+.16,brass);
  for(const u of pair)m.box(x+w*.47*u,z+.453,.1,.082,y+.098,y+1.01,walnut);
}
function deskLamp(m,x,z,y){
  m.disc(x,z,.152,y,y+.071,brass,10);
  m.disc(x,z,.04,y,y+.5,brass,8);
  m.ring(x,z,.262,.262,y+.421,.159,.159,y+.684,ivory,12);
  light(m,x,z,.31,.31,y+.383,y+.456);
}
function fir(m,x,z,h){
  m.disc(x,z,.178,-1.2,h*.55,walnut,7);
  m.rect(x,z,.46,.46,h*.55);
  for(let j=0;j<4;j++){
    const r=h*(.226-.039*j);
    m.ring(x,z,r,r,h*(.142+j*.176),.008,.008,h*(.583+j*.14),j%2?spruce:pine,m.near?10:6);
  }
}

const lobby=1.05,up=5.1,roof=9.36,door=14.41;
function hotelSide(m){
  // The second wing turns back towards the side lane, following the survey outline.
  const outline=[[-7.42,10.21],[-15.68,9.78],[-29.04,-20.10],[-16.15,-25.87],[-4.41,-1.36],[-7.42,-1.36]];
  for(let i=0;i<4;i++){
    const a=outline[i],b=outline[i+1];
    edge(m,b,a,w=>{
      m.box(0,-.057,w,.15,-2.41,roof,sand);
      m.box(0,0,w,.274,.12,1.02,granite);
      m.box(0,0,w,.363,8.96,9.36,ivory);
      m.box(0,0,w,.243,4.75,4.95,plaster);
      const n=Math.floor(w/3.6);
      for(let j=0;j<n;j++)for(let k=0;k<2;k++)
        framed(m,(j+.5-n/2)*w/n,.096,1.574,1.79+k*4.05,2.19);
    });
  }
  for(const shape of [[outline[1],outline[2],outline[3],outline[4]],[outline[0],outline[1],outline[4],outline[5]]]){
    m.block(shape,roof);
    m.face(...shape.map(([x,z])=>[x,roof,z]),0x8c8173);
  }
}

function namsanHouse(m){
  hotelSide(m);
  floor(m,12.54,6.12,40.2,15,lobby,plaster);
  block(m,12.54,-1.16,40.2,.44,lobby,9.05,sand);
  for(const a of [-7.28,32.36])block(m,a,6.08,.5,14.87,lobby,9.05,sand);
  for(const [l,r]of [[-7.55,door-2.07],[door+2.07,32.63]])
    block(m,(l+r)/2,13.371,r-l,.478,lobby,up,sand);
  block(m,12.54,13.37,40.2,.48,up,9.05,sand);
  span(m,door,13.37,4.14,.48,4.36,up,ivory);
  span(m,12.54,6.12,40.85,15.52,8.79,roof,ivory,granite);
  m.box(12.54,13.63,40.88,.53,8.79,9.04,plaster);
  m.box(12.54,13.62,40.37,.32,4.667,5.05,ivory);
  light(m,12.54,13.948,40.92,.073,9.127,9.249,1);
  for(let k=0;k<2;k++){
    for(let j=0;j<11;j++){
      const x=door+(j-5)*3.609,y=1.862+k*4.05;
      if(Math.abs(x-door)>4.9)framed(m,x,13.652,1.813,y,2.237);
      m.frame(x,-1.419,PI,()=>framed(m,0,0,1.761,y,2.22));
    }
    framed(m,-6.389,13.652,1.31,1.862+k*4.05,2.237);
    for(let j=0;j<4;j++)m.frame(32.696,.987+3.39*j,-PI/2,()=>framed(m,0,0,1.83,1.862+k*4.05,2.237));
  }
  // 27 rises to the upstairs gallery. Its stairwell stays open at both levels of detail.
  for(const [x,z,w,d]of [[4.225,6.12,23.57,15],[25.69,6.12,13.9,15],[17.375,.425,2.73,3.61],[17.375,11.96,2.73,3.32]])
    span(m,x,z,w,d,4.84,up,plaster,marble);
  for(let j=0;j<26;j++){
    const y=lobby+(j+1)*.15,z=10.29-(j+.5)*.31;
    floor(m,17.375,z,2.73,.31,y,marble);
    if(m.near)m.box(17.375,z+.097,2.67,.051,y,y+.013,brass);
  }
  for(const s of pair){
    const x=17.375+1.32*s;
    m.beam([x,up+.947,2.21],[x,2.011,10.32],.097,walnut);
    // Guard both the sloping handrail and the upper landing at the same X.
    m.box(x,6.315,.095,8.043,up,up+.94,walnut);
    m.rect(x,6.315,.095,8.043,up+.94,lobby);
    if(!m.near)continue;
    m.box(x,6.31,.18,8.29,up+.921,up+1.03,beech);
    for(let i=0;i<=14;i++){
      const k=i/14,z=2.22+8.091*k;
      m.box(x,z,.072,.074,up-4.05*k-.055,up-4.05*k+.982,walnut);
    }
  }
  glassDoors(m,door,13.637,lobby,3.999,3.32);
  for(const [x,y,z,h]of [[8.92,lobby,7.85,4.84],[20.03,lobby,7.85,4.84],[9.35,up,4.19,8.79]]){
    for(const [a,b]of [[-.957,z-1.67],[z+1.67,13.25]])
      block(m,x,(a+b)/2,.247,b-a,y,h,plaster);
    span(m,x,z,.249,3.34,y+2.787,h,plaster);
    for(const s of pair)m.box(x,z+1.684*s,.35,.141,y,y+2.79,walnut);
    m.box(x,z,.35,3.47,y+2.742,y+2.93,walnut);
  }
  m.frame(9.088,7.85,-PI/2,()=>sign(m,0,0,2.37,4.032,4.67,7));
  m.frame(19.861,7.85,PI/2,()=>sign(m,0,0,2.37,4.032,4.67,6));
}

function portico(m){
  const x=door;
  floor(m,x,19.48,12.78,11.72,lobby,granite);
  walkUp(m,x,25.34,12.78,7,.468,granite);
  span(m,x,19.49,11.47,12.09,5.824,6.33,iron,stainless);
  for(const s of pair){
    const u=x+s*5.186;
    block(m,u,24.56,.82,.828,lobby,5.824,marble);
    m.box(u,24.56,1.04,1.05,lobby,1.663,granite);
    m.box(u,24.56,1.17,1.13,5.336,5.824,ivory);
    light(m,u,25.02,.111,.071,1.65,5.456,1);
    light(m,u+s*.5,19.43,.132,12.21,6.015,6.186,2);
    for(const z of [16.56,21.65])light(m,x+s*2.551,z,1.12,.94,5.73,5.83);
    fir(m,x+s*10.645,21.57,s<0?5.29:6.1);
    m.disc(x+9.83*s,27.091,.09,-1.43,10.09,stainless,8);
    m.rect(x+9.83*s,27.091,.32,.32,10.09);
  }
  light(m,x,25.563,11.55,.115,5.96,6.14,2);
  sign(m,x,25.679,8.104,5.509,6.941,2,ink);
  block(m,x,23.58,6.774,.634,6.33,11.32,ink);
  panel(m,x,23.928,6.58,6.577,11.16,white,3);
  for(const s of pair)m.beam([x+s*2.7,10.3,23.26],[x+s*2.7,6.328,19.94],.168,iron);
  if(!m.near)return;
  for(let j=0;j<6;j++)m.box(x,14.44+j*1.89,12.72,.046,lobby,lobby+.02,0x716968);
  for(const s of pair){
    m.box(x+6.225*s,19.498,.18,11.703,lobby,lobby+.187,ivory);
  }
}

function books(m){
  for(let j=0;j<4;j++){
    const x=-4.916+3.164*j;
    block(m,x,-.493,3.02,.719,lobby,3.644,walnut);
    if(m.near){
      panel(m,x,-.101,2.901,1.18,3.56,white,5);
      for(let k=1;k<5;k++)m.box(x,-.122,3.062,.14,1.154+k*.476,1.219+k*.476,elm);
      m.box(x,-.419,3.13,.883,3.596,3.721,beech);
    }
  }
  for(const z of [3.94,10.85]){
    const x=z<7?-1.58:.51;
    block(m,x,z,6.029,1.005,lobby,2.262,elm,beech);
    if(!m.near)continue;
    for(const s of pair)m.frame(x,z,s<0?PI:0,()=>{
      for(let j=-1;j<=1;j++){
        panel(m,j*1.975,.523,1.86,1.13,2.135,white,5);
        for(const k of [-1,0,1])m.box(j*1.975+k*.28,.03,.231,.32,2.267,2.298+.037*(j+1),[wine,pine,ocean][k+1]);
      }
      for(const dx of [-2.962,-.988,.988,2.962])m.box(dx,.529,.083,.103,lobby,2.27,beech);
    });
  }
  service(m,5.75,3.68,lobby,3.384,spruce);
  if(!m.near)return;
  deskLamp(m,4.57,3.72,2.145);
  for(let i=0;i<4;i++)m.box(5.472,3.75,.54,.314,2.15+i*.066,2.211+i*.066,[wine,ivory,walnut,ocean][i]);
  for(const z of [2.443,7.68,11.49])for(const x of [-3.39,3.13])light(m,x,z,1.91,.396,4.729,4.851);
  m.frame(-7.088,7.82,-PI/2,()=>sign(m,0,.096,3.8,2.035,4.163,3));
  potted(m,7.93,11.69,lobby,1.3);
}

function screen(m,x,z,width){
  m.rect(x,z,width,.211,2.765,lobby);
  for(const s of pair)m.box(x+s*(width/2-.122),z,.113,.159,lobby,2.844,ink);
  for(let i=0;i<9;i++){
    const y=lobby+.159+i*.185,split=width*(.23+.057*(i*7%9));
    m.box(x+(split-width)*.5,z,split,.112,y,y+.13,i%2?beech:elm);
    m.box(x+split*.5,z,width-split,.132,y,y+.13,i%3?elm:walnut);
  }
  m.box(x,z,width+.096,.26,2.824,2.909,beech);
  if(m.near)potted(m,x+.642,z,2.909,.62);
}
function coffee(m){
  service(m,22.757,2.79,lobby,4.427,walnut);
  for(const z of [5.881,9.654])screen(m,28.341,z,6.703);
  for(const x of [26.61,30.128])for(const z of [3.56,11.53]){
    m.rect(x,z,1.129,.978,1.846,lobby);
    for(const s of pair)chair(m,x+s*.926,z,lobby,s*PI/2);
    if(!m.near){
      m.box(x,z,1.157,1.044,lobby,1.846,elm,0,1,1,beech);
      continue;
    }
    m.disc(x,z,.266,lobby,lobby+.135,ink,9);
    m.disc(x,z,.089,lobby,1.719,brass,8);
    m.box(x,z,1.158,1.043,1.708,1.846,walnut,0,1,1,beech);
    for(const s of pair){
      setting(m,x+s*.334,z+s*.132,1.846);
    }
    pendant(m,x,z,4.84,1.592);
  }
  // Back bar and wall cabinet remain solid without the bottle detail.
  m.box(28.347,-.684,4.93,.38,1.75,3.86,walnut);
  m.rect(28.347,-.684,4.93,.38,3.86,lobby);
  for(let j=0;j<2;j++){
    const x=21.74+j*1.96;
    m.rect(x,-.505,1.896,.78,3.926,lobby);
    if(!m.near)m.box(x,-.505,1.896,.78,1.1,3.926,walnut);
  }
  if(!m.near)return;
  panel(m,28.347,-.467,4.61,1.911,3.672,white,3);
  for(let i=0;i<4;i++){
    m.frame(32.079,1.212+3.33*i,PI/2,()=>{
      framed(m,0,0,2.668,1.867,2.242);
      for(let k=0;k<11;k++)m.box(0,.136,2.72,.141,1.912+.197*k,2.057+.197*k,0x926653);
    });
  }
  for(const z of [2.68,7.754,12.077])for(const x of [24.8,29.7])
    m.box(x,z,2.187,1.046,4.816,4.847,0xb59777);
  for(let j=0;j<2;j++){
    const x=21.74+j*1.96;
    m.box(x,-.674,1.851,.439,1.1,3.926,walnut);
    for(let i=0;i<4;i++){
      m.box(x,-.318,1.896,.406,1.29+i*.636,1.357+i*.636,beech);
      for(let k=-3;k<=3;k++){
        const u=x+.202*k,y=1.357+i*.636,c=[spruce,ink,0x854127,ocean][(i+k+4)%4];
        m.disc(u,-.333,.072,y,y+.243,c,6);
        m.disc(u,-.333,.036,y+.21,y+.351,c,6);
      }
    }
  }
  for(const x of [21.252,21.74,23.62,24.24])setting(m,x,2.846,2.145);
  m.box(22.69,2.68,.69,.5,2.145,2.79,iron);
  m.box(22.69,2.98,.712,.147,2.563,2.79,stainless);
  light(m,22.69,3.059,.38,.02,2.62,2.701,1);
  for(const z of [5.88,9.654])potted(m,24.18,z,lobby,1.23);
  light(m,22.82,2.29,2.13,.596,4.741,4.86);
}

function twinRoom(m){
  // A short private passage turns into a twin room with a shared clock and lamp.
  block(m,.618,6.01,11.182,.236,up,8.79,ivory);
  block(m,-2.71,9.472,.221,7.507,up,8.79,ivory);
  for(const x of [.434,3.482]){
    block(m,x,7.74,1.721,2.775,up,5.465,elm,elm,5.68);
    m.box(x,7.77,1.67,2.737,5.449,5.68,ivory);
  }
  block(m,1.954,6.653,.982,.874,up,5.729,ivory,stainless);
  block(m,7.828,12.59,2.215,.957,up,5.879,walnut,beech);
  if(!m.near)return;
  for(let j=0;j<4;j++)for(let k=0;k<3;k++){
    const x=-2.563+j*2.936,z=6.143+k*2.34;
    m.face([x,5.117,z+2.34],[x+2.936,5.117,z+2.34],[x+2.936,5.117,z],[x,5.117,z],white,8);
  }
  for(const x of [.434,3.482]){
    m.box(x,8.172,1.743,1.926,5.663,5.817,white);
    m.box(x,7.268,1.754,.187,5.79,5.892,0xdddcd1);
    m.box(x,6.931,1.228,.474,5.665,5.818,white);
    for(const s of pair)m.box(x+s*.851,8.24,.064,1.951,5.291,5.788,ivory);
    m.box(x,6.302,1.865,.141,up,6.402,elm);
    m.box(x,6.39,1.68,.068,5.44,6.286,wine);
    m.box(x,9.18,1.838,.143,up,5.748,elm);
    m.box(x,9.269,1.589,.069,5.262,5.622,walnut);
  }
  m.disc(1.954,6.477,.107,5.731,6.797,brass,10);
  m.disc(1.954,6.477,.156,5.731,5.857,ivory,10);
  const centre=[1.954,6.291,6.684];
  for(let j=0;j<24;j++){
    const a=j*TAU/24;
    const at=(angle,r,d=0)=>[centre[0]+sin(angle)*r,centre[1]+cos(angle)*r,centre[2]+d];
    m.tri(centre,at(a,.36),at(a+TAU/24,.36),ivory);
    m.beam(at(a,.357),at(a+TAU/24,.357),.043,brass);
    if(!(j%2))m.beam(at(a,.273,.025),at(a,.321,.025),.018,ink);
  }
  for(const [x,y]of [[1.806,6.439],[2.062,6.041]])m.beam([1.954,6.291,6.751],[x,y,6.751],.031,ink);
  m.ring(1.954,6.55,.408,.408,6.743,.224,.224,7.108,ivory,14);
  light(m,1.954,6.55,.572,.567,6.69,6.777);
  m.box(1.755,6.874,.448,.317,5.73,5.838,stainless);
  m.box(1.651,6.864,.125,.412,5.817,5.925,ivory);
  for(let i=0;i<9;i++){
    const x=1.758+i%3*.064,z=6.783+Math.floor(i/3)*.074;
    m.box(x,z,.039,.051,5.837,5.868,ink);
  }
  for(let i=0;i<12;i++){
    const x=1.954+.408*sin(i*TAU/12),z=6.55+.408*cos(i*TAU/12);
    m.disc(x,z,.027,6.635,6.783,gold,5);
  }
  m.beam([5.33,7.907,6.356],[5.749,7.513,6.356],.059,ivory);
  m.beam([5.749,7.513,6.356],[5.749,6.63,6.356],.059,ivory);
  m.box(5.74,6.313,.238,.178,6.559,6.833,ivory);
  m.box(6.085,6.024,.177,.318,5.101,8.77,beech);
  m.box(1.62,6.198,8.798,.134,5.125,5.289,beech);
  sign(m,1.954,6.218,2.14,7.374,8.507,3,beech);
  for(const x of [.071,4.89,7.68])light(m,x,9.473,.574,.573,8.689,8.817);
  for(const x of [-1.632,1.705,5.21,8.14]){
    m.box(x,13.068,1.038,.114,5.263,8.519,0xb39986);
    for(let j=-2;j<=2;j++)m.box(x+j*.21,12.997,.081,.13,5.26,8.511,0x937966);
  }
  for(const x of [.067,3.469,6.74])m.frame(x,13.023,PI,()=>framed(m,0,0,2.89,5.86,2.354));
  m.box(3.941,12.8,10.349,.277,8.296,8.617,walnut);
  deskLamp(m,8.34,12.51,5.879);
  m.box(4.928,6.321,1.694,.427,7.74,8.327,ivory);
  for(let i=0;i<3;i++)m.box(4.928,6.549,1.452,.05,7.845+i*.061,7.874+i*.061,iron);
}

function foyer(m){
  service(m,12.279,1.607,lobby,5.249,walnut);
  if(!m.near)return;
  deskLamp(m,10.09,1.61,2.145);
  m.box(12.769,1.614,.651,.495,2.145,2.183,wine);
  m.box(12.762,1.603,.616,.482,2.182,2.206,ivory);
  for(let i=0;i<4;i++)m.box(12.85,1.4+.094*i,.283,.027,2.207,2.225,ink);
  m.box(12.357,1.63,.036,.312,2.145,2.236,brass);
  m.disc(14.222,1.782,.131,2.146,2.201,ink,9);
  m.ring(14.222,1.782,.117,.117,2.201,.036,.036,2.306,gold,8);
  for(let k=0;k<10;k++){
    const x=10.34+.448*k;
    m.box(x,-.831,.458,.145,1.708,3.9,elm);
    for(let i=0;i<3;i++){
      const y=1.939+i*.581;
      m.box(x,-.74,.406,.083,y,y+.47,walnut);
      m.box(x,-.697,.246,.056,y+.318,y+.419,brass);
      if(!((k*3+i)%5))continue;
      m.disc(x,-.631,.036,y+.068,y+.33,gold,5);
      m.box(x,-.636,.118,.076,y+.022,y+.139,i===2?ocean:wine);
    }
  }
  light(m,12.33,-.43,4.636,.222,3.93,4.119);
  for(const z of [2.86,8.65,12.035])light(m,12.603,z,3.689,.796,4.732,4.864);
  potted(m,9.862,5.147,lobby,1.568);
  for(const s of pair){
    const x=door+s*2.808;
    potted(m,x,15.16,lobby,1.431);
    m.box(x,13.668,1.321,.168,lobby,4.383,brass);
    for(let i=0;i<3;i++){
      light(m,x+(i-1)*.39,13.767,.34,.063,lobby+.286,4.24);
      m.box(x,13.821,1.395,.044,2.865,2.977,brass);
    }
  }
  for(let i=0;i<10;i++){
    const x=9.43+i*1.055;
    m.box(x,7.286,.034,11.86,lobby,lobby+.014,marble);
  }
  for(let j=0;j<8;j++)m.box(14.446,1.327+j*1.547,10.792,.048,lobby,lobby+.014,marble);
  for(const s of pair)m.box(door+s*1.57,13.218,.132,8.616,lobby+.01,lobby+.034,brass);
  m.box(door,13.218,3.05,8.616,lobby+.014,lobby+.036,wine);
  for(let j=0;j<3;j++)for(const s of pair)
    m.box(door+s*1.333,10.89+j*2.53,.089,2.504,lobby+.034,lobby+.049,gold);
  for(const z of [4.27,11.96])light(m,12.391,z,1.707,.557,8.706,8.79);
  for(let j=0;j<3;j++)m.frame(15.14+j*4.369,-.857,0,()=>sign(m,0,.089,2.386,6.183,7.617,3,walnut));
  potted(m,10.237,11.958,up,1.59);
}

const frontage=27.367*PI/180;
function apartments(m){
  // The narrow block across the diagonal road is a measured footprint.
  m.frame(8.75,-58.73,frontage,()=>{
    const lip=5.501,tile=0x993d32;
    block(m,0,0,40.78,10.941,-2.34,21.31,0xc39374,0x877c71);
    span(m,0,0,41.044,11.24,21.31,21.65,ivory,0x776e63);
    for(const s of pair){
      m.frame(0,0,s<0?PI:0,()=>{
        m.box(0,lip,40.822,.142,1.471,4.711,plaster);
        m.box(0,lip+.133,40.953,.578,4.64,4.93,ivory);
        for(let j=0;j<10;j++)panel(m,(j-4.5)*4.013,lip+.113,3.377,1.897,4.271,white,9);
        for(const x of [-17.78,-4.092,4.092,17.78])
          m.box(x,lip,3.605,.618,4.907,21.42,sand);
        for(let k=0;k<5;k++){
          const y=5.045+3.231*k;
          for(const x of [-11,0,11]){
            const w=x===0?4.59:10.122;
            m.box(x,lip+.041,w,.347,y,y+2.985,tile);
            const n=x===0?2:4;
            for(let i=0;i<n;i++){
              const u=x+(i-(n-1)*.5)*w/n;
              panel(m,u,lip+.241,w/n-.277,y+.51,y+2.546,white,14);
              if(m.near)m.box(u,lip+.287,w/n-.073,.249,y+.374,y+.498,ivory);
            }
          }
          for(const x of [-17.78,-4.092,4.092,17.78])
            panel(m,x,lip+.352,1.477,y+.493,y+2.319,white,1);
        }
        if(!m.near)return;
        for(const x of [-14.17,-2.007,14.17]){
          m.box(x,lip+.35,3.861,.52,1.593,4.566,iron);
          m.box(x,lip+.911,4.244,1.886,4.273,4.47,ivory);
          panel(m,x,lip+.63,2.015,1.799,4.036,white,9);
          for(const dx of pair)m.box(x+dx*.126,lip+.688,.084,.109,2.56,3.163,brass);
        }
      });
      m.frame(s*20.411,0,-s*PI/2,()=>{
        for(let j=-1;j<=1;j++)for(let k=0;k<6;k++)panel(m,j*3.21,0,1.678,2.293+k*3.173,4.355+k*3.173,white,14);
        if(m.near)for(const dx of pair)m.box(dx*4.874,.06,.149,.184,.536,21.536,stainless);
      });
    }
  });
}

// The stalls and serving windows face the white circles in the square.
// Their offsets are estimates from the street-level photographs.
const stall=[2,-27.82,26.33*PI/180];
function gable(m,x,z,w){
  const point=(i,r,d)=>[x+w*.5*r*cos(PI*i/10),3.68+.683*r*sin(PI*i/10),z+d];
  for(let j=0;j<10;j++){
    const p=point(j,1,0),q=point(j+1,1,0);
    m.tri([x,3.68,z],p,q,ivory);
    if(!m.near)continue;
    m.face(p,point(j,1,-.316),point(j+1,1,-.316),q,granite);
    m.face(point(j,1,.029),point(j+1,1,.029),point(j+1,.88,.029),point(j,.88,.029),white,4,
      [[.2,.12],[.6,.12],[.6,.22],[.2,.22]]);
  }
}
function glassBooth(m){
  // There are gaps in the front glazing for the three access aisles.
  floor(m,0,.786,44.4,10.763,.15,0xb9afa0);
  span(m,0,0,44.2,9.429,3.368,3.716,plaster,stainless);
  block(m,0,-4.449,43.956,.27,.15,3.368,plaster);
  for(const s of pair){
    block(m,s*21.806,0,.209,8.99,.15,3.368,plaster);
    m.frame(s*21.928,1.49,-s*PI/2,()=>panel(m,0,0,5.817,.392,3.324,white,13));
    m.box(s*21.937,0,.336,9.43,.169,.483,iron);
  }
  for(let j=-8;j<=8;j++){
    const x=j*2.563,gap=j===0||Math.abs(j)===6;
    if(!gap){
      m.rect(x,4.45,2.573,.192,3.348,.15);
      if(m.near){
        m.box(x,4.44,2.55,.163,.149,.352,iron);
        m.box(x,4.408,2.592,.114,1.054,1.114,stainless);
        m.box(x,4.446,2.568,.123,2.614,2.704,iron);
      }
      panel(m,x,4.455,2.573,.313,3.358,white,13);
      m.frame(x,4.371,PI,()=>panel(m,0,0,2.57,.313,3.358,white,13));
    }else{
      for(const s of pair)m.box(x+s*1.223,4.43,.136,.28,.146,3.37,iron);
      light(m,x,4.601,2.38,.182,2.927,3.158);
    }
    if(j<8)m.box(x+1.281,4.437,.069,.235,.15,3.452,iron);
    if(!m.near)continue;
    if(j%2===0)light(m,x,.13,1.914,.57,3.238,3.38);
  }
  m.box(0,4.679,44.28,.193,3.401,3.567,wine);
  light(m,0,4.819,44.317,.139,3.574,3.702,1);
  if(m.near){
    for(let j=-6;j<=6;j++)gable(m,j*3.301,4.695,3.272);
    for(let i=0;i<9;i++)m.box(0,-3.97+i,43.588,.033,.15,.169,0x958779);
  }
  sign(m,0,4.927,13.312,3.742,4.574,12,ivory);
  for(let j=-2;j<=2;j++)m.box(j*2.704,4.624,.119,.452,3.516,4.496,iron);
  for(const x of [-17.39,-8.211,0,8.211,17.39]){
    service(m,x,-2.236,.15,6.609,0x37675d);
    sign(m,x,-4.18,2.739,1.482,3.112,15,iron);
    block(m,x,-3.902,5.936,.562,.19,1.208,walnut);
    if(m.near){
      light(m,x,-2.371,2.619,.556,3.238,3.38);
      for(const dx of pair)m.box(x+dx*2.604,-4.01,.311,.436,1.122,3.125,beech);
      grill(m,x,-2.154,1.245);
    }
  }
  for(const x of [-19.436,-11.471,-5.03,5.03,11.471,19.436]){
    block(m,x,2,2.257,.753,.15,.924,elm,ivory);
    for(const s of pair)block(m,x,2+s*.955,2.183,.397,.15,.611,walnut,beech,.66);
    if(m.near)for(const s of pair)setting(m,x+.61*s,2,.925);
  }
}

function grill(m,x,z,y){
  m.box(x-.928,z,1.777,.771,y,y+.181,iron,0,1,1,ink);
  for(let k=0;k<6;k++){
    const u=x-1.568+k*.238;
    light(m,u,z,.17,.539,y+.18,y+.219,1);
    m.box(u,z+.05,.038,.979,y+.24,y+.291,beech);
    for(let j=0;j<4;j++){
      const b=z-.244+.167*j;
      m.box(u,b,.182,.146,y+.232,y+.378,[0x974627,0xcf8053,spruce,0xb25a33][(k*3+j)%4]);
    }
  }
  m.box(x+1.078,z,1.443,.683,y,y+.088,plaster,0,1,1,ivory);
  for(let j=0;j<3;j++){
    const u=x+.636+.461*j;
    m.ring(u,z-.116,.158,.206,y+.085,.093,.141,y+.217,0xb6634a,8);
    for(let k=-2;k<=2;k++)
      m.beam([u+k*.051,y+.133,z-.018],[u+k*.081,y+.103,z+.284-.02*Math.abs(k)],.049,0x9f4935);
  }
  for(const u of [x+2.336,x+2.766]){
    m.ring(u,z,.103,.103,y,.183,.183,y+.188,0xe1dfce,9,0xcc9046);
    m.beam([u-.11,y+.186,z-.116],[u+.232,y+.326,z+.114],.028,walnut);
  }
}
function parasol(m,x,z){
  block(m,x,z,.53,.53,-1,.369,granite);
  m.rect(x,z,.104,.104,2.907,.364);
  m.box(x,z,.093,.093,.354,2.907,stainless);
  const corner=i=>[x+1.69*sin(i*PI/5),2.545,z+1.69*cos(i*PI/5)];
  for(let j=0;j<10;j++){
    const p=corner(j),q=corner(j+1),c=j%2?0x283c61:0x465778;
    m.tri([x,3.051,z],p,q,c);
    m.face(p,q,[q[0],2.364,q[2]],[p[0],2.364,p[2]],c);
    if(m.near)m.beam([x,2.901,z],p,.041,iron);
  }
}
function wheels(m,x,z,h){
  // A parked bicycle only, short frame and a rack over the back wheel.
  m.frame(x,z,-.145,()=>{
    m.rect(0,0,1.81,.47,h+1.09,h);
    if(!m.near){
      m.box(0,0,1.678,.136,h,h+.8,iron);
      return;
    }
    for(const s of pair){
      const at=(j,r)=>[s*.585+r*cos(TAU*j/16),h+.369+r*sin(TAU*j/16),0];
      for(let j=0;j<16;j++){
        m.beam(at(j,.351),at(j+1,.351),.063,ink,5);
        if(!(j%2))m.beam(at(j,.331),at(0,0),.022,stainless);
      }
    }
    for(const [a,b,c,d]of [[-.58,.37,-.23,.94],[-.219,.944,.014,.367],[0,.36,-.586,.369],[-.24,.85,.37,.861],[0,.369,.37,.849],[.581,.372,.327,1.09]])
      m.beam([a,h+b,0],[c,h+d,0],.062,0x274948);
    m.box(.331,0,.051,.49,h+1.046,h+1.106,iron);
    m.box(-.22,0,.211,.187,h+.926,h+1.019,ink);
    m.box(-.622,0,.461,.201,h+.783,h+.827,stainless);
    m.beam([-.148,h+.403,0],[-.189,h,.195],.036,iron);
  });
}

function circle(m,x,z,r,y){
  const n=m.near?80:36;
  const point=(i,k)=>[x+cos(i*TAU/n)*(r+k),y,z+sin(i*TAU/n)*(r+k)];
  for(let i=0;i<n;i++)m.face(point(i,0),point(i+1,0),point(i+1,.192),point(i,.192),ivory);
}
function pavement(m){
  // The south kerb and planted strip continue towards the traffic circle.
  floor(m,-10.86,8.95,61.71,36.914,.108,0x888888);
  for(const r of [3.697,12.604,13.751])circle(m,-15.825,9.884,r,.139);
  if(m.near){
    for(let i=-4;i<=4;i++)m.box(-10.86,9.05+i*4,61.336,.041,.108,.119,0x9a9390);
    for(let i=0;i<15;i++)m.box(-39.443+i*4,8.97,.041,36.432,.108,.119,0x9a9390);
  }
  for(const x of [-35.066,-14.48,5.541]){
    m.box(x,32.639,17.865,3.969,-1.476,.357,granite,0,1,1,0x516840);
    m.rect(x,32.639,17.865,3.969,.36);
    if(!m.near)continue;
    for(let i=-3;i<=3;i++){
      const u=x+i*2.252;
      m.ring(u,32.678,1.064,1.185,.361,.822,.813,.852,pine,7,spruce);
      m.foliage(()=>m.ring(u,32.678,.815,.802,.838,.428,.421,1.133,i%2?leaf:spruce,7));
    }
  }
  for(const x of [-37.135,-24.69,1.381,14.087]){
    block(m,x,25.14,2.926,.652,.1,.616,iron,elm);
    block(m,x,25.398,2.926,.102,.539,1.127,walnut);
    if(!m.near)continue;
    for(const z of [24.927,25.149,25.339])m.box(x,z,2.963,.181,.61,.658,beech);
    for(const y of [.779,.917,1.066])m.box(x,25.362,2.963,.108,y,y+.094,elm);
  }
}
export function rajinSquare(m){
  apartments(m);
  pavement(m);
  m.frame(...stall,()=>{
    glassBooth(m);
    parasol(m,-19.51,5.52);
    wheels(m,-17.828,5.497,.149);
    sign(m,-20.793,5.773,1.114,.259,1.562,15,iron);
    block(m,-20.793,5.757,1.14,.287,.162,.297,iron,iron,1.562);
  });
}
const threshold=.9,bankSteel=0x405660;
function glazing(m,x,z,angle,w,n,base,rows){
  m.frame(x,z,angle,()=>{
    const dx=w/n;
    for(let j=0;j<n;j++){
      const u=(j+.5-n/2)*dx;
      if(m.near)for(let k=0;k<rows;k++)panel(m,u,0,dx-.021,base+k*3.879,base+(k+1)*3.879,white,9);
      else panel(m,u,0,dx,base,base+rows*3.879,white,9);
      if(m.near)m.box(u-dx/2,0,.143,.164,base,base+rows*3.879,stainless);
    }
    if(m.near)for(let k=1;k<rows;k++)m.box(0,.073,w,.134,base+k*3.879-.132,base+k*3.879,bankSteel);
  });
}
function bankingHall(m){
  // The mapped rectangle includes the approach. Recess the glazing
  // to fit the stairs, porch and forecourt on this side of the service road.
  const length=38.04;
  floor(m,0,16.753,23.124,13.422,threshold,marble);
  block(m,0,-2.252,23.309,24.736,-2.449,5.373,bankSteel);
  for(const s of pair){
    block(m,11.436*s,16.671,.443,13.486,threshold,5.373,marble);
    block(m,6.814*s,23.201,9.467,.392,threshold,5.373,bankSteel);
    glazing(m,6.815*s,23.427,0,9.404,4,1.334,1);
    glazing(m,11.712*s,4.4,-s*PI/2,length,15,1.362,5);
    for(const z of [-12.373,-3.924,4.506,12.962,21.445])
      m.box(11.771*s,z,.456,.658,-.78,21.508,marble);
  }
  span(m,0,16.791,23.125,13.357,5.088,5.468,plaster);
  block(m,0,4.4,23.309,length,5.398,21.513,bankSteel);
  glazing(m,0,-14.671,PI,23.202,10,1.362,5);
  glazing(m,0,23.473,0,23.202,10,5.241,4);
  span(m,0,4.4,24.133,38.717,21.294,21.84,ivory,granite);
  for(const x of [-11.428,-8.037,8.037,11.428])
    m.box(x,23.61,.642,.469,0,21.407,marble);
  for(const x of [-10.977,10.977])m.box(x,-14.629,.651,.494,-.69,21.404,granite);
  for(const z of [-12.13,-8.07,-4.01])equipment(m,-7.928,z,21.84);
  glassDoors(m,0,23.517,threshold,4.015,4.107,stainless);
  // The photo shows four stone columns under the projecting lintel.
  floor(m,0,25.589,16.17,4.262,threshold,granite);
  walkUp(m,0,27.72,15.592,6,.453);
  span(m,0,25.641,16.56,4.747,5.208,6.316,0xc39b84,marble);
  sign(m,0,23.839,13.725,6.367,10.488,10,bankSteel);
  for(const x of [-6.31,-2.387,2.387,6.31]){
    m.rect(x,26.893,.827,.83,5.217,threshold);
    m.disc(x,26.893,.422,threshold,5.21,0xd5b497,m.near?16:8);
    if(m.near){
      m.disc(x,26.893,.564,threshold,1.297,granite,16);
      m.disc(x,26.893,.49,1.292,1.415,ivory,16);
      m.disc(x,26.893,.529,4.891,5.153,marble,16);
      m.box(x,26.893,1.131,1.131,5.138,5.212,ivory);
    }
  }
  if(m.near){
    for(const x of [-4.42,0,4.42])light(m,x,25.767,1.451,.833,5.096,5.211);
    m.box(0,25.637,16.933,4.941,6.124,6.289,marble);
    m.box(0,28.163,16.934,.099,6.159,6.256,ivory);
    for(let j=-4;j<=4;j++)m.box(j*1.672,25.621,.038,4.106,threshold,threshold+.026,iron);
  }
}
function tellerHall(m){
  // The actual counters and column trim are visible in public interior photos.
  // The queue and the length of the lobby are reconstructed.
  const y=threshold,c=0x38413f;
  for(const x of [-10.29,-5.145,0,5.145,10.29]){
    block(m,x,13.136,.949,1.265,y,5.098,plaster);
    m.box(x,13.136,1.102,1.342,y,1.187,iron);
    if(!m.near)continue;
    m.box(x,13.81,.266,.068,1.327,4.588,ink);
    for(const s of pair)m.box(x+s*.193,13.839,.052,.056,1.318,4.615,brass);
  }
  for(let i=0;i<4;i++){
    const x=(i-1.5)*5.145;
    block(m,x,13.111,4.229,1.124,y,1.975,c);
    m.box(x,13.038,4.243,1.466,1.913,2.043,ink);
    m.box(x,13.738,3.534,.145,1.106,1.814,ivory);
    span(m,x,13.101,4.245,1.319,3.911,5.102,marble);
    if(i===1||i===2)sign(m,x,13.846,3.379,4.037,4.591,11,ink);
    if(!m.near)continue;
    for(const dx of [-1.885,-.57,.57,1.885])m.box(x+dx,13.159,.063,.064,2.043,3.947,stainless);
    m.box(x,13.159,3.796,.071,2.213,2.265,stainless);
    m.box(x,13.159,3.796,.071,3.274,3.353,stainless);
    m.box(x+.237,13.529,.491,.318,2.048,2.086,ivory);
    m.box(x-.229,13.47,.136,.178,2.041,2.119,iron);
    m.beam([x-.23,2.123,13.534],[x-.291,2.344,13.381],.034,brass);
    for(const s of pair){
      const u=x+s*1.194;
      m.box(u,12.571,.21,.214,2.029,2.359,iron);
      m.box(u,12.619,.863,.112,2.272,2.834,ink);
      m.box(u,12.683,.674,.043,2.344,2.757,0x657779);
    }
    framed(m,x,10.173,2.554,2.059,2.31);
  }
  for(const s of pair){
    for(const z of [16.268,20.962]){
      m.frame(9.193*s,z,s*PI/2,()=>{
        block(m,0,0,3.63,.714,y,1.396,iron,ocean,1.457);
        block(m,0,-.301,3.631,.124,1.242,1.922,ocean);
        if(m.near)for(let j=-2;j<=2;j++){
          m.box(.721*j,0,.663,.621,1.358,1.457,0x799097);
          m.box(.721*j,-.24,.649,.134,1.465,1.867,0x799097);
        }
      });
    }
    block(m,5.862*s,19.04,1.91,1.189,y,1.927,marble,0x4d4942);
    if(!m.near)continue;
    potted(m,8.892*s,18.525,y,1.13);
    for(let j=0;j<3;j++){
      m.box(5.859*s+(j-1)*.468,19.07,.361,.472,1.928,1.965,ivory);
      for(let k=0;k<4;k++)
        m.box(5.859*s+(j-1)*.468,18.951+k*.071,.245,.021,1.964,1.975,iron);
    }
    for(const z of [15.34,20.88])m.frame(11.121*s,z,s*PI/2,()=>{
      framed(m,0,0,3.68,1.966,2.319,9,ivory);
    });
  }
  if(!m.near)return;
  for(const x of [-9.652,-4.059,0,4.059,9.652])for(const z of [15.622,19.26,22.05])
    light(m,x,z,1.735,.671,4.946,5.114);
  for(let i=-2;i<=2;i++)m.box(i*4.111,16.734,.162,13.124,y,y+.017,0x5a504b);
  for(const z of [14.214,17.589,21.408])m.box(0,z,22.452,.166,y,y+.017,0x5a504b);
}
export function triangleBank(m){
  m.frame(0,-8.8,0,()=>{
    bankingHall(m);
    tellerHall(m);
  });
}
function equipment(m,x,z,y){
  block(m,x,z,2.148,1.29,y,y+.837,stainless,ivory);
  if(!m.near)return;
  for(let j=0;j<7;j++)m.box(x,z+.674,1.773,.063,y+.133+j*.092,y+.173+j*.092,iron);
  for(const u of pair){
    m.disc(x+u*.487,z,.396,y+.839,y+.89,ink,11);
    for(let i=0;i<5;i++){
      const a=i*TAU/5;
      m.beam([x+u*.487,y+.892,z],[x+u*.487+.321*cos(a),y+.892,z+.319*sin(a)],.055,stainless);
    }
  }
}
function eaves(m){
  equipment(m,2.1,1.148,roof);
  equipment(m,4.437,1.148,roof);
  equipment(m,29.76,9.53,roof);
  if(!m.near)return;
  for(const z of [-1.44,13.719])m.box(12.66,z,40.374,.183,roof,roof+.222,plaster);
  m.box(32.823,6.12,.183,15.27,roof,roof+.222,plaster);
  for(let i=0;i<13;i++)m.box(-5.855+i*3.077,6.12,.058,14.96,roof,roof+.047,0x807e7a);
  for(const x of [-4.383,5.4,23.414,31.63]){
    m.box(x,13.833,.144,.166,.063,9.22,stainless);
    m.beam([x,.447,13.82],[x,.329,14.197],.143,stainless,7);
    for(const y of [.826,3.99,8.123])m.box(x,13.796,.216,.257,y,y+.084,iron);
  }
  m.beam([2.33,9.516,1.31],[28.818,9.516,1.31],.198,stainless,7);
  m.beam([28.818,9.516,1.31],[29.553,9.516,9.489],.198,stainless,7);
  for(const x of [-3.47,2.16,8.24,14.32,20.15,26.81,31.13]){
    m.box(x,-1.858,1.14,.857,3.881,4.644,plaster);
    for(let j=0;j<5;j++)m.box(x,-2.309,.914,.045,4.056+j*.081,4.093+j*.081,iron);
  }
}
function beds(m){
  for(const s of pair){
    const x=door+s*10.875;
    block(m,x,21.582,3.746,9.33,-1.907,.313,0x79736b,0x604735);
    for(const a of pair)m.box(x+a*1.79,21.583,.192,9.33,.314,.485,marble);
    for(const z of [16.97,26.16])m.box(x,z,3.746,.192,.313,.485,marble);
    for(let j=0;j<9;j++){
      const u=x+(.887+j%2*.22)*s,z=17.574+.976*j;
      m.ring(u,z,.582,.602,.338,.65,.645,.691,j%2?pine:spruce,7);
      m.ring(u,z,.655,.651,.688,.34,.379,.832+.13*(j%2),j%2?spruce:leaf,7);
      if(m.near)for(let i=0;i<4;i++){
        const a=x-.64*s+.294*sin(3*j+i),b=z+.27*cos(3*j+i);
        m.foliage(()=>{
          m.ring(a,b,.282,.269,.319,.191,.164,.596,leaf,6);
          m.ring(a,b,.132,.131,.545,.173,.167,.67,[0xe6b255,wine,ivory][(j+i)%3],6);
        });
      }
    }
  }
}
export function rajinNamsan(m){
  namsanHouse(m);
  portico(m);
  eaves(m);
  beds(m);
  books(m);
  coffee(m);
  twinRoom(m);
  foyer(m);
}
