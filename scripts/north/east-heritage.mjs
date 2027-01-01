// East coast exteriors. OSM plan coordinates in metres, local +Z at the entrance.
// The original atlas paintings occupy cell 9 of the heritage pack only.
import { PI, sin, cos, DEG, TEX, tint, hypot, mix } from './model-kit.mjs';

const both = [-1,1];
const white=0xe4ded0, granite=0xbdb7a9, ash=0x8a887f, slate=0x454a4a;
const jade=0x2e6860, ochre=0xc39f63, red=0x8d3e31, wood=0x5c332b;
const crops = {
  left:[4,4,76,193], right:[84,4,156,193], lattice:[164,4,204,68], tan:[210,4,250,68], outer:[162,74,254,112],
  flower:[164,119,251,194], pavilion:[5,204,123,251], hall:[133,204,251,251],
};
function picture(m,name,x,z,w,b,t,color=0xffffff) {
  const [l,y,r,v]=crops[name];
  m.face([x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z],color,TEX.clock,
    [[l,v],[r,v],[r,y],[l,y]].map(([u,q])=>[(u-2.304)/251.392,1-(q-2.304)/251.392]));
}

// A strip of stairs descending towards +Z. Each rise has its own walk plane.
function stairs(m,x,z,w,d,y,h,n,color) {
  const count=m.near?n:Math.min(4,n);
  for(let i=0;i<count;i++) {
    const top=y+h*(1-i/count), zz=z+(i+.5)*d/count;
    m.box(x,zz,w,d/count,y-.14,top,i%2?tint(color,.94):color);
    m.tread(x,zz,w,d/count,top);
  }
}
function deck(m,x,z,w,d,b,t,color=granite,top=color) {
  m.box(x,z,w,d,b,t,color,0,1,1,top);
  m.tread(x,z,w,d,t);
}
function line(m,[x,z],[u,v],fn) {
  m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>fn(hypot(u-x,v-z)));
}

// Only exposed faces of trim strips are emitted. The surrounding wall
// supplies the back and bottom and the reveal gives the front real depth.
function trim(m,x,z,w,d,y,t,color){
  const a=x-w/2,b=x+w/2,e=z-d;
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],color);
  m.face([a,t,z],[b,t,z],[b,t,e],[a,t,e],tint(color,1.11));
  for(const q of [a,b])m.face([q,y,e],[q,y,z],[q,t,z],[q,t,e],tint(color,.85));
}
function front(m,x,z,w,y,t,c){
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],c);
}
function soffit(m,x,z,w,d,y,t,span=1.37){
  // Rows in both directions keep the shoulder camera below the eaves,
  // including when the player turns directly underneath an overhang.
  if(!m.near)return;
  const n=Math.ceil(w/span),k=Math.ceil(d/span);
  for(let i=0;i<n;i++)m.rect(x+w*((i+.5)/n-.5),z,w/n,d,t,y);
  for(let i=0;i<k;i++)m.rect(x,z+d*((i+.5)/k-.5),w,d/k,t,y);
}
function sides(m,w,d,n,k,draw){
  for(const a of [0,PI,-PI/2,PI/2]){
    const side=Math.abs(a)===PI/2;
    m.frame(0,0,a,()=>draw(side?d:w,(side?w:d)/2,side?k:n,a));
  }
}
function strip(m,z,a,b,h,c){
  if(m.near)front(m,0,z,a,h,h+b,c);
}

// The theatre's circular screens, small lyres, embossed squares and bowed
// door heads each repeat in a different rhythm from the thirteen main piers.
function roundel(m,x,z,y,r,open,c,n=10){
  const pt=(i,u)=>[x+u*cos(i*2*PI/n),y+u*sin(i*2*PI/n),z];
  for(let i=0;i<n;i++){
    m.face(pt(i,r),pt(i+1,r),pt(i+1,open),pt(i,open),tint(c,1-.123*sin(2*PI*i/n)));
  }
}
function lyre(m,x,z,y,r,c) {
  const p=(u,v)=>[x+u*r,y+v*r,z];
  for(const s of both){
    m.beam(p(0,.21),p(s*.526,.44),.119*r,c);
    m.beam(p(s*.526,.44),p(s*.303,.939),.089*r,c);
    m.beam(p(s*.303,.939),p(s*.43,1.181),.097*r,c);
    m.tri(p(s*.17,.226),p(s*.867,.047),p(0,.393),c);
    m.tri(p(s*.423,.141),p(s*.683,.623),p(s*.176,.239),granite);
  }
  for(let j=-2;j<=2;j++)front(m,x+r*j*.101,z+.046,.029*r,y+.188*r,y+1.079*r,c);
  trim(m,x,z+.08,.852*r,.126*r,y+.97*r,y+1.035*r,c);
  trim(m,x,z+.07,1.65*r,.123*r,y+.058*r,y+.166*r,c);
}
function reliefTile(m,x,z,y,r,c) {
  front(m,x,z,r*2.158,y-r*1.079,y+r*1.079,c);
  for(let j=0;j<8;j++){
    const p=(t,s,v)=>[x+cos(t)*r*s,y+sin(t)*r*s,z+v];
    const a=j*PI/4;
    m.face(p(a,.241,.101),p(a-.277,.572,.135),p(a,j%2?.968:.884,.046),
      p(a+.277,.53,.106),j%2?0xb7b1a4:0xc8bfae);
  }
  roundel(m,x,z+.119,y,.318*r,.151*r,granite,8);
}
function entrance(m,open) {
  const c=0x222b30,frame=0xc3bfb8;
  front(m,0,.206,6.652,5.205,10.63,0x465862);
  for(const s of both){
    trim(m,s*2.487,.258,.157,.136,5.21,10.79,frame);
    trim(m,s*2.611,.227,.069,.142,5.21,10.79,0x22292d);
  }
  trim(m,0,.247,5.382,.152,5.248,5.366,0x3b3734);
  if(!open) {
    trim(m,0,.283,.089,.104,5.25,10.79,0xbdbab2);
    return;
  }
  // Four middle bays have a shallow arched hood over the double doors.
  function q(v,h,z){
    return [2.715*v,8.913+.311*(1-v*v)+h,z];
  }
  for(let i=0;i<8;i++){
    const u=i*.25-1,v=u+.25;
    m.face(q(u,0,1.592),q(v,0,1.592),q(v,.676,1.592),q(u,.676,1.592),white);
    m.face(q(u,.688,1.594),q(v,.688,1.594),q(v,.783,1.594),q(u,.783,1.594),slate);
    m.face(q(u,0,.211),q(v,0,.211),q(v,0,1.592),q(u,0,1.592),ash);
    m.face(q(u,.762,.217),q(v,.762,.217),q(v,.762,1.592),q(u,.762,1.592),granite);
  }
  front(m,0,.232,4.862,5.34,9.13,c);
  for(const s of both) {
    front(m,s*1.715,.264,1.12,5.42,8.532,0x2d424d);
    front(m,s*.563,.273,1.041,5.471,8.371,0x273941);
    trim(m,s*1.172,.317,.107,.099,5.413,8.558,frame);
    trim(m,s*.211,.387,.061,.103,6.125,6.991,0xb5a58b);
  }
  trim(m,0,.329,.089,.096,5.329,8.506,granite);
  trim(m,0,.351,4.828,.097,8.36,8.524,frame);
  trim(m,0,.335,4.826,.127,5.342,5.493,ash);
  soffit(m,0,.773,5.542,1.686,8.462,10.083,.941);
}
function canopyBay(m) {
  // Vertical ribs fold around the edge of the cantilever. The coffer
  // joints and dark recesses are visible from the pedestrian landing.
  for(let i=-7;i<=7;i++) {
    const x=i*.455;
    front(m,x,8.932,.124,38.162,40.852,0xa59f95);
    m.face([x-.071,38.16,8.931],[x-.13,38.16,9.027],
      [x-.13,40.83,9.027],[x-.071,40.83,8.931],white);
  }
  for(let i=-2;i<=2;i++){
    const x=i*1.306;
    m.face([x-.624,37.953,8.649],[x+.624,37.953,8.649],
      [x+.624,37.953,.547],[x-.624,37.953,.547],0x918f86);
    for(let j=0;j<6;j++){
      const z=1.112+j*1.308;
      m.face([x-.226,37.924,z],[x,37.924,z-.232],[x+.226,37.924,z],
        [x,37.924,z+.232],0x4a5051);
    }
  }
  for(let i=-2;i<=2;i++)reliefTile(m,i*.953,6.119,31.016,.413,0xe3ded1);
}
function openwork(m,x,z,y,k,step,r) {
  for(let j=0;j<k;j++){
    const h=y+(j+.5)*step;
    roundel(m,x,z,h,r,.593*r,white,12);
    for(const s of both){
      const u=x+s*r*.693,v=x+s*r*1.131;
      m.face([u,h+.557*r,z],[v,h+step/2,z],
        [v-s*.18*r,h+step/2,z],[u-s*.141*r,h+.649*r,z],white);
      m.face([u,h-.557*r,z],[v,h-step/2,z],
        [v-s*.18*r,h-step/2,z],[u-s*.141*r,h-.649*r,z],granite);
    }
  }
}

// The two side projections of r5143297 differ considerably in plan. The
// wider, faceted one spans the western drive. Slab thickness and the
// underside braces are inferred from the sheltered clearance at the side.
function sideCanopy(m,s){
  const wing=s<0
    ? [[-39.42,-19.058],[-54.16,-23.82],[-54.62,-22.52],[-56.54,-23.08],
       [-58.09,-20.5],[-59.78,-17.15],[-60.63,-13.37],[-61.07,-10.46],
       [-59.53,-9.88],[-59.95,-8.45],[-44.99,-3.34]]
    : [[41.47,-17.36],[50.99,-22.11],[54.69,-18.46],[55.97,-14.09],
       [54.7,-10.15],[51,-7.99],[44.83,-5.44]];
  const a=s<0?[-49.72,-13.132]:[48.632,-13.324];
  m.block(wing,11.24,7.11);
  const pt=([x,z],y)=>[x,y,z];
  for(let i=0;i<wing.length;i++){
    const p=wing[i],q=wing[(i+1)%wing.length];
    m.tri(pt(p,9.19),pt(q,9.19),pt(a,9.19),0x858177);
    m.tri(pt(q,11.2),pt(p,11.2),pt(a,11.2),0xd2cbb7);
    m.face(pt(p,9.19),pt(q,9.19),pt(q,11.2),pt(p,11.2),white);
    if(m.near)line(m,p,q,len=>{
      for(const y of [9.3,10.996])m.box(0,0,len+.065,.118,y,y+.127,ash);
    });
  }
  if(!m.near)return;
  for(let k=0;k<3;k++){
    const u=[wing[0][0]+1.84*k,wing[0][1]+5.143*k+2.023];
    const v=[u[0]+s*(s<0?12.15:8.42),u[1]-3.117];
    m.beam(pt(u,7.123),pt(v,9.241),.436,granite);
    m.beam(pt(u,9.16),pt(v,9.16),.494,ash);
  }
}
function landingStone(m) {
  // Stone joints and shadow lines are confined to the risers to keep a
  // single continuous top surface underfoot across each 89 m tread.
  if(!m.near)return;
  for(let j=1;j<=26;j++){
    const z=72.4+.41*j+.021,y=5.2-.2*j;
    m.wall([-44.5,y+.016,z],[44.5,y+.016,z],[-44.5,y+.142,z],[44.5,y+.142,z],
      tint(0xb4b1ac,.956+.069*sin(j*1.498)),TEX.stone,44,1);
    front(m,0,z,89,y+.144,y+.176,0x8d8c87);
    front(m,0,z+.022,89,y+.171,y+.203,0xe4dfd3);
  }
}

