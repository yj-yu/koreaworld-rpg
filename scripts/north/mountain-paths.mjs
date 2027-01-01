// Sangwon valley, Puryongdae and Simwon. Local metres, +Z to the front.
// Measured lintels, tree dimensions and falls use the AKS records cited below.
// The missing elevations, relief carving, trail and rock profiles are estimates.
import { PI, TAU, TEX, abs, cos, max, min, mix, round, sin, tint } from './model-kit.mjs';
import { templeCraft } from './temples.mjs';

const { at, roof, stair, panel, brackets, gardenPine }=templeCraft;
const sides=[-1,1], axes=[0,90,180,270];
const stone=0xb0a28a, cap=0xcbbca4, slate=0x4d504d, red=0x8b392a, cedar=0x6e3b28;
const umber=0x4a2c21, teal=0x39534b, jade=0x557060, gold=0xc69a55, lime=0xe6dfd0;
const up=(p,h)=>[p[0],p[1]+h,p[2]];
const noise=t=>sin(13.81*t+1.906*cos(t*2.28));

function patch(x,y,w,h) {
  const p=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const flower=patch(4,4,53,128), diamond=patch(61,4,53,128), lattice=patch(172,66,43,65);
const plaster=patch(219,66,32,65),lotus=patch(121,4,128,32),ends=patch(121,41,128,20);
const endBlock=patch(120,67,46,63);
const jet=[TEX.arch,167,208,39,42];
const granite=patch(168,138,83,63),spray=patch(...jet.slice(1)),pool=patch(212,208,40,42);
function plaque(m,index,z,y,w) {
  if(!m.near||index==null)return;
  const h=w*.347,uv=patch(4+80*(index%2),138+29*Math.floor(index/2),76,27);
  m.box(0,z,w+.106,.136,y-.053,y+h+.053,0x975633);
  panel(m,0,z+.092,w,y,y+h,uv);
  for(const s of sides)m.box(s*(w/2+.031),z+.084,.064,.06,y-.026,y+h+.026,gold);
}

function surface(m,x,z,w,d,y,c,uv) {
  const a=[x-w/2,y,z+d/2],b=[x+w/2,y,z+d/2],u=[x+w/2,y,z-d/2],v=[x-w/2,y,z-d/2];
  m.face(a,b,u,v,c,uv?TEX.arch:0,uv);
}
function apron(m,x,z,w,d,y,t,color=cap) {
  m.box(x,z,w,d,y-.23,t,stone,TEX.stone,1.339,.387,color);
  m.tread(x,z,w,d,t);
}

// A worn, irregular edge prevents the earth from ending in a ruler-straight
// line in front of the visitor. The paving lies flush with the terrain.
function earth(m,x,z,w,d,y,c) {
  const n=m.near?43:17;
  const rim=i=>{
    const a=i*TAU/n,r=1+.041*noise(i%n);
    const round=v=>Math.sign(v)*Math.pow(abs(v),.583);
    return [x+w*.5*r*round(cos(a)),y,z+d*.5*r*round(sin(a))];
  };
  for(let i=0;i<n;i++){
    const a=rim(i),b=rim(i+1);
    m.tri([x,y,z],a,b,c);
    if(!m.near)continue;
    const p=mix(a,b,.347);
    p[2]+=(p[2]-z)*.051;
    p[0]+=(p[0]-x)*.068;
    m.tri(a,p,b,tint(c,.912+.036*noise(i)));
  }
}

function flagstones(m,x,z,toX,toZ,y,n,w) {
  if(!m.near)return;
  const a=Math.atan2(x-toX,toZ-z);
  const step=Math.hypot(toX-x,toZ-z)/n;
  m.frame(x,z,a,()=>{
    for(let i=0;i<n;i++){
      const u=.173*noise(i)+sin(i*.683)*.207,v=step*(i+.5);
      const q=w*(.856+.133*noise(i*.741)),h=.403*step;
      const p=(s,f)=>[u+s*q*.5,y,v+f*h];
      const c=tint(0xc5b395,.99+.061*noise(i));
      m.face(p(-1,.841),p(.95,1),p(.912,-.79),p(-.841,-.969),c,TEX.arch,granite);
      m.tri(p(-1,.841),p(-.841,-.969),p(-1.173,-.563),tint(c,.819));
    }
  });
}

// Offset stones, darker at the base, with narrow return faces over the joints.
function revet(m,w,z,y,t,seed) {
  m.box(0,z-.126,w,.234,y-.23,t-.083,0x756757);
  m.box(0,z-.069,w+.043,.389,t-.093,t,cap);
  if(!m.near)return;
  const n=max(1,round((t-y)/.327));
  for(let j=0;j<n;j++){
    let a=-w/2;
    const k=max(2,round(w/.787)+j%2),h=(t-y-.087)/n;
    for(let i=0;i<k;i++){
      const r=seed+j*37+i,q=noise(r);
      const b=i===k-1?w/2:w*((i+1)/k-.5)+q*.159;
      const v=z+.063+.038*noise(r*1.45),u=y+j*h;
      const c=tint(0xc3b59f,1.19+.124*q-.07*(n-j));
      const p=[a+.026,u+.019,v],s=[b-.034,u+.027,v-.031*q];
      const l=[a+.057,u+h-.018,v+.017],e=[b-.052,u+h-.021,v-.023*q];
      m.face(p,s,e,l,c,TEX.arch,granite);
      m.face(l,e,[b-.016,e[1]+.026,z-.021],[a+.038,l[1]+.026,z-.019],tint(c,.9));
      m.face(s,[b,s[1],z-.035],[b,e[1],z-.035],e,tint(c,.69));
      a=b;
    }
  }
}

function column(m,x,z,r,y,t,c,free=false,entasis=false) {
  if(free)m.rect(x,z,r*2.134,r*2.134,t);
  const h=t-y;
  if(!m.near)return m.box(x,z,r*2,r*2,y,t,c);
  m.box(x,z,r*2.385,r*2.385,y-.06,y+.134,stone);
  if(entasis){
    m.ring(x,z,r,r,y+.121,1.115*r,1.115*r,y+h*.391,c,10,null);
    m.ring(x,z,1.115*r,1.115*r,y+h*.391,.909*r,.909*r,t,c,10,null);
  } else m.ring(x,z,r*1.055,r*1.055,y+.121,.976*r,.976*r,t,c,9,null);
  m.ring(x,z,r*1.08,r*1.08,t-.272,r*1.06,r*1.06,t-.199,0xaf7744,9,null);
  m.ring(x,z,r*1.112,r*1.112,t-.199,r*1.081,r*1.081,t-.044,teal,9,null);
  m.box(x,z,r*2.467,r*2.467,t-.054,t+.085,red);
}

function leaf(m,x,z,w,y,t,uv,c=0xffffff) {
  m.box(x,z,w,.111,y,t,uv===lattice?0x965c29:umber);
  if(!m.near)return;
  panel(m,x,z+.083,w-.057,y+.034,t-.051,uv,c);
  const sign=x<0?1:-1;
  if(abs(x)<w){
    const u=x+sign*(w/2-.067),v=y+(t-y)*.412;
    m.box(u,z+.094,.073,.052,v-.103,v+.086,0x302722);
    m.box(u,z+.138,.041,.051,v-.076,v+.045,0x9b8656);
  }
}

function wall(m,x,z,w,y,t,doors,uv,open=false) {
  const size=w-.393;
  m.box(x,z,w-.12,.145,y,t,lime);
  if(!m.near){
    if(doors)m.box(x,z+.173,size,.177,y+.133,t-.107,uv===lattice?0xb49358:0x71422d);
    return;
  }
  panel(m,x,z+.096,w-.144,y+.051,t-.054,plaster);
  if(!doors)return;
  const top=t-.103,low=y+.131;
  const width=size/doors;
  m.box(x,z+.121,size+.148,.124,low-.043,top+.067,cedar);
  if(open)m.box(x,z+.221,size-.077,.067,low+.032,top-.024,0x211b19);
  for(let j=0;j<doors;j++){
    const u=x+(j-(doors-1)/2)*width;
    if(open&&j>0&&j<doors-1){
      const s=j<doors/2?-1:1;
      at(m,x+s*width,z+.305,-s*82,()=>{
        leaf(m,-s*width*.5,0,width-.016,low,top,uv);
        m.rect(-s*width*.5,0,width-.016,.127,top);
      });
    } else leaf(m,u,z+.258,width-.018,low,top,uv);
  }
}

function sidesOfHall(m,w,d,y,t,span,modest=false,endBays=3){
  at(m,0,0,180,()=>{
    for(let i=0;i<span;i++){
      const x=((i+.5)/span-.5)*w;
      m.box(x,d/2,w/span,.14,y,t,lime);
      if(m.near)panel(m,x,d/2+.092,w/span-.06,y+.132,t-.042,plaster);
      if(i)column(m,(i/span-.5)*w,d/2,.169,y,t,red);
    }
    m.box(0,d/2,w,.211,y+.431,y+.524,cedar);
    m.box(0,d/2,w,.216,t-.207,t-.084,red);
  });
  for(const s of sides)at(m,0,0,s*90,()=>{
    m.box(0,w/2,d,.14,y,t,lime);
    if(!m.near)return;
    for(let i=0;i<endBays;i++){
      const x=d*((i+.5)/endBays-.5);
      panel(m,x,w/2+.099,d/endBays-.027,y+.064,t-.057,plaster);
      if(i)m.box(d*(i/endBays-.5),w/2,.125,.235,y,t,red);
    }
    m.box(0,w/2,d,.225,y+.006,y+.127,red);
    m.box(0,w/2,d,.231,t-.227,t-.11,cedar);
    if(!modest)leaf(m,s*d*.331,w/2+.143,min(d*.219,1.227),y+.175,t-.277,lattice,0xe2d5b9);
  });
}

// Separate timber lintels and exposed end-grain under each eave. The short
// eaves have fewer rafters so the 2 cm packed mesh retains their widths.
function eaves(m,w,d,y,h,shade) {
  const fine=w>10.7&&d>7.5;
  roof(m,w,d,y,h,{color:shade,fine});
  if(!m.near||fine)return;
  for(const k of axes)at(m,0,0,k,()=>{
    const n=k%180?4:6,W=(k%180?d:w)/2,D=(k%180?w:d)/2;
    const p=s=>[W*s,y+.22*h*s**4,D+.025];
    for(let i=0;i<n;i++){
      const s=2*i/n-1,r=s+2/n,a=p(s),b=p(r);
      m.face(up(a,-.197),up(b,-.197),b,a,0xeee1c6,TEX.arch,ends);
      for(let j=0;j<5;j++){
        const v=mix(a,b,(j+.5)/5);
        m.beam([v[0]*.65,y-.691,D*.65],up(v,-.168),.081,0x764128);
      }
    }
  });
}

function corbels(m,w,d,n,y,t,style) {
  m.box(0,0,w+.611,d+.515,t-.698,t+.127,0x5a4430);
  for(const k of axes)at(m,0,0,k,()=>{
    const W=k%180?d:w,D=k%180?w:d,N=k%180?3:n;
    if(k===180&&style==='veranda'){
      m.box(0,D/2,W,.427,y,t-.411,cedar);
      return;
    }
    const front=style==='veranda'&&k===0;
    const full=(style==='compound'||style==='ornate')&&k===0;
    if(front){
      m.box(0,D/2,W+.422,.443,y,t-.751,0x61442b);
      if(m.near){
        for(let i=-2;i<=2;i++)panel(m,i*W/5,D/2+.253,W/5,y,y+.281,lotus);
        for(const s of [-2,1,2]){
          const x=s*W/5;
          m.beam([x-.367,y+.701,D/2+.393],[x,y+.305,D/2+.391],.148,cedar);
          m.beam([x,y+.305,D/2+.391],[x+.367,y+.701,D/2+.393],.148,cedar);
          petals(m,x,D/2+.448,y+.526,.245,s);
        }
      }
    } else brackets(m,W,D/2,N,y,t-.578,full);
    if(!m.near)return;
    // Two corbels share the span over the omitted front post.
    const posts=[-2.5,-1.5,-5/6,-1/6,.5,1.5,2.5];
    const count=style==='compound'?(k%180?7:10):front?posts.length:style==='ornate'?4:N;
    for(let i=0;i<count;i++){
      const x=front?W*posts[i]/5:W*((i+.5)/count-.5);
      const z=D/2+.119,b=y+.278;
      m.box(x,z,.247,.592,b,t-.677,teal);
      for(let j=0;j<3;j++){
        const Y=b+(t-.643-b)*(j+.411)/3,v=D/2+.424+j*.189;
        const c=j===1?red:0x8a5b32;
        m.beam([x,Y+.048,D/2+.163],[x,Y-.052,v],.147,c);
        const a=[x-.259-j*.046,Y+.041,v-.176],e=[x+.259+j*.046,Y+.041,v-.176];
        m.beam(a,e,.095,teal);
        if(full||style==='veranda')m.box(x,v,.143,.127,Y-.123,Y+.004,gold);
        if(front)panel(m,x,v+.089,.221,Y-.131,Y+.094,endBlock);
      }
    }
  });
}


// Spreading branches on a red pine and upward, fan-like sprays on a ginkgo.
// At Sangwon the two trees have separate published trunk measurements.
function tuft(m,x,z,y,rx,rz,h,c,seed,stonework=false) {
  const n=m.near?7:5;
  const p=(i,k)=>{
    const a=TAU*i/n+seed,r=(1+.173*noise(i%n+seed))*(k?.719:1);
    return [x+rx*(r*cos(a)+.129*k),y+h*((k?.76:.159)+.177*cos(a*3+seed)),z+rz*r*sin(a)];
  };
  const base=[x-.134*rx,y-h*(stonework?.48:.29),z+.1*rz],top=[x+.176*rx,y+h,z-.097*rz];
  for(let i=0;i<n;i++){
    const a=p(i,0),b=p(i+1,0),u=p(i,1),v=p(i+1,1);
    m.tri(a,b,base,tint(c,.757));
    m.face(a,b,v,u,tint(c,.962+.124*noise(i+seed)),stonework?TEX.arch:0,stonework?granite:undefined);
    m.tri(u,v,top,tint(c,1.08));
  }
}

function ancient(m,x,z,y,ginkgo) {
  const h=ginkgo?18:15,r=(ginkgo?1.6:3.07)/TAU,root=(ginkgo?2.02:3.82)/TAU;
  const bark=ginkgo?0x62543e:0x7e4c31;
  m.rect(x,z,2*root,2*root,y+h*.778);
  m.ring(x,z,root,root,y-.16,r,r,y+1.325,bark,10,null);
  const trunk=[[x,y+1.325,z],[x+.145,y+3.71,z-.182],[x-.269,y+7.431,z+.496],
    [x+.242,y+h*.703,z+.371],[x+.466,y+h*.939,z+.211]];
  for(let i=0;i<4;i++)m.beam(trunk[i],trunk[i+1],r*(1.901-i*.426),bark,9);
  if(m.near)for(let i=0;i<7;i++){
    const a=i*TAU/7;
    m.beam([x+r*cos(a),y+.34,z+r*sin(a)],[x+3.79*r*cos(a),y-.034,z+3.79*r*sin(a)],.187,bark,6);
  }
  const count=m.near?(ginkgo?17:14):5;
  for(let i=0;i<count;i++) {
    const t=i/(count-1),q=2.391*i;
    const v=(ginkgo?3.376:3.838)*(1-.677*t*t);
    const b=y+h*((ginkgo?.398:.458)+.439*t);
    const p=[x+v*cos(q),b,z+v*sin(q)];
    const from=trunk[min(3,1+Math.floor(t*3))];
    const joint=mix(from,p,.525);
    joint[1]-=ginkgo?.244:.432;
    const c=tint(ginkgo?[0xb7922e,0xbd9932,0xd0ad3f,0xaa9a3b][i%4]:[0x465934,0x344d2f,0x354a2d][i%3],1+.091*noise(i));
    if(m.near){
      m.beam(from,joint,r*.769,bark,6);
      m.beam(joint,p,r*.448,bark,5);
    } else m.beam(from,p,r*.709,bark);
    const a=(ginkgo?2.361:2.237)*(1-.268*t);
    tuft(m,p[0],p[2],b-.284,a,a*.92,ginkgo?1.967:1.138,c,q);
    if(m.near){
      const end=[p[0]+.87*sin(q),b+1.12,p[2]-.904*cos(q)];
      m.beam(p,end,.109,bark);
      tuft(m,end[0],end[2],end[1]-.364,a*.593,a*.616,1.209,tint(c,1.081),2*q+1);
    }
  }
  tuft(m,x+.477,z+.21,y+h-1.534,1.535,1.448,1.534,ginkgo?0xcfa540:0x485733,1);
  if(m.near&&ginkgo)for(let i=0;i<128;i++){
    const a=i*2.37,r=1.036+3.23*(1+noise(i*7.5))*.5;
    const u=x+r*cos(a),v=z+r*sin(a);
    m.tri([u-.084,y+.026,v],[u+.088,y+.046,v+.069],[u+.027,y+.051,v-.085],i%3?0xaa8528:0xe1b748);
  }
}
function woods(m,x,z,y,angle,n,seed,autumn=false) {
  at(m,x,z,angle,()=>{
    for(let i=0;i<n;i+=m.near?1:3){
      const a=seed+i*1.811,u=(i-(n-1)*.5)*2.679,v=1.311*noise(a*3);
      const h=6.161+1.716*noise(a),b=y+h*.62;
      const c=tint(autumn?[0x9b4a2e,0x79532b,0x5e6335,0x8c813a][i%4]:0x496333,1+.185*noise(i+seed));
      m.beam([u,y-.74,v],[u+.3,b+.26,v+.141],.275,cedar,5);
      m.rect(u,v,.281,.281,b+.15);
      if(!m.near){
        m.ring(u,v,4.382,3.441,b-.496,1.978,1.896,y+h,c,5);
        continue;
      }
      tuft(m,u,v,b-.837,2.337,2.316,h*.459,c,a);
      const p=[u+.4,b-1.343,v],q=[u+1.558*cos(a),b+.196,v+1.555*sin(a)];
      m.beam(p,q,.161,cedar);
      tuft(m,q[0],q[2],q[1]-.718,1.879,1.712,1.948,tint(c,1.155),2*a);
    }
  });
}

function shrubs(m,x,z,y,angle,n,seed) {
  at(m,x,z,angle,()=>{
    for(let i=0;i<n;i+=m.near?1:2){
      const a=i*1.573+seed,u=(i-(n-1)/2)*1.044,v=.183*sin(a);
      const c=tint(0x626a3c,1+.159*noise(a)),h=.937+.186*noise(a+2);
      tuft(m,u,v,y,m.near?.88:1.358,.737,h,c,a);
      if(m.near)tuft(m,u+.418,v+.378,y,.642,.473,h*.58,0x757c45,a+1);
    }
  });
}

// Subsidiary chambers have restrained detailing and a narrow front step.
function chamber(m,w,d,n,y,id,{gable=false,gilded=false}={}) {
  const W=w*.696,D=d*.667,t=y+.349,head=t+2.528,eave=head+1.346;
  apron(m,0,0,W+1.248,D+1.28,y-.117,t);
  stair(m,0,D/2+.64,min(2.42,W*.56),y,t,2,.389);
  m.rect(0,0,W+.345,D+.529,eave+1.582);
  m.box(0,0,W-.073,D-.049,t,head+.045,lime);
  m.box(0,0,W+.142,D+.147,t,t+.081,cedar);
  for(let i=0;i<=n;i++){
    const x=(i/n-.5)*W;
    for(const s of sides)column(m,x,s*D/2,n===1&&gilded?.287:.154,t,head+.044,red);
    if(i===n)continue;
    const u=x+W/(2*n),width=W/n;
    if(n>1&&i!==Math.floor(n/2)){
      wall(m,u,D/2,width,t,head,0,lattice);
      if(m.near)panel(m,u,D/2+.144,width*.435,t+.772,head-.426,lattice,0xe0ca9a);
    } else wall(m,u,D/2,width,t,head,n===1?4:2,lattice,gilded);
  }
  m.box(0,0,W+.243,D+.56,head-.021,eave-.396,0x61372c);
  m.box(0,0,W+.737,D+.832,eave-.566,eave+.291,teal);
  brackets(m,W,D/2,n,head,eave-.513,gilded);
  if(m.near)for(const s of sides) {
    m.box(s*W/2,0,.163,D,head-.196,head-.082,cedar);
    column(m,s*W/2,0,.127,t,head,red);
  }
  plaque(m,id,D/2+.986,head+.147,min(1.723,W*.52));
  if(gilded)eaves(m,w,d,eave,1.826,0x555653);
  else roof(m,w,d,eave,min(1.97,w*.223),{color:0x55585b,gable});
}

// Open square slot below the upper storey. Floor contact stays on the stone
// stair, while the gallery, rails and overhead beams block only at their height.
function gallery(m) {
  const w=8.013,d=4.237,y=4.118,head=y+2.341,eave=head+1.435;
  const floor=1.26;
  for(const s of sides){
    for(const a of [0,180])at(m,0,0,a,()=>{
      for(const x of [s*w/2,s*w/6]){
        m.box(x,d/2,.48,.517,-.232,floor+.211,stone);
        column(m,x,d/2,.186,floor+.211,y-.191,red,true);
        column(m,x,d/2,.167,y,head,red);
      }
    });
    m.box(s*2.704,0,2.349,d,-.249,floor,stone);
    m.rect(s*2.704,0,2.352,d,floor);
    m.box(s*2.702,0,2.351,d-.153,floor,y-.284,0xaf9c80);
    m.rect(s*2.702,0,2.351,d-.149,y-.248);
  }
  m.box(0,0,w+.856,d+.919,y-.237,y,cedar);
  m.rect(0,0,w+.861,d+.92,eave+1.802,y-.322);
  for(const k of axes)at(m,0,0,k,()=>{
    const W=k%180?d:w,D=k%180?w:d;
    const n=k%180?2:3,b=D/2+.246;
    m.box(0,b,W+.435,.155,y+.027,y+.164,red);
    m.box(0,b,W+.468,.124,y+.726,y+.823,cedar);
    if(m.near)for(let i=0;i<n*4;i++){
      const x=(W+.37)*((i+.5)/(n*4)-.5);
      m.box(x,b,.104,.121,y+.135,y+.781,i%4===0?red:teal);
    }
    brackets(m,W,D/2,n,head,eave-.613,false);
  });
  m.box(0,0,w+.816,d+.735,eave-.73,eave+.136,teal);
  plaque(m,4,d/2+.963,head+.097,1.987);
  roof(m,10.806,6.633,eave,2.054,{color:0x515455});
}


// Simwon. The four distinctive corner figures are seated on the outer
// corbels, each lifting one arm to the diagonal timber above it.
function monkey(m,x,z,y,angle) {
  at(m,x,z,angle,()=>{
    const clay=0x927457,bark=0x72543d;
    m.box(0,0,.419,.498,y-.147,y+.031,0x845735);
    m.ring(0,0,.151,.13,y,.114,.109,y+.37,bark,7,null);
    m.ring(0,.033,.127,.113,y+.329,.148,.13,y+.521,clay,8,null);
    m.ring(0,.033,.148,.13,y+.521,.07,.08,y+.617,bark,8);
    m.ring(0,.146,.084,.056,y+.365,.104,.055,y+.447,0xb98d5f,6);
    for(const s of sides){
      m.disc(s*.056,.154,.028,y+.481,y+.516,0x443429,5);
      m.disc(s*.144,.014,.046,y+.409,y+.509,clay,6);
      m.beam([s*.095,y+.09,0],[s*.174,y+.192,.124],.108,bark,6);
      m.beam([s*.174,y+.192,.124],[s*.112,y+.044,.192],.09,clay,6);
    }
    m.beam([.097,y+.331,.023],[.211,y+.502,.086],.092,clay,6);
    m.beam([.211,y+.502,.086],[.135,y+.743,.139],.081,clay,6);
    m.disc(.135,.139,.067,y+.701,y+.81,clay,6);
    m.beam([-.087,y+.311,.062],[-.222,y+.222,.157],.083,bark,6);
    m.beam([-.222,y+.222,.157],[-.125,y+.091,.198],.068,clay,6);
  });
}
function petals(m,x,z,y,r,seed) {
  const c=seed%2?0xd9af71:0xd2825a;
  for(let j=0;j<7;j++){
    const a=TAU*j/7+seed*.216;
    const p=(t,d,b)=>[x+r*d*cos(a+t),y+r*d*sin(a+t),z+b];
    const u=p(-.415,.584,.036),v=p(.415,.584,.036),q=p(0,1,.066),e=p(0,.07,.126);
    m.tri(u,q,e,tint(c,.89));m.tri(e,q,v,c);
  }
  m.box(x,z+.127,.088,.045,y-.044,y+.044,0x975330);
}

function pogwang(m,y) {
  const w=12.59,d=7.584,floor=y+.721,head=floor+3.113,eave=head+2.141;
  const W=17.717,D=11.642;
  apron(m,0,0,w+2.104,d+2.216,y,floor);
  revet(m,w+2.004,(d+2.216)/2,y,floor,2);
  stair(m,0,(d+2.216)/2+.055,3.15,y,floor,4,.397);
  m.box(0,0,w+.383,d+.431,floor,floor+.129,cedar);
  m.box(0,0,w-.088,d-.12,floor+.108,head+.094,0xb3a790);
  m.box(0,0,w+.479,d+.49,head-.064,eave-.317,0x49372b);
  m.rect(0,0,w+.496,d+.688,eave+2.876);
  sidesOfHall(m,w,d,floor+.107,head,3);
  for(const s of sides)for(const q of sides){
    const x=s*w/2,z=q*d/2;
    column(m,x,z,.236,floor,head+.092,0x704433,false,true);
    if(m.near){
      const a=[x,eave-1.181,z],b=[s*(w/2+1.649),eave-.49,q*(d/2+1.496)];
      m.beam(a,b,.228,teal);
      m.beam([x,head+.548,z],[s*(w/2+.981),head+.749,q*(d/2+.881)],.263,0x7b5031);
      monkey(m,x+s*.881,z+q*.767,head+.838,Math.atan2(-s,q)*180/PI);
    }
  }
  for(const s of sides)column(m,s*w/6,d/2,.235,floor,head+.092,0x663d2c,false,true);
  for(let i=-1;i<=1;i++){
    const x=i*w/3;
    wall(m,x,d/2,w/3,floor+.105,head,4,i===0?flower:diamond);
    if(m.near&&i===0)for(let j=0;j<4;j++){
      const u=(j-1.5)*(w/3-.393)/4;
      for(let k=0;k<4;k++)petals(m,u,d/2+.35,floor+.988+k*.457,.176,j+k);
    }
  }
  m.box(0,d/2,w+.121,.484,head-.114,head+.031,red);
  corbels(m,w,d,3,head,eave,'compound');
  plaque(m,3,d/2+1.211,head+.829,1.947);
  eaves(m,W,D,eave,2.976,0x535453);
}

// Two octagonal roofs separated by a short neck, above a round relic chamber.
function reliquary(m,x,z,y) {
  at(m,x,z,0,()=>{
    m.box(0,0,1.642,1.591,y-.089,y+.158,stone);
    const first=[[.158,.753],[.252,.692],[.334,.707],[.419,.576],[.718,.563],
      [.78,.625],[.879,.566],[.942,.327],[1.111,.419],[1.306,.433],[1.453,.312]];
    for(let j=1;j<first.length;j++){
      const [a,r]=first[j-1],[b,d]=first[j];
      m.ring(0,0,r,r,y+a,d,d,y+b,j%2?0x948f80:0xa19988,8,null);
    }
    for(const [v,r] of [[1.454,.744],[2.099,.521]]){
      for(let i=0;i<8;i++){
        const a=i*TAU/8,b=(i+1)*TAU/8;
        const p=(t,k,h)=>[r*k*cos(t),y+v+h,r*k*sin(t)];
        const u=p(a,1,.154),q=p(b,1,.154),e=p(a,.344,.301),t=p(b,.344,.301);
        const c=p((a+b)/2,.924,.098);
        m.tri(u,c,e,0x838173);
        m.tri(e,c,t,0x908d7a);
        m.tri(t,c,q,0x898771);
        m.face(up(u,-.113),up(c,-.113),c,u,0x746f62);
        m.face(up(c,-.113),up(q,-.113),q,c,0x706d5c);
        m.tri(up(u,-.107),up(q,-.107),[0,y+v-.036,0],0x827f6d);
      }
      m.disc(0,0,r*.373,y+v+.237,y+v+.352,0x918b78,8);
    }
    m.ring(0,0,.212,.212,y+1.761,.257,.257,y+2.179,0x88846f,8);
    m.ring(0,0,.103,.103,y+2.437,.201,.201,y+2.553,0x6e705c,8,null);
    m.ring(0,0,.201,.201,y+2.553,.07,.07,y+2.721,0x797767,8);
    m.rect(0,0,1.644,1.61,y+2.721);
  });
}

function peach(m,x,z,y) {
  const wood=0x594536;
  m.beam([x,y-.292,z],[x-.13,y+1.493,z+.17],.319,wood,7);
  m.rect(x,z,.446,.426,y+3.121);
  for(let i=0;i<(m.near?9:4);i++){
    const a=i*TAU*.369,d=1.338+.565*sin(i*1.479);
    const u=x+d*cos(a),v=z+d*sin(a),t=y+2.532+.724*sin(a*.695+i*.462);
    const p=[u,t,v],b=[x-.152+d*cos(a)*.528,y+1.687+.391*noise(a),z+.109+d*sin(a)*.564];
    m.beam([x-.117,y+1.194,z+.15],b,.174,wood,5);
    m.beam(b,p,.103,wood);
    tuft(m,u,v,t-.237,1.279,1.047,1.255,tint(0x687843,.996+.139*noise(i)),a);
    if(m.near)for(let j=0;j<3;j++){
      const u=p[0]+.813*cos(a+j*2.4),v=p[2]+.814*sin(a+j*2.4),h=t+.151*cos(i+j);
      m.ring(u,v,.065,.065,h-.056,.049,.056,h+.066,0xb47944,6);
    }
  }
}

export function simwon(m) {
  // AKS E0033885 and E0033886. OSM ways w1562439761 to w1562439765.
  const y=1.26;
  const z=19.68;
  apron(m,-.124,5.341,37.41,28.678,-.263,y,0xb09f80);
  revet(m,37.42,z,0,y,7);
  for(const [x,w] of [[-.886,2.184],[6.263,2.533],[-7.571,2.054]])
    stair(m,x,z+.037,w,0,y,7,.402);
  pogwang(m,y);
  at(m,-.932,19.03,.479,()=>gallery(m));
  at(m,12.5,12.89,89.71,()=>chamber(m,12.862,8.091,3,y,5,{gable:true}));
  at(m,-12.534,11.137,-86.782,()=>chamber(m,8.52,7.378,3,y,6,{gable:true}));
  at(m,31.091,13.459,.48,()=>{
    apron(m,0,0,11.452,8.704,-.46,.163);
    chamber(m,10.81,6.603,3,.163,1,{gilded:true});
  });
  reliquary(m,5.651,7.496,y);
  peach(m,5.925,13.218,y);
  gardenPine(m,-13.239,-2.621,y,6.438,77);
  // The narrow path at the rear follows the contour of the stone wall.
  at(m,0,-8.08,0,()=>{
    m.box(0,0,35.679,.648,y-.33,y+1.577,stone,TEX.stone);
    revet(m,35.624,.33,y,y+1.582,18);
    m.rect(0,0,35.74,.742,y+1.619);
  });
  woods(m,1.613,-12.632,0,0,16,9);
  woods(m,-22.434,8.016,0,90,9,14);
  woods(m,31.782,.14,0,0,7,4);
  shrubs(m,21.099,5.41,0,90,10,5);
  shrubs(m,-13.972,20.677,0,0,6,2);
  for(const s of sides)gardenPine(m,31+s*7.728,10.37,0,6.782+s*.871,86*s);
  earth(m,-1,22,35.77,11.384,.021,0xad9c7f);
  flagstones(m,-.964,29.674,-.944,22.803,.045,9,1.741);
}


// Puryongdae. One painted head projects below each diagonal purlin.
// Antlers, whiskers and open jaws stand out from the tails of the rafters.
function dragon(m,x,z,y,angle,blue) {
  at(m,x,z,angle,()=>{
    const body=blue?0x356e6a:0xb47a35,edge=blue?0x6f9e88:0xdfad53;
    m.beam([0,y+.27,-.29],[0,y+.331,.193],.371,body,7);
    m.beam([0,y+.342,.053],[0,y+.465,.377],.32,edge,7);
    m.beam([0,y+.311,.114],[0,y+.23,.532],.243,body,6);
    m.beam([0,y+.262,.198],[0,y+.313,.53],.174,0xba4a2a,5);
    m.beam([0,y+.419,.13],[0,y+.456,.566],.227,body,6);
    for(const s of sides){
      const a=[s*.103,y+.511,.166],b=[s*.231,y+.71,-.041];
      m.beam(a,b,.082,gold);
      m.beam(b,[s*.196,y+.836,-.223],.064,gold);
      m.beam([s*.194,y+.656,.057],[s*.23,y+.799,.058],.071,gold);
      m.disc(s*.111,.351,.082,y+.462,y+.566,0xdbcb98,7);
      m.disc(s*.137,.403,.05,y+.471,y+.534,0x35291f,6);
      m.beam([s*.052,y+.564,.23],[s*.241,y+.649,.349],.067,edge,5);
      m.beam([s*.078,y+.392,.528],[s*.211,y+.32,.641],.069,edge);
      m.beam([s*.211,y+.32,.641],[s*.344,y+.415,.532],.052,edge);
      m.beam([s*.079,y+.373,.442],[s*.087,y+.296,.461],.061,0xe6d196);
    }
    for(let j=-1;j<=1;j++)
      m.beam([j*.067,y+.185,.415],[j*.134,y-.072,.248],.063,0xac4f2f);
  });
}

function boulder(m,x,z,y,w,d,h,c,seed) {
  tuft(m,x,z,y,w,d,h,c,seed,true);
  const a=seed*1.314;
  m.block(Array.from({length:7},(_,i)=>[x+w*.913*cos(a+i*TAU/7),z+d*.913*sin(a+i*TAU/7)]),y+h);
}

function porch(m,w,d,t,head) {
  const z=d/2-1.687;
  const step=w/5;
  // The doors stand a full bay behind the outer row of posts.
  const rear=-d/2;
  m.rect(0,(z+rear)/2+.097,w+.398,z-rear+.521,head+3.688);
  m.box(0,(z+rear)/2,w-.111,z-rear-.052,t,head+.057,0xd6cab4);
  at(m,0,(z+rear)/2,0,()=>sidesOfHall(m,w,z-rear,t,head,5,true,2));
  m.box(0,0,w+.344,d+.356,t-.164,t,0x916344);
  m.tread(0,0,w+.344,d+.356,t);
  if(m.near)for(let j=0;j<6;j++){
    const q=z+.265+j*.252;
    m.box(0,q,w+.262,.225,t-.013,t+.024,tint(0x987052,.907+.105*noise(j)));
  }
  for(let i=0;i<=5;i++){
    const x=(i-2.5)*step;
    if(i!==2)column(m,x,d/2,.219,t-.167,head+.034,red,true);
    if(!i||i===5)column(m,x,rear,.227,t-.167,head+.034,red);
    m.box(x,z,.169,.348,t,head+.093,cedar);
    if(i===5)continue;
    const u=x+step/2;
    if(i===4||i===1){
      wall(m,u,z,step,t,head,0,lattice);
      const b=t+.853,k=head-.278;
      m.box(u,z+.113,step-.239,.219,b-.102,k+.099,cedar);
      if(m.near)panel(m,u,z+.238,step-.403,b,k,lattice);
    } else wall(m,u,z,step,t,head,2,lattice);
  }
  m.box(0,z,w+.145,.428,head-.165,head+.022,cedar);
  m.box(0,0,w+.133,d+.227,head-.384,head+.288,0x643821);
  if(m.near)for(let j=0;j<5;j++){
    const x=step*(j-2);
    m.box(x,d/2-.724,step-.061,1.452,head-.41,head-.366,0x4a3825);
    for(let i=0;i<4;i++){
      const u=x+step*((i+.5)/4-.5);
      m.beam([u,head-.446,z-.051],[u,head-.51,d/2+.163],.089,teal);
    }
  }
}

export function puryong(m) {
  // AKS E0070856. 10.77 by 6.15 m between the outer post axes.
  const w=10.77,d=6.15,y=.714,t=.878,head=t+2.839,eave=head+1.725;
  apron(m,0,0,15.329,8.226,-.19,y,0xc6b699);
  revet(m,15.341,4.113,0,y,24);
  stair(m,-.992,4.148,2.879,0,y,4,.398);
  porch(m,w,d,t,head);
  corbels(m,w,d,5,head,eave,'veranda');
  if(m.near)for(const sx of sides)for(const sz of sides){
    const x=sx*w/2,z=sz*d/2;
    const p=[x,eave-.62,z],q=[x+sx*2.354,eave-.101,z+sz*1.211];
    m.beam(p,q,.316,teal,6);
    m.beam([x,head+.271,z],[x+sx*1.161,head+.543,z+sz*.655],.271,cedar);
    dragon(m,x+sx*1.061,z+sz*.629,head+.237,Math.atan2(-sx,sz*.565)*180/PI,sx===sz);
  }
  plaque(m,2,d/2+1.155,head+.549,1.878);
  eaves(m,16.276,8.692,eave,2.261,0x565758);
  // Uneven rock ledge against the rear of the hermitage.
  for(let i=-4;i<=4;i++){
    const b=10+.939*noise(i);
    boulder(m,i*3.49,-b,0,3.853,3.414,3.787+1.946*noise(i+21),0x968c7a,i+8);
    if(m.near){
      boulder(m,i*3.318,-b+1.377,0,2.126,1.911,1.927+noise(i),0x928977,i+1);
      tuft(m,i*3.562,-b,2.456,1.434,1.89,.686,0x6f7049,i+1);
    }
  }
  woods(m,.147,-13.178,0,0,14,23,true);
  woods(m,-14.68,3.286,0,86,8,19,true);
  woods(m,14.25,3.619,0,92,9,1);
  shrubs(m,-9.796,7.236,0,117,6,6);
  shrubs(m,10.443,3.425,0,61,7,2);
  boulder(m,7.627,5.83,0,1.274,1.22,1.228,0xb3ab97,7);
  boulder(m,8.853,6.535,0,.986,.692,.771,0x96846b,41);
  gardenPine(m,-9.827,1.921,0,8.147,11);
  gardenPine(m,10.19,-6.22,0,9.828,17);
  if(m.near)for(const s of sides){
    m.beam([s*1.129-.936,.102,5.385],[s*6.584,.132,5.267],.231,0x7e6242,8);
    for(let i=1;i<4;i++)m.disc(s*(.154+2.061*i)-.73,5.46,.077,-.058,.307,cedar,5);
  }
  earth(m,-.781,9.173,17.376,15.943,.032,0xae9873);
  flagstones(m,-8.829,18.817,-.891,6.013,.058,19,1.644);
}


// Sangwon's two unequal extensions are lower than the five-bay core.
// They meet the main building just under the paljak, at the old post axes.
function annex(m,side,n,w,t) {
  at(m,side*(6+w/2),-.352,0,()=>{
    const d=4.982,h=t+2.442;
    m.box(0,0,w+.186,d+.424,t-.117,t,cedar);
    m.box(0,0,w,d,t,h+.332,lime);
    m.rect(0,0,w+.238,d+.622,h+1.797);
    for(const s of sides){
      m.box(0,s*d/2,w,.254,h-.226,h-.072,cedar);
      m.box(0,s*d/2,w,.193,t+.046,t+.148,red);
      for(let i=0;i<=n;i++)column(m,(i/n-.5)*w,s*d/2,.148,t,h,red);
    }
    for(let i=0;i<n;i++) {
      const x=((i+.5)/n-.5)*w;
      if(n>1&&i===1)wall(m,x,d/2,w/n,t,h-.121,2,lattice);
      else {
        wall(m,x,d/2,w/n,t,h-.122,0,plaster);
        if(m.near){
          const u=side>0?.811:1.193;
          m.box(x,d/2+.176,u+.176,.147,t+1.122,h-.386,cedar);
          panel(m,x,d/2+.273,u,t+1.207,h-.465,lattice,0xd9c1a3);
        }
      }
    }
    m.box(0,0,w+.331,d+.416,h,h+.378,0x634637);
    roof(m,w+1.049,d+1.346,h+.371,1.257,{gable:true,color:slate});
  });
}

function sangwonHall(m,y) {
  const w=12,d=5.796,t=y+.337,head=t+2.772,eave=head+1.768;
  apron(m,-1.766,0,21.775,7.048,y-.059,t-.155);
  apron(m,0,0,13.019,7.367,t-.226,t);
  stair(m,0,3.684,2.372,y,t,2,.382);
  const base=t+.124;
  m.box(0,0,w+.33,d+.324,t,base,cedar);
  m.box(0,0,w-.166,d-.093,base,head+.127,0xbdafa0);
  m.rect(0,0,w+.384,d+.736,eave+2.576);
  sidesOfHall(m,w,d,base,head,5,true,2);
  for(let i=0;i<=5;i++){
    const x=2.4*i-6;
    column(m,x,d/2,.204,t,head+.073,red);
    if(!i||i===5)column(m,x,-d/2,.201,t,head+.094,red);
    if(i===5)break;
    const a=x+1.2;
    wall(m,a,d/2,2.4,base,head-.111,2,lattice);
    if(m.near) {
      for(const s of sides){
        const b=a+s*.941;
        m.box(b,d/2+.28,.088,.134,t+.211,head-.182,0x855032);
        for(let j=0;j<3;j++){
          const q=t+.419+j*.828;
          m.box(b,d/2+.355,.193,.061,q,q+.085,0xa68454);
        }
      }
    }
  }
  // The recorded 12 m lintel is a single unbroken timber (AKS E0018898).
  m.box(0,d/2,w,.617,head-.167,head+.047,0x72331e);
  m.box(0,0,w+.174,d+.172,head-.042,eave-.555,0x634533);
  corbels(m,w,d,5,head,eave,'ornate');
  plaque(m,0,d/2+1.124,head+.621,1.779);
  eaves(m,15.071,8.973,eave,2.417,0x474a50);
  annex(m,-1,3,5.792,base-.238);
  annex(m,1,1,2.245,base-.238);
}

function courtyard(m) {
  const y=1.077,z=5.632;
  apron(m,-1.145,-3.917,37.627,19.098,-.247,y,0xb4a489);
  at(m,-1.145,0,0,()=>revet(m,37.603,z,0,y,1));
  for(const [x,w] of [[0,2.414],[8.307,1.774],[-13.274,1.887]])
    stair(m,x,z+.047,w,0,y,6,.385);
  sangwonHall(m,y);
  at(m,12.751,.511,1.16,()=>chamber(m,8.109,7.095,1,y,1,{gilded:true}));
  at(m,-16.097,.619,-83.46,()=>chamber(m,9.937,6.321,3,y,null,{gable:true}));
  at(m,-9.881,-8.631,-3.303,()=>chamber(m,7.623,5.941,1,y,7));
  // The paired ginkgo and red pine stand in the lower court.
  earth(m,-.57,11.831,37.329,18.466,.022,0xb39f7f);
  flagstones(m,9.624,21.752,-.16,8.224,.049,18,1.449);
  flagstones(m,.258,11.108,-21.743,11.037,.051,23,1.168);
  flagstones(m,-21.943,10.709,-22.204,-9.155,.047,21,1.235);
  ancient(m,-5.734,13.472,.026,true);
  ancient(m,-12.524,14.347,.026,false);
  woods(m,0,-17.924,0,1.78,18,31,true);
  woods(m,21.66,-2.927,0,85,14,37,true);
  woods(m,-26.877,-.082,0,88,7,9);
  shrubs(m,17.966,11.226,0,107,8,16);
  shrubs(m,-18.733,5.786,0,112,6,3);
  for(let i=0;i<6;i++){
    const x=i*3.72-4.85,h=1.973+1.159*noise(i+1);
    boulder(m,x,-9.682,y,2.544,2.038,h,0x9b917c,i);
    tuft(m,x-.021,-8.145,y,2.38,1.068,1.223+.211*cos(i*5),0x67753d,i+2);
  }
  gardenPine(m,5.177,-7.563,y,8.866,17);
  gardenPine(m,15.246,-6.766,y,6.279,13);
  gardenPine(m,-17.01,-9.129,y,8.271,3);
}

// Paired cascades. In this frame +Z follows the stream. The first bed
// falls 84 m over 63 horizontal metres (a 105 m chute) and the shorter
// fan descends 29 m over broken granite. Only the former has a round pool.
const crest=.156, foot=crest-84;
const slope=v=>crest-v*4/3;
const scarp=[
  [0,0],[6,7.6],[12,16.3],[19,23.7],[25,34.1],[31,42.317],[38,51.197],
  [42,55],[45.681,55.312],[47,56.427],[48.251,61.624],[48.843,65.718],
  [50.539,66.799],[52.062,68.289],[52.642,73.923],[53.281,78.468],
  [54.763,80.627],[58.472,82.618],[63,84]
];
const blend=u=>min(1,max(0,(u-34)/12));
function shoulder(u,j) {
  const [v,r]=scarp[j],y=slope(v)+(v*4/3-r)*blend(u);
  const crevice=abs(u)<2.63||abs(u-50)<3.73;
  const k=u< -4.14&&u> -33.4;
  const wet=u>43&&u<57;
  const relief=k?-3.694:crevice?-.099:(wet?.855:4.886)*(.442+.611*noise(u*.67+j*.311));
  const taper=min(1,v*.256,(63-v)*.26);
  const interval=j>0&&j<scarp.length-1?min(scarp[j+1][0]-v,v-scarp[j-1][0]):0;
  const drift=crevice||k||wet?0:.344*interval*noise(u*1.24+j*.291);
  const toe=k?max(0,1-(63-v)/6)*1.577:0;
  return [u+(crevice||k?0:.627*noise(u-j*1.7))*taper,y-.089+relief*taper-toe-drift,v+drift];
}

function cliff(m) {
  const edges=m.near?[-38,-35,-33,-29,-23,-17,-11,-6.125,-4.296,-2.45,-1.714,0,1.628,2.426,
    3.622,5.269,9.844,14.68,18.55,21.661,27.3,29.376,33.131,36.972,41.344,44.762,
    46.458,48.021,50.006,52.37,53.57,55.124,58.594,61]:
    [-38,-33,-15,-4.296,-2.45,2.426,14,27.3,36.972,46.458,53.57,61];
  for(let i=0;i<edges.length-1;i++){
    const a=edges[i],b=edges[i+1],wet=abs(a)<3.65||abs(50-a)<4.51;
    for(let j=1;j<scarp.length;j++){
      const color=tint(wet?0x615f56:0x938f86,.983+.157*noise(8*i+j*.476));
      m.face(shoulder(a,j),shoulder(b,j),shoulder(b,j-1),shoulder(a,j-1),color,TEX.arch,granite);
    }
  }
  for(const x of [-38,61]){
    for(let j=1;j<scarp.length;j++){
      const a=shoulder(x,j-1),b=shoulder(x,j);
      m.face(a,b,[b[0],foot-2,b[2]],[a[0],foot-2,a[2]],0x8b8072,TEX.arch,granite);
    }
    m.face([x,crest,-17],[x,crest,0],[x,foot,0],[x,foot,-17],0x9d8a78,TEX.arch,granite);
  }
  m.rect(28.383,27.818,65.173,68.465,crest);
  m.rect(-35.298,26.353,5.381,69.017,crest);
  for(let i=0;i<(m.near?56:13);i++){
    const v=3.662+(i*19.73)%55.729,w=1.413+1.153*noise(i+9);
    const x=7.332+(i*6.377)%27.528,h=3.618+1.758*noise(i*7);
    tuft(m,x,v,slope(v)+.427,w*1.871,w*1.275,h,0x858173,i*.373,true);
    if(m.near&&i%3===1){
      const k=slope(v)+h-.327;
      tuft(m,x+.483,v,k,1.873,1.589,.985,i%2?0x665e35:0x425b3a,i*.7);
      m.beam([x,k-.501,v],[x+.61,k+.659,v+.426],.315,0x765037,5);
    }
  }
}

// Water and drift are modelled in place. Short, offset ribbons cast white
// highlights over the quieter blue bed. No extra material or particle loop.
function water(m,fan) {
  m.jet=jet;
  const u=fan?50:0,width=fan?6:3,start=fan?7:0;
  const row=(j,t)=>{
    const a=scarp[j-1],b=scarp[j],v=a[0]+t*(b[0]-a[0]),r=a[1]+t*(b[1]-a[1]);
    return [u,fan?crest-r+.247:slope(v)+.247,v];
  };
  function p(j,t,s,offset=0) {
    const [x,y,z]=row(j,t);
    const spread=fan?.496-.293*Math.exp(-(z-42)*.31):.5;
    const fold=.052*sin(s*8.894+z*.781);
    return [x+width*spread*s+fold,y+offset+.081*(1-s*s),z+offset*.74];
  }
  const n=m.near?6:2;
  for(let k=start+1;k<scarp.length;k++){
    for(let i=0;i<n;i++){
      const l=2*i/n-1,r=2*(i+1)/n-1;
      const hue=tint(0xc2e6e9,1.131+.122*noise(i+k*.394));
      m.face(p(k,1,l),p(k,1,r),p(k,0,r),p(k,0,l),hue,TEX.arch,spray);
    }
    if(!m.near)continue;
    for(let i=0;i<7;i++){
      const side=(i-3)*.29+.071*noise(k*3.2+i),b=side+.088;
      const start=.136+.128*noise(i+k),end=.744+.242*noise(i+k*13);
      m.face(p(k,end,side,.101),p(k,end,b,.119),p(k,start,b,.102),p(k,start,side,.111),
        i%3?0xdcefee:0xc0e4e8);
    }
  }
  // The smaller fall bursts into drops at the two projecting lips.
  if(m.near)for(const [j,count] of fan?[[10,52],[14,78],[17,89]]:[[17,85]]){
    for(let i=0;i<count;i++){
      const s=noise(i+j*1.675),k=(1+noise(i*.7+j))*.481;
      const [x,y,z]=p(j+1,k,s,.13);
      const q=.039+.048*k,f=z+.091+1.133*k;
      const h=y+.276+.514*noise(i);
      m.tri([x-q,h,f],[x+q,h,f],[x+.023,h+.173,f+.091],0xe1f1ed);
    }
  }
}

function spring(m) {
  // The mouth at the head of the chute is three metres in diameter.
  const z=-1.465,y=crest+.247,r=1.5,n=m.near?24:10;
  for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*(i+1)/n;
    const p=t=>[r*cos(t),y,z+r*sin(t)];
    const uv=t=>mix(pool[0],pool[2],.5+.49*cos(t));
    const edge=t=>[uv(t)[0],uv(t-PI/2)[1]];
    m.tri([0,y,z],p(a),p(b),0xd2ded8,TEX.arch,[mix(pool[0],pool[2],.5),edge(a),edge(b)]);
    if(i%2||sin(a)>.258)continue;
    const x=1.859*cos(a),v=z+1.771*sin(a);
    boulder(m,x,v,crest,.622,.758,.381+.138*noise(i),0x968c77,i);
  }
  m.disc(0,z,r,crest-.057,y-.032,0x5f806d,18);
  m.rect(0,z,3.551,3.574,crest+.824);
  surface(m,0,-.096,2.975,.876,y+.036,0xd2eced,spray);
  if(m.near)for(let j=0;j<5;j++){
    const x=j*.484-1.126;
    m.beam([x,y+.043,z],[x+.258,y+.071,-.201],.061,0xbbd5cd);
  }
}

