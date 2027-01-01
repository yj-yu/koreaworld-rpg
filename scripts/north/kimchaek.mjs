// Civilian street, cultural hall and passenger facade in Kimchaek.
// The three municipal paint cells are shared only within this group.
import {PI,TAU,cos,sin,hypot,turn,tint} from './model-kit.mjs';

const HALL=13, STATION=14, AVENUE=15;
const face=0xd8cabb, trim=0xf1e4cd, sill=0xb6a693, base=0x9d9180, iron=0x505550;
const variable=n=>{const v=sin(n*12.987+4.112)*24652.31;return v-Math.floor(v);};
const uv=(x,y)=>[(x-2.304)/251.392,1-(y-2.304)/251.392];
function crop(x,y,u,v) {
  return [uv(x,v),uv(u,v),uv(u,y),uv(x,y)];
}
function picture(m,x,z,w,b,t,slot,src,c=0xffffff) {
  const a=x-w/2,d=x+w/2;
  m.face([a,b,z],[d,b,z],[d,t,z],[a,t,z],c,slot,src);
}
const paving=crop(161,154,252,249);
function platform(m,x,z,w,d,y=.12,col=0xd2cbc1,low=-.74,mat=paving) {
  m.tread(x,z,w,d,y);
  if(!m.near)return;
  const a=x-w/2,b=x+w/2,u=z-d/2,v=z+d/2;
  const p=[[a,v],[b,v],[b,u],[a,u]];
  for(let i=0;i<4;i++){
    const [l,t]=p[i],[r,s]=p[(i+1)%4];
    m.face([l,low,t],[r,low,s],[r,y,s],[l,y,t],tint(col,.79));
  }
  const n=mat?Math.ceil(w/5.6):1,k=mat?Math.ceil(d/5.1):1;
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const l=a+w*i/n,r=a+w*(i+1)/n,s=u+d*j/k,t=u+d*(j+1)/k;
    m.face([l,y,t],[r,y,t],[r,y,s],[l,y,s],col,mat?STATION:0,mat||undefined);
  }
}
function strip(m,x,z,w,d,y,c) {
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z+d/2],[b,y,z+d/2],[b,y,z-d/2],[a,y,z-d/2],c);
}
function stair(m,x,z,w,t,n,run,b=.12) {
  const rise=(t-b)/n;
  if(!m.near) {
    m.box(x,z+run*n*.5,w,run*n,-.21,b+.57*(t-b),sill);
    return;
  }
  for(let i=0;i<n;i++) {
    const y=t-i*rise,s=z+run*(i+.5);
    platform(m,x,s,w,run,y,i%2?0xd6c8b8:0xddcfc0,b-.08,null);
    strip(m,x,s+run*.5-.05,w-.14,.08,y+.022,0xf4e8d7);
  }
}
function join(m,x,z,w,d,b,t,c,block=true) {
  m.box(x,z,w,d,b,t,c);
  if(block)m.rect(x,z,w,d,t,b>2.16?b:undefined);
}
function bough(m,p,q,r,s,c) {
  // Open, tapered limbs. The small tips are triangles, so no nearly
  // coincident vertices survive the two-centimetre position quantizer.
  const a=Math.atan2(q[2]-p[2],q[0]-p[0]);
  const b=Math.atan2(hypot(q[2]-p[2],q[0]-p[0]),q[1]-p[1]);
  const point=([x,y,z],R,k)=>{
    const u=R*cos(k),v=R*sin(k);
    return [x+u*cos(a)*cos(b)-v*sin(a),y-u*sin(b),z+u*sin(a)*cos(b)+v*cos(a)];
  };
  const n=r>.125?5:3;
  for(let i=0;i<n;i++) {
    const u=i*TAU/n,v=(i+1)*TAU/n;
    if(!s)m.tri(point(p,r,v),point(p,r,u),q,c);
    else m.face(point(p,r,v),point(p,r,u),point(q,s,u),point(q,s,v),c);
  }
}
function crown(m,x,y,z,w,h,d,seed,col) {
  const n=m.near?7:4,phase=seed*3.2;
  const peak=[x+.13*w,y+h,z-.063*d],bottom=[x-.09*w,y-h*.81,z];
  const v=(i,l)=>{
    const t=i*TAU/n+phase+l*.19,s=.76+variable(seed*2+i%n)*.34;
    return [x+w*s*cos(t),y+h*(l?.32:-.24)+.2*h*variable(i%n+seed),z+d*s*sin(t)];
  };
  for(let i=0;i<n;i++) {
    const a=v(i,0),b=v(i+1,0),c=v(i+1,1),d=v(i,1);
    m.tri(a,b,bottom,tint(col,.76));
    if(m.near) {
      m.face(b,a,d,c,tint(col,.83+.21*variable(i+seed)));
      m.tri(c,d,peak,tint(col,1+.14*variable(i+8*seed)));
    }else m.tri(b,a,peak,col);
  }
}
function tree(m,x,y,z,h,k,wash=true) {
  const bark=tint(0x655040,.84+.19*variable(k)),snow=0xd6d1bd;
  const foot=[x,y-.78,z],stub=[x+.04,y+.92,z-.02],fork=[x+.14*cos(k),y+h*.34,z+.12*sin(k)];
  const r=.019*h;
  if(!m.near) {
    m.beam(foot,[x,y+h*.72,z],.029*h,bark,3);
    m.foliage(()=>crown(m,x,y+h*.71,z,h*.298,h*.369,h*.264,k,0x708944));
    return;
  }
  m.rect(x,z,.53,.54,h*.58+y);
  // The armature extends beyond the trunk. Keep the walking camera
  // outside the first fork without adding a wall at pedestrian height.
  m.rect(x,z,h*.57,m.site.key==='kimchaekStreet'?1.664:h*.57,h*.991+y,Math.max(2.32,y+.261*h));
  bough(m,foot,stub,r*1.26,r,wash?snow:bark);
  bough(m,stub,fork,r*1.045,r*.77,bark);
  const colours=[0x687f3e,0x697f36,0x819947,0x667e43,0x728f47];
  for(let i=0;i<5;i++) {
    const a=k+i*2.416,s=.9+.18*variable(k+i),u=i===4?.38:s;
    const p=(t,b,q=0)=>[fork[0]+t*h*cos(a+q),y+b*h,fork[2]+t*h*sin(a+q)];
    const bend=p(.116*u,.486+i*.025),arm=p(.222*u,.616+i*.042,.16);
    bough(m,fork,bend,.075,.054,bark);bough(m,bend,arm,.054,.034,bark);
    bough(m,bend,p(.238*u,.62+.059*i,-.28),.035,0,bark);
    bough(m,arm,p(.298*u,.716+i*.046,.35),.028,0,bark);
    bough(m,arm,p(.226*u,.79+i*.046,-.11),.032,0,bark);
    const [a1,b1,c1]=p(.173*u,.646+i*.039,.126);
    m.foliage(()=>crown(m,a1,b1,c1,h*(.128+.048*variable(k-i)),h*(.151+.084*variable(6*k+i)),h*(.116+.061*variable(k+i)),k+i,colours[(i+k)%5]));
  }
}
function scrub(m,x,y,z,w,k) {
  if(!m.near)return;
  bough(m,[x,y-.274*w,z],[x,y+.48*w,z],.054,.027,0x5f513d);
  crown(m,x,y+.42*w,z,.49*w,.58*w,.45*w,k,k%2?0x4c6545:0x526844);
}
function planter(m,x,z,w,d,n,seed,y=.12) {
  if(!m.near)return;
  m.box(x,z,w,d,y-.09,y+.42,sill);
  m.rect(x,z,w+.13,d+.126,y+1.391);
  m.box(x,z,w+.096,d+.08,y+.36,y+.48,face);
  strip(m,x,z,w-.24,d-.2,y+.508,0x6b503a);
  for(let i=0;i<n;i++)scrub(m,x+w*((i+.5)/n-.5),y+.495,z,.96+.21*variable(seed+i),seed+i);
}
function lamp(m,x,z,y,h,k=0) {
  if(!m.near)return;
  const t=h+y;
  m.rect(x,z,.42,.42,t);
  m.ring(x,z,.235,.235,y-.66,.139,.139,t-.88,0xaaa595,7);
  m.disc(x,z,.244,y-.11,y+.64,0xeae4d2,8);
  m.disc(x,z,.168,t-1.1,t-.74,0x454a47,7);
  m.disc(x,z,.082,t-.76,t-.23,iron,5);
  for(const sign of [-1,1]){
    const A=[x,t-.75,z],B=[x+sign*.204,t-.4,z],C=[x+sign*.64,t-.204,z],D=[x+sign*2.33,t+.104,z];
    m.beam(A,B,.092,iron);m.beam(B,C,.087,iron);m.beam(C,D,.084,iron);
    m.box(D[0],z,.944,.293,t,t+.157,k?0x495955:0x4e5350);
    const u=D[0]-.401,v=D[0]+.401;
    m.face([u,t-.025,z-.11],[v,t-.025,z-.11],[v,t-.025,z+.11],[u,t-.025,z+.11],0xfff4d8,STATION,crop(14,187,26,196));
  }
}
function bench(m,x,z,a=0,y=.12) {
  if(!m.near)return;
  m.frame(x,z,a,()=>{
    m.rect(0,-.04,2.32,.72,y+.85);
    for(const s of [-1,1]) {
      m.box(s*.868,0,.17,.518,y-.048,y+.394,0xa9a399);
      m.box(s*.868,-.275,.104,.102,y+.24,y+.894,iron);
    }
    for(let i=0;i<3;i++)m.box(0,.17-.19*i,2.286,.151,y+.36,y+.436,i%2?0x805842:0x915f48);
    for(let i=0;i<2;i++)m.box(0,-.196,2.26,.067,y+.604+i*.144,y+.728+i*.144,0x7c5844);
  });
}