// The main entrance of r5143297 bows out over the steps. The colonnade,
// balcony, suspended soffit and upper lantern follow the same radial divisions.
function theatreFront(m) {
  const sector=.0364, pane=0x697884;
  const arc=(i,r,fn)=>m.frame(r*sin(i*sector),r*cos(i*sector)-126,-i*sector,fn);
  function band(i,r,depth,y,t,color,tex=0,top=color) {
    arc(i,r,()=>m.box(0,0,(r+depth/2)*sector+.07,depth,y,t,color,tex,2.4,3.6,top));
  }
  for(let i=-5.5;i<=5.5;i++) {
    band(i,184.7,10.6,5,29.5,pane,TEX.glass);
    arc(i,184.96,()=>m.rect(0,0,7.086,11.236,29.5));
    band(i,186.2,4.8,29.5,39,0x7c888c,TEX.glass);
    band(i,191,9.6,29.4,31.8,white,TEX.stone);
    band(i,190,17,38,39.3,0xbebdb5,0,white);
    band(i,198.2,.66,38.3,40.9,0xd9d6cb,TEX.panel);
    if(Math.abs(i)<5) {
      band(i,172,23,38.8,49.5,0x8f9390,TEX.glass);
      band(i,178.6,17,48.1,51.2,granite,TEX.stone);
      band(i,185.7,4.4,51,52.3,white);
    }
    if(!m.near)continue;
    arc(i,190.1,()=>{
      const glass=0x2d444d;
      m.box(0,0,6.86,.33,5.2,10.8,glass,TEX.glass,2.7,3.4);
      m.box(0,.1,6.92,.46,10.8,14.1,ash);
      m.box(0,.4,3.2,.16,11.05,13.88,white);
      entrance(m,Math.abs(i)<2);
      reliefTile(m,0,.514,12.433,1.284,0xe4ddd2);
      for(const x of [-2.513,0,2.513])trim(m,x,.093,.122,.271,14.19,28.46,white);
      for(const y of [10.54,14.04,22.8,26.5,28.35])m.box(0,.12,6.96,.34,y,y+.25,white);
      m.box(0,-1.45,6.79,.44,32.05,33.1,ash);
      m.box(0,5.72,5.46,.64,29.65,32.5,0xf6eddd,TEX.stone);
      m.box(0,3.7,5.45,4.2,29,29.65,granite);
      canopyBay(m);
      m.box(0,8.78,6.98,.25,38.08,40.83,granite,TEX.panel,.74,2.8);
      m.box(0,0,.37,16.81,37.75,38.11,ash);
    });
    if(Math.abs(i)<5)arc(i,183.61,()=>{
      trim(m,0,.033,6.581,.312,43.523,43.701,white);
      for(const x of [-1.603,1.603])trim(m,x,.088,.097,.231,40.431,48.083,white);
    });
  }
  for(let i=-6;i<=6;i++) {
    arc(i,194,()=>{
      m.box(0,0,1.92,2.3,5.16,29.92,granite,TEX.stone,2,2.4);
      m.rect(0,.076,2.36,2.982,29.92);
      m.box(0,-4.42,1.56,1.75,31.77,38.12,granite);
      if(!m.near)return;
      m.box(0,1.12,1.21,.42,5.24,29.44,white);
      m.box(0,1.24,.21,.47,5.24,29.44,0xf1ebdb);
      m.box(0,0,2.3,2.68,5.2,5.62,ash);
      m.box(0,.1,2.04,2.67,28.7,29.42,white);
      for(const s of both){
        front(m,s*.751,1.205,.056,5.733,28.723,0x6a6961);
        for(const y of [10.873,11.795])trim(m,s*.936,1.643,.416,.771,y,y+.719,0xf8eed8);
      }
      for(let j=0;j<12;j++)front(m,0,1.487,1.223,6.747+j*1.813,6.782+j*1.813,0xada89c);
      m.box(0,-3.39,.44,2.1,31.55,37.99,white);
      m.box(0,4.4,.56,.94,38,41.17,white);
    });
    if(Math.abs(i)<=5)arc(i,183.52,()=>{
      m.box(0,0,.65,1.14,40.9,48.12,granite);
      if(m.near)m.box(0,.47,1.07,.65,45.61,46.52,white);
    });
  }
}

// Relief depth above the bronze panels. Each figure uses the same local
// coordinates as the drawing beneath it, so the far silhouette is identical.
function bronzeRelief(m,s) {
  const pt=(u,v,h=.1)=>[s*(u-40)*8.3/72,28.55-(v-4)*19.55/189,8.4+h];
  const bronze=0x754536, dark=0x533024, burnish=0x995e3e;
  m.beam(pt(8,44),pt(72,10),.36,dark);
  m.beam(pt(20,38,.34),pt(24,60,.36),.66,bronze,6);
  m.beam(pt(24,60,.36),pt(37,71,.24),.92,burnish,6);
  m.beam(pt(54,70),pt(67,81),.91,bronze,6);
  m.beam(pt(67,81),pt(67,100),.67,bronze,6);
  const [x,y,z]=pt(44,52,.18);
  m.ring(x,z,.56,.37,y-.86,.93,.68,y+.45,bronze,8);
  m.ring(x,z,.97,.71,y+.45,.61,.39,y+.94,dark,8);
  m.tri(pt(41,51,.85),pt(45,56,1.07),pt(47,51,.85),burnish);
  const chest=pt(45,76,.95);
  const edges=[pt(33,65),pt(55,64),pt(50,96),pt(33,96)];
  for(let i=0;i<4;i++)m.tri(edges[i],edges[(i+1)%4],chest,i%2?bronze:burnish);
  m.beam(pt(33,96,.26),pt(51,95,.25),.37,dark);
  if(s<0) {
    for(let i=0;i<5;i++) {
      const end=j=>pt(11+j*12,148+7*sin(j*PI/5),j%2?.33:.1);
      m.tri(pt(42,96,.42),end(i),end(i+1),i%2?burnish:bronze);
    }
  } else {
    m.beam(pt(38,103,.29),pt(20,136,.49),1.12,bronze,6);
    m.beam(pt(20,136,.49),pt(13,157,.2),.91,dark,6);
    m.beam(pt(47,102,.21),pt(64,166,.26),1.03,bronze,6);
  }
}
function theatreTower(m,s) {
  m.frame(55.8*s,56.3,-s*16*DEG,()=>{
    m.box(0,0,14.8,16,5.18,31.2,granite,TEX.stone);
    m.rect(0,0,14.8,16,31.2);
    m.rect(0,8.665,9.413,1.73,29.6);
    m.box(0,8.12,9,.48,8.42,28.61,0x765138);
    picture(m,s<0?'left':'right',0,8.4,8.3,9,28.55);
    if(m.near)bronzeRelief(m,s);
    m.box(0,0,17.95,19.8,30.25,32.88,white,TEX.stone);
    m.box(0,.4,12,13.7,32.88,38.5,slate,TEX.glass);
    m.box(0,.4,13.74,16,38.15,39.53,granite,0,1,1,white);
    for(const j of both) {
      m.box(5.82*j,8.19,2.38,2.38,5.19,30.26,white,TEX.stone);
      m.rect(5.82*j,8.729,2.489,2.043,30.274);
      m.box(4.62*j,7.51,.78,.75,32.8,38.15,white);
    }
    const side=13.461*s;
    m.box(side,1.216,10.115,10.756,5.19,28.487,0x5d5c58,TEX.panel);
    m.rect(side,1.216,10.232,11.074,28.512);
    m.box(side,1.283,10.627,11.934,28.244,29.366,granite);
    if(!m.near)return;
    m.box(0,8.62,9.2,1.77,7.9,8.95,ash);
    m.box(0,8.4,9,1,28.56,29.58,ash);
    m.box(0,0,16.91,19.15,29.66,30.25,ash);
    m.box(0,.1,18.2,20,32.83,33.18,ash);
    m.box(0,7.4,11.97,.42,34.18,34.78,white);
    lyre(m,0,7.799,34.75,1.52,white);
    for(const sign of both) {
      const u=side+sign*2.717;
      front(m,u,6.613,.912,5.32,28.16,white);
      front(m,u,6.654,.593,5.493,28.07,0x969081);
      for(let i=0;i<34;i++) {
        const z=6.681,h=5.776+i*.651;
        m.face([u-.213,h,z],[u,h-.232,z],[u+.213,h,z],[u,h+.232,z],0x474b47);
      }
      openwork(m,sign*3.264,7.857,34.698,4,.843,.361);
      for(const x of [u-1.461,u+1.461])front(m,x,6.631,.093,5.373,28.364,white);
    }
    trim(m,side,6.928,10.097,.452,22.107,22.582,ash);
    trim(m,side,6.972,10.126,.512,23.978,24.174,white);
    for(let i=-4;i<=4;i++)m.box(i*1.2,8.33,.26,.52,39.5,39.93,slate);
    for(const j of both) {
      m.box(5.83*j,9.41,.81,.41,5.2,29.91,granite);
      m.box(5.83*j,9.14,2.88,1.82,28.68,29.91,white);
      m.box(5.83*j,10.02,.61,.68,31.49,33.56,ash);
    }
    // The narrow strip adjoining each tower is an openwork screen.
    const x=-8.47*s;
    m.box(x,7.52,2.35,.3,5.2,29.4,slate);
    m.rect(x,7.551,2.534,.922,29.41);
    openwork(m,x,7.828,5.51,8,2.935,1.026);
    for(const j of both)trim(m,x+j*1.111,7.897,.146,.298,5.24,29.49,granite);
  });
}

function gateLamp(m,x,z) {
  const iron=0x495052;
  m.disc(x,z,1.5,-.33,.6,granite,8);
  m.ring(x,z,.91,.91,.6,.54,.54,5.9,granite,8);
  m.ring(x,z,.67,.67,5.8,2,2,6.6,iron,10);
  m.rect(x,z,3.03,3.03,6.6);
  const n=m.near?10:6;
  const s=m.near?6:3;
  const band=j=>{const t=PI*(j/s-.5)*.874;return [2.62*cos(t),9.17+2.62*sin(t)];};
  for(let j=0;j<s;j++){
    const [r,b]=band(j),[u,t]=band(j+1);
    m.ring(x,z,r,r,b,u,u,t,0x2d3538,n,j===s-1?iron:null);
  }
  m.disc(x,z,.721,6.592,6.763,iron,n);
  if(m.near) {
    m.disc(x,z,.112,11.65,13.15,ochre,6);
    m.disc(x,z,.286,11.811,12.013,iron,6);
    for(let j=0;j<n;j++)for(let k=-1;k<=1;k++){
      const a=(j+.37*k)*2*PI/n,r=k?2.252:2.603,b=8.992+1.184*k;
      const u=x+r*sin(a),v=z+r*cos(a);
      m.ring(u,v,.09,.09,b,.206,.206,b+.21,granite,5,null);
      m.ring(u,v,.206,.206,b+.21,.093,.093,b+.367,white,5,white);
    }
  }
}

export function hgrand(m) {
  m.box(0,-9,78,136,-1,29.5,0xb3afa5,TEX.stone,6,4);
  m.rect(0,-9,78,136,29.5);
  m.box(0,19,75,79,29.5,39.08,0xc8c6bb,TEX.panel,6,6);
  m.box(0,19,75.6,79.5,39,39.5,granite);
  // Rear stage house and loading towers. The western service lane runs
  // under the projecting side canopy, outside the walls of the auditorium.
  m.box(2,-49,57,49,29.45,42.26,granite,TEX.panel,6,6);
  m.box(2,-49,58.3,50.3,41.32,42.93,white);
  m.box(2,-63,68,33,-.95,23.6,0xb4b0a7,TEX.office);
  m.rect(2,-63,68,33,23.6);
  if(m.near) {
    // Loading access is estimated from the rear service court.
    for(let i=-2;i<=2;i++) {
      const x=2+i*9;
      m.box(x,-79.64,6.63,.45,-.24,5.94,ash);
      m.box(x,-79.96,5.98,.27,.08,5.48,0x526068,TEX.panel,1.5,1.12);
      m.box(x,-80.78,7.8,2.98,5.8,6.13,white);
      m.rect(x,-79.82,6.5,.61,5.84);
      m.box(x,-61,4.23,7.81,42.9,43.81,ash,TEX.panel);
    }
  }
  for(const s of both) {
    // The mapped rear walls taper into the side entrance. In particular
    // the western wing must clear the curved w525628072 service road.
    const rear=s===1?48.94:-38.44,end=s===1?37.14:-33.26;
    m.frame((rear+end)/2,-54.04,Math.atan2(rear-end,59.212),()=>{
      const d=hypot(rear-end,59.212);
      m.box(0,0,16,d,-1,24,granite,TEX.office);
      m.rect(0,0,16,d,24);
      m.box(0,0,17,d+.94,24,25.36,white);
      m.box(0,1,12.6,43,25.36,28.4,ash,TEX.panel);
    });
    sideCanopy(m,s);
    // Faceted wings follow the splayed ends of the theatre footprint.
    const a=[s*35.47,-24.8], b=[s*67,57.2];
    line(m,a,b,len=>{
      m.box(0,0,len,13,-1,26.7,granite,TEX.office,4.5,4.85);
      m.rect(0,0,len,13,26.7);
      m.box(0,0,len+1,15,26.67,28,white);
      if(m.near)for(let i=-5;i<=5;i++) {
        m.box(i*7.65,-s*6.64,1.07,1.06,.12,26.85,white);
        m.rect(i*7.65,-s*6.64,1.116,1.118,26.85);
      }
      if(m.near)m.frame(-34.425,-s*6.5,s===1?PI:0,()=>{
        front(m,0,.034,5.635,.03,5.033,0x272d2c);
        m.rect(0,.1,5.784,.311,5.082);
        for(let i=-2;i<=2;i++){
          front(m,i*1.284,.128,.077,.071,4.937,white);
          if(i===2)continue;
          front(m,(i+.5)*1.284,.083,1.132,.312,4.748,0x354857);
        }
        trim(m,0,.151,5.338,.163,3.747,3.869,granite);
        for(const side of both)trim(m,.261*side,.217,.103,.106,1.044,1.761,white);
      });
    });
    const fill=[[s*37,-4],[s*64,58],[s*37,58]];
    m.block(fill,26.58);
    m.tri(...fill.map(([x,z])=>[x,26.58,z]),0x88847d);
    m.box(48*s,47,22,22,4.4,26.55,granite,TEX.glass);
    m.frame(s*58.6,59.3,-s*16*DEG,()=>{
      m.box(0,-.843,30.04,17.31,-.534,3.449,0x68675f);
      deck(m,0,0,30.3,19.1,3.34,5.18,ash,granite);
      m.box(0,9.42,30.9,.37,5.13,5.44,white);
      m.box(0,9.4,30.78,.19,6.19,6.4,white);
      m.rect(0,9.42,30.6,.29,6.4);
      if(m.near){
        for(let i=-7;i<=7;i++)m.box(i*2.13,9.4,.17,.23,5.42,6.2,white);
        m.box(0,9.374,30.831,.257,5.623,5.769,white);
        trim(m,0,9.611,30.181,.12,3.441,3.664,0xb4aa9f);
        for(let j=-4;j<=4;j++){
          const x=j*3.289;
          front(m,x,7.835,2.733,.187,2.957,0x3a4340);
          front(m,x,7.861,.171,.19,2.962,0x665f55);
          front(m,x,9.606,.065,3.742,5.128,0x716a61);
        }
      }
    });
    theatreTower(m,s);
    gateLamp(m,s*79,76.2);
  }
  deck(m,0,64.38,94,16.04,-.54,5.2,ash,0xc8c5bc);
  stairs(m,0,72.4,89,10.66,0,5.2,26,0xb3afa5);
  landingStone(m);
  for(const s of both) {
    m.beam([45.4*s,5.22,72.7],[45.4*s,-.06,83.3],1.68,white);
    m.rect(45.4*s,77.9,1.6,11.4,5.8);
    m.box(s*45.4,72.53,2.34,2.9,-.17,5.89,white);
    m.box(s*45.4,83.28,2.21,2.44,-.2,.76,granite);
    m.rect(s*45.4,72.53,2.419,2.992,7.123);
    m.rect(s*45.4,83.28,2.342,2.514,1.936);
    if(m.near) {
      crown(m,s*45.4,72.53,6.39,1.18,0x43573f);
      crown(m,s*45.4,83.28,1.36,1.12,0x496035);
      for(let i=0;i<6;i++){
        const z=74.42+1.382*i,b=5.37-.694*i;
        m.ring(s*45.4,z,.891,.931,b-.241,.761,.704,b+.703,
          i%2?0x375037:0x425b3d,7,0x4d663f);
      }
    }
    if(m.near)for(let j=-3;j<=3;j++) {
      const x=s*(60+j*4.037), z=73.54-j*1.28;
      m.disc(x,z,.075,0,26.4,0xaaa79d,5);
      m.rect(x,z,.175,.175,26.67);
      m.disc(x,z,.15,26.31,26.67,ochre,5);
    }
  }
  theatreFront(m);
}

