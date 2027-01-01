// Three Pyongyang exteriors, aligned to their separate OSM footprints.
// Recesses, stairways and bridge openings are built in the collision frame.
import { ShapeUtils, Vector2 } from 'three';
import { PI, TAU, cos, sin, tint, TEX } from './model-kit.mjs';

const sides=[-1,1], white=0xf5f4ef, chalk=0xe5e3dd, pale=0xcfcbc3;
const stone=0xb6b4ae, granite=0x858a8e, steel=0x52626b, metal=0xbdc7ca, gold=0xcba260;
const dark=0x213640, pine=0x3c5c43, olive=0x647649, glass=0x284454;
function uv(x,y,w,h) {
  const p=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const stamp=uv(4,4,207,32), mark=uv(218,4,34,32), fish=uv(4,44,248,37);
const church=uv(4,89,116,33), lattice=uv(128,89,46,80), lancet=uv(182,89,29,80);
const wood=uv(219,89,33,80), perforation=uv(4,130,43,39), brick=uv(55,130,65,39);
const street=uv(4,177,117,75), river=uv(129,177,123,75);

function panel(m,x,z,w,y,t,c,patch) {
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],c,patch?TEX.tower:0,patch);
}
function edge(m,[x,z],[u,v],draw) {
  m.frame((x+u)*.5,(z+v)*.5,Math.atan2(v-z,u-x),()=>draw(Math.hypot(u-x,v-z)));
}
function path(m,x,z,w,d,t,b=-.61,c=stone,tex=TEX.paving) {
  const a=x-w/2,u=x+w/2,v=z-d/2,q=z+d/2;
  const slab=[[a,t,q],[u,t,q],[u,t,v],[a,t,v]];
  m.wall(slab[0],slab[1],slab[3],slab[2],c,m.near?tex:0,w/1.18,d/1.07);
  for(let i=0;i<4;i++) {
    const l=slab[i],r=slab[(i+1)%4];
    m.face([l[0],b,l[2]],[r[0],b,r[2]],r,l,tint(c,.88));
  }
  m.tread(x,z,w,d,t);
}
function pier(m,x,z,w,d,b,h,c,tex=0) {
  m.box(x,z,w,d,b,h,c,tex);
  m.rect(x,z,w,d,h);
}
function orb(m,x,y,z,r,h,c,n=10,rings=6) {
  const p=(u,i)=>[x+r*cos(u)*cos(TAU*i/n),y+h*sin(u),z+r*cos(u)*sin(TAU*i/n)];
  for(let j=0;j<rings;j++){
    const a=PI*(j/rings-.5),b=a+PI/rings,col=tint(c,.8+.29*(j+1)/rings);
    for(let i=0;i<n;i++) {
      if(j===0)m.tri([x,y-h,z],p(b,i),p(b,i+1),col);
      else if(j===rings-1)m.tri(p(a,i+1),p(a,i),[x,y+h,z],col);
      else m.face(p(a,i+1),p(a,i),p(b,i),p(b,i+1),col);
    }
  }
}
function curtain(m,x,z,w,y,t,texture,n,trim,band=false) {
  panel(m,x,z,w,y,t,glass);
  if(!m.near)return;
  const b=w/n;
  for(let i=0;i<n;i++) {
    const u=x+(i+.5-n/2)*b;
    const crop=texture===street && i%2===1?uv(41,177,44,75):texture;
    panel(m,u,z+.032,b,y+.04,t-.04,i%4===2?0xc7d0d6:0xffffff,crop);
    if(i)panel(m,u-b/2,z+.068,.083,y,t,trim);
    if(band)panel(m,u,z+.076,.049,y,t,trim);
  }
}
function doors(m,x,z,w,y,t,trim,n,warm=false) {
  m.box(x,z+.06,w+.179,.18,y,t+.11,steel);
  const b=w/n;
  for(let i=0;i<=n;i++){
    const u=x+(i-n/2)*b;
    m.box(u,z+.166,.09,.127,y,t,trim);
    if(i===n)break;
    panel(m,u+b/2,z+.165,b-.064,y+.12,t-.16,0x5a7883);
    panel(m,u+b/2,z+.197,b-.07,y+.21,y+.76,0x2e4758);
    if(warm)panel(m,u+b/2,z+.19,b-.07,y+.354,t-.164,0xffffff,uv(131.5,183,23.8,47));
    else panel(m,u+b/2,z+.19,b-.07,y+1.27,t-.165,0x839b9e);
    const a=u+(i%2?.145:b-.145);
    m.box(a,z+.28,.054,.063,y+.79,y+1.38,metal);
    for(const h of [.83,1.326])m.box(a,z+.231,.063,.148,y+h-.033,y+h+.033,trim);
  }
  for(const v of [y+.09,t-.103,t-.55])m.box(x,z+.205,w+.081,.129,v-.089,v+.089,trim);
}

