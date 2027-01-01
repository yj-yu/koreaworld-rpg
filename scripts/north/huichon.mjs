// Huichon Cultural Hall and the adjoining residential street.
// +z looks out across the main road. The identity of the OSM footprint
// is a fit to the published photograph. The second façade is a street study.
import {PI, cos, sin, hypot, max, tint} from './model-kit.mjs';

const hall=10, glass=11, street=12;
const chalk=0xd4d4cb, edge=0xedeade, recess=0xb0ac9e, shadow=0x70695f;
const ash=0x908779, teal=0x586d70, iron=0x526066;
const deck=.08, upper=1.28;
const sides=[-1,1];
function patch(x,y,w,h){
  const uv=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
}
const blocks=patch(5,5,118,75);
const post=patch(5,89,40,160), medallion=patch(54,89,52,72);
const sash=patch(114,89,57,72), live=patch(179,89,67,72);
const frieze=patch(54,169,113,33), vent=patch(174,169,72,33);
const bronze=patch(54,210,192,39);
const doors=patch(6,5,60,116), shop=patch(74,5,85,116), rib=patch(167,5,80,116);
const flat=patch(6,130,54,69), flatLit=patch(68,130,54,69);
const publicBay=patch(130,130,53,117), dwellingBay=patch(191,130,56,117);
const enamel=patch(6,207,116,40);
const steps=patch(6,5,119,72), paving=patch(133,5,116,72);
const brick=patch(6,86,118,73), tile=patch(133,86,116,73);
const grit=patch(6,167,77,80), drain=patch(91,167,54,80), plaster=patch(153,167,96,80);
const wall=(m,x,z,w,y,t,c,k=0,q)=>m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,k,q);
const top=(m,x,z,w,d,y,c,k=0,q)=>m.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c,k,q);

// Mouldings project from a backing wall. Omit their hidden rear faces.
function lip(m,x,z,w,d,y,t,c,k=0,q){
  const a=x-w/2,b=x+w/2,r=z-d;
  wall(m,x,z,w,y,t,c,k,q);
  m.face([a,y,r],[a,y,z],[a,t,z],[a,t,r],tint(c,.79));
  m.face([b,y,z],[b,y,r],[b,t,r],[b,t,z],tint(c,.87));
  top(m,x,z-d/2,w,d,t,tint(c,1.07));
  m.face([a,y,r],[b,y,r],[b,y,z],[a,y,z],tint(c,.66));
}
function seam(m,a,b,y,t,c,k=0,q) {
  const [x,z]=a,[u,v]=b;
  m.face([x,y,z],[u,y,v],[u,t,v],[x,t,z],c,k,q);
}
function pair(m,x,z,w,d,fn){
  for(const s of sides){
    m.frame(x,z+s*d/2,s===1?0:PI,()=>fn(w,s));
    m.frame(x+s*w/2,z,-s*PI/2,()=>fn(d,2*s));
  }
}
function panel(m,x,z,w,y,t,c,n,k,q){
  for(let i=0;i<n;i++)wall(m,x+w*((i+.5)/n-.5),z,w/n,y,t,c,k,q);
}
function postBox(m,x,z,w,d,y,t,c) {
  m.rect(x,z,w,d,t);
  m.box(x,z,w,d,y,t,c);
}
export function huichon(m) {
  theatre(m);
  housing(m);
  plaza(m);
  garden(m);
}

