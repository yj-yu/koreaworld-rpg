// The moored Mujigae on the Taedong. See docs/NORTH.md for photographs.
// +X follows the boat, +Z faces the square. The waterside is inferred.
import { PI, TAU, cos, sin, TEX } from './model-kit.mjs';

const ivory=0xf6f2df, hull=0x20446a, teal=0x25618a, blue=0x175592;
const brass=0xc9904e, steel=0xb9d3d7, glass=0x314756, dark=0x173145;
const sides=[-1,1], pitch=3.6;
const swatch=u=>[[u,.131],[u+.009,.131],[u+.009,.134],[u,.134]];
// Same three slivers between the capital signboards and lamp artwork
// that the Unha Tower uses. No boat texture or separate light pass.
const frost=swatch(.18), cyan=swatch(.53), amber=swatch(.86);
function light(m,a,b,c,d,rgb,uv){
  m.face(a,b,c,d,rgb,TEX.billboard,uv);
}
function band(m,a,b,depth,y,h,color,uv){
  const p=[a,y,depth],q=[b,y,depth],r=[b,y+h,depth],t=[a,y+h,depth];
  if(uv)light(m,p,q,r,t,color,uv);
  else m.face(p,q,r,t,color);
}

// Cut the arch opening in actual relief. An inner reveal returns to
// the glazing behind each bay. Glass and the steps in the gilt frame
// are separate so the reveal can be seen from the boarding stairs.
function arch(m,x,z,y,s,i){
  const point=(t,r,d)=>[x+r*cos(t),y+1.09+r*sin(t),z+s*d];
  const n=8;
  const edge=(t,r)=>point(t,r,.286);
  for(let k=0;k<n;k++){
    const t=PI*k/n,u=PI*(k+1)/n;
    const a=edge(t,1.54),b=edge(u,1.54);
    const p=[a[0],y+3,z+s*.286],q=[b[0],y+3,z+s*.286];
    light(m,a,p,q,b,ivory,amber);
    m.face(point(t,1.54,0),a,b,point(u,1.54,0),0xcbb283);
    m.face(a,b,edge(u,1.46),edge(t,1.46),brass);
    if(k>0&&k<n-1)light(m,point(t,1.51,.31),point(u,1.51,.31),
      point(u,1.45,.31),point(t,1.45,.31),0xffdd9b,amber);
  }
  for(const side of sides){
    const u=x+side*1.732;
    m.box(u,z+s*.146,.389,.28,y+.08,y+3,ivory);
    m.box(x+side*1.5,z+s*.224,.089,.122,y+.18,y+1.1,brass);
    m.box(u,z+s*.234,.4,.176,y+.98,y+1.105,ivory);
    m.box(u,z+s*.239,.43,.182,y+.22,y+.39,brass);
  }
  // Low silhouettes behind the panes suggest dining tables.
  band(m,x-1.495,x+1.495,z+.036*s,y+.332,1.02,i%4?0x396478:0x5f676b);
  for(const a of [-.68,0,.68])m.box(x+a,z+s*.085,.055,.105,y+.285,y+(a?2.41:2.53),dark);
  m.box(x,z+s*.085,3.04,.126,y+1.05,y+1.112,dark);
  m.box(x,z+s*.133,3.16,.288,y+.168,y+.282,ivory);
  if(i%3!==1){
    m.box(x,z+s*.152,1.98,.077,y+.508,y+.61,0xddd2a7);
    band(m,x+.219,x+.442,z+.177*s,y+.739,.134,ivory,amber);
    for(const u of [-.798,.798])m.box(x+u,z+s*.175,.35,.064,y+.326,y+.782,0x783d30);
  }
}

function doors(m,x,z,y,s){
  m.box(x,z+.147*s,3.95,.278,y,y+2.96,steel);
  for(const side of sides){
    const u=x+side*.89;
    m.box(u,z+.304*s,1.677,.07,y+.063,y+2.35,0x24455a,TEX.glass,1.72,2.38);
    m.box(u,z+.364*s,1.73,.075,y+.285,y+.398,brass);
    m.box(x+side*.173,z+.398*s,.058,.11,y+.736,y+1.494,brass);
  }
  m.box(x,z+.371*s,3.87,.31,y+2.414,y+2.87,blue);
  for(let i=-2;i<=2;i++)band(m,x+i*.584-.189,x+i*.584+.189,z+.549*s,y+2.57,.12,ivory,amber);
}

