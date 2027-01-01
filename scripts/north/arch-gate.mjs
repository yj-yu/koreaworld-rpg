// Pyongyang, Arch of Triumph. The Academy of Korean Studies (E0070179)
// records the 50 by 36.1 m base, 60 m height and the 18 by 27 m opening.
// Roof extents follow w104308581. Hidden stair runs, the side galleries
// and carving depths are estimated from front, side and low-angle views.
import { TEX, PI, sin, cos, TAU, tint, abs, min, max, mix, hypot } from './model-kit.mjs';
import { burnish } from './bronze.mjs';

const signs=[-1,1], face=13.72, side=22.82, recess=20.18;
const radius=9, lateral=7.36, entrance=6.16, crown=27, ledge=31.72;
const pearl=0xe2dfd5, sun=0xf3f0e7, ash=0xb1afa5, steel=0xa09e94, shade=0x79766e;
const bronze=0x73614d, patina=0x594d40, bright=0x887459, dark=0x3e392f;
const paintings = {
  earlier:[4,4,126,51], later:[4,58,126,105], azalea:[132,4,184,56],
  petal:[191,4,227,40], drop:[234,4,252,40], light:[191,47,252,69],
  medal:[132,63,184,119], spray:[191,76,252,137], peaks:[4,112,126,150],
  grille:[134,126,181,150], garland:[4,159,112,211], door:[119,158,149,211],
  coffer:[191,145,252,206], pale:[4,219,65,252],
  warm:[72,219,133,252], deep:[141,219,201,252], end:[209,215,252,252]
};

function art(m,a,b,c,d,key,color=0xffffff) {
  const [l,t,r,f]=paintings[key];
  const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
  m.face(a,b,c,d,color,TEX.arch,[uv(l,f),uv(r,f),uv(r,t),uv(l,t)]);
}

// Local +Z always faces the visitor. Rotate the same section through the
// monument so the years appear in the correct order from both directions.
function panel(m,x,z,w,y,t,key,color,mirror=1) {
  const u=x-mirror*w/2,v=x+mirror*w/2;
  art(m,[u,y,z],[v,y,z],[v,t,z],[u,t,z],key,color);
}

function stonework(m,q,n,r,c,gain=1) {
  if(!m.near)return m.face(...q,tint(c,gain));
  const f=(u,v)=>mix(mix(q[0],q[1],u),mix(q[3],q[2],u),v);
  for(let i=0;i<n;i++)for(let j=0;j<r;j++){
    const p=(a,b)=>f((i+a)/n,(j+b)/r);
    const k=sin((j+2)*8.417+(i+3)*2.099+q[0][0]+.3*q[0][2]);
    const key=k<-.886?'deep':k>.383?'pale':'warm';
    art(m,p(0,0),p(1,0),p(1,1),p(0,1),key,tint(c,gain*(1.106-.006*k)));
  }
}

function wall(m,l,r,z,y,t,n,k,c=pearl) {
  stonework(m,[[l,y,z],[r,y,z],[r,t,z],[l,t,z]],n,k,c);
}

// Compound square sections for stepped foundations and projected capitals.
// Omitting hidden caps avoids double faces at the joint of two courses.
function course(m,x,z,rows,color,open=false) {
  const p=(i,j)=>{
    const [y,w,d]=rows[i];
    return [x+(j===0||j===3?-w:w)/2,y,z+(j<2?d:-d)/2];
  };
  for(let i=1;i<rows.length;i++){
    const c=rows[i][3]??color;
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      m.face(p(i-1,j),p(i-1,k),p(i,k),p(i,j),c);
    }
  }
  const top=rows.length-1;
  if(!open)m.face(...[0,1,2,3].map(j=>p(top,j)),rows[top][3]??color);
  if(rows[0][0]>0)m.face(...[3,2,1,0].map(j=>p(0,j)),tint(color,.72));
}

function trim(m,x,z,w,d,y,t,key,unit,color=0xffffff) {
  if(!m.near)return;
  for(let i=0;i<4;i++){
    const length=i%2?d:w,depth=i%2?w:d,n=Math.round(length/unit);
    m.frame(x,z,i*PI/2,()=>{
      for(let j=0;j<n;j++)panel(m,length*((j+.5)/n-.5),depth/2,length/n,y,t,key,color);
    });
  }
}

