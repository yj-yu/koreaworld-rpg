// Electronics Hall, Three Revolutions Exhibition. The long axis points north.
// OSM w42416733 and its five parts supply the plan. Facade and ring levels
// are estimates from the elevations in Commons 56778315, 124840048,
// 31812156 and 31723361. One local metre is one game metre.
import { TEX, PI, TAU, DEG, cos, sin, abs, min, max, tint, mix } from './model-kit.mjs';

const PLATES=TEX.screen, STONE=TEX.ryomyong, LOBBY=TEX.rim;
const ivory=0xfbf9f6, trim=0xd7d3cb, bronze=0x776156, shadow=0x574638;
const cx=-41.84, cz=-1.24, cy=29.90, radius=23.94;
const front=28.56, hall=3.14, plaza=.08, ceiling=12.26;
const P=([x,z],y)=>[x,y,z];
const digit=n=>n-Math.floor(n);
const noise=n=>digit(sin(7.51*n+3.6)*4831.923);

function tex(x,y,u,v) {
  const a=t=>(t-2.304)/251.392;
  return [[a(x),1-a(v)],[a(u),1-a(v)],[a(u),1-a(y)],[a(x),1-a(y)]];
}
const granite=tex(4,148,128,214), brick=tex(132,148,252,177);
const slats=tex(132,181,252,216), roof=tex(132,220,252,251);
const tiles=tex(4,220,128,251), glass=tex(5,5,221,149);
const vent=tex(159,158,204,210), step=tex(5,220,251,251);
const lamp=tex(226,160,247,183), strip=tex(225,194,247,210);
const soffit=tex(225,5,251,148);
function panels(i,count=1,high=false) {
  const x=5+41*(i%(7-count));
  return tex(x,high?105:5,x+41*count,high?143:101);
}
function wall(m,a,b,y,t,c,mat,uv) {
  m.face(P(a,y),P(b,y),P(b,t),P(a,t),c,mat,uv);
}
function plane(m,ax,bx,az,bz,y,c,mat,uv) {
  m.face([ax,y,bz],[bx,y,bz],[bx,y,az],[ax,y,az],c,mat,uv);
}
function pave(m,x0,x1,z0,z1,y,c,w=7.2,d=2.4) {
  const n=m.near?Math.ceil((x1-x0)/w):1,k=m.near?Math.ceil((z1-z0)/d):1;
  for(let i=0;i<n;i++)for(let j=0;j<k;j++)
    plane(m,x0+(x1-x0)*i/n,x0+(x1-x0)*(i+1)/n,z0+(z1-z0)*j/k,z0+(z1-z0)*(j+1)/k,
      y,c,STONE,tiles);
}
function circle(m,x,z,r,top,low,n=16) {
  m.block(Array.from({length:n},(_,i)=>[x+r*cos(i*TAU/n),z+r*sin(i*TAU/n)]),top,low);
}
function bead(m,x,y,z,r,c,n=8,mat,uv) {
  const v=(i,a)=>[x+r*cos(a)*cos(TAU*i/n),y+r*sin(a),z+r*cos(a)*sin(TAU*i/n)];
  const k=n>6?5:3;
  for(let i=0;i<n;i++)for(let j=0;j<k;j++) {
    const a=PI*(j/k-.5),b=a+PI/k;
    if(!j)m.tri(v(i,a),v(i,b),v(i+1,b),c,mat,uv);
    else if(j===k-1)m.tri(v(i+1,a),v(i,a),v(i,b),c,mat,uv);
    else m.face(v(i+1,a),v(i,a),v(i,b),v(i+1,b),c,mat,uv);
  }
}

