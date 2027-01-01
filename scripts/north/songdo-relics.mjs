// Relative to the mapped mound, the Kangso pagoda and the gazetteer point
// of the bell stupa. No external geometry, photographs or lettering textures.
import { TEX, PI, TAU, sin, cos, abs, max, min, mix, tint } from './model-kit.mjs';

const sides = [-1,1];
const rock = 0xb9b19e, pale = 0xd1c8b3, dark = 0x837f71;
const roof = 0x50575a, edge = 0x737476, red = 0x954338, wood = 0x66352b;
const green = 0x366055, mint = 0x74a18a, ochre = 0xdaa760, plaster = 0xf1e6ca;
const paintings = {
  sign:[3,4,148,54], beam:[155,5,252,53], lattice:[6,64,70,146], guardian:[80,62,138,148],
  seated:[146,62,200,148], stele:[208,62,252,148], screen:[5,157,106,251],
  lotus:[116,158,199,252], mark:[207,156,252,204], window:[208,210,252,252]
};

function art(m,a,b,c,d,name,color=0xffffff) {
  const [x,y,r,t]=paintings[name];
  const uv=(i,j)=>[(i/256-.009)/.982,1-(j/256-.009)/.982];
  m.face(a,b,c,d,color,TEX.screen,[uv(x,t),uv(r,t),uv(r,y),uv(x,y)]);
}

function panel(m,x,z,w,b,t,name,color) {
  art(m,[x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z],name,color);
}

// Stack uncapped frusta, capping only the two ends. Each row is
// [height,radius,optional depth radius,optional horizontal displacement].
function turned(m,x,z,rows,color,n=8,theta=0) {
  const first=rows[0],last=rows.at(-1);
  const point=([y,r,d=r,u=0,v=0],i)=>[x+u+r*cos(i*TAU/n+theta),y,z+v+d*sin(i*TAU/n+theta)];
  for(let i=0;i<n;i++) {
    let a=point(first,i),b=point(first,i+1);
    if(first[1])m.tri([x+(first[3]||0),first[0],z+(first[4]||0)],a,b,tint(color,.76));
    for(let j=1;j<rows.length;j++) {
      const d=point(rows[j],i),c=point(rows[j],i+1);
      if(!rows[j][1])m.tri(a,d,b,color);
      else if(!rows[j-1][1])m.tri(a,d,c,color);
      else m.face(a,d,c,b,color);
      a=d;b=c;
    }
    if(last[1])m.tri([x+(last[3]||0),last[0],z+(last[4]||0)],b,a,color);
  }
}

function solid(m,x,z,w,d,y,t,c) {
  m.box(x,z,w,d,y,t,c);
  m.rect(x,z,w,d,t);
}

function walk(m,x,z,w,d,b,t,c,top=c,tex=TEX.stone) {
  m.box(x,z,w,d,b,t,c,tex,1,.46,top);
  m.tread(x,z,w,d,t);
}

function stair(m,x,z,w,depth,top,base,count,c=rock) {
  const run=depth/count, rise=(top-base)/(count+1);
  for(let i=0;i<count;i++) {
    const y=top-(i+1)*rise;
    walk(m,x,z+(i+.5)*run,w,run,y-rise-.13,y,tint(c,.82),i%2?c:tint(c,1.04),0);
    if(m.near)m.box(x,z+(i+.935)*run,w+.035,run*.21,y-.067,y-.008,tint(c,1.08));
  }
}

function ringBlock(m,x,z,r,y,n=8) {
  m.block(Array.from({length:n},(_,i)=>[x+r*cos((i+.5)*TAU/n),z+r*sin((i+.5)*TAU/n)]),y);
}

function pine(m,x,z,y,h,angle,leaf=0x48623e) {
  m.frame(x,z,angle,()=>{
    const p=(u,v,w)=>[u*h,y+v*h,w*h];
    const trunk=0x714938;
    if(!m.near) {
      m.beam(p(0,-.08,0),p(.08,.85,0),.058*h,trunk);
      turned(m,.08*h,0,[[y+.49*h,.16*h],[y+.63*h,.348*h],[y+h,.104*h]],leaf,5);
      return;
    }
    const chain=[p(0,-.13,0),p(.004,.21,-.01),p(.081,.44,.016),p(.015,.61,.03),p(.108,.784,0),p(.078,.932,.013)];
    for(let i=0;i<5;i++) {
      m.beam(chain[i],chain[i+1],(.073-.0104*i)*h,tint(trunk,.93+.045*i),6);
      const u=i*2.383;
      m.beam(p(0,.06,0),p(.19*cos(u),-.017,.17*sin(u)),.037*h,0x5c3e30,5);
    }
    ringBlock(m,h*.022,0,h*.055,y+h*.86,7);
    for(let i=0;i<7;i++) {
      const u=2.389*i+.37,rad=.274-.034*i,a=chain[2+Math.round(i/3)];
      const X=a[0]+h*rad*cos(u),Z=a[2]+h*rad*sin(u),Y=y+h*(.428+.076*i);
      const middle=[(X+a[0])*.5,a[1]+.021*h,(Z+a[2])*.5],end=[X,Y,Z];
      if(i<5) {
        m.beam(a,middle,.032*h,trunk,5);
        m.beam(middle,end,.023*h,trunk);
      } else m.beam(a,end,.026*h,trunk,5);
      const r=h*(.182+.039*cos(i*13));
      turned(m,X,Z,[[Y-r*.26,0,0],[Y,r*1.021,r*.881],[Y+r*.484,r*.55,r*.51,.171*r],[Y+.636*r,0,0,.224*r]],
        tint(leaf,.81+i*.066),5,u);
    }
  });
}

function boulder(m,x,z,y,w,h,theta,c=dark) {
  const r=w/2;
  turned(m,x,z,[[y-.25*h,r,.73*r],[y+h*.48,.98*r,.8*r,-r*.12],[y+h,.47*r,.39*r,r*.06]],c,6,theta);
}

function fern(m,x,z,y,size,c=0x64723e) {
  for(let j=0;j<7;j++) {
    const u=2.4*j+size,v=cos(u),w=sin(u),l=max(.166,size*(.73+.25*cos(j)));
    const a=[x,y-.055,z],b=[x+l*.58*v+l*.145*w,y+l*.73,z+l*.58*w-l*.145*v];
    const d=[x+l*.58*v-l*.145*w,y+l*.73,z+l*.58*w+l*.145*v],t=[x+l*v,y+l*.48,z+l*w];
    m.tri(a,b,d,tint(c,.74));m.tri(b,t,d,tint(c,1+.14*cos(j)));
  }
}