// The long side is recessed between two cross wings. Continuous profiles
// carry the plinth, cornice and stone coping over all four return corners.
function mould(m,from,to,colour,base=false){
  const outline=r=>{
    const a=15.18+r,b=14.56+r,c=15.1+r;
    const west=[[-c,-24.45-r],[-c,-12.1+r],[-b,-12.1+r],[-b,15.12-r],[-a,15.12-r],[-a,24.43+r]];
    return west.concat(west.slice().reverse().map(([x,z])=>[-x,z]));
  };
  const [y,q]=from,[t,r]=to;
  const a=outline(q),b=outline(r);
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length,s=a[i],e=a[j],p=b[i],u=b[j];
    const n=base&&m.near?max(1,Math.round(hypot(e[0]-s[0],e[1]-s[1])/4)):1;
    const at=(x,z,h,f)=>[x[0]+(z[0]-x[0])*f,h,x[1]+(z[1]-x[1])*f];
    for(let j=0;j<n;j++){
      const l=j/n,h=(j+1)/n;
      m.face(at(s,e,y,l),at(s,e,y,h),at(p,u,t,h),at(p,u,t,l),colour,base?hall:0,base?blocks:undefined);
    }
  }
}
function stoneShell(m){
  const bands=m.near?[
    [-.36,.54,0],[1.04,.54,0xb5a99a],[1.14,.61,ash],[1.23,.61,edge],
    [1.28,.03,0xa89c88],[9.06,.03,chalk],[9.14,.32,shadow],[9.23,.45,edge],
    [9.34,.22,ash],[9.61,.22,0xbcb39e],[9.72,.54,0x938977],
    [9.83,.78,0xc0b39e],[10.03,.78,edge],[10.11,.58,ash],[10.46,.58,chalk],
    [10.54,.66,edge]
  ]:[[-.36,.54,0],[1.23,.54,ash],[1.28,.03,0xaa9883],[9.1,.03,chalk],[9.83,.78,recess],[10.54,.66,edge]];
  for(let i=1;i<bands.length;i++)mould(m,bands[i-1],bands[i],bands[i][2],i===1);
  for(const [w,a,b] of [[31.52,-25.11,-11.44],[30.44,-11.44,14.46],[31.68,14.46,25.09]])top(m,0,(a+b)/2,w,b-a,10.54,0x9a958b);
  for(const [w,a,b] of [[31.46,-25.06,-11.66],[30.38,-11.66,14.68],[31.66,14.68,25.05]])m.rect(0,(a+b)/2,w,b-a,10.54);
}
function pilaster(m,x,wide=false) {
  const w=wide?.41:.33;
  lip(m,x,.37,w,.37,1.17,9.08,0xece4d5,hall,post);
  lip(m,x,.41,w+.19,.43,1.27,1.51,chalk);
  lip(m,x,.405,w+.13,.43,3.37,3.55,edge);
  lip(m,x,.48,w+.24,.49,8.73,8.89,0xf8f1de);
  lip(m,x,.53,w+.37,.53,8.93,9.1,edge);
  lip(m,x,.585,.24,.49,9.33,9.69,chalk);
}
function hallWindow(m,x,j,w,lamp=false){
  const y=[1.78,4.46,7.10][j];
  lip(m,x,.151,w+.28,.16,y-.09,y+1.58,0xebe6da);
  wall(m,x,.186,w,y,y+1.41,0xffffff,hall,lamp?live:sash);
  lip(m,x,.259,w+.33,.15,y-.16,y-.06,edge);
}
function string(m,w) {
  lip(m,0,.26,w,.27,3.313,3.515,recess);
  lip(m,0,.32,w+.07,.33,3.469,3.681,edge);
  panel(m,0,.269,w,9.34,9.593,0xffffff,max(1,Math.round(w/3)),hall,frieze);
}
function faceWall(m,main){
  const pitch=1.954,n=6;
  if(m.near){
    string(m,30.11);
    for(let j=-7;j<=6;j++)pilaster(m,(j+.5)*pitch,true);
    for(const x of [-14.68,14.68])pilaster(m,x);
  }
  for(let i=-n;i<=n;i++){
    const x=i*pitch;
    if(!m.near){
      wall(m,x,.09,1.89,1.31,9.05,0xffffff,glass,publicBay);
      continue;
    }
    for(let j=0;j<3;j++){
      if(!j&&main&&Math.abs(i)<3)continue;
      hallWindow(m,x,j,1.026,(i+3*j+(main?13:15))%5===0);
    }
  }
  if(!main)return;
  // Retain only the mass and subdued colours of the two framed panels
  // and the plaque. Omit political portraits and text.
  for(const s of sides){
    const x=s*13.92;
    if(m.near)lip(m,x,.223,1.37,.22,1.41,3.296,edge);
    wall(m,x,.251,1.174,1.5,3.21,0xffffff,hall,medallion);
  }
  if(m.near){
    lip(m,0,.57,6.35,.41,6.09,6.96,teal);
    wall(m,0,.609,6.19,6.16,6.90,0xffffff,hall,bronze);
    for(const x of [-3.16,3.16])lip(m,x,.65,.078,.15,6.02,7.04,0xb5a893);
  }else wall(m,0,.17,6.3,6.1,6.99,teal);
  portico(m,10.226,true);
}
function wingWall(m,w,n,central){
  const p=(w-.58)/n;
  if(m.near) {
    string(m,w-.08);
    for(let i=0;i<=n;i++)pilaster(m,(i-n/2)*p);
  }
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*p;
    if(!m.near){
      wall(m,x,.11,p*.939,1.42,8.87,0xffffff,glass,central?rib:publicBay);
      continue;
    }
    if(central){
      lip(m,x,.127,p-.44,.13,3.92,8.79,recess);
      wall(m,x,.164,p-.62,4.06,8.63,0xdfe2d7,glass,rib);
      if(Math.abs(x)>2.86)hallWindow(m,x,0,.97,i%7===1);
    }else for(let j=0;j<3;j++)hallWindow(m,x,j,.984,(i+2*j)%7===0);
  }
  if(central)portico(m,6.24,false);
}
function clerestory(m){
  // The raised stage roof, its dark louvres and end cheeks are visible
  // above the east parapet. The obscured rear roof is simplified.
  m.box(0,18.09,13.68,8.28,10.46,12.63,0xabaea2,0,3,3,0xa0a097);
  m.box(0,18.09,13.91,8.46,12.57,12.73,edge);
  m.rect(0,18.09,13.91,8.46,12.72);
  for(const s of sides){
    m.box(s*6.67,18.16,.45,8.94,10.49,12.99,edge);
    if(m.near){
      m.frame(0,18.09+s*4.17,s===1?0:PI,()=>{
        lip(m,0,.15,13.21,.17,11.87,12.13,chalk);
        lip(m,0,.19,10.13,.19,10.73,11.94,recess);
        for(let j=-2;j<=2;j++)wall(m,j*1.96,.23,1.66,10.82,11.84,0xffffff,hall,vent);
        lip(m,0,.19,13.11,.2,12.44,12.59,ash);
      });
    }else panel(m,0,18.09+s*4.19,10.48,10.93,11.92,0x818988,5,hall,vent);
  }
  m.box(0,-12.98,10.3,13.32,10.38,11.43,0xc9c6b7);
  if(!m.near)return;
  for(const x of [-4.84,4.84])lip(m,x,-6.03,.27,.37,10.45,11.7,edge);
  m.box(0,-12.98,10.58,13.63,11.37,11.61,edge,0,3,3,0xa8a49c);
  for(let j=-2;j<=2;j++)wall(m,j*1.88,-6.27,1.57,10.68,11.22,0x757977,hall,vent);
  for(const s of sides){
    for(const [x,z,w]of [[15.55,19.88,9.84],[15.43,-18.16,12.6]]){
      m.box(s*x,z,.33,w,10.49,10.77,chalk);
    }
  }
}
function theatre(m){
  stoneShell(m);
  m.frame(0,24.43,0,()=>faceWall(m,true));
  m.frame(0,-24.45,PI,()=>faceWall(m,false));
  for(const s of sides){
    for(const [width,z,len,count,apron]of [[15.18,19.76,9.08,5,false],[14.56,1.51,26.91,14,true],[15.10,-18.29,12.06,6,false]]){
      m.frame(s*width,z,-s*PI/2,()=>wingWall(m,len,count,apron));
    }
  }
  clerestory(m);
}