function safetyRail(m,x,z,width,y,n,color=0x604937) {
  m.rect(x,z,width,.132,y+.891);
  m.beam([x-width/2,y+.844,z],[x+width/2,y+.844,z],.115,color);
  if(!m.near){
    for(const s of sides)m.beam([x+s*width/2,y,z],[x+s*width/2,y+.865,z],.121,color);
    return;
  }
  m.beam([x-width/2,y+.365,z],[x+width/2,y+.365,z],.083,color);
  for(let i=0;i<=n;i++){
    const a=x+width*(i/n-.5);
    m.box(a,z,.117,.118,y-.14,y+.936,color);
    m.box(a,z,.221,.221,y-.026,y+.112,0x87806c);
  }
}

// A weathered spine divides the two watercourses. Clumps of pine grow
// from the tilted ledges, leaving long exposed strips of granite between.
function outcrops(m) {
  const shelf=(x,v,rx,d,h,seed,tree)=>{
    const y=slope(v)+.236;
    const col=tint(0x8b8b7b,.939+.114*noise(seed));
    tuft(m,x,v,y,rx,d,h,col,seed,true);
    if(m.near){
      tuft(m,x-.491*rx,v+.411*d,y-.467,.657*rx,.783*d,h*.814,tint(col,.888),seed+2.27,true);
      for(let i=0;i<4;i++){
        const u=x+rx*.347*noise(seed+i),t=y+h*(.226+.14*i);
        const z=v+d*(.768+.226*noise(seed+i));
        m.tri([u,t,z],[u+.074,t+.072,z],[u+.211+noise(seed)*.569,t-1.542,z+.386],0x595847);
      }
    }
    if(!tree)return;
    const b=y+.848*h,stem=[x+.097*rx,b,v],end=[x+1.135,b+2.837,v+.682];
    m.beam(up(stem,-.866),end,.319,0x6b4d31,5);
    tuft(m,end[0],end[2],end[1]-.353,2.38,2.318,1.246,0x3c502e,seed);
    if(m.near)for(const s of sides) {
      const p=[x+1.167+1.612*s,b+1.816+.33*s,v+1.435];
      m.beam(mix(stem,end,.403),p,.147,0x604634);
      tuft(m,p[0],p[2],p[1]-.311,1.763,1.926,1.056,s<0?0x405431:0x58633d,seed+3*s);
    }
  };
  for(let i=0;i<9;i++) {
    const v=1.784+.713*noise(2*i);
    const h=3.717+5.591*sin(PI*i/8)+1.716*noise(i+7);
    shelf(7.826+i*4.137,v,4.833,3.681,h,i+3,i%3!==2);
  }
  const ridges=[
    [11.1,14.5,6.3,5.6,9.3],[26.4,17,7.6,5.2,11.7],[17,21.3,7.1,3.8,8.3],
    [34.1,26.3,6.1,4.1,11.9],[12.5,29.9,7.9,6.9,12.8],[22.7,37,4.8,5.2,9.8],
    [30.5,42.2,8.8,6,11.5],[9.8,47,5,4.3,10.6],[17.4,56.2,5.6,5.9,11.9],
    [36.3,60.4,6.9,5.4,10.1],[23.5,60.7,5.9,4.7,8.3]
  ];
  ridges.forEach(([x,v,w,d,h],i)=>shelf(x,v,w,d,h,i+16,i%2===0));
  for(let i=0;i<8;i++) {
    const v=5.196+i*7.408;
    shelf(-35.182,v,3.193,4.536,5.438+2*noise(i),i+37,i%3===1);
    shelf(58.271,v,3.473,3.514,4.254+noise(i),i+8,i%3===0);
  }
  if(!m.near)return;
  for(let i=0;i<11;i++){
    const v=i*5.213+4.771,x=i%2===0?-3.699:4.217;
    tuft(m,x,v,slope(v)-.531,1.616,2.317,2.752+.914*noise(i),0x787769,i+2,true);
  }
}