// Grid pitch from the central belt of pressed panels. Small groups share
// a facet while the seams continue through all 120 meridians.
function planet(m) {
  const n=m.near?2:4;
  const lat=m.near?Array.from({length:26},(_,k)=>2*k-20):[-20,-16,-12,-8,-5,-2,0,4,8,12,16,20,24,27,30];
  function at(i,j) {
    const u=DEG*(3*i+.72),v=DEG*j*3;
    const x=cos(v)*cos(u),y=sin(v),z=cos(v)*sin(u);
    const sun=max(0,x*.52+y*.57+z*.634),sky=max(0,y);
    const streak=abs((y-.372*x-.016*z)*radius+.2);
    const reflected=.88+.075*sky+.075*sun**16-(streak<1.42 ? .074 : 0)-.126*max(0,-y);
    const c=tint(y<0?0xe4e9ed:0xfffefc,reflected);
    return [[cx+radius*x,cy+radius*y,cz+radius*z],c];
  }
  function vertex([p,c],uv) { m.vertex(p,c,PLATES,uv); }
  for(let i=0;i<120;i+=n) {
    let a=at(i+n,lat[0]),b=at(i,lat[0]);
    for(let j=1;j<lat.length;j++) {
      const lo=lat[j-1],hi=lat[j],k=hi-lo;
      const x=5+41*((i+2*j)%(7-n)),y=5+41*(lo===-2?4:(i+j)%(5-k));
      const uv=tex(x,y,x+n*41,y+k*41);
      const c=at(i,hi),d=at(i+n,hi);
      vertex(a,uv[0]); vertex(b,uv[1]); vertex(d,uv[3]);
      if(hi!==30){vertex(b,uv[1]); vertex(c,uv[2]); vertex(d,uv[3]);}
      a=d; b=c;
    }
  }
  // The exposed southern half of the globe descends to a stepped drum.
  m.disc(cx,cz,14.34,-2.2,3.42,0xb3aca3,m.near?36:16);
  m.ring(cx,cz,13.38,13.38,3.42,12.52,12.52,9.84,0x9b9794,m.near?36:16);
  if(m.near) {
    m.disc(cx,cz,14.58,3.36,3.59,0xe2dccf,36);
    m.disc(cx,cz,13.48,3.60,4.02,0x68534c,36);
    m.disc(cx,cz,13.12,8.52,8.83,0x625e5a,36);
    for(let j=0;j<16;j++) {
      const u=PI*(j+.5)/16+PI/2;
      m.beam([cx+13.32*cos(u),3.99,cz+13.32*sin(u)],
        [cx+12.63*cos(u),8.63,cz+12.63*sin(u)],.22,0xe0d9cf);
    }
    circle(m,cx,cz,14.66,3.62,undefined,36);
    circle(m,cx,cz,13.40,cy+radius,3.52,24);
    for(const r of [16,19,21,22.4,23.4,23.94]) {
      const a=Math.sqrt(radius*radius-(r-1.05)**2);
      circle(m,cx,cz,r,cy+a,cy-a,24);
    }
  }
}

function orbit(m) {
  const a=20.4*DEG,b=.8*DEG,ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
  function pt(t,r,h) {
    const x=r*cos(t),z=r*sin(t),v=h*cb+z*sb;
    return [cx+ca*x-sa*v,cy-.24+sa*x+ca*v,cz+cb*z-h*sb];
  }
  const outer=30.82,inner=26.76,n=m.near?120:36;
  for(let i=0;i<n;i++) {
    const u=TAU*i/n,v=TAU*(i+1)/n;
    const A=pt(u,outer,-.34),B=pt(v,outer,-.34),C=pt(v,outer,.34),D=pt(u,outer,.34);
    const E=pt(u,inner,-.34),F=pt(v,inner,-.34),G=pt(v,inner,.34),H=pt(u,inner,.34);
    m.face(B,A,D,C,tint(0xc9cdd2,.96+.08*noise(i)));
    m.face(E,F,G,H,0x797c84);
    m.face(C,D,H,G,0xe4e5ea,STONE,slats);
    m.face(A,B,F,E,0x979ca8,STONE,slats);
    if(m.near) {
      m.face(pt(v,outer+.04,.22),pt(u,outer+.04,.22),pt(u,outer+.04,.34),pt(v,outer+.04,.34),0xe7e9e8);
      m.face(pt(v,outer+.04,-.34),pt(u,outer+.04,-.34),pt(u,outer+.04,-.26),pt(v,outer+.04,-.26),0x777b86);
      if(i%2===0)m.face(pt(u-.0016,outer+.02,-.26),pt(u+.0016,outer+.02,-.26),
        pt(u+.0016,outer+.02,.22),pt(u-.0016,outer+.02,.22),0x888789);
    }
  }
  for(let i=0;i<24;i++) {
    const t=(3+15*i)*DEG;
    if(!m.near) {
      m.face(pt(t,23.72,-.22),pt(t,26.9,-.22),pt(t,26.9,.22),pt(t,23.72,.22),0x94959a);
      continue;
    }
    m.beam(pt(t,23.64,0),pt(t,26.94,0),.32,0xabaeb5);
    // Flanges and sockets should still read through the air between the two shells.
    for(const s of [-1,1])m.beam(pt(t,23.72,s*.18),pt(t,26.82,s*.18),.1,s>0?0xd5d6d5:0x737883);
    m.beam(pt(t,23.67,0),pt(t,24.18,0),.68,0x82848b,6);
    m.beam(pt(t,26.58,0),pt(t,26.94,0),.52,0x7f8389);
    const p=[pt(t,23.7,0),pt(t,outer,0),pt(t+PI/12,outer,0),pt(t+PI/12,23.7,0)];
    const heights=p.map(q=>q[1]);
    m.block(p.map(([x,,z])=>[x,z]),max(...heights)+.35,min(...heights)-.35);
  }
}

