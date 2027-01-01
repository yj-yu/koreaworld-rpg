// The Kwijin compound follows three separate surveyed roofs. At Wonsan-ri
// the excavation section is the reference for the beds below the walkways.
import { PI, TAU, sin, cos, mix, tint, TEX } from './model-kit.mjs';

const sides=[-1,1],red=0x9b392b,cedar=0x843927,ash=0x623928;
const pine=0x306858,mint=0x6f9b83,cream=0xe9dec4,gold=0xd89c46;
const joint=0x756653,stone=0xc3af8b,slate=0x64676a,smoke=0x40474a;
const noise=i=>{const x=sin(i*8.385+1.41)*48294.16;return x-Math.floor(x);};
const lift=([x,y,z],h)=>[x,y+h,z];
function cut(x,y,w,h){
  const p=(u,v)=>[((u/256)-.009)/.982,1-((v/256)-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const woodArt=TEX.clock,kilnArt=TEX.ivy;
const sign=cut(4,4,116,40),door=cut(124,4,46,120),bloom=cut(174,4,36,120);
const vine=cut(214,4,38,120),frieze=cut(4,48,116,28),tie=cut(4,80,116,23);
const border=cut(4,107,116,27),endcap=cut(4,138,116,24),rafters=cut(4,166,116,33);
const dry=cut(4,203,116,49),medallion=cut(124,128,59,55),shutter=cut(187,128,65,55);
const boards=cut(124,187,68,64),guide=cut(196,187,56,64);
function panel(m,x,z,w,b,t,uv,c=0xffffff,art=woodArt) {
  m.face([x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z],c,art,uv);
}

function slab(m,x,z,w,d,b,t,c=stone,mat=TEX.paving) {
  m.box(x,z,w,d,b,t,c,m.near?TEX.stone:0,.85,.42);
  m.tread(x,z,w,d,t);
  if(!m.near||!mat)return;
  const p=(a,s)=>[x+a*w,t+.022,z-s*d];
  m.wall(p(-.5,-.5),p(.5,-.5),p(-.5,.5),p(.5,.5),c,mat,w/1.09,d/.84);
}

// The low garden walls end at the actual stair openings. Their coping
// follows the step nosings and the two wood floors have separate contacts.
function stairs(m,x,z,w,y,t,n,run,c=stone,rail=true) {
  const each=(y-t)/n,d=run/n;
  if(m.near)for(let i=0;i<n;i++){
    const h=y-each*i,v=z+(i+.5)*d;
    m.box(x,v,w,d,t-.21,h,tint(c,.865+.15*noise(i+z)));
    m.tread(x,v,w,d,h);
    m.box(x,v+d/2,w,.049,h-.058,h+.002,tint(c,1.085));
  }else {
    const A=[x-w/2,y,z],B=[x+w/2,y,z],C=[x+w/2,t,z+run],D=[x-w/2,t,z+run];
    m.face(A,D,C,B,c);
    for(const a of [A,B])m.tri(a,[a[0],t,z],[a[0],t,z+run],joint);
  }
  for(const s of sides) {
    const u=x+s*(w/2+.113),q=s*.113;
    m.beam([u,y+.112,z-.03],[u,t+.112,z+run],.238,tint(c,1.015));
    for(const a of [u-q,u+q]){
      const f=[a,y+.05,z];
      m.tri(f,[a,t-.16,z],[a,t,z+run],joint);
    }
    if(rail){
      const h=y+.83,p=t+.83;
      m.beam([u,h,z],[u,p,z+run],.094,ash);
      const k=m.near?Math.ceil(run/1.49):1;
      for(let i=0;i<=k;i++) {
        const a=z+run*i/k,b=h+(p-h)*i/k;
        m.box(u,a,.108,.108,b-.795,b+.08,cedar);
      }
    }
    m.rect(u,z+run/2,.222,run+.079,y+.81,t-.3);
  }
}

// A plinth facing the +Z side in its own frame. The larger stones at
// the summit have separate bed joints and a small projecting nose.
function revet(m,x,z,w,y,t) {
  if(!m.near)return;
  const n=Math.ceil(w/3.95),k=Math.ceil((t-y)/1.43);
  for(let i=0;i<n;i++)for(let j=0;j<k;j++) {
    const u=x+w*((i+.5)/n-.5);
    panel(m,u,z+.025,w/n,y+j*(t-y)/k,y+(j+1)*(t-y)/k,dry,tint(0xfaf0dd,.864+.112*noise(i*11-j)));
  }
  const steps=Math.ceil(w/1.43);
  for(let i=0;i<steps;i++) {
    const u=x+w*((i+.5)/steps-.5);
    m.box(u,z-.042,w/steps-.026,.254,t-.184,t,tint(stone,.87+.259*noise(z+i)));
  }
}

function crown(m,x,z,b,h,seed,evergreen=false,outer=false) {
  const leaves=draw=>evergreen?draw():m.foliage(draw);
  const core=evergreen?0x42624c:0x6f884b;
  const high=b+h*.738,r=h*.272;
  if(!m.near){
    m.box(x,z,.298,.298,b-1.47,high,ash);
    leaves(()=>m.ring(x,z,r*1.064,r*.893,high-.86*r,r*.695,r*.68,b+h,core,5));
    return;
  }
  m.disc(x,z,.156,b-1.47,high,0x634736,6);m.rect(x,z,.332,.332,high);
  const count=outer?4:5,n=outer?5:7;
  for(let i=0;i<count;i++){
    const a=seed+i*2.41,y=i?high+(.4-noise(i+seed))*r:b+h*.881;
    const u=x+(i?.88*r*cos(a):0),v=z+(i?.75*r*sin(a):0);
    const c=tint(core,.82+.325*noise(seed-i)),p=i?.744*r:.9*r;
    if(i){
      const elbow=[x+(u-x)*.537,high-r*(.739+.168*cos(a)),z+(v-z)*.597];
      const bark=0x684d3e;
      m.beam([x,high-r*(1.19+.18*sin(a)),z],elbow,.143,bark,4);
      m.beam(elbow,[u,y,v],.109,bark,3);
      for(const side of [-1,1]){
        const t=a+side*1.07;
        const tip=[u+cos(t)*p*.711,y+p*(.173+.251*sin(t)),v+sin(t)*p*.736];
        m.beam(mix(elbow,[u,y,v],.579),tip,.057,bark,3);
        for(let j=0;j<3;j++){
          const bend=t+j*2.4;
          const end=[tip[0]+.341*p*cos(bend),tip[1]+p*(.36+.13*sin(bend)),tip[2]+.324*p*sin(bend)];
          m.tri([tip[0]-.034,tip[1],tip[2]],[tip[0]+.031,tip[1],tip[2]],end,bark);
          m.tri([tip[0],tip[1],tip[2]-.042],[tip[0],tip[1],tip[2]+.034],end,bark);
        }
      }
    }
    leaves(()=>{
      m.ring(u,v,p*.426,p*.472,y-.571*p,p,p*.913,y,c,n,null,a);
      m.ring(u,v,p,p*.913,y,p*.389,p*.354,y+(i?.76:.561)*p,tint(c,1.127),n,tint(c,1.172),a);
    });
  }
}

function hedge(m,x,z,r,h,y=0) {
  const c=tint(0x657943,.799+.42*noise(x+z));
  m.ring(x,z,r*.92,r*.736,y,r,r*.82,y+h*.53,c,7,null);
  m.ring(x,z,r,r*.82,y+h*.53,r*.63,r*.51,y+h,tint(c,1.145),7);
  m.rect(x,z,1.9*r,1.52*r,y+h+.1,y-.175);
}

// A gable with straight board ends at the two smaller halls. The main
// hall has a recessed red gable, four swept hips and a second eave line.
function roof(m,w,d,y,h,hip=false) {
  const W=.5*w,D=.5*d,k=.47,cutback=hip?D*.558:0;
  const grid=m.near?[0,.218,k,.762,1]:[0,k,1];
  const curve=t=>y+h*t*(.47+.53*t);
  const sweep=t=>hip?h*(.289-.209*t):h*(.041+.038*t);
  const span=(x,t,s)=>[x*(W-cutback*Math.min(1,t/k)),curve(t)+x**4*sweep(t),s*D*(1-t)];
  const end=(x,t)=>[x*D*(1-t),curve(t)+sweep(t)*(t/k+(1-t/k)*x**4),W-cutback*t/k];
  function ridge(a,b,r){
    m.beam(lift(a,r*.31),lift(b,r*.31),r,0x989689);
    if(m.near)m.beam(lift(a,r*.928),lift(b,r*.928),r*.45,smoke);
  }
  function slope(fn,width,limit) {
    const n=m.near?Math.ceil(width/1.53):hip?4:3;
    for(let i=0;i<n;i++){
      const a=i*2/n-1,b=(i+1)*2/n-1;
      for(let j=0;j<limit;j++){
        const u=fn(a,grid[j]),v=fn(b,grid[j]),r=fn(b,grid[j+1]),p=fn(a,grid[j+1]);
        m.face(u,v,r,p,tint(slate,.978+.035*j),TEX.tile);
        if(m.near)m.face(lift(u,-.248),lift(v,-.248),lift(r,-.248),lift(p,-.248),hip?0xffe8cc:0xcff5df,woodArt,rafters);
      }
      const u=fn(a,0),v=fn(b,0);
      m.face(lift(u,-.305),lift(v,-.305),v,u,0xfff5de,woodArt,endcap);
      if(m.near) {
        m.beam(lift(u,-.331),lift(v,-.331),.068,pine);
        if(hip)m.beam(lift(u,-.43),lift(v,-.43),.081,cedar);
      }
    }
    if(!m.near)return;
    const rows=Math.round(width/.347);
    for(let i=1;i<rows;i++) {
      const a=i*2/rows-1,b=.112/width;
      for(let j=0;j<limit;j++){
        const t=grid[j],v=grid[j+1];
        const u=lift(fn(a,t),.066),p=lift(fn(a,v),.066);
        const q=(x,t)=>lift(fn(x,t),.016);
        m.face(q(a-b,t),u,p,q(a-b,v),0x727778);
        m.face(u,q(a+b,t),q(a+b,v),p,0xa5a298);
      }
      if(i%2===0 || hip) {
        const p=lift(fn(a,0),-.288),r=lift(fn(a,.297),-.362);
        m.beam(p,r,.119,hip?0xbf7262:mint);
        if(hip){
          const u=fn(a,-.008);
          m.face(lift(fn(a-.119/width,-.008),-.37),lift(fn(a+.119/width,-.008),-.37),
            lift(fn(a+.119/width,-.008),-.244),lift(fn(a-.119/width,-.008),-.244),0xfff4dd,woodArt,medallion);
          if(i%3===0)m.beam(lift(u,-.269),lift(r,.02),.055,pine);
        }
      }
    }
  }
  const j0=hip?grid.indexOf(k):0;
  const width=2*(W-cutback),peak=curve(1)+sweep(1);
  for(const s of sides) {
    slope((x,t)=>span(x,t,s),w,grid.length-1);
    for(const q of sides)for(let i=1;i<grid.length;i++)ridge(span(q,grid[i-1],s),span(q,grid[i],s),i<=j0?.224:.176);
    m.frame(0,0,s*PI/2,()=>{
      if(hip)slope(end,d,j0);
      const front=W-cutback-(hip?.184:1.034),bottom=curve(hip?k:0)+sweep(hip?k:0)-.321;
      const mask=(a,t)=>[a*D*(1-t),curve(t)+sweep(t)-.162,front];
      const base=(a,t)=>[a*D*(1-t),bottom,front];
      for(const q of sides)for(let j=j0;j<grid.length-1;j++){
        const l=grid[j],r=grid[j+1],A=mask(q,l),B=mask(q,r);
        m.face(base(q,l),base(q,r),B,A,hip?0x873227:red);
        if(m.near) {
          m.beam(A,B,.132,cedar);
          const n=Math.ceil((r-l)*D/.142);
          for(let i=0;i<n;i++){
            const u=l+(r-l)*(i+.5)/n;
            m.beam(base(q,u),mask(q,u),.058,0xb15242);
          }
        }
      }
      m.box(0,front-.077,2*D*(1-grid[j0]),.229,bottom-.158,bottom+.02,hip?pine:cedar);
      if(hip&&m.near) {
        m.beam([-D*(1-k),bottom-.101,front+.071],[D*(1-k),bottom-.101,front+.071],.176,pine);
        panel(m,0,front+.171,d*(1-k),bottom-.176,bottom-.038,tie);
      }
      const p=[0,peak+.216,width/2-.37],q=[0,peak+.457,width/2+.13];
      m.beam(p,q,.236,smoke);
      if(m.near)m.beam(lift(q,.06),[0,peak+.596,width/2-.12],.167,slate);
    });
  }
  const n=m.near?10:4;
  for(let i=0;i<n;i++)ridge(span(i*2/n-1,1,1),span((i+1)*2/n-1,1,1),.322);
}

// Each painted stack has a succession of short transverse arms. The
// hooked ends of the lower arms and the exposed caps catch the sun.
function cluster(m,x,y,z,n) {
  const large=n>2;
  if(!m.near){
    m.box(x,z+.25,large?.59:.37,large?1.07:.65,y,y+(large?1.36:.52),pine);
    return;
  }
  for(let i=0;i<n;i++){
    const u=large?.265:.232,a=y+i*u,v=(large?.38:.31)+i*(large?.316:.245);
    const w=(large?.53:.47)+i*.151,c=i%2?0x45846d:pine;
    m.box(x,z+v*.47,.176,v+.382,a,a+.172,c);
    m.box(x,z+v-.041,w,.171,a+.118,a+.257,c);
    panel(m,x,z+v+.062,w-.012,a+.137,a+.234,i%2?border:tie);
    const f=[x,a+.037,z+v+.147],r=[x,a+.186,z+v+.32];
    m.beam(f,r,.145,0xc65845);
    m.beam(lift(f,.037),[x,a+.052,z+v+.297],.082,cream);
    panel(m,x,z+v+.383,.141,a+.12,a+.254,medallion);
  }
}

function column(m,x,z,b,t,r,s=0,q=0) {
  if(m.near)m.ring(x,z,r+.178,r+.178,b,r+.157,r+.157,b+.118,stone,10);
  m.rect(x,z,2*r+.19,2*r+.19,t,b-.015);
  if(!m.near){m.ring(x,z,r,r,b,r*.91,r*.91,t,red,5,null);return;}
  const P=(k,a,d)=>[x+k*s+d*cos(a),b+.112+(t-b-.112)*k,z+k*q+d*sin(a)];
  for(let i=0;i<12;i++){
    const a=TAU*i/12,d=a+TAU/12;
    const c=tint(red,.915+.121*noise(i+x));
    for(const [u,v,R,S] of [[0,.24,r,r*1.027],[.24,.84,r*1.027,r*.87],[.84,1,r*.87,r*.866]])
      m.face(P(u,a,R),P(v,a,S),P(v,d,S),P(u,d,R),c);
  }
  for(const [v,h,c] of [[.59,.087,gold],[.505,.278,pine],[.235,.116,red]]){
    const u=x+s,w=z+q;
    m.ring(u,w,r*.915,r*.915,t-v,r*.915,r*.915,t-v+h,c,10,null);
  }
  m.box(x+s,z+q,r*1.95,r*1.95,t-.107,t+.124,pine);
}

function dragon(m,x,y,z,side,c) {
  // A narrow nose, two separate jaws, ivory antlers and swept whiskers.
  const P=(a,b,d)=>[x+side*a,y+b,z+d];
  m.beam(P(-.106,-.234,-.512),P(0,.055,.049),.294,c,6);
  m.ring(x,z,.239,.198,y-.141,.162,.171,y+.192,c,8);
  m.beam(P(.049,-.042,0),P(.364,.009,.141),.178,c,6);
  m.beam(P(.052,-.12,0),P(.328,-.12,.098),.089,0xc95935);
  m.beam(P(.106,.011,.178),P(.352,.071,.224),.053,cream);
  for(const s of sides){
    m.beam(P(-.09,.132,.087*s),P(-.248,.342,.16*s),.056,0xedca7b);
    m.beam(P(-.248,.342,.16*s),P(-.385,.31,.21*s),.056,0xe7b860);
    m.beam(P(-.197,.284,.139*s),P(-.167,.456,.15*s),.051,cream);
    m.beam(P(.19,-.021,.116),P(.273,-.162,.233*s),.041,cream);
    m.beam(P(.273,-.162,.233*s),P(.05,-.284,.291*s),.038,0xdca04e);
  }
  m.box(x+.085*side,z+.185,.123,.065,y+.004,y+.12,cream);
  m.box(x+.105*side,z+.227,.059,.048,y+.029,y+.098,0x2d342a);
  m.beam(P(.167,.125,.191),P(-.21,.198,.184),.062,red);
  for(let i=0;i<3;i++){
    const p=P(-.13-i*.062,.036-.063*i,.176);
    m.tri(p,lift(p,-.127),P(-.387-i*.046,.086-.085*i,.163),i%2?gold:0xcf6241);
  }
}

function doorLeaf(m,x,z,w,b,t,uv) {
  const r=w*.49;
  m.box(x,z,w-.025,.101,b,t,red);
  panel(m,x,z+.067,w-.053,b+.736,t-.079,uv,0xfff3e9);
  for(const u of [x-r+.025,x+r-.025])m.box(u,z+.06,.055,.064,b,t,mint);
  for(const y of [b+.052,b+.498,b+.697,t-.046])
    m.box(x,z+.065,w-.067,.073,y-.034,y+.034,mint);
  const a=x-w*.186,c=x+w*.186;
  const p=[[a,b+.223],[x-.09,b+.174],[x+.09,b+.174],[c,b+.223],[c,b+.324],[x+.09,b+.375],[x-.09,b+.375],[a,b+.324]];
  for(let i=0;i<8;i++) {
    const [u,v]=p[i],[q,r]=p[(i+1)%8];
    const inner=(a,y)=>[x+.768*(a-x),b+.274+.734*(y-b-.274),z+.075];
    m.face([u,v,z+.075],[q,r,z+.075],inner(q,r),inner(u,v),cream);
  }
}

const court=.08,altar=1.6,lower=-3.38,floor=.16;
function sanctuary(m){
  const X=[-5.475,-1.825,1.825,5.475],Z=[-3.675,-1.225,1.225,3.675];
  slab(m,0,0,18.32,12.64,court-.154,altar,0xd2c4a7);
  stairs(m,0,6.32,2.34,altar,court,8,3.333,0xbdac8b,false);
  for(const s of sides){
    m.frame(0,0,s<0?PI:0,()=>revet(m,0,6.32,18.32,court,altar));
    m.frame(0,0,s*PI/2,()=>revet(m,0,9.16,12.64,court,altar));
  }
  m.rect(0,0,11.48,7.714,6.74,altar);
  m.box(0,0,10.879,7.023,altar,5.52,0x8a4937);
  m.box(0,0,11.356,7.672,5.334,6.741,pine);
  for(const x of X)for(const z of Z) {
    const end=Math.abs(x)>5.4,side=Math.abs(z)>3.6;
    if(end||side)column(m,x,z,altar,5.273+(end&&side?.086:0),end&&side?.408:.344,-x*.014,-z*.016);
  }
  for(const q of sides){
    m.frame(0,0,q<0?PI:0,()=>{
      m.box(0,3.595,11.623,.447,4.683,5.226,red);
      m.box(0,3.893,12.18,.493,5.111,5.293,pine);
      for(let i=0;i<3;i++) {
        const x=(i-1)*3.65,num=i===1?4:3;
        const w=2.906;
        panel(m,x,3.841,w,4.73,5.08,frieze);
        panel(m,x,4.167,3.55,5.145,5.262,tie);
        if(m.near){
          m.box(x,3.605,w+.16,.164,1.711,4.729,cream);
          for(let j=0;j<num;j++){
            const a=x+w*((j+.5)/num-.5);
            const uv=i===1?(j===0||j===3?bloom:vine):j===1?vine:door;
            const paint=uv===vine&&(i===1?j===2:i===2)?[uv[1],uv[0],uv[3],uv[2]]:uv;
            doorLeaf(m,a,3.735,w/num,1.797,4.66,q===1?paint:door);
          }
          m.box(x,3.785,w+.03,.231,1.709,1.801,cedar);
        }else panel(m,x,3.721,w,1.945,4.594,i===1?bloom:door);
      }
      for(let i=0;i<10;i++){
        const x=-5.475+10.95*i/9;
        cluster(m,x,5.299,3.764,5);
        if(m.near&&i!==9){
          const u=x+10.95/18;
          panel(m,u,3.851,.937,5.328,6.159,medallion);
          m.box(u,3.923,1.178,.149,6.172,6.276,cedar);
          panel(m,u,4.016,1.159,6.192,6.254,tie);
        }
      }
      m.box(0,5.273,13.518,.329,6.656,6.923,pine);
      for(let i=-2;i<=2;i++)panel(m,2.67*i,5.465,2.653,6.69,6.895,border);
      if(q===1){
        m.box(0,5.594,1.506,.145,5.571,6.273,ash);
        panel(m,0,5.686,1.47,5.597,6.244,sign);
        if(m.near)for(const x of [-4.257,0,4.257]){
          const p=x===0?.649:1.176;
          dragon(m,x-p,6.672,5.717,1,0xd59237);
          dragon(m,x+p,6.672,5.717,-1,0x397a8a);
          m.ring(x,5.788,.05,.05,6.446,.122,.122,6.564,0xca8039,8,null);
          m.ring(x,5.788,.122,.122,6.564,.074,.074,6.681,0xf2ca61,8);
          m.box(x-.035,5.909,.039,.049,6.583,6.633,cream);
          m.beam([x,6.672,5.788],[x,7.055,5.526],.049,red);
        }
      }
      for(const s of sides){
        const u=s*8.334,v=5.958;
        m.disc(u,v,.192,altar,altar+.154,stone,8);
        m.disc(u,v,.116,altar+.143,7.695,red,m.near?10:5);
        m.rect(u,v,.242,.242,7.695,altar);
        m.beam([s*5.48,5.917,3.68],[s*8.876,8.024,6.328],.347,cedar);
        if(m.near){
          m.beam([s*5.46,5.843,3.67],[s*8.84,7.90,6.262],.132,mint);
          m.disc(u,v,.177,7.472,7.801,pine,9);
          m.frame(s*5.475,3.675,-s*.755,()=>cluster(m,0,5.546,0,5));
        }
      }
    });
    m.frame(0,0,q*PI/2,()=>{
      m.box(0,5.614,7.811,.311,4.645,5.284,cedar);
      m.box(0,7.122,9.66,.327,6.652,6.916,pine);
      for(let i=0;i<5;i++)cluster(m,-2.45+1.225*i,5.299,5.609,5);
      if(m.near)for(let i=-3;i<3;i++){
        const x=(i+.5)*1.225;
        panel(m,x,5.703,.947,5.314,6.121,medallion,0xffebce);
        m.box(x,5.798,1.198,.169,6.166,6.272,pine);
        panel(m,x,5.905,1.175,6.172,6.256,tie);
      }
      for(const i of [-1,0,1]){
        const x=i*2.45;
        panel(m,x,5.81,2.27,4.76,5.151,frieze);
        panel(m,x*1.262,7.302,3.04,6.682,6.881,border);
        if(!m.near)continue;
        m.box(x,5.475,1.876,.185,1.725,4.65,0xbd976d);
        for(const s of sides) {
          if(i===0)doorLeaf(m,x+s*.456,5.629,.918,1.778,4.607,door);
          else {
            const a=x+s*.463;
            panel(m,a,5.59,.876,2.271,4.369,shutter,0xddcfac);
            m.box(a,5.601,.882,.113,2.049,2.22,red);
          }
        }
      }
    });
  }
  roof(m,18.232,13.029,7.424,3.563,true);
}

// Upper floor level with the courtyard. Under it the traveller stays on
// the lower terrace, with both the eastern and western ends of the bay open.
function juak(m){
  // Below the datum these beams also need a visible underside.
  const soffit=(x,z,w,d,y,c)=>m.face([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],
    [x+w/2,y,z+d/2],[x-w/2,y,z+d/2],c);
  const W=12.15,D=7.65,eave=3.362;
  m.box(0,0,12.846,8.026,-.171,floor-.022,ash);
  m.loft(0,0,12.846,8.026,floor,-.412);
  if(m.near){
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      const x=i*2.574,z=j*1.61,w=1.287,d=.805;
      const top=[[-w,-d],[-w,d],[w,d],[w,-d]].map(([u,v])=>[x+u,floor,z+v]);
      m.face(...top,0xffedd9,woodArt,boards);
      m.face(...top.map(p=>lift(p,-.342)),0xcfada1,woodArt,boards);
    }
  }else m.face([-6.423,floor,4.013],[6.423,floor,4.013],[6.423,floor,-4.013],[-6.423,floor,-4.013],0x8c5942);
  if(!m.near)soffit(0,0,12.846,8.026,-.171,0x573425);
  for(let i=-6;i<=6;i++){
    const z=i*.593,depth=i%3?.138:.247,underside=i%3?-.479:-.563;
    m.box(0,z,12.91,depth,underside,-.204,ash);
    soffit(0,z,12.91,depth,underside,0x563122);
    m.rect(0,z,12.91,depth,-.204,underside);
  }
  for(let i=0;i<6;i++){
    const x=W*(i/5-.5);
    m.box(x,0,.323,8.327,-.382,-.128,cedar);
    soffit(x,0,.323,8.327,-.382,0x753827);
    for(const z of [0,D/2]){
      const r=z===0?.224:.262;
      m.disc(x,z,r+.122,lower,lower+.124,stone,m.near?9:5);
      m.ring(x,z,r*1.08,r*1.08,lower+.104,r,r,-.308,z?0x874638:0x743729,m.near?10:6);
      m.rect(x,z,2*r+.057,2*r+.057,-.188,lower);
      if(m.near)m.box(x,z,.537,.48,-.512,-.323,ash);
    }
    for(const s of sides){
      const z=s*D/2;
      m.disc(x,z,.229,floor,2.742,red,m.near?10:5);
      m.rect(x,z,.466,.466,2.742,floor-.076);
      m.frame(x,z,s>0?0:PI,()=>{
        cluster(m,0,2.634,.043,s>0?1:2);
        if(m.near)m.box(0,.058,.492,.736,2.523,2.663,pine);
      });
    }
  }
  for(const s of sides) {
    const z=s*D/2;
    m.box(0,z,12.844,.35,2.536,2.783,pine);
    m.box(0,z+s*.37,13.113,.297,2.93,3.087,mint);
    if(s===1){
      m.box(0,z,12.567,.188,floor,floor+.343,red);
      m.box(0,z,12.567,.246,floor+.301,floor+.438,ash);
      m.rect(0,z,12.567,.246,floor+.863,floor-.02);
    }
    if(m.near)m.frame(0,0,s>0?0:PI,()=>{
      for(let i=-2;i<=2;i++) {
        const x=i*W/5;
        panel(m,x,D/2+.193,1.962,2.563,2.738,tie);
        if(s===1){
          m.box(x,0,.153,8.658,-.297,-.163,ash);
          soffit(x,0,.153,8.658,-.297,0x533224);
        }
        if(s===1)m.box(x,D/2,.128,.229,floor+.031,floor+.302,cedar);
      }
    });
    m.frame(0,0,s*PI/2,()=>{
      const a=W/2;
      m.box(0,a,D,.187,floor,3.673,0x5c826f);
      m.rect(0,a,D,.207,3.615,floor-.083);
      m.disc(0,a,.228,floor,3.012,red,m.near?9:5);
      m.box(0,a,D,.319,floor,floor+.233,cedar);
      m.box(0,a,D+.35,.302,2.685,2.96,red);
      if(m.near)for(const v of sides) {
        panel(m,v*D/4,a+.116,D/2-.315,floor+.24,2.682,shutter);
        panel(m,v*D/4,a-.116,D/2-.315,floor+.24,2.682,shutter,0xceecdd);
      }
    });
  }
  if(m.near){
    for(const z of [-2.655,0,2.655]){
      m.box(0,z,12.674,.221,3.198,3.399,mint);
      for(let i=-2;i<=2;i++)panel(m,i*W/5,z+.123,2.363,3.225,3.36,border);
    }
    for(let i=0;i<6;i++){
      const x=W*(i/5-.5);
      m.box(x,0,.316,D+.548,2.828,3.222,pine);
      m.box(x,0,.266,.286,3.095,5.134,cedar);
      m.box(x,0,1.124,.261,4.884,5.128,mint);
      for(const q of sides) {
        m.beam([x,3.356,q*2.959],[x,5.193,0],.187,pine);
        m.box(x,q*2.2,.225,.192,3.113,3.874,red);
      }
    }
    m.box(0,0,12.899,.235,5.121,5.323,pine);
  }
  roof(m,14.353,10.623,eave,2.279);
}

function annex(m) {
  const w=13.73,d=4.692,y=.648;
  slab(m,0,0,14.802,5.84,-.034,y,stone);
  revet(m,0,2.92,14.802,court,y);
  stairs(m,0,2.92,2.478,y,court,3,1.08,stone,false);
  m.box(0,0,w,d,y,3.426,0xdfb887);
  m.rect(0,0,w+.236,d+.46,3.765,y-.106);
  for(const s of sides){
    m.frame(0,0,s<0?PI:0,()=>{
      m.box(0,d/2,w+.166,.196,y,y+.242,ash);
      m.box(0,d/2,w+.423,.299,3.179,3.412,cedar);
      for(let i=0;i<=5;i++){
        const x=w*(i/5-.5);
        m.disc(x,d/2,.139,y,3.433,0x693927,m.near?8:5);
        m.rect(x,d/2,.296,.296,3.48,y-.029);
        if(m.near)m.box(x,d/2+.261,.222,.674,3.349,3.541,pine);
      }
      for(let i=-2;i<=2;i++){
        const x=i*w/5;
        if(!m.near){panel(m,x,d/2+.111,1.819,y+.33,2.969,shutter);continue;}
        m.box(x,d/2,w/5-.154,.202,1.432,1.529,cedar);
        if(s<0&&i%2===0)continue;
        const u=s>0&&Math.abs(i)!==2?y+.189:1.54;
        m.box(x,d/2+.12,2.144,.118,u,3.084,ash);
        for(let j=-1;j<=1;j++){
          const a=x+.684*j;
          m.box(a,d/2+.179,.622,.064,u+.088,2.973,cream);
          for(let k=-1;k<=1;k++)m.box(a+k*.149,d/2+.229,.04,.041,u+.098,2.976,0x96644a);
          for(let k=1;k<6;k++){
            const v=u+.115+k*(2.84-u)/6;
            m.face([a-.315,v,d/2+.258],[a+.315,v,d/2+.258],[a+.315,v+.043,d/2+.258],[a-.315,v+.043,d/2+.258],0x906045);
          }
        }
      }
    });
    m.frame(0,0,s*PI/2,()=>{
      m.box(0,w/2,d,.165,1.508,1.589,cedar);
      m.box(0,w/2,.172,.178,y,3.498,cedar);
      m.box(0,w/2,d+.362,.229,3.193,3.508,cedar);
    });
  }
  roof(m,15.88,7.44,3.755,2.057);
}

// The stone stupa is documented with the temple. Its precise garden
// position and the carved edges of the cap are inferred.
function stupa(m,x,z) {
  const y=court;
  m.box(x,z,1.539,1.522,y,y+.25,0x918b7b);
  m.box(x,z,1.318,1.294,y+.245,y+.457,0xa39c8e);
  const c=0x8f8b7e,n=m.near?12:7;
  m.rect(x,z,1.539,1.522,y+1.93);
  m.ring(x,z,.393,.374,y+.446,.411,.413,y+.793,c,n,null);
  m.ring(x,z,.411,.413,y+.793,.336,.344,y+1.275,tint(c,1.062),n);
  m.ring(x,z,.457,.455,y+1.252,.584,.575,y+1.333,0x86877e,8);
  m.ring(x,z,.584,.575,y+1.336,.418,.39,y+1.519,0x9d9c8e,8,null);
  m.ring(x,z,.418,.39,y+1.519,.235,.234,y+1.593,stone,8);
  m.ring(x,z,.189,.178,y+1.585,.216,.214,y+1.716,0xa7ab9e,n,null);
  m.ring(x,z,.216,.214,y+1.716,.101,.106,y+1.846,0xb6b6a4,n);
}

function compound(m){
  const front=25.869;
  slab(m,-1.4,8.335,30.6,35.068,-4.924,court,0xc2ad86,0);
  revet(m,-1.4,front,30.6,-4.72,court);
  for(const s of sides)m.frame(-1.4,8.335,s*PI/2,()=>{
    revet(m,0,15.3,35.068,-3.986,court);
  });
  // The steps are set east of the gate to keep the view from the lane
  // through all five bays, across the lower retaining wall.
  slab(m,1.215,31.402,22.01,11.068,-7.705,lower,0xc3ad83,0);
  revet(m,1.215,36.936,22.01,-7.502,lower);
  for(const s of sides)m.frame(1.215,31.402,s*PI/2,()=>revet(m,0,11.005,11.068,-7.506,lower));
  const ledge=-5.36;
  slab(m,.61,37.981,23.22,2.09,-7.711,ledge,0xb6a680,0);
  revet(m,.61,39.026,23.22,-7.679,ledge);
  m.frame(12.219,35.15,-PI/2,()=>stairs(m,0,0,2.958,lower,-7.289,21,10.997));
  m.frame(12.219,37.981,-PI/2,()=>stairs(m,0,0,1.764,ledge,-7.289,10,4.96,stone,false));
  stairs(m,9.6,front,3.224,court,lower,19,8.469);
  if(m.near){
    // Column bases stand free of the short pieces of coping.
    for(const x of [-8.635,-5.54,-2.434,2.488,5.482]){
      const u=x<0?x-.084:x+.075;
      m.box(u,36.714,1.08,.274,lower,lower+.197,tint(stone,1.093));
    }
    m.box(11.454,15.84,.623,2.396,court+.371,court+.493,0xb5aa96);
    for(const q of sides)m.box(11.454,15.84+q*.872,.538,.24,court,court+.389,stone);
    m.rect(11.454,15.84,.623,2.396,court+.697,court-.012);
  }
  // Short grasses and moss beside the footpaths. Keep the stone treads
  // clear of the courtyard canopy in both seasons.
  for(const [x,z,w,d] of [[11.947,1.88,3.411,9.297],[12.044,17.738,2.274,14.492],[-9.867,2.063,1.048,8.504],[-10.152,24.952,10.318,1.389]]){
    m.box(x,z,w,d,court-.053,court+.037,0x84914e);
  }
  for(const [x,z,r,h]of [[12.1,1.83,.814,1.05],[12.5,4.173,.69,.871],[12.27,18.2,.81,1.113],[12.2,19.28,.703,.937],[-11.43,24.81,.88,.935],[-12.91,24.78,.896,1.18],[-6.19,8.29,.803,.923],[6.239,7.176,.733,.852]])hedge(m,x,z,r,h,court);
  for(const args of [
    [12.24,13.51,court,7.92,1.8],[-12.736,-4.35,court,8.65,3.74,true],
    [12.18,-1.586,court,8.15,2.79],[-13.35,25.02,court,6.674,9.55],
    [-8.33,32.365,lower,7.64,7.34],[-15.478,-5.874,court,7.53,2.55],
    [-8.16,-11.3,-.16,8.531,7.54,true],[6.782,-11.82,-.164,9.631,9.76,true],
    [-17.811,28.477,-2.464,8.455,4.53],[16.424,24.24,-4.006,8.61,6.275],
    [21.154,24.413,-6.162,8.77,4.655,true]
  ])crown(m,...args);
  if(m.near) {
    const x=6.26,z=8.349;
    m.box(x,z,1.178,.099,court+.459,court+1.47,ash);
    panel(m,x,z+.071,1.128,court+.48,court+1.443,guide);
    for(const s of sides)m.box(x+s*.475,z,.103,.103,court,court+.493,0x79513b);
    m.rect(x,z,1.197,.159,court+1.487,court);
    m.box(-3.537,7.462,.261,.274,court,court+1.032,cream);
    m.rect(-3.537,7.462,.275,.287,court+1.034,court);
    for(let i=0;i<3;i++) {
      const h=court+.572+.146*i;
      panel(m,-3.537,7.616,.148,h,h+.134,cut(206+(2-i)*12,191.5,12,12));
    }
    for(const x of [-14.24,-10.67,-7.09,-3.52,.052,3.621,14.311]){
      const k=x<-12?-7.066:x<-9?-6.88:x<6?-6.744:-7.112;
      m.box(x,39.284,.237,.247,k-.41,k+.621,cream);
      m.ring(x,39.284,.171,.171,k+.623,.041,.041,k+.763,cream,4,cream,PI/4);
      for(const v of [.38,.49])m.box(x,39.284,.262,.267,k+v,k+v+.056,smoke);
      m.rect(x,39.284,.269,.271,k+.763);
    }
  }
  stupa(m,11.774,-5.205);
}

// Shallow split faces on the dais. These stones are kept within the
// projecting cap, leaving the front step and both shoulder paths clear.
function fieldstone(m){
  const shades=[0xbfa578,0xb3a17e,0xc4b392,0x938b7d,0xd4c2a6,0xa4754a,0xb99667];
  for(const s of sides)for(let j=0;j<5;j++){
    const row=court+.034+j*.256;
    for(let x=1.521,i=0;x<9.1;i++){
      const k=s*37+j*73+i,w=Math.min(9.14-x,.59+noise(k)*1.036);
      if(w<.25)break;
      const z=6.384+.052*noise(k+18),h=.215+.039*noise(k+42);
      const c=shades[Math.floor(noise(k+71)*shades.length)];
      const front=[[x+.04,row+.01],[x+w-.079,row+.03],[x+w-.026,row+h-.06],
        [x+w-.133,row+h],[x+.074,row+h-.021],[x+.011,row+.089]].map(([a,y])=>[s*a,y,z]);
      const rear=([x,y])=>[x,y,6.331];
      for(let q=1;q<5;q++)m.tri(front[0],front[q],front[q+1],c);
      for(const q of [1,2,3,4]) {
        const a=front[q],b=front[q+1];
        m.face(a,b,rear(b),rear(a),tint(c,q===3?1.082:.812));
      }
      x+=w;
    }
  }
}

// Narrow grass margins and a compacted earthen path, following the
// open sightline from the back of Juak Pavilion to the stone stair.
function garden(m) {
  if(m.near){
    fieldstone(m);
    const bands=[[9.654,0,1.339],[11.1,-.13,1.61],[14.78,.29,1.539],
      [17.56,.476,1.798],[21.115,.722,1.741],[24.047,.793,1.82],[25.86,.88,1.176]];
    const along=(i,s)=>[bands[i][1]+s*bands[i][2],court+.024,bands[i][0]];
    for(let i=0;i<bands.length-1;i++){
      m.face(along(i,-1),along(i,1),along(i+1,1),along(i+1,-1),0xd0bd98);
      for(const s of sides)m.face(along(i,s),along(i,s*1.17),along(i+1,s*1.17),along(i+1,s),0xc8b18e);
    }
    for(const s of sides){
      const margin=[[1.66,6.502],[3.084,7.412],[4.726,7.201],[5.918,7.97],[7.471,7.673],[9.11,7.895]];
      for(let i=1;i<margin.length;i++){
        const [x,z]=margin[i-1],[a,b]=margin[i];
        m.face([s*x,.118,6.448],[s*a,.118,6.448],[s*a,.118,b],[s*x,.118,z],0x899356);
      }
      for(let i=0;i<96;i++){
        const x=s*(1.922+7.147*noise(83*s+i)),z=6.472+noise(127+i)*Math.min(.994,(Math.abs(x)-1.723)*.33);
        const h=.055+.144*noise(i),c=tint(0x80934b,.69+.496*noise(i*2));
        m.tri([x-.059,.108,z],[x+.112,.108,z],[x+.018,.101+h,z+.041],c);
        m.tri([x,.107,z-.07],[x,.104,z+.064],[x-.077,.087+.824*h,z-.032],c);
      }
    }
    m.box(-9.645,27.8,.38,3.86,lower,lower+.526,0xbba888);
    m.rect(-9.645,27.8,.38,3.86,lower+.564,lower-.38);
    for(const x of [-16.536,13.749])for(const [a,b] of [[-7.394,2.416],[5.04,18.742],[18.768,25.661]]){
      m.box(x,(a+b)/2,.469,b-a,court,court+.361,0xaea17c);
      m.rect(x,(a+b)/2,.469,b-a,court+.572,-3.92);
      m.frame(x,(a+b)/2,x>0?-PI/2:PI/2,()=>revet(m,0,.232,b-a,court,court+.361));
    }
  }
  for(const args of [
    [-20.2,-14.2,1.24,8.47,1.53],[-13,-16.1,.33,9.824,4.52,true],
    [-9.88,-17.62,.24,8.773,1.737],[-5.6,-14.97,-.13,9.586,2.492],
    [-2.67,-18.61,.149,8.861,.74,true],[1.6,-15.26,-.152,9.26,6.639],
    [5.23,-18.15,.657,8.04,4.52],[9.47,-15.247,-.184,8.764,8.319],
    [13.58,-17.982,1.482,9.126,9.287,true],[17.976,-11.276,.06,8.982,3.849],
    [18.131,1.485,-.14,8.748,8.321],[16.62,6.14,-.183,7.923,6.956,true],
    [16.68,15.58,-1.204,9.28,2.131],[-18.493,5.128,-.135,9.65,.42],
    [-20.1,14.75,-.573,8.829,5.763,true]
  ])crown(m,...args.slice(0,5),args[5],true);
}

export function kwijin(m){
  compound(m);
  garden(m);
  sanctuary(m);
  m.frame(.88,29.882,0,()=>juak(m));
  m.frame(-10.42,16.127,-PI/2+.161,()=>annex(m));
}

// Wonsan-ri, Paechon. The gazetteer point names kiln 1. Its clay
// firebox is separate from the longer Goryeo celadon kiln to its north.
// The extant protective covers are recorded but their profiles, the
// visitor route and the display of reproductions are interpretations.
const nameBoard=cut(4,4,248,46),name1=cut(4,54,119,32),name2=cut(127,54,125,32);
const plan1=cut(4,90,119,72),plan2=cut(127,90,125,72),caption=cut(4,166,99,39);
const brick=cut(107,166,145,39),earth=cut(4,209,99,43),seam=cut(107,209,145,43);
const metal=0x496462,trim=0x869891,clay=0xa16343,soot=0x58392b;
const bedZ=-9.8,grade=x=>-x*.176327;
const level=x=>grade((Math.floor(x/.8)+.5)*.8);
const point=(x,z,h)=>[x,grade(x)+h,z];

function pathFromVillage(m) {
  // Samples of the game terrain at the bends and changes in grade,
  // from the west steps to the mapped tip of w1117169985.
  const line=[[-21.7,-9.8,1.75,0],[-28.2,-9.8,2.86,0],[-29.2,-9.8,2.99,0],[-32,-9.8,2.73,0],
    [-39.1,-11.5,2.02,.02],[-41.4,-12.046,2.1,.02],[-43.87,-12.636,2.204,0],
    [-46.42,-13.245,2.41,-.025],[-49.28,-13.928,2.64,-.02],[-52.19,-14.623,2.792,-.045],
    [-59,-16.25,3.34,-.06],
    [-92,-16.75,-1.59,-.07],[-99,-16.98,-2.62,-.07],[-116.8,-17.57,-5.43,-.07]];
  for(let i=1;i<line.length;i++){
    const sample=(j,t)=>{
      const [x,z,y,a]=line[j];
      return [x,y+.054+t*a-(Math.abs(t)>1?.157:0),z+t*1.127];
    };
    const axis=m.near?[-1.33,-1,-.44,.5,1,1.33]:[-1.33,-.82,.84,1.33];
    for(let j=1;j<axis.length;j++){
      const a=axis[j-1],b=axis[j];
      m.face(sample(i-1,a),sample(i,a),sample(i,b),sample(i-1,b),j===1||j===axis.length-1?0x8e885a:j===3?0xb8a27d:0xb49a71);
    }
  }
}

// Every horizontal tread has a physical nosing. Both ends of the
// gallery are open and the masonry follows the measured 10 degree bed.
function gallery(m){
  const west=-17.6,east=33.6;
  function band(i,j,back,front) {
    const z=(back+front)/2,d=front-back;
    const p=(x,v,h)=>point(x,v,h);
    const A=i*.8,B=j*.8;
    if(m.near)for(let k=i;k<j;k++){
      const x=(k+.5)*.8,y=grade(x),l=x-.4,r=x+.4;
      m.tread(x,z,.8,d,y);
      const c=tint(0xb7aa8f,.924+.117*noise(k));
      m.face([l,y,front],[r,y,front],[r,y,back],[l,y,back],c);
      m.face([r,y,back],[r,y,front],[r,y-.178,front],[r,y-.178,back],joint);
      for(const side of [front,back])m.face([l,y,side],[r,y,side],[r,y-.282,side],[l,y-.282,side],0x968871);
      m.face([r-.058,y+.022,front],[r,y+.022,front],[r,y+.022,back],[r-.058,y+.022,back],0xd1bfa0);
    }else m.face(p(A,front,0),p(B,front,0),p(B,back,0),p(A,back,0),0xb7aa8f);
    for(const v of [back,front]){
      const n=m.near?Math.ceil((B-A)/3.6):1;
      for(let k=0;k<n;k++){
        const u=A+(B-A)*k/n,r=A+(B-A)*(k+1)/n;
        m.face(p(u,v,-2.48),p(r,v,-2.48),p(r,v,-.04),p(u,v,-.04),0x90856f,m.near?TEX.stone:0);
      }
    }
    for(const x of [A,B]) {
      const y=grade(x)+(m.near?(x===A?-.07053:.07053):0);
      m.wall([x,y-2.45,front],[x,y-2.45,back],[x,y,front],[x,y,back],0x948975,m.near?TEX.stone:0,d/.592,6);
    }
  }
  band(-22,-16,-14.4,-4.25);
  band(36,42,-14.4,-4.25);
  band(-16,36,-14.4,-11.69);
  for(const [i,j,t] of [[-16,-9,-4.25],[-9,-4,8.64],[-4,4,-5.25],[4,9,8.64],[9,36,-4.25]])band(i,j,-7.91,t);
  band(-4,4,5.33,8.64);
  m.frame(west,bedZ,PI/2,()=>stairs(m,0,0,3.287,level(-17.2),1.758,7,4.1));
  m.frame(east,bedZ,-PI/2,()=>stairs(m,0,0,3.287,level(33.2),-8.962,17,9.92));
}

function rail(m,points,h=.83,solid=true){
  const railColor=solid?metal:0x77533c;
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z;
    const L=Math.hypot(dx,dz),n=Math.ceil(L/(m.near?1.84:5.8));
    const p=(k,h)=>point(x+k*dx,z+k*dz,h);
    m.beam(p(0,h),p(1,h),.086,railColor);
    if(m.near)m.beam(p(0,h-.334),p(1,h-.334),.051,0x988169);
    for(let j=0;j<n;j++){
      const [a,y,b]=p(j/n,h);
      m.box(a,b,.102,.102,y-h-.139,y+.061,railColor);
      if(m.near)m.box(a,b,.131,.131,y-.05,y+.079,0xb3996f);
      if(solid){
        const [r,,s]=p((j+.5)/n,h);
        m.rect(r,s,Math.abs(dx)/n||.117,Math.abs(dz)/n||.117,grade(r)+h+.176,grade(r)-.488);
      }
    }
  }
}

function protect(m){
  rail(m,[[-17.53,-11.62],[-17.53,-14.331],[33.53,-14.331],[33.53,-11.62]],.757);
  rail(m,[[33.53,-7.98],[33.53,-4.314],[7.138,-4.314],[7.138,8.573],[-7.138,8.573],
    [-7.138,-4.314],[-17.53,-4.314],[-17.53,-7.98]],.757);
  rail(m,[[-12.8,-11.69],[28.8,-11.69],[28.8,-7.91],[-12.8,-7.91],[-12.8,-11.69]],.736,false);
  rail(m,[[-3.2,-5.25],[3.2,-5.25],[3.2,5.33],[-3.2,5.33],[-3.2,-5.25]],.736,false);
  // Continuous excavation boundaries. The chambers can be examined
  // from four sides but the historic floors are not player paths.
  for(let i=0;i<13;i++){
    const x=-11.2+3.2*i;
    m.rect(x,bedZ,3.2,3.868,grade(x)+1.061);
  }
  m.rect(0,.04,6.485,10.671,1.461);
}

function shelter(m,xmin,xmax,z,D,bay,columns,rise,low,typ) {
  const clayPillars=typ===1;
  const bearing=(x,v,h)=>[x,h+(clayPillars?0:grade(x)),z+v];
  const side=clayPillars?.68:1.18;
  const A=xmin-side,B=xmax+side;
  const paint=clayPillars?0x7d624c:metal;
  const cap=low+rise;
  for(const s of sides){
    const n=m.near?Math.ceil((xmax-xmin)/4.42):1;
    for(let i=0;i<n;i++){
      const a=A+(B-A)*i/n,b=A+(B-A)*(i+1)/n;
      const u=bearing(a,s*D,low),v=bearing(b,s*D,low);
      const q=bearing(a,0,cap),r=bearing(b,0,cap);
      m.face(u,v,r,q,clayPillars?0xdcd8b7:0xe3eded,kilnArt,seam);
      m.face(lift(u,-.163),lift(v,-.163),v,u,trim);
      if(m.near)m.face(lift(u,-.136),lift(v,-.136),lift(r,-.136),lift(q,-.136),0x9b9d8c);
    }
    for(const x of [A,B]){
      const a=bearing(x,s*D,low),b=bearing(x,0,cap);
      m.beam(lift(a,-.042),lift(b,-.042),.187,trim);
    }
    m.beam(bearing(xmin,s*bay,low-.101),bearing(xmax,s*bay,low-.101),.216,paint);
    if(m.near)m.beam(bearing(A,s*(D+.078),low-.159),bearing(B,s*(D+.078),low-.159),.116,metal,6);
  }
  m.beam(bearing(A,0,cap+.037),bearing(B,0,cap+.037),.216,trim);
  for(let i=0;i<=columns;i++){
    const x=xmin+(xmax-xmin)*i/columns;
    const top=bearing(x,0,low)[1],bottom=grade(x);
    for(const s of sides){
      const v=z+s*bay;
      m.box(x,v,.23,.23,bottom-.128,top+.035,paint);
      m.rect(x,v,.286,.286,top+.047,bottom-.176);
      if(m.near){
        m.box(x,v,.308,.309,bottom-.152,bottom+.284,0x8f8d7f);
        m.box(x,v,.279,.284,bottom+.274,bottom+.351,trim);
        m.beam([x,top-.817,v],[x,top-.253,v-s*.981],.128,paint);
        m.beam([x,top-.106,v+s*.577],[x,top+rise-.221,z],.148,paint);
        m.beam([x,top-.209,z+s*bay*.27],[x,top+.544*rise,z+s*bay*.505],.131,paint);
        for(const q of sides)if(i+q>=0&&i+q<=columns)
          m.beam([x,top-.718,v],bearing(x+q*.678,s*bay,low-.17),.111,paint);
      }
    }
    m.box(x,z,.196,bay*2+.206,top-.317,top-.123,paint);
    if(m.near||i===0||i===columns)m.box(x,z,.162,.184,top-.164,top+rise-.078,paint);
  }
  if(clayPillars){
    const v=z+D*.823;
    m.box(0,v,2.84,.16,low-.815,low-.123,ash);
    for(const a of [0,PI])m.frame(0,v,a,()=>panel(m,0,.118,2.737,low-.773,low-.165,name1,0xfff9e1,kilnArt));
    m.beam([xmin,low-.077,v],[xmax,low-.077,v],.165,paint);
    for(const t of sides)m.beam([t*1.263,low-.091,v],[t*1.263,low+.192,v],.102,paint);
  }else {
    for(const s of sides){
      const x=s>0?xmax:xmin,t=bearing(x,0,low)[1];
      m.frame(x,z,-s*PI/2,()=>{
        m.box(0,.148,4.85,.173,t-.342,t+.561,ash);
        for(const a of [0,PI])m.frame(0,.148,a,()=>panel(m,0,.128,4.749,t-.29,t+.521,nameBoard,0xfffae9,kilnArt));
      });
    }
    if(m.near){
      const x=14.82,t=bearing(x,0,low)[1],v=z+D-.733;
      m.box(x,v,2.769,.167,t-.451,t+.267,paint);
      panel(m,x,v+.113,2.681,t-.413,t+.22,name2,0xfffae9,kilnArt);
    }
  }
}

// Excavation 2. The fire end is east. The inner walls stop progressively
// sooner toward the west. Phase 1 and phase 4 lengths come from the
// survey. The two intermediate joints are read approximately from plan.
function celadon(m){
  const p=(x,z,h)=>point(x,bedZ+z,h);
  function apron(a,b,l,r,u,v,c,uv=earth,n=1) {
    for(let i=0;i<n;i++){
      const A=a+(b-a)*i/n,B=a+(b-a)*(i+1)/n;
      m.face(p(A,l,u),p(B,l,u),p(B,r,v),p(A,r,v),c,kilnArt,uv);
    }
  }
  apron(-12.8,28.8,-1.89,1.89,-1.868,-1.868,0x9d755d);
  apron(-10.59,25.95,-.963,.963,-.731,-.731,0xfde5ba,earth,m.near?18:1);
  for(const s of sides){
    apron(-12.8,28.8,s*1.25,s*1.89,-.272,-.039,0xc6b086,earth,m.near?15:1);
    apron(-12.8,28.8,s*1.25,s*1.25,-1.871,-.27,0x957047,earth,m.near?12:1);
  }
  const gaps=[[-8.62,.68],[-3.018,.634],[2.362,.689],[7.853,.7],[13.298,.626],[18.761,.674],[24.205,.697]];
  function course(a,b,s,d,w,h,seed) {
    const z=d*s,v=(d+w)*s;
    const n=m.near?Math.ceil((b-a)/1.87):1;
    for(let i=0;i<n;i++){
      const x=a+(b-a)*i/n,u=a+(b-a)*(i+1)/n;
      m.face(p(x,z,-.787),p(u,z,-.787),p(u,z,h),p(x,z,h),0xf0d7bc,kilnArt,brick);
    }
    for(const x of [a,b])m.face(p(x,z,-.784),p(x,v,-.784),p(x,v,h),p(x,z,h),0xf6d3ae,kilnArt,brick);
    if(!m.near)return apron(a,b,z,v,h,h,0xfdf0bc,brick);
    const blocks=Math.ceil((b-a)/.331);
    for(let i=0;i<blocks;i++){
      const x=a+(b-a)*i/blocks,u=a+(b-a)*(i+1)/blocks;
      const k=seed+i*1.75+s*21;
      const t=h+.077*noise(k),c=tint(i%5===1?0xb28a61:0xad6d4b,.798+.452*noise(k+19));
      const A=p(x,z,t),B=p(u,z,t),C=p(u,v,t),D=p(x,v,t);
      m.face(A,B,C,D,c);
      m.face(p(x,z,h-.037),p(u,z,h-.037),B,A,tint(c,.926));
      m.face(p(x,z,h-.037),A,D,p(x,v,h-.037),tint(c,.712));
      if(d<.89)m.face(D,C,p(u,v,h-.037),p(x,v,h-.037),tint(c,.68));
      if(noise(k)>.68)m.face(B,C,p(u,v,h-.04),p(u,z,h-.04),tint(c,.736));
      if(i%7===0)m.tri(lift(A,.023),lift(mix(A,B,.406),.023),lift(mix(A,D,.634),.023),tint(c,1.182));
    }
  }
  const layers=[[-10.66,.95,.311,-.138],[-5.057,.793,.165,-.187],[.244,.608,.194,-.22],[5,.45,.167,-.23]];
  for(const s of sides)for(const [j,[start,d,w,h]]of layers.entries()) {
    let a=start;
    if(s>0)for(const [x,b]of gaps) {
      if(x<a)continue;
      course(a,x-b/2,s,d,w,h,j*133+a);
      a=x+b/2;
    }
    course(a,25.95,s,d,w,h,j*133+a);
  }
  for(const [x,w]of gaps){
    apron(x-w/2,x+w/2,.457,1.262,-.715,-.414,0xc59b7d,earth);
    m.face(p(x-w/2,1.253,-.694),p(x+w/2,1.253,-.694),p(x+w/2,1.253,-.229),p(x-w/2,1.253,-.229),
      0xdac19e,kilnArt,brick);
  }

  // Sand bed, fire step (0.85 m) and a 1.45 m chamber with a narrow
  // throat between upright slabs. The burnt hearth has a 5 degree slope.
  const f=grade(25.95)-1.581;
  const F=(x,z,h=0)=>[x,f-.08749*(x-25.95)+h,bedZ+z];
  const profile=[[25.95,.439],[26.18,.531],[26.618,.625],[26.997,.54],[27.284,.295],[27.4,.15]];
  m.face(F(25.95,-.553),F(25.95,.553),F(25.95,.553,.85),F(25.95,-.553,.85),0xaf8163,kilnArt,brick);
  for(let j=1;j<profile.length;j++){
    const [a,u]=profile[j-1],[b,v]=profile[j];
    m.face(F(a,-u),F(b,-v),F(b,v),F(a,u),0x775749,kilnArt,earth);
    for(const s of sides){
      const A=F(a,s*u),B=F(b,s*v),C=p(b,s*v,-.209),D=p(a,s*u,-.209);
      m.face(A,B,C,D,0xc89a79,kilnArt,brick);
      const E=p(a,s*1.275,-.279),G=p(b,s*1.275,-.279);
      m.face(D,E,G,C,0xe9d9b6,kilnArt,brick);
      if(m.near)for(let i=0;i<4;i++){
        const t=i*.247,u=t+.221;
        const U=mix(D,E,t),V=mix(D,E,u),W=mix(C,G,u),R=mix(C,G,t);
        const h=.031+.052*noise(i+s*j);
        const colour=tint(0xa56b4d,.77+.49*noise(i+j*37));
        m.face(lift(U,h),lift(V,h),lift(W,h),lift(R,h),colour);
        m.face(U,lift(U,h),lift(R,h),R,tint(colour,.71));
        m.face(R,lift(R,h),lift(W,h),W,tint(colour,.82));
      }
      if(m.near)for(const h of [.362,.728,1.079]) {
        const x=mix(A,D,h/1.33),y=mix(B,C,h/1.33);
        m.beam(x,y,.047,0x67402b);
      }
    }
  }
  for(const s of sides) {
    m.box(27.366,bedZ+s*.268,.241,.234,F(27.4,0)[1]-.046,F(27.4,0,.373)[1],0x6e5c4b);
    apron(27.4,28.8,s*.329,s*1.267,-.31,-.265,0xd1b28f);
    m.face(F(27.4,s*.329),F(28.8,s*.329),p(28.8,s*.329,-.31),p(27.4,s*.329,-.31),0xb2a183,kilnArt,earth);
  }
  apron(27.4,28.8,-.326,.326,-1.527,-1.527,0x9e7860);

  // Elliptical flue, below the earlier firing floor.
  const flue=(i,r,y)=>p(-11.069+r*.442*cos(i*TAU/12),r*.615*sin(i*TAU/12),y);
  for(let i=0;i<12;i++){
    const a=flue(i,1,-1.369),b=flue(i+1,1,-1.369),v=flue(i+1,1,-.391),u=flue(i,1,-.391);
    m.tri(p(-11.069,0,-1.369),a,b,soot);
    m.face(a,b,v,u,0xb38366,kilnArt,brick);
    m.face(u,v,flue(i+1,1.625,-.282),flue(i,1.625,-.282),tint(clay,.8+.451*noise(i)));
  }
  apron(-12.8,-11.632,-1.286,1.286,-.28,-.28,0xd4bc93);
  for(const s of sides)apron(-11.715,-10.67,s*.643,s*1.284,-.45,-.24,0xe0c8a3);
  if(!m.near)return;

  // Pads and fired fragments retain the irregular spacing visible on plan.
  for(const [x,z,w,d] of [[-9.12,-.417,.605,.299],[-6.722,.53,.33,.231],[-7.55,-.24,.32,.242],[-8.313,.132,.305,.276],[-4.743,.328,.322,.262]]) {
    const y=grade(x)-.747;
    m.box(x,bedZ+z,w,d,y-.087,y+.159,0x9f845e);
  }
  for(let i=0;i<5;i++)for(const q of [-1,0,1]){
    const x=13.678+.387*i,y=grade(x)-.736;
    m.box(x,bedZ+q*.258,.249,.185,y-.066,y+.109,0x826347);
  }
  for(let i=0;i<83;i++){
    const x=-10.29+36.109*noise(i+482),z=(i%2?1:-1)*(x<0?.675:.378)*(.644+.35*noise(i+364));
    const r=.062+.082*noise(i+614);
    const y=grade(x)-.702;
    m.tri([x-r,y,bedZ+z],[x+.93*r,y-.038,bedZ+z-r],[x+r*.038,y+.085,bedZ+z+r],tint(0xbb8968,.622+.782*noise(i+42)));
  }
}

// Kiln 1 is a semi-subterranean earthenware kiln on a skew axis.
// Its 2.2 m stone air intake is outside the combustion chamber.
function earthenware(m) {
  const axis=-.374,c=cos(axis),s=sin(axis);
  const P=(x,z,h)=>[x*c-z*s,h,x*s+z*c];
  const fire=z=>-1.418+(2.645-z)*.08749,hot=z=>-1.279+(.625-z)*.404026;
  const course=[
    [-4.845,.353,.885,.391],[-3.845,.353,.885,.45],[-3.804,.355,.438,.53],
    [-3.555,.602,hot(-3.555),.459],[-3.02,.904,hot(-3.02),.557],
    [-2.224,1.152,hot(-2.224),.678],[-1.275,1.2,hot(-1.275),.877],
    [-.361,1.157,hot(-.361),1.029],[.625,.893,hot(.625),1.196],
    [1.225,.597,fire(1.225),.916],[1.613,.599,fire(1.613),.811],
    [2.16,.51,fire(2.16),.81],[2.645,.304,fire(2.645),.726],
    [3.295,.234,-1.438,.32],[4.845,.195,-1.481,.244]
  ];
  const whole=(x,z)=>[x,grade(x)-1.81,z];
  m.face(whole(-3.2,-5.25),whole(3.2,-5.25),whole(3.2,5.33),whole(-3.2,5.33),0x926549);
  const base=(q,i,l=0,h=0)=>{
    const [z,r,y,w]=course[i];
    return P(q*(r+l),z,y+w*h);
  };
  const rim=(q,i)=>{
    const [x,y,z]=base(q,i,.288,1);
    return [x,y-.067-.046*noise(i-q),z];
  };
  const edge=(q,i)=>[q*3.2,grade(q*3.2)-.106,rim(q,i)[2]];
  for(let i=1;i<course.length;i++) {
    m.face(base(-1,i-1),base(1,i-1),base(1,i),base(-1,i),i<10?0xefc792:0x866452,kilnArt,earth);
    for(const q of sides) {
      const a=base(q,i-1),b=base(q,i),d=base(q,i-1,0,1),e=base(q,i,0,1);
      const f=rim(q,i-1),g=rim(q,i);
      m.face(a,b,e,d,i<10?0xd9a481:0x9f6f5a,kilnArt,earth);
      m.face(d,e,g,f,0xf1d4a7,kilnArt,earth);
      m.face(f,edge(q,i-1),edge(q,i),g,0xdabb98,kilnArt,earth);
      if(!m.near||i===2)continue;
      for(let j=0;j<3;j++){
        const h=(j+.16+noise(j+i)*.64)/3;
        const u=mix(d,e,h),v=mix(f,g,h);
        const b=lift(mix(u,v,noise(j-q*i)),.033+.045*noise(j-q*i));
        m.tri(mix(d,e,h-.09),mix(d,e,h+.082),b,tint(clay,.84+.379*noise(j+i)));
        m.tri(mix(f,g,h-.099),mix(d,e,h+.085),b,tint(0xaa7854,.88+.23*noise(i*j)));
      }
      if(i>3&&i<12) {
        const k=noise(i*8+q);
        const v=lift(mix(d,e,.284+.44*k),.016),u=mix(mix(a,b,.473+.31*k),v,.175);
        m.tri(v,lift(mix(d,e,.451+.44*k),.011),u,0x915231);
      }
    }
  }
  for(const q of sides) {
    const i=q<0?0:course.length-1,z=q<0?-5.25:5.33;
    const end=t=>[t*3.2,grade(t*3.2)-.122,z];
    m.face(base(-1,i),base(1,i),base(1,i,0,1),base(-1,i,0,1),0xc88659,kilnArt,earth);
    m.face(rim(-1,i),rim(1,i),end(1),end(-1),0xd6ae88,kilnArt,earth);
    for(const t of sides)m.tri(rim(t,i),end(t),edge(t,i),0xa3764f);
  }
  if(m.near)for(const q of sides)for(let i=0;i<34;i++){
    const j=3+Math.floor(9*noise(i+17*q));
    const a=rim(q,j),b=rim(q,j+1),d=edge(q,j),e=edge(q,j+1);
    const p=(u,v)=>u+v<=1?mix(mix(a,d,u/(1-v)),b,v):mix(mix(e,b,(1-u)/v),d,1-v);
    const u=.19+.58*noise(i*8+q),v=.23+.561*noise(i*3-q);
    const c=tint(i%4===0?0x939674:0x916247,.83+.38*noise(i+28));
    const A=lift(p(u-.056,v-.123),.014),B=lift(p(u+.04,v-.084),.017);
    const C=lift(p(u+.062,v+.108),.021),D=lift(p(u-.059,v+.153),.018);
    const Q=lift(p(u,v),.039);
    m.tri(A,B,Q,c);m.tri(B,C,Q,tint(c,.89));
    m.tri(C,D,Q,tint(c,1.091));m.tri(D,A,Q,tint(c,.974));
  }
  m.frame(0,0,axis,()=>{
    const y=fire(1.225);
    // Surviving divider and the two half-metre fire openings.
    m.box(0,.925,.134,.602,y-.046,y+.444,0x8a4f31);
    for(const q of sides)m.box(q*.751,.925,.366,.6,y-.046,y+.449,clay);
    m.box(0,.925,1.86,.605,y+.408,y+.927,0xa06644);
    panel(m,0,1.248,1.862,y+.433,y+.916,earth,0xd9aa8a,kilnArt);
    if(m.near)for(const q of sides){
      for(let j=0;j<7;j++){
        const z=2.802+j*.312,w=.168+.083*noise(j+q);
        m.box(q*.329,z,w,.269,-1.642,-1.249+.068*noise(j-q*5),tint(0x82755c,.83+.31*noise(j)));
      }
      m.box(q*.417,2.569,.218,.173,-1.491,-.907,0x85573e);
    }
    m.box(0,2.59,.96,.22,-1.021,-.862,0x76442f);
    if(m.near){
      // Darkened edges of the fire throat and stepped slabs at the flue.
      for(let i=0;i<7;i++){
        const a=(i/7-.5)*2.1,b=((i+1)/7-.5)*2.1;
        const p=(q,r)=>[r*sin(q),-1.306+r*cos(q),2.736];
        m.face(p(a,.312),p(b,.312),p(b,.458),p(a,.458),tint(0x865438,.89+.21*noise(i)));
      }
      m.box(0,-3.797,.754,.109,.431,.874,0x8c603a);
      m.box(0,-4.832,.706,.083,.867,1.268,0x8b633d);
      for(const q of sides)m.box(q*.353,-4.321,.071,1.061,.85,1.214,0x946342);
    }
    if(m.near)for(let i=0;i<24;i++) {
      const x=(noise(i*8)-.5)*1.684,z=-2.831+3.25*noise(1-i),h=hot(z)+.012;
      const a=.083+.095*noise(i+43);
      const c=i%4===0?0x696746:i%3===0?0x4e4037:0x995239;
      const L=[x-a,h+.016,z+.039],R=[x+a,h+.026,z+.061],B=[x-a*.07,h+.065,z-.114];
      m.tri(L,R,B,c);m.tri(L,lift(B,.028),[x-.127,h+.061,z-.033],tint(c,1.254));
    }
  });
}

// Small educational reproductions. Changes of glaze on adjoining
// wedges distinguish the surviving fragments from the restored rim.
function ceramic(m,x,z,y,profile,colour,n=10) {
  const vertex=(i,j)=>{
    const [r,h]=profile[j],a=TAU*i/n+.128;
    return [x+r*cos(a),y+h,z+r*sin(a)];
  };
  for(let i=0;i<n;i++){
    for(let j=0;j<profile.length-1;j++){
      const c=colour(i,j);
      m.face(vertex(i,j),vertex(i+1,j),vertex(i+1,j+1),vertex(i,j+1),c);
    }
    const j=profile.length-1;
    m.tri(vertex(i,j),vertex(i+1,j),[x,y+profile[j][1],z],colour(i,j));
  }
}

function fragments(m) {
  const x=16.04,z=-4.79;
  const y=grade(x)+1.027;
  m.rect(x,z,2.465,.776,y+.882,grade(x)-.526);
  m.box(x,z,2.435,.756,y-.137,y,0xb49773);
  for(const s of sides)m.box(x+s*.976,z,.244,.57,grade(x+s*.976)-.141,y-.113,metal);
  m.box(x,z+.325,2.446,.085,y,y+.883,0xd6c39f);
  if(!m.near)return;
  m.frame(x,z,PI,()=>panel(m,0,-.258,1.139,y+.422,y+.81,caption,0xfff9de,kilnArt));
  // The restored footed offering dish is about a handspan high.
  ceramic(m,x,z-.063,y,[[.123,0],[.113,.037],[.038,.075],[.034,.192],[.119,.219],[.123,.258],[.081,.233],[.038,.214]],
    (i,j)=>i%7<2 || j===6?0xd7d1b9:j<5?0x8b543d:0xb5b4a1,7);
  ceramic(m,x+.476,z-.051,y,[[.072,0],[.071,.033],[.143,.104],[.158,.202],[.122,.221],[.088,.097],[.043,.064]],
    (i,j)=>j>2?0x9aa488:i===4?0x838968:0x779079);
  ceramic(m,x-.501,z-.052,y,[[.086,0],[.152,.108],[.161,.194],[.106,.267],[.047,.297],[.044,.348],[.071,.373],[.059,.398],[.035,.372]],
    (i,j)=>j>6?0x443024:i===2||i===3?0xdcc195:0xb57243,8);
  ceramic(m,x+.912,z-.05,y,[[.081,0],[.114,.042],[.142,.111],[.114,.141],[.057,.033]],
    (i,j)=>j===4?0x675140:i%2?0xaf8162:0xc59159);
  for(let j=0;j<4;j++)m.box(x-.926,z-.044,.19-j*.012,.175,y+j*.042,y+.036+j*.042,0xbc9167);
}

function placard(m,x,z,a,uv) {
  m.frame(x,z,a,()=>{
    const y=grade(x);
    m.box(0,0,1.684,.137,y+.646,y+1.73,metal);
    for(const q of [0,PI])m.frame(0,0,q,()=>panel(m,0,.099,1.611,y+.69,y+1.68,uv,0xffffff,kilnArt));
    for(const s of sides)m.box(.611*s,0,.109,.104,y-.288,y+.683,0x71493a);
    m.rect(0,0,1.711,.208,y+1.764,y-.274);
  });
}

// Ground cover at the edge of the cut, kept outside the timber rails.
// A few exposed sherds break up the compacted soil on the kiln margins.
function margins(m){
  for(const [x,z,r] of [
    [-19,-6.33,.733],[-15.234,-3.124,.942],[-13.656,-3.074,.703],[-11.75,-2.932,.671],
    [-8.663,1.42,.92],[-8.636,3.13,.85],[-8.854,6.514,.874],[-5.947,9.728,.779],
    [-4.411,9.658,.712],[4.713,10.039,.894],[6.368,9.933,.737],[8.86,5.036,.784],
    [8.643,3.373,.88],[8.63,-1.804,.916],[10.114,-2.938,.734],[14.449,-2.9,.929],
    [15.885,-2.884,.744],[17.345,-2.891,.729],[26.685,-2.659,.873],[32.357,-2.775,.786],
    [34.681,-6.421,.872],[35.224,-4.53,.799],[35,-12.806,.9],[34.736,-14.341,.882],
    [24.951,-15.774,.891],[9.45,-15.721,.75],[-8.49,-15.766,.917],[-16.12,-15.947,.696]
  ]){
    const y=grade(x)-2.266;
    if(m.near){
      hedge(m,x,z,r,1.36*r,y);
      const c=tint(0x798947,.81+.225*noise(x-z));
      for(let i=0;i<7;i++){
        const a=TAU*i/7,h=.594+.225*noise(i+x);
        const u=x+r*.841*cos(a),v=z+r*.72*sin(a);
        m.tri([u-.116,y+.265,v],[u+.158,y+.274,v-.06],[u+.037,y+h,v+.124],c);
      }
    }else m.ring(x,z,r,r*.772,y+.015,r*.724,r*.644,y+1.22*r,0x718044,5);
  }
  if(!m.near)return;
  for(let i=0;i<178;i++){
    const x=-11.465+38.929*noise(i+817),q=i%2?1:-1;
    const k=noise(i+31),z=bedZ+q*(1.357+.422*k),y=grade(x)-.181+.162*k;
    const c=tint(i%7?0xac7454:0x9f9f72,.661+.544*noise(513-i));
    const w=.046+.086*noise(x);
    const p=[x-w,y-.034,z],r=[x+.077,y+.031,z+.036],v=[x,y+.086,z-.046],a=[x+.049,y+.039,z-.093];
    m.tri(p,r,v,c);m.tri(p,v,a,tint(c,.85));m.tri(v,r,a,tint(c,1.152));
  }
}

export function wonsanKiln(m) {
  pathFromVillage(m);
  gallery(m);
  protect(m);
  celadon(m);
  earthenware(m);
  shelter(m,-16.316,32.06,bedZ,5.326,4.417,10,1.606,3.775,2);
  shelter(m,-6.724,6.724,2.081,6.387,5.941,1,1.776,4.365,1);
  placard(m,4.313,8.02,PI,plan1);
  placard(m,25.632,-4.677,PI,plan2);
  fragments(m);
  margins(m);
  for(const [x,z,h,seed,ever] of [
    [-23.23,-3.52,6.088,4.581],[-12.275,1.689,5.703,9.227,true],
    [-10.525,10.523,6.832,5.23],[-2.757,12.054,7.706,2.143],
    [8.715,11.856,6.232,3.35,true],[13.181,7.926,5.741,2.653],
    [20.795,2.557,6.312,4.266],[28.764,2.951,6.695,5.054,true],
    [34.89,1.44,6.022,5.85],[-10.325,-19.104,6.351,6.68,true],
    [-6.571,-18.478,7.758,7.23],[5.764,-17.389,5.352,6.983,true],
    [15.974,-17.571,7.173,4.882],[22.127,-18.472,6.877,3.37],
    [40.49,-17.984,6.86,6.44]
  ])crown(m,x,z,grade(x)-2.08,h,seed,ever,true);
}