// Pointed lancets with broad plaster surrounds. Each arc returns to the
// wall. The portico below has two open-sided round arches.
function pointed(m,x,z,r,b,t,patch) {
  const lip=Math.min(.18,r*.21),spring=t-r*1.44,N=7;
  if(!m.near) {
    for(const [d,c,v]of [[lip,white,.034],[0,patch===lancet?dark:0x788789,.067]]) {
      panel(m,x,z+v,2*(r+d),b,spring,c);
      m.tri([x-r-d,spring,z+v],[x+r+d,spring,z+v],[x,t+d,z+v],c);
    }
    return;
  }
  for(const s of sides) {
    const a=(u,h,w)=>[x+s*u,h,z+w],inset=.066;
    m.face(a(r,b,.19),a(r+lip,b,.19),a(r+lip,spring,.19),a(r,spring,.19),white);
    for(const w of [r,r+lip])
      m.face(a(w,b,.013),a(w,b,.19),a(w,spring,.19),a(w,spring,.013),chalk);
    const tex=p=>[
      patch[0][0]+(patch[1][0]-patch[0][0])*(.5+(p[0]-x)/(2*r)),
      patch[0][1]+(patch[3][1]-patch[0][1])*(p[1]-b)/(t-b)
    ];
    const panes=[a(0,b,inset),a(r,b,inset),a(r,spring,inset),a(0,spring,inset)];
    m.face(...panes,0xffffff,TEX.tower,panes.map(tex));
    const arc=(i,d,w)=>{
      const q=i/N;
      return a((r+d)*(1-q*q),spring+1.44*(r+d)*q,w);
    };
    for(let i=0;i<N;i++) {
      const f=arc(i,0,.19),g=arc(i+1,0,.19);
      m.face(f,g,arc(i+1,lip,.19),arc(i,lip,.19),white);
      for(const w of [0,lip])
        m.face(arc(i,w,.19),arc(i+1,w,.19),arc(i+1,w,.008),arc(i,w,.008),chalk);
      const part=[a(0,spring,inset),arc(i,0,inset),arc(i+1,0,inset)];
      m.tri(...part,0xffffff,TEX.tower,part.map(tex));
    }
  }
  if(b>3)return;
  m.box(x,z+.13,2*(r+lip)+.15,.315,b-.139,b+.006,white);
}
function courses(m,x,z,w,b,t) {
  const n=Math.ceil(w/3.24),l=Math.ceil((t-b)/1.79);
  for(let i=0;i<n;i++)for(let j=0;j<l;j++)
    panel(m,x+w*((i+.5)/n-.5),z+.026,w/n,b+(t-b)*j/l,b+(t-b)*(j+1)/l,0xfff7ed,brick);
}
function gable(m,z,d,w,y,h,trim) {
  const roof=0x356a65,f=z+d/2,u=z-d/2,lip=m.near?.121:.24;
  for(const s of sides) {
    const a=[0,h,f],b=[w*s,y,f],c=[w*s,y,u],e=[0,h,u];
    m.face(a,b,c,e,roof);
    const lower=([x,y,z])=>[x,y-trim,z];
    m.face(lower(a),lower(e),lower(c),lower(b),chalk);
    for(const [p,q] of [[a,b],[b,c],[c,e]]){
      m.face(p,q,lower(q),lower(p),white);
      if(m.near)m.face([p[0],p[1],p[2]+.025],[q[0],q[1],q[2]+.025],
        [q[0],q[1]-lip,q[2]+.025],[p[0],p[1]-lip,p[2]+.025],roof);
    }
    if(!m.near)continue;
    for(const [dy,strip,col]of [[.106,.09,white],[trim-.09,.068,0xdddcd3]])
      m.beam([0,h-dy,f+.029],[s*w,y-dy,f+.029],strip,col);
    for(let j=1;j<=d/.47;j++){
      const v=f-.47*j;
      m.beam([0,h+.035,v],[s*w,y+.035,v],.056,0x488078);
    }
  }
  m.box(0,z,.145,d+.038,h-.04,h+.109,roof);
}
function vestibule(m) {
  for(const s of sides) {
    const x=2.34*s;
    for(const z of [9.71,12.08]) {
      pier(m,x,z,.468,.49,1.84,5.05,white);
      if(!m.near)continue;
      m.box(x,z,.57,.58,1.84,2.04,pale);
      m.box(x,z,.622,.63,4.65,4.93,white);
    }
    m.frame(x,10.9,PI/2,()=>{
      const n=m.near?12:3;
      for(let i=0;i<n;i++){
        const p=(i,d)=>[.96*cos(i*PI/n),3.61+.91*sin(i*PI/n),d];
        const a=p(i,-.194),b=p(i+1,-.194),c=p(i+1,.194),d=p(i,.194);
        for(const [q,r] of [[a,b],[d,c]])
          m.face(q,r,[r[0],4.98,r[2]],[q[0],4.98,q[2]],white);
        m.face(a,b,c,d,chalk);
      }
    });
    m.box(s*2.617,10.85,.9,3.31,4.91,5.32,white);
    m.box(s*2.628,10.85,1.025,3.43,5.32,5.405,0x356a65);
  }
  gable(m,10.88,3.49,2.252,5.4,6.67,.48);
  if(!m.near){
    panel(m,0,9.628,2.741,1.763,4.935,steel);
    panel(m,0,9.731,1.521,1.797,4.322,0x884626);
    return;
  }
  m.box(0,9.474,2.912,.133,1.715,4.932,0x445052,TEX.stone,.29,.114);
  for(const s of sides) {
    m.box(s*1.463,9.623,.223,.247,1.824,4.92,white);
    m.box(s*.809,9.65,.144,.162,1.842,4.267,white);
    panel(m,s*.371,9.714,.738,1.852,4.146,0xffffff,wood);
    m.box(s*.594,9.768,.068,.117,2.678,3.221,gold);
    const x=s*1.432;
    m.box(x,9.766,.116,.105,3.53,3.912,0x252322);
    m.box(x,9.871,.055,.24,3.82,3.889,0x252322);
    m.ring(x,9.979,.071,.071,3.511,.119,.119,3.765,0xf0dfb1,6);
    m.ring(x,9.979,.147,.147,3.773,.056,.056,3.88,dark,6);
    for(const k of sides)m.beam([x+k*.071,3.51,10.02],[x+k*.116,3.778,10.041],.033,dark);
    m.disc(x,9.979,.051,3.416,3.527,dark,6);
  }
  m.box(0,9.644,1.747,.201,4.131,4.28,white);
  m.box(0,9.659,1.274,.154,4.385,4.879,0x3a2217);
  panel(m,0,9.761,1.223,4.403,4.834,0xffffff,church);
}