function outside(m,t,R,D,total,split) {
  const h=crown-R;
  const n=m.near?split:14;
  const p=(i,r,z=D)=>[r*cos(i*PI/n),h+r*sin(i*PI/n),z];
  for(const s of signs){
    wall(m,s*R,s*total,D,-.36,ledge,1,28);
    if(!m.near)continue;
    // The flower surround projects into the forecourt, clear of the lane.
    m.block([[R,D-.041],[R,D+.086],[R+.094,D+.239],[R+1.149,D+.239],[R+1.226,D+.15],
      [R+1.561,D+.15],[R+1.604,D],[R+1.604,D-.041]].map(([x,z])=>[s*x,z]),h);
    panel(m,s*(total-.211),D+.018,.178,1.006,h,'grille',0xe2dfd5);
  }
  for(let i=0;i<n;i++){
    const a=p(i,R),b=p(i+1,R);
    const q=[a,b,[b[0],ledge,D],[a[0],ledge,D]];
    const uv=q.map(([x,y])=>[(x/R+1)/2,(y-h)/(ledge-h)]);
    m.face(...q,pearl,m.near?TEX.paving:0,uv);
  }
  // The straight legs and curved head together carry seventy flower slabs.
  const legs=(70-n)/2;
  const tile=(get,tag)=>{
    const row=(a,b,z)=>[get(0,a,z),get(1,a,z),get(1,b,z),get(0,b,z)];
    if(!m.near){
      m.face(...row(.015,1.319,.1),0xbdb9af);
      return;
    }
    const a=row(.094,1.154,.238),c=tint(0xffffff,.946+.046*cos(4.795*tag));
    art(m,...a,'azalea',c);
    for(const [i,r,base] of [[0,.094,.012],[2,1.154,1.229]]){
      const j=(i+1)%4;
      const d=i===0?.086:.151;
      m.face(a[i],a[j],get(i===0?1:0,base,d),get(i===0?0:1,base,d),i?ash:shade);
    }
    const border=row(1.229,1.472,.151);
    art(m,...border,'grille',0xfffef6);
    m.face(...row(1.472,1.56,.151),ash);
    m.face(get(0,1.56,.151),get(1,1.56,.151),get(1,1.604,0),get(0,1.604,0),shade);
    m.face(get(0,.012,.086),get(1,.012,.086),get(1,0,0),get(0,0,0),shade);
  };
  for(let i=0;i<n;i++)tile((j,r,k)=>p(i+j,R+r,D+k),i);
  for(const s of signs){
    const count=m.near?legs:1;
    for(let i=0;i<count;i++)tile((j,r,k)=>[s*(R+r),h*(i+j)/count,D+k],73+i+s);
  }
  if(t&&m.near)for(const s of signs){
    // The inner lower corner is cut away around the keystones.
    const f=(u,v)=>[s*u,v,D+.094];
    art(m,f(7.383,25.993),f(10.893,24.212),f(10.893,30.216),f(4.36,30.216),'spray',0xf8f8ef);
  }
}

// Main continuous vault and the shallower vaults on the side elevations.
function soffit(m,R,z0,z1,split,main) {
  const h=crown-R,n=m.near?split:14;
  const p=(i,z,r=R)=>[r*cos(i*PI/n),h+r*sin(i*PI/n),z];
  const length=z1-z0,count=m.near?(main?14:3):1;
  for(let i=0;i<n;i++){
    for(let j=0;j<count;j++){
      const a=z0+length*j/count,b=z0+length*(j+1)/count;
      const q=[p(i,a),p(i+1,a),p(i+1,b),p(i,b)];
      const g=(main?.66+.218*abs((a+b)/length):.733+.072*j)+.035*sin(i*3.54+j*4.99);
      if(m.near)art(m,...q,i%4?'warm':'deep',tint(0xfdfcf7,g));
      else m.face(...q,steel);
    }
    if(!m.near||!main)continue;
    for(const s of signs){
      const u=10.472*s,v=11.245*s;
      const band=(a,b,r,t)=>[p(i,a,r),p(i+1,a,r),p(i+1,b,t),p(i,b,t)];
      m.face(...band(u-.204*s,u,R,R-.123),shade);
      art(m,...band(u,v,R-.123,R-.123),'petal',0xdedbd3);
      m.face(...band(v,v+.165*s,R-.123,R),steel);
      for(const k of [3.078,7.448])m.face(...band(k*s,(k+.126)*s,R-.064,R-.064),shade);
    }
  }
}

// The far end of each transverse vault has a smaller rectangular passage.
// Its rear wall carries carved flowers, its lintel projects by two courses.
function transverse(m) {
  outside(m,false,lateral,side,9.171,26);
  soffit(m,lateral,recess,side,26,false);
  const h=crown-lateral,n=m.near?26:14;
  const rim=i=>[lateral*cos(i*PI/n),h+lateral*sin(i*PI/n),recess];
  const top=14.83;
  for(let i=0;i<n;i++){
    const a=rim(i),b=rim(i+1),q=[[a[0],top,recess],[b[0],top,recess],b,a];
    const uv=q.map(([x,y])=>[(x/lateral+1)/2,(y-top)/(crown-top)]);
    m.face(...q,0xbebcb3,m.near?TEX.paving:0,uv);
  }
  for(const s of signs){
    wall(m,s*entrance,s*lateral,recess,0,top,1,14,ash);
    const x=s*lateral;
    stonework(m,[[x,-.39,recess],[x,-.39,side],[x,h,side],[x,h,recess]],2,18,ash);
  }
  if(m.near){
    panel(m,0,recess+.049,8.47,15.923,20.044,'garland',0xd6d4cc);
    m.box(0,recess+.145,12.603,.473,14.835,15.096,ash);
    m.box(0,recess+.099,12.844,.36,15.102,15.39,steel);
    for(let j=0;j<29;j++)panel(m,(j-14)*.411,recess+.332,.412,14.878,15.073,'petal',0xe2dfd3);
  }
}