// The two rounded roofs carry straight courses of brown membrane.
function membrane(m,left,x,z,rx,rz,n,y) {
  const t=arc(x,z,rx,rz,n),base=0xe8ded9;
  const count=m.near?9:1;
  for(let i=0;i<count;i++)for(let j=0;j<count;j++)
    plane(m,left+(x-left)*i/count,left+(x-left)*(i+1)/count,z-rz+j*2*rz/count,
      z-rz+(j+1)*2*rz/count,y,base,STONE,roof);
  for(let i=0;i<n;i++){
    const a=P(t[i],y),b=P(t[i+1],y),c=[x,y,a[2]],d=[x,y,b[2]];
    const l=m.near?Math.ceil((max(a[0],b[0])-x)/8):1;
    for(let j=0;j<l;j++){
      const A=mix(c,a,j/l),B=mix(c,a,(j+1)/l),C=mix(d,b,(j+1)/l),D=mix(d,b,j/l);
      if(!i)m.tri(A,C,D,base,STONE,[roof[0],roof[2],roof[3]]);
      else if(i+1===n)m.tri(A,B,C,base,STONE,roof);
      else m.face(A,B,C,D,base,STONE,roof);
    }
  }
}

// The cream apron and the darker membrane share the large D shape.
// The outer gallery below is offset ten metres to the north.
function arc(x,z,rx,rz,n) {
  return Array.from({length:n+1},(_,i)=>[x+rx*sin(PI*i/n),z+rz*cos(PI*i/n)]);
}
function around(left,x,z,rx,rz,n,k,l) {
  const p=arc(x,z,rx,rz,k),start=[left,z+rz],end=[left,z-rz];
  const line=(a,b,count)=>Array.from({length:count},(_,i)=>mix(a,b,i/count));
  return [...line(start,p[0],n),...p.slice(0,-1),...line(p[k],end,n),...line(end,start,l)];
}
function cornice(m) {
  const n=m.near?12:3,k=m.near?36:12;
  const rim=d=>around(-42.16+d,28,-.6,34.72-d,35.36-d,n,k,n);
  const outline=rim(0),inside=rim(.50),out=rim(-.05);
  const lip=15.50,t=15.08;
  for(let i=0;i<outline.length;i++) {
    const j=(i+1)%outline.length,a=outline[i],b=outline[j],c=inside[i],d=inside[j];
    const count=m.near?(i>=n&&i<n+k?2:3):6;
    wall(m,a,b,ceiling,lip,ivory,STONE,panels(i,count,true));
    m.tri([0,ceiling,0],P(b,ceiling),P(a,ceiling),0xaea8a2);
    if(m.near){
      wall(m,out[i],out[j],ceiling,ceiling+.16,trim);
      wall(m,out[i],out[j],ceiling+.26,ceiling+.32,0x998d80);
      wall(m,out[i],out[j],lip-.10,lip+.02,0xc2b9ac);
      wall(m,d,c,t,lip,0xc8c3bb);
      m.face(P(a,lip+.02),P(b,lip+.02),P(d,lip+.02),P(c,lip+.02),0xe5ddd0);
    }
  }
  const edge=m.near ? .50 : 0;
  membrane(m,-42.16+edge,28,-.60,34.72-edge,35.36-edge,k,m.near?t:lip);
  if(!m.near)return;
  // Exposed underside of the canopy, with the shadow gap at the glazed wall.
  for(let i=0;i<12;i++) {
    const a=-42+i*5;
    plane(m,a,a+5,28.34,34.44,ceiling-.04,0xf3efec,LOBBY,soffit);
    if(i%2===0) {
      m.box(a+2.5,30.38,2.74,.44,ceiling-.15,ceiling-.035,0x656361);
      plane(m,a+1.28,a+3.72,30.18,30.58,ceiling-.18,ivory,LOBBY,strip);
    }
  }
  m.rect(-7.08,-.60,70.16,70.72,lip,ceiling);
  m.block(arc(28,-.60,34.72,35.36,18).reverse(),lip,ceiling);
}