export function chilgolChurch(m) {
  const sand=0xd8c8aa,roof=0x356a65;
  // The narthex is wider than the nave. The far end steps out once more.
  for(const [x,z,w,d,h] of [[0,2.425,10,13.95,7.77],[0,-7.89,12.06,6.84,7.78],
    [-6.4,6.433,2.95,5.91,6.88],[6.4,6.433,2.95,5.91,6.88]]) {
    m.box(x,z,w,d,1.148,h,sand);
    m.rect(x,z,w+.48,d+.54,h);
    m.box(x,z,w+.14,d+.152,1.23,1.85,granite,m.near?TEX.stone:0,.67,.23);
    if(m.near) {
      m.box(x,z,w+.084,d+.088,6.25,6.371,white);
      if(w<4)m.box(x,z,w+.08,d+.09,h,h+.079,roof);
    }
  }
  for(const [z,s] of [[9.403,1],[-11.314,-1]]){
    const w=s>0?5.01:6.036;
    m.tri([-w,7.716,z],[w,7.716,z],[0,10.53,z],sand);
    if(!m.near)continue;
    for(const side of sides) {
      m.box(side*(w-.153),z,.36,.3,1.787,7.943,white);
      m.box(side*(w-.1),z,.55,.44,7.45,7.978,white);
    }
    if(s>0)courses(m,0,z,w*2,1.85,7.76);
  }
  gable(m,2.318,14.971,5.35,8.037,10.85,.51);
  gable(m,-8.063,7.341,6.292,7.791,10.81,.312);
  m.box(0,9.118,.094,.116,10.745,12.34,steel);
  m.box(0,9.121,.95,.124,11.79,11.88,steel);
  pointed(m,0,9.46,1.41,3.863,7.808,lattice);
  for(const s of sides) {
    const x=s*6.385;
    if(m.near)courses(m,x,9.388,2.945,1.855,6.869);
    pointed(m,x,9.401,.677,1.889,5.653,lattice);
    for(const [u,v,d,n]of [[7.875,6.433,5.91,2],[5,-.52,7.97,2],[6.03,-7.89,6.84,2]]){
      m.frame(s*u,v,-s*PI/2,()=>{
        if(m.near)courses(m,0,0,d,1.852,u>7?6.867:7.654);
        for(let i=0;i<n;i++)pointed(m,d*((i+.5)/n-.5),0,.658,2.638,5.673,lancet);
        if(m.near && u<7)for(const k of sides)m.box(k*(d/2-.201),.063,.29,.215,1.805,7.72,white);
      });
    }
  }
  if(m.near)m.frame(0,-11.312,PI,()=>{
    courses(m,0,0,12.02,1.85,7.643);
    for(const x of [-4.1,-1.39,1.39,4.1])pointed(m,x,0,.58,2.3,5.74,lancet);
  });
  vestibule(m);
  // A 1.76 m rise from the forecourt, with a pier at each change of width.
  path(m,0,23.18,30.4,11.72,.08);
  path(m,-1.43,30.96,5.32,3.91,.06);
  path(m,0,-2.04,25.98,23.12,1.36,-.42,0x859461,0);
  path(m,0,11.129,5.094,3.58,1.84,-.42,pale);
  if(!m.near) {
    m.face([-3.065,.14,17.356],[3.065,.14,17.356],[3.065,1.81,12.923],[-3.065,1.81,12.923],pale);
  } else for(let i=0;i<11;i++) {
    const z=17.355-(i+.5)*.405;
    path(m,0,z,i<8?6.22:4.32,.432,.24+i*.16,-.528,i%2?0xc0bfb8:0xc7c5bf);
  }
  m.face([-12.97,1.36,-13.59],[-17.33,-.23,-17.81],[17.33,-.23,-17.81],[12.97,1.36,-13.59],0x778a52);
  for(const s of sides){
    const u=s*3.171;
    m.beam([u,.211,17.434],[u,1.603,14.015],.286,pale);
    m.rect(u,15.72,.489,3.55,1.76);
    pier(m,s*2.612,13.52,.94,1.29,.955,2.016,stone,m.near?TEX.stone:0);
    m.box(s*2.612,13.52,1.07,1.426,2.016,2.093,pale);
    m.rect(s*2.612,13.52,1.081,1.424,2.638);
    orb(m,s*2.612,2.355,13.474,.282,.282,chalk,m.near?12:6,m.near?7:3);
    // The two side arches have a short step down to the nave aisles.
    if(m.near) {
      path(m,s*2.723,11.073,.383,3.062,1.68,-.395,pale);
      path(m,s*3.098,11.071,.399,3.061,1.52,-.364,pale);
      path(m,s*6.853,10.714,7.185,2.496,1.36,-.413,pale);
      pier(m,s*6.827,11.954,7.087,.201,1.241,2.064,stone);
    }
    const a=s*3.074,b=s*10.28;
    m.face([a,.568,17.21],[b,.568,17.21],[b,1.371,11.91],[a,1.371,11.91],0x819355);
    m.face([a,1.371,11.91],[a,.568,17.21],[a,-.215,17.21],[a,-.215,11.91],stone);
    m.face([b,1.371,11.91],[b,.568,17.21],[b,-.215,17.21],[b,-.215,11.91],stone);
    pier(m,s*6.657,17.193,7.334,.29,-.25,.593,stone,m.near?TEX.stone:0);
    m.rect(s*6.649,13.32,7.245,7.72,1.49);
    m.face([s*12.97,1.36,-13.59],[s*17.33,-.23,-17.81],
      [s*17.33,-.23,13.5],[s*12.97,1.36,9.51],0x80905c);
    if(!m.near)continue;
    m.box(s*6.663,17.192,7.38,.371,.593,.664,pale);
    m.beam([b,.663,17.21],[b,1.464,11.917],.18,pale);
    const v=s*11.682;
    path(m,v,11.779,2.591,4.599,1.36,-.49,pale);
    for(let j=0;j<8;j++)path(m,v,17.354-(j+.5)*.413,2.595,.445,.24+.16*j,-.417,pale);
    m.box(s*12.983,-1.06,.17,25.063,.391,1.456,stone,TEX.stone,.69,.27);
    for(let k=0;k<4;k++) {
      const x=s*(9.717-k*.797);
      orb(m,x,1.391-.043*k,12.703+.493*k,.336,.296,k%2?pine:olive,8,4);
      m.rect(x,12.703+.493*k,.55,.55,1.76);
    }
    for(let j=0;j<3;j++) {
      const z=19.32+3.706*j;
      m.box(s*14.564,z,.437,2.068,.086,.119,granite);
      for(let i=0;i<13;i++)panelGrate(m,s*14.564,z-.886+i*.146,.35,.047,.135);
    }
  }
}
function panelGrate(m,x,z,w,d,y) {
  m.face([x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],dark);
}