function upperBank(m) {
  // Rear ends sit within the level bench. The front spans a steep DEM
  // transition and closes against the granite shoulder below both runs.
  const a=-38,b=61;
  m.box((a+b)/2,-8.51,b-a,17.02,-1.214,crest,0x8e8773,0,1,1,0x988c76);
  m.tread((a+b)/2,-8.51,b-a,17.02,crest);
  m.box(68.884,-12.497,15.784,8.636,-18,crest,0x8b806c,0,1,1,0xa9987a);
  m.tread(68.884,-12.497,15.784,8.636,crest);
  flagstones(m,76.533,-12.586,61.112,-12.437,crest+.029,15,1.19);
  flagstones(m,60.844,-12.362,56.594,-6.449,crest+.029,7,1.051);
  flagstones(m,56.033,-6.033,-7.299,-5.619,crest+.027,58,1.163);
  flagstones(m,-7.734,-5.306,-7.712,-.142,crest+.026,5,1.103);
  for(const [x,q] of [[-37.833,-9.353],[-6.12,-1.913],[1.91,60.89]])
    safetyRail(m,(x+q)/2,-.478,q-x,crest,Math.ceil((q-x)/3));
  for(const x of [-37.797,60.794])at(m,x,-5.873,90,()=>safetyRail(m,0,0,10.471,crest,4));
  for(let i=0;i<20;i++){
    const x=i*4.911-36.124,v=-13.145+.794*noise(i*2);
    const h=1.972+1.143*noise(i);
    boulder(m,x,v,crest,2.263,2.071,h,0x9b9178,2*i);
    if(i%4===1)gardenPine(m,x-1.387,v+.716,crest,h+5.718,i);
  }
  woods(m,2.37,-23.815,0,2,25,21,true);
  woods(m,51.752,-20.957,0,-2,13,28);
  shrubs(m,27.156,-2.112,crest,0,12,12);
  spring(m);
}