// Four sloping eaves below the recessed gable of the temple. The royal
// ritual roofs use the same concave tile courses with full-width gables.
function tileRoof(m,L,D,y,h,hip=false,ritual=false,royal=false) {
  const w=L/2,d=D/2,cut=hip?.54:0,g=w-cut*d;
  const near=m.near, sections=near?[-1,-.84,-.61,-.36,0,.36,.61,.84,1]:[-1,-.59,0,.59,1];
  const widths=t=>w-d*min(t,cut);
  const rise=(t,u)=>y+h*(.42*t+.58*t*t+(.084*(1-t)+.062)*abs(u)**4);
  const p=(s,t,u)=>[widths(t)*u,rise(t,u),s*d*(1-t)];
  const q=(s,t,u)=>[s*widths(t),rise(t,u),d*(1-t)*u];
  const drop=(a,v)=>[a[0],a[1]-v,a[2]];
  const rows=near?[0,.27,.54,.78,1]:[0,.54,1];
  const thick=min(.236,h*.114);
  const tread=(sample,s,i)=>{
    const a=sections[i-1],b=sections[i],u=sample(s,0,a),v=sample(s,0,b);
    const steps=sample===p?rows:rows.filter(r=>r<=cut);
    for(let j=1;j<steps.length;j++) {
      const t=steps[j-1],r=steps[j];
      const A=sample(s,t,a),B=sample(s,t,b),C=sample(s,r,b),E=sample(s,r,a);
      if(!near) {m.face(A,B,C,E,roof);continue;}
      const cols=Math.hypot(B[0]-A[0],B[2]-A[2])/.41;
      m.wall(A,B,E,C,tint(roof,.9+.047*j),TEX.tile,cols,(r-t)*d/.69);
      m.face(drop(A,thick),drop(B,thick),drop(C,thick),drop(E,thick),ritual?wood:green);
    }
    m.face(u,v,drop(v,thick),drop(u,thick),edge);
    if(!near)return;
    m.beam(drop(u,thick),drop(v,thick),thick*.57,ritual?red:mint);
    const n=Math.ceil(Math.hypot(v[0]-u[0],v[2]-u[2])/.313);
    for(let j=0;j<n;j++){
      const f=(j+.5)/n,A=mix(u,v,f),B=sample(s,.15,a+(b-a)*f);
      const cap=mix(B,A,1.033);
      const tile=min(.115,thick*.69);
      m.beam(cap,mix(A,B,.74),tile,i%2?edge:0x676d6a,4);
      if(L>9){
        const end=i=>{
          const a=i*PI/3,d=tile*.574*cos(a);
          return [cap[0]+(sample===p?d:0),cap[1]+tile*.574*sin(a),cap[2]+(sample===p?0:d)];
        };
        m.face(end(0),end(1),end(2),end(3),0x50565a);
        m.face(end(3),end(4),end(5),end(0),0x40494a);
        m.beam(drop(mix(A,B,.095),thick+.112),drop(mix(A,B,.94),thick+.097),.137,
          j%2?0xe2c89e:0x86543d);
      }
    }
  };
  for(const s of sides) {
    for(let i=1;i<sections.length;i++){
      tread(p,s,i);
      if(hip)tread(q,s,i);
    }
    const tip=[s*g,rise(1,1),0];
    const at=(t,u)=>[s*(g-.113),rise(t,1)-thick*.67,u*(1-t)*d];
    const foot=rise(cut,1)-thick-.058;
    const width=d*(1-cut);
    m.face([s*(g-.118),foot,-width],[s*(g-.118),foot,width],
      [s*(g-.118),y-.41,width],[s*(g-.118),y-.41,-width],ritual?wood:green);
    if(near) {
      m.box(s*(g-.119),0,.27,width*2+.15,foot-.13,foot+.09,ritual?wood:green);
      for(let i=-2;i<=2;i++) {
        const v=i*.31*d*(1-cut);
        const top=rise(1-abs(v)/d,1)-thick*.71;
        m.box(s*(g-.09),v,.17,.14,foot,top,ritual?red:mint);
      }
      m.box(s*(g-.069),0,.22,2.49*width*.52,foot+.29*h,foot+.36*h,wood);
    }
    for(const a of sides) {
      for(let i=1;i<rows.length;i++){
        const r=rows[i-1],t=rows[i];
        const A=p(a,r,s),B=p(a,t,s);
        m.beam(A,B,near?.158:.13,edge,near?6:4);
        if(t<=cut)continue;
        const P=at(r,a),Q=at(t,a);
        m.face(P,Q,[Q[0],foot,Q[2]],[P[0],foot,P[2]],ritual?0xc6ae86:plaster);
        if(near){
          m.beam(drop(A,thick),drop(B,thick),.17,ritual?red:wood);
          m.face(A,B,drop(B,thick),drop(A,thick),edge);
        }
      }
    }
    if(royal) {
      // The wind boards have a bowed lower edge and vertical joints.
      const lo=u=>y-.873+.739*u*u;
      const top=u=>rise(1-abs(u),1)-thick*.529;
      const planks=near?Math.ceil(2*d/.246)*2:8;
      for(let j=0;j<planks;j++){
        const l=2*j/planks-1,r=2*(j+1)/planks-1;
        const x=s*(g+.062);
        m.face([x,lo(l),d*l],[x,lo(r),d*r],[x,top(r),d*r],[x,top(l),d*l],
          near?tint(red,.896+.097*cos(2.771*j)):red);
      }
      for(const a of sides)for(let i=1;i<rows.length;i++) {
        const A=p(a,rows[i-1],s),B=p(a,rows[i],s);
        m.beam(drop(A,-.096),drop(B,-.096),.198,0xe5deca,near?6:4);
      }
    }
    const X=s*(g+.12);
    m.beam(tip,[X,tip[1]+.16,0],.26,edge);
    if(near){
      m.beam([X,tip[1]+.052,0],[X+s*.114,tip[1]+.43,0],.19,edge);
      m.beam([X-.14*s,tip[1]+.126,0],[X+s*.08,tip[1]+.39,0],.14,0x444c50);
    }
  }
  for(let i=1;i<sections.length;i++) {
    const a=p(1,1,sections[i-1]),b=p(1,1,sections[i]);
    m.beam(a,b,.28,edge,near?8:4);
    if(near||royal)m.beam(drop(a,-.138),drop(b,-.138),royal?.187:.137,royal?plaster:0x444a4d);
  }
}

function pillar(m,x,z,y,t,r,c=red) {
  if(m.near){
    turned(m,x,z,[[y-.05,r*1.63],[y+.175,r*1.59],[y+.255,r*1.15]],rock,8,PI/8);
    turned(m,x,z,[[y+.22,r*.94],[y+(t-y)*.34,r*1.07],[t,r*.84]],c,10);
    m.box(x,z,r*2.63,r*2.63,t-.14,t+.12,wood);
    m.rect(x,z,r*2.24,r*2.24,t);
  } else m.box(x,z,r*2,r*2,y,t,c);
}

function bracket(m,x,z,b,k,dir) {
  // Alternating transverse and longitudinal arms, painted end grain.
  for(let i=0;i<3;i++) {
    const y=b+.264*i*k,w=(.55+.216*i)*k,d=(.78+.31*i)*k;
    const c=i%2?0x588773:0x376257;
    m.box(x,z,w,.25*k,y,y+.19*k,c);
    m.box(x,z,.236*k,d,y+.125*k,y+.283*k,c);
    const u=z+dir*d/2;
    m.beam([x,y+.06*k,u],[x,y+.264*k,u+dir*.26*k],.176*k,i===2?red:ochre);
    for(const s of sides)
      m.box(x+s*w*.36,z,.148*k,.31*k,y+.15*k,y+.29*k,i===1?mint:red);
  }
}

function doorway(m,x,z,w,y,t,leaves,temple) {
  const h=t-y,u=w/leaves;
  m.box(x,z,w,.163,y,t,temple?0xc59650:wood);
  for(let j=0;j<leaves;j++) {
    const c=x+(j+.5-leaves/2)*u;
    m.box(c,z+.091,u-.049,.085,y+.074,t-.079,temple?0x913c35:0x8a4935);
    m.box(c,z+.127,u-.157,.071,y+.137,y+h*.271,temple?0xae5a43:0x6a382c);
    panel(m,c,z+.171,u-.152,y+h*.329,t-.164,temple?'lattice':'window');
    if(temple) {
      m.box(c,z+.152,u-.073,.056,y+h*.282,y+h*.306,0xd5815d);
      m.box(c,z+.16,.106,.097,y+h*.442,y+h*.481,0x986633);
    }
  }
}