// Hamhung. The two principal halls have half-hipped gables, while the lower
// courtyard walls use a single continuous pitch. Separate curves for each
// roof edge keep the white ridge caps seated on the upturned tile courses.
function tiledRoof(m,w,d,y,h,hip=true,light=0xd2c9ac) {
  const a=w/2,b=d/2,cut=.4,dx=hip?Math.min(d*.24,w*.22):0;
  const tile=hip?0x545858:0x656565;
  function slope(u,v,side) {
    const end=u*2-1;
    const lift=h*(.39*v+.61*v*v+end**6*(.196-.118*v)*(hip?1:.25));
    return [end*(a-dx*Math.min(1,v/cut)),y+lift,side*b*(1-v)];
  }
  function flank(u,v,side) {
    const p=slope(1,v,1), end=u*2-1;
    return [side*p[0],p[1]-h*.13*(1-end**4)*(1-v/cut),end*p[2]];
  }
  const skin=(edge,side,n,levels,len,section,lip)=>{
    const p=(i,j)=>edge(i/n,levels[j],side);
    for(let i=0;i<n;i++) {
      for(let j=1;j<levels.length;j++) {
        const r=p(i,j-1),s=p(i+1,j-1),u=p(i,j),v=p(i+1,j);
        const c=tint(tile,.94+.04*j+.024*(i%2));
        if(m.near)m.wall(r,s,u,v,c,TEX.tile,len/n/.27,hypot(r[0]-u[0],r[2]-u[2])/.55);
        else m.face(r,s,v,u,c);
      }
      const low=([x,r,z])=>[x,r-lip,z], inner=([x,r,z])=>[x*.68,r-.047,z*.64];
      const r=p(i,0),s=p(i+1,0);
      m.face(r,s,low(s),low(r),0x373b37);
      if(m.near)m.face(low(r),low(s),inner(s),inner(r),0x28473f);
      if(m.near) {
        // Taper the runs of tiles on the hip. Dark circular ends project
        // past a second painted fascia and the visible underside battens.
        const repeats=Math.max(1,Math.round(len/n/.33));
        for(let j=0;j<repeats;j++){
          const t=(j+.5)/repeats,u=section?0:.111,v=section?.111:0;
          const [x,q,z]=mix(r,s,t);
          const point=(t,j,k)=>[x+u*t+(section?side*k:0),q+j,z+v*t+(section?0:side*k)];
          const dark=0x3c4141;
          m.face(point(-1,-.064,.024),point(-.66,.031,.024),point(.65,.031,.024),point(1,-.064,.024),dark);
          m.face(point(-1,-.064,.024),point(1,-.064,.024),point(.61,-.137,.024),point(-.61,-.137,.024),0x686959);
          const a=point(-.36,.014,.028),b=point(.36,.014,.028),e=mix(p(i,1),p(i+1,1),t);
          m.tri(a,b,[e[0],e[1]+.031,e[2]],0x74766e);
        }
        for(const t of [.19,.68]) {
          const e=mix(low(r),low(s),t);
          const core=inner(mix(r,s,t));
          const x=e[0],z=e[2],u=section?0:.117,v=section?.117:0;
          m.face([x-u,e[1]-.041,z-v],[x+u,e[1]-.041,z+v],
            [core[0]+u,core[1]-.038,core[2]+v],[core[0]-u,core[1]-.038,core[2]-v],0x476959);
          // Painted rafter ends facing out from below the dark fascia.
          const [a,b,c]=mix(e,core,-.018);
          m.face([a-u,b,c-v],[a,b-.097,c],[a+u,b,c+v],[a,b+.087,c],0xdec894);
        }
      }
      if(m.near&&!section&&side===1) {
        const k=levels.length-1;
        m.beam(p(i,k),p(i+1,k),hip?.39:.2,light);
      }
    }
  };
  const n=m.near?Math.ceil(w/1.32):4, q=m.near?Math.ceil(d/1.32):2;
  const levels=hip?(m.near?[0,.21,cut,.68,1]:[0,cut,1]):[0,.52,1];
  m.box(0,0,w*.731,d*.721,y-.286,y+.04,0x3c473c);
  if(!m.near)m.box(0,0,2*(a-dx),.34,y+h-.02,y+h+.25,light);
  for(const s of both) {
    skin(slope,s,n,levels,w,false,hip?.27:.16);
    const peak=slope((1+s)/2,1,1), mid=slope((1+s)/2,hip?cut:0,1);
    const back=[mid[0],mid[1],-mid[2]];
    if(hip)skin(flank,s,q,m.near?[0,.21,cut]:[0,cut],d,true,.25);
    m.tri(mid,back,peak,wood);
    if(!m.near)continue;
    m.frame(mid[0]+s*.047,0,-s*PI/2,()=>{
      const step=mid[2]/6;
      for(let i=-5;i<=5;i++){
        const px=step*i,h0=mid[1]+.034,h1=peak[1]-(peak[1]-mid[1])*Math.abs(i)/6;
        front(m,px,0,step*.61,h0,h1,0x764436);
      }
      if(hip){
        trim(m,0,.081,.171,.178,mid[1],peak[1]+.074,0x4d6b62);
        picture(m,'flower',0,.11,.314,mid[1]+.014,mid[1]+.328);
      }
    });
    if(hip)m.beam(mid,back,.21,tile);
    for(const t of both) {
      for(let j=1;j<levels.length;j++){
        const e=slope((1+s)/2,levels[j-1],t), f=slope((1+s)/2,levels[j],t);
        m.beam(e,f,hip?.27:.14,light);
      }
      if(hip) {
        const e=slope((1+s)/2,0,t);
        m.beam([e[0]*.96,e[1]-.03,e[2]*.96],[e[0],e[1]+.38,e[2]],.23,tile);
      }
    }
  }
}

