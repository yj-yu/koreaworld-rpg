// Three heritage stops in the eastern courts of Pohyon Temple. The original
// site supplies the continuous terrain, forest clearings and map exclusions.
// Eaves use mapped footprints. Wall thicknesses, rear elevations, planting
// and the exact positions of the two relocated works are reconstructions.
import { DEG, PI, TAU, abs, cos, max, min, mix, round, sin, TEX, tint } from './model-kit.mjs';

const timber=0x802f25, pillar=0x943e30, lacquer=0x542b22, pine=0x315950, celadon=0x5a7961;
const stone=0xbfb5a1, ash=0x9c9488, white=0xece5db, tile=0x5a5c61, ink=0x383941;
const both=[-1,1],up=([x,y,z],h)=>[x,y+h,z];
const at=(m,x,z,angle,fn)=>m.frame(x,z,angle*DEG,fn);
function patch(x,y,w,h) {
  const p=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const longBoard=patch(4,4,177,28),gateBoard=patch(186,4,66,28),title=patch(4,37,108,46);
const beam=patch(117,37,135,24),flower=patch(117,65,135,21),rafter=patch(4,89,128,26);
const tiles=patch(137,90,115,25),rubble=patch(4,120,125,66),lattice=patch(134,120,43,66);
const stele=patch(182,120,31,98),sign=patch(218,120,34,98),carving=patch(134,191,43,61);
const diamond=patch(182,223,70,29),stamps=patch(4,218,125/3,34);
function panel(m,x,z,width,y,t,uv,color=0xffffff,lean=0) {
  const a=x-width*.5,b=x+width*.5;
  m.face([a,y,z],[b,y,z],[b,t,z+lean],[a,t,z+lean],color,TEX.dorm,uv);
}
function plaque(m,z,y,w,h,uv,c) {
  m.box(0,z,w+.08,.11,y-.04,y+h+.04,c);
  panel(m,0,z+.08,w,y,y+h,uv,0xffffff,.068);
  if(m.near)for(const s of both){
    const x=s*w*.5;
    m.face([x,y,z],[x,y,z+.08],[x,y+h,z+.148],[x,y+h,z],c);
  }
}
function pave(m,x,z,w,d,top,c,base=-.42) {
  m.box(x,z,w,d,base,top,tint(c,.82),0,1,1,c);
  m.tread(x,z,w,d,top);
}
// Continue the two mapped footways over the thin court surfaces.
function walk(m,poly,y) {
  if(!m.near)return;
  const normals=poly.slice(1).map(([x,z],i)=>{
    const dx=x-poly[i][0],dz=z-poly[i][1],d=Math.hypot(dx,dz);
    return [-dz/d,dx/d];
  });
  const edge=poly.map(([x,z],i)=>{
    const a=normals[max(0,i-1)],b=normals[min(i,normals.length-1)];
    const f=1.05/(1+a[0]*b[0]+a[1]*b[1]);
    return both.map(s=>[x+s*f*(a[0]+b[0]),y,z+s*f*(a[1]+b[1])]);
  });
  for(let i=1;i<poly.length;i++)m.face(edge[i-1][0],edge[i][0],edge[i][1],edge[i-1][1],0xbcb6a4);
}
function lane(m,x,z,w,d,y,c) {
  if(!m.near)return;
  m.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c);
}