// Shallow threads cross beneath the lower path. Below the confluence
// the bed bends back towards mapped stream w590967362.
function runoff(m,nodes,level) {
  const section=(i,s)=>{
    const [u,v,r]=nodes[i];
    const a=nodes[max(0,i-1)],b=nodes[min(nodes.length-1,i+1)];
    const t=Math.atan2(b[0]-a[0],b[1]-a[1]);
    return [u+r*s*cos(t),level+(i===0?.217:0),v-r*s*sin(t)];
  };
  for(let i=1;i<nodes.length;i++){
    const a=section(i-1,-1),b=section(i-1,1),c=section(i,1),d=section(i,-1);
    m.face(d,c,b,a,tint(0xa8bbb2,1+.118*noise(i)),TEX.arch,pool);
    if(!m.near)continue;
    for(const s of sides){
      const p=section(i,s),q=section(i-1,s);
      m.face(q,p,up(section(i,s*1.312),-.061),up(section(i-1,s*1.312),-.061),0x796d53,TEX.arch,granite);
      if(i<3)continue;
      for(let j=0;j<3;j++){
        const [x,,z]=mix(q,p,(j+.279)/3),r=.243+.122*cos(j*4+i);
        const top=[x+.075,foot+.068*noise(i+j),z-.044];
        const edge=a=>[x+r*cos(a),foot-.165,z+.239*sin(a)];
        for(let k=0;k<5;k++)m.tri(edge(k*TAU/5),edge((k+1)*TAU/5),top,k%2?0x756d5c:0x938a74);
      }
    }
    for(let j=0;j<5;j++){
      const t=.509+.432*noise(j+3*i);
      const p=mix(a,b,t),q=mix(d,c,t+.031*noise(i+j));
      m.tri(up(mix(p,q,.158),.032),up(mix(p,q,.661),.049),up(mix(mix(a,b,t+.052),q,.431),.042),0x8fb8b0);
    }
  }
}