// The governor's office has 24 exposed tapered round columns on square
// 60 cm stone bases. The palace's five-bay porch has much shorter sockets.
function shaft(m,x,z,b,cap,r,socket,c=red) {
  if(!m.near) {
    front(m,x,z,2.17*r,b,cap+.241,c);
    m.face([x,b,z-r],[x,b,z+r],[x,cap+.241,z+r],[x,cap+.241,z-r],c);
    return;
  }
  const w=r*2.58;
  m.rect(x,z,w+.032,w+.032,cap+.423,b);
  if(socket>.05){
    m.box(x,z,w,w,b-.018,b+socket,0x978d7f);
    m.box(x,z,w+.061,w+.061,b+socket-.105,b+socket+.017,granite);
  }
  m.ring(x,z,r,r,b+socket,r*.855,r*.855,cap,c,8,null);
  m.box(x,z,r*2.14,r*2.14,cap-.183,cap+.014,wood);
}
function bracket(m,x,z,y,count,deep){
  const green=deep?0x287267:0x487068;
  for(let i=0;i<count;i++) {
    const h=y+.149*i,r=.422+i*.174,w=.563+i*.367;
    trim(m,x,z+.283+i*.133,w,.371,h,h+.101,i%2?0x8e4938:green);
    trim(m,x,z+r,.176,r+.141,h+.027,h+.148,green);
    picture(m,'flower',x,z+r+.02,.172,h+.018,h+.175);
    if(deep)for(const s of both) {
      const q=x+s*.073;
      m.face([q,h+.043,z+r],[q,h+.202,z+r+.158],
        [q,h+.17,z+r-.041],[q,h+.073,z+r-.212],i===1?0xb88b55:0x49765a);
    }
  }
}
function frieze(m,w,z,y,n,kind){
  const office=kind==='governor',main=kind==='shrine';
  const gate=kind==='gate',pavilion=kind==='gallery';
  const span=w/n,base=main?0x3a6651:0x4d6258;
  if(!m.near){
    front(m,0,z+.21,w+.62,y-.098,y+.711,base);
    return;
  }
  m.box(0,z,w+.638,.463,y-.126,y+.171,base);
  m.box(0,z,w+.753,.521,y+.164,y+.506,wood);
  trim(m,0,z+.342,w+.801,.37,y+.476,y+.589,base);
  strip(m,z+.254,w+.649,.042,y-.105,0xc49063);
  for(let i=0;i<n;i++){
    const x=w*((i+.5)/n-.5),w0=office?1.3:gate?1.932:span-.476;
    const h=office?.5:.252,b=y+(office?-.083:.062);
    const tinting=main?0xae7147:0x929574;
    if(office){
      // The large 1.30 by 0.50 m carved flower board above each opening.
      const a=x-w0*.5,u=x+w0*.5;
      m.face([a+.154,b,z+.316],[u-.154,b,z+.316],[u,b+h,z+.316],[a,b+h,z+.316],tinting);
      trim(m,x,z+.334,w0,.157,b+h-.082,b+h+.016,0x78402f);
      picture(m,'flower',x,z+.36,.551,b+.016,b+h-.025,0xdeb98e);
      for(const s of both)picture(m,'flower',x+s*.441,z+.353,.22,b+.143,b+.366,0xbcb591);
    }else{
      front(m,x,z+.307,w0,b,b+h,tinting);
      for(let j=-2;j<=2;j++)picture(m,'flower',x+w0*j*.201,z+.329,w0*.18,b-.009,b+h+.024,main?0xe9c699:0xafb1a4);
    }
    bracket(m,x-span/2,z,y+.031,main||office?3:pavilion||gate?2:1,main||gate);
    if(main){
      for(const s of both)bracket(m,x+s*span/6,z,y+.106,2,false);
    }
  }
}
// A small square floral panel repeatedly set into the porch ceiling.
function coffers(m,w,d,x,z,y,n,k,rich) {
  if(!m.near)return;
  const a=w/n,b=d/k;
  const [l,t,r,v]=crops.flower;
  const uv=[[l,v],[r,v],[r,t],[l,t]].map(([u,v])=>[(u-2.304)/251.392,1-(v-2.304)/251.392]);
  const col=rich?0xf7b07c:0xbbb08d;
  m.box(x,z,w,d,y+.024,y+.112,rich?0x853b2b:0x446157);
  for(let i=0;i<n;i++){
    const u=x-w/2+i*a;
    for(let j=0;j<k;j++){
      const p=z-d/2+j*b;
      m.face([u+.054,y,p+.06],[u+a-.054,y,p+.06],[u+a-.054,y,p+b-.06],[u+.054,y,p+b-.06],col,TEX.clock,uv);
    }
    if(i%2===0)m.box(u,z,rich?.12:.092,d+.072,y-.092,y+.017,rich?red:wood);
  }
  for(let j=0;j<=k;j++)m.box(x,z-d/2+j*b,w+.05,.067,y-.06,y+.017,rich?0x266a60:wood);
}
function balustrade(m,x,z,w,b,n) {
  m.rect(x,z,w+.063,.202,b+.927,b-.031);
  if(!m.near)return front(m,x,z,w,b+.143,b+.841,0x7b3c2d);
  m.box(x,z,w,.114,b+.788,b+.927,0x733d2c);
  m.box(x,z,w,.123,b+.074,b+.266,0x81382d);
  for(let j=0;j<=n;j++){
    const u=x+(j/n-.5)*w;
    m.box(u,z,.092,.113,b+.035,b+.865,red);
    for(const s of both){
      const v=z+s*.092;
      m.face([u-.04,b+.321,v],[u+.04,b+.321,v],[u+.121,b+.779,v],[u-.121,b+.779,v],0x9b745b);
      if(j===n)continue;
      const h=u+w/n/2,a=w/n*.286;
      m.face([h-a,b+.143,v],[h+a,b+.143,v],[h+a,b+.215,v],[h-a,b+.215,v],0x342b2a);
      m.face([u+.09,b+.261,v],[u+w/n-.09,b+.261,v],
        [u+w/n-.09,b+.314,v],[u+.09,b+.314,v],0x489084);
    }
  }
}
function nameBoard(m,key,z,y,w,h) {
  m.box(0,z,w+.115,.135,y-.053,y+h+.044,wood);
  picture(m,key,0,z+.095,w,y,y+h);
}
function divider(m,w,z,n,b,h,style) {
  // The palace shrine has four folding leaves across each bay. The
  // smaller Ianjeon uses four only in the middle and single leaves beside.
  const office=style==='governor',shrine=style==='shrine',annex=style==='annex';
  const open=shrine||style==='ian',step=w/n;
  const door=office||open,base=b+(open?.134:office?.22:annex?.722:.921);
  const top=h-(annex?.53:.581),c=office||shrine?0x77412d:0x643d2f;
  for(let i=0;i<n;i++){
    const x=(i+.5-n/2)*step,a=x-step/2;
    const middle=2*i===n-1;
    const count=shrine||office?4:open?(middle?4:1):2;
    const f=open&&!middle&&!shrine?.443:door?.892:.794;
    if(!m.near){
      front(m,x,z+.063,step*f,base,top,0x4a5448);
      continue;
    }
    const width=step*f;
    front(m,x,z+.04,width+.102,base-.03,top+.078,wood);
    if(shrine&&middle){
      // A dark recessed entrance between folded leaves. The interior
      // is not accessible, and there is an opaque reveal behind the doors.
      front(m,x,z+.064,width-.087,base,top,0x211f1d);
      for(const s of both){
        const q=x+.319*s*width;
        trim(m,q,z+.147,.171*width,.092,base+.068,top-.044,0xded3b5);
        picture(m,'tan',x+.432*s*width,z+.16,.041*width,base+.068,top-.057);
      }
    }else for(let j=0;j<count;j++){
      const u=x+width*((j+.5)/count-.5),g=width/count;
      picture(m,office&&i<2?'tan':'lattice',u,z+.081,g-.052,base+.04,top-.033,
        open?0x91927f:office?0x929687:0xbab7a3);
      if(door&&j)front(m,u-g*.5,z+.096,.041,base,top,c);
      if(door&&j===1)front(m,u+g*.387,z+.117,.054,base+.883,base+1.043,ochre);
    }
    trim(m,x,z+.137,step-.081,.141,base-.088,base+.016,c);
    trim(m,x,z+.143,step-.063,.148,top+.062,top+.144,c);
    trim(m,a,z+.164,.171,.178,b,h+.121,c);
    if(door){
      front(m,x,z+.091,step-.192,top+.211,h-.119,0x456858);
      if(shrine)picture(m,'flower',x,z+.122,.357,top+.194,h-.092);
    }
  }
}
function podium(m,w,d,t,stairW,steps,stoneColor=0xbbb09d,top=0xbca988) {
  deck(m,0,0,w,d,-.426,t,stoneColor,top);
  stairs(m,0,d/2,stairW,1.88,0,t,steps,granite);
  if(!m.near)return;
  sides(m,w,d,1,1,(width,z)=>{
    m.wall([-width/2,.014,z+.023],[width/2,.014,z+.023],[-width/2,t-.074,z+.023],
      [width/2,t-.074,z+.023],0xddd4bf,TEX.stone,width/.827,t/.276);
    trim(m,0,z+.059,width+.082,.121,t-.109,t-.024,stoneColor);
  });
  for(const s of both){
    const x=s*(stairW*.5+.116);
    m.beam([x,t-.001,d*.5],[x,.103,d*.5+1.857],.19,0xb7afa0);
  }
}
function timberHall(m,w,d,n,k,kind) {
  const governor=kind==='governor',shrine=kind==='shrine',ian=kind==='ian',annex=kind==='annex';
  const base=governor?.96:shrine?.84:.72;
  const cap=governor?4.68:shrine?4.19:annex?3.83:3.55;
  const eave=cap+.97,h=governor?4.63:shrine?3.52:2.72;
  const W=w*.5,D=d*.5;
  const porch=governor||shrine,depth=porch?d/k:0;
  const innerW=governor?w-2*w/n:w-.102,innerD=governor?d-2*depth:d-depth-.106;
  const mid=shrine?-depth*.5:0,r=governor?.253:shrine?.222:.172;
  if(annex){
    deck(m,0,0,w+.22,d+.22,-.428,base,0xb3834b,0xbd9a6c);
    stairs(m,0,D+.11,2.22,1.88,0,base,5,granite);
  }else podium(m,w+1.75,d+1.74,base,governor?3.36:2.22,governor?6:5,governor?0xc18e5a:0xb7ad9a);
  m.box(0,mid,innerW,innerD,base,cap+.213,annex?0xeae2cd:0xdbc8a8);
  m.rect(0,mid,innerW+(annex?.712:.342),innerD+(annex?.712:.346),cap+.48);
  m.frame(0,mid,0,()=>sides(m,innerW,innerD,governor?n-2:n,governor?k-2:shrine?k-1:k,
    (w,z,n,a)=>divider(m,w,z,n,base,cap,a===0?kind:annex?'annex':'wall')));
  sides(m,w,d,n,k,(width,z,count,a)=>{
    for(let i=0;i<count;i++){
      const x=width*(i/count-.5);
      if(annex){
        if(m.near){
          trim(m,x,z+.2,.183,.237,base,cap,wood);
          trim(m,x,z+.242,.301,.273,.026,base+.019,0x857f72);
        }
      }else shaft(m,x,z,base,cap,r,governor?.6:shrine?.156:.177);
    }
    frieze(m,width,z,cap,count,kind);
    if(annex){
      trim(m,0,z+.157,width,.184,.038,base,0xb58a52);
      strip(m,z+.163,width,.132,base,wood);
    }
    if(shrine&&a===0)for(const s of both){
      const gap=1.94;
      balustrade(m,s*(w+gap)/4,z+.192,(w-gap)/2,base,8);
      trim(m,s*(w+gap)/4,z+.274,(w-gap)/2,.147,base-.014,base+.074,white);
    }
    if(shrine&&Math.abs(a)===PI/2)balustrade(m,Math.sign(a)*(D-depth/2),z+.061,depth-.12,base,4);
  });
  if(governor)nameBoard(m,'hall',D+.981,cap-.453,2.93,.964);
  if(porch)coffers(m,w-.34,depth-.336,0,D-depth/2,cap-.141,n*3,3,shrine);
  if(governor)for(const s of both){
    coffers(m,w/n-.46,d-depth-.52,s*(W-w/n/2),-depth/2,cap-.11,3,9,false);
  }
  const ew=w+(governor?5.5:4.1),ed=d+(governor?4.88:4.1);
  tiledRoof(m,ew,ed,eave,h,!ian,ian?0x66665d:0xd1c9ae);
  soffit(m,0,0,ew+.22,ed+.22,cap-.773,eave+h+.53,porch?1.22:1.65);
}

// Phungphae Pavilion. The stair rises across the back of the open lower
// floor. Keep the stair aperture clear of the separate walkable upper deck.
function pondPavilion(m) {
  const w=9.3,d=6.9,W=w/2,D=d/2,base=.36,y=3.4,cap=6.17;
  const l=-3.39,r=.81,a=-3.126,b=-1.386,walk=(a+b)/2;
  deck(m,0,0,11,8.1,-.28,.18,0x998975,0xb1a78f);
  deck(m,0,0,w,d,.157,base,0x86563e,0x806549);
  function balcony(x0,x1,z0,z1){
    const x=(x0+x1)/2,z=(z0+z1)/2,u=x1-x0,v=z1-z0;
    m.box(x,z,u,v,y-.253,y,0x6b382a,0,1,1,0x956444);
    m.loft(x,z,u,v,y,y-.359);
    if(!m.near)return;
    soffit(m,x,z,u,v,y-.817,y-.027,.711);
    const n=Math.ceil(v/.342),step=v/n;
    for(let i=0;i<n;i++){
      const p=z0+i*step;
      m.face([x0,y+.018,p],[x1,y+.018,p],[x1,y+.018,p+step-.028],
        [x0,y+.018,p+step-.028],tint(0x9f6c46,.928+.068*sin(i*3.722)));
    }
    for(let i=0;i<u-.24;i+=1.084)m.box(x0+i+.119,z,.141,v-.04,y-.403,y-.253,wood);
  }
  balcony(-5.26,5.26,b,3.98);
  balcony(-5.26,5.26,-3.98,a);
  balcony(-5.26,l,a,b);
  balcony(r,5.26,a,b);
  // The back is closed with plaster panels. The bays towards the pond
  // are open. The cross stair begins just inside the left-hand post.
  m.box(0,-3.325,w,.184,base,y-.264,0xd4c6a8);
  m.rect(0,-3.325,w,.228,y-.234,base);
  m.box(r+.132,walk,.184,b-a+.292,base,y-.244,0xd3c9b0);
  m.rect(r+.132,walk,.226,b-a+.316,y-.202,base);
  m.frame(r,walk,PI/2,()=>stairs(m,0,0,b-a,r-l,base,y-base,16,0x8b5338));
  const railHeight=(q)=>base+.894+(y-base)*(q-l)/(r-l);
  for(const z of [a-.023,b+.023]){
    m.beam([l,railHeight(l),z],[r,railHeight(r),z],.094,0x503227);
    m.beam([l,base+.043,z],[r,y+.071,z],.166,0x613f2b);
    for(let j=0;j<=4;j++){
      const x=l+(r-l)*j/4,h=railHeight(x);
      m.box(x,z,.091,.09,h-.91,h+.021,red);
      m.rect(x,z,.112,.134,h+.071,base);
    }
    m.rect((l+r)/2,z,r-l,.12,y+.942,base);
  }
  // The lower landing stays open. A separate rail protects the high side
  // against the rectangular void without blocking entry to the stair.
  m.frame(l-.051,walk,PI/2,()=>balustrade(m,0,0,b-a,y,3));
  for(const z of [a-.131,b+.132])balustrade(m,(l+r)/2,z,r-l,y,5);
  sides(m,w,d,3,2,(span,z,n,angle)=>{
    for(let i=0;i<n;i++) {
      const x=span*(i/n-.5);
      shaft(m,x,z,.18,cap,.218,.116,0x853d35);
      if(m.near){
        trim(m,x,z+.314,.52,.49,y-.296,y+.042,red);
        const center=x+span/(2*n);
        front(m,center,z+.039,.189,.204,.336,slate);
        front(m,center,z+.064,.111,.237,.312,0xd39d58);
      }
    }
    frieze(m,span,z,cap,n,'gallery');
    balustrade(m,0,z+(Math.abs(angle)===PI/2?.548:.466),
      Math.abs(angle)===PI/2?7.81:10.42,y,n*4);
  });
  if(m.near){
    nameBoard(m,'pavilion',D+.917,cap-.433,2.49,.831);
    for(let i=0;i<3;i++)m.box(0,D*(i-1),w+.081,.211,cap-.16,cap+.241,wood);
    for(let i=0;i<4;i++)m.box((i-1.5)*w/3,0,.184,d+.36,cap-.202,cap+.297,0x406355);
    for(let i=-11;i<=11;i++)m.box(i*.4,0,.128,d-.1,cap+.214,cap+.661,0x536e5b);
    for(const s of both)for(const t of both){
      m.beam([s*W,cap+.157,t*D],[s*6.376,cap+.947,t*4.967],.268,0x4b574d);
    }
  }
  tiledRoof(m,13.26,10.18,7.127,3.282,true,0x5f665e);
  soffit(m,0,0,13.456,10.463,cap-.708,10.934,1.014);
}