// Each ridge ends over an upright plank gable. A partial hip joins its
// foot to the lower eave. The shrine proper instead has full gable ends.
function canopy(m,width,depth,y,h,hip=true) {
  const W=width/2,D=depth/2,F=.51,inset=hip?min(W*.51,D*.52):0;
  const knots=m.near?[0,.24,F,.77,1]:[0,F,1];
  const k=knots.indexOf(F),n=m.near?max(4,round(width/3.15)*2):4;
  const lift=min(.54,h*.26),rise=t=>y+h*t*(.54+.46*t),tip=t=>lift*(1-.61*t);
  const half=t=>W-inset*min(1,t/F);
  const front=(s,t)=>[s*half(t),rise(t)+tip(t)*s**4,D*(1-t)];
  const side=(s,t)=>[s*D*(1-t),rise(t)+tip(t)*(t/F+(1-t/F)*s**4),half(t)];
  const top=(a,b,c,d)=>m.near?m.face(a,b,c,d,0xe2e6ea,TEX.dorm,tiles):m.face(a,b,c,d,tile);
  function slope(p,N,last) {
    for(let i=0;i<N;i++){
      const s=i*2/N-1,r=(i+1)*2/N-1,a=p(s,0),b=p(r,0);
      for(let j=1;j<=last;j++){
        const l=p(s,knots[j-1]),r0=p(r,knots[j-1]),u=p(r,knots[j]),v=p(s,knots[j]);
        top(l,r0,u,v);
        if(!m.near)continue;
        // Rounded cover tiles also give the silhouette a scalloped edge.
        // Interpolate within the roof facets so no rib floats at the hips.
        for(let q=1;q<=7;q+=2){
          const f=q/8,g=.022;
          const b0=mix(l,r0,f-g),b1=mix(l,r0,f+g),b2=up(mix(l,r0,f),.046);
          const t0=mix(v,u,f-g),t1=mix(v,u,f+g),t2=up(mix(v,u,f),.046);
          m.face(b0,b2,t2,t0,0x928f88);
          m.face(b2,b1,t1,t2,0x656368);
          if(j===1)m.tri(b0,b1,b2,ink);
        }
      }
      m.face(up(a,-.145),up(b,-.145),b,a,ink);
      if(!m.near)continue;
      const A=up(a,-.354),B=up(b,-.354);
      m.face(A,B,up(b,-.145),up(a,-.145),0xffffff,TEX.dorm,rafter);
      const inner=([x,,z])=>[x*.61,y-.56,z*.61],C=inner(b),E=inner(a);
      m.face(E,C,B,A,0xa69170);
      for(let q=0;q<8;q++){
        const f=q/8;
        m.face(up(mix(E,C,f),-.032),up(mix(E,C,f+.047),-.032),
          up(mix(A,B,f+.047),-.018),up(mix(A,B,f),-.018),pine);
      }
    }
  }
  for(const dir of [0,180])at(m,0,0,dir,()=>{
    slope(front,n,knots.length-1);
    if(hip)at(m,0,0,90,()=>slope(side,4,k));
    if(!dir)for(let i=0;i<n;i++){
      const a=front(i*2/n-1,1),b=front((i+1)*2/n-1,1);
      m.beam(up(a,.063),up(b,.063),.222,ink);
      if(m.near)m.beam(up(a,.16),up(b,.16),.086,0x8d8b82);
    }
    if(!m.near)return;
    for(const s of both){
      for(let j=1;j<knots.length;j++){
        const a=front(s,knots[j-1]),b=front(s,knots[j]);
        m.beam(up(a,.054),up(b,.054),.18,ink);
        m.beam(up(a,.155),up(b,.155),.069,0xa89d86);
      }
      const P=front(s,0),[x,v,z]=P;
      m.beam([x*.53,y-.6,z*.51],up(P,-.22),.229,timber);
      m.disc(x,z,.111,v-.148,v+.16,ink,7);
      m.disc(x,z,.082,v+.145,v+.217,ash,6);
    }
    const [x,v]=front(1,1);
    m.box(x,0,.17,.28,v+.028,v+.333,ink);
    m.beam([x-.21,v+.166,0],[x+.064,v+.322,0],.097,ash);
  });
  for(const dir of [-90,90])at(m,0,0,dir,()=>{
    const z=half(1),start=hip?k:0,base=hip?rise(F)+tip(F)-.17:y-.51;
    const xy=(s,v)=>[s*D*(1-v),rise(v)+tip(v),z];
    for(const s of both)for(let j=start+1;j<knots.length;j++){
      const a=xy(s,knots[j-1]),b=xy(s,knots[j]);
      m.face([a[0],base,z],[b[0],base,z],b,a,0x88432c);
      if(m.near)m.beam(up(a,-.095),up(b,-.095),.19,ink);
    }
    const span=D*(1-knots[start]);
    m.box(0,z,2*span,.155,base-.067,base+.071,hip?timber:lacquer);
    if(m.near)for(let i=-6;i<=6;i++){
      const x=span*i/7,t=1-abs(x)/D;
      m.box(x,z+.035,.067,.066,base,rise(t)+tip(t)-.034,i%2?0x9c5439:0x76392b);
    }
  });
  m.box(0,0,width*.66,depth*.66,y-.626,y-.505,0x62472f);
}

function bracket(m,x,z,y,scale=1) {
  // Painted block, successive projecting arms and split scrolls.
  if(!m.near)return;
  const p=scale;
  m.box(x,z+.044*p,.415*p,.395*p,y-.085,y+.158,celadon);
  m.box(x,z+.204*p,.205*p,.65*p,y+.128,y+.292,timber);
  m.box(x,z+.291*p,.696*p,.229*p,y+.251,y+.378,pine);
  m.box(x,z+.408*p,.272*p,.732*p,y+.352,y+.514,0xa17b53);
  panel(m,x,z+.796*p,.255*p,y+.341,y+.525,patch(117,65,17,21));
  for(const side of both){
    const a=[x+side*.095*p,y+.193,z+.533*p],b=[x+side*.32*p,y+.42,z+.648*p];
    m.beam(a,b,.092,pillar);
  }
}
function col(m,x,z,r,b,t) {
  if(m.near){
    m.ring(x,z,r*1.04,r*1.04,b,r*.95,r*.95,t,pillar,12,null);
    m.disc(x,z,r*1.11,t-.191,t+.023,pine,10);
    m.disc(x,z,r*1.16,t-.095,t-.034,0xc69e66,10);
  }else m.box(x,z,r*2,r*2,b,t,pillar);
}
function lintel(m,x,z,w,y,c=celadon) {
  m.box(x,z,w,.29,y,y+.482,c);
  if(m.near){
    panel(m,x,z+.166,w,y,y+.26,beam);
    panel(m,x,z+.169,w,y+.26,y+.482,flower);
    at(m,x,z,180,()=>{
      panel(m,0,.169,w,y,y+.278,beam);
      panel(m,0,.169,w,y+.278,y+.482,flower);
    });
  }
}
function wall(m,a,b,h) {
  const dx=b[0]-a[0],dz=b[1]-a[1],w=Math.hypot(dx,dz);
  m.frame((a[0]+b[0])*.5,(a[1]+b[1])*.5,Math.atan2(dz,dx),()=>{
    m.box(0,0,w,.47,-.25,h,ash);
    m.rect(0,0,w,.57,h+.206);
    if(!m.near)return;
    const n=max(1,round(w/1.796));
    for(const d of [0,180])at(m,0,0,d,()=>{
      for(let i=0;i<n;i++){
        const x=w*((i+.5)/n-.5),l=x-w*.5/n,r=x+w*.5/n;
        panel(m,x,.251,w/n,-.017,h,rubble);
        m.face([l,h,.352],[r,h,.352],[r,h+.166,0],[l,h+.166,0],0xdcdde0,TEX.dorm,tiles);
      }
    });
    m.box(0,0,w+.035,.677,h-.097,h,ink);
    m.box(0,0,w,.135,h+.11,h+.203,tile);
  });
}

