// Tongsin, looking inland from the tower. The mapped institute enclosing a
// courtyard is flanked by matching apartment blocks. Each belongs to the
// same sight line, even at the small scale used from the opposite bank.
import { ShapeUtils, Vector2 } from 'three';
import { PI, TAU, TEX, sin, cos, hypot, tint } from './model-kit.mjs';

const cream=0xf2e8d2, ivory=0xf4efdf, sand=0xcdbda2, ash=0x858376, steel=0x4d5659;
const sage=0x738570, shadow=0x434442, frame=0xfff9e6, rose=0xb7664a, gold=0xecac61;
const pane=0x344552, coal=0x28292a, copper=0x874733, red=0xa32b2c;
const balcony=7, office=8, medallion=9, steelRoof=11;
const both=[-1,1];
const round=Math.round;
function section(m,x,z,w,b,t,c,id=0,cols=1,levels=1){
  const l=x-w*.5,r=x+w*.5;
  m.wall([l,b,z],[r,b,z],[l,t,z],[r,t,z],c,id,cols,levels);
}
function horizontal(m,x,z,w,d,y,c){
  const l=x-w*.5,r=x+w*.5,a=z-d*.5,b=z+d*.5;
  m.face([l,y,b],[r,y,b],[r,y,a],[l,y,a],c);
}
function band(m,x,z,w,d,b,t,c) {
  section(m,x,z,w,b,t,c);
  horizontal(m,x,z-d*.5,w,d,t,tint(c,1.05));
  horizontal(m,x,z-d*.5,w,d,b,tint(c,.68));
}
function edge(m,a,b,fn) {
  const [x,z]=a,[u,v]=b;
  m.frame((x+u)*.5,(z+v)*.5,Math.atan2(v-z,u-x),()=>fn(hypot(x-u,z-v)));
}
// Face the sample facade outwards and leave a solid, walkable perimeter.
// The stair towers and low wings follow their individual changes in depth.
function solid(m,loop,b,t,cap,wall){
  let pts=loop.map(([x,z])=>new Vector2(x,z));
  if(!ShapeUtils.isClockWise(pts)){pts=pts.reverse();loop=[...loop].reverse();}
  const up=i=>[loop[i][0],t,loop[i][1]];
  for(const [i,j,k]of ShapeUtils.triangulateShape(pts,[])){
    m.tri(up(i),up(k),up(j),cap);
    if(m.near)m.block([loop[i],loop[k],loop[j]],t);
  }
  for(const [i,a]of loop.entries()){
    const q=loop[(i+1)%loop.length];
    edge(m,a,q,w=>wall(w,q[0]-a[0],q[1]-a[1],a,q,b,t));
  }
}
function base(m,w,b,c){
  section(m,0,.032,w,b-1,b+.5,tint(c,.65),TEX.stone,w/1.5,1);
  if(m.near)band(m,0,.111,w,.117,b+.48,b+.604,c);
}
function ledge(m,w,t,c){
  if(m.near)band(m,0,.254,w+.158,.285,t-.232,t+.046,c);
  else section(m,0,.05,w,t-.22,t+.04,c);
}
function airUnit(m,x,z,b,s) {
  m.box(x,z,.81,.46,b,b+.52,s);
  section(m,x,z+.238,.7,b+.045,b+.465,steel);
  for(let j=0;j<4;j++)section(m,x,z+.255,.68,b+.09+j*.096,b+.136+j*.096,s);
}
// The land falls towards the river. Fit each sill to the local grade
// sampled just in front of the door, keeping the adjacent path clear.
function door(m,x,z,w,b,t,rise=0) {
  if(rise<0)b-=rise;
  else if(rise>0&&m.near) {
    const n=Math.ceil(rise/.157),r=rise/n;
    for(let i=0;i<n;i++) {
      const y=b-r*i,d=i===0?.62:.344;
      const a=z+(i===0?.31:.622+(i-.5)*.344),width=w+.088+i*.08;
      m.box(x,a,width,d+.004,y-r-.121,y,ash,0,1,1,i%2?0xced0c8:0xd9d7cf);
      m.tread(x,a,width,d+.006,y);
      section(m,x,a+d/2+.009,width-.035,y-.046,y-.009,0xa3a497);
    }
  }
  m.box(x,z-.078,w,.22,b,t,steel);
  for(const side of both){
    const a=x+side*w*.247;
    section(m,a,z+.061,w*.443,b+.212,t-.135,0x26373c,TEX.glass,1,2);
    if(m.near){
      m.box(a,z+.11,w*.43,.094,b+.31,b+.41,ash);
      m.box(x+side*.113,z+.199,.055,.056,b+.918,b+1.395,0xd7c69a);
      m.box(a,z+.087,w*.44,.041,t-.521,t-.468,cream);
    }
  }
}
// Polygons share edges at podium height. Trim the back of two buildings
// by less than two metres to clear the neighbouring service streets.
const pair=[
  // w411129348
  [[-123.0,-191.8],[-119.5,-191.8],[-119.6,-203.1],[-126.9,-203.1],[-126.9,-200.9],
   [-157.5,-201.1],[-157.4,-195.2],[-160.7,-195.2],[-160.6,-182.3],[-154.2,-182.3],
   [-154.2,-184.6],[-122.9,-184.5]],
  // w411129347
  [[170.9,-192.5],[171.9,-192.5],[171.8,-196.4],[168.2,-196.3],[168.0,-203.0],
   [153.1,-202.9],[153.1,-201.8],[150.4,-201.8],[150.3,-202.9],[137.5,-202.8],
   [137.5,-203.9],[130.4,-203.9],[130.6,-193.9],[134.2,-193.9],[134.4,-187.4],
   [164.7,-187.6],[164.7,-186.6],[171.0,-186.7]],
];
const arcade=[
  // w1108400459
  [[-110.2,-175.9],[-106.9,-179.5],[-105.3,-184.9],[-105.5,-206.8],[-115.6,-206.8],
   [-115.5,-184.5],[-154.2,-184.6],[-154.2,-182.3],[-160.6,-182.3],[-160.6,-173.9],
   [-114.8,-173.8]],
  // w1232771082
  [[140.8,-185.1],[125.3,-185.0],[125.0,-210],[113.4,-210],[113.8,-186.2],
   [114.6,-183.5],[116.4,-181.0],[119.4,-179.2],[121.8,-178.5],[140.8,-178.6]],
];
const ochre=[
  // w290128303
  [[-56.1,-332.8],[-76.1,-333.0],[-76.1,-313.2],[-56.1,-313.0]],
  // w290128305
  [[88.0,-313.1],[88.0,-330.8],[87.7,-331.7],[67.7,-332.0],[67.0,-331.8],
   [66.8,-313.4],[67.1,-312.6],[67.8,-312.3],[86.8,-312.1],[87.7,-312.2]],
];
const terraces=[
  // w411129065
  [[109.5,-422.7],[112.9,-422.7],[112.3,-448.3],[110.5,-448.3],[110.3,-456.4],
   [98.2,-456.2],[98.2,-454.9],[93.3,-454.8],[93.4,-448.9],[94.5,-448.9],
   [94.9,-428.9],[96.0,-429.0],[96.2,-421.3],[109.6,-421.5]],
  // w411129066
  [[-88.5,-427.8],[-87.3,-427.7],[-87.2,-453.9],[-90.4,-454.0],[-90.4,-454.7],
   [-103.8,-454.9],[-103.9,-448.1],[-104.8,-448.1],[-104.9,-428.1],[-105.8,-428.1],
   [-105.8,-421.7],[-101.5,-421.6],[-101.5,-420.4],[-88.6,-420.2]],
  // w411129067
  [[-70.1,-454.1],[-68.9,-454.1],[-68.9,-476.7],[-71.3,-476.8],[-71.3,-478.2],
   [-84.7,-478.3],[-84.7,-470.8],[-85.6,-470.8],[-85.6,-447.5],[-82.5,-447.5],
   [-82.5,-446.6],[-70.1,-446.5]],
  // w411129068
  [[89.4,-449.4],[92.7,-449.4],[92.2,-472.9],[90.4,-472.9],[90.2,-479.9],
   [84.0,-479.8],[84.0,-480.4],[77.6,-480.4],[77.6,-479.6],[73.4,-479.5],
   [73.6,-472.9],[74.6,-473.0],[75.0,-455.6],[76.0,-455.6],[76.2,-448.0],
   [89.5,-448.2]],
  // w411129069
  [[69.6,-473.1],[72.9,-473.1],[72.5,-499.0],[71.3,-499.0],[71.2,-506.4],
   [57.9,-506.3],[57.9,-505.4],[53.8,-505.3],[53.9,-499.1],[54.9,-499.1],
   [55.1,-479.7],[56.2,-479.7],[56.4,-471.8],[69.6,-471.8]],
  // w411129070
  [[-50.4,-476.7],[-49.5,-476.7],[-49.5,-497.1],[-48.6,-497.1],[-50.61,-502.4],
   [-52.4,-502.5],[-52.4,-504.4],[-65.5,-504.6],[-65.5,-496.2],[-66.6,-496.2],
   [-66.6,-471.2],[-63.3,-471.2],[-63.3,-470.1],[-50.4,-469.9]],
];
// Four low roofs with folded sheet seams. The two side wings have different
// spans, leaving the court off-centre as on the map.
function tin(m,w,d,h,rise) {
  const a=w/2+.43,b=d/2+.29;
  for(const side of both)m.frame(0,0,side<0?PI:0,()=>{
    m.wall([-a,h,b],[a,h,b],[-a,h+rise,0],[a,h+rise,0],0xe1e2c8,steelRoof,w/3,2);
    m.tri([a,h,-b],[a,h,b],[a,h+rise,0],sand);
    band(m,0,b+.045,a*2,.55,h-.234,h+.034,sage);
    if(!m.near)return;
    const rows=Math.ceil(w/4.38);
    for(let j=0;j<=rows;j++) {
      const x=-a+2*a*j/rows;
      m.beam([x,h+.029,b],[x,h+rise+.029,0],.063,0x97a38b);
    }
  });
  if(m.near)m.box(0,0,a*2,.227,h+rise-.047,h+rise+.063,0x8a9681);
}
function lobby(m) {
  const n=5;
  for(let i=0;i<n;i++){
    const b=-.59+.14*i,z=5.652-.378*i,w=16.45-i*.23;
    m.box(0,z,w,.38,b-.084,b+.14,sand,0,1,1,0xd3cbb8);
    m.tread(0,z,w,.38,b+.14);
    if(m.near)section(m,0,z+.198,w,b+.087,b+.132,ivory);
  }
  m.box(0,2.035,15.406,4.112,-.78,.11,ash,0,1,1,0xc8c2b1);
  m.tread(0,2.035,15.406,4.112,.11);
  m.box(0,3.454,23.05,7.051,4.194,4.978,ivory,0,1,1,sage);
  m.rect(0,3.454,23.05,7.051,4.978,4.194);
  for(const side of both){
    for(const x of [8.776,10.582]){
      m.box(side*x,5.81,.484,.611,-.98,4.252,sand);
      m.rect(side*x,5.81,.484,.611,4.25);
      if(m.near){
        m.box(side*x,5.81,.65,.75,-.98,.484,ash);
        m.box(side*x,5.81,.638,.693,3.72,4.091,ivory);
      }
    }
    m.box(side*10.36,2.74,.284,5.48,-.761,.51,ash);
    m.rect(side*10.36,2.74,.284,5.48,.51);
  }
  for(const x of [-4.108,-1.368,1.368,4.108])door(m,x,.18,2.711,.11,3.64);
  if(!m.near)return;
  section(m,0,6.991,22.994,4.211,4.332,ash);
  section(m,0,7.008,23.016,4.772,4.978,frame);
  for(let i=0;i<25;i++){
    const x=(i-12)*.887;
    m.box(x,3.46,.064,6.99,4.947,5.068,sage);
    if(i%4===0)horizontal(m,x,3.6,1.163,.52,4.15,0xffebbd);
  }
  for(const side of both) {
    m.box(side*8.23,.44,1.428,.163,1.284,2.548,copper);
    section(m,side*8.23,.53,1.308,1.337,2.477,0xb68e4c);
    // Small brass panels are visible. The inscriptions cannot be resolved.
    for(let i=0;i<6;i++)section(m,side*8.23,.545,i?.91:.651,2.19-i*.129,2.24-i*.129,0x7c633b);
    m.beam([side*7.552,1.041,4.051],[side*7.552,.394,5.99],.065,steel,6);
    for(const z of [4.057,5.654])m.beam([side*7.552,z<5?.11:-.44,z],
      [side*7.552,z<5?1.036:.506,z],.061,steel,6);
  }
}
function institution(m) {
  // The narrow front has 23 vertical ribbons. A single framed panel can
  // be resolved above the portico in the view looking east from the tower.
  m.frame(5.95,-195.39,-.0044,()=>{
    const w=90.7,d=15.61,h=21.82;
    m.box(0,0,w,d,-1.25,h,cream,TEX.dorm,3.86,4.36,sage);
    m.rect(0,0,w,d,h);
    tin(m,w,d,h,1.58);
    m.frame(0,d/2,0,()=>{
      const pitch=3.616;
      section(m,0,.041,w,-1.25,h-.215,0xe6dcc4);
      section(m,0,.075,pitch*23,.04,21.06,0xffffff,office,23,5);
      band(m,0,.631,w-5.24,.635,4.455,4.736,ivory);
      band(m,0,.364,w,.369,21.197,21.51,ivory);
      if(m.near) {
        for(let i=0;i<=23;i++){
          const x=(i-11.5)*pitch;
          m.box(x,.143,i&&i!==23?.283:.72,.222,-.156,21.269,0xe8e0ca);
          m.box(x,.281,.127,.064,4.815,21.151,0xfff9e5);
        }
        for(const side of both) {
          m.box(side*44.05,.171,.208,.319,-.754,21.568,sand);
          for(let i=0;i<4;i++)airUnit(m,side*(11+(i+.5)*7.23),.268,2.236+4.204*((i+(side>0?1:0))%4),ivory);
        }
        for(let i=-11;i<=11;i++){
          if(Math.abs(i)<3)continue;
          const x=i*pitch;
          band(m,x,.296,2.012,.231,1.19,1.314,ivory);
          band(m,x,.292,2.034,.216,5.342,5.474,sand);
        }
      }
      for(const [z,w,b,t,c] of [[.378,4.624,12.252,17.985,ivory],[.459,4.384,12.416,17.806,0xb78d4b],
        [.54,4.153,12.604,17.628,copper]])section(m,0,z,w,b,t,c);
      m.face([-1.961,12.717,.57],[1.961,12.717,.57],[1.961,17.505,.57],[-1.961,17.505,.57],0xffffff,medallion);
      m.frame(-1.938,.094,0,()=>lobby(m));
    });
    for(const s of both) {
      const x=33.87*s;
      m.box(x,-2.968,3.963,4.041,21.615,24.88,sand,0,1,1,sage);
      m.box(x,-2.968,4.25,4.32,24.849,25,0x7d8b76);
      if(m.near)for(let i=0;i<3;i++)section(m,x,-.931,1.746,23.734+.171*i,23.801+.171*i,steel);
    }
  });
  for(const [x,z,w,d,h,a] of [[-23.086,-228.951,26.362,51.587,16.543,-.013],
    [38.03,-228.948,17.506,51.577,16.138,-.013],[5.352,-262.408,91.654,15.845,21.249,-.004]]){
    m.frame(x,z,a,()=>{
      m.box(0,0,w,d,-1.071,h,0xc3ae8e,office,3.63,h<19?4.11:4.23,sage);
      m.rect(0,0,w,d,h);
      tin(m,w,d,h,w>80?1.54:1.133);
      if(!m.near)return;
      for(const s of both) {
        m.frame(s*w/2,0,s<0?PI/2:-PI/2,()=>{
          for(let i=0;i<4;i++)airUnit(m,(i-1.5)*d/4,.291,5.39+(i%2)*4.11,0xd9d4c6);
          if(d>45)door(m,3.16,.034,.146*d,.267,3.662,x<0?(s<0?.448:.363):(s<0?.175:.234));
        });
        if(w>80)m.frame(0,s*d/2,s<0?PI:0,()=>{
          door(m,0,.127,4.384,.316,3.59,s>0?.133:0);
          for(const k of both)airUnit(m,24.42*k,.327,4.732,0xeee9dc);
        });
      }
    });
  }
}
// The roof letters are free standing. The open frame must show sky through
// and between the strokes rather than a rectangular painted billboard.
const glyphs={
  '일':[[.83,.07,.83,.45],[.15,.56,.86,.56,.86,.723,.18,.723,.18,.902,.89,.902]],
  '심':[[.385,.069,.385,.188,.266,.315,.066,.444],[.37,.194,.653,.438],
    [.836,.075,.836,.466],[.171,.565,.827,.565,.827,.902,.171,.902,.171,.565]],
  '단':[[.572,.089,.108,.089,.108,.556,.586,.556],[.781,.064,.781,.657],
    [.795,.301,.965,.301],[.199,.687,.199,.902,.883,.902]],
  '결':[[.072,.094,.536,.094,.536,.171,.408,.306,.112,.46],
    [.64,.14,.86,.14],[.574,.35,.86,.35],[.856,.062,.856,.464],
    [.148,.552,.855,.552,.855,.724,.164,.724,.164,.9,.895,.9]],
};
function letter(m,syllable,x,b) {
  const w=6.31,h=7.714,point=(u,v)=>[x+w*(u-.5),b+h*(1-v),0];
  for(const u of [-.472,0,.472]){
    const s=x+w*u;
    m.box(s,-.279,.148,.186,b-1.816,b+h+.127,steel);
    if(m.near){
      m.beam([s,b+h*.758,-.313],[s,b-1.8,-3.284],.117,steel);
      m.beam([s,b-1.8,-.28],[s,b+h*.734,-3.289],.096,steel);
      m.box(s,-3.284,.113,.149,b-1.816,b+h*.784,steel);
      m.box(s,-1.776,.105,3.14,b+h*.752,b+h*.873,steel);
    }
  }
  for(let i=0;i<=4;i++)m.box(x,-.219,w,.114,b+h*i/4,b+.084+h*i/4,0x65635c);
  function stroke(a,q,thick){
    const dx=q[0]-a[0],dy=q[1]-a[1],l=hypot(dx,dy);
    const u=dx/l,v=dy/l;
    const pt=(p,i,j)=>[p[0]+u*i-v*j,p[1]+v*i+u*j,.207];
    const front=[pt(a,-.163,-thick),pt(q,.163,-thick),pt(q,.163,thick),pt(a,-.163,thick)];
    m.face(...front,red);
    if(!m.near)return;
    const rear=front.map(([x,y])=>[x,y,-.095]);
    for(const i of [0,1,2,3]){
      const j=(i+1)%4;
      m.face(front[j],front[i],rear[i],rear[j],i===2?0xc34c40:0x74282a);
    }
    m.face(...rear.reverse(),0x852a2a);
  }
  if(syllable==='일'){
    const n=m.near?20:11;
    const q=k=>point(.357+.229*cos(TAU*k/n),.246+.171*sin(TAU*k/n));
    for(let j=0;j<n;j++)stroke(q(j),q(j+1),.458);
  }
  for(const path of glyphs[syllable]){
    for(let j=2;j<path.length;j+=2){
      stroke(point(path[j-2],path[j-1]),point(path[j],path[j+1]),.428);
    }
  }
}
function balconies(m,w,b,t,n,levels,c) {
  section(m,0,0,w,b,t,c,balcony,n,levels);
  if(!m.near)return;
  const pitch=w/n,dy=(t-b)/levels;
  for(let i=0;i<levels;i++){
    const y=b+dy*i;
    // Each balcony has a deep apron and two glazed panels separated by
    // plaster piers. A handful of open bays break the repeated elevations.
    band(m,0,.714,w,.713,y,y+.19,0xdad6cf);
    section(m,0,.723,w,y+.164,y+.788,tint(c,.929));
    band(m,0,.747,w+.04,.166,y+.774,y+.875,0xf2ecdf);
    section(m,0,.694,w,y+.867,y+.912,ash);
    if(i%3===1){
      const j=(i*13+2)%n;
      airUnit(m,-w/2+(j+.67)*pitch,.265,y+.958,cream);
    }
    if(i%5===2){
      const s=-w/2+pitch*((i*23+3)%n);
      m.box(s+pitch*.56,.316,.113,.539,y+.91,y+dy-.27,0xb98169);
      section(m,s+pitch*.77,.249,pitch*.306,y+1.186,y+dy-.31,0x30404c);
    }
  }
  for(let j=0;j<=n;j++) {
    const x=-w/2+j*pitch;
    m.box(x,.346,.148,.62,b,t,0xd6b799);
    if(j===0||j===n)m.box(x,.631,.215,.264,b,t,cream);
  }
}
function flats(m,k){
  const left=k===0,b=left?-1.346:-.818,t=b+68.5;
  solid(m,pair[k],b,t,0x898779,(w,dx,dz)=>{
    if(dx>26){
      const start=b+4.39;
      section(m,0,0,w,b-.803,start,cream,TEX.dorm,10,1);
      balconies(m,w,start,t-1.927,10,19,ivory);
      section(m,0,0,w,t-1.927,t,ivory);
      band(m,0,.941,w,.943,t-2.134,t-1.758,cream);
      if(k===1)door(m,6.914,.207,2.879,b+.046,b+3.604,.199);
      for(const j of both)letter(m,(left?'일심':'단결')[j<0?0:1],j*9.785,t+1.783);
    }else{
      const flank=Math.abs(dz)>4,back=dx<-8;
      const cols=Math.max(1,round(w/3.4));
      const c=flank?0xebdfd7:0xeee9e2;
      section(m,0,0,w,b-.879,t-1.93,c,back||flank?TEX.dorm:0,cols,20);
      section(m,0,0,w,t-1.93,t,ivory);
      if(back&&m.near){
        for(const s of both){
          door(m,s*w*.296,.165,2.395,b+.116,b+3.247,left?-.26:-.165);
          m.box(s*w*.296,.628,3.41,1.369,b+3.223,b+3.556,sand);
          for(let i=0;i<4;i++)airUnit(m,s*(2.47+i*1.74),.271,b+10.821+i*9.624,ivory);
        }
      }
      if(m.near&&flank&&w>9)for(let i=1;i<20;i++){
        const h=b+3.312*i;
        band(m,0,.357,w-.16,.357,h,h+.168,cream);
      }
    }
    base(m,w,b,0xb2a998);
    ledge(m,w,t,ivory);
  });
  const x=left?-139.59:149.51,z=left?-192.395:-195.39;
  m.box(x,z,10.681,8.813,t-.124,t+1.221,ivory,0,1,1,ash);
  m.box(x,z-.311,3.567,7.684,t+.678,t+2.178,cream);
  section(m,x,z+3.549,1.16,t+1.31,t+1.946,steel);
  if(m.near)for(const s of both){
    m.box(x+s*9.884,z-3.99,2.493,2.176,t-.053,t+1.13,ash);
    for(let i=0;i<3;i++)m.box(x+s*(9.18+.68*i),z-3.99,.37,.41,t+1.098,t+1.895,steel);
  }
}
// Two food outlets along the open edge. Only their uses and approximate
// locations are known. Keep the shopfronts generic, with no trading names.
function dining(m,k,x,w,b,t) {
  const sign=0xeee3c9,base=k?0x236867:0x934033;
  function panel(x,z,b,t,w,s,r) {
    const l=x-w/2,a=x+w/2,v=1-s/256,u=1-r/256;
    m.face([l,b,z],[a,b,z],[a,t,z],[l,t,z],0xffffff,13,
      [[.018,u],[.982,u],[.982,v],[.018,v]]);
  }
  // Recessed windows flanking the doors. Draw the lamp pass in the same
  // atlas, with the tables masked out so their silhouettes remain legible.
  for(const side of both){
    const a=x+side*w;
    panel(a,.186,b+.62,t-1.21,w-.293,124,251);
    for(const j of [-1,0,1])section(m,a+j*(w-.306)*.5,.208,.064,b+.591,t-1.16,ivory);
    band(m,a,.265,w-.296,.16,t-1.68,t-1.603,sign);
    band(m,a,.336,w-.156,.29,b+.498,b+.624,sign);
    m.box(a,.19,w-.228,.168,b+.17,b+.468,base);
    // Two short rods supporting the canopy.
    for(const j of both)m.beam([a+j*w*.39,t-.34,.072],[a+j*w*.39,t-1.35,.885],.033,steel);
  }
  const aw=w*3-.17;
  m.box(x,.524,aw,.932,t-1.413,t-1.286,ivory,0,1,1,0xa59983);
  section(m,x,1.006,aw,t-1.439,t-1.307,base);
  for(const j of both)m.box(x+j*w*.371,.802,.339,.249,t-1.46,t-1.405,sign);
  m.box(x,.304,4.997,.416,t-1.288,t-.173,base);
  panel(x,.541,t-1.244,t-.219,4.912,5+k*58,54+k*58);
}
function cornerBuilding(m,k){
  const b=k?-.958:-1.509,t=b+4.576;
  solid(m,arcade[k],b,t,0x8b9585,(w,dx,dz)=>{
    const visible=dx>.5 || (k?dz>0:dz<0);
    section(m,0,0,w,b-1.211,t,visible?0xeaead9:0xbbac94);
    if(!visible)return;
    const n=Math.max(1,round(w/3.015));
    const columns=w/n;
    section(m,0,.042,w-.19,b+.494,t-.75,0x5e7780,TEX.glass,n,1);
    section(m,0,.054,w-.19,t-.769,t-.452,0x997463);
    if(m.near) {
      const shop=dx>(k?15:35)?(k?2:n-3):-5;
      for(let i=0;i<n;i++){
        const x=-w/2+columns*(i+.5);
        if(i===shop||(i===Math.floor(n/2)&&w>8&&Math.abs(i-shop)>1)) {
          const sill=k?(i===shop?.282:dx<0?.172:.057):i===shop?.568:dx>35?.271:dz<-10?-.44:0;
          door(m,x,.158,columns-.12,b+.018,t-.752,sill);
        } else {
          section(m,x,.087,columns-.153,b+.573,t-.92,0x41575f,TEX.glass,2,2);
          m.box(x,.129,.056,.106,b+.539,t-.801,sand);
          band(m,x,.266,columns,.231,b+.457,b+.576,ivory);
          section(m,x,.184,columns-.112,t-1.373,t-1.288,steel);
          if(i%4===1&&Math.abs(i-shop)>1){
            m.face([x-columns/2,t-.77,.118],[x+columns/2,t-.77,.118],
              [x+columns/2,t-1.127,1.028],[x-columns/2,t-1.127,1.028],0x4d806f);
            section(m,x,1.025,columns,t-1.315,t-1.128,0x46645e);
          }
        }
        m.box(x-columns/2,.12,.221,.309,b-.432,t-.338,cream);
      }
      if(shop>=0)dining(m,k,-w/2+columns*(shop+.5),columns,b,t);
    }
    ledge(m,w,t,ivory);
  });
  if(m.near){
    const x=k?120.14:-110.306,z=k?-192.28:-191.5;
    m.box(x,z,5.816,6.422,t-.057,t+.221,0x809286);
    for(let j=0;j<3;j++){
      m.box(x-1.746+j*1.82,z,1.596,2.227,t+.204,t+1.308,0xbab9ac);
      section(m,x-1.746+j*1.82,z+1.131,1.36,t+.345,t+1.18,steel);
    }
  }
}
// The apricot-coloured inner pair shares a cornice height but has a
// different number of levels on either side of the institute.
function ochreBlock(m,k){
  const b=k?.743:.4,t=b+37.016,n=k?11:12;
  solid(m,ochre[k],b,t,0x958568,(w,dx,dz)=>{
    if(dx>10){
      const bay=w*.145,across=w-2*bay;
      section(m,0,0,w,b-.709,b+3.514,0xeeb671,office,6,1);
      door(m,0,.194,2.024,b+.117,b+3.432,k?.14:.123);
      m.box(0,.797,3.33,1.67,b+3.292,b+3.586,0xf0ce94);
      balconies(m,across,b+3.585,t-1.475,6,n-1,0xffd9a2);
      for(const s of both){
        section(m,(across+bay)/2*s,0,bay,b+3.501,t-.794,0xe18a42,office,1,n-1);
        m.box((w-.37)/2*s,.048,.479,.214,b-.067,t-.095,gold);
      }
      section(m,0,0,w,t-1.482,t,0xe99646);
      band(m,0,.821,w,.851,t-1.931,t-1.487,0xf2bd73);
    }else{
      section(m,0,0,w,b-.782,t-.724,0xf4b06c,TEX.dorm,6,n);
      section(m,0,0,w,t-.726,t,0xe59642);
      if(m.near){
        for(let i=0;i<5;i++){
          const x=-w/2+(i+1)*w/6;
          m.box(x,.123,.318,.244,b+.447,t-.797,0xe29c56);
        }
        if(Math.abs(dz)>10)for(let j=1;j<n;j++){
          const y=b+j*(t-b)/n;
          band(m,0,.279,w,.293,y,y+.173,0xebad74);
        }
      }
    }
    base(m,w,b,sand);
    ledge(m,w,t,0xf6b975);
  });
  const x=k?77.41:-66.13,z=k?-322.11:-323;
  m.box(x,z,8.146,7.721,t-.121,t+.983,0xe7a354,0,1,1,0xa38e69);
  section(m,x,z+3.911,5.754,t+.161,t+.724,steel);
}
function highRise(m,k){
  const h=[92,78,68][k>>1],n=[25,21,18][k>>1];
  const [x,z,b]=[[103.44,-438.79,.9],[-96.17,-437.53,-.741],[-77.3,-462.41,.145],
    [83.34,-464.21,.9],[63.71,-489.21,.981],[-57.97,-487.24,.474]][k];
  const t=b+h-3.701;
  solid(m,terraces[k],b,t,0xaca89a,(w,dx,dz)=>{
    const entrance=dx>10;
    if(entrance){
      const a=w-.65;
      section(m,0,0,w,b-.937,t,0xddd9cf);
      section(m,0,.064,a,b+3.66,t-.65,0xd4d9df,balcony,4,n-1);
      band(m,0,.797,a,.801,t-1.337,t-.591,0xe9e4db);
      door(m,0,.232,2.778,b+.091,b+3.098,[.09,.196,.345,.094,.168,.106][k]);
      m.box(0,.627,4.466,1.646,b+3.073,b+3.359,cream);
      if(m.near){
        for(let j=1;j<n;j++){
          const y=b+3.66+(t-.65-b-3.66)*(j-1)/(n-1);
          band(m,0,.564,a,.538,y,y+.741,0xdddede);
          section(m,0,.599,a,y+.774,y+.887,0x9eafbd);
        }
        for(const side of both)m.box(side*(a-.182)*.5,.338,.293,.713,b+.234,t-.454,0xd8d7d6);
      }
    }else{
      const broad=w>5.9;
      section(m,0,0,w,b-1.2,t-1.847,broad?0xe1e1de:0xe6e3dd,broad?TEX.dorm:0,w/3.72,n);
      section(m,0,0,w,t-1.862,t,0xdadad6);
      if(m.near&&w>12){
        for(let j=0;j<=3;j++){
          m.box((j/3-.5)*(w-.661),.126,.271,.39,b-.35,t,0xc5c6ca);
        }
        if(Math.abs(dz)>11)for(let j=2;j<n;j+=5) {
          airUnit(m,-w*.26,.307,b+j*(t-b)/n,0xcacbcd);
        }
      }
    }
    base(m,w,b,0xb8b0a3);
    ledge(m,w,t,0xe4e0da);
  });
  m.box(x,z+6.972,13.06,10.334,t-.122,t+3.701,0xd5d3cd,0,1,1,0xa5a09a);
  m.box(x,z-5.012,8.527,12.172,t-.115,t+2.989,0xcecdc8,0,1,1,0x9f9c95);
  for(const s of both)section(m,x+s*3.709,z+12.175,1.51,t+.863,t+2.834,steel);
}
export function tongsin(m){
  // Local origin 39.0171235 N, 125.76610855 E. Relative plan coordinates
  // use a common baseline at the tower and the same axis as the gardens.
  m.frame(-5.8363,228.9702,0,()=>{
    institution(m);
    for(const i of [0,1]){
      flats(m,i);
      cornerBuilding(m,i);
      ochreBlock(m,i);
    }
    for(let i=0;i<6;i++)highRise(m,i);
  });
}