// Stamp museum after the third storey was added. Keep the backing and
// metal frame separate so its curved corners read from along the sidewalk.
function stampFrame(m) {
  const x=.82,y=7.812,w=21.93,h=7.456,r=.901,s=.702;
  const mint=0x99bca9,porcelain=0xeae9e5;
  const pts=(width,z)=>{
    const a=w/2-r,b=h/2-r,n=m.near?7:2,v=[];
    for(let i=0;i<4;i++)for(let j=0;j<=n;j++){
      const t=(i+j/n)*PI/2;
      v.push([x+(i===0||i===3?a:-a)+(r-width)*cos(t),y+(i<2?b:-b)+(r-width)*sin(t),z]);
    }
    return v;
  };
  const outer=pts(0,11.558),inner=pts(s,11.558),back=pts(0,10.49),field=pts(s,11.191);
  for(let i=0;i<outer.length;i++) {
    const j=(i+1)%outer.length;
    m.face(outer[i],outer[j],inner[j],inner[i],porcelain);
    m.face(back[i],back[j],outer[j],outer[i],pale);
    m.face(inner[i],inner[j],field[j],field[i],metal);
    m.tri([x,y,11.191],field[i],field[j],mint);
  }
  for(const h of [5.363,10.25])for(let i=-10;i<=10;i++)
    panel(m,x+i*.969,11.238,.973,h-.447,h+.447,0xffffff,perforation);
  panel(m,x,11.376,6.51,6.598,7.623,0xffffff,stamp);
  panel(m,x,11.363,1.644,7.944,9.487,0xffffff,mark);
  if(!m.near)return;
  for(let i=0;i<11;i++) {
    const a=5.955+i*.371;
    const gap=a>6.56 && a<7.61?3.246:a>7.864 && a<9.49?.8:0;
    for(const s of sides){
      const d=10.27-gap;
      m.box(x+s*(gap+d/2),11.252,d,.109,a,a+.079,chalk);
      if(i>1&&i<9)m.box(x+s*8.762,11.306,3.013,.16,a-.024,a+.126,white);
    }
  }
  for(const k of sides) {
    for(let i=-6;i<=6;i++)panel(m,x+i*1.538,11.581,.023,y+k*h/2,y+k*(h/2-s),metal);
    for(let i=-1;i<=1;i++)panel(m,x+k*(w-s)/2,11.581,s,y+i*1.987,y+i*1.987+.024,metal);
  }
}
function condensers(m,x,z,n) {
  const h=.21+.75*n;
  pier(m,x,z,.867,.462,.118,h,chalk);
  for(let i=0;i<n;i++) {
    const y=.237+.751*i;
    m.box(x,z,.963,.551,y-.092,y-.028,metal);
    panel(m,x,z+.257,.763,y+.036,y+.657,steel);
    for(let j=0;j<9;j++)panel(m,x,z+.291,.76,y+.04+j*.068,y+.066+j*.068,metal);
    for(const s of sides)panel(m,x+s*.13,z+.299,.027,y+.056,y+.644,granite);
  }
}
function postGlobe(m,x,z) {
  // A small globe with a diagonal sash and a finial above the pedestal.
  pier(m,x,z,1.52,1.411,.11,.344,pale,TEX.stone);
  m.box(x,z,1.263,1.15,.344,.465,chalk);
  m.box(x,z,1.061,1.011,.466,1.334,white);
  m.box(x,z,1.173,1.114,1.325,1.411,pale);
  panel(m,x,z+.526,.477,.71,1.154,0xffffff,mark);
  const bronze=0xaa7048,copper=0xda9258;
  m.ring(x,z,.295,.295,1.421,.172,.172,1.595,bronze,12);
  orb(m,x,2.051,z,.511,.501,bronze,20,11);
  const p=t=>[x+.457*cos(t),2.051+.262*cos(t),z+.533*sin(t)];
  for(let i=0;i<24;i++){
    const a=p(i*TAU/24),b=p((i+1)*TAU/24);
    m.face(a,b,[b[0],b[1]-.066,b[2]],[a[0],a[1]-.066,a[2]],copper);
  }
  for(const s of sides) {
    m.beam([x,2.506,z],[x+s*.201,2.772,z],.08,copper);
    m.tri([x,2.568,z],[x+s*.135,2.612,z],[x+s*.286,2.802,z],copper);
  }
  m.disc(x,z,.066,2.503,2.724,copper,8);
  m.rect(x,z,1.081,1.057,2.827);
}
function clippedBeds(m) {
  const z=15.254;
  pier(m,.027,z,10.815,.725,.115,.297,stone,TEX.stone);
  if(!m.near) {
    m.box(0,z,10.18,.615,.263,.798,olive);
    return;
  }
  for(let i=-4;i<=4;i++) {
    const x=i*1.009;
    m.box(x,z,.999,.605,.293,.708,i%2?0x526035:0x576539);
    for(let j=0;j<3;j++)
      orb(m,x+(j-1)*.293,.7+.021*cos(i+j),z,.278,.12,olive,6,4);
  }
  m.rect(0,z,9.054,.679,.858);
  for(const x of [-5.034,-2.57,2.47,5.031]){
    m.box(x,z,.774,.763,.176,.501,pale,m.near?TEX.stone:0,.29,.197);
    m.box(x,z,.824,.836,.444,.534,chalk);
    const h=Math.abs(x)>4?.568:.388;
    orb(m,x,.437+h,z,h,h,olive,13,7);
    m.rect(x,z,h*1.84,h*1.84,.427+h*2);
  }
  for(let j=0;j<5;j++){
    const a=-1.065+j*.793;
    m.box(a,13.991,.764,.801,.119,.413,pale,TEX.stone);
    orb(m,a,.589,13.99,.495,.376,j%2?pine:olive,9,5);
  }
  m.rect(.526,13.997,4.138,.957,1.056);
}
export function stampMuseum(m) {
  const bottle=0x22403d, copper=0x8b5946;
  // The taller neighbour shares the west wall and keeps its own footprint.
  pier(m,-.841,-4.32,18.624,13.043,-1.26,10.921,0xb9bab5,m.near?TEX.panel:0);
  pier(m,.874,6.426,22.062,8.624,-1.11,11.221,0x646c6e);
  m.box(.871,6.467,22.175,8.644,11.205,11.384,pale);
  m.box(-.914,-4.351,18.731,13.125,10.904,11.101,stone);
  stampFrame(m);
  path(m,1.089,14.199,22.606,7.416,.128,-.721,0xc5c6c5);
  m.box(.925,11.396,22.135,2.019,3.141,3.589,chalk);
  m.box(.913,10.894,22.08,.529,.127,3.212,bottle);
  m.rect(.916,10.901,22.096,.962,3.27);
  curtain(m,.553,11.201,11.183,.198,2.966,street,3,bottle);
  for(const x of [-6.87,8.19]) {
    if(m.near) {
      doors(m,x,11.222,3.145,.131,2.676,copper,4);
      m.box(x,11.401,3.188,.113,2.736,3.078,0x5b201c);
      // The exact small red display text is unresolved in the photograph.
      for(let i=-7;i<=7;i++)panel(m,x+i*.181,11.476,.124,2.857,2.981,0xbc4336);
    } else panel(m,x,11.213,3.19,.147,2.976,0x89564c);
  }
  for(const x of [-9.237,10.966])curtain(m,x,11.201,1.312,.299,2.971,street,1,bottle);
  clippedBeds(m);
  if(!m.near)return;
  for(const x of [-8.635,-5.192,-1.856,1.89,6.412,9.923])m.box(x,11.268,.311,.317,.129,3.141,bottle);
  for(let i=-5;i<=5;i++){
    const x=.823+1.764*i;
    m.box(x,11.983,.087,1.953,3.479,3.592,metal);
    m.beam([x,3.588,12.945],[x,3.957,10.913],.053,metal);
    m.box(x,12.811,.282,.347,3.582,3.676,steel);
    m.box(x,11.882,.25,.306,3.065,3.161,white);
    if(i<5)m.box(x+.866,12.59,1.674,.605,3.412,3.47,0xb5c7bf);
  }
  m.box(.824,12.391,21.967,.116,3.119,3.192,metal);
  for(const x of [-3.591,-2.034])condensers(m,x,11.742,2);
  condensers(m,2.311,11.745,1);
  postGlobe(m,3.747,13.484);
  m.frame(-.843,-10.843,PI,()=>{
    for(let i=0;i<3;i++)for(let j=0;j<5;j++){
      const x=(j-2)*3.25,y=i*3.06+1.291;
      panel(m,x,.059,1.824,y,y+1.686,glass);
      m.box(x,.097,.084,.113,y,y+1.69,metal);
      m.box(x,.112,2.015,.218,y-.15,y,stone);
    }
  });
  for(let j=0;j<3;j++)m.box(-6.532+j*2.184,-7.718,1.514,2.174,11.096,11.491,metal,TEX.panel);
}

