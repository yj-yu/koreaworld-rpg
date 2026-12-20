// Three public shopfronts. The geometry follows OSM building outlines and
// period photographs. Back-of-house elevations and heights are inferred.
// The display cases and signs do not describe current stock or opening times.
import {PI,TAU,sin,cos,tint,TEX} from './model-kit.mjs';

const sides=[-1,1], white=0xf2f1e9, pale=0xe4e1dc, aluminium=0xb5bdbe;
const stone=0xb2afa6, granite=0x868a8b, steel=0x536066, dark=0x26343e;
const aqua=0x6ec8c8, putty=0xe0d7ce, cream=0xece9db, moss=0x68765c;
const pane=0x354c5d, display=0x25404b, frame=0x667777;
function uv(x,y,w,h) {
  const p=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const kwangbok=uv(4,4,248,38), mansugyo=uv(162,49,90,42);
const wonsan=Array.from({length:5},(_,i)=>uv(4+30*i,49,30,41));
const reflect=uv(4,99,122,57), six=uv(134,99,118,57), monitor=uv(4,164,100,44);
const shop=uv(4,216,100,35), drapes=uv(112,164,66,87), ceramic=uv(186,164,66,87);

function plane(m,x,z,w,y,t,c,patch) {
  const a=x-w*.5,b=x+w*.5;
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],c,patch?TEX.tower:0,patch);
}
function edge(m,[x,z],[a,b],fn) {
  m.frame((x+a)*.5,(z+b)*.5,Math.atan2(b-z,a-x),()=>fn(Math.hypot(a-x,b-z)));
}
function outline(m,points,fn,loop=false) {
  for(let i=0;i<points.length-(loop?0:1);i++) {
    const a=points[i],b=points[(i+1)%points.length];
    edge(m,a,b,w=>fn(w,i));
  }
}
function label(m,x,z,w,y,t,patch,c) {
  m.box(x,z+.083,w+.075,.226,y-.049,t+.049,c);
  plane(m,x,z+.231,w,y,t,0xffffff,patch);
}
// Convex caps are triangulated in place. Recessed yards remain open.
function solid(m,points,y,t,c,top,origin) {
  const [x,z]=origin||[0,0],p=(i,v)=>[points[i][0],v,points[i][1]];
  for(let i=0;i<points.length;i++) {
    const j=(i+1)%points.length;
    m.face(p(i,y),p(j,y),p(j,t),p(i,t),c);
    m.tri([x,t,z],p(i,t),p(j,t),top);
    if(y>0)m.tri([x,y,z],p(j,y),p(i,y),tint(c,.76));
  }
}
function path(m,x,z,w,d,t,c=stone) {
  const a=x-w*.5,b=x+w*.5,u=z-d*.5,v=z+d*.5;
  const p=[[a,t,v],[b,t,v],[b,t,u],[a,t,u]];
  m.wall(p[0],p[1],p[3],p[2],c,m.near?TEX.paving:0,w/1.36,d/1.32);
  for(let i=0;i<4;i++){
    const l=p[i],r=p[(i+1)%4];
    m.face([l[0],-.717,l[2]],[r[0],-.717,r[2]],r,l,c);
  }
  m.tread(x,z,w,d,t);
}
function steps(m,x,z,w,d,h,n,wrap=false) {
  for(let i=1;i<=n;i++) {
    const r=(n-i)*.435,b=d+r+i*.022+(wrap?r:0);
    path(m,x,z+d+r-b*.5,w+r*2,b,h+.16*i,i===n?0xcdcbc4:0xbdbbb6);
  }
}
// Repeat an upper ribbon in separate window bays, keeping a few clear
// sections to break up the reflections of opposite apartment blocks.
function ribbon(m,x,z,w,y,t,n,patch,trim,plain=false) {
  const d=w/n;
  plane(m,x,z+.034,w+.126,y-.106,t+.093,steel);
  for(let i=0;i<n;i++) {
    const u=x+(i+.5-n*.5)*d;
    if(!plain && patch===reflect && (i%3===1||i%5===2||i===3))
      plane(m,u,z+.074,d,y,t,0x527991);
    else plane(m,u,z+.074,d,y,t,patch===reflect&&i%2===1?0xbbc7ce:0xffffff,patch);
    if(!m.near)continue;
    if(i) m.box(u-d*.5,z+.085,.101,.154,y-.037,t+.038,trim);
    if(patch!==reflect)continue;
    for(let k=1;k<6;k++)plane(m,u+d*(k/6-.5),z+.109,.043,y,t,trim);
  }
  if(!m.near)return;
  for(const s of sides)plane(m,x+s*w*.5,z+.142,.107,y-.021,t+.024,trim);
  m.box(x,z+.082,w+.132,.267,y-.145,y-.018,aluminium);
  m.box(x,z+.066,w+.093,.187,t-.029,t+.092,steel);
  plane(m,x,z+.145,w,t-(t-y)*.217,t-(t-y)*.217+.065,trim);
}
function doors(m,x,z,w,y,t,n,trim) {
  const d=w/n;
  m.box(x,z+.059,w+.226,.195,y-.063,t+.144,dark);
  plane(m,x,z+.199,w,y+.053,t,0x294659);
  for(let i=0;i<=n;i++) {
    const u=x+(i-n*.5)*d;
    m.box(u,z+.195,.096,.143,y-.027,t+.043,trim);
    if(i===n||!m.near)continue;
    plane(m,u+d*.5,z+.235,d-.14,y+.151,t-.628,i%3?0x304958:0x263d4e);
    const a=u+(i%2?.151:d-.151);
    m.box(a,z+.288,.062,.1,y+.739,y+1.366,aluminium);
  }
  for(const h of [y+.093,t-.586,t])
    m.box(x,z+.202,w+.127,.187,h-.054,h+.062,trim);
}
function curb(m,x,z,w,d,h,c) {
  m.box(x,z,w,d,-.403,h,c);
  for(const s of sides) {
    m.box(x,z+s*d*.5,w+.112,.116,h-.156,h+.091,stone);
    m.box(x+s*w*.5,z,.116,d-.139,h-.157,h+.091,stone);
  }
}
function shrub(m,x,z,r,y,h,c) {
  const n=m.near?7:5;
  m.ring(x,z,r*.71,r*.71,y,r,r,y+h*.392,c,n,null,.23);
  m.ring(x,z,r,r,y+h*.392,r*.673,r*.673,y+h,tint(c,1.097),n,tint(c,1.21),.23);
}
function tree(m,x,z,r,h,c) {
  m.disc(x,z,.173,.049,h*.651,0x5d5546,7);
  m.disc(x,z,.199,.051,1.367,0xdddccf,7);
  m.rect(x,z,.412,.412,h);
  shrub(m,x,z,r*.896,h*.37,h*.626,c);
  if(m.near)for(let i=0;i<5;i++) {
    const a=i*TAU/5+knot(x),u=x+r*.603*cos(a),v=z+r*.603*sin(a);
    m.beam([x,h*.267,z],[u,h*.602,v],.112,0x635743);
    shrub(m,u,v,r*.544,h*(.342+.04*(i%3)),h*(.355+.045*(i%3)),tint(c,.9+.072*i));
  }
}
function knot(x){return x*.817;}
function handrail(m,x,z,w,y,h,c=aluminium) {
  const n=Math.ceil(w/(m.near?1.971:5.516));
  for(let i=0;i<=n;i++)m.box(x+w*(i/n-.5),z,.085,.085,y,y+h,c);
  for(const v of m.near?[.32,.663,1]:[1])
    m.box(x,z,w+.083,.099,y+h*v-.036,y+h*v+.038,c);
}

