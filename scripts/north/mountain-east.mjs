// The upper court at Sogwang and two open riverside pavilions in Kanggye.
// Dimensions are in local metres. Unseen elevations, the courtyards and
// painting are estimates based on the cited OSM ways, records and photos.
import { TAU, TEX, cos, sin, abs, max, mix, round, tint } from './model-kit.mjs';
import { templeCraft } from './temples.mjs';

const { at, roof, stair, panel, gardenPine, altar }=templeCraft;
const pair=[-1,1], cardinal=[0,90,180,270];
const cinnabar=0x9b3629, beam=0x833023, mahogany=0x713328, mulberry=0x5b281f;
const teal=0x247152, verdigris=0x316b58, dark=0x313c35, ochre=0xb77c43, gold=0xdaac60;
const ash=0xc2b3a0, umber=0xa2917d, stone=0xa89d89, roofTile=0x4b5052;
const up=(p,h)=>[p[0],p[1]+h,p[2]];
const irregular=t=>sin(.493+4.215*t+3.154*cos(.728*t));

function patch(x,y,w,h) {
  const p=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const paintedTie=patch(4,4,109,29),rose=patch(4,39,51,52),oak=patch(4,96,51,34);
const lattice=patch(61,39,52,92),lotus=patch(121,4,128,32);
const capital=patch(120,67,46,63),granite=patch(172,67,78,64),plaster=patch(181,209,70,42);

function tablet(m,index,x,z,y,w) {
  if(!m.near)return;
  const h=index===8?w*.893:w*.352;
  const uv=index===8?patch(180,138,72,65):patch(4+index%2*87,138+29*Math.floor(index/2),82,27);
  m.box(x,z,w+.134,.177,y-.053,y+h+.053,index===8?ochre:mahogany);
  panel(m,x,z+.121,w,y,y+h,uv);
  for(const s of pair)m.box(x+s*(w/2+.03),z+.094,.058,.071,y-.017,y+h+.027,gold);
}
function terrace(m,x,z,w,d,y,t,c) {
  m.box(x,z,w,d,y,t,stone,TEX.stone,1.185,.528,c);
  m.tread(x,z,w,d,t);
}
function rug(m,x,z,w,d,y,c,uv=granite) {
  const p=(a,b)=>[x+a*w/2,y,z+b*d/2];
  m.face(p(-1,1),p(1,1),p(1,-1),p(-1,-1),c,TEX.arch,uv);
}
function pavers(m,x,z,u,v,y,w,n) {
  if(!m.near)return;
  const length=Math.hypot(u-x,v-z)/n;
  m.frame(x,z,Math.atan2(x-u,v-z),()=>{
    for(let i=0;i<n;i++)for(const s of pair){
      const c=tint(0xbdaa93,.984+irregular(i+5*s)*.063);
      rug(m,s*w*.25,(i+.5)*length,w*.5-.032,length-.04,y,c);
    }
  });
}

// Horizontal bed joints, staggered joints and dark returns.
function masonry(m,x,z,w,y,t,n,rough=false) {
  const h=(t-y-.138)/n;
  m.box(x,z-.219,w,.428,y-.223,t-.134,0x70695c);
  m.box(x,z-.137,w+.103,.565,t-.143,t,ash);
  if(!m.near)return;
  for(let j=0;j<n;j++) {
    const count=max(1,round(w/(rough?.756:1.393))+(j%2)),fy=y+j*h;
    let a=x-w/2;
    for(let i=0;i<count;i++){
      const key=j*37+i,s=irregular(key+1);
      const b=i===count-1?x+w/2:x+w*((i+1)/count-.5)+.147*s;
      // Keep the entire stone in front of the stepped terrace, including
      // its recessed corners after the mesh is rounded to 2 cm.
      const d=z+.136+.034*irregular(key*1.753),shave=rough?.103:.036;
      const A=[a+shave,fy+.021,d],B=[b-.033,fy+.014,d-.028];
      const C=[b-shave,fy+h-.028,d+.026],D=[a+.035,fy+h-.017,d-.043*s];
      const color=tint(0xbab39f,.978+.162*irregular(key*4.678));
      if(rough){
        const p=[a+.014,fy+h*.444,d+.043],q=[b-.012,fy+h*.526,d+.055];
        const r=[(a+b)/2,fy+h*.58,d+.203],edge=[A,B,q,C,D,p];
        const inner=([u,v])=>[u,v,z-.028];
        for(let k=0;k<6;k++){
          const a=edge[k],b=edge[(k+1)%6];
          m.tri(a,b,r,tint(color,.94+.108*sin(k)));
          if(k!==0)m.face(a,inner(a),inner(b),b,tint(color,k===3?.976:.772));
        }
      } else {
        m.face(A,B,C,D,color,TEX.arch,granite);
        m.face(D,C,[b-.034,C[1]+.019,z-.027],[a+.024,D[1]+.017,z-.027],tint(color,.886));
        m.face(B,[b,B[1],z-.031],[b,C[1],z-.026],C,tint(color,.72));
        m.face(A,D,[a,D[1],z-.026],[a,A[1],z-.031],tint(color,.776));
      }
      a=b;
    }
  }
}

// A timber floor is divided into short plank fields by long ties.
function platform(m,w,d,t,cols,rows) {
  const half=w/2,deep=d/2;
  m.box(0,0,w,d,t-.244,t-.019,mahogany,0,1,1,0x72402c);
  m.tread(0,0,w,d,t);
  if(!m.near)return rug(m,0,0,w,d,t,0x986749,oak);
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const x=(i+.5)*w/cols-half,z=(j+.5)*d/rows-deep;
    for(let k=0;k<4;k++){
      const u=z+((k+.5)/4-.5)*d/rows;
      rug(m,x,u,w/cols-.101,d/rows/4-.035,t,tint(0xb8a190,1+.086*irregular(2*i+j+k*.61)),oak);
    }
  }
  for(let i=1;i<cols;i++)rug(m,(i/cols-.5)*w,0,.092,d,t,0xac8d72,oak);
  for(const s of pair) {
    m.box(0,s*(deep-.089),w,.176,t-.347,t+.018,beam);
    m.box(s*(half-.096),0,.176,d-.319,t-.338,t+.017,beam);
  }
}

function post(m,x,z,y,t,r,c,free=true) {
  if(free)m.rect(x,z,r*2.207,r*2.207,t);
  if(!m.near)return m.box(x,z,2*r,2*r,y,t,c);
  m.ring(x,z,r*1.214,r*1.214,y-.046,r*1.19,r*1.19,y+.102,stone,8);
  m.ring(x,z,r,r,y+.092,1.078*r,1.078*r,y+(t-y)*.333,c,10,null);
  m.ring(x,z,r*1.078,r*1.078,y+(t-y)*.333,r*.89,r*.89,t,c,10,null);
  m.box(x,z,r*2.359,r*2.359,t-.096,t+.107,mahogany);
}

function trims(m,x,z,r,y) {
  if(!m.near)return;
  m.ring(x,z,r,r,y-.413,r,r,y-.355,ochre,9,null);
  m.ring(x,z,r,r,y-.351,r,r,y-.203,teal,9,null);
  m.ring(x,z,r,r,y-.196,r,r,y-.131,0x324767,9,null);
}