function outerGallery(m) {
  const n=m.near?56:14;
  const end=arc(40.06,-.60,32.36,32.62,n);
  const sill=z=>hall+2.80*(max(0,22-z)/55.22)**1.28;
  const eave=10.58;
  function bay(a,b,i,count,holes=false) {
    const h=sill(a[1]),k=sill(b[1]),s=h+.89,t=k+.89;
    m.face(P(a,-1.8),P(b,-1.8),P(b,k),P(a,h),0xf3f1ed,STONE,granite);
    m.face(P(a,h),P(b,k),P(b,t),P(a,s),0xfdfaf8,STONE,brick);
    m.face(P(a,s),P(b,t),P(b,eave),P(a,eave),ivory,STONE,panels(i,count));
    if(!m.near)return;
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
    const pos=(u,d)=>[a[0]+dx*u-dz*d/l,a[1]+dz*u+dx*d/l];
    const A=pos(0,.064),B=pos(1,.064);
    m.face(P(A,h-.13),P(B,k-.13),P(B,k+.05),P(A,h+.05),0xe2ddd6);
    m.face(P(a,h+.05),P(A,h+.05),P(B,k+.05),P(b,k+.05),0xece9e1);
    if(holes) {
      for(const u of [ .26,.74 ]) {
        const y=h+(k-h)*u;
        wall(m,pos(u-.37/l,.034),pos(u+.37/l,.034),y+.31,y+.88,0xc1afa4,LOBBY,vent);
      }
    }
  }
  function line(a,b,n,pattern) {
    const c=m.near?n:max(1,Math.ceil(n/3));
    for(let i=0;i<c;i++)bay(mix(a,b,i/c),mix(a,b,(i+1)/c),i,m.near?3:6,pattern?.includes(i));
  }
  line([17.80,32.02],end[0],4,[1,3]);
  for(let j=0;j<n;j++)bay(end[j],end[j+1],j,m.near?1:4);
  line(end[n],[-40.2,-33.22],15);
  line([-40.2,-33.22],[-40.2,front],12);
  line([17.80,front],[17.80,32.02],1);
  // Concrete shell behind a deep, narrow strip of smoked clerestory.
  const upper=around(-40.2,27.8,-.6,29.0,front+.6,8,m.near?26:12,6);
  for(let i=0;i<upper.length;i++) {
    const a=upper[i],b=upper[(i+1)%upper.length];
    if(i<8)continue;
    wall(m,a,b,eave,ceiling,0xa7a4a9,LOBBY,tex(5,5,185,46));
  }
  wall(m,[17.80,front],[27.8,front],eave,ceiling,0xa7a4a9,LOBBY,tex(5,5,221,46));
  const cover=[...end,[-40.2,-33.22],[-40.2,front],[17.80,front],[17.80,32.02]];
  membrane(m,17.8,40.06,-.60,32.36,32.62,n,eave);
  plane(m,-40.2,17.8,-33.22,front,eave,0x8d6259);
  m.rect(-11.2,(-33.22+front+.24)/2,58,front+33.46,ceiling);
  m.rect(28.93,-.60,22.26,65.24,ceiling);
  m.block(end.slice().reverse(),eave);
  m.block(arc(27.8,-.6,29,front+.6,18).reverse(),ceiling,eave);
  if(m.near) {
    // Cap the ledge around the lower gallery, keeping a distinct shadow seam.
    for(let i=0;i<cover.length;i++){
      const a=cover[i],b=cover[(i+1)%cover.length];
      if(a[0]===-40.2&&a[1]===front)continue;
      const u=mix(a,[9,-.6],.006),v=mix(b,[9,-.6],.006);
      m.face(P(a,eave),P(b,eave),P(v,eave+.045),P(u,eave+.045),0xddd6ce);
    }
  }
}

// The three copper loops on the first stone bays have unequal inclinations,
// eccentricities and centres. Fasten each at a separate depth.
function emblem(m) {
  const hoops=[
    [22.60,6.74,2.04,.42,-9,.34,135],
    [22.85,6.94,3.13,.52,38,.49,-69],
    [22.50,7.29,2.53,.41,77,.61,56]
  ];
  for(const [x,y,rx,ry,tilt,h,t] of hoops) {
    const a=tilt*DEG,n=m.near?36:14;
    function point(u,r=0,z=0) {
      const X=(rx+r)*cos(u),Y=(ry+r)*sin(u);
      return [x+X*cos(a)-Y*sin(a),y+X*sin(a)+Y*cos(a),32.02+h+sin(u)*.05+z];
    }
    const section=[[-.085,-.16],[.085,-.16],[.085,.047],[.035,.092],[-.085,.092]];
    const plated=[0x543126,0x6d3e32,0xe0a076,0xb76f4b,0x643527];
    for(let i=0;i<n;i++) {
      const p=TAU*i/n,q=TAU*(i+1)/n;
      if(m.near)for(let j=0;j<5;j++){
        const r=section[j],s=section[(j+1)%5];
        m.face(point(p,...r),point(p,...s),point(q,...s),point(q,...r),plated[j]);
      } else m.face(point(p,-.14),point(p,.14),point(q,.14),point(q,-.14),0x945b44);
    }
    if(m.near) {
      for(const u of [0,PI]) {
        const p=point(u);
        m.beam([p[0],p[1],32],p,.14,0x71432e,6);
      }
      const p=point(t*DEG,0,.11);
      bead(m,...p,.178,0xb47353);
    }
  }
  bead(m,22.48,6.86,32.48,m.near ? .31 : .42,0x825037,m.near?9:5);
}

function doors(m) {
  for(let k=0;k<3;k++) {
    const x=-15+k*3.6;
    for(const s of [-1,1]) {
      const a=x+s*.04,b=x+s*1.18,z=front-.27;
      wall(m,[a,z],[b,z],hall,5.15,ivory,LOBBY,tex(5+36*k,157,41+36*k,212));
      wall(m,[b,z],[x+s*1.8,z],hall,5.15,0xd7d6d9,LOBBY,tex(78,105,113,146));
      m.box(x+s*.612,z+.064,1.10,.062,hall+.064,hall+.22,0x796458);
      m.box(x+s*1.19,z+.08,.086,.16,hall,5.14,0xa88d72);
      for(const h of [hall+.33,4.80])m.box(x+s*1.118,z+.10,.08,.064,h,h+.16,0xb69669);
      const p=x+s*.18;
      m.disc(p,z+.21,.031,3.92,4.47,0xc5a26f,6);
      for(const h of [3.96,4.43])m.beam([p,h,z+.02],[p,h,z+.214],.05,0xb69566);
    }
    m.box(x,front-.186,.085,.18,hall,5.15,0x9e8063);
    m.box(x,front-.064,3.58,.42,5.15,5.25,bronze);
    m.box(x,front+.03,3.58,.13,3.14,3.19,0x948470);
    if(k===0)m.box(x-1.8,front-.08,.12,.46,hall,5.25,bronze);
    m.box(x+1.8,front-.08,.12,.46,hall,5.25,bronze);
  }
  plane(m,-16.8,-6,front-.32,front,hall,0xa28872);
}