// Restaurant looking downriver. The pointed ends straddle a mapped driveway.
// The recessed glazing sits back from the white outer pilotis at street level.
const shell=[
  [-58.51,-9.94],[-57.08,62.24],[-35.19,62.24],[-35.66,35.38],[-34.54,33.65],
  [-32.62,32.7],[25.82,32.7],[29.17,32.05],[32.61,30.16],[50.93,15.06],
  [51.69,14.09],[51.66,12.95],[50.68,12.17],[34.88,11.73],[33.89,11.26],
  [33.96,10.42],[38.27,5.83],[41.85,3.66],[44.36,3.29],[60.55,3.73],
  [63.67,3.23],[68.3,.78],[85.97,-13.77],[87.06,-15.25],[86.44,-16.92],
  [84.75,-17.28],[-50.65,-17.28],[-53.76,-16.49],[-55.92,-14.94],[-57.89,-12.59]
];
const shore=[
  [-57.28,-9.36],[-56.48,33.51],[-35.12,33.51],[-35.12,28.63],[27.49,28.63],
  [31.59,26.07],[44.79,14.51],[31.78,13],[30.64,10.76],[36.61,4.38],[42.67,1.086],
  [60.9,1.454],[65.81,-.832],[81.34,-14.68],[80.54,-16.62],[-50.33,-16.62],[-54.81,-14.9]
];
const tall=[shell[0],shell[1],shell[2],[-36.29,6.95],[-34.12,3.69],[-22.66,3.69],
  [-20.13,1.12],[-20.13,-17.28],...shell.slice(26)];
const light=uv(123.31,93,1.38,22), pearl=0xdce1e1, trim=0x7392ab;