function bush(m,x,z,r,h,c) {
  m.ring(x,z,r*.61,r*.52,-.142,r,r*.89,h*.54,tint(c,.77),8,null);
  m.ring(x,z,r,r*.89,h*.54,r*.55,r*.53,h,c,8,tint(c,1.09));
  if(h>.25)m.rect(x,z,r*1.78,r*1.56,h+.16);
}
function tree(m,x,z,h,w,c) {
  const r=min(h*.035,.411),bark=0x55483a;
  m.rect(x,z,r*2.06,r*2.06,h*.76);
  m.ring(x,z,r*1.12,r*1.12,-.27,r*.57,r*.57,h*.74,bark,8,null);
  const n=m.near?9:4;
  for(let i=0;i<n;i++){
    const a=2.4*i+.32,j=i/n,t=.54+j*.41,R=(.437-.226*j)*w;
    const dx=cos(a)*R*.763,dz=sin(a)*R*.764,q=h*t;
    if(m.near)m.beam([x,q-h*.204,z],[x+dx,q,z+dz],max(.081,r*(.58-.3*j)),bark,5);
    const color=tint(c,.913+(i%4)*.061);
    m.ring(x+dx,z+dz,R*.38,R*.43,q-h*.117,R,R*.77,q,tint(color,.79),7,null,a);
    m.ring(x+dx,z+dz,R,R*.77,q,R*.512,R*.41,q+h*.119,color,7,tint(color,1.091),a);
  }
}