function greatHall(m) {
  const xs=[-8.22,-5.24,-1.96,1.96,5.24,8.22],front=5.73,base=1.32;
  m.frame(2.1,-9.93,0,()=>{
    walk(m,0,0,19.74,16.28,-.14,base,0x988d7b,0xc3b497);
    const risers=[[-6.74,2.15],[0,2.49],[6.74,2.15]];
    if(m.near){
      m.box(0,0,19.9,16.39,1.09,1.285,pale);
      for(let i=0;i<26;i++) {
        const a=(i-12.5)*.754;
        if(risers.some(([x,w])=>abs(x-a)<w/2+.04))continue;
        m.box(a,8.134,.736,.123,.348,.662,i%3?rock:0x9a917e);
        m.box(a,8.135,.733,.112,.703,1.033,i%3?0xa89f8c:pale);
      }
    }
    for(const [x,w]of risers)stair(m,x,8.14,w,2.76,base,0,7,pale);
    const b=4.72;
    m.box(0,0,16.46,11.21,base,b+.54,0xe6d6ae);
    m.rect(0,0,16.72,11.54,6.21);
    m.box(0,0,16.98,11.83,b-.31,b+.94,0x344f43);
    m.box(0,0,19.12,14.04,b+.82,b+1.28,0x56392f);
    if(m.near) {
      m.box(0,0,16.78,11.49,base+.082,base+.208,0xcaa269);
      for(const s of sides) {
        m.box(s*8.22,0,.24,11.79,b-.26,b-.072,mint);
        m.box(0,s*front,16.77,.34,b-.347,b-.122,wood);
        for(const z of [-3.44,-1.132,1.132,3.44]){
          pillar(m,s*8.25,z,base,b-.17,.212);
          m.frame(s*8.36,z,-s*PI/2,()=>bracket(m,0,0,b-.05,.94,1));
        }
        m.frame(s*8.32,0,-s*PI/2,()=>{
          for(const z of [-2.29,0,2.29]){
            m.box(z,.027,1.667,.139,1.945,3.959,0xa4573a);
            for(const a of sides)panel(m,z+.382*a,.124,.67,2.117,3.84,'window');
            m.box(z,.13,1.703,.23,1.931,2.097,wood);
          }
          for(const z of [-4.61,-2.29,0,2.29,4.61])panel(m,z,.085,1.823,4.443,4.641,'beam');
        });
        for(const x of xs) {
          pillar(m,x,s*front,base,b-.173,.243);
          bracket(m,x,s*front,b-.135,1.19,s);
        }
        m.box(0,s*6.36,18.67,.298,b+.793,b+1.13,red);
        m.box(0,s*6.51,18.58,.29,b+1.026,b+1.23,mint);
        for(const x of [-8.31,8.31]){
          m.beam([x,b+.43,s*front],[x*1.146,b+.98,s*7.36],.301,wood);
          m.beam([x,b+.72,s*front],[x*1.21,b+1.11,s*7.95],.24,0x3f705e);
        }
      }
    }
    for(let i=1;i<xs.length;i++) {
      const x=(xs[i]+xs[i-1])/2,w=xs[i]-xs[i-1]-.386;
      if(m.near) {
        doorway(m,x,5.687,w,base+.164,4.365,i===3?4:3,true);
        m.box(x,5.76,.39+w,.36,4.311,4.607,0x477160);
        for(const s of sides) {
          const a=x+w*.254*s;
          bracket(m,a,5.88,b-.065,1.034,1);
          panel(m,a,6.702,w*.51,5.548,5.734,'beam');
          panel(m,a,5.984,w*.48,4.345,4.586,'beam');
          m.box(x+s*w*.486,5.759,.083,.374,1.508,4.34,0xd7ac64);
        }
        m.box(x,-5.59,w,.164,base+.312,4.205,0xc4b285);
        m.frame(x,-5.69,PI,()=>doorway(m,0,0,w*.718,base+.244,4.169,3,false));
      } else m.box(x,5.693,w,.13,base+.168,b-.321,0x753930);
    }
    m.box(0,6.845,3.39,.276,4.33,5.546,wood);
    if(m.near){
      for(const x of sides)m.beam([x*1.368,5.435,6.831],[x*1.37,5.9,6.27],.115,wood);
      panel(m,0,7.02,3.293,4.37,5.507,'sign');
    }
    tileRoof(m,22.46,17.71,6.03,3.22,true);
  });
}

function sideRoom(m) {
  m.frame(-13.54,-9.28,-.021,()=>{
    walk(m,0,.062,4.548,4.036,-.1,.47,rock,pale);
    stair(m,0,2.08,1.72,1.01,.47,0,2);
    solid(m,0,-.22,4.083,3.17,.47,3.15,0xe7d9be);
    m.box(0,0,4.31,3.63,2.976,3.365,wood);
    for(const x of [-1.98,-.71,.71,1.98])pillar(m,x,1.53,.47,3.016,.116,0x78412c);
    if(m.near){
      doorway(m,0,1.446,1.197,.595,2.78,2,false);
      for(const a of sides){
        m.box(a*1.362,1.386,.861,.173,1.413,2.583,wood);
        panel(m,a*1.362,1.503,.709,1.502,2.492,'window');
        m.box(a*1.992,-.029,.116,2.98,.654,.788,wood);
      }
    }
    tileRoof(m,5.37,4.949,3.427,1.17,false,true);
  });
}

function stoneEave(m,x,z,b,w,h) {
  const r=w/2;
  if(!m.near) {
    m.box(x,z,w,w,b,b+h,rock);
    return;
  }
  const foot=b+.44*h,lift=min(w*.05,.046);
  for(let i=0;i<4;i++)m.frame(x,z,i*PI/2,()=>{
    const p=(u,k,y)=>[r*k*u,y,r*k],us=[-1,-.63,0,.63,1];
    for(let j=1;j<us.length;j++){
      const a=us[j-1],c=us[j];
      const l=p(a,1,foot+lift*a**4),t=p(c,1,foot+lift*c**4);
      const B=p(a,.993,b+.64*lift*a**4),C=p(c,.993,b+.64*lift*c**4);
      m.face(B,C,t,l,tint(rock,.96+.05*cos(i*13+j)));
      m.face(l,t,p(c,.66,b+h),p(a,.66,b+h),pale);
      m.face(B,C,p(c,.5,b-.029),p(a,.5,b-.029),dark);
    }
  });
  m.box(x,z,w*.659,w*.659,b+h-.057,b+h+.037,rock);
}

function pagoda(m,original) {
  const scale=original?1:.818, r=original?1.46:1.31;
  const plinth=(y,t,w,c)=>m.box(0,0,w,w,y,t,c);
  plinth(-.081,.125,r,rock);
  plinth(.125,.227,r-.095,pale);
  const b=.362*scale,t=.88*scale;
  plinth(.226,b,1.213*scale,rock);
  plinth(b,t,.979*scale,original?0xcfc2ac:0xb4ac9b);
  plinth(t,t+.144*scale,1.219*scale,pale);
  if(m.near&&original)for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    panel(m,0,.52,.76,b,t,'guardian');
    const brow=t-.133;
    turned(m,0,.523,[[brow-.066,.061,.028],[brow,.083,.056],[brow+.072,.076,.041]],0xc2b8a4,6);
    m.beam([-.202,b+.066,.538],[.215,t-.128,.571],.034,rock);
    m.beam([-.161,b+.252,.526],[.037,b+.179,.554],.043,pale);
    m.beam([.162,b+.241,.526],[.039,b+.171,.565],.042,rock);
    for(const a of sides)m.box(.44*a,.499,.073,.055,b+.013,t-.012,rock);
    for(let j=-2;j<=2;j++) {
      panel(m,j*.236,.635,.221,.244,b,'lotus');
      panel(m,j*.236,.635,.222,t+.018,t+.125,'lotus');
    }
  });
  const stages=original?[.907,.54,.463,.412,.36,.306]:[.811,.62,.573,.52,.44];
  let y=1.021*scale;
  for(let j=0;j<stages.length;j++) {
    const w=(.795-j*.078)*scale,depth=1.452*w,h=stages[j]*scale;
    const x=(.012+j*.006)*cos(3*j+.4),z=.013*sin(j*4);
    const T=y+.644*h;
    m.box(x,z,w,w,y,T,original?0xcfc2ac:rock);
    if(m.near&&original)for(let k=0;k<4;k++)m.frame(x,z,k*PI/2,()=>{
      panel(m,0,w/2+.026,w*.819,y+.018,T-.013,'seated');
      if(j>2)return;
      const l=h*.52;
      turned(m,0,w/2+.034,[[y+l*.194,l*.333,.037],[y+l*.39,l*.379,.064],[y+l*.69,l*.225,.046]],pale,6);
      m.disc(0,w/2+.044,l*.131,y+l*.67,y+l*.963,pale,7);
    });
    stoneEave(m,x,z,T,depth,h*.356);
    y+=h;
  }
  const top=original?4.5:3.528;
  const gap=(top-y)*.253;
  for(let j=0;j<3;j++) {
    const R=scale*(.236-.019*j),Y=y+j*gap;
    if(m.near)turned(m,0,0,[[Y,R*.836],[Y+gap*.29,R],[Y+gap*.67,R*.923],[Y+gap,R*.68]],j%2?rock:pale,8,PI/8);
    else m.box(0,0,1.85*R,1.85*R,Y,Y+gap,pale);
  }
  turned(m,0,0,[[y+3*gap,.116*scale],[top-.582*(top-y-3*gap),.144*scale],[top,.048]],pale,m.near?10:5);
  m.rect(0,0,r,r,top);
}