function foyer(m) {
  const levels=[hall,5.76,8.22,9.28,12.02];
  const y=[149,104,63,47,5];
  for(let i=0;i<5;i++) {
    const x=-39.60+i*11.4;
    if(!m.near)wall(m,[x,front],[x+10.80,front],hall,12.02,0xede8ee,LOBBY,glass);
    else {
      for(let j=0;j<4;j++) {
        const start=i===2&&j===0?5.23:levels[j];
        wall(m,[x,front],[x+10.8,front],start,levels[j+1],ivory,LOBBY,tex(5,y[j+1],221,start===5.23?113:y[j]));
      }
      for(let j=0;j<7;j++) {
        const p=x+1.8*j,low=i===2&&j>0&&j<6?5.22:hall;
        m.box(p,front+.07,.105,.19,low,12.03,0x594e49);
        m.box(p,front+.186,.081,.05,low,12.03,0x978478);
      }
    }
    m.box(x-.30,front+.016,.6,.26,hall,12.06,0x584a47);
    if(m.near)m.box(x-.30,front+.165,.35,.068,hall,12.06,0x483b3a);
  }
  m.box(17.31,front+.014,1.04,.25,hall,12.06,0x524743);
  m.box(-11.20,front+.05,58.04,.38,12.02,ceiling,0x733f30);
  if(m.near) {
    for(const h of [5.76,8.22,9.28]) {
      m.box(-11.20,front+.064,58.04,.17,h-.064,h+.064,bronze);
      m.box(-11.20,front+.166,58.04,.045,h+.025,h+.07,0xb6a08b);
    }
    for(const x of [-28.5,5.70])m.box(x,front+.12,22.4,.24,hall,hall+.18,0x806355);
    doors(m);
  }
  // The sill supports the projecting forecourt along the full length of
  // the glazed hall, before the two side ramps drop away.
  wall(m,[-40.20,front],[17.8,front],-1.22,hall,trim,STONE,granite);
}

const middle=-11.40,topZ=37.74,backZ=32.10;
function stairway(m) {
  const w=6.30,x=middle-w,r=middle+w;
  const n=m.near?18:6,run=7.2/n,rise=(hall-plaza)/n;
  for(let j=0;j<n;j++) {
    const h=hall-rise*j,z=topZ+run*j,b=z+run;
    plane(m,x,r,z,b,h,ivory,LOBBY,step);
    wall(m,[x,b],[r,b],h-rise,h,0xc1bdb8,LOBBY,step);
    m.tread(middle,(z+b)/2,w*2,run,h);
    if(!m.near)continue;
    for(const d of [.052,.101])plane(m,x,r,b-d-.025,b-d,h+.022,0x989188);
    for(const u of [-1,1]) {
      const p=middle+u*w;
      m.face([p,h,z],[p,h,b],[p,plaza,b],[p,plaza,z],0xafa599);
    }
  }
  for(const s of [-1,1])for(let j=0;j<4;j++) {
    const h=hall+.25-j*.78,x=middle+s*6.94,z=topZ+.90+j*1.80;
    m.box(x,z,1.28,1.80,0,h,0xc5beb4);
    m.box(x,z,1.32,1.82,h-.06,h+.1,0xede7dd);
    m.rect(x,z,1.35,1.86,h+.16,-.12);
    if(m.near) {
      wall(m,[x-.628,z+.93],[x+.628,z+.93],max(.10,h-.8),h-.06,ivory,STONE,granite);
      const u=x+s*.673;
      wall(m,[u,z+.88],[u,z-.88],.08,h-.06,0xe7e2d9,STONE,granite);
    }
  }
}