function arcade(m,z,y,s,upper){
  const lo=upper?-43.88:-47.76,hi=upper?39.88:43.76;
  const n=upper?21:23;
  for(let i=0;i<n;i++){
    const x=-2+(i-(n-1)/2)*3.875;
    if(!upper&&s===1&&(x===-33||x===29))continue;
    arch(m,x,z,y,s,i+Number(upper));
  }
  if(!upper&&s===1)for(const x of [-33,29])doors(m,x,z,y,s);
  for(const side of sides){
    const x=side<0?lo:hi;
    m.box(x,z+.162*s,2.43,.322,y+.03,y+3.07,ivory);
    for(let i=0;i<3;i++)m.box(x+.622*(i-1),z+.372*s,.37,.112,y+1.31,y+1.74,glass);
  }
}

// The round viewing room sits above an open promenade. Table lamps,
// posts and a tilted windscreen repeat around its elliptical edge.
function lounge(m,y){
  const n=m.near?44:14;
  const at=(i,h,k=1)=>[2+12.6*k*cos(TAU*i/n),y+h,7.54*k*sin(TAU*i/n)];
  for(let i=0;i<n;i++){
    const a=at(i,0,.923),b=at(i+1,0,.923),c=at(i+1,2.22),d=at(i,2.22);
    m.face(a,b,c,d,i%3?glass:0x3a6677);
    m.face(d,c,at(i+1,2.43,1.044),at(i,2.43,1.044),ivory);
    if(!m.near)continue;
    m.beam(a,d,.156,dark);
    light(m,at(i,2.33,1.044),at(i+1,2.33,1.044),
      at(i+1,2.424,1.044),at(i,2.424,1.044),brass,amber);
    if(i%3!==2)light(m,at(i+.13,.34,.942),at(i+.88,.34,.942),
      at(i+.88,.51,.95),at(i+.13,.51,.95),steel,amber);
    const p=at(i,.58,.954),q=at(i+1,.58,.954);
    m.beam(p,q,.087,steel);
  }
  m.ring(2,0,13.12,7.88,y+2.425,11.4,6.91,y+2.65,teal,n);
  m.ring(2,0,8.93,5.68,y+2.643,3.11,1.74,y+3.21,ivory,n);
  m.block(Array.from({length:n/2},(_,i)=>{
    const [x,,z]=at(i*2,0);
    return [x,z];
  }),y+2.644,y-.05);
  if(!m.near)return;
  for(const s of sides)for(const end of sides){
    // White structural bows arch over the upper windows.
    const p=t=>[2+end*(7.23+21.6*t),y+2.69-2.61*t*t,s*(5.34+2.81*t)];
    for(let i=0;i<9;i++)m.beam(p(i/9),p((i+1)/9),.32,ivory);
    m.beam(p(.56),[2+end*17.52,y,s*7.331],.29,ivory);
  }
}