// Broad lateral steps meet a level corridor. The side facing the avenue
// remains open down to the road and does not paint over its pavement.
function steps(m) {
  if(!m.near){
    m.face([-entrance,.13,radius],[entrance,.13,radius],[entrance,.13,side],[-entrance,.13,side],ash);
    return;
  }
  const landing=(a,b,r,y)=>{
    const q=[[-r,y,a],[r,y,a],[r,y,b],[-r,y,b]];
    m.wall(q[0],q[1],q[3],q[2],ash,TEX.paving,9,max(1,(b-a)*.968));
    m.tread(0,(a+b)*.5,2*r,b-a,y);
  };
  const rise=(z,w,b,t)=>{
    m.face([-w,b,z],[w,b,z],[w,t,z],[-w,t,z],steel);
  };
  const n=5,step=.424;
  for(let i=0;i<n;i++){
    const a=radius+i*step,b=recess-i*step,h=.12+.14*i;
    landing(a,a+step,entrance,h);
    landing(b-step,b,entrance,h);
    rise(a,entrance,i?h-.14:-.16,h);
    if(i)rise(b,entrance,h-.14,h);
  }
  for(const z of [radius+n*step,recess-n*step])rise(z,entrance,.68,.82);
  landing(radius+n*step,recess-n*step,entrance,.82);
  landing(recess,side,lateral,.12);
  rise(side,lateral,-.188,.12);
}

function aisle(m) {
  steps(m);
  const y=14.83,h=crown-radius;
  wall(m,-entrance,entrance,radius,y,h,7,3,ash);
  for(const s of signs){
    wall(m,s*entrance,s*face,radius,-.37,h,4,18,0xbdbbb0);
    const x=s*entrance;
    stonework(m,[[x,-.136,radius],[x,-.136,recess],[x,y,recess],[x,y,radius]],6,13,ash);
    if(!m.near)continue;
    m.frame(x,14.614,s*PI/2,()=>{
      m.box(0,.068,2.021,.167,.816,4.39,shade);
      panel(m,0,.17,1.781,.82,4.17,'door',0xc7c0b8);
      for(const sign of signs){
        m.box(sign*1.077,.115,.163,.271,.816,4.43,steel);
        m.beam([sign*.111,1.921,.198],[sign*.111,2.154,.198],.041,bright);
      }
      m.box(0,.133,2.414,.293,4.39,4.581,ash);
      panel(m,0,.298,1.195,4.426,4.553,'light');
      m.rect(0,.08,2.023,.181,4.5);
      for(const jamb of signs)m.rect(1.077*jamb,.121,.166,.252,4.43);
    });
    m.box(s*5.879,14.843,.532,11.264,14.445,y+.09,steel);
    m.box(s*6.065,14.842,.208,11.281,13.943,14.59,ash);
    for(let j=0;j<8;j++){
      const z=10.063+1.267*j;
      m.box(s*5.817,z,.806,.678,14.186,14.544,ash);
      art(m,[s*5.396,14.194,z-.249],[s*5.396,14.194,z+.249],
        [s*5.396,14.522,z+.249],[s*5.396,14.522,z-.249],'end');
    }
  }
  const p=(s,z)=>[s*entrance,y,z];
  m.wall(p(-1,radius),p(1,radius),p(-1,recess),p(1,recess),steel,m.near?TEX.paving:0,8,7);
  if(m.near){
    for(const z of [radius+.066,recess-.134]){
      m.box(0,z,12.298,.394,14.521,14.992,ash);
      m.box(0,z-.166,12.404,.181,14.289,14.523,steel);
      for(let j=-14;j<=14;j++)panel(m,.414*j,z-.269,.408,14.31,14.49,'petal',0xc5bfb1);
    }
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      const x=i*2.152,z=14.595+j*2.053,r=.904;
      art(m,[x-r,y-.042,z-r],[x+r,y-.042,z-r],[x+r,y-.042,z+r],[x-r,y-.042,z+r],
        (i+j)%2?'coffer':'end',0xcec9be);
    }
  }
  m.rect(0,(radius+recess)/2,2*entrance,recess-radius,44.744,14.31);
  m.rect(0,(recess+side)/2,2*lateral,side-recess,44.744,crown-lateral);
}

