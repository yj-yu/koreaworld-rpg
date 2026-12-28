// Expo-ro, Daejeon. The open side of the upper gallery faces the Gapcheon.
// Plan in metres from OpenStreetMap contributors (way 923326999, ODbL).
import fs from 'node:fs';
import {parseExact} from './lib/json-merge.mjs';
import {edges} from './lib/residential-shell.mjs';
import {retailShell,shopCladding} from './lib/retail-shell.mjs';
import {addPolyFrustum,mulberry32} from './lib/heritage-park-kit.mjs';

const id='daejeon-expo-store',x=35699,z=132177,axis=Math.atan2(2.7,266.6);
const plan=[
  [103.08,-62.15],[103.12,-8.74],[22.51,-8.73],[22.54,3.97],
  [42.64,4.07],[42.62,11.97],[21.52,11.98],[21.46,35.88],
  [-48.04,35.99],[-163.54,35.96],[-163.54,-62.15],
];
const roof=50.7,lip=52.04,top=57.28,base=24.84,shop=5.63;
const stone=0xd2c6b3,amber=0xb79264,shade=0x353437,steel=0x888e8c;
const pale=0xdeddd1,tin=0xb2bbbc,slate=0x53575b,ink=0x1a2228;
const walnut=0x80553a,glass=0x5c777f,olive=0x58744a;
const rng=mulberry32(923326999);
const rect=(l,r,s,t)=>[[l,s],[r,s],[r,t],[l,t]];
const tau=Math.PI*2;

// Independent prints in the two tall frames on the stone returns.
// Concentric orbits, particles and the coloured arc are painted here.
function prints(x,y){
  const a=x<128,u=(x%128-64)/64,v=(y-48)/48;
  const r=Math.hypot(u+.15,v*1.44),theta=Math.atan2(v*1.44,u+.15);
  let col=a?[237,217,186]:[26,57,82];
  for(let j=0;j<8;j++){
    const h=.11*j+.04*Math.sin(j*.8+theta*4);
    if(r>.27+h&&r<.36+h&&Math.cos(theta*2+j*.42)>.2)
      col=(a?[[34,87,104],[195,66,55],[233,164,72]]:[[228,140,89],[127,210,200],[235,182,117]])[j%3];
  }
  if(r<.23)col=a?[50,80,108]:[231,108,71];
  const ring=Math.hypot((u+v*.54)*.67,(v-u*.19)*2.8);
  if(Math.abs(ring-.68)<.028||Math.hypot(u-.68,v+.33)<.089)col=[250,219,123];
  const gain=.62+.13*(1-v*v)*(1-u*u);
  return [col,col.map(c=>c*gain)];
}
function paint(x,y){
  if(y<96){
    const u=x%16,v=y%16;
    const grit=2.2*Math.sin(x*8.53+y*17.7)+1.9*Math.sin(y*.5+x*.15);
    const tint=grit+((x>>4)*11+(y>>4)*7)%9-4-(u===0||v===0?9:0);
    const t=y/96,g=54+17*t+86*t**5*(.72+.28*Math.cos(x*tau/64))+(u===0?-4:0);
    return [[211,202,184].map(c=>c+tint),[g,g*.8,g*.63]];
  }
  if(y<192){
    // A silver screen by day. Three long gallery windows and patches of
    // reflected lamplight sit behind the regularly spaced exterior fins.
    const i=Math.floor((y-96)/32),v=(y-96)%32,u=x%16,j=x>>4;
    const t=x/255;
    const floor=v>23||v<4;
    const mullion=u===0||v===4||v===23;
    const tint=(floor?14:-7)+11*Math.cos(t*8+i)+6*Math.sin(t*18+i*1.8);
    const day=mullion?[149,165,168]:[182,200,203].map(c=>c+tint+(u===1?14:0));
    const warm=(j*31+i*17)%11<8;
    const lit=v>10&&v<22&&(j*19+i*23)%13<6;
    const shine=(u===8||u===9)&&v===8;
    const glow=u<2?.62:mullion?.07:shine?.81:floor?.11:lit?.36+.14*Math.sin(u*.2):.13;
    return [day,(warm?[241,214,175]:[174,211,240]).map(k=>k*glow)];
  }
  if(y<288)return prints(x,y-192);
  if(y<352){
    const v=y-288,u=x%16,j=x>>4;
    if(x>=64&&x<128){
      const r=Math.hypot((x-95.5)/32,(v-31.5)/32);
      const g=121*Math.max(0,1-r)**1.34;
      return [[195,189,174],[g,.78*g,.51*g]];
    }
    if(x<64){
      const w=23+4*Math.cos(y*.32)+(v%5===0?-7:0);
      return [[134,143,146].map(c=>c+w),[w,w,w]];
    }
    const tint=8*Math.cos(.35*x)+v*.88-(u===0?29:0);
    const g=v%16===1||u===1?.35:.74+.16*Math.cos(j*5.3+v*.15);
    return [[76,102,114].map(c=>c+tint),[252,207,125].map(c=>g*c)];
  }
  return shopCladding(x,y);
}
const {b,box,quad,beam,flat,hit,panel,face,litQuad,farBox,write}
  =retailShell({x,z,axis,paint,trim:[252,242,222]});
const wall=(a,d,dx,dz)=>(u,h,r=0)=>[a+dx*u+dz*r,h,d+dz*u-dx*r];
const band=(p,l,r,y,h,d,c)=>quad(p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),c);
const light=(p,l,r,y,h,d,c)=>litQuad(p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),c);
const tex=(p,l,r,y,h,d,...uv)=>face([p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d)],...uv);
const slat=(p,l,r,h,t,w,d,c)=>{
  band(p,l,r,h,h+t,d+w,c);
  quad(p(l,h,d),p(l,h,d+w),p(r,h,d+w),p(r,h,d),shade);
  quad(p(l,h+t,d),p(r,h+t,d),p(r,h+t,d+w),p(l,h+t,d+w),c);
};
const front=wall(0,30.44,-1,0),north=wall(0,-62.15,1,0);
const west=wall(-162.8,0,0,-1),east=wall(21.46,0,0,1);
const core=[[-162.8,-62.15],[21.46,-62.15],[21.46,35.88],[3.4,35.88],
  [3.4,30.44],[-152.17,30.44],[-152.17,9.25],[-162.8,9.25]];