// Kwangbok Street. The tower block at the left interrupts two long glazed
// ribbons. The glass entrance under the screen is offset to the right.
function kwangbokFront(m) {
  const l=-43.06,r=39.586,shaft=-23.617,a=-19.456,mid=(r+a)*.5,w=r-a;
  m.frame(0,25.879,0,()=>{
    ribbon(m,(l+r)*.5,0,r-l,.743,4.013,14,shop,dark);
    label(m,10.271,.038,22.184,16.672,19.466,kwangbok,pale);
    for(const y of [6.693,12.336])ribbon(m,mid,0,w,y,y+2.794,8,reflect,dark);
    // Six rows of glazing across the unbroken stairwell.
    plane(m,shaft,.065,8.232,6.678,20.206,0x354e64);
    for(const s of sides)m.box(shaft+s*4.151,.073,.19,.279,6.593,20.435,aluminium);
    if(m.near) {
      for(let j=0;j<7;j++)plane(m,shaft,.115,8.252,6.692+j*2.241,6.825+j*2.241,frame);
      for(let j=-1;j<=1;j++)m.box(shaft+2.032*j,.104,.152,.183,6.625,20.292,frame);
      for(const y of [5.027,10.657,15.813,19.944])plane(m,mid,.051,w-.173,y,y+.04,0xc9c6ba);
      for(let i=0;i<23;i++) {
        const x=a+1.24+2.55*i;
        m.box(x,.128,.245,.329,9.964,10.122,shadeMetal);
      }
      for(let i=0;i<6;i++)plane(m,(l+shaft-4.151)/2,.042,14.917,4.376+i*2.551,6.907+i*2.551,0xf5f2ed,ceramic);
    }
    // Outer glass vestibule and shallow tiled steps with a side approach.
    const doorX=15.506;
    m.box(doorX,.163,8.557,.526,.517,4.045,0xbdbfb9);
    m.rect(doorX,.335,8.654,.882,4.081);
    doors(m,doorX,.447,8.146,.578,3.704,6,aluminium);
    for(const s of sides)m.box(doorX+s*4.31,.358,.203,.748,.51,4.176,pale);
    m.box(doorX,.541,8.843,.76,3.636,3.778,white);
    m.box(doorX,.42,3.648,.346,3.779,4.457,0x963c32);
    if(m.near)for(let i=0;i<2;i++)plane(m,doorX,.627,3.122,3.978+i*.19,4.031+i*.19,0xc8b495);
    m.box(doorX,.205,5.808,.557,4.382,7.481,dark);
    label(m,doorX,.507,5.46,4.53,7.29,monitor,frame);
    steps(m,doorX,-.097,13.882,3.103,.1,3,true);
    if(m.near)for(const x of [-36.765,-17.139,1.393,31.638]) {
      m.box(x,.163,.216,.423,.115,4.082,pale);
      m.rect(x,.182,.24,.427,4.084);
    }
    // Sloping cover on the secondary entrance below the stair tower.
    m.box(shaft,.272,6.32,.622,.059,.462,granite);
    m.face([shaft-2.917,.452,2.322],[shaft+2.917,.452,2.322],
      [shaft+2.917,3.984,.114],[shaft-2.917,3.984,.114],0x4f5b64);
    for(const s of sides) {
      const x=shaft+s*2.917;
      m.tri([x,.371,.06],[x,.452,2.312],[x,3.979,.084],0x404b52);
      m.beam([x,.45,2.337],[x,4.011,.114],.113,aluminium);
    }
    m.box(shaft,1.146,5.902,2.38,-.091,.461,stone);
    m.rect(shaft,1.146,5.993,2.416,4.066);
    if(m.near)for(const t of [.34,.68]) {
      const z=2.373-2.212*t,y=.459+3.492*t;
      m.box(shaft,z,5.855,.069,y,y+.049,stone);
    }
  });
}
const shadeMetal=0x6c787d;
function kwangbokBody(m) {
  const hull=[[-43.06,25.879],[39.586,25.879],[42.432,22.917],[42.432,-10.221],
    [38.988,-13.342],[-43.891,-13.342],[-46.738,-10.237],[-46.738,22.652]];
  solid(m,hull,-2.54,20.312,pale,0x898077);
  m.block(hull.map(([x,z])=>[x+Math.sign(x)*.214,z+Math.sign(z)*.217]),20.446);
  outline(m,hull,(w,i)=>{
    m.box(0,-.047,w+.118,.431,20.196,20.538,cream,0,1,1,stone);
    if(!i)return;
    m.box(0,.071,w,.151,-.206,.591,granite);
    if(i===4||i===5)return;
    ribbon(m,0,0,w-.196,.739,4.024,Math.max(1,Math.round(w/5.123)),shop,dark);
    if(i===2||i===6)for(const y of [6.68,12.37])ribbon(m,0,0,w-3.07,y,y+2.758,4,reflect,dark);
  },true);
  // Back projection stops short of the generated residential carriageway.
  m.box(-2.656,-22.519,65.041,20.074,-2.48,18.624,0xd7d3cc);
  m.rect(-2.656,-22.519,65.45,20.464,18.799);
  m.box(-2.656,-22.482,65.54,20.501,18.543,18.824,stone,0,1,1,0x958b7d);
  m.box(-38.16,-15.383,11.566,5.171,-1.971,20.161,pale);
  m.rect(-38.16,-15.383,11.775,5.405,20.186);
  m.frame(-2.656,-32.556,PI,()=>{
    for(const y of [4.291,10.086])ribbon(m,0,0,59.886,y,y+1.833,10,six,shadeMetal);
    for(const x of [-16.222,0,16.222])plane(m,x,.067,5.857,.041,3.284,0x777f81);
  });
  for(const s of sides)m.frame(-2.656+s*32.521,-22.519,-s*PI/2,()=>{
    for(const y of [6.85,12.521])ribbon(m,s*1.582,0,11.426,y,y+2.249,3,six,frame);
  });
  m.box(10.991,2.572,22.144,17.364,20.286,25.635,0xc8c7c2);
  m.box(10.991,2.572,22.496,17.751,25.606,25.863,aluminium,0,1,1,0x898781);
  m.frame(10.991,11.254,0,()=>{
    plane(m,0,.048,21.986,20.671,22.126,0x334453);
    for(let i=-5;i<=5;i++)m.box(i*2.179,.059,.14,.201,22.033,25.701,shadeMetal);
    if(m.near)for(let i=0;i<9;i++)plane(m,0,.089,21.938,22.437+.336*i,22.509+.336*i,0xb7b8b4);
  });
  kwangbokFront(m);
}