function gardenWall(m,len,h=1.77,outer=false) {
  const plank=outer?0xb7ac97:0xcfc2a7;
  m.box(0,0,len,.52,-.731,h,plank);
  m.rect(0,0,len,.676,h+.408);
  m.box(0,0,len+.043,.749,h-.047,h+.131,granite);
  for(const s of both) {
    const u=len/2+.052;
    m.face([-u,h+.118,s*.466],[u,h+.118,s*.466],[u,h+.38,0],[-u,h+.38,0],slate);
    if(!m.near)continue;
    m.frame(0,.278*s,s===1?0:PI,()=>{
      const v=outer?0x998d7d:0x988675;
      m.wall([-len/2,-.074,.008],[len/2,-.074,.008],[-len/2,.268,.008],[len/2,.268,.008],0xc8b99c,TEX.stone,len/.93,1);
      front(m,0,.023,len,h-.134,h-.086,v);
      const n=Math.ceil(len/2.673);
      for(let i=0;i<n;i++){
        front(m,len*((i+.5)/n-.5),.019,.063,.211,h-.131,v);
      }
    });
  }
  if(m.near)m.box(0,0,len+.154,.132,h+.354,h+.465,0x666459);
}
function gateLeaf(m,x,z,w,h,s) {
  m.box(x,z,w,.154,.057,h,0x893b2a);
  m.rect(x,z,w+.013,.21,h+.056);
  if(!m.near)return;
  for(let i=1;i<6;i++){
    const u=x+w*(i/6-.5);
    front(m,u,z+.094,.023,.106,h-.062,0x6d3128);
  }
  for(let j=0;j<3;j++){
    const t=h*(j+1)/4;
    m.box(x,z-.121,w,.084,t-.065,t+.065,wood);
    for(let i=0;i<5;i++){
      const a=x+w*((i+.5)/5-.5);
      front(m,a,z+.123,.068,t-.041,t+.038,0x423836);
    }
  }
  const u=x+s*w*.304,v=h*.367;
  for(let j=0;j<6;j++){
    const a=PI*j/3,b=a+PI/3;
    const p=(r,t)=>[u+r*cos(t),v+r*sin(t),z+.131];
    m.face(p(.081,a),p(.081,b),p(.049,b),p(.049,a),0x2b2c27);
  }
}
function courtyardGate(m,outer=false) {
  const span=outer?3.426:3.154,W=span*1.5,z=outer?1.414:1.204;
  const cap=outer?3.81:3.607,h=cap-.634;
  for(const s of both){
    for(let j=0;j<2;j++)gateLeaf(m,s*(span+(j-.5)*span*.465),0,span*.464,h,j===0?1:-1);
    m.frame(s*(span/2-.125),-.787,PI/2,()=>gateLeaf(m,0,0,1.55,h-.076,s));
    for(const v of both)for(const x of [s*span/2,s*W])
      shaft(m,x,v*z,.039,cap,.228,.126,outer?0x924636:0x813929);
    m.box(s*W,0,.167,z*2,.104,.313,wood);
    m.box(s*W,.061,.156,z*2,h-.118,h+.042,wood);
    if(outer)continue;
    // The projecting wing at the eastern end has three enclosed rooms.
    const len=s>0?10.641:5.263,n=s>0?3:2;
    m.frame(s*(W+len/2),0,0,()=>{
      m.box(0,0,len,2.913,-.381,3.166,0xdacdb1);
      m.rect(0,0,len,3.026,3.406);
      for(const sign of both)m.frame(0,1.463*sign,sign===1?0:PI,()=>{
        trim(m,0,.113,len,.182,.028,.289,red);
        trim(m,0,.124,len,.21,2.26,2.612,jade);
        for(let j=0;j<=n;j++){
          const x=len*(j/n-.5);
          trim(m,x,.166,.183,.179,.019,3.126,red);
          if(j===n||!m.near)continue;
          const w=len/n,center=x+w/2;
          for(let i=-2;i<=2;i++)picture(m,'flower',center+(w-.15)*i/5,.145,(w-.15)*.184,2.313,2.56,0xbca78b);
          if(sign<0){
            front(m,center,.071,1.548,.281,2.26,0x533325);
            for(const v of both)picture(m,'tan',center+v*.361,.121,.647,.37,2.149,0x665847);
          }
        }
      });
      tiledRoof(m,len+.932,4.638,3.243,1.108,false);
    });
  }
  for(const s of both)m.frame(0,0,s===1?0:PI,()=>frieze(m,2*W,z,cap,3,'gate'));
  m.box(0,0,2*W,.348,h,h+.096,wood);
  m.box(0,0,2*W,.343,cap-.21,cap-.073,wood);
  m.rect(0,0,2*W,.424,cap+.218,h-.043);
  if(m.near){
    for(let j=-23;j<=23;j+=1){
      const x=j*span/16;
      m.box(x,.203,.06,.121,h-.012,cap-.113,0x653425);
    }
    for(const t of both)m.box(0,t*.247,2*W+.136,.136,h-.021,h+.087,0x376151);
    for(let i=0;i<4;i++)m.box((i-1.5)*span,0,.26,2*z+.49,cap-.121,cap+.22,0x3f6155);
  }
  if(outer)nameBoard(m,'outer',z+1.01,cap-.131,2.147,.671);
  deck(m,0,0,2*W+.74,2*z+.481,-.226,.114,0xb5a68e);
  deck(m,0,0,span-.161,.362,.077,.174,wood);
  const w=2*W+2.25,d=2*z+3.235;
  tiledRoof(m,w,d,cap+.932,outer?1.663:1.56,false,outer?0x646560:0xc7c2a2);
  soffit(m,0,0,w+.05,d+.05,h-.113,cap+2.96,1.11);
}

// Faceted clumps of needles. Old pines in the palace garden retain a kinked
// trunk, in contrast to the tightly spaced windswept crowns on Jangdok.
function crown(m,x,z,y,r,c) {
  const n=m.near?7:5;
  m.ring(x,z,r*.34,r*.32,y-r*.39,r,r*.89,y,c,n,null);
  m.ring(x,z,r,r*.89,y,r*.46,r*.41,y+r*.54,tint(c,1.13),n);
}
function pine(m,x,z,y,h,lean,old=false) {
  const base=[x,y-.35,z], fork=[x+lean*.74,y+h*.49,z+.43], top=[x+lean,y+h*.84,z];
  const bark=0x5f5347;
  if(!m.near) {
    m.beam(base,top,h*.087,bark);
    m.ring(top[0],top[2],h*.41,h*.38,y+h*.49,h*.17,h*.16,y+h,0x36533b,5);
    return;
  }
  if(old) {
    const elbow=[x+1.21,y+h*.31,z-.48];
    m.beam(base,elbow,.81,bark,7);
    m.beam(elbow,fork,.69,bark,7);
    m.beam(fork,[x+3.38,y+h*.54,z-.74],.31,bark,6);
    crown(m,x+3.4,z-.72,y+h*.61,2.61,0x42583e);
  } else m.beam(base,fork,h*.074,bark,5);
  m.beam(fork,top,h*.061,bark,5);
  crown(m,top[0],top[2],top[1],h*.334,0x304c3c);
  for(const s of both) {
    const p=[fork[0]+s*h*.216,fork[1]+h*(s===1?.21:.08),fork[2]+s*h*.1];
    m.beam(fork,p,h*.034,bark);
    crown(m,p[0],p[2],p[1],h*.28,s===1?0x465e42:0x294437);
  }
}

// Two paving courses settle into the soil at the entrance. Keep the outer
// edge in place so the existing gate walk and the shoulder camera agree.
function paving(m,x,z,w,d,t,landing=false){
  const end=z+d/2;
  if(landing){
    const len=1.248,start=end-len;
    z-=len*.5;d-=len;
    const a=x-w*.5,b=x+w*.5;
    for(const s of both){
      const h=s===-1?.071:.037;
      m.tread(x,start+len*(.5+.25*s),w,len*.5,h);
      const u=x+s*w*.5,v=u+s*.069;
      m.face([u,-.104,start],[u,-.104,end],[u,.018,end],[u,t,start],0xb29f80);
      m.face([v,-.114,start],[v,-.114,end],[v,.019,end],[v,t+.036,start],0xbbae93);
      m.face([u-s*.069,t+.036,start],[v,t+.036,start],[v,.019,end],[u-s*.069,.019,end],0xdcd6c1);
    }
    if(!m.near)m.face([a,.018,end],[b,.018,end],[b,t,start],[a,t,start],0x98896d);
    m.face([a,-.083,end],[b,-.083,end],[b,.018,end],[a,.018,end],0x867761);
    if(m.near)m.wall([a,.022,end],[b,.022,end],[a,t+.018,start],[b,t+.018,start],0xd1c6ac,TEX.paving,w/.473,2);
  }
  deck(m,x,z,w,d,-.249,t,0xbba982,0xbeb39d);
  if(!m.near)return;
  m.wall([x-w/2,t+.018,z+d/2],[x+w/2,t+.018,z+d/2],
    [x-w/2,t+.018,z-d/2],[x+w/2,t+.018,z-d/2],0xd1c6ac,TEX.paving,w/.473,d/.626);
  const upright=w<d;
  for(const s of both)m.box(x+(upright?s*w/2:0),z+(upright?0:s*d/2),
    upright?.139:w,upright?d:.139,.018,t+.036,0xdcd6c1);
}

// Low clipped shrubs, old pines and willows give the two gardens
// different profiles. Only deciduous crowns disappear in the winter.
function spray(m,x,z,b,w,d,h,c,n=7) {
  const a=[];
  for(let i=0;i<n;i++){
    const t=i*2*PI/n,r=1+.126*sin(i*4.978+2.372*x);
    a.push([x+r*w*cos(t),b+h*(.48+.123*cos(i+z)),z+r*d*sin(t)]);
  }
  for(let i=0;i<n;i++){
    const u=a[i],v=a[(i+1)%n];
    m.tri([x+.09*w,b+h,z-.11*d],u,v,tint(c,1+.102*cos(i*5.629+x)));
    m.tri(v,u,[x,b,z],tint(c,.741+.064*cos(i*3.673+z)));
  }
}
function shrub(m,x,z,r,deciduous=false,b=0) {
  if(!m.near&&r<1.11)return;
  m.rect(x,z,r*1.682,r*1.628,b+1.33*r);
  if(deciduous&&m.near){
    const bend=[x+.076,b+r*.391,z-.044];
    bough(m,[[x,b-.062,z],bend,[x-.105,b+r*.991,z+.064]],[.066,.043,0],wood);
    for(let j=0;j<4;j++){
      const a=j*1.571+x,p=[x+.36*r*cos(a),b+r*(.62+.088*sin(j)),z+.32*r*sin(a)];
      const q=[p[0]+.181*r*cos(a+.478),p[1]+.241*r,p[2]+.216*r*sin(a+.478)];
      twig(m,bend,q,wood,.042);
      twig(m,mix(bend,q,.56),[p[0],p[1]+.13*r,p[2]-.267*r],wood);
    }
  }
  const draw=()=>{
    const hue=tint(deciduous?0x728a43:0x526d36,1+.081*sin(x*6.324+z));
    if(!m.near)return spray(m,x,z,b-.083,r*1.047,r*.96,r*1.183,hue,5);
    // The lowest course reaches the lawn. The central approach in both
    // courtyards is lined with small domes of clipped foliage.
    function pt(j,layer){
      const a=(j%8)*PI/4+x*.429+.096*layer;
      const R=r*(layer===0?.817:layer===1?1:.716)*(1+.066*cos(3*a+z));
      const h=layer===0?-.068:(layer===1?.563:.916)+.08*sin(4.23*a+z);
      return [x+R*cos(a),b+r*h,z+.91*R*sin(a)];
    }
    for(let j=0;j<8;j++){
      const c=tint(hue,1+.054*sin(j*5.487+z));
      for(let i=0;i<2;i++)m.face(pt(j,i),pt(j+1,i),pt(j+1,i+1),pt(j,i+1),tint(c,i?.98:.81));
      m.tri(pt(j,2),pt(j+1,2),[x+.057*r,b+r*1.143,z-.064*r],tint(c,1.104));
    }
  };
  if(deciduous)m.foliage(draw);else draw();
}
// A tapered limb follows one or two bends. Its narrow end converges to
// one vertex, so lifting the seasonal leaf range still leaves a fine tip.
function bough(m,nodes,radii,bark,sides=3){
  const [x,y,z]=nodes[0],[u,v,w]=nodes.at(-1);
  const a=Math.atan2(w-z,u-x),b=Math.atan2(v-y,hypot(u-x,w-z));
  const p=(j,i)=>{
    const [x,y,z]=nodes[j],r=radii[j],t=i*2*PI/sides+.48;
    const s=r*sin(t),c=r*cos(t);
    return [x-c*sin(a)-s*cos(a)*sin(b),y+s*cos(b),z+c*cos(a)-s*sin(a)*sin(b)];
  };
  for(let i=0;i<sides;i++){
    const c=tint(bark,.927+.118*cos(2*PI*i/sides+.714));
    for(let j=1;j<nodes.length;j++){
      const a=p(j-1,i),b=p(j-1,i+1);
      if(!radii[j])m.tri(a,b,nodes[j],c);
      else m.face(a,b,p(j,i+1),p(j,i),c);
    }
  }
}
// Two intersecting tapered faces keep fine twigs visible from either side.
// Their bases span at least two 2 cm mesh units after quantisation.
function twig(m,p,q,bark,r=.029){
  const [x,y,z]=p,a=Math.atan2(q[2]-z,q[0]-x);
  const b=Math.atan2(q[1]-y,hypot(q[0]-x,q[2]-z));
  const u=r*sin(a),v=r*cos(a),h=r*cos(b);
  m.tri([x+u,y,z-v],[x-u,y,z+v],q,bark);
  m.tri([x-v*sin(b),y+h,z-u*sin(b)],[x+v*sin(b),y-h,z+u*sin(b)],q,bark);
}