// Gyejagak balustrades. Each short leg flares out to the top rail.
function rail(m,a,b,z,y,n,wood=beam) {
  const w=b-a,x=(a+b)/2;
  m.box(x,z,w,.147,y+.017,y+.141,wood);
  m.box(x,z+.083,w+.087,.154,y+.613,y+.711,wood);
  m.rect(x,z+.04,w+.038,.193,y+.746);
  if(!m.near)return;
  for(let i=0;i<=n;i++){
    const u=a+i*w/n;
    m.box(u,z,.112,.166,y+.104,y+.391,wood);
    m.beam([u,y+.331,z],[u,y+.587,z+.104],.141,wood);
    m.box(u,z+.084,.251,.199,y+.516,y+.638,wood);
    for(const s of pair)m.beam([u,y+.351,z+.024],[u+s*.156,y+.54,z+.099],.083,wood);
    if(i%3===0)m.box(u,z,.155,.164,y+.663,y+.816,mahogany);
  }
}

function leaves(m,x,z,y,h,w,d,c,seed) {
  const n=m.near?7:5;
  const point=(j,top)=>{
    const a=j*TAU/n+seed,k=(1+.183*irregular(j%n+seed))*(top?.719:1);
    return [x+w*(k*cos(a)+.152*top),y+h*((top?.733:.164)+.148*cos(3*a)),z+d*k*sin(a)];
  };
  const peak=[x-.096*w,y+h,z+.043*d],root=[x,y-.244*h,z-.057*d];
  for(let i=0;i<n;i++){
    const a=point(i,0),b=point(i+1,0),p=point(i,1),q=point(i+1,1);
    m.tri(root,a,b,tint(c,.762));
    m.face(a,b,q,p,tint(c,.958+.129*sin(i+seed)));
    m.tri(peak,p,q,tint(c,1.135));
  }
}
function woodline(m,x,z,y,angle,n,seed,autumn=false){
  at(m,x,z,angle,()=>{
    for(let i=0;i<n;i+=m.near?1:2){
      const t=i*1.326+seed,u=3.29*(i-(n-1)*.5),v=1.095*sin(t*1.178);
      const h=5.196+1.712*irregular(t),w=m.near?2.897:4.119;
      const c=tint(autumn?[0x86752d,0xb35c2b,0xb28132,0x986435][i%4]:0x355737,.988+.154*cos(i));
      const point=[u+.318,y+h,v+.277];
      m.beam([u,y-1.093,v],point,.324,mahogany,5);
      m.rect(u,v,.417,.423,y+h);
      leaves(m,u,v,y+h-.918,h*.697,w,w*.96,c,t);
      if(m.near){
        const e=up(point,-1.113),p=[u+1.868*sin(t),y+h+.342,v+1.822*cos(t)];
        m.beam(e,p,.154,0x6e4934);
        leaves(m,p[0],p[2],p[1]-.485,2.242,2.154,2.087,tint(c,1.153),13+t);
      }
    }
  });
}

// Low clusters break up the straight border between the cleared courtyards
// and the wooded slopes. Each stem runs below the surface at its root.
function thicket(m,x,z,y,w,seed) {
  if(!m.near)return;
  const n=max(4,round(w*1.453));
  for(let i=0;i<n;i++){
    const a=irregular(2.175*i+seed),b=irregular(7.313*i+seed);
    const u=x+w*((i+.5)/n-.5),v=z+.29*b,h=.694+.289*a;
    const t=[u+.228*a,y+.613*h,v+.173*b];
    m.beam([u,y-.641,v],t,.11,0x574437,5);
    const c=tint(i%4===1?0x828739:0x4d6839,1+.216*b);
    leaves(m,t[0],t[2],t[1]-.328*h,.784*h,.698,.604,c,seed+i);
    if(i%3===1)m.ring(u-.21,v+.381,.488,.352,y-.439,.274,.314,y+.242+.098*b,0x998f79,6);
  }
}

// Painted cross ties stand free of the ceiling, so both the underside and
// the front of each tie can be seen from the open platform.
function crossTie(m,x,z,w,y,h,depth,c) {
  m.box(x,z,w,depth,y,y+h,c);
  if(!m.near)return;
  const strips=max(1,round(w/3.797));
  for(const s of pair)at(m,x,z,s<0?180:0,()=>{
    for(let i=0;i<strips;i++){
      const u=w*((i+.5)/strips-.5);
      panel(m,u,depth/2+.031,w/strips-.093,y+.042,y+h-.042,paintedTie);
    }
  });
  for(const s of pair)m.box(x+s*(w*.5-.281),z,.138,depth+.08,y-.042,y+h+.047,teal);
}

function petalArm(m,x,z,y,length,c) {
  const p=[x,y,z-.065],q=[x,y-.139,z+length*.619],r=[x,y+.072,z+length];
  m.beam(p,q,.174,c);m.beam(q,r,.173,c);
  if(!m.near)return;
  m.beam(up(q,-.098),[x,y-.141,z+length+.069],.115,mahogany);
  m.beam(up(q,-.104),[x,y-.227,z+length*.392],.076,gold);
  panel(m,x,z+length+.063,.163,y-.031,y+.138,rose);
}

function openEaves(m,w,d,n,k,head,eave,small) {
  for(const a of cardinal)at(m,0,0,a,()=>{
    const W=a%180?d:w,D=a%180?w:d,N=a%180?k:n;
    const z=D/2,c=small?mahogany:teal;
    m.box(0,z,W+.385,.357,head-.094,head+.236,small?beam:verdigris);
    m.box(0,z+.435,W+1.204,.354,eave-.764,eave-.551,c);
    if(!m.near)return;
    for(let i=0;i<N;i++) {
      const u=W*((i+.5)/N-.5);
      panel(m,u,z+.203,W/N-.05,head-.047,head+.196,lotus);
      panel(m,u,z+.642,W/N,eave-.736,eave-.57,lotus);
      const count=small?3:5;
      for(let j=0;j<count;j++){
        const x=u+W/N*((j+.5)/count-.5);
        m.box(x,z+.075,.167,.398,head+.218,head+.471,small?beam:teal);
        m.box(x,z+.144,.284,.359,head+.424,head+.551,small?umber:cinnabar);
        if(!small)panel(m,x,z+.342,.265,head+.271,head+.523,rose);
      }
    }
    for(let i=0;i<=N;i++){
      const x=W*(i/N-.5);
      m.box(x,z,.348,.551,head+.179,eave-.568,small?mahogany:teal);
      petalArm(m,x,z+.135,head+.365,small?.62:.755,c);
      if(!small)petalArm(m,x,z+.182,head+.657,1.124,cinnabar);
      m.beam([x,head+.593,z+.227],[x,eave-.402,z+1.167],.19,c);
    }
  });
}

function cassette(m,w,d,n,k,y,c) {
  if(!m.near)return;
  const zCount=max(1,k);
  for(let i=0;i<n;i++)for(let j=0;j<zCount;j++){
    const x=w*((i+.5)/n-.5),z=d*((j+.5)/zCount-.5);
    rug(m,x,z,w/n-.083,d/zCount-.087,y,c,rose);
  }
  for(let i=0;i<=n;i++)m.box(w*(i/n-.5),0,.09,d+.106,y-.056,y+.072,teal);
  for(let j=0;j<=zCount;j++)m.box(0,d*(j/zCount-.5),w,.092,y-.063,y+.077,cinnabar);
}