// Cultural hall. The image looks across the south drive, with the
// columned east side on the right. The west stage and rear bays are inferred.
const hallWindows=[crop(4,5,63,155),crop(68,5,127,155)];
const hallDoor=crop(4,161,123,251),lattice=crop(132,6,189,88);
const stoneFlower=crop(132,99,190,156),diamond=crop(195,4,251,91);
const ochre=crop(194,99,252,251),flute=crop(131,162,189,249);
function range(m,x,z,w,n,side=0,lite=false) {
  m.frame(x,z,side,()=>{
    const k=w/n;
    m.rect(0,.349,w+.918,.967,13.943);
    if(!m.near) {
      for(let i=0;i<n;i++)picture(m,k*(i+.5-n/2),.19,k-.47,2.24,11.94,HALL,hallWindows[+(i===n-1)]);
      return;
    }
    for(let i=0;i<n;i++){
      const u=k*(i+.5-n/2);
      picture(m,u,.212,k-.54,2.24,11.9,HALL,hallWindows[+(i%5===3)],lite?0xd9d9d5:0xffffff);
      if(lite)continue;
      m.box(u,.312,k-.46,.28,2.12,2.3,sill);
      m.box(u,.283,k-.51,.266,6.127,6.294,trim);
      m.box(u,.268,k-.556,.2,7.606,7.836,face);
      picture(m,u,.44,k-.792,12.02,12.56,HALL,flute);
    }
    m.box(0,.243,w,.456,11.77,12.029,sill);
    for(let i=0;i<=n;i++){
      const u=k*(i-n*.5);
      m.box(u,.312,.564,.68,1.282,12.926,i%2?face:0xcebda4);
      if(lite)continue;
      m.box(u,.615,.206,.148,1.73,12.43,trim);
      m.box(u,.375,.788,.824,1.376,1.798,base);
      m.box(u,.328,.733,.872,12.314,12.755,trim);
    }
    m.box(0,.303,w+.84,.88,12.7,12.943,0x7a705e);
    m.box(0,.32,w+.94,1.04,12.94,14.664,face);
    const slabs=2*n;
    for(let j=0;j<slabs;j++){
      const u=w*((j+.5)/slabs-.5);
      picture(m,u,.886,w/slabs-.066,12.984,14.59,HALL,flute,j%5?0xe1dedc:0xd9c8b7);
    }
    m.box(0,.34,w+1.015,1.114,14.596,14.787,trim);
  });
}
function frontCorner(m,s) {
  const x=21.806*s;
  m.rect(x,40.596,5.924,1.421,16.368);
  join(m,x,39.18,5.48,2.57,1.368,15.583,0xb9ab92);
  m.box(x,40.42,5.57,.7,1.434,16.088,0x827660);
  picture(m,x,40.802,4.96,1.596,6.477,HALL,lattice);
  picture(m,x,40.822,4.91,6.839,15.356,HALL,ochre);
  for(const dir of [-1,1]){
    m.box(x+dir*2.568,40.476,.561,1.301,1.311,16.354,dir===s?face:trim);
  }
  m.box(x,40.857,5.29,.5,6.403,6.93,0xccb791);
  m.box(x,40.522,5.448,1.072,15.344,15.851,sill);
  m.frame(s*24.68,36.28,s<0?PI/2:-PI/2,()=>{
    m.box(0,.487,6.483,1.691,1.273,15.916,face);
    m.rect(0,.93,7.426,2.097,16.898);
    m.box(-s*3.232,1.188,.836,1.492,1.38,16.981,trim);
    picture(m,-s*1.17,1.37,2.752,12.417,15.34,HALL,stoneFlower);
    picture(m,s*1.649,1.371,2.91,2.205,12.492,HALL,diamond);
    if(!m.near)return;
    m.box(s*.163,1.4,.322,.64,1.48,15.92,trim);
    m.box(s*3.046,1.453,.384,.572,1.357,15.85,base);
    for(let i=0;i<7;i++)m.box(-s*1.347,1.368,2.61,.206,2+i*1.456,2.091+i*1.456,0x817360);
    picture(m,s*1.626,1.443,2.506,12.848,15.49,HALL,stoneFlower);
    for(const start of [2.03,7.308,12.46])m.box(s*1.618,1.43,2.782,.275,start,start+.163,trim);
  });
}
function terraceBase(m,x,z,w,a) {
  if(!m.near)return;
  m.frame(x,z,a,()=>{
    const n=Math.ceil(w/4.41);
    for(let i=0;i<n;i++) {
      const u=w*((i+.5)/n-.5);
      picture(m,u,.037,w/n,.128,1.063,STATION,crop(161,154,252,203),0xc3aa8e);
    }
    ledge(m,0,.022,w,.96,.161,1.144,0x7d6b59);
    ledge(m,0,.025,w,1.097,.239,1.372,0xe1d0b2);
  });
}
function rail(m,x,z,w,a) {
  if(!m.near)return;
  m.frame(x,z,a,()=>{
    const n=Math.ceil(w/1.775);
    m.rect(0,0,w,.343,2.173);
    m.box(0,0,w,.271,1.391,1.539,sill);
    for(let i=0;i<n;i++)m.box(w*((i+.5)/n-.5),0,.322,.26,1.51,2.062,face);
    m.box(0,0,w,.348,2.018,2.164,trim);
    m.box(0,.076,w-.042,.188,2.146,2.225,face);
  });
}
function canopy(m,w,d,top,n,side=false) {
  // Local z zero is the tall door wall. Each porch has two stout end
  // piers and a sheltered walk between them.
  const inset=w*.5-1.44;
  join(m,0,d*.5,w,d+.17,top-.641,top,face,false);
  m.rect(0,d*.5,w+.42,d+.55,top+.243,top-.852);
  m.rect(0,.186,w,.637,top-.622);
  for(const s of [-1,1]){
    m.box(s*inset,d-1.49,.901,1.054,1.297,top+.086,trim);
    m.rect(s*inset,d-1.33,1.412,1.759,top+.68);
    if(m.near) {
      m.box(s*inset,d-1.428,1.27,1.394,1.384,1.942,sill);
      m.box(s*inset,d-1.42,1.16,1.31,1.88,2.043,face);
      m.box(s*inset,d-.982,.412,.494,1.91,top+.743,face);
      m.box(s*inset,d-1.29,1.31,1.574,top-.89,top-.554,trim);
      m.box(s*inset,d-1.21,1.06,1.154,top-.16,top+.537,0xeee5db);
    }
  }
  const g=(w-2.91)/n;
  for(let i=0;i<n;i++){
    const x=(i+.5-n*.5)*g;
    picture(m,x,.307,g-.22,1.413,4.627,HALL,hallDoor);
    if(m.near){
      m.box(x,.288,g-.101,.342,4.61,4.882,trim);
      for(const s of [-1,1])m.box(x+g*.464*s,.254,.141,.454,1.32,4.919,base);
      picture(m,x,.32,g-.23,4.93,top-.88,HALL,crop(6,6,60,24),0xcdcabe);
    }
  }
  if(!m.near)return;
  m.box(0,d*.5,w+.207,d+.376,top-.163,top+.136,trim);
  m.box(0,d*.5,w+.066,d+.219,top-.664,top-.536,base);
  m.box(0,d-.389,w-.126,.753,top-.798,top-.591,0xb1a792);
  for(let j=0;j<5;j++) {
    const x=(j-2)*(w-4.18)/5;
    m.box(x,d*.592,1.29,.444,top-.718,top-.622,sill);
    m.face([x-.537,top-.747,d*.592-.161],[x+.537,top-.747,d*.592-.161],
      [x+.537,top-.747,d*.592+.161],[x-.537,top-.747,d*.592+.161],0xf6e6c5,STATION,crop(13,186,29,196));
  }
  if(side) {
    for(const s of [-1,1]) {
      const arc=(i,dx,dy)=>[s*(5.38+.99*(i/9)**2+dx),1.398-1.254*i/9+dy,2.03+8.86*i/9];
      for(let i=0;i<9;i++) {
        const a=arc(i,-.21,.541),b=arc(i+1,-.21,.541),c=arc(i+1,.21,.541),e=arc(i,.21,.541);
        const p=([x,y,z])=>[x,.072,z];
        m.face(a,b,c,e,trim);
        m.face(p(a),p(b),b,a,sill);
        m.face(p(c),p(e),e,c,face);
        m.face(arc(i,-.22,.482),arc(i+1,-.22,.482),b,a,trim);
        if(i===0)m.face(p(e),p(a),a,e,sill);
        if(i===8)m.face(p(b),p(c),c,b,sill);
        m.rect((a[0]+c[0])*.5,(a[2]+c[2])*.5,.56,1.016,a[1]+.1);
      }
    }
  }
}
function drive(m) {
  // Walkable shallow sloping driveway with a tapered mouth. Flat tread
  // strips share the same slope to within a few centimetres.
  const n=12,low=.12,t=1.4,k=8.86/n;
  const h=i=>t-(t-low)*i/n;
  if(!m.near) {
    m.face([-5.78,low,8.86],[5.78,low,8.86],[4.93,t,0],[-4.93,t,0],0xb3a899);
    return;
  }
  for(let i=0;i<n;i++){
    const z=k*(i+.5),y=h(i+.5),w=10.114+1.666*(i+.5)/n;
    m.tread(0,z,w,k+.006,y);
    const a=w*.5+.104,b=w*.5+.174;
    m.face([-b,h(i+1),k*(i+1)],[b,h(i+1),k*(i+1)],[a,h(i),k*i],[-a,h(i),k*i],i%3?0xc0b4a4:0xb9ad9f);
    for(const s of [-1,1]){
      const l=i/n;
      m.face([s*a,.03,k*i],[s*b,.03,k*(i+1)],[s*b,h(i+1),k*(i+1)],[s*a,h(i),k*i],base);
      m.rect(s*(5.26+.833*l),z,.457,k+.087,y+.683);
    }
  }
}
export function kimchaekHall(m) {
  const near=m.near;
  // Three principal volumes and the projecting northern wing.
  join(m,0,7.019,49.57,61.966,-.645,14.447,0xb7a68e);
  join(m,1.81,-33.334,42.933,21.234,-.941,16.158,0xbeae98);
  join(m,25.53,-13.64,7.632,16.534,-.694,13.827,0xb5a28b);
  m.box(0,7.016,50.444,62.477,14.277,14.783,0xa09687);
  m.box(1.81,-33.34,43.65,21.651,15.986,16.498,0x968b7b);
  m.box(25.579,-13.642,7.826,16.943,13.753,14.156,0x93877a);
  if(near) {
    m.box(1.81,-33.28,43.53,21.579,14.97,15.211,trim);
    m.box(1.61,-33.22,41.386,19.713,16.471,16.564,0x77736c);
    m.box(0,7.074,49.08,60.675,14.71,14.96,0x77736d);
    for(let i=0;i<6;i++)m.box(-18.88+7.42*i,-15.695,1.026,1.713,14.85,15.891,0xabaa9f);
    for(let i=0;i<4;i++)m.box(-15.84+i*11.363,-14.716,.76,1.888,14.838,15.46,base);
  }
  for(const s of [-1,1]){
    frontCorner(m,s);
    range(m,s*13.728,38.021,10.527,3);
  }
  range(m,-24.808,22.036,21.482,7,PI/2);
  range(m,-24.811,-13.154,20.349,6,PI/2);
  range(m,24.799,14.208,36.84,11,-PI/2);
  range(m,29.357,-13.57,14.84,4,-PI/2,true);
  range(m,1.81,-43.986,40.93,10,PI,true);
  for(const s of [-1,1])range(m,1.803+s*21.496,-33.766,18.94,5,-s*PI/2,true);
  // Clerestories over both principal entrances.
  function doorHead(x,z,w,a) {
    m.frame(x,z,a,()=>{
      join(m,0,.34,w,1.437,1.281,14.935,0xcbb89e);
      for(let i=-2;i<=2;i++){
        picture(m,i*(w-1.51)/5,1.109,(w-1.56)/5-.298,7.927,13.427,HALL,crop(6,9,61,65));
        if(near)m.box(i*(w-1.51)/5,1.084,(w-1.52)/5-.18,.35,7.816,7.984,trim);
      }
      if(near) {
        for(let i=0;i<=5;i++)m.box((i-2.5)*(w-1.51)/5,1.067,.419,.86,7.234,14.476,trim);
        m.box(0,1.134,w+.277,1.312,13.786,14.781,face);
        m.box(0,1.11,w+.378,1.448,14.716,15.008,trim);
        m.box(0,1.145,w+.357,1.237,7.258,7.647,base);
      }
    });
  }
  doorHead(0,38.04,16.573,0);
  doorHead(-24.83,4.234,14.183,PI/2);
  m.frame(0,39.16,0,()=>canopy(m,17.7,5.815,7.249,4));
  m.frame(-25.94,4.234,PI/2,()=>canopy(m,14.664,7.084,7.211,3,true));
  // Broad court and the landings that run along the first two facades.
  platform(m,0,51.661,88,24.822,.12,0xbdc0c2);
  platform(m,-34.2,7.06,19.6,64.38,.12,0xb9bec0);
  platform(m,34.4,7.08,19.2,64.34,.12,0xbac1c2);
  platform(m,0,40.629,55.94,5.402,1.4,0xe8dfd2);
  platform(m,-26.359,6.778,3.222,62.3,1.4,0xe6dccc);
  platform(m,26.477,16.598,3.129,42.66,1.4,0xe3d9cc);
  platform(m,0,44.224,17.21,1.788,1.4,0xe9e6da);
  stair(m,0,45.118,16.66,1.4,8,.546);
  m.frame(-27.97,4.234,PI/2,drive.bind(null,m));
  for(const s of [-1,1]) {
    terraceBase(m,s*18.302,43.34,19.289,0);
    terraceBase(m,s*28.044,26.791,32.681,-s*PI/2);
    rail(m,s*18.272,43.223,19.289,0);
    rail(m,s*27.786,26.838,32.624,PI/2);
    if(near){
      m.box(s*8.529,47.264,.409,4.36,.116,1.152,sill);
      m.rect(s*8.529,47.264,.518,4.563,1.442);
      m.box(s*8.529,47.264,.498,4.501,1.121,1.246,trim);
      planter(m,s*11.052,46.268,3.754,1.483,3,28+s);
      planter(m,s*27.493,46.778,4.122,1.662,4,39+s);
    }
  }
  terraceBase(m,-27.995,-13.489,21.757,PI/2);
  rail(m,-27.793,-13.398,22.021,PI/2);
  rail(m,27.823,2.932,15.467,PI/2);
  rail(m,-26.382,-24.233,3.009,0);
  rail(m,26.35,-4.576,3.184,0);
  if(near) {
    m.box(-27.439,6.734,1.159,62.456,.88,1.192,base);
    m.box(0,42.763,56.073,.977,1.063,1.379,face);
    for(const x of [-36,-21,21,36]){
      lamp(m,x,59.375,.12,7.833);
      bench(m,x*.794,56.937,PI);
    }
    for(const z of [-11.12,19.12])bench(m,-40.717,z,-PI/2);
  }
  for(const s of [-1,1]) {
    tree(m,s*42.41,.12,42.61,8.34,16+s);
    tree(m,s*31.512,.12,59.604,7.517,30+s);
    tree(m,s*42.142,.12,-16.419,8.768,7+s);
    tree(m,s*41.638,.12,25.806,7.917,12+s);
  }
}