// Broad, uneven pads on the courtyard pines. Three staggered rings give
// each pad a curved shoulder and a fully closed, rounded underside.
function pineTuft(m,x,z,y,rx,rz,h,c,n=9){
  const phase=x*.931+z*.745;
  const P=(i,j)=>{
    const a=(i%n)*2*PI/n+phase+j*.087;
    const r=[.651,1,.743][j]*(1+.073*sin(3*a+z)+.047*cos(4*a+x));
    const t=[-.349,.043,.362][j]+.081*cos(2*a+phase)+.045*sin(4*a+z);
    return [x+rx*r*cos(a),y+h*t,z+rz*r*sin(a)];
  };
  const low=[x+.042*rx,y-.459*h,z+.038*rz],top=[x-.074*rx,y+.51*h,z+.026*rz];
  for(let i=0;i<n;i++){
    const hue=tint(c,.991+.054*cos(i*4.697+phase));
    m.tri(low,P(i,0),P(i+1,0),tint(hue,.815));
    m.face(P(i,0),P(i+1,0),P(i+1,1),P(i,1),tint(hue,.876));
    m.face(P(i,1),P(i+1,1),P(i+1,2),P(i,2),hue);
    m.tri(P(i,2),P(i+1,2),top,tint(hue,1.082));
  }
}
function gardenPine(m,x,z,h,sway) {
  if(!m.near)return pine(m,x,z,0,h,sway);
  m.rect(x+sway*.24,z+.21,.841+Math.abs(sway*.43),.931,h*.72);
  soffit(m,x+sway*.827,z,h*1.106,h*.971,h*.252,h*1.047,1.91);
  const bark=0x584b3c,root=[x,-.311,z];
  const crook=[x+sway*.384,h*.323,z+.168],fork=[x+sway*.714,h*.495,z+.44];
  const elbow=[x+sway*.69,h*.683,z-.073],peak=[x+sway,h*.853,z];
  bough(m,[root,crook,fork,elbow,peak],[.036,.029,.024,.02,.014].map(k=>k*h),bark,6);
  pineTuft(m,peak[0],z,peak[1],h*.337,h*.302,h*.31,0x304e39,11);
  for(const s of both){
    const a=z*.087+.714;
    const p=[fork[0]+s*h*.227*cos(a),fork[1]+h*(s===1?.201:.094),fork[2]+s*h*.183*sin(a)];
    const k=mix(fork,p,.523);
    k[1]-=.048*h;
    bough(m,[fork,k,p],[.149,.096,.044],bark,4);
    const c=s===1?0x465e42:0x344e36;
    pineTuft(m,p[0],p[2],p[1],h*.262,h*.239,h*.211,c);
    const q=[p[0]-.185*h*s*sin(a),p[1]-.034*h,p[2]+.172*h*s*cos(a)];
    bough(m,[k,q],[.073,0],bark);
    pineTuft(m,q[0],q[2],q[1],h*.164,h*.15,h*.158,tint(c,1.058),7);
  }
}
function willow(m,x,z,h,lean,b=0){
  const root=[x,b-.166,z],p=[x+lean*.66,b+h*.401,z+.277],bark=0x645748;
  m.rect(x+.336*lean,z+.118,.648+Math.abs(.586*lean),.811,b+h*.547);
  soffit(m,x+lean,z,h*.973,h*.968,b+h*.226,b+h*1.034,1.513);
  const waist=[x+lean*.217,b+h*.256,z+.237],leader=[x+lean*.799,b+h*.554,z+.117];
  const end=[x+lean*.834,b+h*.747,z-.267];
  if(m.near)bough(m,[root,waist,p,leader,end],[.252,.194,.171,.092,0],bark,6);
  else bough(m,[root,p],[.264,.166],bark,4);
  const n=m.near?7:3;
  for(let i=0;i<n;i++){
    const t=i*2*PI/n+.321*sin(x+z)+.119*sin(i*7.119-x);
    const r=h*(.173+.075*sin(4*i)),u=x+lean+r*cos(t),v=z+r*sin(t);
    const y=b+h*(.784+.111*sin(7*i+.692*z));
    const split=[u,y,v];
    if(m.near){
      // The main limbs leave the trunk at different heights. Each ends
      // in an ascending fork and a pair of slender drooping switches.
      const foot=mix(p,leader,(i*3%7)/7),s=i%2?1:-1;
      const bend=mix(foot,split,.357),knuckle=mix(foot,split,.758);
      bend[0]+=.256*s*sin(t);bend[2]-=.277*s*cos(t);
      knuckle[0]+=.218*cos(t);knuckle[2]+=.166*sin(t);
      const at=(q,a,r,d)=>[q[0]+r*h*cos(a),q[1]+h*d,q[2]+r*h*sin(a)];
      const tip=at(split,t+.417*s,.064,.057+.067*sin(i+z));
      bough(m,[foot,bend,knuckle,split,tip],[.114,.088,.067,.036,0],bark,4);
      const left=at(bend,t+1.044*s,.102,.114);
      const spur=at(left,t+.72*s,.112,.127+.073*cos(i+x));
      bough(m,[bend,left,spur],[.062,.046,0],bark);
      twig(m,left,at(left,t+1.376*s,.097,.054),bark);
      twig(m,mix(left,spur,.461),at(left,t-.107*s,.077,.153),bark);
      for(const k of both){
        const a=t+k*.863;
        const branch=at(knuckle,a,.112,.046+.065*sin(i*x+k));
        const drop=at(branch,a-.263*k,.074,-.095-.046*cos(i+z+k));
        bough(m,[knuckle,branch,drop],[.054,.033,0],bark);
        twig(m,branch,at(branch,a+.547*k,.066,.061),bark);
        twig(m,mix(branch,drop,.361),at(branch,a+.374*k,.082,-.145),bark);
        twig(m,split,at(split,t+.931*k,.081,.068+.062*sin(i+2.74*k)),bark);
      }
    }else bough(m,[p,split],[.125,0],bark);
    m.foliage(()=>{
      const green=tint(0x658442,1+.107*sin(i*3.612+x));
      spray(m,u,v,y-h*.258,.199*h,.226*h,.343*h,green,m.near?7:4);
      if(!m.near)return;
      for(let j=-2;j<=2;j++){
        const a=t+j*.542;
        const out=[u+.153*h*cos(a),y-h*(.353+.09*sin(j*5.797+i*2.741)),v+.154*h*sin(a)];
        const l=[u+.146*h*cos(a+.273),y-.093*h,v+.159*h*sin(a+.273)];
        const r=[u+.148*h*cos(a-.263),y-.091*h,v+.158*h*sin(a-.263)];
        const mid=[u+.201*h*cos(a),y-.233*h,v+.211*h*sin(a)];
        m.tri(l,r,mid,tint(green,1.039+.145*sin(j*4.223)));
        m.tri(l,mid,out,tint(green,.921+.112*sin(j*4.518)));
        m.tri(mid,r,out,tint(green,.769+.112*sin(j*2.41)));
      }
    });
  }
}
function oldPine(m){
  // The low, crooked pine bends back over its round stone bed. A long
  // propped branch runs out almost horizontally towards the garden walk.
  const bark=0x574238;
  if(!m.near){
    m.beam([4.52,.03,4.62],[6.514,4.627,4.33],.683,bark);
    m.beam([6.104,2.836,4.026],[1.124,1.546,5.812],.267,bark);
    spray(m,6.428,3.644,2.622,3.14,2.59,3.17,0x415834);
    spray(m,1.624,5.133,1.15,2.947,2.844,1.52,0x576d36);
    return;
  }
  m.box(5.46,4.81,13.321,9.92,-.083,.031,0xb6a581,0,1,1,0xb9aa84);
  m.disc(4.52,4.62,2.354,-.194,.115,0xad9e7f,18);
  m.ring(4.52,4.62,2.393,2.393,.074,2.326,2.326,.198,0xd2c9b5,22);
  m.disc(4.52,4.62,2.073,.184,.214,0xab9472,20);
  for(let j=0;j<34;j++){
    const a=j*PI/17;
    m.frame(4.52+2.33*sin(a),4.62+2.33*cos(a),-a,()=>{
      for(const s of both){
        m.face([0,.223,-.12],[0,.223,.084],[s*.209,.175,.084],[s*.209,.175,-.12],white);
        m.face([0,.223,.084],[s*.209,.175,.084],[s*.209,.113,.084],[0,.113,.084],0xc1bfad);
      }
    });
  }
  m.rect(5.562,4.753,6.16,4.34,4.673);
  m.rect(2.512,5.2,5.144,5.78,4.234);
  const foot=[4.52,.173,4.62],knee=[5.123,1.384,4.911],elbow=[6.104,2.836,4.026],up=[6.514,4.627,4.33];
  m.beam(foot,knee,.806,bark,8);
  m.beam(knee,elbow,.611,bark,8);
  m.beam(elbow,up,.471,bark,7);
  const low=[4.121,1.083,5.711],reach=[2.314,1.124,6.131],west=[.712,1.663,4.347];
  m.beam(elbow,low,.328,bark,6);
  m.beam(low,reach,.244,bark,6);
  m.beam(reach,west,.189,bark,6);
  if(m.near)for(const p of [reach,low,up]){
    const [x,y,z]=p;
    m.beam([x+.38,.05,z+.345],p,.126,wood);
    m.beam([x-.392,.05,z-.28],p,.119,wood);
  }
  const tips=[
    [up,5.46,3.81,5.27,2.33],[up,7.77,4.53,4.94,1.687],
    [elbow,7.18,2.848,3.62,1.628],[elbow,4.916,2.233,3.747,1.351],
    [west,.611,3.668,2.326,1.551],[west,1.945,4.842,2.146,1.953],
    [reach,1.776,7.06,1.69,2.114],[low,3.219,6.451,2.143,1.731],
  ];
  for(const [p,x,z,y,r]of tips){
    m.beam(p,[x,y,z],.178,bark);
    pineTuft(m,x,z,y,r,r*.79,.659*r,0x435d37,10);
    for(let j=0;j<3;j++){
      const a=j*2.398,r0=r*(.46+.18*sin(j*4.713+x));
      pineTuft(m,x+.517*r*cos(a),z+.421*r*sin(a),y+.079,r0,r0*.91,r0*.542,0x55713d,7);
    }
  }
  // The light edging is visible from the porch on both sides of the tree.
  for(const [x,z,len,a] of [[-1.216,4.81,10,PI/2],[5.46,-.194,13.42,0],
    [5.46,9.814,13.42,0],[12.144,4.81,10,PI/2]])m.frame(x,z,a,()=>{
    m.rect(0,0,len,.143,.583);
    m.box(0,0,len,.112,-.039,.139,white);
    // White scalloped edging with real openings, visible at eye height
    // in both the 2014 and 2015 photographs of the pine.
    const n=Math.round(len/.568),w=len/n;
    for(let i=0;i<n;i++){
      const mid=(i/n-.5)*len+w/2;
      const edge=(j,r=false)=>{
        const a=j*PI/4,s=.937+.102*sin(5*a);
        return [mid+cos(a)*(r?.087:s*.545*w),.268+sin(a)*(r?.084:s*.223),.018];
      };
      for(let j=0;j<8;j++){
        const a=edge(j),b=edge(j+1);
        m.face(a,b,edge(j+1,true),edge(j,true),0xe9e2d3);
        if(j<4)m.face(a,b,[b[0],b[1],-.08],[a[0],a[1],-.08],white);
      }
    }
  });
  m.box(.184,1.153,1.12,.167,-.048,.989,0xd9d5c6);
  m.rect(.184,1.153,1.17,.212,1.016);
  if(m.near)for(let i=0;i<7;i++)front(m,.176,1.261,.823-.083*sin(i),.278+.077*i,.298+.077*i,0x897e67);
}