export function gangso(m) {
  walk(m,-1.23,-8.94,34.98,22.2,-.49,0,rock,0xbeac8a);
  greatHall(m);
  sideRoom(m);
  pagoda(m,true);
  m.frame(4.2,0,.056,()=>pagoda(m,false));
  for(const [x,z,h,a]of [[-15.51,-2.96,6.14,1.9],[-10.65,-16.01,7.41,3.32],
    [14.95,-9.28,8.93,3.31],[14.79,-3.48,5.76,-.32],[11.26,-19.78,8.46,1.6],[-14.22,-14.16,8.14,.832],[-7.16,-19.81,8.39,1.72]])pine(m,x,z,0,h,a);
  if(!m.near)return;
  for(const x of [-4.64,2.1,8.84]){
    m.box(x,1.539,x===2.1?2.48:1.91,.988,.005,.043,0xa49377,TEX.paving,.56,.45,0xb1a080);
  }
  for(const a of sides)for(let i=0;i<15;i++){
    const x=a<0?-17.5+.44*cos(i*1.87):15.09+.552*cos(i*2.309);
    const z=-18.6+i*1.318;
    const r=.52+.28*cos(i*4.15);
    boulder(m,x,z,-.075,r*1.76,r*.608,i,0x8f8a74);
    fern(m,x-.52*a,z+.235,0,.49+.24*sin(i),i%2?0x627c45:0x878f53);
  }
}

// The two published descriptions count 16 petals at the foot, nine at
// the shoulder and seven below them. The latter sit on the curved bell,
// so their veins follow the stone profile instead of floating in front.
function bellStupa(m) {
  const gray=0xb3a59d;
  const base=[[0,1.056],[.162,1.053],[.216,.886],[.309,.87],[.447,.76],[.48,.708]];
  const body=[[.48,.568],[.55,.616],[.72,.656],[.912,.662],[1.046,.634],[1.178,.589],
    [1.291,.508],[1.366,.412],[1.406,.292],[1.43,.171]];
  turned(m,0,0,base,m.near?0xafa496:rock,8,PI/8);
  turned(m,0,0,body,gray,m.near?32:10);
  const cap=[[1.43,.2],[1.49,.216],[1.526,.141],[1.56,.185],[1.618,.182],
    [1.647,.127],[1.7,.166],[1.742,.156],[1.777,.111],[1.807,.186],[1.874,.132],[1.94,0]];
  turned(m,0,0,cap,0xa69787,m.near?16:7,PI/16);
  ringBlock(m,0,0,1.071,1.94);
  if(!m.near)return;
  const bell=(a,y,out)=>{
    const i=body.findIndex(([h])=>h>=y);
    const [b,r]=body[i-1],[t,R]=body[i];
    const u=r+(R-r)*(y-b)/(t-b)+out;
    return [u*sin(a),y,u*cos(a)];
  };
  for(const [n,offset,tip,start]of [[7,PI/7,.997,1.24],[9,0,1.236,1.399]]){
    for(let i=0;i<n;i++){
      const a=i*TAU/n+offset,k=PI/n;
      const row=[[tip,.031],[tip+(start-tip)*.31,.61],[tip+(start-tip)*.66,.91],[start,.72]];
      for(const s of sides) {
        const p=(j,u)=>bell(a+s*k*u*row[j][1],row[j][0],u>.9?.026:u===0?.041:.039);
        const inner=(j,u)=>bell(a+s*k*u*row[j][1],row[j][0],-.041);
        for(let j=1;j<row.length;j++) {
          const c=i%2?0xc6b8a9:0xbfb0a1;
          if(j===1)m.tri(p(0,0),p(1,0),p(1,1),tint(c,1+.04*s));
          else {
            m.face(p(j-1,0),p(j,0),p(j,.61),p(j-1,.61),tint(c,1+.064*s));
            m.face(p(j-1,.61),p(j,.61),p(j,1),p(j-1,1),0xa49a8c);
          }
          m.face(j===1?p(0,0):p(j-1,1),p(j,1),inner(j,1),j===1?inner(0,0):inner(j-1,1),0x907e6d);
        }
        m.face(p(3,0),p(3,1),inner(3,1),inner(3,0),0xab9d8f);
      }
    }
  }
  for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
    for(const s of sides){
      const l=s*.158-.147,r=l+.294;
      art(m,[l,.309,.828],[r,.309,.828],[r*.87,.462,.724],[l*.87,.462,.724],'lotus',0xe8e5e3);
    }
    for(let j=0;j<4;j++){
      const a=.66*(j/4-.393),c=.54*(j/4-.507);
      m.tri([a-.066,.044,.986],[a+.053,.024,.986],[a,.096,.986],j%2?0x938d76:0x8a806d);
      m.tri([c-.051,.236,.833],[c+.071,.26,.833],[c+.022,.293,.833],0x8a846e);
    }
  });
  art(m,bell(-.189,.664,.029),bell(.189,.664,.029),bell(.189,.954,.028),bell(-.189,.954,.028),'mark',0xddd9e9);
  for(let i=0;i<27;i++){
    const a=.43+(TAU-.86)*(i+.35)/27,y=.53+.371*(.5+.49*sin(i*12.87));
    const c=i%3?0x9f968a:0xa9a18f;
    m.face(bell(a-.054,y,.017),bell(a+.035,y-.012,.016),bell(a+.066,y+.029,.016),bell(a-.004,y+.066,.018),c);
  }
}

// An octagon is the union of four 45 degree rotations of the same
// rectangle. These walkable strips meet the coping even on the diagonals.
function stoneOctagon(m) {
  const r=5/cos(PI/8),w=10*(Math.SQRT2-1);
  m.ring(0,0,r,r,-.59,r,r,0,0x8e836c,8,0x8c925e,PI/8);
  for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
    if(i<4)m.tread(0,0,w,10,0);
    for(const [j,count,b,t]of [[0,3,-.536,-.234],[1,4,-.212,.025]]){
      const step=w/count;
      for(let n=0;n<count;n++){
        const x=(n-(count-1)/2)*step;
        const d=j?.441:.327,z=5.046-d/2;
        const c=tint(j?0xbab09c:0x9d9682,.929+.13*sin(i*2.771+n*4.731));
        m.box(x,z,step-.024,d,b,t,c);
        if(!m.near)continue;
        for(let k=0;k<5;k++){
          const a=i*47.4+n*23.1+k*3.44+j*29.73;
          const dx=x+step*(.75*(k/4-.5)+.046*cos(a)),y=b+.116+.037*cos(a*1.523);
          const r=.081+.041*sin(a*3.838);
          m.face([dx-r,y-.03,5.073],[dx+r*.39,y-.047,5.073],[dx+r,y+.038,5.073],[dx-r*.31,y+.046,5.073],
            k%3===2?0x788064:0x878367);
          m.tri([dx-r*.43,y+.034,5.072],[dx+r*.54,y+.054,5.072],[dx+.031,y+.081,5.072],0x969373);
        }
        if(j&&n!==0){
          m.box(x-step/2-.005,5.027,.053,.061,-.19,-.026,0x6b6a55);
          fern(m,x-step/2-.016,4.856,.017,.137+.066*cos(n+i));
        }
      }
    }
  });
  stair(m,0,5,2.27,1.104,0,-.52,2,pale);
}

function grove(m,x,z,y,h,theta,col) {
  m.frame(x,z,theta,()=>{
    const trunk=0x655245;
    m.beam([0,y-.68,0],[.34,y+.725*h,.23],.056*h,trunk,m.near?7:4);
    if(!m.near){
      turned(m,0,0,[[y+h*.38,h*.106],[y+h*.64,h*.354],[y+h,h*.131]],col,6);
      return;
    }
    ringBlock(m,.073,.03,h*.038,y+h*.78);
    for(let i=0;i<7;i++){
      const a=2.4*i,r=h*(.22-.019*i);
      const X=r*cos(a)+.27,Z=r*sin(a)+.19;
      const Y=y+h*(.51+.057*i),u=h*(.232-.012*i);
      const root=[.194,y+h*(.283+.035*i),.144],branch=[X*.79,Y-.91,Z*.67];
      m.beam(root,branch,h*.028,trunk,5);
      m.beam(branch,[X,Y,Z],h*.019,trunk);
      m.beam([0,y+.37,0],[cos(a)*h*.112,y-.071,sin(a)*h*.104],.188,0x58463b);
      const c=tint(col,.829+.066*i);
      turned(m,X,Z,[[Y-.42*u,u*.534],[Y+.089*u,u,u*.88],[Y+.68*u,u*.76,u*.75,.19*u],[Y+u,.32*u,.4*u,.214*u]],c,6,a);
      for(let j=0;j<3;j++){
        const v=a+2*j;
        const a1=X+u*.89*cos(v),b1=Z+u*.74*sin(v);
        turned(m,a1,b1,[[Y-.214*u,0,0],[Y+.066*u,u*.391,u*.367],[Y+.461*u,0,0,.051*u]],tint(c,.96+.045*j),5,v);
      }
    }
  });
}