function nameboard(m,y){
  // Raised Hangul strokes keep the name readable without an OS font.
  const z=11.27;
  const circle=(i,r,d)=>[cos(i)*r,y+sin(i)*r,z+d];
  const arc=(r,R,h,k,col,d,uv)=>{
    for(let i=0;i<24;i++){
      const t=h+(k-h)*i/24,u=h+(k-h)*(i+1)/24;
      const p=[circle(t,r,d),circle(u,r,d),circle(u,R,d),circle(t,R,d)];
      if(uv)light(m,...p,col,uv);else m.face(...p,col);
    }
  };
  for(let i=0;i<32;i++){
    const t=TAU*i/32,u=TAU*(i+1)/32;
    const a=circle(t,3.06,0),b=circle(u,3.06,0);
    m.tri([0,y,z],a,b,ivory,TEX.billboard,frost);
    m.face(a,b,circle(u,3.06,-.29),circle(t,3.06,-.29),hull);
  }
  arc(2.99,3.094,0,TAU,ivory,.043,frost);
  const stripes=[0xcc4a44,0xf0ae44,0xeccf58,0x438a83,0x2b7baf];
  stripes.forEach((c,i)=>arc(2.759-.158*i,2.93-.158*i,.47,3.026,c,.071));
  arc(1.722,2.084,3.941,5.817,teal,.092);
  arc(1.515,1.648,4.262,5.586,steel,.11,cyan);
  // A white name panel overhangs the rim on either side.
  m.box(0,z+.105,6.63,.142,y-.931,y+.877,ivory);
  band(m,-3.305,3.305,z+.201,y-.916,1.778,ivory,frost);
  const h=(x,X,u)=>m.box((x+X)/2,z+.262,X-x,.125,y+u-.089,y+u+.089,blue);
  const v=(x,u,U)=>m.box(x,z+.262,.166,.125,y+u,y+U,blue);
  const slash=(x,u,X,U)=>m.beam([x,y+u,z+.263],[X,y+U,z+.263],.171,blue);
  h(-2.786,-1.59,.596);h(-2.786,-1.59,.079);
  for(const x of [-2.704,-1.671])v(x,.139,.519);
  h(-2.956,-1.42,-.203);v(-2.189,-.627,-.202);
  h(-.96,.047,.517);slash(-.42,.48,-.57,-.064);
  slash(-.57,-.064,-1.006,-.489);slash(-.578,.048,.128,-.48);
  v(.487,-.637,.673);
  h(1.189,1.866,.492);v(1.777,-.42,.478);
  v(2.191,-.597,.575);h(2.19,2.71,.013);v(2.747,-.664,.65);
}

function canopy(m,x,y){
  // Roofs stop short of each landing. The two supports stay outside
  // the 3.94 m boarding stairs, the whole side deck stays passable.
  for(const s of sides){
    const z=12.495,u=x+s*2.318;
    m.box(u,z,.127,.169,y,y+2.558,dark);
    m.rect(u,z,.132,.178,y+2.56,y);
    m.beam([u,y+2.52,z],[u,y+2.81,9.744],.118,dark);
  }
  const at=(i,z)=>[x+2.441*cos(PI*i/12),y+2.502+.638*sin(PI*i/12),z];
  for(let i=0;i<12;i++){
    const a=at(i,12.69),b=at(i+1,12.69);
    m.face(a,b,at(i+1,9.65),at(i,9.65),i%2?0x53919d:0x639eaa);
    m.beam(a,b,.111,dark);
    if(i%3===0)m.beam(a,at(i,9.65),.087,steel);
  }
  for(const u of [-1.82,1.82])band(m,x+u-.31,x+u+.31,12.766,y+2.686,.069,ivory,frost);
}

// The lower pair curls back against the windows beyond the stairways.
function sweep(m,x,s,y,z,dir,inset,drop,scale=1){
  const n=m.near?9:3;
  const point=(k,j,d)=>{
    const t=k/n;
    return [x+dir*scale*(3.52*t+5.22*t*t+j*(3.13-.89*t)),
      y+drop*(1-t)*(1-t),s*(z-inset*(1-t)+.37*sin(PI*t)+d)];
  };
  for(let k=0;k<n;k++){
    const u=k+1;
    m.face(point(k,0,0),point(k,1,0),point(u,1,0),point(u,0,0),blue);
    if(m.near){
      m.face(point(k,0,0),point(k,0,-.5),point(u,0,-.5),point(u,0,0),dark);
      light(m,point(k,0,.033),point(k,.048,.033),point(u,.048,.033),point(u,0,.033),steel,frost);
    }
  }
}