// The OSM passenger building is five connected bays. The hipped roofs,
// ochre tiles, green fascia, white ridges and the glazing are visible
// over the platform roofs. The forecourt elevation is an interpretation.
const stWin=[crop(5,110,77,174),crop(83,110,155,174)];
const stDoors=crop(5,180,154,251),stBoard=crop(162,111,251,147);
function stationRoof(m,x,z,w,d,h,t,short=false) {
  m.frame(x,z,0,()=>{
    const W=w*.5,D=d*.5,U=W-(short?.61:.637)*Math.min(W,D);
    const r=t-.17;
    m.box(0,0,w,d,h-.391,h,0x465d4e);
    m.rect(0,0,w+.081,d+.086,t+.096,h-.466);
    if(!short)for(const sign of [-1,1])for(let i=-4;i<=4;i++){
      m.rect(1.734*i,sign*(D-.694),.22,1.83,h+.37,h-1.083);
    }
    if(m.near) {
      m.box(0,0,w+.08,d+.076,h-.19,h+.047,0x244538);
      m.box(0,0,w-.146,d-.112,h-.39,h-.301,0x8f9e7b);
    }
    for(const a of [0,PI]){
      m.frame(0,0,a,()=>{
        // Fall lines are kept perpendicular to the ridgeline in the
        // central courses. Hips are cut out of the same painted field.
        const diagonal=W-U;
        const N=m.near?Math.max(1,Math.round(2*U/4.44)):1;
        m.tri([-W,h,D],[-U,h,D],[-U,r,0],0xf1eadb,STATION,[uv(5,104),uv(251,104),uv(251,3)]);
        m.tri([U,h,D],[W,h,D],[U,r,0],0xf1eadb,STATION,[uv(5,104),uv(251,104),uv(5,3)]);
        for(let i=0;i<N;i++) {
          const u=-U+2*U*i/N,v=-U+2*U*(i+1)/N;
          m.face([u,h,D],[v,h,D],[v,r,0],[u,r,0],0xf1eadb,STATION,crop(5,3,251,104));
        }
        m.tri([W,h,D],[W,h,-D],[U,r,0],0xe4d9c4,STATION,[uv(5,104),uv(251,104),uv(128,3)]);
        m.beam([-W,h+.04,D],[-U,r+.064,0],.182,0xe1d9c3,m.near?6:3);
        m.beam([W,h+.04,D],[U,r+.064,0],.182,0xe7dec4,m.near?6:3);
        if(!m.near)return;
        const n=Math.ceil(w/.318);
        for(let j=0;j<=n;j++){
          const u=w*(j/n-.5);
          const v=D*(1-Math.max(0,Math.abs(u)-U)/diagonal);
          if(v<.27)continue;
          const b=Math.min(D*.64,v-.084);
          m.beam([u,h+.084,D-.012],[u,h+.075+(r-h)*b/D,D-b],.052,j%2?0xb5a580:0xd1bf95,3);
        }
        for(let j=0;j<Math.ceil(w/3);j++){
          const width=w/Math.ceil(w/3);
          picture(m,-W+width*(j+.5),D+.029,width-.024,h-.372,h-.091,STATION,stBoard);
        }
        for(let i=0;i<Math.ceil(w/1.183);i++) {
          const u=w*((i+.5)/Math.ceil(w/1.183)-.5);
          m.box(u,D-.463,.089,.846,h-.478,h-.349,0x385446);
        }
      });
    }
    m.beam([-U-.137,r+.107,0],[U+.137,r+.107,0],.209,0xeee6d3,m.near?6:3);
    if(m.near) {
      m.box(0,0,U*2+.351,.116,t-.011,t+.075,0xf4edde);
      for(let i=-1;i<=1;i+=2)m.box(i*U,0,.219,.271,t-.186,t+.119,sill);
    }
  });
}
function stationFront(m,w,h,type,back,seed) {
  const main=type===0,wing=type===2,link=type===1;
  const n=main?5:3,span=w-.81,W=span*.5;
  const floor=.44,r=h-.862;
  m.rect(0,.224,w,.686,r+.697);
  if(m.near) {
    m.box(0,.019,w-.071,.261,-.161,.88,0x919285);
    m.box(0,.052,w-.03,.223,.82,.96,0xe1dcc8);
    m.box(0,.137,w+.046,.343,r-.106,r+.069,0x6a8271);
    m.box(0,.128,w+.022,.451,r+.052,r+.19,0x395345);
  }
  for(let k=0;k<n;k++) {
    const g=span/n,x=(k+.5-n*.5)*g;
    const door=!link&&k===Math.floor(n/2),bw=g-(main?.322:.637),u=door?floor:1.133;
    const src=door?stDoors:stWin[(k+seed+(back?1:0))%4===0?1:0];
    picture(m,x,.192,bw,u,r-.246,STATION,src);
    if(!m.near)continue;
    m.box(x,.178,bw+.18,.33,r-.261,r-.096,0xc4c9ad);
    if(!door){
      m.box(x,.24,bw+.179,.348,u-.147,u+.009,0x506751);
      m.box(x,.27,bw+.228,.396,u-.192,u-.123,0xebe6d7);
    }else{
      m.box(x,.21,bw+.275,.388,floor-.073,floor+.05,0xc3bcaf);
      for(const sign of [-1,1]){
        m.box(x+sign*bw*.5,.176,.116,.201,.463,r-.133,0x315243);
        m.box(x+sign*.147,.244,.054,.101,1.239,1.741,0xb1a782);
      }
    }
    if(main||wing&&!back) {
      for(const s of [-1,1])m.box(x+bw*.471*s,.235,.068,.099,u+.065,r-.321,0x3c5949);
    }
  }
  if(!m.near)return;
  for(let i=0;i<=n;i++){
    const x=-W+span*i/n;
    m.box(x,.114,main?.18:.339,.412,.383,r+.018,0xe6e1d2);
    m.box(x,.2,main?.235:.397,.402,.371,.974,0xa0a192);
    m.box(x,.218,main?.282:.459,.398,.919,1.086,0xcbc4b0);
    m.box(x,.228,main?.264:.433,.443,r-.181,r+.051,0xcfcbb9);
  }
  for(const side of [-1,1]){
    const x=side*(W-.069);
    m.disc(x,.402,.073,.893,h-.456,0x607b6b,5);
    m.beam([x,1.062,.402],[x,.858,.553],.129,0x6a8274,5);
  }
}
function stationBay(m,x,z,w,d,h,t,type,index) {
  m.frame(x,z,0,()=>{
    join(m,0,0,w,d,-.783,h-.094,type===1?0xdcd6c5:0xf0ecdb);
    const main=!type;
    for(const s of [-1,1]){
      m.frame(0,s*d*.5,s===1?0:PI,()=>stationFront(m,w,h,type,s<0,index));
    }
    if(type===2){
      const s=index===0?-1:1;
      m.frame(s*w*.5,0,-s*PI/2,()=>stationFront(m,d-.19,h,1,true,index+1));
    }
    stationRoof(m,0,0,w+(type===1?-.086:1.76),d+(main?2.32:1.676),h,t,!main);
    if(m.near&&type!==1) {
      const n=Math.ceil(w/4.5),p=w/n;
      for(let i=0;i<n;i++)for(const s of [-1,1]){
        const dx=p*(i-(n-1)/2);
        m.box(dx,s*(d*.5+.442),.119,.683,h-.54,h-.402,0x4b6552);
        m.box(dx,s*(d*.5+.32),.213,.558,h-.719,h-.518,0x897a61);
      }
    }
  });
}
function garden(m,x,z,w,d,trees,seed) {
  if(!m.near)return;
  const y=.218;
  for(const s of [-1,1]){
    m.box(x,z+s*(d-.16)/2,w,.16,.058,y,sill);
    m.box(x+s*(w-.14)/2,z,.14,d-.34,.084,y,face);
  }
  m.turf(()=>strip(m,x,z,w-.291,d-.298,.159,0x8c9553));
  for(let j=0;j<trees;j++){
    const u=x+w*((j+.52)/trees-.5);
    tree(m,u,.162,z+.318,6.79+1.61*variable(seed+j),seed+j);
    scrub(m,u-1.62,.168,z-.102,1.164,seed+j);
    m.rect(u-1.62,z-.102,1.12,1.04,1.35);
  }
}
export function songjinStation(m) {
  // The long connection roofs tuck under the three taller hips.
  stationBay(m,-24.528,.01,9.214,13.176,4.408,6.543,2,0);
  stationBay(m,-14.933,-.146,10.362,9.619,3.785,5.342,1,1);
  stationBay(m,-1.344,.068,16.943,13.153,4.794,7.942,0,2);
  stationBay(m,12.621,-.127,11.283,9.653,3.794,5.367,1,3);
  stationBay(m,23.593,.116,10.814,13.227,4.429,6.854,2,4);
  platform(m,0,22.63,72.4,35.5,.12,0xe4e2d9,-.941);
  // Return the lower step around each end. A diagonal approach should
  // never meet a double riser at the corner of the upper landing.
  for(const [x,w,back,d]of[[-1.34,17.294,5.931,3.282],[-24.528,9.354,5.87,2.837],[23.593,10.916,5.92,2.919]]) {
    const low=d+.78;
    platform(m,x,back+low/2,w+1.317,low,.28,0xdcd0bd);
    platform(m,x,back+d/2,w,d,.44,0xe7dfca,.22);
    if(m.near) {
      strip(m,x,back+d-.086,w-.053,.136,.465,0xf6e9d4);
      strip(m,x,back+low-.086,w+1.213,.136,.302,0xf6e9d4);
    }
  }
  if(m.near) {
    for(const x of [-15.166,12.863]) {
      planter(m,x,6.683,5.916,1.524,5,x<0?21:13);
      bench(m,x,8.292);
    }
    // Paving stripes follow the main entrance, without lettering.
    for(const s of [-1,1]){
      for(const [i,col] of [[0,0xad9f8d],[.32,0xf1e9d5]]) {
        strip(m,-1.34+s*(5.612+i),24.235,.239,29.409,.146,col);
        strip(m,-1.34+s*(20.41+i),18.48,.269,14.962,.146,col);
      }
      bench(m,s*24.5,19.919,PI);
      bench(m,s*19.4,19.919,PI);
      bench(m,s*21.26,25.996);
      lamp(m,s*9.8,23.128,.12,7.69,1);
      lamp(m,s*29.23,32.453,.12,7.934,1);
      garden(m,s*22.41,22.686,17.34,3.935,2,s<0?10:20);
      tree(m,s*33.61,.12,11.458,8.29,2+s);
      tree(m,s*34.17,.12,34.227,8.641,7+s);
      for(let i=0;i<4;i++) {
        const x=s*(12.27+i*4.82);
        m.box(x,39.92,4.773,.384,.02,.208,0xdfdfd3);
      }
      for(let i=0;i<7;i++) {
        const x=s*35.912;
        m.box(x,7.382+5.011*i,.241,4.981,-.063,.194,i%2?0xe9e1ce:0xd7d1be);
      }
    }
  }else {
    for(const s of [-1,1]){
      tree(m,s*33.61,.12,11.458,8.29,2+s);
      tree(m,s*34.17,.12,34.227,8.641,7+s);
      tree(m,s*22.41,.12,22.686,7.339,18+s);
    }
  }
}