function shaft(m,x,z) {
  if(!m.near){
    m.box(x,z,3.283,3.116,3,32.169,pearl);
    m.box(x,z,3.731,3.571,30.092,31.96,ash);
    return;
  }
  course(m,x,z,[[3.084,4.177,3.982],[3.449,4.137,3.922],[3.812,3.879,3.762,pearl],
    [3.937,3.644,3.556,sun],[4.124,3.411,3.308,ash]],pearl,true);
  m.box(x,z,3.315,3.18,4.082,29.853,0xeeeae1,TEX.paving,3.31,2.848);
  for(const s of signs)for(const t of signs){
    const u=x+s*1.619,v=z+t*1.537;
    m.box(u,v,.153,.164,4.122,29.787,0xddd9cf,TEX.paving,.153,2.851);
  }
  course(m,x,z,[[29.804,3.436,3.31],[29.961,3.556,3.412],[30.523,3.556,3.412],
    [30.79,3.651,3.575,sun],[31.267,3.945,3.87,0xc4c0b4],[31.631,4.234,4.14,ash],
    [31.86,4.287,4.218,pearl],[32.146,4.504,4.441,steel]],ash);
  trim(m,x,z,3.618,3.479,29.994,30.476,'drop',.344);
}

function niche(m,x,s) {
  const z=15.158,y=19.11,r=2.852;
  if(!m.near){
    m.box(x,z,5.32,.204,3.87,4.687,steel);
    return;
  }
  const at=(j,k,d)=>[x+k*cos(PI*j/20),y+k*sin(PI*j/20),z+d];
  for(let i=0;i<20;i++){
    m.face(at(i,r,0),at(i+1,r,0),at(i+1,r,.143),at(i,r,.143),shade);
    m.face(at(i,r,.143),at(i+1,r,.143),at(i+1,r+.104,.094),at(i,r+.104,.094),ash);
  }
  for(const t of signs)m.box(x+t*(r+.042),z+.081,.11,.171,4.1,y,ash);
  course(m,x,16.013,[[3.161,5.816,2.343],[3.788,5.679,2.121],[4.031,5.512,2.019,sun],
    [4.402,5.369,1.896,steel],[4.541,5.228,1.849,shade]],pearl);
  m.box(x,z+.066,5.481,.169,23.013,25.327,pearl);
  panel(m,x,z+.18,5.392,23.074,25.261,s<0?'earlier':'later');
}

// The road passes between the two inner faces. Each of the four piers is
// further stepped in plan to leave room for the transverse walking route.
function pier(m,s) {
  const R=(l,r,a,b)=>m.rect(s*(l+r)*.5,(a+b)*.5,r-l,b-a,45);
  R(radius,recess,entrance,face);
  R(10.975,recess,face,18.08);
  R(recess,25.02,lateral,18.08);
  const screen=(u,a,b,y,t,n,v,c=pearl)=>stonework(m,
    [[s*u,y,a],[s*u,y,b],[s*u,t,b],[s*u,t,a]],n,v,c);
  const x=17.634*s;
  screen(10.975,face,15.159,2.83,ledge,1,26);
  screen(side,9.171,15.158,-.81,ledge,3,26);
  wall(m,10.975*s,side*s,15.158,3.082,ledge,8,22);
  const p=s*17.987;
  if(m.near){
    course(m,p,13.61,[[-.87,14.025,8.88],[.226,14.025,8.88,ash],[2.707,14.025,8.88],
      [2.912,13.919,8.772,sun],[3.128,13.617,8.457,pearl],[3.232,13.543,8.39,ash]],0xcac4ba);
    wall(m,10.983*s,25.018*s,18.083,.146,2.747,5,1,0xd1cdc4);
    screen(25.031,9.26,17.972,.146,2.747,3,1,0xd0cabe);
    for(const u of [12.774,17.631,22.507]){
      m.box(u*s,18.083,.432,.072,.413,.79,steel);
      panel(m,u*s,18.137,.285,.56,.714,'light');
    }
  }else m.box(p,13.609,14.025,8.88,-.735,3.222,0xc8c4b7);
  // Return of the plinth onto the narrower sides.
  m.box(23.744*s,8.272,2.565,1.817,-.751,2.787,0xcac6ba,m.near?TEX.paving:0,2.489,2.844);
  for(const u of [13.036,22.232])shaft(m,s*u,15.576);
  shaft(m,s*22.232,10.827);
  niche(m,x,s);
}