function terrace(m,y){
  // Recessed glazed lounge leaves both sides of the third tier open.
  m.box(1.6,0,63.8,13.15,y,y+3.02,0xb4cdd1,TEX.glass,2.54,3.02);
  m.rect(1.6,0,63.8,13.15,y+3.02,y-.11);
  m.box(-.12,0,73.24,18.43,y+2.934,y+3.341,ivory);
  for(const s of sides){
    m.box(0,s*9.183,73.6,.188,y+2.987,y+3.319,blue);
    band(m,-36.76,36.76,9.298*s,y+3.066,.157,steel,cyan);
    if(!m.near)continue;
    for(let i=-9;i<=9;i++){
      const x=i*3.86;
      m.box(x,s*8.239,.243,.31,y,y+2.999,ivory);
      for(let k=0;k<4;k++)
        band(m,x-.149,x+.149,8.425*s,y+.895+.425*k,.115,ivory,frost);
      if(i<9)m.box(x+1.93,s*9.176,.055,.075,y,y+.91,steel);
    }
    for(let j=0;j<3;j++)m.box(0,s*9.176,70.1,.08,y+.32+.265*j,y+.388+.265*j,hull);
    for(let j=-5;j<=5;j++)m.box(j*5.52,7.22*s,1.23,1.17,y+.017,y+.43,0xaa8161);
  }
  lounge(m,y+3.31);
}

function portholes(m,outline,y){
  for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length];
    const at=(t,k,r)=>[(x+(u-x)*t)*k,y+r,(z+(v-z)*t)*k];
    light(m,at(0,1.001,-.428),at(1,1.001,-.428),at(1,1.002,-.293),at(0,1.002,-.293),steel,cyan);
    if(!m.near)continue;
    const n=Math.ceil(Math.hypot(u-x,v-z)/4.2);
    for(let j=0;j<n;j++){
      const a=(j+.5)/n,b=(j+.29)/n,c=(j+.71)/n;
      m.tri(at(a,1.004,-.474),at(b,.986,-1.41),at(c,.986,-1.41),
        0xb2d0d6,TEX.billboard,cyan);
      if(n>3){
        const p=at(a,1.007,-.43);
        m.box(p[0],p[2],.328,.264,p[1]-.13,p[1]+.14,ivory);
      }
    }
  }
}

export function mujigae(m,deck,outline){
  portholes(m,outline,deck);
  for(let j=0;j<2;j++){
    const upper=!!j,y=deck+j*pitch;
    const half=upper?43.26:47.18,z=9.39-j*.43;
    const h=y+pitch;
    m.box(-2,0,2*half,z*2,y,h-.044,m.near?glass:0xabc7d2,m.near?0:TEX.glass,3.84,3.2);
    m.rect(-2,0,2*half,2*z,h);
    m.box(-2,0,2*half+1.71,2*z+2.136,h-.584,h,ivory);
    m.box(-2,0,2*half+1.9,2*z+2.228,h-.504,h-.23,hull);
    for(const s of sides){
      band(m,-2.94-half,half-1.06,s*(z+1.16),h-.38,.131,brass,amber);
      if(!m.near)continue;
      arcade(m,z*s,y,s,upper);
      const dx=half-1.04;
      m.box(-2,z*s,2*half,.94,y+.02,y+.244,ivory);
      band(m,-4-dx,dx,z*s+.55*s,y+.139,.067,brass,amber);
      for(let k=-5;k<=5;k++){
        m.box(-2+half*s,k*1.623,.23,.138,y+.125,h-.536,ivory);
        if(k!==5)m.box(-2+half*s,(k+.5)*1.623,.097,1.51,y+.695,h-.873,0xb3d0db,TEX.glass,1.52,3.04);
      }
    }
  }
  for(const s of sides){
    for(const dir of sides){
      sweep(m,dir*14.04,s,deck+pitch-.125,10.895,dir,1.688,6.655);
      sweep(m,-2+dir*35.48,s,deck+.143,9.992,dir,-.672,3.41,.857);
    }
    if(m.near){
      m.box(0,10.13*s,9.985,1.85,deck+6.877,deck+7.39,steel);
      m.box(0,10.339*s,6.56,1.788,deck+6.88,deck+7.324,teal);
      m.beam([-6.44,deck+10.122,8.81*s],[-2.15,deck+7.01,10.95*s],.182,ivory);
      m.beam([6.44,deck+10.122,8.81*s],[2.15,deck+7.01,10.95*s],.182,ivory);
    }
  }
  terrace(m,deck+2*pitch);
  if(!m.near)return;
  nameboard(m,deck+7.789);
  for(const x of [-33,29])canopy(m,x,deck);
}