function lowerBank(m) {
  const lo=foot+.034;
  apron(m,17.618,72.177,74.265,2.925,foot-.311,lo,0xa19783);
  apron(m,-8.704,67.71,2.686,6.211,foot-.297,lo-.024,0x998e76);
  for(const u of [0,50]){
    const w=u?8.317:4.176;
    for(let j=0;j<4;j++){
      const z=63+j*1.296,d=j*w*.061;
      m.face([u-w/2+d,foot+.104,z+1.31],[u+w/2-d,foot+.11,z+1.31],
        [u+w/2-d,foot+(j?.131:.38),z-.021],[u-w/2+d,foot+(j?.151:.38),z-.021],0xbcd2c6,TEX.arch,j>1?pool:spray);
    }
    for(const s of sides)for(let i=0;i<3;i++){
      const x=u+s*(w/2+.813+.539*noise(i*3));
      boulder(m,x,62.744+i*1.656,foot-.124,1.021,1.312,1.191+.439*noise(i),0xa79e8c,6*i+s);
    }
  }
  for(const [x,w] of [[1.315,15.615],[50.117,12.258]])
    safetyRail(m,x,69.417,w,foot,6,0x555242);
  woods(m,27.18,64.976,foot,0,8,6,true);
  shrubs(m,11.16,65.937,foot,12,8,3);
  gardenPine(m,-17.659,66.571,foot,7.28,36);
  gardenPine(m,39.549,67.688,foot,8.266,17);
  runoff(m,[[0,67.864,1.113],[-.381,70.815,1.467],[.245,75.164,1.166],[-.596,79.279,1.476],
    [2.471,84.216,1.824],[7.325,89.512,1.228],[8.529,93.668,1.438],[6.274,96.653,1.837],
    [4.344,101.356,1.667],[5.624,105.163,1.443],[9.284,109.455,1.229],[12.457,112.893,1.127]],foot-.105);
  runoff(m,[[50,67.961,2.091],[49.668,70.93,1.329],[47.138,75.27,1.039],[43.494,79.49,.788],
    [32.66,82.643,.994],[25.34,87,.817],[18.431,87.766,.659],[13.478,92.546,.857],[8.407,94.238,.821]],foot-.077);
  woods(m,-21.453,91.454,foot,95,9,26);
  woods(m,56.629,91.239,foot,83,7,32,true);
  woods(m,6.776,111.318,foot,7,5,16);
  for(const [x,z,s] of [[-11,86,2],[10,113,3],[1,80,4],[35,85,5],[38,94,6],[10,96,7]]){
    boulder(m,x,z,foot-.147,2.219,1.827,1.357+.5*noise(s),0x8d847a,s);
    if(m.near){
      boulder(m,x+1.946,z+.924,foot-.166,1.174,.894,.767,0x8a866e,s+2);
      shrubs(m,x-2.283,z-.735,foot,-73,2,13+s);
    }
  }
  gardenPine(m,-6.683,87.936,foot,7.777,21);
  gardenPine(m,36.325,91.038,foot,7.288,15);
}