// Projecting gallery, square second-storey piers and the four inset roundels.
function gallery(m,s) {
  const x=s*17.634,z=13.338;
  if(!m.near){
    m.box(x,z,16.52,11.89,31.926,34.553,pearl);
    m.box(x,z,12.41,8.19,34.48,42.19,ash);
    m.box(x,17.479,5.709,.181,34.577,39.922,patina);
    return;
  }
  course(m,x,z,[[31.92,16.162,11.472],[32.194,16.376,11.761,sun],
    [32.372,16.309,11.672,steel],[34.112,16.309,11.672,0xc2bfb4],
    [34.24,16.644,11.976,sun],[34.474,16.65,11.978,ash],[34.654,16.444,11.852,pearl]],pearl);
  trim(m,x,z,16.385,11.738,32.425,34.077,'petal',1.029);
  m.box(x,12.593,11.104,7.331,34.582,41.557,pearl,TEX.paving,2.739,1.383);
  for(const [u,v] of [[13.036,15.576],[22.232,15.576],[22.232,10.827]]){
    m.box(u*s,v,3.266,3.092,34.539,41.345,pearl,TEX.paving,3.263,2.78);
    m.box(u*s,v,3.497,3.285,40.113,41.391,ash);
  }
  for(const t of signs){
    m.box(x+t*2.933,16.369,.359,.389,34.631,40.15,steel);
    m.box(x+t*2.713,16.352,.161,.291,34.624,39.912,pearl);
  }
  m.box(x,16.313,5.325,.206,34.592,39.744,dark);
  panel(m,x,16.446,5.235,34.61,39.676,'medal',0xfffef7,s);
  m.box(x,16.356,5.896,.459,39.738,39.963,ash);
}

// A pair of outstretched arms under an individual cantilever. Large front
// brackets have a separate carved drop below the bearing and a square end cap.
function cluster(m,x,z,large) {
  const y=large?40.16:40.005,w=large?1:.711;
  if(large){
    m.box(x,z+.523,1.944,1.191,38.218,40.296,ash);
    m.box(x,z+1.127,1.794,.164,38.32,40.189,pearl);
    panel(m,x,z+1.232,1.629,38.394,40.102,'end');
    m.box(x,z+.721,2.257,1.776,40.031,40.343,0xc7c4b8);
  }
  m.box(x,z+.752,3.445*w,.672,y+.384,y+.758,ash);
  m.box(x,z+.302,1.479*w,1.212,y+.098,y+.558,steel);
  for(const t of signs){
    const u=x+t*1.064*w;
    m.beam([x+.639*w*t,y+.462,z+.764],[u,y+1.26,z+1.472],.391*w,pearl);
    m.box(u,z+1.075,.64*w,1.501,y+.962,y+1.761,0xd3d0c6);
    panel(m,u,z+1.848,.581*w,y+1.063,y+1.716,'end');
  }
  m.box(x,z+1.349,3.42*w,.538,y+1.542,y+1.906,steel);
  m.beam([x,y+.811,z+.341],[x,y+1.876,z+2.153],.795*w,ash);
  m.box(x,z+2.012,.861*w,.891,y+1.281,y+2.248,pearl);
  panel(m,x,z+2.479,.793*w,y+1.319,y+2.194,'end');
}

function cornice(m,front) {
  const d=front?face:side,w=front?21.568:16.813;
  if(!m.near){
    m.box(0,d+.267,w,.921,31.556,32.723,ash);
    return;
  }
  m.box(0,d+.252,w,.719,31.47,32.843,pearl);
  m.box(0,d+.314,w+.12,.91,31.398,31.609,ash);
  m.box(0,d+.36,w+.168,.976,32.752,32.96,ash);
  const count=front?17:13;
  for(let j=0;j<count;j++)panel(m,w*((j+.5)/count-.5),d+.673,w/count,31.67,32.673,'petal',0xf3f0e9);
  const span=w-1.017;
  m.box(0,d+.112,w-.255,.293,33.466,39.651,steel);
  m.box(0,d+.143,span,.394,33.839,39.217,pearl);
  for(const s of signs){
    m.box(s*(span/2+.049),d+.248,.185,.279,33.536,39.45,ash);
    m.box(0,d+.239,span+.275,.273,s<0?33.538:39.281,s<0?33.781:39.513,pearl);
  }
  if(front){
    // Keep this inset as dressed, unlettered stonework.
    wall(m,-span*.494,span*.494,d+.376,33.937,39.141,9,2,0xe5e1d7);
  }else{
    panel(m,0,d+.378,span-.308,33.955,39.118,'peaks');
  }
  m.box(0,d+.318,w+.32,.952,39.748,40.1,ash);
  for(let j=-2;j<=2;j++)cluster(m,j*(front?4.091:3.012),d+.467,false);
  for(const t of signs){
    const positions=front?[13.036,22.232]:[10.827,15.576];
    for(const x of positions)cluster(m,t*x,front?17.126:23.91,true);
  }
}

// A sloping timber needs an end grain plane normal to the beam so the
// ornamental cap remains attached as the visitor walks underneath.
function timber(m,start,end,w,c) {
  const [x,y,z]=end.map((v,i)=>v-start[i]),l=hypot(x,y,z),d=hypot(x,z);
  const u=[z/d,0,-x/d],v=[-x*y/(l*d),d/l,-z*y/(l*d)];
  const corner=(p,k)=>p.map((a,i)=>a+w*.5*(u[i]*(k===0||k===3?-1:1)+v[i]*(k<2?-1:1)));
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.face(corner(start,i),corner(start,j),corner(end,j),corner(end,i),c);
  }
  art(m,...[0,1,2,3].map(k=>corner(end,k)),'end',0xe6e2d6);
}