// A separate blue bicycle shelter is visible across the tramway in the
// August 2019 street picture. Keep the underground path down its middle free.
function bicycle(m,x,z,q) {
  const green=0x297247,rubber=0x29333a;
  if(!m.near)return;
  for(const s of sides) {
    const pt=(j,r,offset=0)=>[x+offset,.45+r*sin(j*TAU/12),z+s*.566+r*cos(j*TAU/12)];
    for(let i=0;i<12;i++){
      m.face(pt(i,.351),pt(i+1,.351),pt(i+1,.294),pt(i,.294),rubber);
      if(!(i%2))m.tri(pt(i,.294),pt(i+.32,.294),pt(i,0),aluminium);
    }
    if(s>0)for(let j=1;j<6;j++)
      m.face(pt(j,.376,.023),pt(j+1,.376,.023),pt(j+1,.13,.023),pt(j,.13,.023),0xdaa332);
  }
  const a=[x,.451,z-.566],b=[x,.451,z+.566],c=[x,1.02,z+.159];
  const d=[x,.449,z-.111],e=[x,1.101,z-.465];
  for(const [u,v] of [[a,e],[b,c],[c,d],[b,d],[e,d]])
    m.beam(u,v,.065,green);
  m.box(x,z+.159,.195,.269,1.013,1.106,dark);
  m.box(x,z-.466,.528,.082,1.075,1.137,aluminium);
  m.box(x,z-.579,.365,.235,.813,.958,q?steel:frame);
}
function shelter(m,x,w,arches,bikes) {
  const z=79.085,a=w/arches;
  path(m,x,z,w+.877,5.44,.1,0xb9bab6);
  const blue=0x4f92bc,roof=0x89b5c6;
  for(let j=0;j<arches;j++) {
    const c=x-w/2+(j+.5)*a,n=m.near?8:4;
    const p=(i,v)=>[c-a*.5*cos(PI*i/n),2.542+.543*sin(PI*i/n),z+v];
    for(let i=0;i<n;i++) {
      m.face(p(i,-1.796),p(i+1,-1.796),p(i+1,1.796),p(i,1.796),roof);
      if(m.near)for(const u of [-1.791,0,1.791])m.beam(p(i,u),p(i+1,u),.079,blue);
    }
  }
  m.rect(x,z,w,3.595,3.117,2.451);
  for(const s of sides) {
    const a=x+s*w*.473;
    m.box(a,z,.124,.183,.095,2.537,blue);
    m.rect(a,z,.176,.231,2.543);
    m.box(x,z+s*1.737,w+.056,.19,2.429,2.567,blue);
    if(m.near)for(const t of sides)m.beam([a,2.018,z],[a,2.527,z+1.322*t],.091,blue);
  }
  m.box(x,z,w,.211,2.342,2.537,blue);
  m.box(x,z-.751,w-.642,.176,.096,.561,0x367a55);
  m.rect(x,z-.02,w-.571,1.949,1.159);
  for(let i=0;i<bikes;i++)bicycle(m,x+(i+.5-bikes/2)*(w-.741)/bikes,z,i%2);
  handrail(m,x,z+2.285,w+.164,.097,.956,aluminium);
  m.rect(x,z+2.285,w+.249,.121,1.063);
}