// Suchung Shrine. The visitor enters from the west. The gate and stele
// pavilion share that axis, while the three-bay hall faces the court.
function shrineHall(m) {
  pave(m,0,0,12.48,6.82,.34,stone,.04);
  pave(m,0,0,11.79,6.14,.499,0xd2c3a6,.29);
  pave(m,0,0,11.1,5.46,.658,0xd7c8ad,.424);
  for(let i=0;i<3;i++)pave(m,0,2.878+i*.344,2.21+i*.491,.298,.658-.159*i,i%2?stone:0xdbceb3,.151);
  m.box(0,-.41,10.09,3.982,.63,3.986,white);
  m.box(0,1.821,9.85,.532,.65,3.679,0x261d19);
  m.rect(0,0,10.27,4.963,4.01);
  const posts=[-4.954,-1.829,1.829,4.954];
  for(const dir of [0,180])at(m,0,0,dir,()=>{
    m.box(0,2.313,10.12,.28,.653,.824,timber);
    if(dir===180)m.box(0,2.208,10.08,.399,.752,3.512,white);
    for(let i=0;i<4;i++){
      const x=posts[i];
      m.box(x,2.271,.342,.397,.651,3.665,timber);
      bracket(m,x,2.33,3.483);
      if(!i)continue;
      const mid=(posts[i-1]+x)*.5,w=x-posts[i-1];
      lintel(m,mid,2.32,w,3.421);
      if(dir)continue;
      const l=i===2?3.061:1.627;
      for(const s of both)m.box(mid+s*(w+l)*.25,2.25,(w-l)*.5,.316,.759,3.438,white);
      m.box(mid,2.25,l,.327,2.988,3.472,white);
      m.box(mid,2.347,l+.135,.274,2.97,3.063,lacquer);
      const x1=mid+(i===2?-l/4:0),pan=i===2?l/2:l;
      m.box(x1,2.25,pan,.269,.803,2.977,lacquer);
      if(m.near){
        panel(m,x1,2.412,pan,.813,1.293,diamond);
        panel(m,x1,2.414,pan,1.293,2.966,lattice);
        m.box(x1,2.424,.079,.078,.829,2.968,lacquer);
        m.box(x1,2.426,pan,.086,2.064,2.157,lacquer);
        for(const s of both)m.box(mid+s*l*.5,2.412,.088,.154,.794,2.981,lacquer);
      }
      if(i===2){
        m.box(.763,1.688,1.51,.426,.797,2.978,0x241d1a);
        m.box(1.167,2.291,.733,.228,.805,2.96,0xeae3d6);
        if(m.near)m.disc(1.184,2.437,.045,1.858,1.932,ink,6);
      }
    }
  });
  for(const dir of [-90,90])at(m,0,0,dir,()=>{
    m.box(0,4.865,4.55,.355,.722,3.566,white);
    for(const y of [.719,1.936,3.376])m.box(0,5.047,4.479,.135,y,y+.169,timber);
    lintel(m,0,4.993,4.549,3.5,pine);
    m.box(0,5.135,4.922,.244,3.849,4.199,0x663427);
  });
  m.box(0,0,10.576,5.195,3.859,4.185,lacquer);
  plaque(m,2.982,3.231,2.469,.931,title,0xa77943);
  canopy(m,13.873,7.462,4.612,2.05,false);
}
function shrineGate(m) {
  pave(m,0,0,4.26,3.035,.241,0xd1c0a3,.039);
  for(const s of both){
    m.box(s*1.734,0,.259,2.548,.212,3.023,white);
    m.rect(s*1.59,0,.657,2.979,3.254);
    m.box(s*1.716,0,.313,2.526,1.323,1.463,timber);
    for(const q of both){
      const x=s*1.709,z=1.245*q;
      col(m,x,z,.213,.247,3.168);
      m.disc(x,z,.26,.172,.33,stone,8);
    }
    // Thick open leaves, clenched nails and black iron pull rings.
    m.frame(s*1.391,-.316,s*.064,()=>{
      m.box(0,0,.117,1.756,.307,2.742,0x743027);
      if(!m.near)return;
      for(let j=0;j<7;j++){
        const z=(j-3)*.239;
        m.box(-s*.059,z,.052,.195,.319,2.715,j%2?timber:0x753126);
        for(const y of [.688,2.42])m.box(-s*.091,z,.071,.065,y,y+.068,ink);
      }
      m.box(-s*.083,.573,.095,.131,1.269,1.468,ink);
      m.beam([-s*.116,1.443,.568],[-s*.182,1.318,.569],.047,ink);
      m.beam([-s*.182,1.318,.569],[-s*.112,1.223,.568],.047,ink);
    });
  }
  for(const dir of [0,180])at(m,0,0,dir,()=>{
    lintel(m,0,1.235,3.975,2.902);
    for(const s of both)bracket(m,s*1.714,1.251,2.924,.849);
  });
  m.box(0,0,4.292,3.511,3.324,3.667,0x694a36);
  m.box(0,0,3.715,.277,2.802,3.382,timber);
  if(m.near){
    lane(m,0,-1.219,2.534,.277,.267,ash);
    for(let i=-6;i<=6;i++)lane(m,i*.19,-1.215,.055,.201,.291,ink);
  }
  plaque(m,1.861,3.041,2.8,.424,longBoard,0x45271d);
  plaque(m,.24,2.456,1.409,.55,gateBoard,0x96633f);
  canopy(m,6.274,5.423,3.907,1.296);
}
function shrineTablet(m) {
  pave(m,0,0,6.48,4.517,.331,stone,.022);
  m.rect(0,0,5.515,3.556,3.887);
  m.box(0,0,2.143,1.224,.322,.558,ash);
  m.box(0,0,1.793,.841,.532,.746,0xafaca4);
  m.box(0,0,1.114,.356,.724,2.946,0x90887b);
  if(m.near)panel(m,0,.209,1.017,.782,2.893,stele,0xcfc8be);
  m.box(0,0,1.398,.592,2.888,3.011,ash);
  for(const s of both){
    m.beam([s*.786,3.118,0],[0,3.266,0],.294,0xb5ab9e);
    for(const q of both){
      const x=s*2.461,z=q*1.468;
      m.box(x,z,.568,.568,.32,1.817,stone);
      col(m,x,z,.227,1.776,3.505);
    }
  }
  for(const dir of [0,90,180,270])at(m,0,0,dir,()=>{
    const along=dir%180===0,z=along?1.469:2.462,w=along?4.932:2.938;
    if(dir)m.box(0,z,w,.152,.375,1.707,white);
    lintel(m,0,z,w+.245,2.71,pine);
    m.box(0,z,w+.29,.349,3.171,3.514,celadon);
    for(const y of [.369,1.636,2.171])m.box(0,z,w,.193,y,y+.123,timber);
    if(!m.near) return;
    const n=along?22:14;
    for(let j=1;j<n;j++){
      const x=(j/n-.5)*w;
      m.box(x,z,.066,.073,dir?1.701:.387,2.518,0x8c3925);
      m.ring(x,z,.052,.052,2.511,.017,.017,2.641,0xa64b34,4,null,PI/4);
    }
    for(let j=0;j<=4;j++)bracket(m,w*(j/4-.5),z,3.214,.881);
  });
  canopy(m,8.63,6.15,4.084,1.855);
}