// Paired roof timbers flare toward the mitred corners of the broad eave.
function rafters(m,front) {
  if(!m.near)return;
  const n=front?30:21,depth=front?21.682:30.718,u=front?23.127:14.091;
  for(let i=-n;i<=n;i++){
    const x=i*(front?1.004:1.017);
    const a=min(u,abs(x))*(i<0?-1:1);
    const end=[x,44.896,depth],start=[a,41.978,depth-7.012];
    const g=.947+.052*cos(i*2.484);
    timber(m,start,end,.444,tint(0xc6c3ba,g));
    if(abs(x)>u+1.43)continue;
    const lower=mix(start,end,.119),upper=mix(start,end,.641);
    lower[1]-=.489;upper[1]-=.489;
    timber(m,lower,upper,.493,tint(0xb1afa5,g));
  }
  m.box(0,depth-6.115,2*u+.87,.512,41.875,42.359,steel);
}

function crownRoof(m) {
  m.box(0,0,2*side,2*face,31.699,41.862,pearl,m.near?TEX.paving:0,2.123,1.339);
  m.box(0,0,48.351,33.156,41.456,44.887,0xb2b0a8);
  // Horizontal, grooved fascias appear above and below shadowed gallery gaps.
  for(const [w,d,y,t] of [[66.2,48.3,44.84,49.832],[50.481,37.049,50.725,55.04],
    [39.582,29.212,55.835,60]]){
    if(y>49)m.box(0,0,w-1.84,d-1.84,y-1.161,y+.293,0x69685e,m.near?TEX.rim:0,1.372,1.311);
    if(m.near){
      course(m,0,0,[[y,w-.167,d-.167],[y+.161,w,d,pearl],[y+.422,w,d,steel],
        [y+.578,w-.18,d-.18,sun],[y+.804,w-.383,d-.383,ash]],0xc7c4ba,true);
      m.box(0,0,w-.196,d-.196,y+.749,t-.132,0xece9e1,TEX.rim,.906,t-y);
      m.box(0,0,w-.105,d-.105,t-.136,t,0xc6c4ba);
      trim(m,0,0,w-.017,d-.017,y+.509,y+.759,'grille',1.72,0xebebe2);
    }else{
      m.box(0,0,w,d,y,y+.569,ash);
      m.box(0,0,w-.192,d-.192,y+.548,t,pearl);
    }
  }
  m.rect(0,0,66.2,48.3,60,44.84);
}

export function arch(m) {
  soffit(m,radius,-face,face,32,true);
  m.rect(0,0,2*radius,2*face,44.84,crown-radius-.16);
  for(const s of signs){
    m.frame(0,0,s>0?0:PI,()=>{
      outside(m,true,radius,face,10.975,32);
      for(const t of signs){
        pier(m,t);
        gallery(m,t);
      }
      cornice(m,true);
      rafters(m,true);
    });
    m.frame(0,0,-s*PI/2,()=>{
      transverse(m);
      aisle(m);
      cornice(m,false);
      rafters(m,false);
    });
  }
  crownRoof(m);
  casts(m);
}

// Anonymous cast groups. A shallow stack of figures, drapery and a rough
// supporting mass follows the silhouettes in the four separate niches.
function casting(m,p,rows,c,n,caps=3) {
  const rings=rows.map(([y,x,z,w,d],i)=>Array.from({length:n},(_,j)=>{
    const a=TAU*j/n;
    return p(x+w*sin(a),y,z+d*cos(a));
  }));
  for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
    const k=(j+1)%n,a=rings[i-1],b=rings[i];
    m.face(a[j],a[k],b[k],b[j],tint(c,.922+.066*cos(i*2.736+j)));
  }
  for(const i of [0,rows.length-1]){
    if(!(caps&(i?2:1)))continue;
    const [v,x,z]=rows[i],center=p(x,v,z);
    for(let j=0;j<n;j++)m.tri(center,rings[i][j],rings[i][(j+(i?1:n-1))%n],c);
  }
}