// Long roof trusses, three levels of transverse ties and seven parallel
// purlins. Inpung's central beams have an approximately 62 x 72 cm section.
function rafters(m,w,d,eave,h,small) {
  if(!m.near)return;
  const y=eave-.648,length=w+.409;
  const row=j=>[0,y+.139+h*(1-abs(j)/3)*.788,j*d/6];
  for(let i=-3;i<=3;i++){
    const [,u,z]=row(i);
    m.beam([-length/2,u,z],[length/2,u,z],small?.193:.296,teal,8);
  }
  const n=small?14:32;
  for(let i=0;i<n;i++){
    const x=(i/(n-1)-.5)*w;
    for(const s of pair) {
      const [,a,z]=row(s*3),[,b]=row(0);
      m.beam([x,a-.047,z],[x,b+.024,.09*s],small?.079:.103,verdigris,5);
    }
  }
  const xs=small?[-w/6,w/6]:[-w*.3,-w*.1,w*.1,w*.3];
  for(const x of xs)at(m,x,0,90,()=>{
    const b=eave-(small?.928:1.225);
    crossTie(m,0,0,d+.108,b,small?.396:.72,small?.323:.62,small?mahogany:beam);
    for(const s of pair){
      const q=s*d*.224;
      m.box(q,0,.286,.318,b+.327,y+.894,teal);
      m.beam([q,b+.509,0],[s*.292,y+1.115,0],.179,cinnabar);
    }
    crossTie(m,0,0,d*.612,y+.558,.321,.34,teal);
    m.box(0,0,.265,.329,y+.765,y+h*.786,beam);
    m.box(0,0,d*.222,.29,y+h*.627,y+h*.627+.194,teal);
  });
  if(small)cassette(m,w*.74,d*.561,8,3,eave+.358,0xc2b499);
}


// Two short flights rise to the open east side, each directly below its
// own plaque. Strings project past the copper-capped tread nosings.
function plankStair(m,x,z,w,y,t,n) {
  const d=.318;
  if(!m.near)return stair(m,x,z,w,y,t,n,d);
  for(let j=0;j<n;j++){
    const u=z+(j+.5)*d,b=t-(t-y)*j/n;
    m.box(x,u,w,d,b-.11,b,beam,0,1,1,0x9c5743);
    m.tread(x,u,w,d,b);
    m.box(x,u+d*.5,w,.05,b-.061,b+.019,0xb98962);
  }
  for(const s of pair){
    const u=x+s*(w*.5+.068);
    m.beam([u,y+.142,z+n*d+.03],[u,t+.133,z-.061],.211,cinnabar);
    m.rect(u,z+n*d*.5,.184,n*d,t+.144);
  }
}

function westernSubstructure(m,w,d,t) {
  // Six columns in each of four rows. The substructure is low on the
  // landward side and fully exposed above the river-facing stone curtain.
  for(let i=0;i<6;i++){
    const x=w*(i/5-.5);
    for(let j=0;j<4;j++){
      const z=d*(j/3-.5),r=i===0||i===5?.321:.286;
      const base=[.101,.375,1.477,2.259][j];
      m.disc(x,z,r*1.351,base-1.17,base+.172,stone,m.near?8:5);
      post(m,x,z,base+.151,t-.368,r,cinnabar,false);
      if(m.near)m.box(x,z,.721,.705,t-.593,t-.361,beam);
    }
    m.box(x,0,.283,d+.476,t-.485,t-.223,mahogany);
  }
  for(let j=0;j<4;j++)m.box(0,d*(j/3-.5),w+.511,.272,t-.452,t-.185,mahogany);
}

function inpungCourt(m) {
  const y=4.14;
  terrace(m,-2.158,12.257,33.546,14.94,-.913,y,0xb4a386);
  terrace(m,-14.446,1.813,5.922,6.012,-.614,y,0xaa9b79);
  at(m,-14.388,-1.143,180,()=>{
    stair(m,0,0,2.194,.182,y,22,.456);
    for(const s of pair){
      const x=s*1.238;
      m.beam([x,y+.766,0],[x,.936,10.035],.108,mahogany);
      if(m.near)for(let j=0;j<=7;j++){
        const z=j*10.03/7,h=y-(y-.182)*j/7;
        m.box(x,z,.114,.132,h-.351,h+.845,0x6e5642);
      }
      m.rect(x,5.012,.138,10.027,y+.79);
    }
  });
  terrace(m,-2.314,-13.503,34.118,4.724,-.943,.182,0x9b8a70);
  at(m,0,-5.138,180,()=>masonry(m,0,0,22.223,.012,.401,1));
  pavers(m,-14.384,1.632,-14.384,18.609,y+.033,2.421,14);
  for(const s of pair)pavers(m,s*3.75,6.415,s*3.75,13.939,y+.029,2.118,8);
  at(m,-11.526,1.892,90,()=>rail(m,-2.863,2.754,0,y,8,mahogany));
  for(const s of pair){
    at(m,s*10.538,4.923,0,()=>rail(m,-.846,.846,0,y,3));
  }
  at(m,12.622,4.884,0,()=>rail(m,-1.142,1.92,0,y,5));
  // The river road and the junction east of the pointed bluff stay clear.
  woodline(m,-27.25,10.814,3.1,-8,4,91);
  woodline(m,15.874,25.89,4,87,5,13,true);
  woodline(m,-22.173,-5.496,.183,84,5,6);
  elm(m,-15.969,-19.264,0,13.246,61);
  elm(m,10.691,-18.937,0,11.374,94);
  gardenPine(m,-16.728,15.284,y,7.977,73);
  gardenPine(m,12.879,8.723,y,7.459,19);
  gardenPine(m,13.447,-10.768,.031,8.595,31);
  for(const s of pair) {
    thicket(m,s*10.991,18.914,y,5.412,3*s);
    thicket(m,s*8.681,-7.965,.075,5.164,s*28);
  }
  thicket(m,-15.786,14.953,y,2.217,52);
  thicket(m,12.283,8.416,y,2.994,17);
}

export function inpung(m) {
  // NRICH no. 6215 and AKS E0047118. The three side intervals also agree
  // with the 24 lower posts and the interior photos from February 2026.
  const w=18.75,d=8.9,floor=4.918,head=floor+2.7,eave=head+1.631;
  inpungCourt(m);
  westernSubstructure(m,w,d,floor);
  platform(m,w+.807,d+.684,floor,10,6);
  for(let i=0;i<6;i++)for(const s of pair){
    if(s>0&&i===3)continue;
    const corner=!i||i===5;
    const x=(i/5-.5)*w,z=s*d/2,t=head+(corner?.07:0),r=corner?.299:.251;
    post(m,x,z,floor,t,r,cinnabar);
    trims(m,x,z,r,t);
  }
  for(const x of pair)for(const z of pair){
    post(m,x*w/2,z*d/6,floor,head,.238,cinnabar);
    trims(m,x*w/2,z*d/6,.241,head);
  }
  for(const a of cardinal)at(m,0,0,a,()=>{
    const w=a%180?9.495:19.423,z=a%180?9.672:4.689;
    if(a)return rail(m,-w/2,w/2,z,floor,round(w/.776));
    rail(m,-w*.5,-4.943,z,floor,6);
    rail(m,-2.555,2.555,z,floor,7);
    rail(m,4.943,w*.5,z,floor,6);
  });
  for(const s of pair){
    plankStair(m,s*3.75,4.792,2.082,4.14,floor,4);
    tablet(m,s<0?5:4,s*3.75,d/2+1.398,head+.092,2.668);
  }
  openEaves(m,w,d,5,3,head,eave,false);
  rafters(m,w,d,eave,3.146,false);
  roof(m,22.917,13.724,eave,3.146,{color:roofTile,fine:true});
}