export function suchung(m) {
  pave(m,1.622,10.89,22.684,29.539,.172,0xb7aa8c);
  pave(m,-16.436,16.019,15.465,8.356,.083,0xb5ac99);
  lane(m,-1.537,17.345,14.33,2.857,.191,0xc9ba9f);
  lane(m,.06,10.038,2.826,12.124,.191,0xc9ba9f);
  lane(m,1.112,20.176,3.24,3.461,.191,0xc9ba9f);
  const hinge=86.47*DEG;
  const line=x=>[-8+x*cos(hinge),17.39+x*sin(hinge)];
  const corner=[12.532,-3.635],end=[12.532,25.383];
  wall(m,line(-21.053),line(-1.791),1.326);
  wall(m,line(1.791),line(8.032),1.326);
  wall(m,line(-21.053),corner,1.393);
  wall(m,corner,end,1.392);
  wall(m,line(8.032),end,1.326);
  shrineHall(m);
  m.frame(-8,17.39,hinge,()=>shrineGate(m));
  at(m,6.02,20.86,86.65,()=>shrineTablet(m));
  at(m,-11.279,14.438,86.47,()=>{
    m.box(0,0,1.73,.528,.033,.496,0xc0b7a6);
    m.box(0,0,1.515,.202,.463,1.523,0xdbd4c5);
    if(m.near)panel(m,0,.133,1.434,.53,1.47,sign);
    m.rect(0,0,1.76,.57,1.56);
  });
  // Fall foliage outside the tiled fieldstone wall. Leave the opening
  // unobstructed from the western footpath all the way into the court.
  tree(m,-11.57,12.713,5.747,2.495,0x55723c);
  tree(m,-11.671,2.796,8.376,3.624,0x476041);
  tree(m,10.495,3.087,7.265,3.587,0x4a663e);
  tree(m,9.28,-2.214,8.272,4.891,0x9a743c);
  tree(m,-5.801,23.516,7.188,3.638,0x496643);
  for(const [x,z,r,h] of [[-10.65,9.26,.93,.813],[-10.83,22.03,.945,.799],
    [9.658,14.117,1.23,1.149],[8.257,12.494,.98,.927],[-5.833,6.694,1.272,1.12]])
    bush(m,x,z,r,h,0x53643d);
}