// The base figure is one unit tall. Arm endpoints and shoulder lines vary
// with the pose. Broad cast planes suggest faces without depicting portraits.
function castPerson(m,x,z,y,h,turn,s,gesture,skirt,half,variant) {
  m.frame(x,z,turn,()=>{
    const p=(u,v,w)=>[s*u*h,y+v*h,w*h];
    const coat=variant%2?bronze:0x786953;
    const stride=variant%3===0?.046:.017,lean=(variant%3-1)*.018;
    if(!half){
      for(const t of signs){
        const toe=t*(.064+(t===-1?stride:.012)),dz=t>0?-.022:.018;
        casting(m,p,[[.012,toe,.034+dz,.034,.064],[.043,toe,.029+dz,.038,.067],
          [.069,toe,.004+dz,.031,.036]],patina,5,2);
        casting(m,p,[[.041,toe,dz,.027,.03],[.166,toe*.884,dz*.83,.039,.034],
          [.272,t*.075,.017+dz,.042,.049],[.472,t*.059,0,.055,.054]],skirt?bright:bronze,6,0);
      }
      if(skirt){
        casting(m,p,[[.196,0,.004,.152,.072],[.334,0,.008,.137,.077],
          [.481,.008,0,.104,.061],[.545,.013,.003,.091,.057]],coat,9,1);
        for(let i=-2;i<=2;i++){
          const k=i*.425;
          const hem=t=>p(.146*(k+t),.203,.081-.042*k*k);
          m.tri(hem(-.103),hem(.107),p(.066*k,.471,.073-.021*k*k),i%2?bronze:bright);
        }
      }
    }
    casting(m,p,[[half?.321:.411,0,0,.118,.071],[.487,.006,.004,.104,.072],
      [.548,.004,0,.091,.066],[.68,lean,.007,.123,.079],[.766,lean,0,.141,.072],
      [.807,lean,.004,.081,.051]],coat,half?6:8,half?0:1);
    casting(m,p,[[.786,lean,-.004,.049,.041],[.879,lean,.016,.037,.042]],patina,5,0);
    for(const t of signs){
      m.tri(p(lean+t*.079,.79,.048),p(lean,.674,.097),p(lean+t*.009,.805,.068),bright);
      m.tri(p(.014+t*.099,.506,.029),p(.011,.435,.08),p(lean+t*.036,.66,.077),bronze);
    }
    // Chin, cheekbones, brow and hair are separate coarse cast sections.
    const head=(u,v,w)=>p(u+lean+v*.017,.862+v,w+.026);
    casting(m,head,[[-.029,0,.007,.037,.041],[-.005,0,.004,.048,.053],
      [.037,0,.004,.061,.062],[.088,0,-.009,.057,.056],[.117,0,-.019,.041,.042]],bright,8,1);
    casting(m,head,[[.054,.003,-.029,.059,.047],[.092,0,-.016,.067,.064],
      [.137,.008,-.014,.038,.037]],patina,7,2);
    const nose=head(0,.021,.083);
    m.tri(head(-.021,.001,.049),head(.021,.001,.049),head(.004,.007,.064),patina);
    for(const t of signs){
      m.tri(head(t*.016,.019,.058),nose,head(0,.059,.058),bronze);
      m.tri(head(t*.051,.051,.032),head(t*.011,.066,.066),head(t*.014,.052,.07),bronze);
      m.tri(head(t*.06,.043,.005),head(t*.066,.009,.006),head(t*.074,.034,-.022),bronze);
    }
    const arm=(t,b,f,palm)=>{
      const shoulder=p(lean+t*.1,.735,.012),elbow=p(...b),wrist=p(...f);
      m.beam(shoulder,elbow,.087*h,coat,5);
      m.beam(elbow,wrist,.066*h,coat,5);
      const joint=mix(elbow,wrist,.119);
      m.beam(mix(shoulder,elbow,.893),joint,.082*h,bronze,4);
      const [u,v,w]=f;
      if(palm){
        casting(m,p,[[v-.01,u,w,.021,.022],[v+.049,u+t*.004,w,.027,.018],
          [v+.082,u+t*.01,w,.014,.012]],bright,5,2);
        m.beam(p(u,v+.01,w),p(u-t*.036,v+.047,w),h*.018,bronze);
      }else{
        casting(m,p,[[v-.036,u,w,.019,.021],[v+.016,u,w,.031,.03],
          [v+.044,u,w,.018,.02]],bright,5);
      }
    };
    if(gesture===0){
      arm(-1,[-.196,.704,.092],[-.187,.9,.081],true);
      arm(1,[.129,.573,.072],[-.033,.599,.118],false);
    }else if(gesture===1){
      arm(-1,[-.121,.561,.028],[-.092,.404,.048],false);
      arm(1,[.162,.567,.044],[.089,.433,.072],false);
      m.beam(p(-.116,.777,.065),p(.111,.521,.066),h*.019,patina);
    }else if(gesture===2){
      arm(-1,[-.154,.59,.052],[-.036,.623,.109],false);
      arm(1,[.168,.599,.058],[.009,.656,.117],false);
    }else if(gesture===3){
      arm(-1,[-.057,.582,.121],[.115,.689,.079],false);
      arm(1,[.146,.747,.072],[.161,.921,.056],false);
    }else if(gesture===5){
      arm(-1,[-.181,.602,.044],[-.055,.697,.112],false);
      arm(1,[.131,.583,.061],[.188,.417,.085],false);
    }else if(gesture===6){
      arm(-1,[-.158,.708,.042],[-.177,.86,.061],true);
      arm(1,[.147,.766,.109],[.091,.985,.062],true);
    }else{
      arm(-1,[-.162,.591,.006],[-.122,.441,.056],false);
      arm(1,[.165,.744,.045],[.178,.941,.068],true);
    }
  });
}