function woodland(m) {
  const trees=[
    [-6.54,-5.07,6.84,.87],[-4.86,-7.16,8.74,3.98],[-1.54,-6.81,8.36,5.74],
    [1.86,-6.32,7.28,.14],[5.16,-7.14,9.275,2.77],[7.32,-4.31,6.98,2.36],
    [6.74,-1.77,6.72,1.32],[-7.61,-1.28,8.42,3.24],[6.88,4.32,7.34,.81],
    [-7.19,6.88,7.54,4.91],[-5.87,7.43,6.12,1.1],[6.57,7.74,7.12,.28],
    [-11.34,-4.43,11.39,1.42],[-9.66,6.33,9.27,1.77],[11.82,.62,9.63,3.31],
    [8.73,-10.72,11.16,1.48],[-.65,-11.57,13.02,5.71],[-8.78,-11.42,12.66,4.5]
  ];
  for(const [i,[x,z,h,a]]of trees.entries()) {
    const y=i>=12?-1.28:-.52;
    if(i%3===1)pine(m,x,z,y,h,a,i%2?0x425d3d:0x38593b);
    else if(m.near||i%2===0)grove(m,x,z,y,h,a,i%5?0x557139:0x879241);
  }
  if(!m.near)return;
  for(let i=0;i<62;i++){
    const a=.37+5.49*i/62,r=7.53+.37*cos(7.52*i);
    const x=sin(a)*r,z=cos(a)*r;
    const w=.96+.48*sin(4.87*i);
    if(x<-5.2&&z>-.53&&z<4.31)continue;
    if(a<1.05||a>5.26)continue;
    const h=w*.427;
    boulder(m,x,z,-.54,w,h,a,i%4?0x777964:0x83806a);
    if(h>.445)ringBlock(m,x,z,.43*w,h-.545,6);
    fern(m,x+.44,z-.278,-.54,.754+.18*sin(a*i),0x526633);
    fern(m,x-.344,z+.34,-.54,.434+.198*cos(i),0x809b48);
  }
  for(let i=0;i<20;i++) {
    const a=.88+i*.247,r=7.11+.605*sin(3.44*i),x=r*sin(a),z=r*cos(a);
    if((x<0&&z>-.91)||(x>0&&z>3.19))continue;
    const h=.376+.114*cos(2.401*i);
    for(let j=0;j<3;j++){
      const X=x+.633*cos(2.11*j),Z=z+.527*sin(2.11*j),Y=h*(.81+.29*cos(j));
      turned(m,X,Z,[[-.52,.23],[-.52+Y*.37,.74,.665],[-.52+Y,.334]],j===1?0x546331:0x617d42,6,a);
      if(Y<.31)continue;
      if(i%3===0)for(let k=0;k<4;k++){
        const l=k*2.29;
        turned(m,X+.33*cos(l),Z+.31*sin(l),[[Y-.622,.038],[Y-.54,.084],[Y-.45,.03]],k%2?0xc0807c:0xdfa395,5);
      }
    }
  }
  for(let i=0;i<126;i++) {
    const a=.513+5.19*i/126,r=3.583+.669*sin(16.463*i);
    const x=r*sin(a),z=r*cos(a),b=.941*cos(a),c=.941*sin(a);
    if(z<1.75&&i%5<2) {
      fern(m,x,z,.01,.17+.089*cos(i),i%2?0x687c42:0x677a39);
      fern(m,x-.126,z+.054,.01,.14+.092*sin(i),0x929854);
    }
    m.tri([x-c*.158,.024,z-b*.158],[x+b*.044,.021,z-c*.044],[x-b*.064,.024,z+c*.064],
      i%3?0xb49854:0x827048);
  }
}

export function hwajang(m) {
  walk(m,0,.4,17.84,17.84,-1.64,-.52,0x847863,0x788550);
  stoneOctagon(m);
  bellStupa(m);
  stair(m,0,9.32,2.27,1.936,-.52,-1.28,3);
  m.frame(-8.92,1.17,PI/2,()=>stair(m,0,0,2.17,1.869,-.52,-1.28,3));
  woodland(m);
  if(!m.near)return;
  for(let i=0;i<13;i++){
    const x=.106*cos(i*2.233),z=i<6?1.26+.594*i:6.306+(i-6)*.452;
    const y=i<6?0:-.52;
    const h=i<6?.513:.397;
    // Irregular stepping stones with joints full of grass.
    for(const s of sides){
      const w=.736+.125*cos(i*2.244+s);
      m.box(x+s*(w*.5+.024),z,w,h,y-.041,y+.027,i%3?0xb1a386:0xa2997b);
    }
  }
  for(const s of sides){
    for(let j=0;j<6;j++) {
      const x=s*(2.13+j*1.18),h=j===4?.19:.31+.079*cos(j*s);
      m.box(x,9.19,1.147,.371,-.688,h-.52,j%2?0x86816c:0x918465);
      m.box(x,9.19,1.151,.381,h-.526,h-.487,j%3?0x67713d:0x757849);
      fern(m,x,8.633,-.526,.423+.23*cos(j),0x6a7e44);
    }
  }
}

// All the figures below are carvings. Mass under the bodies of the
// horses and the folded robes intentionally remains part of the block.
const granite=0xaea999, shade=0x878776;
function carvedHead(m,b,helmet) {
  turned(m,0,.091,[[b,.118,.141],[b+.157,.242,.21],[b+.388,.281,.23],[b+.554,.263,.205]],granite,10);
  for(const s of sides) {
    m.beam([.154*s,b+.452,.296],[.023*s,b+.416,.349],.063,pale);
    m.beam([.154*s,b+.383,.295],[.054*s,b+.37,.322],.034,shade);
    m.beam([.244*s,b+.418,.024],[.249*s,b+.223,.106],.103,granite,6);
    m.beam([.028*s,b+.182,.304],[.139*s,b+.123,.257],.05,rock);
  }
  turned(m,0,.307,[[b+.232,.069,.062],[b+.264,.084,.091],[b+.443,.043,.038]],rock,5);
  m.beam([-.078,b+.104,.278],[.078,b+.104,.278],.031,shade);
  if(helmet) {
    turned(m,0,.039,[[b+.471,.304],[b+.56,.302],[b+.735,.196],[b+.79,.068],[b+.875,.056]],0xa09d8d,9);
    for(const s of sides)m.beam([s*.257,b+.559,.091],[s*.318,b+.081,-.036],.141,shade,5);
  } else {
    turned(m,0,.034,[[b+.501,.281,.264],[b+.639,.296,.234],[b+.834,.263,.216],[b+.908,.176,.162]],0xa9a593,9);
    for(let i=-2;i<=2;i++) {
      const x=i*.084;
      m.beam([x,b+.629,.27-.014*i*i],[x,b+.877,.204-.014*i*i],.047,pale,5);
    }
  }
}

function attendant(m,y,martial) {
  if(!m.near) {
    m.box(0,0,.804,.77,y,y+1.796,granite);
    m.box(0,0,.568,.499,y+1.762,y+2.422,rock);
    return;
  }
  m.rect(0,.04,.981,.935,y+2.49);
  m.box(0,0,.946,.817,y,y+.106,shade);
  turned(m,0,0,[[y+.09,.466,.379],[y+.46,.453,.354],[y+1.13,.399,.354],
    [y+1.601,.446,.327],[y+1.84,.331,.281],[y+1.931,.184,.146]],granite,9,PI/2);
  carvedHead(m,y+1.63,martial);
  for(const s of sides){
    const elbow=[s*.321,y+1.226,.249],palm=[s*.066,y+1.217,.428];
    m.beam([s*.281,y+1.648,.082],elbow,.302,rock,6);
    m.beam(elbow,palm,.239,granite,6);
    m.beam([s*.173,y+1.22,.391],[s*.144,y+1.224,.414],.279,pale,7);
    turned(m,.061*s,.453,[[y+1.134,.071,.065],[y+1.215,.106,.104],[y+1.308,.072,.076]],rock,6);
    for(let i=0;i<3;i++) {
      const p=[s*(.141+.044*i),y+1.106,.324-.013*i];
      const q=[s*(.185+.043*i),y+.537+.121*i,.323-.028*i];
      const r=[s*.396,y+.304+.149*i,.212];
      m.beam(p,q,.053,rock);
      m.beam(q,r,.052,rock);
      m.beam(r,[s*.442,r[1]+.046,-.059],.049,rock);
    }
    m.beam([s*.218,y+1.715,.261],[0,y+1.4,.366],.068,pale);
    if(martial){
      m.beam([s*.322,y+1.636,.121],[s*.449,y+1.345,.197],.178,shade,7);
      m.beam([s*.272,y+.379,.154],[s*.275,y+.128,.427],.188,rock,6);
      for(let i=0;i<4;i++) {
        const b=y+.467+i*.147;
        m.beam([s*.093,b+.052,.341],[s*.357,b,.234],.066,shade);
        m.beam([s*.357,b,.234],[s*.427,b+.058,-.004],.064,shade);
      }
    }
  }
  if(martial) {
    m.beam([0,y+.146,.421],[0,y+1.412,.472],.105,rock,6);
    m.box(0,.458,.4,.121,y+1.027,y+1.127,0x959381);
  } else {
    m.beam([0,y+.991,.458],[0,y+1.556,.418],.111,pale);
    m.beam([0,y+.138,.38],[0,y+1.081,.359],.081,rock);
  }
}