function kwangbokSquare(m) {
  path(m,-1.35,39.208,108.918,31.696,.1,0xb1b2af);
  // Forty individually mapped angled stalls, w1069294727 through w1069294766.
  if(m.near)for(let i=0;i<=40;i++) {
    const x=50.535-i*2.619,z=47.267-.035*i;
    m.face([x,.145,z],[x+.099,.145,z],[x+1.387,.145,z+5.528],[x+1.288,.145,z+5.528],cream);
    if(i<40)m.face([x-2.609,.145,z-.027],[x,.145,z],[x,.145,z+.116],[x-2.609,.145,z+.089],cream);
  }
  for(const i of [-5,-4,-3,-2,-1,0,1,2,3,4]) {
    const x=i*4.219-14.639;
    m.box(x,34.493,2.161,.089,.725,.814,shadeMetal);
    for(const s of sides)m.box(x+s*1.046,34.493,.099,.106,.087,.749,shadeMetal);
    m.rect(x,34.493,2.198,.112,.829);
  }
  // Short bollards instead of a continuous barrier across the main entrance.
  for(const x of [6.647,8.124,22.828,24.349]) {
    m.disc(x,34.479,.09,.1,1.119,steel,7);
    m.rect(x,34.479,.188,.188,1.13);
    if(m.near)m.disc(x,34.479,.107,.819,.954,white,7);
  }
  for(const x of [-46.43,-14.53,17.36,42.539]) {
    curb(m,x,54.071,4.166,1.21,.217,0x697f4d);
    tree(m,x,54.071,2.993,9.017+.944*cos(x),0x425b3c);
  }
  for(const x of [-40.355,34.398]) {
    const z=53.832;
    m.disc(x,z,.134,.101,8.975,white,8);
    m.disc(x,z,.259,.088,1.359,steel,8);
    m.rect(x,z,.529,.529,9.478);
    m.beam([x,7.817,z],[x+.041,9.163,z+1.529],.12,white);
    m.box(x,55.443,.286,.874,9.042,9.254,steel);
  }
  // The eastern shelter is part of the mapped rental site w718479170.
  // Leave a gap between the old three-bay stand and the rental rail.
  shelter(m,-70.911,8.797,3,7);
}
export function kwangbokStore(m) {
  kwangbokBody(m);
  kwangbokSquare(m);
}