function ramps(m) {
  for(const s of [-1,1]) {
    const x=middle+s*8.10,run=21.50;
    const n=m.near?27:1,h=i=>hall-(hall-plaza)*i/n,u=i=>x+s*run*i/n;
    const back=backZ,edge=topZ;
    for(let i=0;i<n;i++){
      const a=u(i),b=u(i+1),y=h(i),t=h(i+1);
      const A=[a,y,edge],B=[b,t,edge];
      m.face(A,B,[b,t,back],[a,y,back],0xddd9d1,STONE,tiles);
      m.face(A,B,[b,-.14,edge],[a,-.14,edge],0xaaa59f,STONE,granite);
      m.tread((a+b)*.5,(edge+back)*.5,run/n,edge-back,(y+t)/2);
      // A narrow coping tracks the sloping approach.
      for(const z of [back+.14,edge-.14]) {
        const left=z-.14,right=z+.14;
        m.face([a,y+.24,right],[b,t+.24,right],[b,t+.24,left],[a,y+.24,left],0xeae6df);
        for(const v of [left,right])
          m.face([a,y-.02,v],[b,t-.02,v],[b,t+.24,v],[a,y+.24,v],0xcbc4bc);
        if(m.near)m.rect((a+b)/2,z,run/n,.28,max(y,t)+.24);
      }
    }
    const L=x+s*run;
    for(const z of [back+.14,edge-.14])wall(m,[L,z-.14],[L,z+.14],plaza,plaza+.24,0xc5b9a8);
    m.box((x+L)/2,back-.14,run,.28,hall-.12,hall+.64,0xc1bcb2);
    m.rect((x+L)/2,back-.14,run,.28,hall+.64);
    const end=s<0?-40.2:17.80;
    m.box(end,(front+back)/2,.28,back-front,hall-.08,hall+.64,0xcdc3bb);
    m.rect(end,(front+back)/2,.28,back-front,hall+.64);
  }
}

function court(m) {
  // A single, open plaza below all three approaches. The vehicle lane and
  // the paths between the long lawns remain on the original terrain.
  const x=-49,r=34.5,z=28.52,b=61.00;
  pave(m,x,r,z,b,plaza,0xdfdddc,9.6,3.2);
  m.tread((x+r)/2,(z+b)/2,r-x,b-z,plaza);
  for(const [a,c] of [[[x,b],[r,b]],[[r,b],[r,z]],[[r,z],[x,z]],[[x,z],[x,b]]])
    wall(m,a,c,-.16,plaza,0xb1aaa3);
  pave(m,-40.2,17.8,front,backZ,hall,0xf6f3f2);
  pave(m,-19.5,-3.30,backZ,topZ,hall,0xf6f3f2);
  m.tread(-11.2,(front+backZ)/2,58,backZ-front,hall);
  m.tread(middle,(topZ+backZ)/2,16.2,topZ-backZ,hall);
  for(const x of [-40.2,17.80])wall(m,[x,front],[x,backZ],0,hall,0xbcb2aa,STONE,granite);
  for(let i=0;i<12;i++) {
    const x=-40.2+i*58/12;
    wall(m,[x,backZ],[x+58/12,backZ],0,hall,ivory,STONE,granite);
  }
  wall(m,[-19.5,topZ],[-3.3,topZ],0,hall,0xbfb9b1);
  stairway(m);
  ramps(m);
}

// Landscaped islands follow the mapped kerbs. Each long strip has three
// scalloped recesses. Follow the shallow longitudinal grade under the turf.
const lawnY=x=>-1.08+.0092*(x+23);
function lawn(m,rows,height,color=0x819b50) {
  const front=rows.map(([x,z])=>[x,height(x)+.12,z]);
  const back=rows.map(([x,,z])=>[x,height(x)+.12,z]);
  m.turf(()=>{
    for(let i=1;i<rows.length;i++)
      m.face(back[i-1],back[i],front[i],front[i-1],tint(color,.98+.04*noise(i)));
  });
  if(!m.near)return;
  const loop=back.concat(front.toReversed());
  const normal=loop.map(([x,,z],i)=>{
    const b=loop[(i+1)%loop.length],dx=b[0]-x,dz=b[2]-z,l=Math.hypot(dx,dz);
    return [-dz/l,dx/l];
  });
  const rim=loop.map(([x,y,z],i)=>{
    const [u,v]=normal[i],[a,b]=normal[(i+normal.length-1)%normal.length];
    const k=.18/max(.4,1+u*a+v*b);
    return [x+k*(u+a),y+.04,z+k*(v+b)];
  });
  for(let i=0;i<loop.length;i++) {
    const j=(i+1)%loop.length,p=rim[i],q=rim[j];
    const a=[loop[i][0],p[1],loop[i][2]],b=[loop[j][0],q[1],loop[j][2]];
    m.face(p,q,b,a,0xe1d9cc);
    m.face(a,b,loop[j],loop[i],0xbdb6a6);
    m.face(p,[p[0],p[1]-.42,p[2]],[q[0],q[1]-.42,q[2]],q,0xb1a89c,LOBBY,step);
  }
}
function lawns(m) {
  for(const dx of [0,-100.1]){
    const rows=[];
    // Leave a narrow strip of pavement between the kerb and the service road.
    const add=(x,p,q)=>{
      const u=x+dx;
      rows.push([u,p-.010*u,q-.010*u-.44]);
    };
    if(dx) {
      add(-23.72,90.6,93.4); add(-22.6,86.8,94.0); add(-19.4,83.6,94.0);
      add(-16,81.3,94.6); add(-13,80.75,98.4); add(-11,80.75,99.94);
    } else {
      add(-18.25,85.76,99.94); add(-16.2,85.04,99.94);
      add(-14.87,83.86,99.94); add(-13.76,80.75,99.94);
    }
    for(const c of [6.6,25.94,45.25]) {
      const zs=m.near?[99.95,99.67,98.32,95.84,93.33,92.15,91.9,92.15,93.33,95.84,98.32,99.67,99.95]:
        [99.95,95.84,91.9,95.84,99.95];
      const xs=m.near?[-9.2,-7.48,-5.52,-4.68,-3.56,-1.88,0,1.88,3.56,4.68,5.52,7.48,9.2]:
        [-9.2,-4.68,0,4.68,9.2];
      for(let i=0;i<xs.length;i++)add(c+xs[i],80.75,zs[i]);
    }
    add(65.64,80.75,99.94); add(66.65,83.47,99.94); add(68.32,85.02,99.94); add(70.14,85.74,99.94);
    lawn(m,rows,lawnY);
  }
  for(const x of [-23.6,76.45])
    lawn(m,[[x-2.04,84.92-.01*x,99.16-.01*x],[x+2.04,84.92-.01*x,99.16-.01*x]],lawnY);
  lawn(m,[[45.98,58.9,59.86],[46.84,55.06,63.66],[49.76,52.52,65.98],[117.32,52.52,65.35],
    [120.43,54.94,62.73],[121.40,58.12,58.98]],()=>0,0x809857);
}