// Two flights can be reached from the side alleys. The front
// steps and the landing are also solid in the distant geometry.
function portico(m,w,front){
  const t=1.20,rise=.16,runs=front?.532:.519;
  const z=front?2.47:2.27,h=front?3.69:3.63,e=front?w+1.23:w+.72;
  const rear=.404;
  m.box(0,z/2,w,z,.015,t,0xb2a390,0,3,3,0xcac1b3);
  m.tread(0,z/2,w,z,t);
  // Independent dressed treads expose their risers without any stacked
  // coplanar side faces. The underside disappears into the square.
  const n=m.near?6:3;
  for(let i=0;i<n;i++){
    const a=z+6*runs*i/n,b=z+6*runs*(i+1)/n;
    const topY=t-(i+1)*rise*6/n;
    wall(m,0,b,w,deck-.12,topY,0xb3a48d);
    top(m,0,(a+b)/2,w,b-a,topY,0xffffff,street,steps);
    m.tread(0,(a+b)/2,w,b-a,topY);
    if(m.near)lip(m,0,b+.044,w-.236,.086,topY-.054,topY+.03,0xddd5c4);
  }
  for(const s of sides){
    const x=s*(w/2+.23),run=6*runs;
    const a=z+.03,b=z+run+.09;
    // Continuous stone stringer slopes to the bottom step.
    m.box(x,z*.505,.57,z*1.049,-.09,t+.335,ash);
    m.box(x,z*.55,.733,z*1.028,t+.237,t+.459,edge);
    m.rect(x,z*.534,.751,z*1.102,t+.59);
    for(const side of sides){
      const r=x+side*.201;
      m.face([r,.03,a],[r,.03,b],[r,.52,b],[r,t+.34,a],0xa99c8c);
    }
    m.face([x-.26,t+.36,a],[x+.26,t+.36,a],[x+.26,.53,b],[x-.26,.53,b],0xded6c7);
    m.rect(x,(a+b)/2,.586,b-a,t+.59);
    postBox(m,x,b,.59,.53,0,.59,ash);
    if(m.near){
      m.box(x,b,.68,.6,.56,.68,edge);
      m.box(x,a,.638,.61,t-.08,t+.5,ash);
      m.box(x,a,.865,.68,t+.43,t+.56,edge);
      m.beam([x,t+.396,a],[x,.589,b],.096,edge);
    }
  }
  // The exposed door fronts sit behind the paired uprights.
  const count=front?5:3,inc=front?1.954:1.791;
  wall(m,0,rear+.029,w-.31,t,h,0x564948);
  for(let i=0;i<count;i++){
    const x=(i-(count-1)/2)*inc;
    if(m.near){
      lip(m,x,.478,inc-.193,.106,t+.027,h-.055,0x9d8270);
      wall(m,x,.524,inc-.269,t+.079,h-.194,0xffffff,glass,doors);
      for(const d of sides){
        m.beam([x+d*.096,1.998,.572],[x+d*.096,2.297,.572],.046,0xdfba7b);
      }
    }
  }
  if(!m.near)panel(m,0,.481,w-.43,t+.07,h-.14,0xffffff,count,glass,doors);
  m.rect(0,.43,w,.25,h);
  m.rect(0,1.48,e,2.96,h+.41,h);
  m.box(0,1.47,e,2.92,h,h+.41,0xc4b499);
  if(!m.near)return;
  m.box(0,1.53,e+.345,3.19,h+.362,h+.532,0xe9dec6);
  lip(m,0,3.017,e-.2,.19,h+.068,h+.287,0x8f7b66);
  lip(m,0,3.099,e+.07,.121,h+.207,h+.317,recess);
  for(let j=-1;j<=1;j++){
    const x=j*w*.32;
    m.box(x,1.73,.65,.44,h-.086,h+.04,0xae9b7d);
    m.box(x,1.73,.49,.28,h-.119,h-.056,0xffefce);
  }
  for(const s of sides){
    const x=s*(w*.5+.02);
    lip(m,x,1.03,.57,.83,t-.19,h+.083,chalk);
    m.rect(x,.619,.59,.89,h);
    lip(m,x,1.142,.72,.39,t-.08,t+.198,edge);
    lip(m,x,1.13,.76,.52,h-.23,h+.054,edge);
  }
}

