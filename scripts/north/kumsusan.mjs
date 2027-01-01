// Kumsusan Palace of the Sun. North is toward the viewing plaza (+Z here).
// The widths, asymmetric western annex and two round basins come from the
// mapped polygons. Vertical proportions above the plinth, the stonework and
// the unseen sides are estimates from the oblique and axial photographs.
import { PI, TAU, TEX, cos, sin, mix, tint } from './model-kit.mjs';
import { burnish } from './bronze.mjs';

const ends=[-1,1];
const snow=0xedece7, ivory=0xdad8d2, white=0xf7f5f2, mist=0xc8c7c5;
const silver=0xb8b8b6, granite=0xbebcb5, shadow=0x747473, deep=0x353c42, metal=0x6c7377;
const gilt=0xd89d3d, gold=0xf7cb72, copper=0xa36c3d, bronze=0x8a5032;
const grass=0x63934c, hedge=0x457034, trim=0x34562c;
const silk=TEX.ryomyong;
const rand=i=>{const q=sin(54.65+i*14.811)*7312.181;return q-Math.floor(q);};
function patch(x,y,w,h) {
  const uv=(u,v)=>[(u-2.31)/251.38,1-(v-2.31)/251.38];
  return [uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
}
const relief=patch(4,4,65,159), leaves=patch(75,4,52,96), badge=patch(144,3,90,90);
const roses=patch(75,105,175,56), pavers=patch(4,169,125,82), banner=patch(135,169,117,49);
const flowers=patch(135,223,117,29);
function panel(m,x,z,w,b,t,uv,c=0xffffff,cell=silk) {
  m.face([x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z],c,cell,uv);
}
function stone(m,x,z,w,d,b,t,c=ivory,joint=2.3,rise=1.52,top=c){
  m.box(x,z,w,d,b,t,c,m.near?TEX.panel:0,joint,rise,top);
}
function mass(m,x,z,w,d,y,b=-3,c=ivory) {
  stone(m,x,z,w,d,b,y,c);
  m.rect(x,z,w,d,y);
}
// A deep dark underside, a narrow row of projecting brackets, then the
// pale parapet. The same roof line can be seen from the canal and the hill.
function eave(m,x,z,w,d,h,out=2,brackets=true) {
  m.box(x,z,w+.54,d+.54,h-1.04,h-.69,silver);
  m.box(x,z,w+2*out-.35,d+2*out-.35,h-.68,h-.27,shadow);
  stone(m,x,z,w+2*out,d+2*out,h-.26,h+.83,snow,2.9,1.1,granite);
  m.box(x,z,w+2*out+.17,d+2*out+.17,h+.82,h+1.02,white);
  m.box(x,z,w-2,d-2,h+1.01,h+1.67,ivory,0,3,3,silver);
  if(!m.near || !brackets)return;
  for(const side of ends) {
    const n=Math.round(w/1.78),l=Math.round(d/1.78);
    for(let i=0;i<n;i++)m.box(x+((i+.5)/n-.5)*w,z+side*(d/2+out*.42),.47,out*.85,h-1.68,h-.7,mist);
    for(let i=0;i<l;i++)m.box(x+side*(w/2+out*.42),z+((i+.5)/l-.5)*d,out*.82,.46,h-1.71,h-.7,mist);
    for(let i=0;i<=Math.floor(w/7.3);i++){
      const u=x+(i/Math.floor(w/7.3)-.5)*(w-1.55);
      m.box(u,z+side*(d/2+out-.73),.37,.33,h+1.02,h+1.79,metal);
      m.box(u,z+side*(d/2+out-.73),.49,.45,h+1.79,h+1.96,white);
    }
  }
}
function pier(m,x,z,w,b,t,c=snow){
  m.box(x,z,w,.48,b,t,c);
  if(!m.near)return;
  m.box(x,z+.052,w+.23,.56,b,b+.32,mist);
  m.box(x,z+.08,w+.33,.65,t-.36,t,ivory);
  m.box(x,z+.15,w+.44,.79,t-.14,t+.04,white);
}
function bays(m,x,z,w,b,t,n,blind=false){
  const step=w/n;
  for(let i=0;i<n;i++){
    const u=x-w/2+(i+.5)*step;
    if(blind) {
      if(m.near) {
        panel(m,u,z+.055,step-.87,b+.32,t-.51,relief);
        m.box(u,z+.137,step-.64,.3,b+.16,b+.37,ivory);
      } else panel(m,u,z+.05,step-.62,b+.28,t-.34,relief);
    } else {
      panel(m,u,z+.065,step-.8,b+.45,t-.25,leaves);
      if(m.near)m.box(u,z+.09,step-.76,.28,t-.75,t-.32,metal);
    }
  }
  for(let i=0;i<=n;i++)pier(m,x-w*.5+i*step,z+.27,.8,b,t);
}
function facade(m,x,z,w,d,b,t,n,k) {
  for(const s of ends){
    m.frame(x,z+d/2*s,s>0?0:PI,()=>bays(m,0,0,w-1,b,t,n,true));
    m.frame(x+w/2*s,z,-s*PI*.5,()=>bays(m,0,0,d-1,b,t,k,true));
  }
}
// The middle roof is stepped back on both sides of the frames. The wings
// have six arched recesses each, with a second row on the outer returns.
function upper(m) {
  mass(m,0,-12.6,126.5,56.8,31.95,14.12);
  for (const s of ends) {
    m.frame(0,0,s>0?0:PI,()=>{
      const z=s>0?15.8:41;
      for(const d of ends)bays(m,d*43.82,z,37.28,18.55,31.33,6,true);
    });
    m.frame(s*63.25,-12.6,-s*PI/2,()=>bays(m,0,0,55.46,18.55,31.33,9,true));
  }
  eave(m,0,-12.6,126.5,56.8,32.21,2.95);
  stone(m,0,-.74,45.28,49.34,15.91,40.35,snow);
  m.rect(0,-.74,45.28,49.34,40.35,15.91);
  for(const s of ends){
    m.frame(s*22.64,-.74,-s*PI/2,()=>bays(m,0,0,47.42,18.84,38.14,8,true));
    for(let i=0;i<2;i++){
      const x=s*(11.9+i*6.43);
      m.box(x,24.03,5.05,.12,19.46,35.85,silver);
      stone(m,x,24.19,4.55,.28,19.72,35.41,snow,1.48,2);
      pier(m,x+s*3.13,24.21,.96,18.51,37.28);
    }
    pier(m,8.59*s,24.24,.84,18.52,37.24);
  }
  stone(m,0,24.14,16.16,.59,18.39,37.15,snow,1.62,1.9);
  // Original fixed illustration. Each stone frame masks its own crop.
  for(const s of ends){
    const x=3.2*s;
    m.box(x,24.64,6.23,.49,24.17,31.97,granite);
    m.box(x,24.91,5.98,.25,24.35,31.81,white);
    m.box(x,25.1,5.65,.17,24.49,31.69,shadow);
    const uv=patch(s===1?128:5,5,122,162);
    panel(m,x,25.22,5.5,24.54,31.57,uv,0xffffff,TEX.rim);
    m.box(x,24.86,6.34,.76,24.05,24.27,snow);
  }
  if(m.near){
    panel(m,0,24.66,13.5,20.34,23.83,roses);
    for(let j=-3;j<=3;j++){
      const x=j*1.56,y=21.45+.07*j*j;
      m.beam([x,y,24.71],[x+Math.sign(x||1)*.54,y+.31,24.71],.13,white);
      for(let i=0;i<7;i++){
        const a=i*TAU/7;
        m.beam([x,y,24.79],[x+.39*cos(a),y+.39*sin(a),24.79],.2,mist);
      }
    }
  }
  stone(m,0,24.32,45.6,1.31,18.02,19.12,snow,3.4);
  m.box(0,24.2,45.83,1.61,35.9,36.43,mist);
  for(let i=-10;i<=10;i++){
    m.box(i*2.14,24.027,1.74,.3,36.84,38.24,metal);
    if(m.near)m.box(i*2.14,24.203,.34,.12,36.77,38.31,silver);
  }
  eave(m,0,-.74,45.28,49.34,39.28,3.64);
  // The top clerestory sits in the shadow of two separately cantilevered caps.
  mass(m,0,-.36,34.5,33.7,46.31,40.92,mist);
  facade(m,0,-.36,34.5,33.7,40.97,46.12,7,7);
  m.box(0,17.28,7.93,1.87,40.9,46.42,snow);
  panel(m,0,18.24,4.77,41.03,46.26,badge);
  if(m.near)for(let i=0;i<27;i++){
    const a=i*TAU/27;
    m.beam([2.1*cos(a),43.65+2.34*sin(a),18.27],[2.28*cos(a+.15),43.65+2.55*sin(a+.15),18.44],.19,i%2?gilt:gold);
  }
  eave(m,0,-.36,34.5,33.7,47.05,3.19);
  stone(m,0,-.48,31.57,30.1,48.66,49.96,metal,1.7);
  m.box(0,-.48,35.67,34.44,49.92,50.56,white);
  m.box(0,-.48,34.29,32.8,50.5,50.97,mist);
  flag(m,0,11.32,50.95,11.6,2.45);
}

function flag(m,x,z,y,h,r) {
  if(m.near) {
    m.disc(x,z,.22,y,y+.51,mist,8);
    m.disc(x,z,.094,y+.48,y+h,metal,7);
    m.disc(x,z,.133,y+h-.045,y+h+.23,gold,7);
  } else m.beam([x,y,z],[x,y+h+.21,z],.18,metal);
  const n=m.near?7:3;
  const at=(i,f)=>{
    const u=i/n;
    return [x+.085+u*.51*r,y+h-r*(.055+f*1.51+u*.28),z+u*.27*r+sin(7.9*u)*.099*r];
  };
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n;
    const uv=[mix(banner[0],banner[1],a),mix(banner[0],banner[1],b),mix(banner[3],banner[2],b),mix(banner[3],banner[2],a)];
    m.face(at(i,1),at(i+1,1),at(i+1,0),at(i,0),white,silk,uv);
  }
}
function steps(m,x,z,w,count,run,low,high) {
  if(!m.near) {
    const a=x-w/2,b=x+w/2,end=z+count*run;
    m.face([a,low,end],[b,low,end],[b,high,z],[a,high,z],ivory);
    for(const u of [a,b])m.tri([u,low,end],[u,high,z],[u,low,z],granite);
    return;
  }
  const rise=(high-low)/count;
  for(let i=0;i<count;i++){
    const v=z+run*(i+.5),t=high-rise*(i+1);
    m.box(x,v,w,run+.012,t-rise-.04,t,granite,0,3,3,ivory);
    m.tread(x,v,w,run+.016,t);
    if(m.near)m.box(x,v+.5*run,w+.008,.06,t-.068,t,snow);
  }
}
function porch(m) {
  // Low square vestibule, flanked by colonnades and two roofed stair landings.
  mass(m,0,-5.5,198,58.8,14.32);
  eave(m,0,-5.5,198,58.8,14.37,2.63,false);
  mass(m,0,-75.6,58,90.4,10.2,-4,mist);
  eave(m,0,-75.6,58,90.4,10.43,1.4,false);
  for(const s of ends){
    // Lower halls sit forward of the side walls. Paired flag mounts are
    // attached to the columns instead of the edge of the wide awning.
    const x=s*83.74;
    mass(m,x,4.18,23,41.19,13.95);
    m.box(x,25.36,20.66,.97,3.97,12.47,shadow);
    if(m.near)bays(m,x,25.87,20.3,4.04,12.38,4);
    for(let i=-1;i<=1;i++)flag(m,x+6.19*i,26.96,4.57,8,.99);
    mass(m,s*48,27,48.2,6.9,11.34,-.3,mist);
    m.box(s*48,30.49,47.92,.21,2.32,11.14,deep);
    if(m.near)bays(m,s*48,30.69,47.16,2.69,10.74,8);
    for(let i=0;i<=8;i++){
      const u=s*(24+i*6);
      pier(m,u,37.34,1.54,3.51,11.75);
      m.rect(u,37.34,1.56,.59,11.75);
      if(m.near){
        m.box(u,36.39,1.3,1.66,3.5,11.7,ivory);
        m.rect(u,36.39,1.3,1.66,11.7);
        m.box(u,36.77,1.9,2.65,3.51,3.96,mist);
      }
    }
    stone(m,s*47.3,32.1,52.3,15.2,11.43,12.88,ivory,2.5);
    m.box(s*47.3,32.6,52.56,15.22,12.86,13.24,snow);
    stone(m,s*44.21,36.44,55.83,16.44,-1.86,3.57,mist,2.45);
    m.tread(s*44.21,36.44,55.83,16.44,3.57);
    steps(m,s*48.71,44.66,46.77,21,.47,0,3.57);
    m.box(s*85.57,30.4,26.1,12.29,-1.27,4.05,granite);
    m.tread(s*85.57,30.4,26.1,12.29,4.05);
    steps(m,s*85.57,36.545,26.1,23,.49,0,4.05);
    for(let i=0;i<8;i++){
      const u=30.5+i*8.92;
      m.box(s*u,-34.98,6.8,.32,.73,9.34,metal,TEX.glass,1.5,2.78);
      m.box(s*u,-35.1,7.16,.57,9.33,9.7,white);
    }
  }
  mass(m,0,31.52,41.44,26.24,11.46,-5,snow);
  mass(m,0,51.27,20.26,19.68,12.41);
  mass(m,0,58.31,38.6,11.79,10.97,-1.22,snow);
  // The central brass doors are set into a recessed casing.
  for(let i=-4;i<=4;i++){
    const x=i*4.28;
    if(i!==0) {
      stone(m,x,64.41,4.18,.52,4.83,10.81,ivory,1.48,1.3);
      continue;
    }
    m.box(0,64.34,4.25,.41,5.13,9.65,shadow);
    panel(m,0,64.6,3.97,5.32,9.33,leaves);
    if(m.near) {
      for(const s of ends)m.box(.31*s,64.71,.104,.11,6.65,7.47,gold);
      m.box(0,64.76,4.53,.77,9.47,9.89,snow);
    }
  }
  // Three shallow overhanging slabs are separated by dark reveals.
  m.box(0,51.1,80.8,27.69,10.92,11.34,shadow);
  stone(m,0,51.1,81.51,28.69,11.35,12.65,ivory,3.6);
  m.box(0,51.1,81.82,29.49,12.58,12.96,snow);
  m.box(0,50.89,39.82,24.16,12.92,14.75,deep,TEX.glass,1.42,2.28);
  stone(m,0,48.69,42.7,32.85,14.64,15.56,snow);
  m.box(0,48.69,42.97,33.44,15.49,15.98,white);
  for(const s of ends){
    const x=s*36.82;
    mass(m,x,62.4,33.74,11.46,3.93,-1,mist);
    for(let i=0;i<4;i++){
      const u=x+(i-1.5)*8.22;
      m.box(u,68.19,7.63,.18,.31,3.26,shadow);
      m.box(u,68.27,7.39,.26,.39,3.11,deep);
      if(m.near){
        for(let j=-4;j<=4;j++)m.box(u+.8*j,68.52,.063,.12,.43,3.07,metal);
        m.box(u,68.59,7.45,.39,3.13,3.27,white);
      }
    }
    stone(m,x,62.9,34.32,11.45,3.91,4.31,white);
    // Flared granite cheeks to the main flight.
    m.box(s*18.57,73.01,2.15,16.96,-.57,1.24,mist);
    const a=17.51*s,b=19.65*s;
    for(const u of [a,b])m.face([u,1.23,64.46],[u,6,64.46],[u,1.34,81.48],[u,1.23,81.48],ivory);
    m.face([a,6,64.46],[b,6,64.46],[b,1.34,81.48],[a,1.34,81.48],snow);
    m.rect(s*18.57,73.01,2.15,16.96,5.95);
  }
  stone(m,0,65.58,35,2.57,-2.26,5.24,mist);
  m.tread(0,65.58,35,2.57,5.24);
  steps(m,0,66.86,34.96,30,.488,0,5.24);
}
function hall(m) {
  // The long western hall has a bow front. Concentric arcs describe the
  // glass floor, the stone colonnade and the parapet above it.
  const x=192.4,z=16.27;
  mass(m,x,-34.66,88.77,101.87,12.67,-3.64,mist);
  mass(m,123.25,-18.61,54,62.62,10.17,-3.83,snow);
  eave(m,122.84,-18.61,53.07,62.62,10.36,1.54,false);
  mass(m,-117.6,-1.72,53.24,36.29,10.25,-3.65,mist);
  eave(m,-117.6,-1.72,53.24,36.29,10.32,1.7,false);
  for(const u of [-117.6,121.63]){
    const v=u<0?16.44:12.82;
    for(let i=-5;i<=5;i++){
      stone(m,u+4.3*i,v,3.53,.48,.76,9.2,ivory);
      if(i%2===1||i%2===-1)flag(m,u+4.3*i,v+.72,.49,8.42,1.12);
    }
  }
  mass(m,x,-26.34,57.68,85.43,24.04,11.5,snow);
  for(const s of ends) {
    m.frame(x+s*28.84,-26.34,-s*PI/2,()=>bays(m,0,0,83.79,13.58,22.99,14,true));
    for(let i=0;i<2;i++){
      const u=x+s*(34.27+5.49*i);
      m.box(u,z+.66,4.81,.88,.52,11.9,snow);
    }
  }
  function sweep(r,h,r2,t,c,roof) {
    const n=m.near?32:16;
    const point=(i,rad,y)=>[x-rad*cos(i*PI/n),y,z+rad*sin(i*PI/n)];
    for(let i=0;i<n;i++){
      const a=point(i,r,h),b=point(i+1,r,h),p=point(i+1,r2,t),q=point(i,r2,t);
      m.face(a,b,p,q,c);
      if(roof)m.tri([x,t,z],q,p,roof);
    }
  }
  function floor(w,d,y,height,c) {
    sweep(w*.5,height,w*.5,y,c,granite);
    m.box(x,z-d/2,w,d,height,y,c,0,3,3,granite);
  }
  sweep(32,-3,32,11.5,mist,ivory);
  m.block(Array.from({length:17},(_,i)=>[x-32*cos(i*PI/16),z+32*sin(i*PI/16)]),12.91);
  floor(66.39,94.57,12.91,11.68,snow);
  sweep(28.84,12.86,28.84,23.9,ivory);
  m.block(Array.from({length:19},(_,i)=>[x-29*cos(i*PI/18),z+29*sin(i*PI/18)]),24.8,12.9);
  floor(64.51,86.77,24.74,23.46,snow);
  floor(55.22,83.19,25.93,24.51,mist);
  for(let i=0;i<16;i++){
    const a=(i+.5)*PI/16;
    m.frame(x-28.97*cos(a),z+28.97*sin(a),PI/2-a,()=>{
      panel(m,0,0,4.56,13.5,22.97,relief);
      if(m.near)pier(m,-2.85,-.1,.67,13.1,23.48);
      m.box(0,3.25,4.87,.52,2.58,10.61,silver,TEX.glass,1.6,2.2);
    });
  }
}