function clipping(m,x,y,z,r,h,color,seed,shape) {
  const n=m.near?8:5;
  const rows=shape||[[0,.6],[.22,.96],[.55,1],[.86,.73],[1,.28]];
  function point(i,j) {
    const [v,w]=rows[j],a=TAU*(i+.25*(j%2))/n;
    const k=seed+(i%n)*3.8+j*1.7;
    const d=w*r*(.91+.18*noise(k));
    return [x+d*cos(a),y+v*h+.08*r*noise(k+1.3),z+.91*d*sin(a)];
  }
  for(let i=0;i<n;i++)for(let j=0;j<rows.length;j++) {
    const a=point(i,j),b=point(i+1,j);
    const c=tint(color,.69+.095*j+.15*noise(i+j*.2+seed));
    if(!j)m.tri([x,y,z],a,b,c);
    if(j+1<rows.length)m.face(b,a,point(i,j+1),point(i+1,j+1),c);
    else m.tri([x,y+h+r*.09,z],b,a,c);
  }
}
function shrub(m,x,z,h=1.8,r=1.4,base=lawnY(x),seed=x) {
  if(!m.near) {
    const point=i=>[x+r*cos(TAU*i/5),base+h*.42,z+r*.92*sin(TAU*i/5)];
    for(let i=0;i<5;i++) {
      m.tri(point(i+1),point(i),[x,base+h,z],0x446231);
      m.tri(point(i),point(i+1),[x,base+.1,z],0x365431);
    }
    return;
  }
  m.disc(x,z,r*.14,base-.1,base+.54,0x655442,5);
  clipping(m,x,base+.21,z,r,h-.24,tint(0x466c34,.9+.26*noise(seed)),seed);
  m.rect(x,z,r*1.48,r*1.44,base+h);
}
function poplar(m,x,z,h,base,seed) {
  const y=base+.1;
  m.ring(x,z,.21,.19,base-.4,.075,.08,y+h*.78,0x64584c,m.near?6:4);
  if(m.near) {
    m.disc(x,z,.226,y,y+1.08,0xddd7ce,6);
    for(let i=0;i<7;i++) {
      const a=i*2.4+seed;
      m.beam([x,y+h*(.18+i*.07),z],[x+h*.09*cos(a),y+h*(.44+i*.065),z+h*.09*sin(a)],.115,0x736254);
    }
    circle(m,x,z,.22,y+h*.77,undefined,8);
  }
  m.foliage(()=>{
    clipping(m,x,y+h*.16,z,h*(m.near ? .097 : .147),h*.81,0x33512e,seed,[[0,.48],[.19,1],[.54,.89],[.8,.62],[1,.15]]);
    if(m.near)for(let j=0;j<7;j++){
      const a=j*2.4+seed,r=h*(.097-.0063*j);
      clipping(m,x+r*cos(a),y+h*(.164+j*.087),z+r*sin(a),r*.79,h*(.34+.054*noise(seed+j)),0x476834,seed+j,[[0,.53],[.34,1],[.75,.81],[1,.21]]);
    }
  });
}