// The tree in the foreground of the Kanggye fortress photograph leans out
// over the rock terrace. Its two main forks curve back above the pavilion.
function elm(m,x,z,y,h,seed,lift=0) {
  const bark=0x4f4333;
  const p=(u,v,w)=>[x+u*h,y+v*h,z+w*h];
  const trunk=[p(0,-.149,0),p(.063,.232,-.006),p(.059,.349,.037),
    p(-.022,.502,.034),p(-.087,.713,.012),p(-.036,.9,.087)];
  m.rect(x+.147,z,.706,.686,y+h*.426);
  for(let i=0;i<5;i++)m.beam(trunk[i],trunk[i+1],(.067-i*.011)*h,bark,7);
  const n=m.near?11:5;
  for(let i=0;i<n;i++){
    const a=i*2.412+seed,r=.343*(1-.467*i/n);
    const b=trunk[2+Math.floor(3*i/n)],t=p(r*cos(a),.571+.297*i/n+lift*(1-i/n),r*sin(a));
    const q=up(mix(b,t,.554),-.068*h);
    m.beam(b,q,h*.018,bark,5);
    m.beam(q,t,h*.012,bark);
    const c=tint(0x426034,1+.188*irregular(i+seed));
    leaves(m,t[0],t[2],t[1]-.069*h,.208*h,.211*h,.218*h,c,a);
  }
  if(m.near)for(let j=0;j<6;j++){
    const a=j*TAU/6;
    m.beam(p(.015,.034,.011),p(.132*cos(a),-.024,.095*sin(a)),.134,bark,5);
  }
}

function marker(m,x,z,y,angle) {
  at(m,x,z,angle,()=>{
    m.rect(0,0,1.09,.59,y+1.341);
    m.box(0,0,1.146,.582,y-.173,y+.192,stone);
    m.box(0,0,.931,.331,y+.173,y+1.297,0xb6ac9d);
    if(m.near){
      m.box(0,0,1.007,.396,y+1.26,y+1.363,ash);
      panel(m,0,.189,.679,y+.912,y+1.144,patch(91,225,82,27));
      for(let i=0;i<7;i++){
        const b=y+.351+i*.064;
        const w=.574+.095*sin(i*4);
        m.face([-w/2,b,.19],[w/2,b,.19],[w/2,b+.021,.19],[-w/2,b+.021,.19],0x965541);
      }
    }
  });
}

function fence(m,a,b,z,y,n) {
  const c=0x646960,w=b-a;
  m.rect((a+b)/2,z,w,.092,y+.944);
  m.beam([a,y+.871,z],[b,y+.871,z],.086,c);
  if(!m.near)return;
  m.beam([a,y+.125,z],[b,y+.125,z],.077,c);
  for(let i=0;i<=n;i++){
    const x=a+i*w/n;
    m.box(x,z,.093,.116,y-.088,y+.969,c);
    if(i===n)continue;
    m.beam([x,y+.148,z],[x+w/n,y+.849,z],.048,c);
    m.beam([x,y+.849,z],[x+w/n,y+.148,z],.048,c);
  }
}

function southernCurtain(m,y) {
  // Remnant stone curtain. The return stair follows the slope, independent
  // of the path running past the far end of the enclosing wall.
  // The end of the residential street is only 9 m from the centre of the
  // pavilion. The broad return of the wall starts below the road end.
  terrace(m,-2.658,-2.617,17.298,16.199,-2.384,y,0xaf9e82);
  terrace(m,6.765,1.589,1.548,7.787,-2.384,y,0xaf9e82);
  masonry(m,.162,5.507,14.427,-2.875,y,7,true);
  stair(m,-9.286,5.501,1.899,-4.584,y,24,.734);
  for(const s of pair) {
    const x=-9.286+s*1.049;
    m.rect(x,14.297,.121,17.635,y+.911);
    m.beam([x,y+.841,5.525],[x,-3.742,23.044],.094,0x666963);
    if(m.near)for(let i=0;i<=11;i++){
      const t=i/11,z=5.525+t*17.519,h=y-4.583*t;
      m.box(x,z,.089,.11,h-.237,h+.911,0x76756a);
    }
  }
  fence(m,-8.111,7.432,5.087,y,11);
  at(m,-11.158,1.988,90,()=>fence(m,-3.129,3.129,0,y,5));
  at(m,7.316,2.05,90,()=>fence(m,-3.063,3.063,0,y,5));
  marker(m,-5.856,-1.568,y,127.69);
  elm(m,-7.317,3.886,y,11.713,13,.172);
  elm(m,5.044,-5.445,y,10.887,57,.163);
  gardenPine(m,9.353,7.886,-1.74,8.853,39);
  elm(m,-17.614,1.422,-.124,11.237,79);
  elm(m,-16.411,15.182,-3.71,9.741,71);
  elm(m,10.881,14.163,-3.321,10.279,88);
  woodline(m,5.256,24.674,-4.61,5,5,44,true);
  thicket(m,-5.589,4.253,y,3.945,42);
  thicket(m,4.688,4.086,y,3.422,73);
  thicket(m,-8.628,-10.297,y,3.682,39);
  thicket(m,4.014,-9.861,y,3.756,72);
  thicket(m,-1.591,7.045,-1.502,8.841,87);
  thicket(m,5.386,7.556,-1.775,3.434,13);
  pavers(m,.088,-9.717,.031,-5.375,y+.037,1.824,5);
}

export function mangmi(m) {
  // NRICH gives the southern command post a 90 cm base and a single
  // eave. The smaller flower-shaped capitals suit the narrower post grid.
  const w=7.16,d=3.5,y=.176,base=y+.9,floor=base+.189;
  const head=floor+2.473,eave=head+1.314;
  southernCurtain(m,y);
  terrace(m,0,0,9.616,6.029,y-.124,base,0xc2ad93);
  for(const k of cardinal)at(m,0,0,k,()=>{
    const W=k%180?6.057:9.61,D=k%180?9.613:6.06;
    masonry(m,0,D/2,W,y,base,2,true);
    if(k===180)stair(m,0,D/2,1.777,y,base,5,.399);
  });
  platform(m,w+.637,d+.548,floor,6,3);
  for(const s of pair){
    for(let j=0;j<=3;j++)post(m,w*(j/3-.5),s*d/2,floor,head,.183,mahogany);
    post(m,s*w/2,0,floor,head,.183,mahogany);
    at(m,0,0,s*90,()=>rail(m,-1.914,1.914,3.716,floor,5,mahogany));
  }
  rail(m,-3.755,3.755,1.918,floor,10,mahogany);
  at(m,0,0,180,()=>{
    rail(m,-3.745,-.871,1.916,floor,4,mahogany);
    rail(m,.871,3.745,1.916,floor,4,mahogany);
    tablet(m,6,0,2.859,head+.117,1.545);
  });
  openEaves(m,w,d,3,2,head,eave,true);
  rafters(m,w,d,eave,1.998,true);
  roof(m,11.944,6.797,eave,1.998,{color:0x484a49});
  if(m.near)for(const angle of cardinal)at(m,0,0,angle,()=>{
    const end=angle%180,w=end?6.797:11.944,z=end?5.972:3.399,n=end?28:48;
    for(let i=0;i<n;i++){
      const u=(i+.5)*2/n-1,x=u*w*.5,y=eave-.223+.44*u**4;
      m.beam([x*.65,eave-.696,.65*z],[x,y,z+.046],.109,mahogany,5);
      m.beam([x,y,z+.044],[x,y,z+.101],.113,ash,5);
    }
    if(end){
      const t=eave+2.201;
      m.beam([0,t-.045,4.127],[0,t+.147,4.348],.193,dark,6);
      m.disc(0,4.331,.105,t+.068,t+.261,dark,7);
      m.disc(0,4.331,.071,t+.252,t+.326,ash,6);
    }
  });
}