function tiledRoof(m,w,d,y,h,vents){
  const a=w/2+.47,b=d/2+.43,r=a-b*.88;
  for(const s of sides){
    const p=[-a,y,s*b],q=[a,y,s*b],l=[-r,y+h,0],t=[r,y+h,0];
    const n=m.near?Math.round(w/5):2;
    const at=(x,z,t)=>x.map((v,j)=>v+(z[j]-v)*t);
    for(let i=0;i<n;i++){
      const p0=at(p,q,i/n),p1=at(p,q,(i+1)/n),q1=at(l,t,(i+1)/n),q0=at(l,t,i/n);
      m.face(p0,p1,q1,q0,s===1?0xeee9de:0xbcc4cb,street,tile);
    }
    m.tri([s*a,y,-b],[s*a,y,b],[s*r,y+h,0],0xeee9dd,street,[tile[0],tile[1],[(tile[2][0]+tile[3][0])/2,tile[2][1]]]);
    if(m.near)for(const k of sides)m.beam([s*a,y+.023,k*b],[s*r,y+h+.023,0],.139,0x716c65,5);
  }
  m.box(0,0,a*2-.02,b*2-.02,y-.189,y+.059,0x676864);
  if(!m.near)return;
  m.beam([-r,y+h+.034,0],[r,y+h+.034,0],.18,0x736f66,5);
  for(let i=0;i<vents;i++){
    const x=(i-(vents-1)/2)*(r*2-1.34)/(vents-1),z=i%2?.86:-.89;
    const high=y+h+(i%3===1?.55:.71);
    m.box(x,z,.65,.52,y+h-.61,high,0xb5ac9f);
    m.box(x,z,.709,.614,high-.27,high-.077,0x4e4b47);
    m.box(x,z,.804,.69,high-.094,high+.080,0x8d8377);
  }
}
function pairedPane(m,x,z,w,y,t,glowing){
  lip(m,x,z,w+.12,.147,y-.06,t+.07,0xd8d8c9);
  wall(m,x,z+.049,w,y,t,0xffffff,glass,glowing?flatLit:flat);
  lip(m,x,z+.102,w+.234,.165,y-.124,y-.031,0xb6b5a4);
}
function flowerBox(m,x,z,y){
  m.box(x,z,.712,.228,y-.045,y+.215,0x995a37);
  m.box(x,z,.761,.266,y+.126,y+.24,0xcc8651);
  m.foliage(()=>{
    m.ring(x,z,.31,.093,y+.173,.396,.16,y+.39,0x456638,6,0x6c8a42);
    for(const a of [-.217,.12])m.tri([x+a-.06,y+.403,z],[x+a+.065,y+.408,z],[x+a,y+.543,z+.06],0xf99d74);
  });
}
function balcony(m,x,y,j,i) {
  const z=4.308,w=4.87;
  const blue=[0x73b4c1,0x86c1c2,0x7aafb4][(j+i)%3];
  wall(m,x,z,w,y+.02,y+2.67,blue);
  pairedPane(m,x+.816,z+.104,1.32,y+.77,y+2.21,(i*3+j)%6===1);
  wall(m,x-.712,z+.092,.98,y+.118,y+2.28,0xece1cd,glass,doors);
  for(const s of sides){
    m.box(x+s*w*.5,4.756,.19,1.376,y-.023,y+2.692,0xb48667);
    lip(m,x+s*w*.5,5.498,.245,.277,y+.19,y+2.539,0xc59a75);
  }
  m.box(x,4.851,w+.4,1.46,y-.156,y+.056,0xb7a999);
  wall(m,x,5.589,w+.248,y+.019,y+.905,0xf6e3c3,street,brick);
  lip(m,x,5.563,w+.301,.169,y+.07,y+.92,0xb48a6a);
  m.box(x,5.484,w+.337,.293,y+.903,y+1.01,0xe1c39c);
  if((j+i*2)%3===1)flowerBox(m,x+(i%2?-1.02:.71),5.513,y+1.01);
}
function apartment(m) {
  const w=45.96,h=16.2,a=4.19,b=-5.226,r=4.94,base=upper;
  m.box(0,-.518,w,9.416,.84,h,0xe2bb87,0,3,3,0xb6afa0);
  m.rect(0,-.518,w,9.59,h+2.33);
  m.rect(0,4.90,w,1.485,h,4.42);
  m.box(0,-.31,w+.16,10.27,1.08,4.36,0xeee5cf);
  m.rect(0,-.31,w+.16,10.33,4.51);
  m.box(0,-.26,w+.37,10.43,4.29,4.54,0xb29571);
  tileFront(m,w,r,base);
  tiledRoof(m,w,10.88,h,2.09,7);
  if(!m.near){
    panel(m,0,5.55,w,4.54,h-.09,0xffffff,5,glass,dwellingBay);
    panel(m,0,b-.06,w,4.47,h-.066,0xdfe1db,7,glass,dwellingBay);
    for(const s of sides)m.frame(s*w/2,0,-s*PI/2,()=>wall(m,4.856,.062,1.40,4.57,h-.19,0xbc885e));
    return;
  }
  panel(m,0,a+.058,w,4.58,h-.05,0xfff5de,9,street,brick);
  for(let j=0;j<4;j++){
    const y=4.72+j*2.82;
    for(let i=0;i<5;i++){
      const x=(i-2)*9.07;
      balcony(m,x,y,j,i);
      for(const s of sides)pairedPane(m,x+s*3.508,a+.13,1.123,y+.793,y+2.18,(i*2+j+5*s)%7===1);
    }
  }
  for(const s of sides){
    m.frame(s*w/2,-.52,-s*PI/2,()=>{
      for(let j=0;j<5;j++){
        const y=4.62+2.28*j;
        panel(m,0,.043,9.4,y,y+2.28,0xf1e5cd,2,street,plaster);
      }
      for(let j=0;j<4;j++)pairedPane(m,-s*1.618,.093,.89,5.31+j*2.82,6.628+j*2.82,j===2);
    });
    for(const x of [-19.23,-9.57,9.57,19.23])m.beam([x,1.29,s*5.51],[x,h-.15,s*5.51],.105,0x8b8b7a);
  }
  m.frame(0,b,PI,()=>{
    for(let i=0;i<16;i++){
      const x=(i-7.5)*2.78;
      for(let j=0;j<4;j++){
        const y=5.51+j*2.821;
        pairedPane(m,x,.127,i%3===2?.86:1.36,y,y+1.31,(i+j*3)%9===6);
      }
      if(i%5===2)wall(m,x,.295,1.39,upper+.28,3.67,0xe9ecdd,glass,doors);
      else wall(m,x,.293,1.43,upper+.78,3.86,0xdbd7c9,glass,flat);
    }
  });
}
function tileFront(m,w,z,y){
  const n=15;
  if(!m.near){
    panel(m,0,z+.125,w-.25,y+.37,4.19,0xdce7e5,n,glass,shop);
    return;
  }
  lip(m,0,z-.047,w+.052,.141,y-.032,y+.247,0x9c9283);
  for(let j=0;j<n;j++){
    const x=(j-7)*2.99,isDoor=j%5===2;
    if(!isDoor){
      lip(m,x,z-.002,2.784,.22,y+.58,4.057,0xd4d0b9);
      wall(m,x,z+.042,2.572,y+.631,4.002,0xffffff,glass,shop);
      lip(m,x,z+.096,2.803,.167,y+.493,y+.627,edge);
      continue;
    }
    lip(m,x,z+.18,2.083,.384,y+.114,4.116,0xcfbd9d);
    wall(m,x,z+.235,1.811,y+.153,3.95,0xfef4e7,glass,doors);
    m.rect(x,z+.06,2.07,.42,4.08);
    m.box(x,z+.46,2.298,1.028,y+.01,y+.146,0xb1a89b);
    m.tread(x,z+.46,2.29,1.02,y+.146);
    m.box(x,z+.38,2.38,1.11,4.063,4.231,0xd1c497);
  }
}
function lowBlock(m,w,d,blue){
  const doorY=upper+.18,t=blue?7.17:7.56;
  m.box(0,0,w,d,.57,t,blue?0xd1dce1:0xe0d3bc,0,3,3,0xb5aaa4);
  m.rect(0,0,w+.22,d+.25,t+1.56);
  tiledRoof(m,w,d,t,1.56,4);
  if(!m.near){
    panel(m,0,d/2+.065,w-.51,upper+.5,t-.27,0xccccbc,8,hall,sash);
    return;
  }
  pair(m,0,0,w,d,(width,s)=>{
    const first=s===1;
    const n=Math.abs(s)===1?9:2;
    lip(m,0,.101,width-.167,.125,upper-.37,doorY+.083,ash);
    for(let j=0;j<n;j++){
      const x=(j-(n-1)/2)*(width-.48)/n;
      const entrance=first&&j===4;
      if(entrance){
        wall(m,x,.146,1.55,doorY,3.838,0xe7dbc3,glass,doors);
        m.box(0,.326,2.13,.824,upper-.32,doorY,0xb4a493);
        m.tread(0,.32,2.09,.83,doorY);
        m.box(0,.381,2.29,1.07,3.856,4.04,0xcac5b4);
      }else pairedPane(m,x,.125,1.192,2.109,3.602,(j+s)%7===3);
      pairedPane(m,x,.125,1.145,5.002,6.371,(j+5*s)%6===3);
    }
  });
}
function housing(m) {
  // The staggered lot follows the diagonal of the northern street.
  m.frame(63.88,.21,-101.43*PI/180,()=>apartment(m));
  m.frame(48.19,12.49,-100.46*PI/180,()=>lowBlock(m,24.08,6.61,true));
  m.frame(42.71,-13.75,-102.51*PI/180,()=>lowBlock(m,23.04,7.19,false));
}