function fir(m,x,z,h,base) {
  const y=base+.10;
  m.ring(x,z,.17,.16,base-.22,.04,.04,y+h*.88,0x605046,m.near?6:4);
  if(m.near) {
    m.disc(x,z,.189,y,y+.85,0xe5e0cd,6);
    m.rect(x,z,.34,.34,y+h*.88);
  }

  if(!m.near) {
    m.ring(x,z,h*.178,h*.178,y+h*.17,.10,.10,y+h*.98,0x356248,7,null);
    return;
  }
  // Each whorl has an open fan of drooping boughs and separate rising tips.
  for(let j=0;j<9;j++) {
    const t=(j+.1)/8.2,b=y+h*(.15+.77*t),R=h*(.21-.139*t);
    const count=j<3?6:5;
    for(let i=0;i<count;i++){
      const seed=x+9*i+23*j,a=i*TAU/count+2.42*j+.16*noise(seed);
      const length=R*(.80+.39*noise(seed+5));
      const point=(r,u,v)=>[x+length*(r*cos(a)-u*sin(a)),b+v*length,z+length*(r*sin(a)+u*cos(a))];
      const o=point(0,0,.26),d=point(.14,0,.015);
      const l=point(.61,-.36,.03),r=point(.67,.28,.069);
      const tip=point(1,.06,.04+.27*noise(seed+.3)-.12);
      const high=point(.41,.04,.35+.16*noise(seed+9));
      const light=tint(0x325444,.88+.25*noise(seed));
      m.tri(o,l,high,light); m.tri(o,high,r,tint(light,1.16));
      m.tri(high,l,tip,tint(light,1.21)); m.tri(high,tip,r,light);
      m.tri(d,l,tip,tint(light,.80)); m.tri(d,tip,r,tint(light,.73));
      m.tri(o,l,d,tint(light,.86)); m.tri(o,d,r,tint(light,.79));
      const scale=.50+.54*noise(seed+1.18);
      m.tri(point(.47,-.13,.16),point(.87,-.05,.04),point(.68,-.16,.29*scale),tint(light,1.28));
      m.tri(point(.27,.25,.18),point(.84,.21,.078),point(.55,.12,.42*scale),tint(light,1.08));
    }
  }
  m.ring(x,z,h*.073,h*.073,y+h*.29,.031,.031,y+h*.962,0x365546,6,null);
}

function light(m,x,z,base,pair) {
  if(!m.near)return;
  const y=base+.1,h=y+(pair?3.72:3.22);
  const enamel=0xe4e2d9;
  m.ring(x,z,.24,.24,base-.19,.16,.16,y+.53,0xada99b,8);
  m.ring(x,z,.106,.106,y+.45,.065,.065,h-.24,enamel,7);
  m.disc(x,z,.164,y+.46,y+.55,0xbfb8a4,7);
  m.rect(x,z,.37,.37,h);
  m.rect(x,z,pair?1.68:.84,.84,h+.59,h-(pair?1.04:.32));
  if(pair)m.beam([x,h-.86,z],[x,h-.30,z],.14,enamel);
  for(const s of pair?[-1,1]:[0]) {
    const u=x+s*.49;
    if(pair) {
      const points=[[x,h-1.06,z],[x+s*.14,h-.72,z],[u,h-.57,z],[u,h-.12,z]];
      for(let j=1;j<points.length;j++)m.beam(points[j-1],points[j],.081,enamel,5);
    }
    m.ring(u,z,.109,.109,h-.26,.19,.19,h-.05,0x655f55,7);
    bead(m,u,h+.16,z,pair ? .307 : .388,0xf8f7f2,8,LOBBY,lamp);
  }
}

function gardens(m) {
  lawns(m);
  for(const x of [-24.06,1.26]) {
    m.box(x,41.76,10.14,6.84,0,.33,0xc8beb2);
    m.turf(()=>plane(m,x-4.86,x+4.86,38.53,44.96,.35,0x708346));
    m.rect(x,41.76,10.14,6.84,1.52);
    if(m.near) {
      for(let j=0;j<8;j++)clipping(m,x+(j-3.5)*1.1,.35,43.41,.96,1.06,0x435a2c,x+j);
      fir(m,x,40.98,4.4,.34);
      m.rect(x,40.98,1.84,1.84,4.10,.47);
    } else m.box(x,43.41,9.40,1.51,.35,1.4,0x4b6335);
  }
  for(const [x,z,h] of [[55.4,59.6,10.9],[66.70,57.1,13.7],[78.11,59.2,12.3],[91.40,58.6,11.9],[106.66,57.9,10.6]])
    poplar(m,x,z,h,0,.22*x);
  for(const [x,z,h] of [[-94.8,85,6.5],[-81.2,86,7.8],[-51.6,86.1,6.9],[-36.2,86.3,7.2],[53.4,86.2,7.5],[62.7,85.7,6.4]])
    fir(m,x,z,h,lawnY(x));
  for(const x of [-109.2,-70.6,-43.6,-9.8,14.4,34.2,57.6]) {
    shrub(m,x,94.80,1.94,1.71);
    shrub(m,x+1.97,94.57,1.16,1.28);
  }
  for(const [x,r] of [[50.5,1.6],[72.4,1.2],[84.1,2.14],[98.32,1.35],[112.6,1.66]])
    shrub(m,x,62.12,r*1.5,r,0);
  for(const x of [-99.84,-45.9,-23.61,5.4,44.84,76.48])
    light(m,x,x===-23.61||x===76.48?87.9:82.68,lawnY(x),false);
  for(const x of [-43.1,29.54,73.9,102.65])
    light(m,x,x>40?56.6:53.41,0,true);
}

export function electronicsHall(m) {
  planet(m);
  orbit(m);
  outerGallery(m);
  cornice(m);
  foyer(m);
  emblem(m);
  court(m);
  gardens(m);
}