// Hoji gate and the restored temple hall differ in the number of outward
// bracket steps. The uppermost tips follow the spring of the eave.
function steppedRoof(m,w,d,n,k,head,t,levels,gate=false){
  m.box(0,0,w+.352,d+.306,head+.062,t-.427,0x6a4030);
  m.box(0,0,w+.827,d+.877,t-.679,t+.163,verdigris);
  for(const a of cardinal)at(m,0,0,a,()=>{
    const end=a%180,W=end?d:w,D=end?w:d,N=end?k:n,z=D/2;
    if(gate&&end){
      m.box(0,z,W,.23,head-.124,t-.542,beam);
      return;
    }
    m.box(0,z,W+.353,.531,head-.102,head+.351,teal);
    const reach=.236+.264*levels;
    m.box(0,z+reach,W+reach*1.765,.453,t-.841,t-.537,verdigris);
    if(!m.near)return;
    for(let j=0;j<N;j++){
      const x=W*((j+.5)/N-.5);
      panel(m,x,z+.296,W/N-.026,head-.061,head+.284,lotus);
      panel(m,x,z+reach+.25,W/N,t-.82,t-.596,lotus);
    }
    const count=gate||a===0?N*3:N*2;
    const h=(t-head-.979)/levels;
    for(let i=0;i<=count;i++){
      const x=W*(i/count-.5),v=head+.327;
      for(let j=0;j<levels;j++){
        const b=v+j*h,r=z+.364+.264*j;
        const p=[x-.149,b,r],q=[x+.149,b,r],l=[x-.149,b,z-.154],u=[x+.149,b,z-.154];
        m.face(l,p,up(p,h),up(l,h),j%2?teal:beam);
        m.face(q,u,up(u,h),up(q,h),j%2?teal:beam);
        m.face(p,q,up(q,h),up(p,h),0xffebd8,TEX.arch,capital);
        m.face(l,u,q,p,dark);
        const L=.327+j*.051,y=b+.083;
        m.beam([x-L,y,r+.087],[x+L,y,r+.087],.096,j%2?teal:ochre);
        if(j===levels-1||!a){
          const s=[x,b+.132,r-.13],e=[x,b+.173,r+.294];
          m.beam(s,e,.108,teal);
          m.beam(e,[x,b+.236,r+.372],.089,cinnabar);
        }
      }
    }
  });
}

// Figures in the lateral chambers are intentionally stylised. Their
// crowns, armour, beards and hand-held emblems can be seen from the passage.
function guardian(m,x,z,t,side,i) {
  if(!m.near)return;
  at(m,x,z,side*90,()=>{
    const robes=[0x276253,0xb27632,0x384e69,0x903732][i],face=i%2?0x79412f:0x9a6040;
    m.box(0,-.511,1.981,.146,t,t+2.921,0x312820);
    m.box(0,0,1.675,1.115,t,t+.334,0x623927);
    panel(m,0,.593,1.555,t+.058,t+.302,lotus,0xceb78a);
    m.ring(0,0,.541,.374,t+.311,.352,.28,t+1.041,robes,8);
    m.ring(0,0,.343,.296,t+.958,.439,.34,t+1.723,robes,9,null);
    m.ring(0,0,.385,.318,t+1.015,.368,.33,t+1.139,gold,10);
    m.ring(0,.033,.233,.231,t+1.607,.291,.252,t+1.964,face,9,null);
    m.ring(0,.033,.291,.252,t+1.964,.233,.189,t+2.243,face,9);
    m.disc(0,.028,.312,t+2.123,t+2.233,gold,10);
    m.ring(0,.028,.319,.317,t+2.209,.146,.169,t+2.494,robes,9);
    m.disc(0,.028,.094,t+2.476,t+2.622,gold,8);
    for(const s of pair){
      m.beam([s*.162,t+1.119,.132],[s*.342,t+.953,.327],.317,robes,6);
      m.beam([s*.342,t+.953,.327],[s*.338,t+.459,.418],.204,mulberry,6);
      m.box(s*.333,.446,.214,.312,t+.341,t+.502,0x423129);
      m.disc(s*.283,.057,.093,t+2.091,t+2.381,ochre,6);
      m.beam([s*.191,t+1.971,.227],[s*.043,t+1.913,.282],.067,0x352822);
      m.box(s*.104,.274,.068,.056,t+1.878,t+1.924,gold);
      m.beam([s*.128,t+1.794,.241],[s*.036,t+1.451,.464],.142,0x3f2f23,6);
      const hand=[s*.457,t+1.367+s*.206,.48];
      m.beam([s*.34,t+1.624,0],[s*.599,t+1.339,.227],.285,robes,6);
      m.beam([s*.599,t+1.339,.227],hand,.218,ochre,6);
      m.disc(hand[0],hand[2],.115,hand[1]-.119,hand[1]+.113,face,7);
      panel(m,s*.194,.354,.288,t+1.232,t+1.547,rose);
    }
    m.beam([.451,t+.613,.553],[.471,t+2.409,.532],.072,ochre,6);
    if(i%2)m.ring(.471,.532,.107,.109,t+2.387,.039,.044,t+2.683,gold,6);
    else m.disc(.471,.532,.15,t+2.399,t+2.612,gold,8);
  });
}

function hoji(m,y) {
  const w=10.2,d=5.06,h=y+3.165,eave=h+1.716;
  terrace(m,0,0,15.236,8.849,1.293,y,0xb9ac96);
  masonry(m,0,4.419,15.243,1.47,y,2);
  stair(m,0,4.427,2.621,1.47,y,4,.407);
  for(const s of pair){
    const x=3.515*s;
    m.rect(x,0,3.573,d+.416,h+4.445);
    m.box(s*4.409,0,1.464,d-.193,y,h+.041,0xc39053);
    m.box(s*w/2,0,.139,d,y,h+.064,0xd49f67);
    post(m,s*w/2,0,y,h,.183,beam,false);
    for(const side of pair){
      const z=side*d/2;
      post(m,s*w/2,z,y,h,.227,cinnabar,false);
      post(m,s*1.971,z,y,h,.242,beam,false);
      guardian(m,s*2.809,side*1.217,y,s,(s+1)+(side+1)/2);
    }
    m.box(s*1.974,0,.231,d,y,y+.321,mahogany);
    m.box(s*1.974,0,.294,d,h-.269,h,teal);
    m.box(s*1.975,0,.196,.229,y,h,cinnabar);
    if(m.near)for(const side of pair) {
      m.box(s*2.153,side*1.215,.121,2.01,y+2.763,h,mahogany);
      for(let j=0;j<6;j++)m.box(s*2.201,side*(.402+.3*j),.083,.076,y+.235,y+.547,beam);
    }
  }
  for(const a of [0,180])at(m,0,0,a,()=>{
    for(const s of pair){
      const x=s*3.548;
      m.box(x,d/2,2.965,.217,y,h,0xc58c45);
      if(m.near)panel(m,x,d/2+.149,2.746,y+.164,h-.254,plaster);
      m.box(x,d/2,3.092,.311,y,y+.153,beam);
      m.box(x,d/2,3.042,.318,h-.241,h-.097,mahogany);
    }
    if(m.near)for(const s of pair) {
      const x=s*1.671;
      m.box(x,d/2,.214,.312,h-.479,h-.087,teal);
      m.beam([x,h-.297,d/2],[s*1.162,h-.046,d/2],.139,beam);
    }
  });
  m.rect(0,0,4.01,d+.391,eave+2.683,h-.102);
  steppedRoof(m,w,d,3,2,h,eave,2,true);
  cassette(m,3.765,d-.131,5,7,h+.018,0x8e764b);
  tablet(m,0,0,d/2+1.217,h+.057,1.889);
  roof(m,13.634,7.792,eave,2.533,{gable:true,color:roofTile,fine:true});
}