function square(m,l,r,a,b,h,c) {
  const w=r-l,d=b-a;
  m.tread((l+r)/2,(a+b)/2,w,d,h);
  const pts=[[l,b],[r,b],[r,a],[l,a]];
  for(let j=0;j<4;j++)seam(m,pts[j],pts[(j+1)%4],h-.54,h,ash);
  const n=m.near?Math.ceil(w/5.7):2,k=m.near?Math.ceil(d/5.7):2;
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    top(m,l+(i+.5)*w/n,a+(j+.5)*d/k,w/n,d/k,h,tint(c,1-((i+2*j)%5)*.008),street,paving);
  }
}
function crossing(m) {
  // The two level pads differ by 1.20 m. Broad paving stones follow the
  // interpolated grade here in ten 12 cm rises. The dirt lane stays open.
  const z=31.66,w=4.32;
  const limits=[23.4,30.16,31.34,32.33,33.36,34.36,35.37,36.42,37.47,38.49,39.54,45.4];
  for(let i=0;i<11;i++){
    const a=limits[i],b=limits[i+1],y=deck+.12*i;
    top(m,(a+b)/2,z,b-a,w,y,0xfff6e6,street,i>0&&i<10?steps:paving);
    if(i>0)seam(m,[a,z-w/2],[a,z+w/2],y-.13,y,0x9d9285);
    for(const s of sides)wall(m,(a+b)/2,z+s*w/2,b-a,y-.317,y,0x9c9081);
    m.tread((a+b)/2,z,b-a,w,y);
  }
}
function plaza(m) {
  square(m,-31.44,23.4,-25.86,38.67,deck,0xebe7de);
  square(m,45.4,75.64,-26.27,34.06,upper,0xded5c5);
  crossing(m);
  if(!m.near)return;
  for(const s of sides){
    for(const x of [s*5.58,s*8.29])top(m,x,34.08,.147,9.16,.108,0x897b67);
    top(m,s*11.22,30.12,5.58,.167,.108,0xa59985);
    for(const x of [s*10.77,s*14.319])top(m,x,26.35,1.04,.47,.11,0xf2efdc,street,drain);
  }
  for(let j=0;j<16;j++){
    const z=-24.12+j*3.54;
    top(m,75.31,z,.391,3.487,upper+.034,0xd2c9be,street,drain);
  }
  for(let j=0;j<22;j++){
    const x=-29.83+j*2.42;
    top(m,x,38.37,2.42,.39,.12,j%2===0?0xe3d5bc:0xc8baa1);
  }
}