// The pond view shows a short bridge, an island with stone seats, willows
// and a low masonry edge. The outline and approach to the island are inferred.
function gardenPond(m){
  const x0=5.413,x1=31.28,z0=38.516,z1=54.007;
  const cx=17.84,bw=2.304,l=15.232,r=24.418,u=43.782,v=50.314;
  const mid=(x0+x1)/2,depth=(z0+z1)/2;
  m.box(mid,depth,x1-x0,z1-z0,-.388,.061,0x497272);
  for(const [x,z,w,a]of [[mid,z0,x1-x0,0],[mid,z1,x1-x0,0],
    [x0,depth,z1-z0,PI/2],[x1,depth,z1-z0,PI/2]]){
    m.frame(x,z,a,()=>{
      m.box(0,0,w,.317,-.183,.155,0x999580);
      if(!m.near)return;
      const n=Math.ceil(w/.816);
      for(let j=0;j<n;j++){
        const p=(j/n-.5)*w,q=p+w/n-.036,c=tint(0xb3ad9a,1+.107*sin(j*4.64+w));
        m.face([p,.179,-.183],[p,.179,.183],[q,.179,.183],[q,.179,-.183],c);
      }
    });
  }
  deck(m,(l+r)/2,(u+v)/2,r-l,v-u,.021,.226,0x898672,0x7b8b4a);
  // Reserve all water except the narrow bridge and the dry island.
  const water=(a,b,c,d)=>m.rect((a+b)*.5,(c+d)*.5,b-a,d-c,.766);
  water(x0,l,z0,z1);water(r,x1,z0,z1);water(l,r,v,z1);
  water(l,cx-bw/2,z0,u);water(cx+bw/2,r,z0,u);
  const N=m.near?11:5,span=u-z0,step=span/N;
  const top=f=>.106+.096*f+.539*sin(PI*f);
  for(let j=0;j<N;j++){
    const p=z0+j*step,q=p+step,y=top((j+.5)/N);
    deck(m,cx,(p+q)/2,bw,step,.034,y,j%2?0x7c5744:0x72503a,0x8c6951);
    if(m.near)m.face([cx-bw/2,y+.016,p],[cx+bw/2,y+.016,p],
      [cx+bw/2,y+.016,q-.034],[cx-bw/2,y+.016,q-.034],j%2?0xa8876b:0x96765c);
  }
  for(const s of both){
    const x=cx+s*(bw/2-.045);
    m.rect(x,(u+z0)/2,.157,span+.139,1.643);
    if(!m.near)continue;
    for(let i=0;i<=6;i++){
      const t=i/6,a=z0+span*t,b=a+span/6;
      const y=top(t)+.719,y1=top(t+1/6)+.719;
      m.box(x,a,.116,.126,top(t)-.041,y+.073,wood);
      if(i<6)m.beam([x,y,a],[x,y1,b],.097,0x573828);
    }
  }
  willow(m,21.926,48.14,9.304,-.62,.226);
  willow(m,4.332,50.713,9.967,.716);
  willow(m,28.436,35.764,9.722,1.062);
  if(!m.near)return;
  // Irregular courses along the low face of the planted island.
  for(const [x,z,len,a] of [[(l+r)/2,v,r-l,0],[(l+r)/2,u,r-l,PI],
    [l,(u+v)/2,v-u,PI/2],[r,(u+v)/2,v-u,-PI/2]])m.frame(x,z,a,()=>{
    const n=Math.ceil(len/.73);
    for(let i=0;i<n;i++){
      const x=len*(i/n-.5),t=x+len/n-.029;
      const h=.248+.031*sin(4.131*i+len),p=.081+.036*cos(7.23*i+len);
      const c=tint(0xa6a28c,1+.146*sin(3.831*i+len));
      m.face([x,.06,p],[t,.06,p],[t,h,p],[x,h,p],tint(c,.692));
      m.face([x,h,p],[t,h,p],[t,h,-.15],[x,h,-.15],c);
    }
  });
  for(const [x,z,a]of [[19.742,49.335,0],[23.318,45.771,PI/2]]){
    m.frame(x,z,a,()=>{
      m.box(0,0,1.84,.538,.597,.731,0xc4b9a7);
      m.rect(0,0,1.92,.613,.861);
      if(m.near)for(const s of both)m.box(s*.61,0,.182,.439,.214,.598,ash);
    });
  }
  // Small bands of reflected sky leave the adjacent island edges legible.
  for(let i=0;i<87;i++){
    const x=18.2+11.62*sin(i*4.214),z=46.24+6.774*cos(2.807*i);
    if(x>14.26&&x<25.4&&z<50.92)continue;
    const w=.354+.177*sin(i*4.887),d=.059+.024*cos(i*3.973);
    m.face([x-w,.087,z],[x+.143,.087,z+d],[x+w,.087,z+.052],[x-.164,.087,z-d],
      i%5===0?0x90b0a0:i%2?0x789286:0x346267);
  }
  for(let i=0;i<68;i++){
    const x=10.291+3.785*sin(i*4.45)+.39*cos(i*1.14),z=45.91+5.054*cos(i*3.217);
    const r=.143+.072*sin(i*1.21),f=.087+i*.000663;
    m.tri([x-r,f,z-r*.71],[x+r,f,z-r*.45],[x+.069,f,z+r],i%2?0x657e47:0x60773c);
    if(i%8===0)m.tri([x-.08,f,z],[x+.099,f,z],[x,f+.145,z+.086],0xe8b4a9);
  }
}
function palaceGarden(m){
  oldPine(m);
  gardenPond(m);
  for(const [x,z,h,t]of [[-17.94,4.291,8.241,1.287],[-11.63,11.394,7.81,-.74],
    [18.59,11.179,9.45,.95],[-14.288,26.311,9.448,1.521],[-11.243,34.698,8.823,-.83],
    [21.474,26.487,8.659,.67],[-18.641,38.313,7.13,.72],[-10.722,50.803,8.024,-.854],
    [17.34,-12.762,7.954,.71],[-7.61,-35.37,9.836,1.057],[-19.511,-26.937,8.61,.51]])
    gardenPine(m,x,z,h,t);
  for(const [x,z,h,a]of [[-12.57,57.41,9.452,-1.063],[.049,51.507,10.113,.897],
    [18.213,4.352,8.272,-.652],[-19.22,-6.797,8.311,.56]])willow(m,x,z,h,a);
  for(let i=0;i<8;i++)shrub(m,-7.83,-4.151+i*2.296,.952+.082*sin(i));
  for(const s of both){
    const x=-4.8+3.078*s;
    for(const z of [20.133,25.826,28.446,36.641,39.166])shrub(m,x,z,.986+.151*cos(z*2.76+s));
  }
  for(const [x,z,r]of [[-13,8.1,1.37],[-16,9.236,1.33],[-11,29.561,1.409],
    [11.37,25.583,1.416],[13.752,25.016,1.03],[14.831,26.733,1.28],
    [-10.96,24.164,1.315],[-11.328,28.094,1.271],[-14.82,33.244,1.183],
    [-11.728,38.29,1.422],[-14.771,29.468,1.627],[-16.382,38.229,1.737],
    [8.827,-29.712,1.068],[15.747,-30.389,1.037],[16.463,-28.255,1.123],
    [6.307,-16.723,1.631],[4.257,-18.548,1.381],[-20.418,-12.137,1.71]])
    shrub(m,x,z,r,true);
}
function officeGarden(m){
  // Low horizontal kerbs, a cropped central path and the pair of shrubs
  // are visible in front of the governor's office in the published views.
  for(const s of both) {
    const x=s*8.55-.78;
    m.box(x,-7.5,12.74,3.93,-.19,.162,0xbca88b,0,1,1,0x839761);
    for(let i=-2;i<=2;i++)shrub(m,x+i*2.54,-6.83,i%2?.911:1.126,i%2===0,.162);
    m.box(x,3.78,12.84,.29,-.19,.132,0xbba688);
    for(let i=-1;i<=1;i++)shrub(m,x+i*3.482,2.63,.932,i!==0);
  }
  m.box(13.97,-9.92,1.47,.175,.85,1.98,0xe1dac9);
  m.rect(13.97,-9.92,1.579,.289,2.051);
  for(const s of both)m.box(13.97+s*.65,-9.92,.086,.17,-.41,2.02,slate);
  if(m.near)for(let i=0;i<6;i++)front(m,13.97,-9.795,1.09-sin(i)*.084,1.02+.123*i,1.048+.123*i,0xaaa393);
  gardenPine(m,17.91,-15.3,7.85,-1.42);
  gardenPine(m,-23,-24,9.44,1.28);
  willow(m,-27.724,-28.331,8.67,1.418);
  willow(m,17.688,-25.624,8.246,-.875);
  for(const [x,z,r]of [[-20.722,-18.273,1.191],[-23.122,-19.533,1.06],
    [-32.4,3.121,1.22],[-34.724,3.342,1.116],[17.74,-3.433,1.417]])
    shrub(m,x,z,r,true);
}

export function hpalace(m) {
  // Preserve the four OSM buildings, including the named w253225229.
  // The outer gate is the midpoint of the two reported axial distances
  // from the inner gate and main shrine. Its own footprint is unmapped.
  m.frame(-4.8,-16,0,()=>timberHall(m,15,9.15,5,3,'shrine'));
  m.frame(11.65,-37.22,0,()=>timberHall(m,8.9,6.3,3,3,'ian'));
  m.frame(-4.8,16.8,0,()=>courtyardGate(m));
  m.frame(-4.8,43.4,0,()=>courtyardGate(m,true));
  m.frame(6.95,33.02,0,()=>pondPavilion(m));
  for(const x of [-23.6,23.6])m.frame(x,-16,PI/2,()=>gardenWall(m,65.6));
  m.frame(0,-48.8,0,()=>gardenWall(m,47.2));
  m.frame(-19.2,16.8,0,()=>gardenWall(m,8.8));
  m.frame(17.11,16.8,0,()=>gardenWall(m,12.98));
  m.frame(-16.72,43.4,0,()=>gardenWall(m,13.76,1.945,true));
  m.frame(1.241,43.4,0,()=>gardenWall(m,1.852,1.945,true));
  m.frame(2.166,49.8,PI/2,()=>gardenWall(m,12.8,1.945,true));
  m.frame(17.343,56.2,0,()=>gardenWall(m,30.36,1.945,true));
  // Paved apron in front of the sign. Clipped bushes start beyond the
  // outer gate and border the narrower path to the inner gate.
  deck(m,-4.8,49.55,13.58,10.58,-.164,.043,0xa79879,0xb9ad93);
  paving(m,-4.8,25.59,3.36,68.09,.079,true);
  paving(m,-.877,32.155,4.85,2.12,.072);
  palaceGarden(m);
}

export function sonhwa(m) {
  // The eight by four bay office and the enclosed Jingchong annex retain
  // the bearings and the spacing of w398051839 and w398051841.
  m.frame(-.78,-21.8,0,()=>timberHall(m,24.25,13.28,8,4,'governor'));
  m.frame(-29.02,-8.6,-9.72*DEG,()=>timberHall(m,14.34,7.44,6,3,'annex'));
  paving(m,-.8,2.48,3.56,29.62,.088);
  paving(m,-15.15,-.05,25.19,2.22,.073);
  m.frame(21,-15,PI/2,()=>gardenWall(m,37,1.45));
  m.frame(-7.52,-33.4,0,()=>gardenWall(m,57,1.48));
  officeGarden(m);
}