// Six panels on the long shaft. The drawings suggest fine incisions and a
// horizontal joint, without attempting to transcribe the 2,388 characters.
function hexStone(m,r,y,r2,t,c,engraved=false) {
  for(let i=0;i<6;i++)at(m,0,0,60*i,()=>{
    const z=r*cos(PI/6),u=r2*cos(PI/6);
    const p=[-r*.5,y,z],q=[r*.5,y,z],a=[r2*.5,t,u],b=[-r2*.5,t,u];
    if(engraved&&m.near)m.face(p,q,a,b,c,TEX.dorm,carving);
    else m.face(p,q,a,b,c);
  });
}
function petal(m,x,z,w,y,z2,t,depth,c) {
  const rim=y+(t-y)*.271,u=z+(z2-z)*.256;
  const a=[x-w*.5,y,z],b=[x+w*.5,y,z],l=[x-w*.46,rim,u+.041],r=[x+w*.46,rim,u+.041];
  const top=[x,t,z2],crease=[x,(rim+t)*.5,(u+z2)*.5+depth];
  m.face(a,b,r,l,tint(c,.876));
  m.tri(l,r,crease,c);
  m.tri(l,crease,top,tint(c,.932));
  m.tri(r,top,crease,tint(c,1.083));
}
function lowerLotus(m,x,c) {
  // Broad downward petal spanning the bevel and the flat face below it.
  const a=[x,.947,.688],b=[x,.863,.98],mid=[x,.742,1.124],tip=[x,.587,1.014];
  for(const s of both){
    const u=[x+s*.155,.864,.908],v=[x+s*.171,.76,1.009],w=[x+s*.132,.661,1.015];
    m.tri(a,u,b,tint(c,1.09));
    const p=[x,.806,1.087],q=[x+s*.162,.805,1.009];
    m.face(b,u,q,p,s>0?c:tint(c,.91));
    m.face(p,q,v,mid,s>0?c:tint(c,.91));
    m.tri(mid,v,w,tint(c,.863));
    m.tri(mid,w,tip,tint(c,.963));
  }
}
function lion(m) {
  // One seated lion on each face of the middle stone.
  const body=0xa39684,mane=0x928674,light=0xc3b8a1;
  m.ring(.045,.394,.113,.064,1.014,.092,.061,1.212,body,7,stone);
  m.ring(-.064,.412,.093,.068,1.113,.103,.074,1.262,mane,8,light);
  m.ring(-.064,.456,.059,.055,1.136,.074,.058,1.229,stone,7,light);
  m.box(-.066,.514,.089,.049,1.164,1.207,body);
  for(const s of both){
    m.box(-.064+s*.061,.446,.059,.056,1.218,1.282,light);
    m.box(-.064+s*.039,.483,.029,.041,1.197,1.229,0x665d50);
    m.beam([-.032+s*.071,1.149,.435],[-.029+s*.084,1.039,.475],.054,body);
    m.box(-.034+s*.084,.475,.082,.076,.994,1.046,light);
  }
  m.beam([.127,1.075,.415],[.182,1.135,.398],.043,mane);
  m.beam([.182,1.135,.398],[.134,1.242,.413],.041,light);
}
function stoneRoof(m,y,r,lift) {
  // Each stone is carried on a short collar. Raised corners and a lower
  // midpoint on every side break the otherwise straight edge.
  const p=(i,r,h,k)=>{
    const a=i*PI/4,s=i%2?1.36:1;
    return [cos(a)*r*s,h+(i%2?k:0),sin(a)*r*s];
  };
  const tiers=[[.536,-.12,0],[.664,-.022,.021],[1,.038,lift],[1,.128,lift],
    [.618,.25,.027],[.471,.266,.012]];
  for(let i=0;i<8;i++){
    const knot=(i,j)=>p(i,r*tiers[j][0],y+tiers[j][1],tiers[j][2]);
    for(let j=1;j<tiers.length;j++)
      m.face(knot(i,j-1),knot(i+1,j-1),knot(i+1,j),knot(i,j),[0,0x857f74,0x746d62,0xb4ac9e,0xa0988a,0xb9ae99][j]);
    if(i%2&&m.near)m.beam(knot(i,4),up(knot(i,3),.019),.054,stone);
  }
}
function fretRail(m,r,n,y,high) {
  const z=r*cos(PI/n),w=2*r*sin(PI/n),color=0x743e3a;
  const border=[];
  for(let i=0;i<n;i++){
    const a=i*TAU/n+PI/n;
    border.push([r*cos(a),r*sin(a)]);
    m.frame(0,0,i*TAU/n,()=>{
      m.box(w*.5,z,.063,.068,y,high+.049,color);
      m.box(0,z,w,.051,high-.051,high,color);
      m.box(0,z,w,.052,y+.052,y+.094,color);
      if(!m.near)return;
      for(const s of both){
        const x=s*w*.265;
        m.box(x,z,.039,.05,y+.086,high-.025,color);
        m.box(x,z,w*.446,.044,y+.279,y+.329,color);
        m.box(x-s*w*.172,z,.041,.044,y+.306,high-.143,color);
        m.box(x-s*w*.099,z,w*.176,.042,high-.179,high-.14,color);
      }
    });
  }
  m.block(border,high+.062);
}
export function songdara(m) {
  pave(m,-2.681,1.951,14.655,22.865,.08,0x9c9b74);
  m.ring(0,0,4.007,3.8,-.15,4.007,3.8,.102,stone,28,0xbfb294);
  walk(m,[[-9.835,9.036],[-5.54,8.52],[4.578,8.911]],.106);
  lane(m,-1.461,5.753,2.36,4.147,.124,0xbfb294);
  if(m.near)for(let i=0;i<28;i++){
    const a=TAU*i/28,b=TAU*(i+1)/28;
    const p=t=>[4*cos(t),.117,3.789*sin(t)];
    if(i<8||i>11)m.beam(p(a),p(b),.067,ash);
  }
  fretRail(m,2.259,12,.083,.783);
  m.box(0,0,2.488,2.488,-.201,.299,0xa59b8c,TEX.stone,1.156,.5,0xb9b2a3);
  m.rect(0,0,2.48,2.48,6.31);
  hexStone(m,1.33,.299,1.33,.509,0xaca699);
  hexStone(m,1.33,.509,1.161,.539,stone);
  hexStone(m,1.161,.539,1.147,.81,0x928a7e);
  hexStone(m,1.147,.81,.766,.943,ash);
  hexStone(m,.766,.943,.566,.972,stone);
  hexStone(m,.566,.972,.462,1.011,0x908578);
  hexStone(m,.462,1.011,.462,1.282,0x807869);
  hexStone(m,.462,1.282,.555,1.333,ash);
  hexStone(m,.555,1.333,.674,1.667,0x928c82);
  hexStone(m,.674,1.667,.389,1.704,stone);
  if(m.near)for(let i=0;i<6;i++)at(m,0,0,60*i,()=>{
    for(const x of [-.37,0,.37])lowerLotus(m,x,x?0xb9b1a4:0xc5beb0);
    for(const x of [-.173,.173])petal(m,x,.486,.336,1.337,.612,1.679,.087,0xc8c0b2);
    lion(m);
  });
  const shaft=m.near?0xf2f2ef:0xd1cbc1;
  hexStone(m,.389,1.704,.388,3.082,shaft,true);
  hexStone(m,.388,3.082,.386,3.109,ash);
  hexStone(m,.386,3.109,.374,4.547,shaft,true);
  const flares=[.573,.49,.389];
  for(let i=0;i<3;i++){
    const r=flares[i],y=4.464+i*.478;
    stoneRoof(m,y,r,.14-i*.015);
    if(i<2){
      const w=r*.91;
      m.box(0,0,w,w,y+.229,y+.499,0xaea89f);
      if(m.near)m.box(0,0,w+.082,w+.082,y+.279,y+.342,0xc3baaa);
    }
  }
  // Pair of lotus finials. Present height is 6.23 m from the court.
  for(const [a,b,y,t,c] of [[.169,.237,5.639,5.774,0x968b7b],[.237,.158,5.774,5.895,stone],
    [.158,.185,5.895,6.045,0x908677],[.185,.104,6.045,6.219,0xa39886],[.104,.038,6.219,6.31,stone]])
    m.ring(0,0,a,a,y,b,b,t,c,10,t===6.31?stone:null);
  if(m.near)for(let i=0;i<10;i++)at(m,0,0,i*36,()=>{
    petal(m,0,.166,.143,5.69,.178,5.879,.072,0xb7ac98);
    petal(m,0,.144,.111,5.944,.113,6.214,.062,0xb9ae9f);
  });
  at(m,1.906,1.627,-13,()=>{
    m.box(0,0,.475,.263,.085,.257,stone);
    m.box(0,0,.347,.154,.216,1.052,white);
    if(m.near)panel(m,0,.098,.284,.29,1.017,carving);
    m.rect(0,0,.473,.271,1.053);
  });
  tree(m,-7.252,-5.265,9.821,4.291,0x3b5740);
  tree(m,-4.675,-6.826,8.053,3.318,0x9e7c41);
  bush(m,3.664,-5.996,1.014,.81,0x6b703e);
  bush(m,-5.341,2.41,.885,.687,0x65693b);
}