function cap(m,points,y,c,down=false) {
  const p=i=>[points[i][0],y,points[i][1]];
  for(const [a,b,d]of ShapeUtils.triangulateShape(points.map(r=>new Vector2(...r)),[]))
    m.tri(p(a),p(down?b:d),p(down?d:b),c);
}
function sidesOf(m,outline,draw) {
  for(let i=0;i<outline.length;i++)
    edge(m,outline[i],outline[(i+1)%outline.length],w=>draw(w,i));
}
function tier(m,outline,y,b,t,h) {
  sidesOf(m,outline,w=>{
    panel(m,0,0,w,y,b,pearl);
    if(m.near) {
      curtain(m,0,.004,w,b,t,river,Math.max(1,Math.round(w/6.11)),steel,true);
      panel(m,0,.031,w,t+.12,t+.23,trim);
      panel(m,0,.018,w,b-.157,b-.017,metal);
      panel(m,0,.046,w,b+.034,b+.111,steel);
    } else panel(m,0,0,w,b,t,glass);
    panel(m,0,0,w,t,h,white);
    // Break the long rear light at the entrance panel and the wave screens.
    if(w>130) {
      for(const [x,u] of [[-w/2,-20],[-7.92,11.497],[27.556,43.44],[52.419,w/2]])
        panel(m,(x+u)/2,.047,u-x,h-.261,h-.079,0xffffff,light);
    } else if(w>2)panel(m,0,.047,w,h-.261,h-.079,0xffffff,light);
  });
  cap(m,outline,h,0xdadad3);
}
function column(m,x,z,y,h,r) {
  const n=m.near?8:4;
  if(!m.near)return m.ring(x,z,r,r,y,r,r,h,pearl,n,null);
  m.ring(x,z,r,r,y+.19,r,r,h-.233,white,n,null);
  m.ring(x,z,r*1.19,r*1.19,y,r,r,y+.19,metal,n,null);
  m.ring(x,z,r,r,h-.233,r*1.18,r*1.18,h,metal,n,null);
  m.rect(x,z,r*2.14,r*2.14,h);
}
// A screen-space circle is too flat for the stone revetment. Use a deep
// inner ring followed by a rolled rim that catches the low light.
function porthole(m,x,y,z,r,c,outer,n=16) {
  const p=(i,a,d)=>[x+r*a*cos(TAU*i/n),y+r*a*sin(TAU*i/n),z+d];
  for(let i=0;i<n;i++) {
    if(c!=null)m.tri([x,y,z+.024],p(i,.93,.024),p(i+1,.93,.024),c);
    m.face(p(i,.924,.021),p(i+1,.924,.021),p(i+1,.932,.121),p(i,.932,.121),steel);
    m.face(p(i,.932,.121),p(i+1,.932,.121),p(i+1,1.097,.121),p(i,1.097,.121),outer);
    m.face(p(i,1.097,.121),p(i+1,1.097,.121),p(i+1,1.097,-.019),p(i,1.097,-.019),metal);
  }
}
function rail(m,a,b,n) {
  const pt=(q,h)=>a.map((e,i)=>e+(b[i]-e)*q+(i===1?h:0));
  for(const h of [.382,.685,.987])m.beam(pt(0,h),pt(1,h),h>.86?.09:.044,metal);
  for(let i=0;i<=n;i++)m.beam(pt(i/n,0),pt(i/n,1.001),.068,metal);
  edge(m,[a[0],a[2]],[b[0],b[2]],w=>m.rect(0,0,w+.08,.128,Math.max(a[1],b[1])+1.016));
}
function riverWalk(m) {
  // Keep the public path at z=56 open. Two flights reach the glazed
  // terrace from the lawn without flattening the river bank to street level.
  path(m,-1.355,31.489,66.818,5.878,.12,-7.82,0xcaccc8);
  path(m,-.475,49.237,63.456,3.782,-5.64,-8.31,0xb3b5b1);
  m.box(-1.349,34.417,66.816,.106,-8.22,-.068,0xbfc3bf,m.near?TEX.stone:0,1.13,.57);
  m.box(-1.355,34.513,66.79,.278,-.448,.108,pearl);
  for(const x of [-29.18,27.85]) {
    if(!m.near){
      m.face([x-2.161,.09,34.39],[x+2.161,.09,34.39],[x+2.161,-5.61,47.47],[x-2.161,-5.61,47.47],pale);
      continue;
    }
    for(let i=1;i<=36;i++)
      path(m,x,34.422+(i-.5)*.36,4.077,.38,.12-i*.16,-7.046-.019*i,i%2?pale:0xc6c4be);
    for(const s of sides){
      const a=x+s*2.052;
      m.beam([a,.001,34.299],[a,-5.77,47.453],.269,granite);
      rail(m,[a,.159,34.358],[a,-5.604,47.381],11);
    }
  }
  // Turn with the pointed wing. The narrow deck clears the end of the
  // drive between the two tips and is reached from the riverside stairs.
  m.frame(30,30,-.688,()=>{
    path(m,12.236,.9,27.022,7.54,.16,-6.784,0xc3c9c9);
    if(!m.near)return;
    m.box(12.248,4.696,27.006,.117,-6.227,-.198,0xbfc3bf,TEX.stone,1.13,.57);
    m.box(12.23,4.719,27.064,.243,-.46,.133,pearl);
    rail(m,[-1.198,.162,4.587],[25.623,.162,4.587],14);
    rail(m,[25.617,.162,4.443],[25.617,.162,-2.707],4);
    rail(m,[25.471,.162,-2.725],[20.493,.162,-2.725],3);
    for(let j=0;j<5;j++) {
      const x=2.586+j*4.667;
      porthole(m,x,-2.179,4.778,.87,glass,pale);
      panel(m,x,4.825,1.512,-2.237,-2.114,steel);
    }
  });
  if(!m.near)return;
  for(const [a,b] of [[-34.529,-31.235],[-27.126,25.79],[29.903,31.974]])
    rail(m,[a,.131,34.354],[b,.131,34.354],Math.ceil((b-a)/1.871));
  for(let i=0;i<11;i++) {
    const x=-23.886+4.758*i;
    porthole(m,x,-2.795,34.493,.969,glass,pale);
    panel(m,x,34.552,1.643,-2.922,-2.824,steel);
  }
  for(const s of sides) {
    const x=s*24.248,z=43.663;
    m.box(x,z,2.827,1.316,-6.119,-5.176,stone,TEX.stone);
    for(let j=0;j<3;j++)orb(m,x+.778*(j-1),-4.983,z,.567,.693,olive,8,4);
    m.rect(x,z,2.854,1.315,-4.331);
  }
}
function upperDeck(m) {
  // The wing nearest the water is raised over two open rows of supports.
  const over=[[-57.633,33.516],[-57.068,62.221],[-35.195,62.221],[-35.695,33.516]];
  sidesOf(m,over,w=>{
    panel(m,0,0,w,-1.123,.56,pale);
    panel(m,0,0,w,.56,4.343,glass);
    if(m.near)curtain(m,0,.034,w,.59,4.232,river,Math.max(1,Math.round(w/5.363)),metal,true);
  });
  cap(m,over,-1.123,0x809094,true);
  m.block(over,4.348,-1.129);
  for(let j=0;j<4;j++)for(let i=0;i<5;i++){
    const x=-55.551+4.668*i,z=36.18+7.984*j;
    if(m.near||i===0||i===4||j===3)column(m,x,z,-11.017,-1.12,.485);
  }
  for(const x of [-32.538,-26.36,-20.061,-13.763,-7.464,-1.165,5.134,11.433,17.732,24.03,30.329])
    column(m,x,32.248,.095,4.34,.294);
  if(!m.near)return;
  for(let j=0;j<5;j++)m.box(-46.196,36.184+5.998*j,20.968,.439,-1.513,-1.109,metal);
  // Columns follow only the outside of the two tapered noses.
  for(const i of [8,12,18,21]) {
    edge(m,shell[i],shell[i+1],w=>{
      const n=Math.ceil(w/5.44);
      for(let j=0;j<n;j++)column(m,((j+.5)/n-.5)*w,-.568,-5.592,4.341,.259);
    });
  }
}
function collectors(m,x,z,n,w) {
  const a=x-w/2,b=x+w/2;
  for(let i=0;i<n;i++) {
    const p=z+2.607*i,q=p+1.886,low=11.617,h=12.39;
    m.face([a,h,p],[b,h,p],[b,low,q],[a,low,q],0x3c526c);
    m.box(x,p,w+.054,.091,h-.041,h+.034,metal);
    m.box(x,q,w+.053,.1,low-.042,low+.042,metal);
    const j=Math.ceil(w/2.092);
    for(let r=0;r<=j;r++) {
      const t=a+w*r/j;
      m.beam([t,h+.026,p],[t,low+.026,q],.06,steel);
      if(r%3===0||r===j)m.box(t,p,.095,.086,11.48,12.327,granite);
    }
  }
}
function drum(m) {
  const x=-2.59,z=-5.452,n=m.near?36:12;
  m.disc(x,z,10.572,11.383,12.193,white,n);
  m.ring(x,z,10.3,10.3,12.181,11.185,11.185,15.42,glass,n);
  m.disc(x,z,11.682,15.416,16.312,white,n);
  m.disc(x,z,7.306,16.31,17.513,trim,n);
  m.disc(x,z,8.048,17.506,18.56,white,n);
  for(let i=0;i<n;i++) {
    const top=(j,y)=>[x+cos(TAU*j/n)*8.095,y,z+sin(TAU*j/n)*8.095];
    m.face(top(i+1,18.026),top(i,18.026),top(i,18.441),top(i+1,18.441),0xffffff,TEX.tower,light);
  }
  if(!m.near)return;
  for(let i=0;i<n;i++){
    const pos=(j,r,h)=>[x+cos(j*TAU/n)*r,h,z+sin(j*TAU/n)*r];
    const a=pos(i,10.39,12.277),b=pos(i+1,10.39,12.277);
    const c=pos(i+1,11.23,15.34),d=pos(i,11.23,15.34);
    m.face(b,a,d,c,0xffffff,TEX.tower,river);
    m.beam(a,d,.135,metal);
    m.face(pos(i+1,11.701,16.016),pos(i,11.701,16.016),
      pos(i,11.701,16.163),pos(i+1,11.701,16.163),0xffffff,TEX.tower,light);
  }
  collectors(m,-9.73,6.871,8,20.427);
  collectors(m,13.007,4.84,10,16.598);
  collectors(m,28.51,14.425,4,9.481);
  collectors(m,24.51,-13.556,6,17.422);
  collectors(m,46.54,-13.556,5,17.421);
  collectors(m,61.66,-13.556,4,8.426);
  m.box(-28.456,13.938,7.772,17.21,11.484,11.74,white);
  m.box(-28.466,13.926,7.208,16.746,11.742,11.804,0x72934e);
  for(let i=0;i<6;i++) {
    const z=5.825+i*9.68;
    m.box(-48.648,z,2.525,1.623,15.302,16.593,metal,TEX.panel,.508,.368);
    m.box(-48.648,z,2.863,1.961,16.593,16.748,white);
  }
  for(let i=0;i<9;i++) {
    const x=-17.114+i*5.72;
    m.box(x,29.367,2.183,1.557,11.432,12.486,stone);
    m.box(x,29.367,2.446,1.865,12.477,12.628,pearl);
  }
}
function waveScreen(m,x,w,n) {
  const navy=0x274775;
  const bend=t=>.483*sin(t*TAU+1.021);
  const p=(u,t,d)=>[x+u+bend(t),.213+11.482*t,1.052+d-.243*cos(t*PI)];
  const bands=m.near?13:4;
  for(let j=0;j<bands;j++){
    const a=j/bands,b=(j+1)/bands;
    m.face(p(-w/2,a,0),p(w/2,a,0),p(w/2,b,0),p(-w/2,b,0),navy);
    for(const s of sides)m.face(p(s*w/2,a,0),p(s*w/2,b,0),p(s*w/2,b,-1.1),p(s*w/2,a,-1.1),trim);
    if(m.near)for(let i=0;i<n;i++) {
      const u=w*((i+.5)/n-.5);
      m.face(p(u-.082,a,.033),p(u+.082,a,.033),p(u+.082,b,.033),p(u-.082,b,.033),0xffffff,TEX.tower,light);
    }
  }
  m.rect(x,.649,w+.926,1.54,11.691);
}
function forecourt(m) {
  const canopy=[[10.78,-17.24],[10.63,-24.67],[4.12,-24.79],[-1.26,-26.36],
    [-4.42,-26.35],[-9.3,-24.8],[-15.7,-24.67],[-15.56,-17.24]];
  path(m,.02,-24.12,96.22,15.009,.12,-1.916,0xbabbb7);
  path(m,-2.47,-20.631,25.48,8.254,.28,-.246,pale);
  cap(m,canopy,5.439,trim);
  cap(m,canopy,4.148,pale,true);
  sidesOf(m,canopy,w=>{
    panel(m,0,0,w,4.148,5.439,pearl);
    if(m.near) {
      panel(m,0,.035,w,4.275,4.938,trim);
      panel(m,0,.061,w,4.812,5.024,0xffffff,light);
      panel(m,0,.033,w,5.178,5.251,metal);
    }
  });
  m.block(canopy,5.44,4.148);
  for(const x of [-14.271,-8.443,3.384,9.238])column(m,x,-23.597,.226,4.17,.362);
  m.frame(-2.466,-16.623,PI,()=>{
    // The little white maritime emblem is reconstructed from a night view.
    m.box(0,1.018,16.048,.932,5.439,11.879,0x335360);
    panel(m,0,1.532,13.614,6.661,8.851,0xffffff,fish);
    waveScreen(m,28.597,9.952,12);
    for(const s of sides)waveScreen(m,-33.711+s*4.786,3.316,4);
    panel(m,-33.711,.759,6.624,4.407,11.64,0x4d7563);
    if(!m.near)return;
    for(const [x,h,r]of [[25.52,2.103,.648],[26.819,5.988,.968],[30.296,4.078,.772],
      [29.481,8.161,.837],[31.756,10.169,.436],[27.105,9.65,.327]])
      porthole(m,x,h,1.317,r,null,white,14);
    for(let i=0;i<52;i++){
      const u=Math.sin((i+1)*7.44)*7.472,h=5.823+5.612*((i*17)%53)/53;
      if((h>6.304 && h<9.11)||(Math.abs(u)<1.72&&h>=8.96))continue;
      panel(m,u,1.548,.096,h,h+.097,0xffffff,light);
    }
    for(const s of sides) {
      const a=(x,y)=>[x*s,y,1.579];
      m.tri(a(0,9.15),a(1.291,9.684),a(.497,9.691),white);
      m.tri(a(.083,9.55),a(1.066,10.078),a(.131,10.856),white);
      m.tri(a(.152,10.777),a(.561,11.071),a(.404,10.392),white);
      m.box(s*4.929,.297,.311,.393,.248,4.13,metal);
      panel(m,s*2.427,.264,4.547,3.941,4.083,0xffffff,uv(133,184.2,14,2.1));
      m.rect(s*2.494,.231,5.179,.478,4.137);
      doors(m,s*2.424,.119,4.457,.29,3.813,0x8a8b80,4,true);
    }
    for(let i=-4;i<=4;i++){
      m.disc(i*2.482,5.741,.249,4.09,4.159,white,8);
      m.disc(i*2.482,5.741,.183,4.044,4.102,0xf7eace,9);
    }
  });
  if(!m.near)return;
  for(const x of [-19.363,17.451]) {
    pier(m,x,-23.016,3.876,1.61,.12,.742,stone,TEX.stone);
    m.box(x,-23.016,3.968,1.674,.65,.816,pearl);
    for(let i=-1;i<=1;i++)orb(m,x+i*1.122,1.044,-23.016,.656,.613,olive,9,5);
    m.rect(x,-23.016,3.962,1.668,1.703);
  }
  for(let i=0;i<11;i++) {
    const x=-42.951+i*8.63;
    for(let j=0;j<13;j++)panelGrate(m,x-.791+.126*j,-30.87,.06,.341,.151);
  }
}
export function taedongFish(m) {
  sidesOf(m,shore,w=>{
    panel(m,0,0,w,-8.487,.477,0xb3bbc1);
    if(m.near)m.wall([-w*.5,-7.576,.047],[w*.5,-7.576,.047],[-w*.5,-.194,.047],[w*.5,-.194,.047],
      0xb6baba,TEX.stone,w/1.295,12);
    curtain(m,0,.021,w,.477,4.342,river,Math.max(1,Math.round(w/6.272)),steel,true);
  });
  m.block(shore,4.347);
  const outline=m.near?shell:shell.filter((_,i)=>![4,7,9,11,12,14,16,17,20,22,24,27,29].includes(i));
  cap(m,outline,4.34,0x89989e,true);
  tier(m,outline,4.34,5.917,8.837,11.512);
  m.block(shell,11.512,4.34);
  tier(m,tall,11.509,11.867,14.058,15.397);
  m.block(tall,15.397,11.509);
  upperDeck(m);
  riverWalk(m);
  drum(m);
  forecourt(m);
}