// The central bay opens a narrow view of the gilded altar, a hanging
// canopy and two white birds. The boundary remains at the entrance sill.
function sanctuary(m,z,y) {
  if(!m.near)return;
  m.box(0,z-1.872,3.584,.239,y,y+3.834,0x692e21);
  for(const s of pair)m.box(s*1.777,z-.936,.153,1.837,y,y+3.914,0x51231b);
  altar(m,0,z-.041,y+.251,3.589);
  panel(m,0,z-1.428,3.347,y+2.654,y+2.884,lotus);
  for(const s of pair){
    const x=s*1.017;
    panel(m,x,z-1.421,.984,y+1.323,y+2.421,rose,0xdb9f76);
    m.disc(x,z-.916,.209,y+1.035,y+1.373,0x7b4523,8);
    m.ring(x,z-.916,.326,.286,y+1.096,.22,.195,y+1.326,0xb08039,8);
    m.disc(x,z-.916,.347,y+1.349,y+1.526,gold,9);
    m.ring(x,z-.916,.313,.259,y+1.49,.139,.149,y+1.858,0xaa6d2e,9);
    for(const q of pair){
      const arm=[q*.227+x,y+1.606,z-.774];
      m.beam([x+q*.125,y+1.778,z-.896],arm,.146,gold,5);
      m.beam(arm,[x+.029*q,y+1.634,z-.678],.119,0xbf843d,5);
    }
    m.ring(x,z-.893,.091,.102,y+1.817,.135,.132,y+1.981,0xd8b367,8);
    m.ring(x,z-.893,.144,.133,y+1.941,.078,.068,y+2.136,0x6a3c24,7);
    m.disc(x,z-.893,.058,y+2.116,y+2.212,gold,7);
    m.box(x,z-.817,.928,.866,y+2.989,y+3.151,0x9f3525);
    panel(m,x,z-.351,.918,y+3.024,y+3.146,lotus);
    for(let j=0;j<6;j++){
      const v=x+(j-2.5)*.164;
      m.box(v,z-.436,.062,.072,y+2.822+.057*cos(j),y+3.041,0xbc773e);
    }
    const p=[x,y+2.596,z-.562];
    m.beam(p,[x,y+2.552,z-.138],.106,0xe1ddc6,5);
    for(const q of pair){
      const a=[x+q*.265,y+2.822,z-.602],b=[x+q*.447,y+2.719,z-.484];
      m.tri(p,a,b,0xe3ded1);
      m.tri(p,b,[x+q*.373,y+2.616,z-.163],0xbcb2a6);
    }
  }
}

function screen(m,x,z,w,y,t,open) {
  if(!m.near)return m.box(x,z,w,.147,y,t,open?0x3e2920:0x607879);
  const n=open?2:4,r=w/n;
  const leaf=(x,z)=>{
    m.box(x,z,r-.024,.138,y,t,cinnabar);
    panel(m,x,z+.094,r-.06,y+.032,t-.042,lattice);
    panel(m,x,z-.094,r-.084,y+.071,t-.09,lattice,0xb9aba6);
    m.box(x,z+.112,.094,.055,y+1.361,y+1.49,ochre);
  };
  if(open){
    for(const s of pair)at(m,x+s*w/2,z+.047,-s*81,()=>{
      leaf(-s*r/2,0);
      m.rect(-s*r/2,0,r,.162,t);
    });
  } else for(let j=0;j<n;j++)leaf(x+((j+.5)/n-.5)*w,z);
}

function daeung(m,h) {
  const w=18.6,d=11.1,floor=h+1.353,head=floor+3.834,eave=head+2.586;
  terrace(m,0,0,24.362,15.116,h-.181,floor,0xcab9a2);
  masonry(m,0,7.534,24.34,h,floor,3);
  stair(m,0,7.557,3.693,h,floor,7,.401);
  m.rect(0,0,w+.633,d+.638,eave+4.271);
  // The restored outer structure has five openings and a deep hip-and-gable roof.
  m.box(0,0,w+.32,d+.361,floor,floor+.165,beam);
  m.box(0,-1.099,w,8.848,floor+.134,head,0x7a3822);
  for(const s of pair){
    m.box(5.651*s,4.079,7.377,2.399,floor+.086,head+.039,mulberry);
    m.box(0,s*d/2,w+.261,.503,floor+.082,floor+.275,cinnabar);
    m.box(0,s*d/2,w+.345,.39,head-.329,head-.054,teal);
  }
  for(let j=0;j<=5;j++){
    const x=(j/5-.5)*w;
    for(const s of pair){
      post(m,x,s*d/2,floor,head+.031,.291,cinnabar,false);
      trims(m,x,s*d/2,.305,head);
    }
    if(j===5)break;
    const u=x+w/10;
    screen(m,u,d/2,w/5-.485,floor+.224,head-.306,j===2);
    if(m.near){
      panel(m,u,d/2+.241,w/5-.419,head-.276,head-.07,lotus);
      at(m,u,0,180,()=>panel(m,0,d/2+.079,w/5-.467,floor+.251,head-.369,plaster));
    }
  }
  for(const s of pair)at(m,0,0,s*90,()=>{
    m.box(0,w/2,d,.221,floor+.177,head,0xd89e57);
    m.box(0,w/2,d+.125,.367,floor+.215,floor+.377,beam);
    for(const q of pair) {
      post(m,q*d/6,w/2,floor,head,.256,beam,false);
      trims(m,q*d/6,w/2,.261,head);
    }
    if(m.near)for(let j=-1;j<=1;j++){
      const x=d*j/3;
      panel(m,x,w/2+.142,d/3-.45,floor+.353,head-.218,plaster);
      m.box(x,w/2+.127,d/3-.293,.187,floor+1.45,floor+1.584,cinnabar);
      if(j===0){
        for(const q of pair)panel(m,q*.63,w/2+.236,1.253,floor+1.586,head-.331,lattice);
      }
    }
  });
  sanctuary(m,d/2,floor);
  steppedRoof(m,w,d,5,3,head,eave,4);
  tablet(m,1,0,d/2+1.972,head+.719,2.937);
  roof(m,24.686,16.042,eave,3.882,{fine:true,color:0x4c5358});
}