// Wonsan. The first point joins the footpath at w300974598 in
// lighthouse coordinates. The next span and breakwater follow w300974598,
// w300974597 and w301136625. A flattened curb leaves the fishing bays open.
const blue=0x428595, concrete=0xbdb9b0, metal=0x394951;
const approach=[[-478.54,-68.68],[-431.03,-61.87],[-90.13,-14.67],[-22.95,-5.67]];
function rail(m,x,z,len,y,step=2.72) {
  m.box(x,z,len,.114,y+.98,y+1.1,blue);
  m.rect(x,z,len,.14,y+1.1);
  if(!m.near)return;
  m.box(x,z,len,.072,y+.51,y+.58,blue);
  const n=Math.ceil(len/step);
  for(let i=0;i<n;i++)m.box(x+len*(i/n-.5),z,.108,.126,y,y+1.1,blue);
}
function seabridge(m,len) {
  deck(m,0,0,len+.34,4.16,-.47,0,ash,concrete);
  for(const s of both) {
    const x=s*len*.326;
    rail(m,0,s*1.98,len+.36,0,2.25);
    m.box(x,0,1.92,5.41,-5.31,-.36,ash);
    m.box(x,0,.82,5.21,5.48,6.12,metal);
    for(const j of both)m.box(x,2.28*j,.82,.61,-.6,6.04,metal);
    const z=s*2.13;
    const at=i=>[len*.326*i/6,3.42+2.56*(i/6)**2,z];
    for(let i=-6;i<6;i++) {
      m.beam(at(i),at(i+1),.116,metal);
      if(m.near)m.beam(at(i),[at(i)[0],.17,z],.071,metal);
    }
    for(const j of both)m.beam(at(j*6),[len*j*.49,.42,z],.13,metal);
  }
}
function seawall(m) {
  line(m,approach[0],approach[1],len=>seabridge(m,len));
  for(let i=2;i<approach.length;i++)line(m,approach[i-1],approach[i],len=>{
    deck(m,0,0,len+.26,4.64,-4.46,0,ash,concrete);
    m.box(0,0,len+.19,4.9,-.51,-.04,granite,TEX.stone,5.3,1);
    // Widenings in the OSM pier outline.
    const bays=i===2?[[0,14.7,2.65],[81.2,90.1,3.18]]:[];
    for(const [a,b,d] of bays)deck(m,(a+b-len)/2,2.22+d/2,b-a,d+.2,-4.4,0,ash,concrete);
    for(const s of both) {
      const curb=(a,b)=>{
        if(b<=a)return;
        const x=(a+b-len)/2;
        m.box(x,s*2.21,b-a,.23,-.04,.2,granite);
        m.rect(x,s*2.21,b-a,.18,.94);
      };
      let end=0;
      if(s===1)for(const [a,b,d] of bays) {
        curb(end,a);
        rail(m,(a+b-len)/2,2.25+d,b-a,0);
        for(const j of [a,b])m.frame(j-len/2,2.23+d/2,PI/2,()=>rail(m,0,0,d,0));
        end=b;
      }
      curb(end,len-1.7);
    }
    if(m.near) {
      const n=Math.ceil(len/19);
      for(let j=0;j<n;j++) {
        const x=len*((j+.5)/n-.5);
        m.disc(x,-1.95,.091,0,3.18,blue,6);
        m.disc(x,-1.95,.22,.03,.41,blue,6);
        m.ring(x,-1.95,.16,.16,3.04,.34,.34,3.37,0xe7debb,7);
        m.ring(x,-1.95,.34,.34,3.37,.17,.17,3.64,0xf7edd3,7);
      }
    }
  });
}

// w300974599 and w300974601, simplified. Heights on the wooded slope are
// estimates. The hills stop short of both the lower walk and upper steps.
function skerry(m) {
  const edge=[[-22,-15],[-27,8],[-23,20],[-28,25],[-19,32],[-3,34],[4,32],
    [3,29],[12,26],[18,16],[23,13],[25,0],[22,-12],[22,-21],[19,-35],
    [10,-41],[-5,-42],[-15,-34],[-20,-25]];
  for(let i=0;i<edge.length;i++) {
    const p=(k,y,s)=>[s*edge[k%edge.length][0],y,s*edge[k%edge.length][1]];
    m.face(p(i,-5,1.11),p(i+1,-5,1.11),p(i+1,-.16,1),p(i,-.16,1),i%2?0x8b725a:0x776251);
    m.tri(p(i,-.16,1),p(i+1,-.16,1),[0,-.16,0],0x6c7049);
    if(m.near) {
      const [x,,z]=p(i,-1.81,1.04);
      m.ring(x,z,3.44,3.62,-3.95,1.22,1.87,-.49-(i%3)*.45,0x897762,5);
    }
  }
  const shoal=[[-90,-9],[-69,2.4],[-27,7.7],[-20,-26],[-33,-16],[-37,-12]];
  for(let i=0;i<shoal.length;i++){
    const [x,z]=shoal[i], [u,v]=shoal[(i+1)%shoal.length];
    m.tri([x,-3.02,z],[u,-3.02,v],[-32,-.9,-8],0xc7ac7c);
  }
  const outline=[[-8,-10],[-11,-27],[-1,-32],[11,-28],[15,-18],[18,3],
    [9,17],[-.4,17],[-2,8],[-6.08,5.6],[-7,-1.1]];
  const contour=outline.map(([x,z],i)=>{
    const p=[x,-.12,z], q=[Math.max(-5.1,Math.min(5.1,x)),9.68,Math.max(-5.4,Math.min(5.4,z))];
    // Spread the upper edge over the whole terrace instead of collapsing
    // adjacent pieces into the same corner of the landing.
    if(i===1)q[0]=-3.7;
    if(i===3)q[0]=3.37;
    if(i===4)q[2]=-5.19;
    if(i===6)q[2]=5.05;
    if(i===8)q[0]=-2.7;
    const r=mix(p,q,.51);r[1]+=1.06;
    return [p,r,q];
  });
  for(let i=0;i<contour.length;i++) {
    const q=contour[i], r=contour[(i+1)%contour.length];
    for(let j=0;j<2;j++)m.face(q[j],r[j],r[j+1],q[j+1],j?0x4f5a3c:0x7c6e50);
    if(i<=7) {
      const [x,y,z]=q[1];
      pine(m,x,z,y,5.23+(i%3)*.83,1.4-i%2);
    }
  }
  // The skerry is wooded down to the rim. The thickets stop short of
  // the switchback so that neither landing is masked at eye height.
  const brush=[[-17.65,-5,2.7],[-15.45,-14,5],[-13,-20,4.53],[-8,-24,6.13],[-2,-30,5.62],
    [6,-28,5.61],[13,-21,4.1],[14,-12,4.6],[16,-3,4.38],[16,5,3.08],[11,10,4.91],
    [5,17,3.82],[-2,21,3.79],[-10,21,3.41],[-16,21,2.87],[-18,6,3.73],[-17,1,4.78],
    [-13,-8,4.84],[-8,-14,7.21],[4,-18,8.67],[9,-10,7.62],[10,1,7.14],[5,10,7.65]];
  for(let i=0;i<brush.length;i++) {
    const [x,z,y]=brush[i],r=3.96+.53*cos(i*3.1);
    const c=tint(0x33523a,.88+.23*sin(i*5));
    m.ring(x,z,r,r,-.18,r*.66,r*.63,y,c,6);
    if(m.near) {
      crown(m,x+.62,z-.21,y,r,tint(c,1.12));
      crown(m,x-.46,z+.35,y+2.45,r*.86,c);
    }
  }
  for(const [x,z,h] of [[-16,-9,9.2],[-19,1,8.8],[-17.51,7,9.8],[-15,-22,8.9],
    [-2,-33,10.28],[11,-30,8.54],[20,-4,9.71],[11,17,9.78],[-2,23,7.54],[-14,22,8.62]])pine(m,x,z,-.09,h,1.6);
}

// Rebuild the seaside walk on piles. The west return connects the two
// mapped ends of w300994002 and w300994001 into one continuous circuit.
function islandWalk(m) {
  const shore=[approach[3],[-24.19,1.07],[-24.33,8.04],[-22.9,12.31],
    [-22.84,24.24],[-17.59,26.74],[-11.77,27.75],[-4.63,28.13],[-.65,27.82],
    [5.74,25.1],[11.77,20.56],[15.09,14.18],[21.98,11.62],[23.47,-.77],
    [20.87,-10.9],[17.52,-26.4],[12.66,-31.12],[6.43,-35.14],[-.13,-36.97],
    [-6.36,-35.12],[-11.26,-31.15],[-17.88,-21.28],approach[3]];
  for(let i=1;i<shore.length;i++)line(m,shore[i-1],shore[i],len=>{
    deck(m,0,0,len+.93,3.42,-.61,0,ash,concrete);
    const inset=i===1||i===shore.length-1;
    rail(m,inset?(i===1?1.5:-1.5):0,1.6,inset?len-3.2:len+.48,0);
    if(m.near) {
      m.disc(0,1.19,.46,-4.34,-.55,ash,7);
      m.box(0,1.16,1.29,1.2,-1.21,-.56,concrete);
    }
  });
  deck(m,-23.36,-5.67,5.17,5.16,-.65,0,ash,concrete);
  deck(m,-22.37,12.31,4.3,3.42,-.65,0,ash,concrete);
  if(m.near) {
    m.box(-25.22,-7.54,.42,1.56,-.18,2.21,white);
    m.box(-25.47,-7.54,.12,1.36,.89,1.93,0x437377);
    m.box(-25.22,-7.54,.83,1.85,2.21,2.42,granite);
    m.rect(-25.22,-7.54,.55,1.56,2.21);
  }
}

// w300994001 turns back twice before reaching the light. Resting pads keep
// the two stair rails apart at the corners, with a maximum 18 cm riser.
function lightSteps(m) {
  const route=[[-21.86,12.56,0],[-13.17,14.4,14],[-4.85,12.24,13],
    [-5.02,9,0],[-10.2,7.36,6],[-9.85,.5,11],[-5.6,-4.49,10]];
  const half=1.21;
  let y=0;
  for(let i=0;i<route.length;i++) {
    const [x,z,count]=route[i], rise=count*.18;
    if(i)line(m,route[i-1],[x,z],len=>{
      const d=len-2*half+.12, n=m.near?Math.max(1,count):Math.max(1,Math.ceil(count/3));
      for(let j=0;j<n;j++) {
        const h=y+rise*(j+1)/n;
        deck(m,(j+.5)*d/n-d/2,0,d/n,2.28,-.25,h,0x8b816e,j%2?0xc6b8a6:0xb8ac9e);
      }
      for(const s of both) {
        const z=s*1.09;
        m.beam([-d/2,y+1,z],[d/2,y+rise+1,z],.14,blue);
        m.rect(0,z,d,.13,y+rise+1);
        if(m.near)for(let j=0;j<=3;j++) {
          const h=y+rise*j/3;
          m.box(d*(j/3-.5),z,.13,.13,h-.18,h+1.05,blue);
        }
      }
    });
    y=Math.round(100*(y+rise))/100;
    deck(m,x,z,2*half+.3,2*half+.3,-.24,y,0x807a67,concrete);
  }
}

function lantern(m) {
  // NGA 16340. Concrete cylinder, narrow stair slits and two separate
  // galleries. The white lantern centre is 25 m above the water.
  const n=m.near?22:10, plaster=0xf2f0e5;
  m.ring(0,0,2.38,2.38,9.72,2.02,2.02,18.74,plaster,n);
  m.disc(0,0,2.71,9.72,10.16,granite,n);
  m.rect(0,0,4.64,4.64,19.1);
  m.ring(0,0,2.05,2.05,18.68,3.07,3.07,19.5,plaster,n);
  m.disc(0,0,3.3,19.46,19.84,plaster,n);
  m.disc(0,0,1.95,19.81,20.99,white,n);
  m.ring(0,0,1.86,1.86,20.95,1.86,1.86,22.63,0xffedbf,n,0xd7d4b8);
  for(let i=0;i<n;i++) {
    const p=(j,y,r)=>[r*sin(2*PI*j/n),y,r*cos(2*PI*j/n)];
    m.beam(p(i,20.91,3.18),p(i+1,20.91,3.18),.075,metal);
    if(!m.near)continue;
    m.beam(p(i,19.84,3.18),p(i,20.91,3.18),.064,metal);
    m.beam(p(i,20.98,1.9),p(i,22.61,1.9),.068,metal);
    m.beam(p(i,20.4,3.18),p(i+1,20.4,3.18),.062,metal);
  }
  m.disc(0,0,2.42,22.56,22.84,metal,n);
  m.ring(0,0,2.4,2.4,22.83,1.7,1.7,23.78,0xabaca6,n,null);
  m.ring(0,0,1.7,1.7,23.78,.41,.41,24.36,0xccc9bb,n);
  m.disc(0,0,.12,24.3,25.08,metal,7);
  for(const s of both) {
    m.frame(0,s*2.11,s===1?0:PI,()=>{
      for(let i=0;i<2;i++) {
        m.box(.17,.09-i*.11,.54,.33,11.51+i*3.31,14.07+i*3.31,metal);
        if(m.near)m.box(.17,.14-i*.11,.7,.53,11.36+i*3.31,11.53+i*3.31,granite);
      }
    });
  }
  m.frame(-2.29,0,PI/2,()=>{
    m.box(0,.05,1.2,.28,9.72,12.12,0x54686a);
    m.box(0,.27,1.93,.98,12.11,12.38,white);
    m.box(0,.2,1.51,.54,9.72,9.94,granite);
  });
}

export function jangdok(m) {
  seawall(m);
  skerry(m);
  islandWalk(m);
  lightSteps(m);
  deck(m,0,0,10.58,11.36,7.58,9.72,granite,0xcecab8);
  for(const s of both) {
    rail(m,0,s*5.55,10.42,9.72);
    m.frame(s*5.16,s===1?0:1.28,PI/2,()=>rail(m,0,0,s===1?11:8.41,9.72));
  }
  lantern(m);
}