function lawn(m,x,z,w,d,c=grass) {
  m.box(x,z,w,d,-.018,.051,granite,0,3,3,c);
  if(!m.near)return;
  for(const s of ends) {
    m.box(x+w*.5*s,z,.28,d,.026,.124,ivory);
    m.box(x,z+d*.5*s,w,.28,.026,.124,ivory);
  }
}
function bed(m,x,z,w,d) {
  m.box(x,z,w,d,.09,.24,hedge);
  if(!m.near)return;
  const n=Math.ceil(w/5.2);
  for(let i=0;i<n;i++) {
    const a=x-w/2+i*w/n,b=a+w/n,h=.31+.07*rand(i+z);
    m.face([a,h,z+d/2],[b,h,z+d/2],[b,h,z-d/2],[a,h,z-d/2],white,silk,flowers);
    for (const s of ends)panel(m,(a+b)/2,z+d*.5*s,w/n,.169,h,flowers);
    if(d<1)continue;
    for(let j=0;j<3;j++){
      const u=a+(b-a)*rand(i*7+j+z),v=z+(d-.37)*(rand(i*5+j+x)-.5);
      m.ring(u,v,.23,.23,h-.14,.108,.18,h+.14,[0xad263b,0xfce59b,0xf97986][(i+j)%3],4);
    }
  }
}
function pointTree(m,x,z,h,kind=0) {
  const dark=kind===2?0x70412d:kind?trim:hedge;
  const base=kind===2?0xa84931:kind?0x32603c:0x527a37;
  const r=h*(kind===1?.207:.33);
  if(!m.near) {
    m.beam([x,-.9,z],[x,h*.53,z],.33,0x674f38);
    if(kind===1) {
      m.ring(x,z,r,r*.95,h*.16,r*.55,r*.52,h*.66,dark,6,null);
      m.ring(x,z,r*.68,r*.65,h*.49,.11,.11,h,base,6,null);
    } else {
      m.ring(x,z,.41,.41,h*.26,r*1.07,r,h*.56,dark,6,null);
      m.ring(x,z,r*1.07,r,h*.56,r*.62,r*.55,h*.97,base,6);
    }
    return;
  }
  m.disc(x,z,.18,-.92,h*.52,0x674f38,6);
  m.rect(x,z,.44,.44,h*.6);
  const n=9;
  if(kind===1){
    for(let i=0;i<3;i++){
      const w=r*(1-i*.18),y=h*(.1+i*.19);
      m.ring(x,z,w*.69,w*.63,y,w,w*.93,y+.06*h,tint(dark,.9+.09*i),n,null);
      m.ring(x,z,w,w*.93,y+.06*h,w*.06,w*.06,y+.53*h,tint(base,.94+.07*i),n);
    }
    return;
  }
  m.ring(x,z,.26,.26,h*.29,r,r*.85,h*.58,dark,n);
  m.ring(x,z,r,r*.85,h*.58,r*.42,r*.36,h*.96,tint(base,.92+rand(x)*.25),n);
  for(let i=0;i<5;i++){
    const a=i*TAU/5,r1=r*(.47+.16*rand(x+i));
    const u=x+cos(a)*r*.69,v=z+sin(a)*r*.72,y=h*(.43+.24*rand(z+i));
    m.beam([x,h*.19,z],[u,y,v],.155,0x664830);
    m.ring(u,v,.19,.19,y-r1*.7,r1,r1*.91,y,dark,6);
    m.ring(u,v,r1,r1*.91,y,r1*.51,r1*.5,y+r1,tint(base,.88+rand(x+i)*.34),6);
  }
}
function shrub(m,x,z,r) {
  if(!m.near) {
    m.ring(x,z,r,r,-.07,.65*r,.64*r,r*1.07,trim,5,tint(hedge,.84+rand(x+z)*.48));
    return;
  }
  m.ring(x,z,.52*r,.53*r,-.088,r,r,.53*r,trim,7);
  m.ring(x,z,r,r,.53*r,r*.63,r*.62,r*1.07,tint(hedge,.84+rand(x+z)*.48),7);
}
function lamp(m,x,z) {
  const stem=snow;
  if(!m.near) {
    m.beam([x,0,z],[x,4.85,z],.18,stem);
    m.ring(x,z,.44,.44,4.18,.16,.16,5.12,white,4);
    return;
  }
  m.disc(x,z,.32,-.18,.24,granite,6);
  m.ring(x,z,.194,.194,.23,.124,.124,1.26,snow,8);
  m.disc(x,z,.081,1.17,4.86,stem,7);
  m.rect(x,z,.28,.28,4.88);
  const glass=(x,y,z)=>{
    m.ring(x,z,.061,.061,y,.153,.153,y+.163,white,6);
    m.ring(x,z,.153,.153,y+.163,.066,.066,y+.37,0xfff6cc,6);
  };
  glass(x,4.77,z);
  for(const y of [1.15,3.34,4.66])m.disc(x,z,.157,y,y+.147,ivory,8);
  for(let i=0;i<4;i++){
    const a=i*PI*.5;
    const pt=(d,h)=>[x+cos(a)*d,h,z+sin(a)*d];
    const arm=[[.037,3.42],[.29,3.42],[.48,3.58],[.65,3.89],[.67,4.25]];
    for(let k=1;k<arm.length;k++)m.beam(pt(...arm[k-1]),pt(...arm[k]),.048,stem);
    m.beam(pt(.05,4.11),pt(.37,3.52),.037,stem);
    glass(x+cos(a)*.67,4.17,z+sin(a)*.67);
  }
}
function paving(m) {
  // Maintain the real crossing road between the garden wall and the gate.
  // Keep its grade continuous, with the paving just below the road surface.
  // Cut the paving around each lawn to avoid competing horizontal faces
  // from a high camera. Each strip follows the edge of a garden bed.
  const gardens=[];
  const plot=(x,z,w,d)=>{
    gardens.push([x-w/2,x+w/2,z-d/2,z+d/2]);
    lawn(m,x,z,w,d);
  };
  m.tread(0,142.8,457.8,243.2,0);
  plot(0,185.86,50.23,139.92);
  for(let i=0;i<3;i++)bed(m,0,118+i*2.56,46.52,1.41);
  for(const s of ends){
    bed(m,s*22.91,189.06,2.64,122.77);
    for(let i=0;i<16;i++){
      const z=125+i*8.13;
      if(i%2===0)shrub(m,18.13*s,z,1.23);
      const u=s*26.13;
      if(m.near){
        m.box(u,z,.185,.17,.035,.68,deep);
        m.box(u,z,.2,.19,.68,.86,white);
        m.box(u,z,.212,.205,.87,.95,metal);
      }
    }
    for(let i=0;i<8;i++){
      const z=109+i*20.8;
      lamp(m,46.23*s,z);
      lamp(m,192.1*s,z);
    }
    plot(210*s,185,32,152);
    for(let i=0;i<=13;i++){
      pointTree(m,s*(207+rand(i)*12),112+i*11.2,8.5+rand(i*3)*6.8,i%5?1:0);
      shrub(m,201*s,112+i*11.2,2.78);
    }
    // Fan out the quadrants around the circular pool. A radial path
    // connects each small pedestal with the central fountain.
    const cx=118.72*s,cz=170.2;
    for(const dx of ends)for(const dz of ends){
      const ox=cx+dx*33.5,oz=cz+dz*33.28;
      for(let i=1;i<=17;i+=3){
        const a=(i+.1)/18*PI*.5;
        shrub(m,cx+dx*cos(a)*24.94,cz+dz*sin(a)*24.94,.77);
      }
      plot(cx+dx*35.56,cz+dz*29.23,63.91,51.76);
      const rise=.12;
      m.frame(cx,cz,-dx*dz*PI/4,()=>{
        const x=dx*33.62;
        m.box(x,0,18.33,4.23,.06,rise,ivory);
      });
      m.disc(ox,oz,9.73,.03,.155,ivory,24);
      m.disc(ox,oz,3.37,.142,.4,hedge,18);
      m.disc(ox,oz,1.17,.39,.85,granite,12);
      m.disc(ox,oz,.96,.83,1.53,0x924331,10);
      m.rect(ox,oz,1.82,1.82,1.55);
      m.box(cx+dx*53,cz+dz*49,24.74,1.18,.12,.37,hedge);
      for(let i=0;i<5;i++)shrub(m,cx+dx*53+i*4.75-9.5,cz+dz*48,.85);
    }
    m.disc(cx,cz,26.92,.028,.143,ivory,56);
    m.disc(cx,cz,21.42,.136,.52,snow,60);
    m.disc(cx,cz,20.74,.51,.539,0x68a4bb,60);
    m.block(Array.from({length:32},(_,i)=>[cx+21.33*cos(TAU*i/32),cz+21.33*sin(TAU*i/32)]),.73);
    for(const dx of ends){
      plot(cx+dx*45.64,246.35,43.56,29.56);
      m.box(cx+dx*41.08,246.36,23.57,19.94,.06,.113,ivory);
      bed(m,cx+dx*45.67,233.15,40.77,2.07);
    }
    plot(cx,246.35,37.44,29.56);
    bed(m,cx,247.72,33.06,18.86);
    for(let i=0;i<7;i++)pointTree(m,(60+i*20.17)*s,94.83,8+rand(i)*4.41,i%3);
    if(m.near)jets(m,cx,cz);
  }
  const edges=[...new Set([21.2,264.4,...gardens.flatMap(a=>a.slice(2))])].sort((a,b)=>a-b);
  for(let j=1;j<edges.length;j++) {
    const lo=edges[j-1],hi=edges[j],mid=(lo+hi)/2;
    const row=gardens.filter(([,,a,b])=>mid>a && mid<b).sort((a,b)=>a[0]-b[0]);
    let left=-228.9;
    for(const [right,next] of [...row,[228.9,228.9]]) {
      if(right>left+.04){
        const nx=m.near?Math.ceil((right-left)/19):1;
        const nz=m.near?Math.ceil((hi-lo)/14):1;
        for(let i=0;i<nx;i++)for(let k=0;k<nz;k++) {
          const dx=(right-left)/nx,dz=(hi-lo)/nz,x=left+i*dx,z=lo+k*dz;
          m.face([x,0,z+dz],[x+dx,0,z+dz],[x+dx,0,z],[x,0,z],white,silk,pavers);
        }
      }
      left=Math.max(left,next);
    }
  }
}