// Side halls use soft ochre wall panels facing out of the court.
function hall(m,w,d,n,y,index) {
  const t=y+.587,h=t+2.733,eave=h+1.384;
  terrace(m,0,0,w+2.26,d+2.011,y-.151,t,0xb9ac94);
  stair(m,0,d/2+1.008,2.388,y,t,3,.401);
  m.box(0,0,w,d,t,h+.426,0xbe9049);
  m.rect(0,0,w+.407,d+.529,eave+1.994);
  for(const s of pair) {
    m.box(0,s*d/2,w,.246,t+.062,t+.267,beam);
    m.box(0,s*d/2,w,.349,h-.206,h+.088,teal);
    m.box(s*w/2,0,.266,d,t,t+.251,cinnabar);
    m.box(s*w/2,0,.286,d,h-.075,h+.21,mahogany);
    post(m,s*w/2,0,t,h,.171,cinnabar,false);
    for(let j=0;j<=n;j++)post(m,w*(j/n-.5),s*d/2,t,h+.074,.193,cinnabar,false);
  }
  for(let j=0;j<n;j++) {
    const x=w*((j+.5)/n-.5);
    if(index!=null||j===Math.floor(n/2))screen(m,x,d/2+.118,w/n-.363,t+.262,h-.22,false);
    else if(m.near)panel(m,x,d/2+.139,w/n-.357,t+.239,h-.219,plaster);
    if(m.near)at(m,x,0,180,()=>{
      panel(m,0,d/2+.111,w/n-.357,t+.239,h-.219,plaster);
      m.box(0,d/2+.093,w/n,.156,t+1.365,t+1.48,beam);
    });
  }
  m.box(0,0,w+.718,d+.709,h+.032,eave-.391,mahogany);
  for(const k of [0,180])at(m,0,0,k,()=>templeCraft.brackets(m,w,d/2,n,h,eave-.488,false));
  if(index!=null)tablet(m,index,0,d/2+.946,h+.196,1.817);
  roof(m,w+2.871,d+2.763,eave,2.237,{color:0x535556});
}

// The old zelkova stands to the west of the two-storey east approach.
// Its four-character sign reads down the right column, then the left.
function seolsong(m) {
  const w=4.552,d=3.746,y=.543,t=3.627,head=5.664,eave=6.881;
  terrace(m,0,0,6.898,5.519,-.232,y,0xb3a58d);
  for(const s of pair)at(m,0,0,s===1?0:180,()=>{
    stair(m,0,2.757,6.772,0,y,3,.397);
    for(const q of pair){
      const x=q*w/2;
      m.box(x,d/2,.641,.633,y-.072,y+.476,0xaa9681);
      post(m,x,d/2,y+.401,t-.056,.223,beam,true);
      post(m,x,d/2,t,head,.187,cinnabar,false);
      if(m.near){
        trims(m,x,d/2,.201,head);
        panel(m,x,d/2+.283,.389,t-.352,t+.023,rose);
        m.beam([x,head+.195,d/2],[x+q*.826,head+.596,d/2+.64],.196,teal);
        for(let i=0;i<4;i++) {
          const a=i*.55,p=[x+q*(.322+.169*i),head+.357+.2*cos(a),d/2+.31+.291*sin(a)];
          m.beam(p,up([p[0]+q*.141,p[1],p[2]-.143],.116),.119,ochre);
        }
      }
    }
  });
  m.box(0,0,w+.461,d+.437,t-.372,t,mahogany);
  m.rect(0,0,w+.527,d+.497,eave+1.983,t-.491);
  if(m.near){
    // The slim maintenance stair ends at the side of the closed loft.
    const x=-2.929;
    m.rect(x,-.214,.903,3.827,t+.211);
    for(const s of pair){
      const u=x+s*.422;
      m.beam([u,y+.066,-2.052],[u,t+.073,1.337],.143,mahogany);
      m.beam([u,y+.783,-2.052],[u,t+.735,1.337],.085,verdigris);
      for(let j=0;j<=3;j++){
        const z=-2.052+3.389*j/3,b=y+(t-y)*j/3;
        m.box(u,z,.085,.096,b-.063,b+.807,verdigris);
      }
    }
    for(let j=0;j<13;j++){
      const v=(j+.5)/13,b=y+(t-y)*(j+1)/13;
      m.box(x,-2.052+3.389*v,.908,.275,b-.106,b,0x633d29);
    }
    m.box(x,1.612,1.029,.71,t-.198,t,mahogany);
    for(const i of [-1,0,1])m.box(i*1.636,0,.233,d+.824,t-.561,t-.343,verdigris);
  }
  for(const k of cardinal)at(m,0,0,k,()=>{
    const W=k%180?d:w,D=k%180?w:d;
    m.box(0,D/2,W+.274,.178,t,t+.14,ochre);
    m.box(0,D/2,W+.264,.138,t+.566,t+.687,mahogany);
    if(m.near){
      const n=k%180?8:6;
      for(let j=0;j<n;j++){
        const x=W*((j+.5)/n-.5);
        m.box(x,D/2,.083,.153,t+.092,t+.632,teal);
        m.beam([x-W/n*.5,t+.189,D/2+.048],[x,t+.473,D/2+.045],.073,ochre);
        m.beam([x,t+.473,D/2+.045],[x+W/n*.5,t+.189,D/2+.048],.073,ochre);
      }
      for(let j=0;j<2;j++)panel(m,W*(j-.5)*.5,D/2+.241,W*.489,t-.294,t-.034,lotus);
    }
    templeCraft.brackets(m,W,D/2,k%180?2:1,head,eave-.393,false);
  });
  m.box(0,0,w+.574,d+.615,eave-.682,eave+.124,teal);
  tablet(m,8,0,d/2+.86,head-.332,1.121);
  roof(m,7.931,6.352,eave,1.971,{color:0x555350,fine:true});
}

function stele(m,t) {
  const y=t+.192,w=3.612,d=2.536,eave=y+3.601;
  terrace(m,0,0,5.233,4.336,t-.091,y,ash);
  m.rect(0,0,w+.412,d+.361,eave+1.334);
  m.box(0,0,1.751,.869,y,y+.296,0x797870);
  m.box(0,0,1.152,.443,y+.267,y+2.203,0x7e7970);
  m.box(0,0,1.461,.654,y+2.167,y+2.375,0x625c51);
  if(m.near)for(let j=0;j<6;j++){
    const x=(j-2.5)*.129;
    m.box(x,.239,.041,.038,y+.61+.118*sin(j),y+1.898,0x585450);
  }
  for(const k of cardinal)at(m,0,0,k,()=>{
    const W=k%180?d:w,D=k%180?w:d;
    post(m,-W/2,D/2,y,y+2.538,.167,cinnabar,false);
    if(!k){
      for(const s of pair){
        m.box(s*1.368,D/2,.834,.269,y,y+.532,0xae664e);
        m.box(s*.911,D/2,.102,.151,y,y+2.118,beam);
      }
    } else m.box(0,D/2,W,.273,y,y+.542,0xae664e);
    m.box(0,D/2,W,.156,y+1.892,y+2.021,beam);
    if(m.near)for(let i=0;i<13;i++){
      const x=W*((i+.5)/13-.5);
      if(k||abs(x)>.958)m.box(x,D/2,.061,.081,y+.506,y+2.377,cinnabar);
    }
    templeCraft.brackets(m,W,D/2,1,y+2.407,eave-.338,false);
  });
  m.box(0,0,w+.463,d+.47,eave-.43,eave+.139,teal);
  roof(m,5.628,4.537,eave,1.537,{color:0x5f5d59});
}