// The path alignment is an interpretation, not a survey. The six flights
// stay entirely on the left bank. Short landings overlap the first and
// last stone of each flight by a few centimetres to avoid collision seams.
function hillside(m) {
  const corners=[-7.783,-28.991,-8.624,-27.415,-7.178,-29.126,-8.704];
  const n=70,run=1.821,w=1.718;
  for(let i=0;i<corners.length;i++){
    const x=corners[i],v=.242+10.5*i,y=crest-14*i;
    apron(m,x,v,2.026,2.981,y-4.938,y,0xb3a48f);
    if(i&&i<6){
      const s=i%2?-1:1;
      at(m,x+s*.913,v,90,()=>safetyRail(m,0,0,2.818,y,2,0x56402d));
    }
    if(i===6)break;
    const dx=corners[i+1]-x,l=Math.hypot(dx,10.5),length=l-2*run;
    const axis=Math.atan2(-dx,10.5);
    m.frame(x,v,axis,()=>{
      apron(m,0,run/2,w,run+.028,y-5.128,y,0xb6a990);
      apron(m,0,l-run/2,w,run+.028,y-19.131,y-14,0x9c907f);
      if(m.near) {
        // Only the exposed sides need the deep projection into the cliff.
        for(let j=0;j<n;j++){
          const a=run+length*j/n,b=a+length/n,t=y-(j+1)*.2;
          const c=tint(j%3?0xaaa08c:0x9c927d,.961+.068*noise(i*67+j));
          surface(m,0,(a+b)/2,w,b-a,t,c,granite);
          const edge=[-w/2,t,b],right=[w/2,t,b];
          m.face(edge,right,up(right,-.21),up(edge,-.21),tint(c,.914));
          for(const s of sides){
            const u=[s*w/2,t,a],v=[s*w/2,t,b];
            m.face(u,v,up(v,-5.176),up(u,-5.176),0x7f7265,TEX.arch,granite);
          }
          m.tread(0,(a+b)/2,w,b-a,t);
        }
      } else {
        const left=[-w/2,y,run],right=[w/2,y,run],low=p=>[p[0],p[1]-14,p[2]+length];
        m.face(left,right,low(right),low(left),0xab9c8b);
        for(const p of [left,right])m.face(p,low(p),up(low(p),-5.13),up(p,-5.13),0x837467);
      }
      const s=dx<0?1:-1,q=s*(w/2-.063);
      const rail=t=>[q,y+.806-14*t,run+t*length];
      m.beam(rail(0),rail(1),.102,0x5a4936);
      // The stone curb closes the uphill edge above the recessed bedrock.
      const curb=(t,k)=>[-q-k*s*.161,y+.537-14*t,run+t*length];
      const a=curb(0,0),b=curb(1,0),c=curb(1,1),d=curb(0,1);
      m.face(up(a,-.914),up(b,-.914),b,a,0x877967,TEX.arch,granite);
      m.face(a,b,c,d,0xada18e);
      m.face(d,c,up(c,-.941),up(d,-.941),0x756956,TEX.arch,granite);
      m.rect(-q-s*.081,l/2,.167,length,y+.539);
      if(m.near){
        m.beam(up(rail(0),-.473),up(rail(1),-.473),.071,0x564433);
        for(let j=0;j<=11;j++){
          const p=rail(j/11);
          m.beam(up(p,-1.131),up(p,.049),.096,0x5c4834);
        }
      }
      m.rect(q,l/2,.114,length,y+1);
    });
  }
}

export function sangwon(m) {
  // OSM w590967360 and n5641450655. The building has no OSM name.
  // Its attribution follows the valley, altitude and archival photographs.
  courtyard(m);
  at(m,-100.244,-16.805,14.5,()=>{
    cliff(m);
    outcrops(m);
    water(m,false);
    water(m,true);
    upperBank(m);
    lowerBank(m);
    hillside(m);
  });
}