function jets(m,x,z) {
  for(let i=0;i<34;i++){
    const a=(i+.5)*TAU/34;
    const at=t=>{
      const r=19.67-6.53*t;
      return [x+r*cos(a),.55+6.6*t*(1-t),z+r*sin(a)];
    };
    for(let j=0;j<7;j++)m.beam(at(j/7),at((j+1)/7),.068,j%2?0xb6deeb:0xdbf5f5);
    m.disc(x+19.71*cos(a),z+19.71*sin(a),.127,.539,.78,metal,6);
  }
}
function emblem(m,y) {
  const edge=i=>{
    const a=i*PI/5,r=i%2?.51:1.32;
    return [r*sin(a),y+r*cos(a),0];
  };
  for(let i=0;i<10;i++){
    const a=edge(i),b=edge(i+1);
    m.tri([0,y,.37],b,a,i%2?gold:gilt);
    m.tri([0,y,-.37],a,b,i%2?gilt:gold);
  }
  if(!m.near)return;
  for(const s of ends)for(let i=0;i<16;i++){
    const a=2.24*i/16;
    const x=sin(a)*s*1.33,b=y-1.43*cos(a);
    m.beam([x,b,0],[x+s*cos(a+.37)*.45,b+sin(a+.37)*.47,0],.21,gilt);
    m.beam([x,b,.021],[x+s*cos(a-.49)*.64,b+sin(a-.49)*.54,.07],.18,gold);
  }
}
// Static bronze attendants. Some carry the draped cloth while the figures
// on the outer pedestals hold a bouquet. Heights and folds are estimated.
function attendant(m,pose,longCoat){
  const c=longCoat?0x96583b:bronze;
  if(!m.near) {
    // Keep the stance, bouquets and banners readable across the canal.
    if(longCoat)m.ring(0,0,.75,.5,.03,.45,.34,2.05,c,5,null);
    else for(const s of ends)m.beam([.22*s,.05,.14*s],[.21*s,2,0],.41,c);
    m.ring(0,0,.46,.32,1.84,.53,.31,3.04,c,5);
    m.ring(0,.04,.25,.22,3.06,.19,.21,3.81,copper,5);
    for(const s of ends)m.beam([s*.4,2.93,0],pose?[.55,2.92+s*.36,.83]:[s*.18,2.57,.54],.33,c);
    if(pose) {
      m.beam([.5,.1,.83],[.54,4.48,.83],.1,bronze);
      m.face([.54,4.36,.88],[-1.13,3.04,.92],[-1.13,.7,.89],[.54,1.15,.88],c);
    } else m.ring(-.07,.68,.25,.18,2.32,.48,.37,3.28,copper,5);
    return;
  }
  const n=10;
  const form=(x,z,w,d,y,w2,d2,t,color=c)=>m.ring(x,z,w,d,y,w2,d2,t,color,n);
  for(const s of ends) {
    m.box(.24*s,.13*s+.09,.32,.61,.02,.22,0x593224);
    m.beam([.24*s,.17,.13*s],[.21*s,1.02,.16*s],.34,0x6b3927,6);
    m.beam([.21*s,1.03,.16*s],[.21*s,2.02,0],.39,c,6);
  }
  if(longCoat)form(0,-.1,.75,.49,.21,.41,.32,2.14);
  form(0,0,.52,.327,1.74,.39,.27,2.27,c);
  form(0,0,.38,.27,2.25,.54,.31,2.98);
  form(0,0,.54,.31,2.98,.27,.25,3.14,copper);
  m.disc(0,0,.148,3.04,3.35,bronze,7);
  form(0,.073,.127,.171,3.29,.227,.221,3.56,copper);
  form(0,.055,.224,.23,3.53,.165,.18,3.82,copper);
  if(m.near){
    form(0,-.025,.253,.27,3.67,.148,.17,3.877,0x663e2a);
    m.beam([0,3.59,.268],[0,3.478,.342],.076,bronze);
    for(const s of ends) {
      m.beam([.025*s,3.58,.278],[.14*s,3.61,.243],.054,0x75422b);
      m.beam([.24*s,3.099,.16],[0,2.65,.289],.064,copper);
      form(.233*s,.017,.052,.062,3.428,.048,.076,3.59);
    }
    for(let i=0;i<4;i++)m.disc(.05,.306,.035,2.19+.16*i,2.26+.16*i,copper,5);
    if(longCoat)for(let j=0;j<11;j++){
      const a=TAU*j/11;
      m.beam([.75*cos(a),.25,-.1+.485*sin(a)],[.41*cos(a),2.06,-.1+.32*sin(a)],.059,tint(c,j%2?.96:1.15));
    }
  }
  for(const s of ends){
    const elbow=pose?[s*.69,2.35,.42]:[s*.492,2.26,.24];
    const wrist=pose?[.55,2.92+s*.36,.83]:[s*.26,2.69+.19*s,.49];
    m.beam([s*.42,2.95,.026],elbow,.31,c,7);
    m.beam(elbow,wrist,.246,c,7);
    m.beam(wrist,[wrist[0]-.02,wrist[1]+.18,wrist[2]+.08],.176,copper,6);
  }
  if(pose) {
    m.beam([.5,.1,.83],[.54,4.48,.83],.084,bronze,5);
    // Folds hang free of the shaft and flare at the bottom.
    const at=(u,v)=>[.54-1.67*u,4.36-3.21*v-1.32*u*(1-.66*v),.884+sin(u*14.3+v)*.12];
    for(let i=0;i<11;i++)for(let j=0;j<3;j++){
      m.face(at(i/11,j/3),at((i+1)/11,j/3),at((i+1)/11,(j+1)/3),at(i/11,(j+1)/3),tint(c,.83+.25*cos(i*1.3)));
    }
  } else {
    for(let i=0;i<11;i++) {
      const x=-.23+cos(i*2.4)*.41,y=2.75+.49*rand(i);
      m.beam([.31,2.13,.59],[x,y,.726],.046,bronze);
      m.ring(x,.724,.125,.124,y,.102,.106,y+.17,i%2?copper:c,5);
    }
  }
}
function sculpture(m,y,pose,coat) {
  const first=m.data.length;
  attendant(m,pose,coat);
  for(let i=first+1;i<m.data.length;i+=6)m.data[i]+=y;
}
function monument(m) {
  const rust=0x97483a;
  m.ring(0,0,4.24,4.24,.537,3.81,3.81,.85,rust,16);
  m.ring(0,0,3.76,3.76,.847,3.31,3.31,2.55,rust,12);
  m.disc(0,0,3.54,2.5,2.71,copper,16);
  m.disc(0,0,1.18,2.7,7.32,bronze,16);
  for(let i=0;i<6;i++) {
    const a=TAU*i/6;
    m.frame(1.97*sin(a),1.97*cos(a),-a,()=>sculpture(m,2.71,i%2===1,i%3===1));
  }
  m.ring(0,0,1.22,1.22,7.22,1.49,1.49,7.54,gold,20);
  m.ring(0,0,1.47,1.47,7.54,1.82,1.82,8.36,gilt,20);
  m.ring(0,0,1.79,1.79,8.37,2.14,2.14,8.74,gold,24);
  m.disc(0,0,2.12,8.73,8.95,gilt,28);
  m.ring(0,0,1.8,1.8,8.93,.54,.54,9.61,gold,20);
  m.ring(0,0,.55,.55,9.6,.29,.29,10.92,gilt,20);
  m.disc(0,0,.91,10.79,11.11,gold,22);
  emblem(m,12.46);
  if(!m.near)return;
  for(let i=0;i<28;i++){
    const a=TAU*i/28;
    const at=(r,y)=>[r*cos(a),y,r*sin(a)];
    m.beam(at(1.48,7.56),at(1.94,8.57),.11,gold,5);
    m.beam(at(1.81,9.01),at(.49,9.67),.11,gilt,5);
    m.beam(at(1.16,6.89),at(1.47,7.58),.14,gilt,5);
  }
}