// The Wonsan department store forms the rounded street corner of a much
// longer, single mapped L. Retain the attached pink wings at both ends.
const pink=0xe2cac9, roofline=15.593, crown=19.386;
const corner=[-24.427,29.101],bend=9.282;
const radius=(r,n=11)=>Array.from({length:n+1},(_,i)=>{
  const a=i*PI/(2*n);return [corner[0]-r*cos(a),corner[1]+r*sin(a)];
});
function band(m,x,z,w,y,top=false) {
  plane(m,x,z+.033,w,y,y+(top?2.104:2.177),0x273f4f);
  if(m.near) {
    plane(m,x,z+.068,w-.085,y+.034,y+2.057,0xffffff,six);
    m.box(x,z+.086,w,.226,y-.169,y-.045,0x99bdbc);
    m.box(x,z+.113,w,.32,y+2.176,y+2.314,cream);
  } else plane(m,x,z+.089,w-.041,y+.062,y+2.096,0xffffff,six);
}
function wonsanStraight(m,w,sign) {
  const d=w/5;
  m.box(0,.035,w,.106,.099,3.743,0xd8d7d2);
  m.box(0,.063,w,.217,-.391,.446,0x747779);
  for(let i=0;i<5;i++) {
    const x=sign*((i+.5)*d-w*.5);
    ribbon(m,x,.109,d-.637,.888,3.183,1,shop,aluminium);
    for(const y of [5.319,9.213,13.107])band(m,x,0,d-.482,y);
    if(i<2)band(m,x,0,d-.42,16.858,true);
    if(!m.near)continue;
    const e=x-sign*d*.5;
    m.box(e,.151,.52,.396,.31,3.708,0xd3d3ca);
    m.box(e,.141,i<3?.59:.402,.354,3.639,i<3?15.858:15.371,pink);
    if(i<2)m.box(e,.123,.322,.257,15.633,19.237,putty);
    for(const y of [8.057,11.951])m.box(x,.101,d-.163,.318,y,y+.092,pale);
  }
  m.box(0,.261,w,.638,3.493,3.729,0x813a35);
  m.box(0,.206,w,.591,3.727,3.823,cream);
  m.box(-sign*d*1.5,.199,2*d,.735,19.059,19.371,aqua,0,1,1,granite);
  m.box(sign*d,.062,3*d,.279,15.434,15.653,aqua);
}
function wonsanArc(m,arc) {
  outline(m,arc,(w,i)=>{
    m.box(0,.258,w+.102,.66,3.438,3.751,0xb4b4a9);
    // Three rows over the plinth and a fourth on the raised corner.
    for(const y of [5.319,9.213,13.107,16.858]) {
      plane(m,0,.066,w+.019,y,y+2.134,0x405461);
      if(m.near){
        plane(m,0,.091,w+.01,y+1.719,y+1.786,aluminium);
        for(const s of sides)plane(m,w*s*.326,.109,.052,y-.014,y+2.161,aluminium);
        m.box(0,.102,w+.053,.296,y+2.153,y+2.289,putty);
      }
    }
    m.box(0,.18,w+.09,.51,19.069,19.359,aqua,0,1,1,stone);
    if(i===2||i===8)m.box(0,.143,.431,.318,5.153,19.066,pink);
    if(i>=3&&i<=7) {
      plane(m,0,.103,w+.009,3.853,5.244,0xffffff,wonsan[i-3]);
      return;
    }
    m.box(0,.006,w+.046,.20,.026,3.416,0xd5d4cc);
    m.box(0,.065,w+.068,.213,-.373,.445,granite);
    if(i===1||i===9) {
      plane(m,0,.149,w-.029,.432,3.062,0x294354);
      if(m.near)plane(m,0,.18,w-.058,2.328,2.404,frame);
    }
  });
}
function wonsanCorner(m) {
  const arc=radius(bend),a=[-33.709,-.944],b=[2.739,38.383];
  const rear=[b,[2.739,16.819],[-10.899,16.41],[-10.899,5.818],[-19.693,5.611],[-19.693,-.944],a];
  const foot=[a,...arc.slice(0,4),...arc.slice(8),...rear.slice(0,-1)];
  const plan=[a,...arc,...rear.slice(0,-1)];
  solid(m,foot,-1.529,3.587,0xd3d4d1,stone,[-25,22]);
  solid(m,plan,3.543,roofline,aqua,0x95928a,[-25,22]);
  m.block(foot,roofline);
  m.block(radius(bend+.196).slice(0,4).concat([corner]),3.518);
  m.block(radius(bend+.196).slice(8).concat([corner]),3.518);
  m.rect(-33.76,14.099,.577,30.017,roofline);
  m.rect(-10.82,38.451,27.266,.547,roofline);
  const upper=[[-33.709,17.083],...arc,[-13.558,38.383],[-13.558,18.953],[-21.92,17.083]];
  solid(m,upper,15.572,crown,aqua,granite,[-24.427,29.101]);
  outline(m,upper.slice(-3).concat([upper[0]]),w=>{
    ribbon(m,0,0,w-.638,16.811,18.853,Math.max(1,Math.round(w/4.528)),six,aluminium);
  });
  edge(m,a,arc[0],w=>wonsanStraight(m,w,-1));
  edge(m,arc.at(-1),b,w=>wonsanStraight(m,w,1));
  wonsanArc(m,arc);
  edge(m,arc[3],arc[8],w=>{
    doors(m,0,.031,w-.463,.278,3.065,6,steel);
    m.rect(0,.135,w,.387,3.343);
    m.box(0,.498,w+.893,1.246,3.259,3.48,putty);
    m.box(0,1.093,w+.763,.195,3.277,3.432,aluminium);
    steps(m,0,-.185,w+.713,1.874,.1,1);
    if(m.near)for(const s of sides) {
      m.box(s*(w/2-.067),.092,.229,.331,.25,3.349,cream);
      m.box(s*1.493,.648,.652,.176,3.151,3.267,white);
    }
  });
  outline(m,rear,(w,i)=>{
    if(w<4)return;
    for(const y of [5.334,9.142,13.079])ribbon(m,0,0,w-2.549,y,y+1.797,Math.max(1,Math.round(w/5)),six,frame);
    if(i===1||i===4)plane(m,0,.052,2.94,.02,3.2,steel);
  });
  // Short faceted roof lantern visible from the square in the second picture.
  m.ring(-24.824,29.16,5.23,5.23,19.361,4.43,4.43,19.795,shadeMetal,8,stone,PI/8);
  m.disc(-24.824,29.16,3.746,19.712,20.524,dark,12);
  m.ring(-24.824,29.16,4.422,4.422,20.37,3.26,3.26,21.021,0x847a6f,8,0xa8a094,PI/8);
  m.disc(-24.824,29.16,.184,20.898,21.267,shadeMetal,8);
  if(m.near)for(let i=0;i<10;i++) {
    const a=i*TAU/10;
    m.disc(-24.824+3.749*cos(a),29.16+3.749*sin(a),.084,19.792,20.414,aluminium,5);
  }
}
function linkedWing(m,points,n) {
  const centre=points.reduce((a,p)=>a.map((v,i)=>v+p[i]/4),[0,0]);
  solid(m,points,-1.984,15.213,0xd6bdb5,0x978b7d,centre);
  m.block(points.map(p=>p.map((v,i)=>v+.107*Math.sign(v-centre[i]))),15.342);
  outline(m,points,(w,i)=>{
    const count=i%2?Math.round(w/4.64):n;
    if(!count)return;
    m.box(0,.073,w,.197,-.531,.851,0x97877d);
    m.box(0,.02,w+.06,.253,15.11,15.379,stone);
    for(let j=0;j<count;j++) {
      const x=(j+.5-count/2)*w/count;
      if(i===0&&j%4===2) {
        m.box(x,.036,3.555,.142,.393,14.878,0xc0aaa0);
        for(const y of [4.841,8.423,12.005]){
          plane(m,x,.145,3.128,y,y+2.14,dark);
          m.box(x,.157,3.221,.186,y-.079,y+.638,pink);
        }
        plane(m,x,.144,2.174,.235,3.323,steel);
        continue;
      }
      for(const y of [1.578,5.092,8.673,12.254]) {
        plane(m,x,.049,1.758,y,y+1.876,0xffffff,drapes);
        if(m.near && !i)m.box(x,.054,1.995,.191,y-.108,y+.023,pale);
      }
    }
  },true);
}
export function wonsanStore(m) {
  path(m,-19.418,36.03,61.736,11.964,.1,0xc8c6be);
  path(m,-40.228,12.977,15.871,34.198,.118,0xc9c8c1);
  wonsanCorner(m);
  linkedWing(m,[[2.716,38.383],[71.681,40.766],[71.778,18.411],[2.721,16.821]],15);
  linkedWing(m,[[-33.737,-68.94],[-33.709,-.93],[-19.749,-.93],[-19.692,-68.593]],15);
  for(const x of [-11.753,3.389]) {
    curb(m,x,41.159,1.433,1.271,.193,0x766d57);
    tree(m,x,41.159,2.254,7.149,0x446038);
  }
}