function steed(m,y) {
  if(!m.near) {
    m.box(0,0,.776,1.595,y,y+1.419,granite);
    m.box(0,.726,.479,.542,y+.922,y+1.821,rock);
    return;
  }
  m.rect(0,.045,.96,2.151,y+1.976);
  m.box(0,0,.904,1.741,y,y+.148,shade);
  turned(m,0,-.06,[[y+.58,.254,.592],[y+.801,.426,.786],[y+1.309,.475,.87],[y+1.485,.323,.731],
    [y+1.548,.098,.516]],granite,9,PI/2);
  turned(m,0,.456,[[y+.945,.312,.341],[y+1.49,.312,.382],[y+1.896,.209,.196,0,.164]],granite,8);
  turned(m,0,.882,[[y+1.307,.145,.169,0,.151],[y+1.441,.177,.171,0,.117],
    [y+1.752,.254,.235,0,-.023],[y+1.93,.182,.217,0,-.127]],granite,8);
  m.beam([0,y+1.37,-.811],[0,y+.249,-.926],.177,0x9c9887,6);
  m.beam([-.089,y+1.348,1.176],[.089,y+1.348,1.176],.037,shade);
  m.beam([0,y+1.521,.183],[0,y+1.904,.602],.12,shade,6);
  for(const s of sides) {
    for(const a of sides) {
      const x=.216*s,z=.517*a;
      turned(m,x,z,[[y+.135,.204,.262],[y+.277,.156,.182],[y+.579,.133,.157],[y+1.011,.212,.216]],rock,7);
    }
    m.beam([s*.133,y+1.851,.78],[s*.168,y+2.052,.681],.107,granite,5);
    m.beam([s*.166,y+1.695,1.063],[s*.222,y+1.737,.976],.058,shade,5);
    m.beam([s*.151,y+1.755,1.054],[s*.224,y+1.797,.949],.064,rock,5);
    m.beam([s*.104,y+1.448,1.135],[s*.075,y+1.401,1.169],.05,shade,5);
  }
}

function watcher(m,tiger) {
  const c=tiger?0xb5aa95:0xb7b5a2;
  if(!m.near) {
    m.box(0,-.14,.649,1.296,0,.882,c);
    m.box(0,.46,.533,.527,.646,1.211,granite);
    return;
  }
  m.rect(0,-.045,.977,1.807,1.38);
  m.box(0,0,.784,1.608,-.076,.103,shade);
  turned(m,0,-.108,[[.084,.249,.526],[.342,.353,.653],[.703,.407,.713],[.918,.246,.543]],c,7,PI/2);
  const y=tiger?.878:1.067;
  turned(m,0,.365,[[.362,.238,.295],[y-.072,.257,.301],[y+.136,.172,.19]],c,8);
  turned(m,0,.547,[[y-.137,.158,.146],[y+.048,tiger?.31:.232,.236],[y+.227,.274,.197],[y+.287,.138,.108]],c,8);
  turned(m,0,.762,[[y-.114,.132,.126],[y+.039,.177,.136],[y+.137,.099,.065]],rock,6);
  for(const s of sides){
    m.beam([s*.261,.232,-.527],[s*.294,.719,-.43],.233,granite,6);
    m.beam([s*.194,.697,.379],[s*.195,.177,.558],.187,rock,6);
    m.box(s*.187,.618,.219,.271,.076,.237,c);
    m.beam([s*.229,y+.141,.69],[s*.134,y+.08,.755],.057,shade,5);
    m.beam([s*.217,y+.173,.671],[s*.099,y+.136,.758],.048,rock);
    if(tiger) {
      m.beam([s*.168,y+.207,.512],[s*.247,y+.338,.416],.118,granite,6);
      for(let i=0;i<3;i++){
        const z=-.373+i*.247;
        m.beam([s*.266,.876,z-.036],[s*.388,.664,z+.048],.045,shade);
      }
      m.beam([s*.176,y-.018,.768],[s*.127,y-.127,.802],.052,pale);
    } else {
      const p=i=>[s*(.232+.08*sin(i*.753)),y+.076+.177*cos(i*1.19),.48+.164*sin(i*1.19)];
      for(let i=0;i<5;i++)m.beam(p(i),p(i+1),.118-.009*i,rock,5);
    }
  }
  if(tiger){
    m.beam([.121,.6,-.748],[.412,.34,-.514],.139,granite,5);
    m.beam([.412,.34,-.514],[.398,.46,-.12],.114,granite,5);
  }
}

function lantern(m) {
  const b=-.22;
  const rows=[[b,.799],[b+.24,.786],[b+.313,.657],[b+.815,.474],[b+.991,.644],
    [b+1.043,.483],[b+1.248,.382],[b+1.304,.662],[b+1.827,.663],[b+1.948,.801],[b+2.051,.585]];
  turned(m,0,0,rows,granite,8,PI/8);
  if(m.near) {
    ringBlock(m,0,0,.814,b+3.83);
    for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
      panel(m,0,.642,.449,b+1.369,b+1.79,'screen',0xe0e2df);
      m.box(.189,.454,.109,.148,b+2.034,b+2.742,rock);
      if(i%2===1)m.box(0,.456,.318,.111,b+2.027,b+2.726,granite);
      else m.box(0,.453,.327,.124,b+2.585,b+2.722,rock);
      art(m,[-.219,b+.327,.631],[.219,b+.327,.631],[.167,b+.769,.487],[-.167,b+.769,.487],'lotus',0xdedddc);
    });
  } else m.box(0,0,.837,.837,b+2.024,b+2.702,dark);
  const v=(i,r,h)=>[r*cos(TAU*i/8+PI/8),b+h,r*sin(TAU*i/8+PI/8)];
  for(let i=0;i<8;i++){
    const l=(k,r,t)=>v(i+k,r,t);
    const a=l(0,.979,2.845),d=l(1,.979,2.845),c=l(.5,.813,2.699);
    for(const [u,A]of [[0,a],[1,d]]){
      const B=l(u,.496,2.943),C=l(u,.266,3.219);
      const q=l(.5,.453,2.876),r=l(.5,.247,3.194);
      m.face(A,c,q,B,granite);
      m.face(B,q,r,C,rock);
      if(!m.near)m.tri(A,c,l(.5,.11,2.671),shade);
      if(m.near){
        m.face(A,c,l(.5,.819,2.576),l(u,.976,2.721),dark);
        m.face(l(u,.976,2.721),l(.5,.819,2.576),l(.5,.117,2.637),l(u,.148,2.637),shade);
        if(u===0){
          m.beam(A,B,.081,pale);
          m.beam(B,C,.085,pale);
        }
      }
    }
  }
  turned(m,0,0,[[b+3.117,.288],[b+3.292,.219],[b+3.412,.279],[b+3.5,.162],[b+3.629,.21],
    [b+3.767,.091],[b+3.863,0]],rock,8,PI/8);
}