function drape(m,s,reverse) {
  const p=(u,t)=>{
    const pleat=.148*sin(22*u+5.419*t)+.083*cos(41*u+7.71*t);
    const x=s*(2.314-4.646*u-.358*(1-t)+.204*sin(7.068*u+2*t)*u);
    const y=13.744+4.643*t-(s>0?2.493:1.052)*u+.42*cos(5.31*u-2.28*t)+reverse*.412*sin(7.21*u);
    return [x,y,15.441+.234*sin(PI*u-.55*t)+pleat];
  };
  for(let i=0;i<14;i++)for(let j=0;j<5;j++){
    const q=(a,b)=>p((i+a)/14,(j+b)/5);
    m.face(q(0,0),q(1,0),q(1,1),q(0,1),tint(bronze,.963+.099*cos(3.73*i+.6*j)));
    if(j===4||j===0){
      const a=q(0,j===4?1:0),b=q(1,j===4?1:0);
      const fold=([x,y,z])=>[x,y+(j===4?.109:-.126),z+.064];
      m.face(a,b,fold(b),fold(a),j===4?bright:patina);
    }
  }
  // Folded plain cloth, with no insignia or lettering.
  const top=p(0,1);
  top[2]+=.173;
  m.beam([s*1.019,9.642,16.598],top,.139,bright,7);
  m.beam([top[0],top[1]-.097,top[2]],[top[0],top[1]+.139,top[2]],.214,patina,6);
  for(const offset of [.08,.127]){
    const curve=u=>{
      const a=p(u,1-offset-.414*sin(u*2.93));
      return [a[0],a[1],a[2]+.057];
    };
    for(let j=0;j<13;j++){
      const a=curve(j/14),b=curve((j+1)/14);
      const lip=([x,y,z])=>[x,y+.078,z-.026];
      m.face(a,b,lip(b),lip(a),bright);
    }
  }
}

function group(m,t,reverse) {
  m.frame(t*17.634,0,0,()=>{
    const s=-t,k=reverse?1:0;
    // The rear planes rise toward the arm holding the gathered cloth.
    for(let i=0;i<8;i++){
      const p=(j,v)=>{
        const u=j*.25-1,x=u*(2.226-.306*v);
        return [x,4.484+v*(9.266+.431*cos(3.16*u)+.613*s*u),
          15.391+.358*(1-v)+.119*cos(7.133*u+4*v)];
      };
      for(let a=0;a<2;a++)m.face(p(i,a/2),p(i+1,a/2),p(i+1,(a+1)/2),p(i,(a+1)/2),tint(patina,.84+.064*sin(i)));
    }
    drape(m,s,k);
    castPerson(m,s*.926,15.928,10.43+k*.36,4.969,s*.121,s,3,false,true,5);
    castPerson(m,-s*1.037,15.972,8.428,5.096+k*.103,-s*.167,s,k?6:t<0?0:4,true,true,4);
    castPerson(m,s*.197,16.074,6.817,5.182+k*.247,s*.135,s,k?0:t<0?2:5,false,true,3);
    const high=t<0||reverse;
    if(high)m.box(s*1.551,16.011,1.728,1.841,4.497,5.034,patina);
    castPerson(m,-s*1.597,16.343,4.524,5.339+k*.197,-s*.213,s,t<0?0:1,k===1,false,0);
    castPerson(m,s*.076,16.389,4.529,5.977-k*.284,s*.082,s,k?4:t<0?1:5,false,false,1);
    castPerson(m,s*1.667,16.188,high?5.011:4.541,5.119+k*.186,s*.123,s,k?4:2,true,false,2);
  });
}

function casts(m) {
  const start=m.data.length;
  for(const reverse of [false,true]){
    m.frame(0,0,reverse?PI:0,()=>{
      for(const t of signs){
        if(m.near){
          group(m,t,reverse);
          continue;
        }
        // Even the distant relief is metal. Keep the same raised hands
        // and triangular drapery outline as the six figures at the pier.
        const p=(u,h,d=0)=>[t*(17.634-u),h,15.673+d];
        m.face(p(-2.488,4.46),p(2.462,4.46),p(2.141,16.183),p(-2.425,13.776),patina);
        m.tri(p(-2.425,13.776),p(2.141,16.183),p(2.37,18.14),bronze);
        for(const [u,y] of [[.93,15.4],[-1.04,13.6],[.2,12.12],[-1.6,9.85],[.08,10.43],[1.67,10.16]]){
          m.tri(p(u-.71,y-3.2,.68),p(u+.62,y-3.2,.53),p(u+.08,y-.14,.42),bronze);
          m.face(p(u-.34,y-.86,.46),p(u+.36,y-.82,.39),p(u+.3,y,.37),p(u-.23,y,.41),bright);
        }
      }
    });
  }
  burnish(m,start);
}