// Multi-lobed deciduous crowns are separate from the limewashed trunks.
// A few thin tips hang below the willows. Winter retains the bare forks.
function crown(m,x,y,z,w,h,d,c,seed,n=7){
  const point=(i,q)=>{
    const a=2*PI*i/n+(q===1?.257:0),b=.914+.12*cos(2*a+.87*seed);
    return [x+w*b*cos(a),y+h*((q===0?-.29:.24)+.142*sin(3*a+seed)),z+d*b*sin(a)];
  };
  const peak=[x+w*.12,y+h,z-d*.076],base=[x-w*.07,y-h,z+d*.046];
  const p=i=>point(i,0),q=i=>m.near?point(i,1):p(i);
  for(let i=0;i<n;i++){
    const shade=.965+.09*sin(i*13.55+seed);
    m.tri(base,p(i),p(i+1),tint(c,.68*shade));
    if(m.near)m.face(p(i),q(i),q(i+1),p(i+1),tint(c,shade));
    m.tri(q(i),peak,q(i+1),tint(c,1.14*shade));
  }
}
function tree(m,x,z,y,h,r,s,willow=false){
  const bark=0x70584a,root=[x,y-.06,z],knuckle=[x+.067,y+h*.37,z+.036];
  const colour=willow?0x5b794a:s%2?0x527443:0x708249;
  m.rect(x,z,.41,.39,y+h*.393);
  if(!m.near){
    m.beam(root,[x,y+h*.65,z],.256,bark,3);
    m.foliage(()=>crown(m,x,y+h*.691,z,r,.302*h,r,colour,s,6));
    return;
  }
  m.ring(x,z,.254,.246,y-.093,.157,.15,y+.984,0xdbd7bf,7);
  m.beam([x,y+.846,z],knuckle,.295,bark,6);
  m.beam(knuckle,[x-.116,y+h*.743,z-.042],.189,bark,5);
  m.foliage(()=>crown(m,x,y+h*.794,z,r*.728,h*.214,r*.75,tint(colour,1.10),s));
  for(let j=0;j<7;j++){
    const angle=j*2.396+s;
    const a=cos(angle),b=sin(angle),dx=r*a,dz=r*b;
    const branch=[x+dx*.34,y+h*(.49+j*.021),z+dz*.34];
    const elbow=[x+dx*.72,y+h*(.57+j*.025),z+dz*.72];
    const end=[x+dx*.92,elbow[1]+(willow?-.38:.53),z+dz*.92];
    m.beam(knuckle,branch,.119,bark,4);
    m.beam(branch,elbow,.076,bark,4);
    m.beam(elbow,end,.048,bark,4);
    m.beam(branch,[x+dx*.44-.52*b,elbow[1]+.49,z+dz*.44+.52*a],.056,bark,3);
    m.foliage(()=>{
      const y0=elbow[1]-.091;
      crown(m,x+dx*.574,y0,z+dz*.574,.527*r,h*.206,.565*r,
        tint(colour,.92+.024*j),s+j,6);
      if(!willow)return;
      for(let i=0;i<5;i++){
        const u=-.28+i*.142,v=cos(angle+u),w=sin(angle+u);
        const pt=[x+r*.876*v,y0,z+r*.876*w];
        const low=[x+r*(1.018+.033*i)*v,y0-1.14-.65*cos(s+i+j)**2,z+r*w*1.065];
        m.tri([pt[0]-.22*w,pt[1],pt[2]+.22*v],low,[pt[0]+.22*w,pt[1],pt[2]-.22*v],tint(colour,.76+.048*i));
      }
    });
  }
}
function bed(m,x,z,y,w,d,axis=0,roses=false){
  m.frame(x,z,axis,()=>{
    if(!m.near){
      m.foliage(()=>m.box(0,0,w,d,y-.09,y+.734,0x5a6b37));
      return;
    }
    m.rect(0,0,w,d,y+.89);
    m.box(0,0,w,d,y-.132,y+.216,0xbaae97);
    top(m,0,0,w-.24,d-.229,y+.249,0x927a61,street,grit);
    const n=max(2,Math.round(w/1.06));
    for(let j=0;j<n;j++){
      const u=((j+.5)/n-.5)*(w-.4),c=[0x587041,0x486030,0x67793a,0x536634][j%4];
      m.beam([u,y+.201,0],[u,y+.529,.025],.079,0x796043,4);
      m.foliage(()=>{
        crown(m,u,y+.548+.046*cos(j),.054*sin(4*j),w/n*.639,.364,d*.377,c,j+7,6);
        if(!roses)return;
        for(let i=0;i<7;i++){
          const a=i*5.983+j*1.321,h=y+.794+.19*sin(a);
          const X=u+.244*cos(15*a),Z=.427*sin(6*a);
          m.tri([X-.078,h,Z],[X,h+.174,Z+.037],[X+.086,h,Z-.093],
            [0xf19277,0xffedbc,0xcd504c][(i+j)%3]);
        }
      });
    }
  });
}
function lamp(m,x,z,y,reverse=false){
  const angle=reverse?PI/2:0;
  const h=y+6.38;
  m.rect(x,z,.319,.319,h);
  m.frame(x,z,angle,()=>{
    if(!m.near){m.beam([0,y,0],[0,h,0],.137,0xe3dfcd,3);return;}
    m.ring(0,0,.196,.196,y-.056,.123,.123,y+.53,0xebeadf,7);
    m.ring(0,0,.122,.122,y+.471,.076,.076,h-.668,0xdddacb,8);
    const elbow=[[0,h-.79,0],[0,h-.305,.054],[0,h-.093,.173],[0,h+.038,.408],[0,h+.27,1.534]];
    for(let i=1;i<elbow.length;i++)m.beam(elbow[i-1],elbow[i],.074,iron,5);
    m.disc(0,0,.112,h-.925,h-.77,iron,6);
    m.beam([0,h+.25,1.36],[0,h+.36,1.94],.182,iron,5);
    m.face([-.085,h+.158,1.397],[.085,h+.158,1.397],[.085,h+.258,1.882],[-.085,h+.258,1.882],0xffffff,glass,enamel);
  });
}
function bicycle(m,x,z,y,a,colour){
  if(!m.near)return;
  m.frame(x,z,a,()=>{
    m.rect(0,0,1.774,.41,y+1.13);
    const tube=(a,b,w=.051,c=colour)=>m.beam(a,b,w,c,4);
    const seat=[-.23,y+.837,0],fork=[.394,y+.782,0],pedal=[-.056,y+.313,0];
    for(const s of sides){
      const axle=[s*.556,y+.333,0];
      const wheel=t=>[axle[0]+.312*cos(t*PI/8),axle[1]+.312*sin(t*PI/8),0];
      for(let j=0;j<16;j++){
        tube(wheel(j),wheel(j+1),.053,0x302c28);
        if(!(j%2))tube(axle,wheel(j),.035,0x929186);
      }
      tube(axle,s>0?fork:seat);
      if(s===-1)tube(axle,pedal);
    }
    tube(seat,pedal);tube(seat,fork);tube(pedal,fork);
    tube(fork,[.364,y+1.038,0]);
    tube([.36,y+1.038,-.218],[.36,y+1.038,.218],.052,0x382e29);
    tube([-.243,y+.798,0],[-.268,y+.942,0]);
    m.box(-.27,0,.263,.151,y+.914,y+.999,0x3b3028);
    tube([-.81,y+.724,0],[-.282,y+.724,0],.047,iron);
    tube([-.554,y+.33,0],[-.794,y+.723,0],.047,iron);
    tube(pedal,[-.04,y+.035,.168],.04,0x443b34);
  });
}
function garden(m) {
  for(const s of sides){
    bed(m,s*14.4,37.18,deck,10.46,2.21,0,true);
    if(s>0)tree(m,18.34,37.17,deck+.22,6.21,1.704,8+s);
    bed(m,-29.34,s*12.4,deck,15.39,2.31,PI/2,true);
    tree(m,-29.4,s*13.29,deck+.22,8.67,3.33,5+s,true);
    bed(m,21.76,1+s*13.26,deck,10.63,1.84,PI/2);
    tree(m,21.74,1+s*13.99,deck+.22,7.81,2.039,2+s);
  }
  bed(m,54.02,32.19,upper,8.08,1.95,0,true);
  tree(m,54.65,32.15,upper+.22,7.71,2.06,5);
  for(const z of [-19,-7.42,3.31]){
    bed(m,74.28,z,upper,5.116,1.31,PI/2,true);
    tree(m,74.29,z,upper+.23,6.84+sin(z),1.523,z>0?9:7);
  }
  lamp(m,-21.93,37.26,deck);
  lamp(m,22.42,37.26,deck);
  lamp(m,74.54,-12.9,upper,true);
  lamp(m,74.54,9.23,upper,true);
  if(m.near)for(const h of [5.28,5.857]){
    const sag=i=>[-21.93+44.35*i/12,h-.59*sin(PI*i/12),37.24];
    for(let i=0;i<12;i++)m.beam(sag(i),sag(i+1),.038,iron);
  }
  bicycle(m,-27.41,14.23,deck,1.39,0x515d63);
  bicycle(m,55.256,17.32,upper,1.324,0x773f2c);
}