function graveMound(m) {
  const r=5.386,ds=PI/12;
  const grass=[[1.102,r],[1.55,r*.963],[2.29,r*.879],[3.143,r*.711],
    [3.718,r*.517],[4.12,r*.268],[4.283,r*.069]];
  turned(m,0,0,grass,0x788340,m.near?24:12,ds);
  turned(m,0,0,[[-.071,5.561],[.148,5.554],[.238,r],[1.026,r],[1.095,5.56],[1.19,5.559]],granite,12,ds);
  if(m.near) {
    ringBlock(m,0,0,6.435,4.283,12);
    for(let i=0;i<237;i++){
      const a=i*2.39996+.157*sin(i*.938),b=i%5,t=.486+.456*sin(i*i*.012769+i*9.21);
      const [y,r]=grass[b],[T,R]=grass[b+1],u=y+(T-y)*t,s=r+(R-r)*t;
      const c=cos(a),d=sin(a),x=s*c,z=s*d;
      const p=[x+.058*c,u+.081,z+.058*d];
      m.tri([x-.054*d,u-.054,z+.054*c],[x+.057*d,u-.044,z-.057*c],p,i%3?0x788541:0x918747);
      if(i%3===2)m.tri([x-.036*c,u-.048,z-.036*d],[x+.047*c,u-.044,z+.047*d],
        [p[0]+.074*d,p[1]-.028,p[2]-.074*c],0x889040);
    }
  }
  for(let i=0;i<12;i++) {
    m.frame(0,0,i*PI/6,()=>{
      const a=6.421*sin(ds),d=6.421*cos(ds);
      m.beam([-a,.758,d],[a,.758,d],.153,rock,m.near?7:4);
      if(m.near) {
        m.beam([-a,.28,d],[a,.28,d],.131,granite);
        turned(m,a,d,[[-.026,.182],[.186,.225],[.293,.158],[.802,.144],
          [.871,.182],[1.019,.13],[1.126,.034]],pale,7);
        m.box(0,6.201,.245,.268,-.046,.787,rock);
        m.box(0,5.21,2.729,.113,.272,.987,rock);
        panel(m,0,5.303,1.087,.307,.956,'screen',0xddded9);
        turned(m,0,5.319,[[.669,.066,.056],[.754,.126,.108],[.813,.102,.076]],rock,6);
        for(const s of sides){
          m.beam([s*.038,.798,5.387],[s*.111,.904,5.364],.046,pale);
          m.beam([s*.111,.904,5.364],[s*.083,.956,5.313],.044,rock);
          m.beam([s*.126,.652,5.334],[s*.192,.585,5.361],.069,granite);
          m.beam([s*.192,.585,5.361],[s*.009,.562,5.384],.068,rock);
        }
        m.box(1.394,5.258,.214,.302,.128,1.062,granite);
        for(const s of sides){
          m.beam([s*.589,.351,5.311],[s*.781,.855,5.327],.079,granite);
          m.beam([s*.781,.855,5.327],[s*1.136,.621,5.316],.081,rock);
          m.beam([s*1.136,.621,5.316],[s*.921,.453,5.328],.087,rock);
        }
      } else m.box(a,d,.322,.322,0,.969,rock);
    });
  }
  for(const s of sides) {
    for(let i=0;i<4;i++){
      const a=s*(1.016+i*.575);
      m.frame(8.653*sin(a),8.653*cos(a),-a,()=>watcher(m,i%2===1));
    }
    const x=s*4.25,z=8.044;
    const post=[[0,.332],[.174,.35],[.29,.242],[1.888,.201],[1.995,.267],
      [2.096,.186],[2.23,.248],[2.388,.139],[2.538,0]];
    turned(m,x,z,m.near?post:[[0,.25],[2.326,.19],[2.538,0]],rock,m.near?8:6,PI/8);
    m.rect(x,z,.632,.63,2.538);
    if(m.near){
      m.beam([x-s*.167,1.428,z],[x-s*.238,1.708,z+.068],.091,granite,6);
      for(const a of sides){
        turned(m,s*1.12,7.93+a*.353,[[0,.224],[.203,.188],[.356,.24],[.494,.18]],granite,8);
        m.box(s*1.121,7.941+a*.543,.222,.122,.208,.319,rock);
      }
    }
  }
  solid(m,0,7.93,3.267,1.42,.461,.773,pale);
  if(!m.near)m.box(0,7.93,2.474,.938,0,.531,granite);
}

function upperCourt(m) {
  const levels=[[-9.64,10.76,0],[10.76,15.04,-.22],[15.04,20.72,-.44]];
  for(const [b,t,y]of levels) {
    walk(m,0,(b+t)/2,23.56,t-b,y-2.78,y,dark,0x8f9352);
    m.box(0,t-.12,23.56,.247,y-.214,y+.023,rock);
    if(!m.near)continue;
    for(let j=-9;j<=9;j++) {
      const c=tint(rock,1+.097*cos(j*3.982));
      m.box(j*1.237,t-.122,1.202,.294,y-.184,y+.034,c);
    }
  }
  graveMound(m);
  m.frame(0,12.83,0,()=>lantern(m));
  for(const s of sides) {
    for(const [y,z,martial]of [[-.22,12.503,false],[-.44,16.947,true]]) {
      m.frame(s*4.682,z,s*PI/2,()=>attendant(m,y,martial));
      m.frame(s*6.542,z+.863,s*PI/2,()=>steed(m,y));
    }
    for(const [x,z,h,a]of [[9.55,-6.82,7.28,3.3],[6.83,-8.61,8.69,.6],[10.71,2.28,6.91,-1.14]])
      pine(m,s*x,z,0,h,s*a);
  }
}

const lawn=-5.94;
function causeway(m) {
  // The two side flights clear the grass surface. The surface itself has
  // three short invisible footings for each stone step, matching its grade.
  const start=20.72,end=37.73,high=-.44,step=.63,dy=(high-lawn)/27;
  const edge=(x,z)=>[x,z===start?high:lawn,z];
  for(const x of [-11.78,11.78]) {
    m.face(edge(x,start),edge(x,end),[x,lawn-.46,end],[x,lawn-.46,start],0x817c5a);
  }
  const xs=[-11.78,-8.422,-6.123,-3.529,3.529,6.123,8.422,11.78];
  for(let j=1;j<xs.length;j++) {
    const a=xs[j-1],b=xs[j];
    m.face(edge(a,start),edge(b,start),edge(b,end),edge(a,end),j%2?0x88904d:0x87924c);
  }
  if(m.near)for(let i=0;i<81;i++)m.tread(0,start+(i+.5)*.21,23.56,.21,high-(i+.5)*dy/3);
  for(const s of sides){
    const x=s*7.277;
    if(!m.near) {
      m.beam([x,high-.156,start],[x,lawn-.155,end],.377,rock);
      continue;
    }
    for(let i=0;i<27;i++){
      const z=start+(i+.5)*step,t=high+.021-i*dy;
      walk(m,x,z,2.29,step,t-dy-.08,t,granite,i%2?0xbdb49f:0xcac1ac,0);
      for(const a of sides)m.box(x+a*1.219,z,.119,.61,t-.178,t+.052,shade);
    }
    for(let i=0;i<4;i++) {
      const z=23.24+i*3.68,h=high-(z-start)*dy/step;
      if(i%2===0)pine(m,s*10.38,z,h,5.73+i*.267,s*1.813);
      else for(let j=0;j<6;j++)fern(m,s*10.728+.48*cos(j),z+.416*sin(j),h,.379+.132*cos(j*11.2));
    }
  }
}

function royalDoor(m,x,z,w,b,t,n) {
  if(!m.near){m.box(x,z,w,.151,b,t,0x486054);return;}
  m.box(x,z,w,.165,b,t,wood);
  const pitch=w/n;
  for(let i=0;i<n;i++){
    const X=x+(i+.5-n/2)*pitch;
    m.box(X,z+.075,pitch-.043,.137,b+.109,t-.11,green);
    m.box(X,z+.146,pitch-.178,.067,b+.18,b+.62,0x557165);
    for(let j=0;j<3;j++)panel(m,X,z+.192,pitch-.157,b+.694+j*.64,b+1.273+j*.64,'window',0xb2c6b4);
    for(const a of sides)m.box(X+a*(pitch/2-.089),z+.167,.052,.082,b+.139,t-.149,0x7a9683);
  }
}