// Mansugyo. The roof and the five green courses sweep around the projecting
// entrance. The row of columns below it stands clear of the glass doors.
const face=[
  [-35.982,9.36],[-28.269,9.36],[-28.041,11.96],[-27.141,12.83],
  [-25.875,13.677],[-22.117,14.469],[-14.077,14.575],[-8.103,13.257],
  [-.392,10.886],[7.041,9.621],[35.722,9.654]
];
const topWall=0xd6d1c5, lowerWall=0x899885;
function sweepAt(x) {
  for(let i=1;i<face.length;i++) {
    const [a,b]=face[i-1],[u,v]=face[i];
    if(x<=u)return b+(x-a)*(v-b)/(u-a);
  }
  return face.at(-1)[1];
}
function canopy(m) {
  const end=[14.538,sweepAt(14.538)];
  const plan=[...face,[35.722,-9.351],[-35.982,-9.351]];
  solid(m,plan,4.318,11.713,topWall,stone,[-18.111,1.153]);
  m.block(plan,16.414,4.313);
  outline(m,face,(w,i)=>{
    for(let j=0;j<5;j++) {
      const y=6.323+j*.922;
      plane(m,0,.058,w+.052,y,y+.276,moss);
      if(m.near)plane(m,0,.085,w+.013,y,y+.046,0x44533c);
    }
    if(i===5)plane(m,0,.144,6.137,6.331,10.419,0xffffff,mansugyo);
    if(m.near && w>4) {
      for(const y of [5.37,10.676])plane(m,0,.063,w-.02,y,y+.028,0xc3bfb4);
      for(const x of [-w*.31,w*.31])m.box(x,.071,.118,.325,10.837,10.965,granite);
    }
    m.box(0,.034,w+.024,.186,11.589,11.743,stone);
    handrail(m,0,-.137,w-.096,11.717,.93,0xb6bdba);
  });
  const lid=face.slice(1,-1).concat([end]);
  const cap=lid.map(([x,z])=>[x,z+.601]);
  cap.push([14.538,3.456],[-28.269,3.456]);
  solid(m,cap,15.999,16.728,plasterWarm,0x8b8c81,[-18.17,7.041]);
  outline(m,cap,(w,i)=>{
    m.box(0,.025,w+.154,.283,16.645,16.777,greyBlue);
    if(i<lid.length-1)plane(m,0,.089,w-.022,16.087,16.172,stone);
  },true);
  for(const u of [-25.921,-22.462,-11.76,-3.113,2.416,7.863,13.472]) {
    const v=sweepAt(u)-1.191;
    m.disc(u,v,.293,11.649,16.013,0xc89a63,10);
    if(m.near) {
      m.disc(u,v,.373,11.695,11.966,0xb08b68,10);
      m.disc(u,v,.379,15.712,16.035,0xe1b88b,10);
    }
  }
  if(m.near)for(const x of [-21.738,-11.312,-1.312,9.352])m.box(x,7.42,.482,.562,15.776,16.042,white);
}
const plasterWarm=0xe8e2d5,greyBlue=0x778588;
function glazedEnd(m,s) {
  // Curved end bays and the smaller upper roof above the glass.
  const x=s*37.768,z=.013,r=4.762,N=m.near?14:8;
  const arc=Array.from({length:N+1},(_,j)=>{
    const a=j*PI/N;
    return [x+s*r*sin(a),z+s*r*cos(a)];
  });
  m.box(s*36.848,z,2.167,11.248,-2.433,14.828,stone);
  m.rect(s*36.848,z,2.289,11.369,15.11);
  m.disc(x,z,r,-2.363,14.832,0x46636e,2*N);
  m.block(Array.from({length:2*N},(_,i)=>[x+(r+.141)*cos(i*PI/N),z+(r+.141)*sin(i*PI/N)]),15.076);
  for(const [a,b,c] of [[-.491,.56,granite],[4.22,4.572,pale],[8.223,8.438,aluminium],[11.661,11.974,cream],[14.771,15.017,stone]])
    m.disc(x,z,r+.198,a,b,c,2*N);
  if(m.near)outline(m,arc,w=>{
    m.box(w/2-.044,.057,.083,.149,.441,14.845,frame);
    for(const y of [3.135,7.709,10.953,14.127])plane(m,0,.092,w,y,y+.063,aluminium);
  });
}
function mansugyoTerrace(m) {
  m.box(-6.978,-.691,42.752,14.173,11.639,15.974,0x64736a);
  m.box(-6.978,-.749,43.172,14.716,15.816,16.082,stone,0,1,1,0x8d8a81);
  for(const x of [-20.319,-10.814,-1.231,8.296])ribbon(m,x,6.396,6.196,12.276,14.88,2,six,aluminium);
  for(const [x,w] of [[-31.961,7.97],[25.086,21.623]]) {
    m.box(x,-.539,w,15.423,11.611,15.374,0x8e968e);
    ribbon(m,x,7.173,w-.807,11.973,15.017,Math.round(w/5.193),reflect,aluminium);
    m.box(x,.136,w+.49,17.092,15.217,15.556,stone,0,1,1,0x949083);
  }
  for(const s of sides)glazedEnd(m,s);
}
function mansugyoRear(m) {
  // Rounded rear volume pulled back slightly for the narrow service road.
  const p=[[-21.726,-8.461],[8.982,-8.461],[9.251,-19.421],
    [1.578,-19.514],[-.351,-21.161],[-5.982,-21.939],[-11.101,-21.449],
    [-16.02,-20.876],[-18.774,-19.62],[-21.552,-19.55]];
  solid(m,p,-2.77,11.543,0xc5c0b7,stone,[-6.002,-14.061]);
  m.block(p,11.728);
  outline(m,p.slice(1).concat([p[0]]),(w,i)=>{
    m.box(0,.062,w+.092,.327,11.352,11.675,cream);
    if(w>2.4) {
      for(const y of [2.003,7.234])ribbon(m,0,0,w-1.148,y,y+1.675,Math.max(1,Math.round(w/3.9)),six,greyBlue);
    }else for(let j=0;j<5;j++)plane(m,0,.043,w,5.1+j*.785,5.314+j*.785,moss);
  });
  m.frame(0,-9.35,PI,()=>{
    for(const [x,w] of [[-22.39,25.41],[29.197,12.731]]){
      for(const y of [2.374,7.413])ribbon(m,x,0,w-.984,y,y+1.856,Math.round(w/5.162),six,frame);
    }
  });
}
function mansugyoGround(m) {
  m.box(-.122,-1.651,71.666,15.409,-2.414,4.394,lowerWall);
  m.rect(-.122,-1.651,71.961,15.962,4.515);
  m.box(-.134,-1.587,71.839,15.528,-.713,.584,granite);
  m.frame(0,6.054,0,()=>{
    doors(m,-17.771,.037,7.327,.421,3.599,6,frame);
    m.rect(-17.771,.212,7.421,.39,3.881);
    ribbon(m,-9.794,0,8.05,.809,3.846,2,shop,frame);
    ribbon(m,-25.861,0,8.194,.773,3.819,2,shop,frame);
    for(const x of [-32.146,-2.248,4.273,10.786,17.296,23.808,30.345])
      ribbon(m,x,0,x<0?4.208:5.708,3.485,4.203,1,six,frame);
    if(m.near) {
      for(const x of [-21.733,-13.807])m.box(x,.08,.263,.377,.341,4.279,putty);
      m.box(-17.767,.199,7.976,.488,3.708,4.346,moss);
      m.box(-17.767,.488,3.246,.154,3.934,4.112,aluminium);
    }
  });
  for(const x of [-33.189,-29.897,-3.088,3.371,9.89,16.403,22.926,29.447,34.964]) {
    const z=Math.min(9.072,sweepAt(x)-.358);
    m.box(x,z,.686,.738,-.401,4.459,plasterWarm);
    m.box(x,z,.75,.814,-.361,.462,stone);
    m.rect(x,z,.754,.821,4.465);
  }
  for(const x of [-25.89,-9.616]) {
    const z=sweepAt(x)-1.77;
    m.disc(x,z,.348,.09,4.553,0xbab6a5,10);
    m.disc(x,z,.434,.072,.533,granite,10);
    m.rect(x,z,.868,.868,4.46);
  }
  steps(m,-17.762,5.877,14.363,6.142,.10,2,true);
  for(const s of sides) {
    const x=-17.762+s*5.22;
    m.box(x,10.374,3.465,1.664,.244,.821,cream,0,1,1,0x62543d);
    m.rect(x,10.374,3.494,1.698,1.348);
    if(m.near)for(const k of [-2,-1,0,1,2]) {
      const u=x+.662*k;
      shrub(m,u,10.343,.401,.813,.456,0x566243);
      m.disc(u,10.393,.192,1.184,1.312,k%2?0x9b5141:0xb44941,6);
    }
    const r=-17.762+s*6.83;
    handrail(m,r,11.834,.471,.405,.784);
    m.rect(r,11.834,.559,.146,1.202);
  }
}
function garden(m) {
  // Keep the mapped access lane and pedestrian path between these strips.
  const x=14.471,z=21.54;
  curb(m,x,z,52.238,3.14,.223,0x82905e);
  m.rect(x,z,52.342,3.263,1.108);
  for(const [u,h] of [[-8.74,5.311],[2.88,6.112],[25.174,6.381],[37.63,4.984]]) {
    tree(m,u,z-.077,1.856,h,0x64793f);
  }
  for(const u of [9.37,17.74]) {
    m.disc(u,z,.156,.134,3.692,0x4d4938,7);
    for(let j=0;j<3;j++)shrub(m,u,z,1.046-j*.228,.541+j*1.002,1.691,0x3d5537);
  }
  for(let i=0;i<19;i++) {
    const u=-10.48+i*2.773;
    shrub(m,u,z+.874,.598,.24,.583+.083*sin(i),i%2?0x566e44:0x435b3d);
  }
  path(m,1.044,26.292,29.368,2.643,.114,0xbbb9af);
  const l=-12.38;
  m.disc(l,24.695,.111,.107,9.972,white,8);
  m.disc(l,24.695,.207,-.236,1.056,0x4582a4,8);
  m.rect(l,24.695,.423,.417,10.733);
  m.beam([l,9.882,24.695],[l,10.61,25.723],.113,white);
  m.beam([l,10.61,25.723],[l,10.715,27.245],.095,white);
  m.box(l,27.591,.273,1.226,10.548,10.754,greyBlue);
  m.box(l,27.739,.236,.817,10.473,10.59,cream);
}
export function mansugyoStore(m) {
  path(m,-16.775,9.321,39.894,8.557,.1,0xbdbbb3);
  path(m,20.021,8.164,33.781,6.151,.12,0xbfbdb7);
  mansugyoGround(m);
  canopy(m);
  mansugyoTerrace(m);
  mansugyoRear(m);
  garden(m);
}