// The old zelkova has a measured crown of 28 m. The ochre sprays sit on
// ascending branches rather than on a single canopy surrounding the trunk.
function zelkova(m) {
  const bark=0x4c3a2c,alt=0x655339;
  const root=8.9/TAU,chest=6.7/TAU;
  m.rect(0,0,2.674,2.731,17.7);
  m.ring(0,0,root,root,-.273,chest,chest,1.3,bark,11,null);
  const trunk=[[0,1.3,0],[-.337,4.151,.238],[.134,7.857,.741],
    [1.463,10.562,.206],[1.831,14.877,-.918],[.753,20.425,-.33]];
  for(let i=0;i<5;i++)m.beam(trunk[i],trunk[i+1],chest*(1.904-.278*i),i%2?alt:bark,9);
  if(m.near)for(let i=0;i<11;i++){
    const a=i*TAU/11;
    const p=[cos(a)*.931,1.134,sin(a)*.931],q=[cos(a)*1.375,.313,sin(a)*1.375];
    const r=[cos(a+.173)*(2.681+irregular(i)),-.095,sin(a+.173)*2.661];
    m.beam(p,q,.447,alt,6);m.beam(q,r,.339,bark,6);
    m.beam(p,[cos(a)*.591-.053,5.915,.37+sin(a)*.745],.186,0x594633);
  }
  const n=m.near?19:9;
  for(let j=0;j<n;j++) {
    const f=j/(n-1),theta=j*2.397+1.713,r=9.933*(1-f*f*.723);
    const u=trunk[1+Math.floor(3*f)],a=[r*cos(theta),10.612+10.597*f,r*sin(theta)];
    const p=up(mix(u,a,.371),1.281),q=up(mix(p,a,.559),-.633);
    m.beam(u,p,.91-.354*f,bark,7);
    m.beam(p,q,.597-.286*f,alt,6);
    m.beam(q,a,.359-.168*f,bark,5);
    const col=[0xc17c26,0xa56e22,0xa68d31,0xb4582d,0x9a5425,0xc09927][j%6];
    leaves(m,a[0],a[2],a[1]-.885,3.971,3.815,3.976,col,theta);
    if(m.near)for(const s of pair) {
      const b=[a[0]+2.139*cos(theta+s*1.461),a[1]+s*.543,a[2]+1.941*sin(theta+s*1.461)];
      m.beam(q,b,.193,alt);
      leaves(m,b[0],b[2],b[1]-.736,2.896,2.312,2.354,tint(col,1.144),theta+s);
    }
  }
  leaves(m,1.013,.142,21.372,3.628,4.189,3.925,0xbb8c2d,10);
  if(m.near)for(let i=0;i<250;i++) {
    const a=i*2.397,r=1.485+4.981*(1+irregular(i*3.713)),x=r*cos(a),z=r*sin(a);
    m.tri([x-.094,.047,z],[x+.076,.061,z-.089],[x+.038,.042,z+.078],i%3?0xb38b39:0xa96125);
  }
}

function templeBanks(m) {
  const low=1.47,gate=2.277,court=4.656;
  // Successive landings lift the ceremonial axis without levelling the hill.
  terrace(m,0,1.169,61.739,11.304,-.523,low,0xaf9c7b);
  masonry(m,0,6.802,61.696,-.031,low,3);
  for(const [x,w] of [[0,3.675],[17.939,2.474],[-17.939,2.474]])
    stair(m,x,6.824,w,0,low,8,.396);
  terrace(m,0,-12.69,61.741,16.544,-.34,gate,0xbba98a);
  masonry(m,0,-4.452,61.626,low,gate,2);
  for(const x of [10.264,-10.264])stair(m,x,-4.413,2.621,low,gate,4,.406);
  terrace(m,-.781,-49.526,73.185,57.318,-.421,court,0xb3a183);
  masonry(m,-.791,-20.881,73.13,1.836,court,5);
  for(const [x,w] of [[0,4.173],[-16.318,2.881],[16.318,2.881]])
    stair(m,x,-20.863,w,gate,court,13,.403);
  pavers(m,0,27.953,0,10.109,.035,3.182,16);
  pavers(m,0,4.247,.015,-15.388,gate+.038,2.627,18);
  pavers(m,-.029,-21.123,-.626,-55.171,court+.037,3.438,29);
  // The east stair spans both the central walk and OSM path w445466358.
  at(m,30.856,2.174,-90,()=>stair(m,0,0,4.573,0,low,8,.399));
  pavers(m,34.219,1.415,43.431,5.568,.053,2.162,9);
  pavers(m,43.76,5.966,47.751,23.924,.053,1.995,17);
  pavers(m,44.291,6.013,51.927,13.637,.055,1.935,9);
  pavers(m,48.396,24.031,56.751,23.143,.053,1.882,7);
  pavers(m,56.751,23.143,61.401,19.684,.053,1.878,5);
  pavers(m,59.213,18.103,68.809,23.819,.051,2.068,9);
  hoji(m,gate);
  // The present main hall follows the footprint of mapped ruin w397861288.
  at(m,-.925,-66.342,-1.595,()=>daeung(m,court));
  for(const s of pair){
    at(m,23.772*s-.849,-40.548,90*s,()=>hall(m,15.306,7.916,5,court,s<0?2:3));
    at(m,18.252*s,-11.892,0,()=>hall(m,11.176,5.976,3,gate,null));
  }
  at(m,-11.224,-16.076,3.784,()=>stele(m,gate));
  for(const s of pair){
    gardenPine(m,s*12.421,-29.292,court,7.412,s*34);
    gardenPine(m,s*17.659,-56.728,court,7.83,74*s);
    thicket(m,s*19.961,-56.881,court,7.886,68*s);
    thicket(m,s*12.556,-29.655,court,3.651,13*s);
    thicket(m,s*26.844,-22.824,court,10.712,92*s);
    thicket(m,s*25.224,7.895,.026,8.513,104*s);
  }
}

export function sogwang(m) {
  // OSM w397861296 (Hoji) and w397861289 (the eastern pavilion).
  templeBanks(m);
  at(m,55.593,15.932,-58.977,()=>seolsong(m));
  at(m,32.877,20.633,8.78,()=>zelkova(m));
  elm(m,40.416,14.772,0,12.623,7);
  elm(m,57.775,30.149,0,10.416,48);
  elm(m,-17.328,18.86,0,12.371,78);
  woodline(m,1.073,-81.264,4,.761,22,1);
  woodline(m,-39.981,-51.539,4,91.131,12,9);
  woodline(m,39.332,-53.76,4,88.72,10,2,true);
  woodline(m,-42.33,14.62,0,22.531,9,27,true);
  woodline(m,69.647,5.831,0,87.94,8,39);
  woodline(m,51.213,-2.169,.032,-6.232,7,71,true);
  thicket(m,56.651,30.963,.01,5.917,71);
  thicket(m,55.318,8.56,.018,3.761,731);
  thicket(m,21.884,16.281,.013,5.279,84);
  gardenPine(m,18.973,15.794,.044,10.633,28);
  gardenPine(m,-24.679,9.518,.031,7.103,39);
}