function altarHall(m) {
  const b=lawn+1.12;
  m.frame(0,43.76,0,()=>{
    walk(m,0,0,14.93,8.06,lawn-.23,b,0x968b78,0xbeb49c);
    walk(m,0,7.57,6.38,7.08,lawn-.21,b,0x968b78,0xc2b9a3);
    const waist=b+3.039;
    solid(m,0,-.492,11.23,4.509,b,waist+.47,0xd9caab);
    m.box(0,-.06,11.804,5.762,waist-.113,waist+.611,wood);
    for(const v of [-5.61,-1.886,1.886,5.61]){
      pillar(m,v,2.713,b,waist,.213,0x8c3931);
      pillar(m,v,-2.723,b,waist,.203,red);
      if(m.near)for(const a of sides)bracket(m,v,a*2.726,waist-.043,.937,a);
    }
    for(const v of [-3.742,0,3.742])royalDoor(m,v,1.789,3.496,b+.115,b+2.887,4);
    m.frame(0,-2.814,PI,()=>royalDoor(m,0,0,3.536,b+.135,b+2.904,4));
    for(const s of sides) {
      pillar(m,s*5.634,0,b,waist,.187,red);
      m.box(0,s*2.881,12.31,.294,waist-.216,waist+.112,green);
      m.box(0,s*3.19,13.03,.22,waist+.497,waist+.756,mint);
      const u=1.878*s;
      for(const z of [5.656,9.242]) {
        pillar(m,u,z,b,waist-.286,.192,0x853f30);
        m.box(u,z,.424,.427,b,b+.639,0xd6cdb9);
        if(m.near)m.frame(u,z,-s*PI/2,()=>bracket(m,0,0,waist-.253,.901,1));
      }
      m.box(u,6.462,.316,8.181,waist-.454,waist-.14,green);
      m.box(u*1.237,6.504,.428,8.752,waist+.139,waist+.381,0x38635c);
      m.frame(s*3.19,8.55,-s*PI/2,()=>{
        stair(m,0,0,2.45,2.53,b,lawn,6,pale);
        if(m.near)for(const a of sides) {
          m.beam([a*1.36,b+.011,.111],[a*1.36,lawn+.193,2.51],.267,granite);
          m.box(a*1.36,2.53,.31,.42,lawn-.115,lawn+.299,rock);
          for(const c of sides){
            const X=a*1.36+c*.128;
            m.face([X,lawn,.044],[X,lawn,2.48],[X,lawn+.191,2.48],[X,b,.044],granite);
          }
        }
      });
      if(m.near){
        for(const z of [-2.572,-.049,1.741])m.box(s*5.612,z,.17,.168,b+.121,waist-.13,red);
        m.box(s*5.613,-.425,.195,4.603,b+.321,b+.485,wood);
        m.box(s*5.613,-.425,.194,4.613,b+2.153,b+2.275,wood);
        for(let i=0;i<6;i++)panel(m,(i-2.5)*1.889,s*3.047,1.819,waist-.19,waist+.08,'beam');
      }
    }
    if(m.near)for(const z of [3.03,5.656,9.242]){
      m.box(0,z,4.924,.289,waist-.246,waist+.117,green);
      for(const x of [-1.428,-.452,.452,1.428])panel(m,x,z+.181,.868,waist-.214,waist+.081,'beam');
    }
    m.frame(0,-4.03,PI,()=>stair(m,0,0,2.58,1.771,b,lawn,5));
    tileRoof(m,14.029,8.124,waist+.894,2.482,false,true,true);
    m.frame(0,7.392,PI/2,()=>tileRoof(m,8.517,6.499,waist+.453,1.882,false,true,true));
    if(!m.near)return;
    for(let j=0;j<6;j++){
      m.box(0,4.634+j*1.118,3.12,1.071,b+.003,b+.032,j%2?0xbbac94:0xb1a48c);
    }
    for(let j=0;j<5;j++) {
      const t=lawn+.202+j*.216;
      for(let i=0;i<6;i++) {
        const x=(i-2.5)*1.047;
        m.box(x,11.126,1.02,.127,t-.183,t,0x938876);
      }
      for(const s of sides)m.box(s*3.187,6.103,.155,3.984,t-.194,t,0x9d947f);
    }
  });
}

// The two steles face out of the three-bay shelter. Their carved caps
// are in the round. The short incised strokes are decorative marks.
function tablet(m,x,b,legacy) {
  const c=legacy?0xaaa493:0xa39c8d;
  m.box(x,-.064,1.688,.97,b,b+.238,granite);
  m.box(x,-.064,1.467,.789,b+.237,b+.422,c);
  m.box(x,-.068,1.117,.435,b+.415,b+2.341,legacy?0x928d79:0x716e62);
  m.box(x,-.068,1.478,.729,b+2.314,b+2.523,c);
  if(!m.near)return;
  m.rect(x,-.046,1.609,.936,b+2.785);
  panel(m,x,.187,.958,b+.527,b+2.204,'stele',legacy?0xf9efdb:0xcfcecb);
  for(const a of sides){
    m.box(x+a*.524,.137,.074,.085,b+.405,b+2.278,c);
    m.box(x+a*.614,-.054,.163,.578,b+2.445,b+2.653,c);
    turned(m,x+a*.313,-.058,[[b+2.482,.315,.24],[b+2.677,.311,.274],[b+2.781,.207,.154]],rock,7);
    m.beam([x+a*.594,b+2.644,.162],[x+a*.172,b+2.517,.247],.115,c,6);
    m.beam([x+a*.473,b+2.661,.174],[x+a*.227,b+2.719,.17],.099,granite,5);
  }
  m.disc(x,.055,.094,b+2.562,b+2.73,pale,7);
}

function steleShelter(m) {
  const b=lawn+.62,t=b+3.02;
  m.frame(14.1,42.59,0,()=>{
    walk(m,0,0,9.761,6.344,lawn-.28,b,granite,0xc2b69f);
    stair(m,0,3.172,2.368,1.792,b,lawn,3);
    solid(m,0,-2.199,8.17,.177,b,t,plaster);
    for(const x of [-4.085,-1.624,1.624,4.085])for(const a of sides){
      pillar(m,x,a*2.2,b,t,.165,red);
      if(m.near)bracket(m,x,a*2.2,t-.135,.761,a);
    }
    for(const s of sides){
      solid(m,s*4.094,0,.14,4.4,b,t-.029,0xd8c9ab);
      pillar(m,s*4.085,0,b,t,.153,wood);
      m.box(0,s*2.307,8.631,.269,t-.181,t+.147,green);
      m.box(0,s*2.522,9.036,.366,t+.327,t+.531,red);
      if(m.near) {
        m.box(s*4.101,0,.242,4.23,b+1.69,b+1.802,wood);
        m.box(s*4.096,0,.261,4.23,b+.197,b+.342,red);
        for(const u of [-1,1]){
          m.frame(s*4.232,u*1.058,-s*PI/2,()=>panel(m,0,0,1.59,b+1.836,t-.22,'window'));
          m.box(s*2.751,u*2.2,.101,.197,b+.463,t-.198,wood);
        }
        m.box(s*2.764,2.179,2.61,.129,b,b+.62,0xe2d1ac);
        m.rect(s*2.764,2.179,2.61,.129,b+.62);
        m.box(s*2.736,2.182,2.781,.235,b+.589,b+.713,red);
      }
    }
    m.box(0,0,8.42,4.768,t+.231,t+.651,wood);
    tablet(m,-1.315,b,true);
    tablet(m,1.315,b,false);
    tileRoof(m,10.39,6.611,t+.677,1.935,true);
  });
}

export function jerung(m) {
  upperCourt(m);
  causeway(m);
  walk(m,4.115,49.31,31.79,23.16,lawn-.63,lawn,shade,0x909352);
  altarHall(m);
  steleShelter(m);
  for(const [x,z,h,a]of [[-10.68,41.85,7.18,.46],[-10.83,50.91,8.71,.99],[-9.77,56.51,6.76,2.35],
    [18.72,51.42,7.22,3.77],[18.53,57.19,5.43,.95],[-10.26,59.82,5.73,3.1]])pine(m,x,z,lawn,h,a);
  if(!m.near)return;
  for(const [x,z,L] of [[-6.67,55.463,9],[6.677,55.463,9],[14.104,51.911,6]]) {
    for(let j=0;j<L;j++)for(const s of sides){
      m.box(x+s*.39,z+(j-(L-1)/2)*1.327,.759,1.25,lawn-.145,lawn+.034,
        pathStone(j,s));
    }
  }
  function pathStone(j,s){return j%3===1?0xb9a990:s===1?0xbab09c:0xb3a78e;}
  for(let i=0;i<14;i++)m.box(10.369+i%2*.048,52.435+i*.617,4.367,.572,lawn-.106,lawn+.03,pathStone(i,1));
}