const upper=rect(-163.54,21.46,-62.15,35.88);
const wing=rect(21.46,103.08,-62.15,-8.74);
const bridge=[[21.46,4.04],[42.64,4.07],[42.62,11.97],[21.46,11.98]];

function seams(p,l,r,y,h,d=0){
  for(let j=1;j<4;j++){
    const v=y+(h-y)*j/4;
    band(p,l,r,v-.076,v+.061,d+.059,slate);
    band(p,l,r,v+.059,v+.112,d+.067,pale);
  }
  const n=Math.ceil((r-l)/13);
  for(let j=0;j<=n;j++){
    const u=l+(r-l)*j/n;
    band(p,u-.027,u+.027,y,h,d+.038,steel);
  }
}
function podium(){
  hit(core,-8,base);
  hit(upper,base,roof);
  hit(wing,-8,44.8);
  hit(bridge,33.12,39.66);
  flat(upper,roof,0xc3bdae);
  flat(upper,base,shade,false);
  edges(b,core,(i,L,p,f)=>{
    if(i===1){
      f(0,53.41/L,-8,base,0,slate);
      panel(p,53.41/L,1,-7,base,0,0,L-53.41);
      return;
    }
    f(0,1,-8,shop,0,ink);
    if(i===2||i===3||i===5||i===6){
      panel(p,0,1,-.36,shop,.14,4,L);
      for(let j=0;j<=Math.round(L/1.74);j++){
        const u=j/Math.round(L/1.74);
        beam(p(u,-.4,.23),p(u,shop,.23),.086,slate);
      }
      f(0,1,4.62,4.81,.21,amber);
    }
    if(i===4){
      panel(p,0,1,shop,base,0,0,L);
      seams(front,-3.4,152.17,shop,base);
    }else{
      panel(p,0,1,shop,base,0,0,L);
      if(L>15)seams((u,h,d)=>p(u/L,h,d),0,L,shop,base);
    }
    f(0,1,base-.49,base,.132,shade);
    f(0,1,shop-.11,shop+.09,.129,amber);
  });
  // Flush doors at street level, recessed below the corner display.
  for(const [p,l,r] of [[front,-3.4,152.17],[north,-162.8,21.46],[west,-9.25,62.15],[east,-8.7,35.88]]){
    const n=Math.ceil((r-l)/15.32);
    for(let j=0;j<n;j++){
      const a=l+(r-l)*j/n,d=l+(r-l)*(j+1)/n;
      tex(p,a+.33,d-.33,-.38,shop,.15,0,352,128,32);
      band(p,a,d,4.58,4.76,.22,slate);
      band(p,a+.07,d-.07,.23,.43,.28,steel);
      light(p,a+.58,d-.58,5.28,5.34,.18,'lobby');
      for(let j=0;j<8;j++){
        const k=a+j*(d-a)/8;
        band(p,k-.055,k+.055,-.29,shop,.26,shade);
      }
      beam(p(a,-.7,.28),p(a,shop,.28),.31,stone);
    }
    slat(p,l,r,shop,.24,.77,0,stone);
  }
  edges(b,upper,(i,L,p,f)=>{
    if(i!==1)panel(p,0,1,base,roof,0,0,L);
    else{
      panel(p,0,53.41/L,44.8,roof,0,0,53.41);
      panel(p,53.41/L,1,base,roof,0,0,L-53.41);
    }
    f(0,1,roof-.16,lip,0,tin);
    f(1,0,roof,lip,-.23,slate);
    quad(p(0,lip,0),p(1,lip,0),p(1,lip,-.23),p(0,lip,-.23),pale);
    if(i<2){
      for(let j=0;j<3;j++)f(0,1,30.6+j*6.54,30.75+j*6.54,.064,steel);
    }
  });
  // The enclosed 7F route to the tower spans the passage, never the street.
  flat(bridge,39.66,tin);
  flat(bridge,33.12,slate,false);
  edges(b,bridge,(i,L,p,f)=>{
    if(i%2)return;
    f(0,1,33.12,33.86,0,stone);
    panel(p,0,1,33.86,39.06,0,4,L);
    f(0,1,39.06,39.66,0,steel);
    for(let j=0;j<=14;j++){
      const u=j/14;
      beam(p(u,33.62,.06),p(u,39.31,.06),.084,slate);
    }
    for(const h of [33.46,37.31,39.12])f(0,1,h,h+.125,.07,slate);
    light((u,h,d)=>p(u/L,h,d),.32,L-.32,33.44,33.51,.082,'lobby');
  });
  for(let a=23;a<42;a+=3.4){
    box(a,a+.15,33.01,33.13,4.1,11.93,ink);
    litQuad([a+.02,33,5],[a+.12,33,5],[a+.12,33,11],[a+.02,33,11],'lobby');
  }
}
// A projecting fin has a deep shaded return and a narrow luminous edge.
// The light stays on its front and the first few cm of each side.
function screen(p,l,r,n){
  const y=base+.19,h=lip-.06;
  const width=(r-l)/n;
  for(let j=0;j<n;j+=16){
    const m=Math.min(n-j,16);
    tex(p,l+j*width,l+(j+m)*width,y,h,.08,0,96,16*m,96);
  }
  for(let j=0;j<=n;j++){
    const u=l+j*width,a=u-.119,v=u+.119;
    band(p,u-.123,u+.123,y,h,.114,slate);
    for(const a of [u-.119,u+.119]){
      const [i,k]=a<u?[.13,.47]:[.47,.13];
      quad(p(a,y,i),p(a,h,i),p(a,h,k),p(a,y,k),a<u?tin:steel);
    }
    light(p,a,v,y,h,.65,'trim');
    // The LED is visible along the blade when walking parallel to the wall.
    for(const k of [-1,1]){
      const at=u+k*.119,t=k<0?.47:.65,f=k<0?.65:.47;
      litQuad(p(at,y+.07,t),p(at,h-.06,t),p(at,h-.06,f),p(at,y+.07,f),'trim');
    }
  }
  for(let j=0;j<=3;j++){
    const a=y+(h-y)*j/3;
    band(p,l,r,a-.1,a+.12,.145,tin);
    band(p,l,r,a-.28,a-.12,.143,steel);
  }
  slat(p,l,r,base,.22,.61,0,slate);
  slat(p,l,r,h,.12,.62,0,steel);
  for(const u of [l,r])quad(p(u,y,0),p(u,h,0),p(u,h,.65),p(u,y,.65),tin);
}
function faceGarden(){
  const south=wall(0,35.88,-1,0),corner=wall(-163.54,0,0,-1);
  screen(south,-3.4,163.84,116);
  screen(corner,-36.19,-9.25,19);
  // The glass extends beyond the set-back stonework at the west end.
  for(let i=0;i<20;i++){
    const a=-163.19+i*.54;
    box(a,a+.096,base-.23,base+.03,9.25,35.58,tin);
    for(let j=0;j<13;j++){
      const d=9.63+j*1.99;
      litQuad([a,base-.25,d],[a+.104,base-.25,d],[a+.104,base-.25,d+1.16],[a,base-.25,d+1.16],'trim');
    }
  }
  for(let j=0;j<39;j++){
    const u=j*3.86-1;
    beam(front(u,base-.22,.06),front(u,base-.22,5.5),.115,tin);
    litQuad(front(u-.06,base-.36,.24),front(u-.06,base-.36,4.97),
      front(u+.06,base-.36,4.97),front(u+.06,base-.36,.24),'steel');
  }
}
function poster(p,u,h,w,print){
  const a=u-w/2,r=u+w/2,y=5.71;
  band(p,a-.47,r+.47,y-.32,h+.32,.22,shade);
  for(const x of [a-.23,r+.23])beam(p(x,y-.07,.14),p(x,h+.17,.14),.17,steel);
  tex(p,a,r,y,h,.31,print*128,192,128,96);
  for(const v of [y,h])slat(p,a-.46,r+.46,v,.22,.25,.22,steel);
  light(p,a,r,h-.12,h,.451,'lobby');
}
function window(p,u,w,d){
  const y=base-.68;
  const a=u-w/2,r=u+w/2;
  band(p,a-.48,r+.48,-.16,y+.14,d,shade);
  for(let j=0;j<2;j++){
    const x=a+j*w/2;
    tex(p,x,x+w/2,.35,y,d+.082,128,288,128,64);
  }
  for(let i=0;i<=16;i++){
    const l=a+i*w/16;
    beam(p(l,-.36,d+.13),p(l,y+.06,d+.13),i%4?.088:.18,i%4?tin:shade);
  }
  for(let i=1;i<9;i++){
    const h=i*y/9;
    band(p,a,r,h-.054,h+.076,d+.18,shade);
  }
  for(let j=0;j<4;j++){
    const s=a+(j+.5)*w/4;
    beam(p(s,shop,d+.09),p(s,shop-.67,d+.09),.043,steel);
    light(p,s-.19,s+.19,shop-.78,shop-.56,d+.18,'trim');
  }
  for(const side of [-1,1]){
    const x=u+side*(w*.5+.32);
    beam(p(x,-.62,d+.41),p(x,y+.09,d+.41),.43,stone);
    light(p,x-.057,x+.057,.2,y-.08,d+.85,'lobby');
  }
}
function entrance(p,u,rise,n,sill){
  const h=rise+4.64;
  const reach=3.1*n;
  for(let i=-n;i<n;i++){
    const a=u+i*3.1;
    const m=a+1.55;
    band(p,a,a+3.1,-.67,h,sill,shade);
    for(const k of [-1,1]){
      const l=m+.73*k-.68,r=m+.73*k+.68;
      light(p,l,r,rise-.33,h-.14,sill+.05,'lobby');
      band(p,l,r,rise+2.21,rise+2.26,sill+.08,steel);
      band(p,l,r,rise+3.02,rise+3.07,sill+.08,tin);
      light(p,l+.45,r-.45,rise+1.53,rise+1.64,sill+.09,'glass');
    }
    for(const k of [-1,1])beam(p(m+.19*k,rise+.87,sill+.21),p(m+.19*k,rise+1.91,sill+.21),.045,amber);
    band(p,a,a+3.1,rise+3.31,rise+3.47,sill+.137,slate);
    band(p,a,a+3.1,rise+.12,rise+.24,sill+.21,steel);
    beam(p(a,rise-.67,sill+.23),p(a,h,sill+.23),.09,steel);
    light(p,m-.52,m+.52,rise+3.76,rise+3.88,sill+.15,'trim');
  }
  const a=u-reach,r=u+reach;
  for(const l of [a,r])beam(p(l,-.66,sill+.11),p(l,h+.26,sill+.11),.26,amber);
  slat(p,a-.57,r+.57,h,.39,3.83,sill,amber);
  for(let j=0;j<=n*2;j++){
    const l=a+j*3.1;
    beam(p(l,h+.06,sill+.06),p(l,h+.06,sill+3.8),.069,steel);
    if(j%2===0)beam(p(l,h+.28,sill+3.41),p(l,h+2.26,sill-.62),.059,tin);
  }
  for(const d of [sill+.38,sill+2.41,sill+3.48]){
    litQuad(p(a,h-.06,d),p(a,h-.06,d+.093),p(r,h-.06,d+.093),p(r,h-.06,d),'trim');
  }
  for(const u of [a-.57,r+.57]){
    quad(p(u,h,sill),p(u,h+.39,sill),p(u,h+.39,sill+3.83),p(u,h,sill+3.83),slate);
  }
}
function street(){
  window(front,41.4,23.47,.447);
  window(north,-44.61,15.6,.447);
  entrance(front,41.4,0,3,1.06);
  entrance(north,-44.61,.48,2,1.06);
  entrance(east,1.17,.05,2,.47);
  entrance(west,.4,.68,2,.47);
  poster(wall(-152.17,0,0,-1),-21.46,21.51,10.7,0);
  poster(wall(0,35.88,-1,0),-12.24,32.8,10.1,1);
}
// The collision table is metre-aligned to the game axes. Project the stairs
// and the horizontal platforms through the same small rotation as the GLB.
const plat=[];
const cs=Math.cos(axis),sn=Math.sin(axis);
function platform(path,slope){
  const pts=path.map(([u,v])=>[+(cs*u-sn*v).toFixed(3),+(sn*u+cs*v).toFixed(3)]);
  plat.push({pts,slope});
}
function highGarden(){
  const y=roof,step=.37,dh=.18,n=18,h=y+n*dh;
  const foot=-14.35,landing=foot-n*step;
  const left=-84.2,right=-79.6;
  platform(upper,[roof,0,0]);
  const slab=rect(-111,-51,-56,landing);
  box(-111,-51,y,h,-56,landing,pale);
  hit(slab,y-.06,h);
  platform(slab,[h,0,0]);
  platform(rect(left,right,landing,foot),[y+dh,-dh/step*cs,-foot*cs,dh/step*sn,foot*sn,dh]);
  for(let j=0;j<n;j++){
    const d=foot-step*j,v=y+(j+1)*dh;
    quad([left,v-dh,d],[right,v-dh,d],[right,v,d],[left,v,d],slate);
    quad([left,v,d],[right,v,d],[right,v,d-step],[left,v,d-step],stone);
    if(j%3===1)litQuad([left+.15,v-.07,d+.016],[right-.15,v-.07,d+.016],
      [right-.15,v-.032,d+.016],[left+.15,v-.032,d+.016],'trim');
  }
  for(const u of [left,right]){
    const k=u===left?-1:1;
    const m=u+.18*k;
    quad([u,y,foot],[u,y,landing],[u,h,landing],[u,y+dh,foot],shade);
    quad([u,y+dh,foot],[u,h,landing],[m,h,landing],[m,y+dh,foot],tin);
    quad([m,y,foot],[m,y+dh,foot],[m,h,landing],[m,y,landing],steel);
    for(let j=0;j<=n;j+=3){
      const d=foot-j*step,v=y+j*dh;
      beam([u,v,d],[u,v+1.03,d],.05,steel);
    }
    beam([u,y+1.01,foot],[u,h+1.01,landing],.075,walnut);
    hit(rect(u-.085,u+.085,landing,foot),y-.06,h+1.02);
  }
  function rail(a,c,e,f,v){
    const length=Math.hypot(e-a,f-c),n=Math.ceil(length/2.65);
    const p=wall(a,c,(e-a)/length,(f-c)/length);
    for(let j=0;j<=n;j++)beam(p(j*length/n,v),p(j*length/n,v+1.21),.046,slate);
    for(const d of [.27,.51,.75,.99,1.21])beam(p(0,v+d),p(length,v+d),.044,d===1.21?walnut:slate);
    const path=[[0,-.06],[length,-.06],[length,.06],[0,.06]].map(([u,r])=>{
      const [x,,z]=p(u,v,r);
      return [x,z];
    });
    hit(path,v-.09,v+1.22);
  }
  rail(-111,-56,-51,-56,h);
  rail(-51,-56,-51,landing,h);
  rail(-51,landing,right,landing,h);
  rail(left,landing,-111,landing,h);
  rail(-111,landing,-111,-56,h);
  edges(b,upper,(i,L,p)=>{
    hit([p(0,0),p(1,0),p(1,0,-.23),p(0,0,-.23)].map(([u,,v])=>[u,v]),y-.11,lip);
  });
  // A windowed roof entrance and the higher maze behind its own parapet.
  const house=rect(-108,-87,-48,-26);
  hit(house,h-.14,top);
  box(-108,-87,h,top-.39,-48,-26,stone);
  box(-108.36,-86.64,top-.39,top,-48.36,-25.64,pale);
  edges(b,house,(i,L,p,f)=>{
    panel(p,.06,.94,h+.09,top-.51,.05,4,L*.88);
    f(0,1,top-.74,top-.56,.09,walnut);
    for(let j=1;j<14;j++)beam(p(j/14,h,.13),p(j/14,top-.37,.13),.072,amber);
  });
  for(let j=0;j<6;j++){
    const a=-77.58+3.75*j;
    const c=j%2?-46:-51,d=j%2?-26.12:-31.12;
    for(const [l,r,s,t] of [[a,a+1.24,c,d],[a,a+3.08,j%2?d-1.31:c,j%2?d:c+1.31]]){
      hit(rect(l,r,s,t),h-.08,h+1.56);
      box(l,r,h,h+1.38,s,t,0x416036);
      box(l-.06,r+.06,h+1.35,h+1.57,s-.06,t+.06,0x608348);
    }
  }
  for(let j=0;j<9;j++){
    const x=-80.2+j*3;
    litQuad([x,h+.03,-23.1],[x,h+.03,-22.95],[x+.86,h+.03,-22.95],[x+.86,h+.03,-23.1],'lobby');
  }
}
// Irregular islands leave pale paths between the family grove, deck,
// central lawns and the rectangular open field. Use the same RF datum.
function garden(){
  const y=roof;
  const cluster=(path,hex,rise=.33,round=true)=>{
    let pts=path;
    if(round){
      pts=path.flatMap(([x,z],i)=>{
        const [a,d]=path[(i+1)%path.length];
        return [.22,.78].map(t=>[x+(a-x)*t,z+(d-z)*t]);
      });
    }
    flat(pts,y+rise,hex);
    platform(pts,[y+rise,0,0]);
    edges(b,pts,(i,len,p,f)=>{
      f(0,1,y-.04,y+rise,0,olive);
      if(i%3===1&&len>3){
        litQuad(p(.15,y+.09,.015),p(.15,y+.15,.015),p(.86,y+.15,.015),p(.86,y+.09,.015),'lobby');
      }
    });
  };
  function tree(a,d,r=1.42,scale=1){
    const h=y+.23+(2.09+rng()*.93)*scale;
    const green=[0x55733b,0x66884c,0x3e6b45,0x627345,0x48673f][Math.floor(rng()*5)];
    const frustum=(v,w,c,k,hex,n=6,capTop=false)=>addPolyFrustum(b,{cx:a,cz:d,y0:v,y1:w,r0:c,r1:k,sides:n,hex,capTop});
    frustum(y-.03,h,.116,.075,walnut,4);
    if(r>1.72){
      for(let j=0;j<3;j++){
        const t=tau*j/3;
        beam([a+.89*Math.cos(t),y+.23,d+.89*Math.sin(t)],[a,y+1.82,d],.069,walnut);
      }
    }
    // Irregular silhouettes with smaller crowns that turn with the trunk.
    const crown=(x,z,h,r,v,hex,n)=>{
      const ring=Array.from({length:n},(_,i)=>{
        const u=(i/n+rng()*.045)*tau,rad=(.82+rng()*.27)*r;
        return [x+rad*Math.cos(u),h+(rng()-.5)*.41,z+rad*Math.sin(u)];
      });
      const lo=[x,h-.79*v,z],hi=[x+.12*r,h+.91*v,z-.14*r];
      for(let j=0;j<n;j++){
        const p=ring[j],q=ring[(j+1)%n];
        b.pushTri(0,p,q,lo,hex);
        b.pushTri(0,p,hi,q,hex);
      }
    };
    const t=rng()*tau;
    crown(a,d,h,r,r*.98*scale,green,8);
    for(let j=0;j<2;j++){
      const v=t+j*2.43;
      const x=a+r*.53*Math.cos(v),z=d+r*.53*Math.sin(v);
      crown(x,z,h+.34-j*.51,.61*r,.81*r,j?0x477043:0x74905b,6);
    }
  }
  function bench(a,d,dir=1){
    for(let j=-2;j<=2;j++){
      const z=d+j*.135;
      box(a-1.42,a+1.42,y+.42,y+.52,z-.052,z+.052,walnut);
    }
    light(wall(0,d,-1,0),-a-1.14,-a+1.14,y+.418,y+.47,.342,'lobby');
    for(const k of [-1,1]){
      box(a+1.12*k-.07,a+1.12*k+.07,y,y+.44,d-.29,d+.29,slate);
      beam([a+1.12*k,y+.39,d-.25*dir],[a+1.12*k,y+.97,d-.38*dir],.06,slate);
    }
    for(const h of [.73,.932])box(a-1.42,a+1.42,y+h-.075,y+h+.075,d-.44*dir-.06,d-.44*dir+.06,walnut);
  }
  function bollard(a,d){
    box(a-.117,a+.117,y,y+.897,d-.117,d+.117,shade);
    for(const k of [-1,1])light(wall(a,d,0,k),-.097,.097,y+.62,y+.79,.127,'trim');
    for(const k of [-1,1]){
      const p=wall(a,d,k,0);
      light(p,-.093,.093,y+.62,y+.79,.132,'trim');
    }
    // A shielded lamp washes a small patch of the path.
    face([[a-1.16,y+.027,d-1.16],[a-1.16,y+.027,d+1.16],
      [a+1.16,y+.027,d+1.16],[a+1.16,y+.027,d-1.16]],64,288,64,64);
  }
  const turf=0x6f8f49,leaf=0x537242;
  // Family grove, with two paths crossing directly under the timber deck.
  cluster([[-160,-13],[-151,-13],[-151,3],[-150.5,15],[-160,20]],leaf);
  cluster([[-146,14],[-140,7],[-131,7],[-124,12],[-108,8],[-106,15],[-115,29],[-122,26],[-126,21],[-138,26]],turf);
  cluster([[-140,1.7],[-139,-2],[-132,-9],[-124,-5],[-122,1.71]],turf);
  cluster([[-120,1.6],[-117,-3],[-104,-9],[-103,1.72],[-111,2]],leaf);
  cluster([[-102,1.3],[-99,-7],[-82,-11],[-93,1.6]],turf);
  cluster([[-103,16],[-101,7],[-96,6.84],[-86,11]],turf);
  cluster([[-152,31],[-151,17],[-145,27],[-140,28],[-127,24],[-119,31]],leaf);
  cluster([[-113,31],[-100,20],[-94,14],[-84,12],[-77,16],[-70,31]],turf);
  cluster([[-65,31],[-66,20],[-50,22],[-47,31]],leaf);
  cluster([[-46,31],[-51,23],[-33,23],[-23,17],[-34,31]],turf);
  for(const [a,d] of [[-155,-1],[-155,-9],[-136,-1],[-130,-5],[-111,-1],[-99,-1],[-91,-5],
    [-142,16],[-135,14],[-134,19],[-127,15],[-115,22],[-111,16],[-117,15],
    [-145,29],[-128,28],[-96,27],[-100,24],[-91,27],[-85,28],[-65,26],[-56,26],[-37,26]]){
    tree(a,d,1.58+rng()*.49);
  }
  // Stepped green agora, a circular reflecting pool, east lawn and field.
  cluster([[-27,-6],[-24,11],[-29,18],[-38,21],[-74,14],[-78,7],[-76,-6],[-60,-11],[-38,-11]],turf);
  for(let k=0;k<3;k++){
    const a=-71.79+.83*k,r=-42.9-.83*k,s=-1.92+.68*k,t=10.99-.68*k;
    box(a,r,y+.32+.26*k,y+.61+.26*k,s,t,k===2?olive:pale);
    if(k<2)light(wall(0,t,-1,0),-r+.36,-a-.36,y+.36+.26*k,y+.43+.26*k,.03,'lobby');
  }
  for(let i=0;i<6;i++)tree(-67.6+i*4.1,12.29,1.35,.91);
  const pond=(low,high,r0,r1,hex,altHex=null)=>addPolyFrustum(b,{
    cx:-85.44,cz:4.69,y0:y+low,y1:y+high,r0,r1,sides:32,hex,altHex});
  pond(.02,.34,5.26,4.59,leaf);
  pond(.33,.49,3.72,3.67,ink);
  pond(.48,.52,3.53,3.53,glass,0x65818a);
  platform(Array.from({length:24},(_,i)=>[-85.44+Math.sin(tau*i/24)*4.98,4.69+Math.cos(tau*i/24)*4.98]),[y+.34,0,0]);
  for(let j=0;j<18;j++){
    const t=j*tau/18;
    const at=s=>[-85.44+3.72*Math.sin(s),y+.39,4.69+3.72*Math.cos(s)];
    const a=at(t),v=at(t+.13);
    litQuad(a,[a[0],y+.45,a[2]],[v[0],y+.45,v[2]],v,'lobby');
  }
  cluster([[-22,-13],[-1,-13],[-1,30],[-14,30],[-21,12]],turf);
  cluster([[-24,-55],[17,-55],[17,-15],[-24,-15]],leaf,.26,false);
  box(-20.31,13.62,y+.22,y+.39,-52.63,-20.13,pale);
  box(-18.91,12.21,y+.38,y+.46,-51.23,-21.53,turf);
  for(let k=0;k<5;k++)tree(-18.6,-8.8+6.19*k,1.53,.89);
  cluster([[-153,-52],[-146,-56],[-144,-38],[-149,-22],[-153,-18]],leaf);
  cluster([[-142,-27],[-139,-29],[-139,-19],[-128,-18],[-130,-15],[-143,-16]],turf);
  cluster([[-136,-57],[-117,-57],[-114,-48],[-121,-49]],turf);
  for(const [a,d] of [[-143,-21],[-140,-19],[-120,-52],[-131,-55],[-136,-17],[-151,-45]])tree(a,d,1.89);
  for(let i=0;i<8;i++)tree(-150.7,-51.84+i*4.5,1.38,1.16);
  platform(rect(-20.31,13.62,-52.63,-20.13),[y+.43,0,0]);
  for(let j=0;j<3;j++){
    platform(rect(-71.79+.83*j,-42.9-.83*j,-1.92+.68*j,10.99-.68*j),[y+.61+.26*j,0,0]);
  }
  for(const [a,d] of [[-123,9],[-153,20],[-104,15],[-79,18],[-46,21],[-28,-16]])bench(a,d);
  for(const [a,d] of [[-147,-19],[-116,-12],[-103,-13],[-88,-14],[-63,-14],[-47,-13],
    [-26,8],[-37,21.8],[-79,10.1],[-79,.4],[-115,8.3],[-143,7.92],[-146,22],[-100,17.8],[-72,25.4],[-144,-30],[-142,-46],[-121,-48],[-114,-32],[-129,-18],[-120,-18],[-117,-27],[-146,-41]])bollard(a,d);
}
function westPark(){
  const y=roof;
  // The deck runs above the path. One stair turns north at its west end.
  const dh=.17,n=14,h=y+n*dh,step=.35;
  const x0=-149.8,x1=-101.6,a=2.49,d=5.69;
  const run=n*step;
  const floor=rect(x0,x1,a,d);
  box(x0,x1,h-.24,h,a,d,walnut);
  hit(floor,h-.24,h);
  platform(floor,[h,0,0]);
  for(let i=0;i<128;i++){
    const x=x0+i*(x1-x0)/128;
    quad([x,h+.016,a],[x,h+.016,d],[x+.035,h+.016,d],[x+.035,h+.016,a],shade);
  }
  for(const z of [a,d]){
    for(let j=0;j<=16;j++){
      const x=x0+j*(x1-x0)/16;
      if(j%2===0)beam([x,y+.06,z],[x,h+.06,z],.17,slate);
      if(z===a&&j===0)continue;
      beam([x,h,z],[x,h+1.02,z],.065,slate);
    }
    const l=z===a?x0+3.2:x0;
    hit(rect(l,x1,z-.083,z+.083),h-.06,h+1.04);
    for(let j=1;j<=4;j++){
      const t=h+j*.256;
      beam([l,t,z],[x1,t,z],j===4?.081:.033,j===4?walnut:slate);
    }
    const p=wall(0,z,z===d?-1:1,0);
    light(p,z===d?-x1:x0,z===d?-x0:x1,h-.18,h-.122,.02,'lobby');
  }
  // Lights are also visible from inside the deck.
  for(let j=0;j<16;j++){
    const u=x0+(x1-x0)*(j+.5)/16;
    for(const z of [a,d]){
      if(z===a&&j===0)continue;
      const p=wall(0,z,z===a?-1:1,0);
      const v=z===a?-u:u;
      band(p,v-.67,v+.67,h+.68,h+.88,.018,shade);
      light(p,v-.54,v+.54,h+.72,h+.78,.043,'lobby');
    }
  }
  for(const east of [true,false]){
    const k=east?x1+run:a-run;
    const path=east?rect(x1,k,a,d):rect(x0,x0+3.2,k,a);
    // c*x+s*z in the garden frame is the distance along the deck.
    const wz=east?-sn:cs,wx=east?-cs:-sn,t=east?-k:k;
    platform(path,[y+dh,wz*dh/step,-t*wz,wx*dh/step,-t*wx,dh]);
    const p=(v,r,u)=>east?[k-r,v,a+u]:[x0+u,v,k+r];
    for(let j=0;j<n;j++){
      const r=step*j,v=y+(j+1)*dh;
      quad(p(v,r,0),p(v,r+step,0),p(v,r+step,3.2),p(v,r,3.2),walnut);
      quad(p(v-dh,r,0),p(v,r,0),p(v,r,3.2),p(v-dh,r,3.2),slate);
    }
    for(let j=0;j<n;j+=2){
      const r=step*j,v=y+(j+1)*dh;
      litQuad(p(v-.087,r-.02,.29),p(v-.033,r-.02,.29),p(v-.033,r-.02,2.91),p(v-.087,r-.02,2.91),'lobby');
    }
    for(const u of [0,3.2]){
      beam(p(y,0,u),p(h,run,u),.11,slate);
      beam(p(y+1.05,0,u),p(h+1.05,run,u),.066,walnut);
      for(let j=0;j<=n;j+=2)beam(p(y+dh*j,step*j,u),p(y+dh*j+1.05,step*j,u),.044,steel);
      hit([p(0,0,u-.061),p(0,0,u+.061),p(0,run,u+.061),p(0,run,u-.061)]
        .map(([a,,d])=>[a,d]),y-.06,h+1.06);
    }
  }
  // A bamboo screen on the east of the garden's upper level.
  box(-47,-36,y,y+.34,-55,-22,olive);
  platform(rect(-47,-36,-55,-22),[y+.34,0,0]);
  for(let j=0;j<36;j++){
    const a=-46+rng()*9,d=-54+rng()*30,h=y+3.7+rng()*1.57;
    beam([a,y+.31,d],[a,h,d],.059,0x698346);
    addPolyFrustum(b,{cx:a,cz:d,y0:h-1.68,y1:h+.24,r0:.28,r1:.78,
      sides:4,capTop:true,hex:j%3?0x5d823f:0x8a9c54});
  }
  // Glazed rooftop access by the playground. Metal ribs stand proud of
  // the glass, with a frame at the head of each bay.
  const lobby=rect(-137,-118,-27,-20.4);
  hit(lobby,y,y+4.04);
  box(-137.19,-117.81,y+3.62,y+4.04,-27.12,-20.28,tin);
  edges(b,lobby,(i,L,p,f)=>{
    panel(p,0,1,y,y+3.62,0,4,L);
    const n=Math.round(L/2.13);
    for(let j=0;j<=n;j++){
      const u=j/n;
      beam(p(u,y,.12),p(u,y+3.88,.12),.094,tin);
    }
    f(0,1,y+3.28,y+3.44,.08,slate);
  });
  // The play surface, slide and a full-bodied dinosaur with an open jaw.
  const pit=[[-144,-49],[-133,-54],[-118,-47],[-113,-37],[-115,-30],[-132,-29],[-142,-36]];
  flat(pit,y+.051,0xc17a56);
  flat([[-143,-45],[-134,-53],[-126,-48],[-138,-38]],y+.071,0xb69869);
  for(const k of [-1,1]){
    beam([-121,y+.39,-34+k*.91],[-126,y+1.81,-34+k*.91],.15,0x609cb8);
    box(-127,-126,y+.03,y+1.84,-34+k*.91-.06,-34+k*.91+.06,glass);
  }
  quad([-120.7,y+.11,-34.9],[-120.7,y+.11,-33.1],[-126.3,y+1.68,-33.1],[-126.3,y+1.68,-34.9],0x8bb8cb);
  box(-126.99,-126.14,y+1.59,y+1.7,-34.9,-33.1,0x8bb8cb);
  for(let j=0;j<8;j++){
    const u=-127-j*.246,v=y+1.68-j*.208;
    box(u-.251,u,v-.211,v,-34.88,-33.12,j%2?0x6994a9:0x789eac);
  }
  for(const k of [-1,1]){
    const z=-34+k*.93;
    beam([-129,y+.68,z],[-126.77,y+2.4,z],.065,tin);
    beam([-126.77,y+1.68,z],[-126.77,y+2.4,z],.056,tin);
  }
  const skin=0x986246,sand=0xc08962;
  const at=(u,v,w)=>[-131.8+u,y+v,-39+w];
  // Loft the torso from the tip of the tail to the crest of the skull.
  function body(rows,colour){
    const n=12;
    const spine=rows.map(([u,v,r,t])=>Array.from({length:n},(_,i)=>at(u,v+r*Math.cos(tau*i/n),t*Math.sin(tau*i/n))));
    for(let j=1;j<spine.length;j++){
      const A=spine[j-1],B=spine[j];
      for(let i=0;i<n;i++)quad(A[i],A[(i+1)%n],B[(i+1)%n],B[i],i>=4&&i<=7?sand:colour);
    }
    for(const [j,r] of [[0,1],[spine.length-1,-1]]){
      const a=spine[j];
      for(let i=1;i<n-1;i++)b.pushTri(0,a[0],a[r===1?i+1:i],a[r===1?i:i+1],colour);
    }
  }
  body([[-6.7,2.72,.05,.05],[-5.8,2.14,.19,.18],[-3.9,1.94,.36,.33],
    [-2.19,2.42,.66,.57],[-.7,2.82,1.05,.89],[.46,2.81,1.17,.95],
    [1.76,3.16,.88,.66],[2.32,3.86,.74,.54],[2.84,4.59,.74,.59],
    [3.61,4.91,.58,.62],[4.7,5.1,.38,.42],[5.11,5.11,.29,.27]],skin);
  body([[2.48,4.05,.23,.46],[3.32,4.04,.24,.56],[4.78,3.74,.18,.31]],skin);
  function spot(u,v,w,r,hex){
    const [cx,cy,cz]=at(u,v,w);
    addPolyFrustum(b,{cx,cz,y0:cy-r*.83,y1:cy+r*.83,r0:r*.69,r1:r,sides:6,hex,capBot:true});
  }
  for(const k of [-1,1]){
    const limb=(p,q,r)=>beam(at(...p),at(...q),r,skin);
    limb([-.35,2.97,k*.59],[.48,1.79,k*.89],.59);
    limb([.48,1.79,k*.89],[-.13,.79,k*.94],.38);
    limb([-.13,.79,k*.94],[.33,.21,k*1.04],.24);
    for(const d of [-.24,0,.24])limb([.26,.23,k*1.04],[1.03,.11,k*1.04+d],.16);
    limb([1.62,3,k*.51],[1.71,2.37,k*.71],.17);
    limb([1.71,2.37,k*.71],[2.42,2.57,k*.81],.099);
    for(const q of [[.48,1.79,.89,.435],[-.13,.79,.94,.23],[1.71,2.37,.71,.14]]){
      spot(q[0],q[1],q[2]*k,q[3],skin);
    }
    spot(3.41,5.02,k*.572,.133,ink);
    spot(4.82,5.14,k*.366,.072,shade);
    for(const t of [-1,1])limb([2.31,2.56,k*.81],[2.56,2.43+t*.124,k*.84],.069);
    for(let i=0;i<5;i++){
      const u=3.36+i*.29,v=4.6+i*.089,w=k*(.331-i*.034);
      const A=at(u,v,w),B=at(u+.19,v+.063,w),C=at(u+.09,v,w-k*.136),tip=at(u+.092,v-.31,w-k*.07);
      for(const [a,c] of [[A,B],[B,C],[C,A]])b.pushTri(0,a,c,tip,pale);
    }
  }
  hit(rect(-132.67,-130.65,-40.24,-37.7),y,y+3.76);
}
function service(){
  // Loading bays are on the north side of the short east wing.
  flat(wing,43.8,0xb9b5ac);
  edges(b,wing,(i,L,p,f)=>{
    if(i===3)return;
    for(let j=0;j<Math.ceil(L/25);j++){
      const n=Math.ceil(L/25);
      tex(p,j/n,(j+1)/n,-8,43.8,0,0,288,64,64);
    }
    f(0,1,-8,1.17,.071,slate);
    f(0,1,43.61,44.8,0,tin);
    f(1,0,43.61,44.8,-.15,slate);
    quad(p(0,44.8),p(1,44.8),p(1,44.8,-.15),p(0,44.8,-.15),pale);
    for(let j=0;j<6;j++){
      f(0,1,7.2+5.75*j,7.51+5.75*j,.13,slate);
      if(i!==0||j===0){
        f(.07,.93,7.53+5.75*j,8.36+5.75*j,.11,ink);
        const n=Math.floor(L/2.36);
        for(let k=2;k<n-2;k++){
          if(k%7<2)continue;
          light(p,k/n,(k+.9)/n,7.62+5.75*j,8.25+5.75*j,.14,(k+3*j)%9===0?'lobby':'steel');
        }
      }
    }
  });
  for(let j=0;j<8;j++){
    const u=30+j*8.93;
    band(north,u-3.35,u+3.35,-.62,6.74,.18,shade);
    band(north,u-2.87,u+2.87,.54,5.79,.21,steel);
    for(let k=0;k<14;k++)band(north,u-2.87,u+2.87,.91+.34*k,.99+.34*k,.29,slate);
    light(north,u-1.71,u+1.71,6.13,6.37,.25,'lobby');
  }
  slat(north,26,97,6.65,.55,1.92,.22,steel);
  for(const u of [34,51,68,85]){
    box(u-5,u+5,43.78,46.7,-47,-23,steel);
    box(u-5.16,u+5.16,46.56,46.94,-47.15,-22.85,tin);
    for(const d of [-43,-35,-27]){
      addPolyFrustum(b,{cx:u,cz:d,y0:46.92,y1:47.37,r0:3,r1:2.66,sides:12,hex:slate});
      addPolyFrustum(b,{cx:u,cz:d,y0:47.36,y1:47.49,r0:2.34,r1:2.04,sides:12,hex:ink});
      for(let k=-2;k<=2;k++)box(u-1.77,u+1.77,47.48,47.62,d+.64*k-.071,d+.64*k+.071,tin);
    }
  }
}
function distant(){
  farBox(-70.54,-13.12,-8,184,32.84,98,stone);
  farBox(-70.54,-13.12,base,185,lip-base,98,tin);
  farBox(-80.17,34.8,base,167.2,27.15,3.56,0x9fb9c1,1);
  farBox(-41.4,30.7,0,23.4,24.79,1.48,0x688191,1);
  farBox(62.26,-35.45,-8,81.62,52.8,53.4,steel);
  farBox(63,-35.44,44.8,59,2.6,25,slate);
  farBox(32,8,33.12,21.18,6.54,7.93,0x789497,1);
  farBox(-81,-38.5,roof,60,3.24,35,stone);
  farBox(-97.5,-37,roof+3.24,21,top-roof-3.24,22,stone);
  farBox(-117,4,roof,46,2.42,3.2,walnut);
  farBox(-69,8,roof,148,1.52,41,olive);
}
podium();
faceGarden();
street();
service();
garden();
highGarden();
westPark();
distant();

await write({id,gu:'대전 유성구',top,plan,dem:50.1,radius:185,treeRadius:25,plat,
  name:'대전신세계 Art & Science',title:'Daejeon Shinsegae Art & Science',
  notes:'Original exterior by scripts/gen-daejeon-expo-store.mjs. OpenStreetMap contributors (ODbL), way 923326999. Estimated elevation and garden layout. Original prints on the lower facades. See audit/regional-landmarks/daejeon-expo-store.md.'});
// Keep the adjoining hotel and the elevated connection on the same fitted
// ground, including on the first frame before the terrain has streamed in.
const tower=JSON.parse(fs.readFileSync('scripts/regional-landmarks/bespoke/daejeon-expo-tower.json','utf8'));
const file='public/data/world-static.json',world=parseExact(fs.readFileSync(file,'utf8'));
world.landmarkDemY[tower.hero.id]=tower.demY;
fs.writeFileSync(file,JSON.stringify(world)+'\n');