// Avenue north of the common. The photograph identifies the city, not a
// specific building. Keep the mapped proportions and use an estimated
// four-storey frontage opposite the park. No lettering on the shops.
const streetGlass=Array.from({length:8},(_,i)=>{
  const x=i%4*63,y=Math.floor(i/4)*64;
  return crop(4+x,4+y,63+x,64+y);
});
const display=crop(6,134,82,248),porch=crop(89,134,165,248);
const crossing=crop(171,133,251,210),fence=crop(171,216,251,251);
function ledge(m,x,z,w,b,d,t,c) {
  const a=x-w/2,e=x+w/2;
  m.face([a,b,z+d],[e,b,z+d],[e,t,z+d],[a,t,z+d],c);
  m.face([a,t,z+d],[e,t,z+d],[e,t,z],[a,t,z],tint(c,1.12));
  m.face([e,b,z+d],[a,b,z+d],[a,b,z],[e,b,z],tint(c,.73));
  m.face([a,b,z],[a,b,z+d],[a,t,z+d],[a,t,z],tint(c,.86));
  m.face([e,b,z+d],[e,b,z],[e,t,z],[e,t,z+d],tint(c,.84));
}
function balcony(m,x,w,b,seed) {
  const peach=[0xc48d6d,0xd5a77b,0xca9379,0xb98764,0xc5916b][seed%5];
  const q=w*.5;
  const pts=[[-q,.067],[-q,.887],[-q+.285,1.154],[q-.29,1.154],[q,.887],[q,.067]];
  const at=(i,y)=>[x+pts[i][0],b+y,pts[i][1]];
  for(let i=0;i<5;i++){
    const j=i+1;
    m.face(at(i,-.11),at(j,-.11),at(j,.083),at(i,.083),face);
    m.face(at(i,.084),at(j,.084),at(j,.741),at(i,.741),tint(peach,i===2?1:.89));
    if(!m.near)continue;
    m.tri([x,b-.11,.071],at(j,-.11),at(i,-.11),0x988573);
    m.tri([x,b+.078,.071],at(i,.078),at(j,.078),0xdac8b1);
    m.beam(at(i,.776),at(j,.776),.078,trim);
    m.beam(at(i,1.013),at(j,1.013),.052,iron);
    if(i===0||i===2||i===4)m.beam(at(i,.76),at(i,1.023),.059,iron);
  }
  if(!m.near)return;
  for(let i=-1;i<=1;i++){
    const a=x+i*(w-.756)*.372;
    m.box(a,1.167,.093,.068,b+.106,b+.693,0xdbb89d);
    m.beam([a,b+.772,1.151],[a,b+1.027,1.151],.044,iron);
  }
}
function blockFront(m,w,h,n,seed,end=false,rear=false) {
  const bay=(w-.873)/n,shopFloor=3.806,floors=3;
  const front=!end&&!rear;
  const salt=seed===1?0xe6cd9b:0xe6c1a3;
  const lip=seed===1?0xd5a87f:0xc69577;
  m.rect(0,.128,w+.077,.618,h+.132);
  m.box(0,.017,w+.018,.177,-.51,.518,0x989180);
  m.box(0,.082,w+.081,.38,shopFloor-.274,shopFloor+.062,lip);
  if(m.near){
    ledge(m,0,.082,w+.282,shopFloor,.363,shopFloor+.127,trim);
    ledge(m,0,.068,w+.168,shopFloor-.384,.244,shopFloor-.249,0x977657);
    if(rear||end&&seed!==1)ledge(m,0,.061,w-.121,.421,.092,.566,0xb4a692);
    m.box(0,.168,w+.194,.319,h-.361,h-.102,tint(salt,.89));
    m.box(0,.168,w+.227,.467,h-.12,h+.064,trim);
    for(const sign of [-1,1]) {
      const x=(w/2-.237)*sign;
      m.box(x,.136,.454,.316,.54,h-.31,trim);
      m.box(x,.313,.236,.15,shopFloor+.214,h-.262,salt);
      if(!end){
        m.disc(x,.41,.07,.75,h-.247,0x7c8778,6);
        for(let j=0;j<4;j++)m.disc(x,.41,.096,1.454+j*3.199,1.525+j*3.199,0x5a605c,5);
      }
    }
  }
  for(let i=0;i<n;i++) {
    const x=(i+.5-n*.5)*bay;
    const door=front?(i%5===2||i===n-2):!end&&(i%5===1);
    const unit=front&&(seed===1?[1,4,7,10,13,15]:[2,5,8,11,14]).includes(i);
    const bw=bay-(front?.529:.91);
    if(door||front||end&&seed===1) {
      picture(m,x,.21,bw,door?.19:.563,3.249,AVENUE,door?porch:display,[0xfbfafa,0xe9dcd2,0xe9ebd3,0xd6d7d3][(i+seed)%4]);
      if(m.near){
        if(door){
          m.box(x,.26,bw+.144,.297,.042,.193,0xcac0ae);
          ledge(m,x,.073,bw+.507,3.124,.651,3.264,0xcdc0a3);
          m.rect(x,.384,bw+.672,.844,3.53,2.681);
        }else ledge(m,x,.138,bw+.117,.486,.178,.662,0x928476);
        m.box(x,.157,bw+.122,.223,3.133,3.307,trim);
        for(const s of [-1,1])m.box(x+s*bw*.5,.17,.104,.223,.491,3.169,0x8b9281);
      }
    }else picture(m,x,.163,bw*.714,1.016,2.992,AVENUE,streetGlass[(seed+i)%8]);
    for(let j=0;j<floors;j++){
      const b=shopFloor+j*3.029;
      const box=unit&&m.near;
      const sx=box?x+.357:x;
      const span=unit?bw*.593:Math.min(2.1,bw*.689);
      const which=(i*3+j*5+seed+(end?2:0)+(rear?4:0))%8;
      const colour=rear?0xd6d9d0:0xffffff;
      picture(m,sx,.074,span,b+.69,b+2.424,AVENUE,streetGlass[which],colour);
      if(!m.near)continue;
      if(!rear||j===0){
        const a=sx-span/2-.073,c=sx+span/2+.073;
        m.face([a,b+.576,.228],[c,b+.576,.228],[c,b+.711,.228],[a,b+.711,.228],0xc8baa0);
        m.face([a,b+.711,.228],[c,b+.711,.228],[c,b+.711,.041],[a,b+.711,.041],trim);
      }
      if(unit){
        const u=x-.977;
        picture(m,u,.094,.748,b+.138,b+2.426,AVENUE,crop(93,138,115,245));
        balcony(m,x,bay-.426,b+.176,seed+Math.floor(i/3));
      }else if(end&&j%2===0) {
        m.box(x,.047,span+.189,.116,b+2.347,b+2.504,trim);
      }
    }
    if(!m.near)continue;
    if(unit){
      m.rect(x,.571,bay-.163,1.486,11.419,3.466);
      m.rect(x,.589,.136,1.412,11.4,3.359);
      m.box(x,.167,bay-.354,.617,12.671,12.791,0xe5d0ac);
    }
    if(front&&i>0&&(i%5===0||i===2)){
      const q=x-bay*.5;
      m.box(q,.094,.23,.294,shopFloor+.114,h-.261,tint(lip,1.111));
      m.box(q,.157,.089,.229,shopFloor+.3,h-.34,trim);
    }
    if(front&&i>0) {
      const q=x-bay*.5;
      m.box(q,.143,.373,.381,.074,3.54,salt);
      m.box(q,.174,.451,.384,.031,.58,base);
    }
  }
}
function tenement(m,x,z,w,d,k) {
  const h=13.411;
  m.frame(x,z,0,()=>{
    join(m,0,0,w,d,-.881,h,k===1?0xe7d3af:0xe4c5ad);
    const n=k===1?17:16;
    m.frame(0,d*.5,0,()=>blockFront(m,w,h,n,k));
    m.frame(0,-d*.5,PI,()=>blockFront(m,w,h,n,k,false,true));
    for(const s of [-1,1])m.frame(s*w*.5,0,-s*PI/2,()=>blockFront(m,d,h,k===1?4:3,k,true));
    const W=w*.5+.592,D=d*.5+.576,U=W-3.73,col=k===1?0xaaa39b:0x9b8b80;
    const t=14.538;
    m.box(0,0,W*2,D*2,h-.084,h+.206,0x746c5f);
    for(const a of [0,PI])m.frame(0,0,a,()=>{
      m.face([-W,h+.201,D],[W,h+.201,D],[U,t,0],[-U,t,0],col);
      m.tri([W,h+.201,D],[W,h+.201,-D],[U,t,0],tint(col,.913));
      if(m.near){
        m.box(0,D-.064,w+.9,.26,h-.166,h+.12,0xc9b796);
        m.beam([-W,h+.253,D],[-U,t+.041,0],.131,sill);
        for(let i=0;i<17;i++) {
          const x=(i-8)*3.49;
          m.beam([x,h+.213,D],[x,t+.02,.02],.049,0x8a8275,3);
        }
      }
    });
    for(let i=0;i<5;i++){
      const u=(i-2)*(w-9.772)/4;
      const rh=15.427+(i%3)*.312;
      m.box(u,-.89,1.077,.882,14.12,rh,0x9c907a);
      if(m.near){
        m.box(u,-.89,1.28,1.013,rh-.178,rh+.044,0x736a61);
        m.box(u,-.89,.946,.728,rh+.021,rh+.193,0x80776d);
        m.box(u,-.89,1.13,.951,rh+.173,rh+.233,0xbab39e);
      }
    }
    if(m.near)m.beam([-U-.063,t+.046,0],[U+.064,t+.046,0],.128,0xa59b88,5);
  });
}
function sign(m,x,z,y) {
  if(!m.near)return;
  m.disc(x,z,.056,y-.378,y+2.812,iron,5);
  m.rect(x,z,.293,.296,y+2.943);
  m.box(x,z,.087,.708,y+2.236,y+2.949,0x626766);
  for(const s of [-1,1])m.frame(x,z,-s*PI/2,()=>picture(m,0,.081,.695,y+2.248,y+2.923,AVENUE,crossing));
}
function overhead(m,x,z,k) {
  if(!m.near)return;
  const top=7.301;
  m.rect(x,z,.335,.331,top);
  m.ring(x,z,.164,.164,-.534,.102,.102,top,0xaba392,6);
  m.disc(x,z,.178,.013,.838,0xeee9d6,6);
  m.beam([x,6.43,z],[x,6.418,z-5.6],.08,iron);
  m.beam([x,6.965,z],[x,6.428,z-4.924],.047,iron);
  m.disc(x,z,.149,6.238,6.484,0x52595a,6);
  for(const dz of [-5.27,-4.66]){
    m.disc(x,z+dz,.068,6.224,6.58,0x645f57,6);
    if(k)for(let i=0;i<4;i++){
      const p=t=>[x-30+30*t,6.284-.161*sin(PI*t),z+dz];
      m.beam(p(i/4),p((i+1)/4),.04,0x4c504e,3);
    }
  }
}
export function kimchaekStreet(m) {
  tenement(m,0,-.474,64.904,12.573,1);
  tenement(m,80.802,-.376,65.906,10.616,2);
  platform(m,33.39,7.336,167.98,5.388,.12,0xc9c3ba);
  platform(m,-39.03,-5.098,14.02,19.48,.12,0xc6c1b5);
  platform(m,40.092,-5.098,16.138,19.48,.12,0xccc1ae);
  platform(m,33.71,28.529,164.92,8.194,.066,0xc2c0ba);
  if(m.near) {
    for(const [z,y]of [[9.92,.162],[24.54,.125]]) {
      for(let i=0;i<40;i++) {
        const x=-48.32+4.16*i;
        m.box(x,z,4.11,.204,-.094,y,i%3===1?0xeee3d0:0xf6eedc);
      }
    }
    for(const [x,w]of[[-42.858,11.67],[42.67,145.07]]) {
      m.box(x,31.072,w,.28,-.886,2.473,0x4d5c56);
      m.rect(x,31.072,w+.13,.54,2.524);
      const n=Math.ceil(w/3.473);
      for(let i=0;i<n;i++) {
        const u=x+w*((i+.5)/n-.5);
        m.frame(u,30.861,PI,()=>picture(m,0,0,w/n-.046,.478,2.365,AVENUE,fence));
        if(i%2===0)m.box(u+w/(2*n),31.057,.21,.412,-.618,2.517,0x83938a);
      }
      m.box(x,31.074,w+.064,.397,2.387,2.52,0x6b7069);
      m.box(x,31.04,w+.022,.356,-.686,.53,0x79776f);
    }
    m.turf(()=>{
      for(const [a,b] of [[-48.58,-36.57],[-29.516,115.731]])strip(m,(a+b)/2,25.968,b-a,2.349,.107,0x91914c);
      for(const [a,b] of [[-44.91,-33.9],[33.18,36.4],[43.217,47.04]])strip(m,(a+b)/2,-3.284,b-a,13.52,.146,0x778149);
    });
    for(const x of [-38.37,1.34,37.15,76.62,111.48]){
      lamp(m,x,9.592,.12,8.653);
      lamp(m,x+1.58,25.974,.076,8.653);
    }
    for(let i=0;i<6;i++)overhead(m,-41.65+30*i,25.671,i);
    sign(m,-33.427,9.697,.12);
    sign(m,-27.75,25.039,.07);
    for(const x of [-17.21,52.3,91.36])bench(m,x,26.616,0,.087);
    m.frame(34.11,-3.41,PI/2,()=>planter(m,0,0,7.609,2.112,7,301));
    m.frame(45.99,1.41,PI/2,()=>planter(m,0,0,4.481,2.124,4,401));
  }
  // Narrow crowns are placed on the photographed kerb and in the park verge.
  for(const [i,x]of[-43.84,-28.149,-9.7,11.062,27.217,47.778,66.07,85.454,102.39].entries()) {
    tree(m,x,.118,9.619,6.283+variable(i)*2.173,i+37);
  }
  for(const [i,x]of[-46.667,-24.741,-6.79,12.557,30.434,48.338,69.328,87.37,103.614].entries()) {
    tree(m,x,.087,25.875,7.286+variable(i-4)*2.38,i+63);
  }
}