// Yujom bell. The 1.60 m bronze body and twin-dragon suspension preserve
// the published proportions. Motifs are small reliefs, not facsimiles.
const bronze=0x42473f,patina=0x4f5545,raised=0x756e53,rim=0x5e5a47;
function bellPanel(m) {
  const y=1.489,z=.594;
  const pt=(x,v,d=0)=>[x,y+v,z-v*.14+d];
  m.face(pt(-.15,0),pt(.15,0),pt(.15,.3),pt(-.15,.3),0x454738);
  for(const s of both)m.beam(pt(.15*s,0,.008),pt(.15*s,.3,.008),.027,rim);
  for(const u of [0,.3])m.beam(pt(-.15,u,.011),pt(.15,u,.011),.027,raised);
  for(let j=0;j<3;j++)for(let i=-1;i<=1;i++){
    const w=(j-1)*.089+.15,x=i*.091;
    const edge=k=>pt(x+.036*cos(TAU*k/7),w+.036*sin(TAU*k/7),.007);
    for(let k=0;k<7;k++)m.tri(edge(k),edge(k+1),pt(x,w,.049),k%2?raised:0x938967);
  }
}
function votive(m) {
  // A robed standing relief with a small lotus base and aureole.
  const p=(x,h,u=0)=>[x,1.478+h,.589-h*.146+u];
  for(let i=0;i<8;i++){
    const t=i*TAU/8,a=(i+1)*TAU/8;
    m.tri(p(.073*cos(t),.229+.068*sin(t)),p(.073*cos(a),.229+.068*sin(a)),p(0,.229,.026),rim);
  }
  m.face(p(-.08,.012),p(.08,.012),p(.04,.151),p(-.04,.151),0x7d7857);
  m.tri(p(-.052,.012,.012),p(.045,.012,.011),p(.005,.155,.044),0xa19367);
  for(const s of both){
    m.beam(p(s*.103,.018),p(0,.032,.022),.035,rim);
    m.beam(p(s*.054,.165,.029),p(s*.092,.089,.013),.029,raised);
  }
  m.beam(p(0,.103,.02),p(0,.193,.017),.083,0x908361,6);
  m.beam(p(0,.191,.038),p(0,.245,.038),.067,0xada072,6);
  m.beam(p(0,.232,.039),p(0,.306,.026),.043,rim);
}
function dragon(m,s) {
  const p=(x,h,z)=>[s*x,2.114+h,s*z];
  const coil=[[.107,-.039,-.141],[.19,.088,-.123],[.035,.216,-.102],
    [-.042,.357,-.085],[.036,.43,-.034],[.167,.389,.03],[.196,.242,.111],[.118,.153,.135]];
  for(let i=1;i<coil.length;i++)m.beam(p(...coil[i-1]),p(...coil[i]),i<4?.088:.106,patina,7);
  m.beam(p(.092,.19,.128),p(.08,.099,.219),.133,rim,7);
  m.beam(p(.08,.103,.201),p(.088,.104,.296),.088,patina,6);
  for(const q of both){
    m.beam(p(.086+q*.047,.197,.184),p(.094+q*.086,.291,.103),.041,raised);
    m.beam(p(.086+q*.061,.167,.214),p(.086+q*.068,.168,.239),.044,raised,5);
    m.beam(p(.078+q*.038,.117,.259),p(.057+q*.097,.118,.292),.031,raised);
  }
}
function bell(m) {
  const n=m.near?28:12;
  const form=[[.514,.641],[.578,.638],[.798,.625],[.916,.621],[1.267,.609],
    [1.423,.588],[1.78,.545],[1.836,.523],[1.956,.467],[2.057,.34],[2.114,.214]];
  const body=(i,j)=>{
    const a=TAU*i/n,[y,r]=form[j];return [cos(a)*r,y,sin(a)*r];
  };
  for(let j=1;j<form.length;j++)for(let i=0;i<n;i++){
    const a=body(i+1,j-1),b=body(i,j-1),c=body(i,j),d=body(i+1,j);
    if(m.near&&j===8){
      const n=i%4/4,uv=stamps.map(([u,v],k)=>[stamps[0][0]+(stamps[1][0]-stamps[0][0])*
        (n+((k===1||k===2)?.25:0)),v]);
      m.face(a,b,c,d,0xffffff,TEX.dorm,uv);
    }else if(m.near&&j===4){
      const uv=patch(4+(i%6)*125/6,234,125/6,17);
      m.face(a,b,c,d,0xcaccc5,TEX.dorm,uv);
    }else if(m.near&&j===2){
      const uv=patch(4+(i%6)*125/6,191,125/6,23);
      m.face(a,b,c,d,0xebe7d2,TEX.dorm,uv);
    }else m.face(a,b,c,d,tint(j>=8?patina:bronze,(i%5)*.018+.977));
  }
  m.disc(0,0,.216,2.077,2.114,bronze,n);
  m.ring(0,0,.638,.638,.514,.533,.533,.548,rim,n,null);
  m.ring(0,0,.533,.533,.548,.514,.514,1.056,0x292a27,n,null);
  m.disc(0,0,.512,1.052,1.108,0x201d19,n);
  if(!m.near)return m.ring(0,0,.186,.182,2.086,.091,.111,2.6,bronze,7);
  m.disc(0,0,.034,2.103,2.133,0x1c1a1b,7);
  for(const [y,r] of [[.53,.651],[.784,.637],[.854,.632],[1.276,.626],[1.346,.614],[1.409,.606],[1.966,.471]]){
    m.ring(0,0,r-.021,r-.021,y-.025,r,r,y,0x5e604e,n,null);
    m.ring(0,0,r,r,y,r-.021,r-.021,y+.021,0x817758,n,null);
  }
  for(let i=0;i<4;i++){
    at(m,0,0,i*90,()=>bellPanel(m));
    at(m,0,0,i*90+45,()=>votive(m));
  }
  for(let i=0;i<29;i++)m.frame(0,0,i*TAU/29,()=>{
    const a=[-.034,2.084,.305],b=[.034,2.084,.305],tip=[0,1.972,.476];
    const q=[0,2.052,.39];
    m.tri(a,b,q,rim);
    m.tri(a,q,tip,0x806f4b);
    m.tri(q,b,tip,0x6a654e);
  });
  for(const s of both)dragon(m,s);
}
function bellHouse(m) {
  pave(m,0,0,8.495,5.568,.251,0xc2bcaf,.032);
  m.rect(0,0,6.079,4.115,2.946);
  for(const dir of [0,90,180,270])at(m,0,0,dir,()=>{
    const along=dir%180===0,z=along?1.842:2.84,w=along?5.68:3.684;
    const gaps=along?[-2.84,-1.326,1.326,2.84]:[-1.842,0,1.842];
    for(let i=0;i<gaps.length;i++){
      const x=gaps[i];
      if(along||!x){
        col(m,x,z,.194,.244,2.698);
        m.disc(x,z,.228,.244,.316,stone,8);
      }
      bracket(m,x,z,2.552,.893);
      if(!i)continue;
      const mid=(gaps[i-1]+x)*.5;
      lintel(m,mid,z,x-gaps[i-1],2.364);
    }
    for(const y of [.274,.893])m.box(0,z,w,.109,y,y+.114,0x812d22);
    const n=along?32:20;
    if(m.near)for(let i=1;i<n;i++){
      const x=(i/n-.5)*w;
      if(gaps.some(t=>abs(t-x)<.159))continue;
      m.box(x,z,.059,.059,.304,1.262,timber);
      m.beam([x,1.257,z],[x,1.354,z],.037,0x633b2a);
    }
  });
  m.box(0,0,5.886,.276,2.842,3.133,celadon);
  m.box(0,0,.329,3.755,2.78,2.929,0x534332);
  for(const s of both){
    m.box(s*.197,0,.045,.076,2.483,2.958,ink);
    m.box(s*.211,0,.086,.158,2.738,2.945,0x343435);
  }
  m.box(0,0,.502,.076,2.487,2.547,ink);
  bell(m);
  canopy(m,9.702,7.063,3.531,1.751);
}
export function yujom(m) {
  pave(m,.667,1.652,22.26,22.412,.083,0xb4ac92);
  lane(m,-.182,.055,10.275,7.102,.105,0xbfb9a5);
  lane(m,-1.571,6.829,4.767,6.546,.105,0xbfb9a5);
  walk(m,[[6.85,-9.356],[8.14,1.32],[8.06,10.06],[8.046,12.779]],.126);
  walk(m,[[-5.611,11.842],[-5.3,11.78],[8.06,10.06]],.148);
  bellHouse(m);
  if(m.near){
    // Drain grating and the joints in the granite apron.
    lane(m,0,2.956,8.471,.211,.129,0x857c6b);
    for(let i=-18;i<=18;i++)lane(m,i*.224,2.944,.072,.162,.147,ink);
    for(let i=-5;i<=5;i++)for(const s of both)lane(m,i*.741,s*2.459,.028,.654,.271,0x948c7f);
    for(const s of both)for(let i=-3;i<=3;i++)lane(m,s*3.655,i*.701,1.151,.032,.271,0x978e7d);
  }
  tree(m,5.75,-.023,12.126,6.679,0x507448);
  tree(m,4.932,-6.053,9.563,4.955,0x3f6143);
  tree(m,-7.544,-5.62,8.115,4.411,0x38573f);
  for(let i=0;i<5;i++)bush(m,-6.083+.102*i,i*1.356-2.6,.744,.746-i*.056,0x476043);
  for(const s of both)bush(m,10.634,s*2.019,.986,.808,0x587139);
}