function parapet(m,x,z,length,h=0) {
  m.box(x,z,length,.38,h-.28,h+.31,granite);
  m.box(x,z,length,.31,h+.853,h+1.041,ivory);
  m.rect(x,z,length,.41,h+1.08);
  if(!m.near)return;
  const n=Math.floor(length/2.89);
  for(let i=0;i<=n;i++){
    const u=x+(i/n-.5)*(length-.48);
    m.box(u,z,.31,.39,h+.28,h+1.25,snow);
    m.box(u,z,.4,.48,h+1.242,h+1.35,white);
  }
}
function canal(m) {
  // The central bridge and the gate line follow the axis of the approach.
  // The water surface here is the game's existing channel.
  m.box(0,318.7,21.47,100.4,-1.27,.017,granite,0,3,3,ivory);
  m.tread(0,318.7,21.47,100.4,.017);
  for (const d of ends) {
    const x=10.19*d;
    m.frame(x,309.7,PI/2,()=>parapet(m,0,0,63.42,.01));
    for(const z of [281.35,338.23])m.box(x,z,1.37,6.47,-6.26,-.53,granite);
    for(const z of [298.12,313.2,328.28]) {
      m.box(0,z+.08*d,19.6,.37,-1.94,-.69,mist);
      m.box(d*7.32,z,1.62,2.55,-6.86,-1.53,granite);
    }
    m.box(d*22.04,275.21,23.75,12.48,-5.35,-.05,granite,0,3,3,grass);
    parapet(m,d*22.04,281.42,23.72);
    // Low stone gallery at the water's edge. Smaller gaps in the OSM
    // outline are the recessed bays between the balustrades.
    const spans=d<0?[[44,88],[95,131],[141,177],[184,212]]:[[40,68],[72,96],[100,136],[145,181],[188,232]];
    for(const [left,right] of spans){
      const u=d*(left+right)*.5,w=right-left,z=d>0?277.5:276.2;
      m.box(u,z,w,8.74,-5.73,.04,ivory);
      m.tread(u,z,w,8.74,.04);
      m.box(u,z+4.43,w-.21,.18,-4.73,-.59,deep);
      const n=Math.round(w/4.29);
      for(let i=0;i<=n;i++){
        const x=u+w*(i/n-.5);
        m.box(x,z+4.55,.52,.83,-5.53,-.32,granite);
      }
      parapet(m,u,z+4.33,w);
      if(m.near)for(let i=1;i<n;i+=2){
        m.box(u+w*(i/n-.5),z+4.58,.61,.47,-.08,.76,ivory);
        shrub(m,u+w*(i/n-.5),z+3.16,.9);
      }
    }
    // Fill the gaps behind the rail, leaving the service path connected
    // across the front of the park.
    m.box(d*119.86,273.81,218.19,6.82,-4.55,-.038,ivory);
    m.tread(d*119.86,273.81,218.19,6.82,-.038);
    for(const [x1,x2] of (d<0?[[34,44],[88,95],[131,141],[177,184]]:[[34,40],[68,72],[96,100],[136,145],[181,188]])) {
      const u=d*(x1+x2)/2;
      parapet(m,u,276.45,x2-x1);
      for(let i=0;i<12;i++){
        m.box(u,276.8+i*.33,x2-x1-.36,.381,-3.67,-.196*(i+1),mist,0,3,3,ivory);
      }
    }
    const u=d*27.04;
    mass(m,u,350.08,14.05,12.31,4.71,-1.05,ivory);
    eave(m,u,350.08,14.05,12.31,4.74,1.36,false);
    for(const s of ends) {
      m.frame(u,350.08+s*6.25,s>0?0:PI,()=>{
        m.box(0,0,9.57,.31,.74,3.58,metal,TEX.glass,1,1.5);
        for(let i=-2;i<=2;i++)m.box(i*2.42,.16,.24,.28,.62,3.76,ivory);
      });
    }
    for(let i=0;i<13;i++){
      const x=d*(40.21+i*12.5);
      flag(m,x,341.54,0,9.57,1.44);
      shrub(m,x,345,1.81);
    }
  }
}
export function kumsusan(m) {
  paving(m);
  canal(m);
  hall(m);
  porch(m);
  upper(m);
  const shine=m.data.length;
  for(const s of ends){
    const x=118.72*s;
    m.frame(x,170.2,0,()=>monument(m));
    for(const a of ends)for(const b of ends){
      m.frame(x+33.5*a,170.2+33.28*b,Math.atan2(-a,b),()=>sculpture(m,1.53,false,a*b>0));
    }
  }
  burnish(m,shine);
}
