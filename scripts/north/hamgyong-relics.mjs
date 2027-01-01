// Hamgyong. The stele uses published slab dimensions. Tree and temple
// proportions follow field descriptions and photos, with estimated grades,
// roof sections, missing elevations, plantings and paths between the courts.
import { PI, TAU, abs, cos, sin, max, min, round, hypot, mix, tint, TEX } from './model-kit.mjs';

const art=TEX.tower, sides=[-1,1], slate=0x686968, ochre=0xd2b582, red=0x843a2b;
const jade=0x345c4f, wood=0x704735, granite=0xcfc6b6, grey=0xaba598;
const up=([x,y,z],h)=>[x,y+h,z];
const uv=(x,y,w,h)=>{
  const p=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
};
const tablet=uv(3,3,68,170), plaques=[uv(77,3,104,26),uv(77,34,104,27)];
const stripes=uv(77,66,104,25), timber=uv(77,95,104,18), stone=uv(76,116,106,59);
const doors=[uv(186,3,66,58),uv(186,65,66,59)], boss=uv(186,127,66,48);
const lime=uv(3,181,82,16), bark=uv(3,201,82,51);
const spray=uv(91,181,84,71), lotus=uv(181,181,71,71);

function panel(m,x,z,w,y,t,tex,c=0xffffff) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,art,tex);
}

function plinth(m,x,z,w,d,y,b,c=0xffffff,top=granite) {
  if(!m.near)return m.box(x,z,w,d,b,y,tint(top,.82),0,1,1,top);
  const p=[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];
  m.face(...p,top);
  for(let i=0;i<4;i++){
    const n=max(1,round((i%2?d:w)/4.1)),q=p[(i+1)%4];
    for(let j=0;j<n;j++){
      const a=mix(p[i],q,j/n),e=mix(p[i],q,(j+1)/n);
      m.face(up(a,b-y),up(e,b-y),e,a,c,art,stone);
    }
  }
  m.tread(x,z,w,d,y);
}

// Each run starts at the upper landing edge. The nosing extends across
// the two centimetre collision seam, including the step into a terrace.
function stairs(m,x,z,w,n,run,y,t,skirt=.64) {
  const l=x-w/2-.03,r=x+w/2+.03,end=z+run*n;
  if(!m.near){
    m.face([l,t,end],[r,t,end],[r,y,z],[l,y,z],granite);
    for(const u of [l,r])m.face([u,t-skirt,end],[u,t-skirt,z],[u,y,z],[u,t,end],grey);
    return;
  }
  for(let i=0;i<n;i++){
    const a=z+run*i,b=a+run,h=y+(t-y)*i/n,q=y+(t-y)*(i+1)/n;
    const A=[l,q,a],B=[r,q,a],C=[r,q,b],D=[l,q,b];
    m.face(D,C,B,A,i%3?granite:0xc6beae);
    m.face(A,B,up(B,h-q),up(A,h-q),0x988f7f);
    const u=[l,h,a+.04],v=[r,h,a+.04];
    m.face(up(u,-.06),up(v,-.06),v,u,0xbab099);
    m.face(u,v,[r,h,a],[l,h,a],granite);
    for(const [a,b]of [[A,D],[B,C]])m.face(up(a,-skirt),up(b,-skirt),b,a,grey);
    m.tread(x,(a+b)/2,w,run,q);
  }
  m.face([l,t-skirt,end],[r,t-skirt,end],[r,t,end],[l,t,end],grey);
  for(const s of sides){
    const X=x+s*(w/2+.08);
    m.beam([X,y+.06,z],[X,t+.06,end],.2,grey);
  }
}

function ascent(m,x,z,w,y,t,n,run,landing) {
  const h=(y+t)/2,a=z+n*run;
  stairs(m,x,z,w,n,run,y,h,1.76);
  plinth(m,x,a+landing/2,w+.08,landing,h,h-1.72);
  stairs(m,x,a+landing,w,n,run,h,t,1.48);
  if(!m.near)return;
  for(const s of sides){
    const X=x+s*(w/2+.09);
    m.box(X,a+landing/2,.19,landing,h-.13,h+.16,grey);
    for(const [q,r]of [[z,y],[a,h],[a+landing,h],[a+landing+n*run,t]]){
      m.box(X,q,.28,.28,r-.14,r+.59,0xbab2a1);
      m.box(X,q,.34,.34,r+.59,r+.68,granite);
      m.rect(X,q,.25,.25,r+.67);
    }
  }
}

// Low clipped plantings leave the plinths, inscriptions and entrances visible.
function bush(m,x,z,y,r,c,seed=0) {
  const n=m.near?8:5;
  const p=i=>{
    const a=i*TAU/n+seed,k=r*(1+.135*cos(3*a+seed));
    return [x+cos(a)*k,y+r*(.52+.12*sin(2*a)),z+sin(a)*k*.88];
  };
  const t=[x+.12*r*cos(seed),y+r*1.26,z+.13*r*sin(seed)];
  for(let i=0;i<n;i++){
    const a=p(i),b=p(i+1);
    if(!m.near){m.tri(b,a,t,c,art,spray);continue;}
    const shoulder=q=>up(mix(q,t,.27),.21*r);
    const A=shoulder(a),B=shoulder(b);
    const foot=q=>[x+(q[0]-x)*.71,y-.26,z+(q[2]-z)*.68];
    m.face(a,b,B,A,c,art,spray);
    m.tri(B,A,t,tint(c,1.04+.1*sin(i+seed)),art,spray);
    m.face(foot(a),foot(b),b,a,tint(c,.74),art,spray);
  }
  if(m.near&&r>.68)m.rect(x,z,r*1.32,r*1.12,t[1]);
}

function fir(m,x,z,y,h,a) {
  if(m.near) {
    m.disc(x,z,h*.025,y-1.1,y+h*.84,0x5a4435,7);
    m.rect(x,z,h*.052,h*.052,y+h*.75);
  }
  for(let i=0;i<4;i++){
    const k=i*.175,r=h*(.255-.041*i),n=m.near?10:5;
    const p=j=>{
      const t=a+i*.6+j*TAU/n;
      const w=r*(1+.135*sin(t*3.2+i)+.089*cos(t*5));
      return [x+w*cos(t),y+h*(.21+k+.041*sin(t*3)),z+w*sin(t)];
    };
    for(let j=0;j<n;j++) {
      const u=p(j),v=p(j+1);
      const t=[x+.197*cos(i+a),y+h*(.535+k),z+.161*sin(i+a)];
      if(!m.near)m.tri(u,v,t,0x35583d);
      else {
        m.tri(u,v,t,tint(0x87a599,.93+.16*cos(a+j)+i*.064),art,spray);
        m.tri(v,u,[x,y+h*(.164+k),z],0x294436);
      }
    }
  }
}

// Paljak slopes meet on a shared half-depth fold. The smaller stone
// shelter keeps all four slopes continuous up to its short ridge.
function tiles(m,w,d,eave,h,hip=false,c=slate) {
  const W=w/2,D=d/2,inset=hip?W*.72:min(.52*W,.61*D),dark=tint(c,.59);
  const cut=m.near?[0,.24,.5,.74,1]:[0,.5,1],fold=hip?1:.5;
  const offset=u=>h*(.221-.119*u);
  const line=u=>eave+h*(.47*u+.53*u*u);
  const point=(side,u,t)=>{
    const a=W-inset*min(t/fold,1),b=D*(1-t);
    return [u*(side?b:a),line(t)+offset(t)*(u**4+(side?t/fold*(1-u**4):0)),side?a:b];
  };
  for(let k=0;k<4;k++)m.frame(0,0,k*PI/2,()=>{
    const side=k%2,last=(cut.length-1)*(side?fold:1);
    const n=m.near?(hip?6:side?6:10):4;
    const p=(u,j)=>point(side,u,cut[j]);
    for(let i=0;i<n;i++){
      const u=2*i/n-1,v=2*(i+1)/n-1;
      for(let j=0;j<last;j++){
        const a=p(u,j),b=p(v,j),r=p(v,j+1),s=p(u,j+1);
        if(hip&&side&&j===last-1)m.tri(a,b,r,c,TEX.tile);
        else m.face(a,b,r,s,c,TEX.tile);
      }
      if(!m.near)continue;
      const a=p(u,0),b=p(v,0),r=up(a,-.215),s=up(b,-.215);
      const inner=([x,,z])=>[x*.67,eave-.64,z*.67];
      const q=inner(a),t=inner(b);
      m.face(r,s,b,a,0xf8f4ea,art,timber);
      const f=mix(q,r,.78),g=mix(t,s,.78);
      m.face(q,t,g,f,0x71462e);
      m.face(f,g,s,r,0xe0ceb1,art,stripes);
      m.beam(up(q,-.045),up(r,-.052),.104,ochre);
      if(!hip)m.beam(up(mix(q,t,.5),-.034),up(mix(r,s,.5),-.064),.086,0xb67748);
      if(!side||hip)m.beam(up(a,.047),up(p(u,1),.04),.096,tint(c,1.14));
    }
    if(m.near) {
      const [x,y,z]=p(1,0);
      m.disc(x,z,.117,y-.16,y+.13,dark,6);
      m.disc(x,z,.086,y+.13,y+.215,ochre,6);
      const end=hip?last:!side?last:(cut.length-1)/2;
      for(let j=0;j<end;j++)m.beam(up(p(1,j),.076),up(p(1,j+1),.076),.167,dark);
    }
    if(!side){
      const a=p(1,last),b=p(0,last);
      m.beam(up(b,.056),up(a,.056),.227,dark);
      if(m.near){
        m.beam([a[0]-.23,a[1]+.115,0],[a[0]+.09,a[1]+.36,0],.161,c);
        if(!hip)for(let j=last/2;j<last;j++)m.beam(up(p(-1,j),.076),up(p(-1,j+1),.076),.167,dark);
      }
    } else if(!hip){
      const base=p(0,last)[1]-.05,end=W-inset;
      for(const s of sides)for(let j=last;j<cut.length-1;j++){
        const v=t=>[s*D*(1-t),line(t)+offset(t),end];
        const a=v(cut[j]),b=v(cut[j+1]);
        m.face([a[0],base,end],[b[0],base,end],b,a,red);
        if(m.near)m.beam(up(a,-.086),up(b,-.086),.161,wood);
      }
      if(m.near) {
        m.box(0,end,D,.12,base-.083,base+.06,wood);
        for(let j=-3;j<=3;j++)m.box(j*D*.107,end+.061,.077,.098,base,base+h*(.47-.097*abs(j)),0xab704b);
      }
    }
  });
}

function post(m,x,z,y,t,r,c=red) {
  if(!m.near)return m.box(x,z,r*1.83,r*1.83,y,t,c);
  m.ring(x,z,r*1.36,r*1.36,y,r*1.27,r*1.27,y+.2,grey,8,granite);
  m.ring(x,z,r,r,y+.18,r*.88,r*.88,t,c,9,null);
  m.ring(x,z,r,r,t-.27,r,r,t-.09,jade,9,null);
  m.ring(x,z,r*1.03,r*1.03,t-.09,r*1.05,r*1.05,t,ochre,9,null);
}

// Painted ends alternate with timber corbels. Wider bays have two
// intervening flower blocks below the next course of purlins.
function cornice(m,w,z,bays,y,h,dense=true) {
  m.box(0,z,w+.44,.38,y,y+h,jade);
  if(!m.near)return;
  const step=w/bays;
  for(let i=0;i<bays;i++){
    const x=step*(i+.5)-w/2;
    panel(m,x,z+.208,step,y+.017,y+.36,stripes);
    if(h>.46)panel(m,x,z+.208,step,y+.4,y+h,stripes,0xece2c0);
    if(dense)for(const s of sides) {
      const q=x+s*step*.159;
      m.box(q,z+.13,.38,.44,y+.28,y+.44,0x82382d);
      m.box(q,z+.16,.58,.46,y+.43,y+.51,ochre);
    }
  }
  for(let i=0;i<=bays;i++){
    const x=i*step-w/2;
    m.box(x,z+.16,.32,.74,y-.07,y+.19,0x805035);
    m.box(x,z+.31,.66,.58,y+.17,y+.33,jade);
    m.beam([x,y+.23,z+.31],[x,y+h+.14,z+.99],.26,ochre);
    if(dense) {
      m.box(x,z+.57,1.04,.24,y+.41,y+.56,0x9f4832);
      m.box(x,z+.69,.98,.22,y+.56,y+.74,jade);
      panel(m,x,z+.812,.93,y+.56,y+.735,timber);
    }
  }
}

// White cut stone. The perforated band follows the eave curvature and
// has two rows of short balusters below a pair of crouching dragons.
function steleCap(m,y) {
  const chalk=0xe7e2cf,dove=0xc9c5b5;
  m.box(0,0,.85,.33,y,y+.058,dove);
  m.box(0,0,1.05,.39,y+.053,y+.106,chalk);
  if(!m.near){
    m.box(0,0,1.24,.4,y+.1,y+.32,chalk);
    m.box(0,0,.56,.29,y+.32,y+.49,dove);
    return;
  }
  const band=(u,level,z)=>[u*(.54+level*.126),y+.11+.22*level+.114*u**6,z];
  const n=22;
  for(let i=0;i<n;i++){
    const a=2*i/n-1,b=2*(i+1)/n-1;
    for(const s of sides){
      const z=s*.207,A=band(a,0,z),B=band(b,0,z),C=band(b,1,z),D=band(a,1,z);
      m.face(up(A,-.054),up(B,-.054),B,A,dove);
      m.face(C,D,up(D,.062),up(C,.062),chalk);
      m.face(band(a,0,z*.82),band(b,0,z*.82),band(b,1,z*.82),band(a,1,z*.82),0x807b69);
      m.beam(A,D,.034,chalk);
      m.beam(mix(A,D,.47),mix(B,C,.47),.036,dove);
    }
    const cap=(u,s)=>up(band(u,1,s*.209),.06);
    m.face(cap(a,1),cap(b,1),cap(b,-1),cap(a,-1),chalk);
  }
  for(const s of sides){
    const a=band(s,0,.21),b=band(s,0,-.21),c=band(s,1,-.21),d=band(s,1,.21);
    m.face(up(a,-.053),up(b,-.053),up(c,.06),up(d,.06),chalk);
    const p=(x,h,z=0)=>[s*x,y+h,s*z];
    const spine=[p(.345,.411),p(.298,.537),p(.19,.591),p(.088,.556),p(.036,.472)];
    for(let j=1;j<spine.length;j++)m.beam(spine[j-1],spine[j],.12,chalk,6);
    m.beam(p(.211,.582),p(.116,.65),.061,dove);
    m.beam(p(.233,.487,.056),p(.296,.407,.13),.082,dove);
    m.beam(p(.135,.551,-.041),p(.17,.437,-.13),.073,chalk);
    m.beam(p(.045,.566,.048),p(.066,.65,.094),.041,chalk);
    m.box(.083*s,0,.132,.212,y+.445,y+.535,chalk);
    for(const dir of sides)m.box(.08*s,dir*.108,.04,.037,y+.503,y+.54,0x938878);
  }
}

function slats(m,w,z,low,high,count,plaster=true) {
  const y=plaster?low+.72:low;
  if(plaster)m.box(0,z,w,.15,low,y,0xe2ddc7);
  if(!m.near)return m.box(0,z,w,.07,y,high,0x703528);
  for(const t of [y+.064,(y+high)*.5,high-.065])m.box(0,z,w,.136,t-.068,t+.068,red);
  for(let i=0;i<count;i++)m.box(w*((i+.5)/count-.5),z,.067,.084,y,high,0x953e2d);
}

function steleHouse(m) {
  plinth(m,0,0,6.34,5.5,.54,-.2,0xf2ede6,0xada99c);
  stairs(m,0,2.75,2.6,3,.44,.54,0);
  for(const k of [1,2,3])m.frame(0,0,k*PI/2,()=>{
    const w=k===2?3.84:3.22,z=k===2?1.61:1.92;
    slats(m,w,z,.54,3.45,round(w/.165));
    m.rect(0,z,w,.159,3.74);
  });
  for(const s of sides){
    for(const dir of sides) {
      post(m,s*1.92,dir*1.61,.54,3.52,.145);
      m.rect(s*1.92,dir*1.61,.32,.32,3.54);
    }
    // The centre opening stays clear for visitors.
    m.frame(s*1.354,1.61,0,()=>{
      slats(m,.92,0,.62,3.44,5,false);
      m.rect(0,0,.95,.12,3.47);
      if(!m.near)return;
      const u=-s*.469;
      m.box(u,0,.134,.164,.59,3.46,red);
      m.box(u,.101,.092,.049,1.71,1.9,0xc9904b);
      const at=i=>[u+.072*cos(i*PI/4),1.709+.086*sin(i*PI/4),.139];
      for(let i=0;i<8;i++)m.beam(at(i),at(i+1),.031,0xeac272);
    });
    m.rect(s*2.71,0,.14,5.28,.72);
    m.box(s*2.71,0,.21,5.33,.52,.73,grey);
  }
  for(let k=0;k<4;k++)m.frame(0,0,k*PI/2,()=>{
    cornice(m,k%2?3.22:3.84,k%2?1.92:1.61,1,3.4,.57,false);
  });
  m.box(0,0,4.12,3.52,3.886,4.166,jade);
  if(m.near) {
    for(let i=-2;i<=2;i++) {
      m.box(i*.76,0,.156,3.26,3.684,3.9,jade);
      m.face([i*.76-.079,3.673,-1.6],[i*.76+.079,3.673,-1.6],[i*.76+.079,3.673,1.6],[i*.76-.079,3.673,1.6],0xffffff,art,stripes);
    }
    for(let i=-2;i<2;i++)for(let j=-2;j<2;j++){
      const a=i*.76,b=j*.765;
      m.face([a,3.862,b],[a+.76,3.862,b],[a+.76,3.862,b+.765],[a,3.862,b+.765],0xffffff,art,lotus);
    }
  }
  m.rect(0,0,5.33,4.86,5.97,3.56);
  tiles(m,5.86,5.27,4.34,1.09,true);
  m.frame(0,-.31,0,()=>{
    m.ring(0,0,.715,.43,.536,.688,.418,.688,0xb6ac92,10,0xd8cfaf,PI/10);
    m.box(0,0,1.119,.65,.679,.798,0xd4ccb7);
    m.box(0,0,.66,.13,.798,2.668,0xaaa99f);
    m.rect(0,0,1.21,.77,3.31);
    if(m.near)for(const a of [0,PI])m.frame(0,0,a,()=>{
      panel(m,0,.086,.654,.806,2.663,a?uv(4,25,66,146):tablet);
    });
    steleCap(m,2.668);
  });
}

export function pukkwanStele(m) {
  plinth(m,0,2,13.62,15.2,0,-1.06,0xe4ddd0,0xc9bda6);
  ascent(m,0,9.6,3.46,0,-4.08,12,.36,1.16);
  plinth(m,0,20.11,7.3,1.42,-4.08,-4.75);
  steleHouse(m);
  for(const [x,z,h]of [[-7.5,-8.75,4.2],[-4.4,-9.31,4.84],[-2.08,-9.4,3.46],[2.93,-9.38,4.2],[6.36,-9.01,4.63]])
    fir(m,x,z,-.16,h,x);
  for(const s of sides){
    if(m.near) {
      for(let j=0;j<2;j++){
        const x=s*(1.67+.18*j);
        m.box(x,6.12,.072,6.72,-.036,.024,j?0x928575:granite);
      }
      m.box(4.31*s,9.49,4.75,.32,0,.325,grey);
      m.box(4.31*s,9.49,4.83,.39,.32,.42,granite);
      m.rect(4.31*s,9.49,4.74,.34,.42);
      m.box(6.51*s,2,.52,15.02,-.02,.107,0xd1c6b4);
      m.box(6.51*s,2,.398,14.75,.107,.129,0x788653);
    }
    for(let i=0;i<6;i++){
      const z=i*2.32-3.29,x=s*(i%2?5.74:5.97);
      if(m.near||!(i%2))bush(m,x,z,.012,i%2?.88:.78,i%2?0xcbd1a5:0x95a482,1.25*i);
    }
    for(let i=0;i<3;i++)bush(m,s*(2.88+i*1.36),8.68,0,.621,0xc4cd8b,i);
    if(m.near)for(let j=0;j<4;j++) {
      const u=s*2.62,h=-1.07-1.18*j;
      bush(m,u,10.65+2.54*j,h-.21,1.01,0xb5c08b,j*.86);
    }
  }
}

// The two main halls have different doors, brackets and stone terraces.
// Secondary halls show just the smaller, inward-facing elevation.
function hall(m,w,d,y,shaft,rise,id=-1) {
  const main=id>=0,deep=id===0,D=d/2,W=w/2,t=y+shaft,eave=t+(main?1.31:1.08);
  const columns=[-W,-W*.366,W*.366,W],r=deep?.196:.151,c=id===1?0x99523a:red;
  m.box(0,0,w-.034,d-.054,y,t,deep?0xcda05d:0xe2c997);
  m.rect(0,0,w+r*1.85,d+r*1.85,eave+rise);
  m.box(0,0,w+.52,d+.58,t+.04,eave-.24,wood);
  for(const s of sides){
    for(const x of columns)post(m,x,D*s,y,t+.12,r,c);
    if(m.near)for(const z of [-D/3,D/3]){
      m.box(s*W,z,.13,.165,y,t,c);
      m.box(s*W,z,.19,.238,t-.289,t+.09,jade);
    }
    m.frame(0,0,s*PI/2,()=>cornice(m,d,W,3,t,.63,false));
    if(!m.near)continue;
    m.box(0,s*D,w,.168,y+.013,y+.15,wood);
    m.box(W*s,0,.17,d,y+.01,y+.174,c);
  }
  for(const v of [0,PI])m.frame(0,0,v,()=>{
    cornice(m,w,D,3,t,main?.788:.61,main&&v===0);
    if(v===PI){
      if(m.near)for(const h of [y+.77,t-.63])m.box(0,D,w,.12,h,h+.081,c);
      return;
    }
    for(let j=0;j<3;j++){
      const x=(columns[j]+columns[j+1])/2,a=columns[j+1]-columns[j]-2*r+.01;
      const h=t-.29,b=y+.176;
      if(!m.near){
        m.box(x,D,a,.094,b,h,deep?0x59655c:0x435444);
        continue;
      }
      const leaves=main?(j===1?4:deep?3:2):2;
      m.box(x,D,a,.18,b,h,0xf1dba8);
      panel(m,x,D+.11,a,h+.025,t-.03,stripes,deep?0xffffff:0xcca884);
      const p=a-.2;
      for(let i=0;i<leaves;i++){
        const q=x+p*((i+.5)/leaves-.5);
        panel(m,q,D+.12,p/leaves,b+.11,h-.102,doors[deep&&j===1?1:0],deep?0xffffff:0x879572);
        if(i>0)m.box(q-p/leaves*.5,D+.127,.071,.089,b+.067,h-.075,id===1?0xc4a87b:wood);
      }
      for(const k of [b+.134,h-.134])m.box(x,D+.13,p,.089,k-.047,k+.047,deep?red:wood);
      for(const s of sides)m.box(x+s*p/2,D+.126,.086,.09,b+.091,h-.076,c);
      if(deep)m.box(x,D+.119,p,.148,b+.045,b+.255,0x853a2f);
      if(main&&j===1)for(const s of sides){
        m.box(x+s*.126,D+.174,.095,.048,b+.969,b+1.093,0x976a38);
        m.box(x+s*.126,D+.211,.037,.044,b+.933,b+1.067,0xd4b66e);
      }
    }
    if(main&&m.near) {
      const w=deep?1.81:1.96,x=0,b=t+.06;
      m.box(x,D+.874,w,.136,b,b+.54,wood);
      panel(m,x,D+.961,w-.086,b+.033,b+.506,plaques[id]);
    }
  });
  const over=main?5.1:3.12;
  tiles(m,w+over,d+over-.29,eave,rise,false,deep?0x797873:0x706b60);
}

function anbulHalls(m) {
  m.frame(-9.8,16.3,0,()=>{
    plinth(m,0,.75,14,11.01,-3.24,-4.7,0xecd2a1,0xdac196);
    plinth(m,0,.26,12.68,8.82,-2.52,-3.27,0xffead0,0xdccdb4);
    stairs(m,0,4.67,3.22,4,.396,-2.52,-3.24);
    stairs(m,0,6.254,3.22,6,.42,-3.24,-4.32,1.35);
    hall(m,10.28,6.4,-2.52,2.84,2.15,1);
    for(const s of sides) {
      for(let i=0;i<3;i++)bush(m,s*(2.48+i*1.67),6.28,-4.35,i===1?1.14:.84,0x9eb478,.84*i);
      if(!m.near)continue;
      m.box(s*4.26,5.47,5.22,.299,-3.36,-3.19,0xd7c095);
      for(let i=0;i<9;i++){
        const x=s*(2.33+.52*i),z=6.27+.81*sin(i*1.7),y=-3.76+.18*cos(i);
        m.ring(x,z,.124,.12,y,.102,.11,y+.14,i%2?0xcd5037:0xd38b6e,5,0xe87845);
      }
    }
  });
  m.frame(5.54,21.62,PI/2,()=>{
    plinth(m,0,0,10.48,6.41,-3.79,-4.75,0xf5e6cf);
    stairs(m,0,3.205,2.89,3,.435,-3.79,-4.32);
    hall(m,8.81,4.46,-3.79,2.38,1.82);
  });
}

// Swept tubes follow a transported reference vector, keeping the same
// grooves across bends in a stem. Radius values refer to the live bark.
function limb(m,nodes,n,phase=0,white=0) {
  const scale=(v,a)=>v.map(k=>k*a),sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const norm=a=>scale(a,1/(hypot(...a)||1));
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  let side=[cos(phase),0,sin(phase)],last;
  for(let j=0;j<nodes.length;j++){
    const [x,y,z,r]=nodes[j];
    const axis=norm(sub(nodes[min(nodes.length-1,j+1)].slice(0,3),nodes[max(0,j-1)]));
    const v=norm(cross(axis,side));
    side=cross(v,axis);
    const row=Array.from({length:n},(_,i)=>{
      const a=i*TAU/n,q=r*(1+.054*sin(3*a+phase+j*.46)+.041*cos(5*a-phase));
      return [x,y,z].map((t,k)=>t+q*(side[k]*cos(a)+v[k]*sin(a)));
    });
    if(j)for(let i=0;i<n;i++){
      const k=(i+1)%n,light=.94+.13*sin(i*5.2+phase);
      const col=tint(j<=white?0xfff8dc:0x836859,light);
      if(m.near)m.face(last[i],last[k],row[k],row[i],col,art,j<=white?lime:bark);
      else m.face(last[i],last[k],row[k],row[i],tint(col,.66));
    }
    last=row;
  }
}

// Each billow is a separate lobed crown. Breaks in the lower canopy
// expose the three old stems and the outward sweep of the lateral limbs.
function crown(m,...shape) {
  m.foliage(()=>billow(m,...shape));
}
function billow(m,x,y,z,w,h,d,a,col) {
  const n=m.near?7:5;
  // Fit the irregular outermost sprays to the recorded 40 m by 50 m spread.
  x*=.983;w*=.983;z*=.971;d*=.971;
  const at=(i,j)=>{
    const u=i*TAU/n+a+.31*j;
    const k=(j?.81:1)*(.97+.146*cos(u*3+a)+.069*sin(u*5-a));
    return [x+w*k*cos(u),y+h*((j?.536:m.near?-.324:.013)+.137*sin(3*u+a)),z+d*k*sin(u)];
  };
  const bottom=[x-.14*w,y-h,z+.13*d],top=[x+.13*w,y+h,z-.11*d];
  for(let i=0;i<n;i++){
    const A=at(i,0),B=at(i+1,0),c=tint(col,1+.083*sin(i+a));
    m.tri(A,B,bottom,tint(c,.83),art,spray);
    if(!m.near)m.tri(B,A,top,c,art,spray);
    else {
      const C=at(i+1,1),D=at(i,1);
      m.face(B,A,D,C,c,art,spray);
      m.tri(C,D,top,tint(c,1.096),art,spray);
    }
  }
}

// Short sprays carry the broad split fan leaves grouped on a spur.
function fans(m,p,a,h) {
  m.foliage(()=>fanSprays(m,p,a,h));
}
function fanSprays(m,p,a,h) {
  for(let j=0;j<4;j++) {
    const u=a+j*2.4,b=.15+.1*sin(a+j);
    const q=(v,r)=>[p[0]+r*cos(u+v),p[1]+b-r*(.67+.22*cos(j)),p[2]+r*sin(u+v)];
    const col=[0xa5b54c,0x77903b,0xb3ba52,0x88a246][j];
    if(!j)m.beam(p,q(0,.25*h),.045,0x72733b,3);
    for(const s of sides){
      m.tri(p,q(.045*s,.73*h),q(s*.36,h),col);
      m.tri(p,q(s*.36,h),q(s*.74,h*.75),tint(col,.89));
    }
  }
}

// Sparse, upturned whips at the tips of old boughs. The wood must
// form a connected silhouette in winter even at the coarser level.
function forks(m,end,a,seed,h) {
  const offset=(p,u,r,y)=>[p[0]+r*cos(u),p[1]+y,p[2]+1.22*r*sin(u)];
  for(const side of sides){
    const angle=a+side*(.62+.36*sin(seed));
    const span=3.94+.47*cos(seed+side);
    const high=h*(.57+side*.26+.07*sin(seed*5));
    const mid=offset(end,angle,span*.61,high*.32);
    const tip=offset(mid,angle+.33*side,span*.31,high*.68);
    if(!m.near){
      m.beam(end,tip,.171,0x523d32,3);
      continue;
    }
    limb(m,[[...end,.145],[...mid,.092],[...tip,.026]],4,angle+.54);
    const a1=angle-side*1.07;
    const twig=offset(mid,a1,1.56+.26*cos(seed),high*.52);
    m.beam(mid,twig,.089,0x614839,3);
    m.beam(twig,offset(twig,a1+.36,.56,.83),.048,0x5d4839,3);
    m.beam(mix(mid,tip,.69),offset(tip,angle-side*.72,.92,.11),.051,0x694c3a,3);
  }
}
function ginkgo(m) {
  const ground=0x72834c;
  if(m.near){
    const p=(i,r)=>[r*cos(i*TAU/40),.026,r*sin(i*TAU/40)];
    for(let i=0;i<40;i++){
      const a=p(i,5.16),b=p(i+1,5.16),c=p(i+1,7.72),d=p(i,7.72);
      m.face(a,b,c,d,tint(0xb6afa7,.987+.029*sin(i*.277)));
      m.face(d,c,p(i+1,7.89),p(i,7.89),tint(granite,.962+.056*sin(i)));
    }
  }
  m.ring(0,0,5.21,5.21,.014,5.21,5.21,.16,grey,m.near?44:16,granite);
  m.ring(0,0,5.014,5.014,.158,4.957,4.957,.196,ground,m.near?44:16);
  const n=26;
  const peg=i=>[4.61*cos(i*TAU/n),.614,4.61*sin(i*TAU/n)];
  m.block(Array.from({length:n},(_,i)=>{const [x,,z]=peg(i);return [x,z];}),1.85);
  if(m.near)for(let i=0;i<n;i++){
    const [x,,z]=peg(i);
    m.box(x,z,.206,.209,.17,.702,0xd3cab3);
    m.box(x,z,.23,.23,.701,.75,0xeae1cc);
    m.beam(peg(i),peg(i+1),.032,0x695d4b);
  }

  // Root collar circumference 16.2 m, breast height 15 m. The pale wash
  // continues onto the fluted root buttresses as in the views from the path.
  limb(m,[[0,.157,0,2.59],[-.11,.79,.076,2.47],[-.116,1.65,0,2.38],
    [-.17,2.29,-.08,2.18],[.1,4.62,.08,1.84],[.16,7.14,-.29,1.48]],m.near?22:8,.78,2);
  if(m.near)for(let j=0;j<13;j++){
    const a=j*TAU/13,r=3.53+.46*sin(j*2.4);
    const p=(x,y,w,u=0)=>[x*cos(a+u),y,x*sin(a+u),w];
    limb(m,[p(r,.13,.201,.16),p(r-.62,.43,.369,.07),p(2.39,.92,.42),p(2.1,1.7,.392,-.04),
      p(1.85,2.75,.366,-.06),p(1.6,4.63,.29,.022),p(1.42,5.46,.139,.18)],6,a+.6,3);
    if(j%3===0)m.frame(0,0,PI/2-a,()=>{
      const h=2.835+.51*sin(j),z=2.54+.13*cos(j);
      const knot=(u,w)=>[.294*w*cos(u),h+.575*w*sin(u),z-.103*w+.039*sin(3*u)];
      for(let k=0;k<8;k++){
        const u=TAU*k/8,v=TAU*(k+1)/8;
        const a=knot(u,.73),b=knot(v,.73);
        m.face(a,b,knot(v,1.27),knot(u,1.27),0x7c5937,art,bark);
        m.tri(a,b,[0,h,z-.06],0x352317);
      }
    });
  }

  const stems=[];
  for(let j=0;j<3;j++){
    const a=j*TAU/3+.61;
    const p=(r,y,w,k)=>[r*cos(a+k),y,r*sin(a+k),w];
    const stem=[p(1.06,1.63,1.24,0),p(1.437,4.43,1.21,-.17),p(1.96,8.4,1.116,.07),
      p(2.82,12.8,.84,.115),p(3.59,18.31,.695,-.24),p(3.11,24.79,.511,-.086),
      p(4.1,30.48,.364,.23),p(4.68,35.38,.19,.31)];
    limb(m,stem,m.near?11:5,a+.17);
    stems.push(stem);
  }

  const layers=[[11,12.4,14.88,8,4.64],[17.85,14.76,18.5,11,5.43],[24.76,13.15,16.82,11,5.95],
    [30.52,10.63,12.18,8,5.47],[34.53,6.06,7.86,6,4.88]];
  for(let j=0;j<layers.length;j++) {
    const [y,rx,rz,n,h]=layers[j];
    for(let i=0;i<n;i++) {
      const a=i*TAU/n+.234*j+.09*sin(i*3.9);
      const x=cos(a)*rx,z=sin(a)*rz,t=y+sin(4*a+j)*1.03;
      const k=((round((a-.61)*3/TAU)%3)+3)%3;
      const stem=stems[k],end=[x,t,z];
      const start=mix(stem[j+1],stem[j+2],.65+.09*cos(i)).slice(0,3);
      forks(m,end,a,5*i+j,h);
      const p=mix(start,end,.43),q=mix(start,end,.77);
      p[0]+=cos(a+.9);p[2]+=sin(a+.9);
      q[1]+=.94*cos(i*2.12);
      const color=[0xcce391,0xd6e987,0xd3df96,0xe6eb93,0xbedc85][(i+j)%5];
      crown(m,x,t,z,5.27,h,6.67,a,color);
      if(m.near){
        limb(m,[[...start,.611-j*.082],[...p,.37-j*.043],[...q,.209],[...end,.126]],6,a+.47);
        if(j<4) {
          const e=[x*.645+3.1*sin(a),t-.823,z*.657-3.48*cos(a)];
          m.beam(p,e,.183,0x503f2d,5);
          crown(m,...e,4.52,4.68,5.13,a*.673,tint(color,.963));
        }
      } else m.beam(start,end,.56-.071*j,0x493528,4);
      if(j||!m.near)continue;
      // Splayed, drooping ends frame the lower trunk but keep headroom.
      for(const s of sides) {
        const u=a+s*.38;
        const b=[x*.56+s*1.46*sin(a),8.52+.81*sin(i),z*.56-s*1.63*cos(a)];
        const v=[b[0]+cos(u)*.85,5.21+.66*cos(2*a),b[2]+sin(u)*1.57];
        m.beam(p,b,.142,0x51412c,5);
        m.beam(b,v,.075,0x573f30,4);
        crown(m,b[0],b[1]-.19,b[2],2.54,2.93,2.08,u,color);
        fans(m,v,u,.642);
        const q=up(mix(b,v,.56),-.11);
        crown(m,q[0],q[1],q[2],.68,1.31,.946,u,0xe8f584);
        fans(m,q,u+.57,.638);
      }
      // Pale, pendant adventitious roots on the older forks.
      const v=up(p,-.32);
      m.ring(v[0],v[2],.047,.045,v[1]-.35,.091,.086,v[1]+.12,0x88684b,6);
    }
  }
  for(const stem of stems){
    const p=stem.at(-1).slice(0,3),a=Math.atan2(-p[2],-p[0]);
    const q=[p[0]*.32,37.39,p[2]*.47];
    limb(m,[[...p,.176],[...q,.132],[.52*p[0],40.85,.27*p[2],.032]],m.near?5:3,a+.24);
    forks(m,q,a,a*3,3.74);
  }
  crown(m,0,36.28,0,6.22,4.72,7.17,.82,0xddee95);
  if(m.near)for(let j=0;j<16;j++){
    const a=j*TAU/16,r=2.58+.39*cos(a*3);
    const p=[r*cos(a),5.13+1.62*sin(a*3),r*sin(a)];
    const q=[p[0]*.38,p[1]+1.28,p[2]*.38];
    m.beam(p,q,.074,0x493524);
    if(j%3!==0)crown(m,p[0],p[1]+.23,p[2],.67,.621,.48,a,0xe3f9ba);
    fans(m,p,a,.58);
  }
}

export function kumyaGinkgo(m) {
  plinth(m,6,-10.4,22.4,22.8,0,-1.73,0xbebdb1,0xbdb5a8);
  ascent(m,13.5,1,3.58,0,-4.32,12,.44,1.16);
  plinth(m,13.5,14.77,4.71,4.1,-4.32,-4.86,0xe2dccc,0xbdb6a7);
  if(m.near){
    for(const [x,z,w,d]of [[3.08,.89,16.56,.24],[16.46,.89,1.46,.24],[-5.05,-10.4,.25,22.3],[17.05,-10.4,.25,22.3]]){
      m.box(x,z,w,d,-.031,.35,grey);
      m.box(x,z,w+.08,d+.08,.35,.436,granite);
      m.rect(x,z,w,d,.45);
    }
    for(let i=0;i<7;i++)bush(m,-4.09+i*2.17,-.55,.03,.81,0xa8bd85,i);
  }
  m.frame(6,-11.4,0,()=>ginkgo(m));
  anbulHalls(m);
  for(const [x,z,y,h] of [[-21.65,13,-4.37,10.1],[-13.8,6.2,-2.92,9.31],[10.35,23.34,-4.41,6.97],[19.49,-3,-.82,8.7]])
    fir(m,x,z,y,h,x);
}

// Yangchon. The gallery is set into the hill at the rear and rests on
// stone posts at the front. The upper and lower routes share only the
// open front half, where there is full clearance below the floor beams.
function galleryFloor(m) {
  const w=21.44,front=6.16,back=-6.66,split=-.26;
  m.box(0,(back+split)/2,w,split-back,-3.92,.082,0x817969,TEX.stone);
  m.box(0,(back+front)/2,w,front-back,.063,.36,0x795338,0,1,1,0xa77950);
  m.tread(0,(back+split)/2,w,split-back,.36);
  m.loft(0,(split+front)/2-.014,w,front-split+.028,.36,.064);
  m.frame(0,back,PI,()=>stairs(m,0,0,3.78,2,.42,.36,0,1.54));
  const pier=(x,z)=>{
    if(!m.near)return m.box(x,z,.61,.61,-4.19,.084,0xc6bdac);
    m.ring(x,z,.474,.474,-3.98,.413,.413,-.23,granite,4,null,PI/4);
    m.box(x,z,.78,.79,-.29,-.169,grey);
    m.box(x,z,.71,.656,-.172,.042,wood);
    m.rect(x,z,.675,.67,.05);
  };
  for(let i=0;i<6;i++){
    const x=3.88*(i-2.5);
    pier(x,5.25);
    if(i===0||i===5)pier(x,1.75);
    if(m.near)m.box(x,2.825,.313,6.379,-.198,.08,wood);
  }
  if(!m.near)return;
  for(let i=0;i<5;i++){
    const x=(i-2)*4.28;
    panel(m,x,split+.037,4.282,-3.704,-1.327,stone,0xa6a093);
    panel(m,x,split+.036,4.282,-1.327,-.073,stone,0x837d6e);
    m.box(x,split+.044,4.27,.133,-1.413,-1.309,0x766852);
  }
  for(const z of [1.75,5.25])m.box(0,z,21.1,.32,-.294,-.142,0x543b2b);
  for(let i=0;i<29;i++){
    const z=back+(i+.5)*(front-back)/29,y=.383;
    // Alternating thin joints, with a continuous slab underneath.
    m.face([-10.68,y,z+.205],[10.68,y,z+.205],[10.68,y,z-.205],[-10.68,y,z-.205],
      tint(0xa87955,.956+.043*sin(4.51*i)));
  }
}

function balustrade(m,w,z,n) {
  m.box(0,z,w,.13,1.136,1.243,wood);
  m.rect(0,z,w,.134,1.25,.34);
  if(!m.near)return;
  m.box(0,z,w,.088,.575,.64,0x794836);
  for(let i=0;i<=n;i++){
    const x=(i/n-.5)*w,t=i%3===0?1.389:1.169;
    m.box(x,z,.112,.116,.361,t,0x80563a);
    if(i%3===0)m.box(x,z,.151,.152,t-.044,t+.042,ochre);
  }
}

// Cast shoulder, nine bosses in each panel, bands around the sound bow,
// raised medallions and paired suspension loops. The hanging bay is inferred.
function bell(m) {
  if(!m.near)return;
  const n=18,patina=0x605f54,bronze=0x8a8065;
  const sections=[[.571,.697],[.65,.703],[.823,.67],[1.32,.646],[1.77,.592],
    [2.27,.49],[2.42,.378],[2.478,.19]];
  const point=(i,[h,r])=>[r*cos(i*TAU/n),h,r*sin(i*TAU/n)];
  for(let j=1;j<sections.length;j++)for(let i=0;i<n;i++){
    const A=point(i,sections[j-1]),B=point(i+1,sections[j-1]),C=point(i+1,sections[j]),D=point(i,sections[j]);
    if(j===5){
      const [p,q,r,s]=boss,a=(i%3)/3,b=a+1/3;
      m.face(B,A,D,C,0xe9edeb,art,[mix(p,q,b),mix(p,q,a),mix(s,r,a),mix(s,r,b)]);
    } else m.face(B,A,D,C,tint(j===1||j===6?bronze:patina,.946+.082*sin(i)));
    if(j===1)m.tri(A,B,[0,.798,0],0x342f2c);
  }
  for(const j of [1,2,4,5]) {
    const [h,r]=sections[j];
    m.ring(0,0,r+.021,r+.021,h-.023,r+.022,r+.022,h+.023,bronze,n,null);
  }
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    const a=k=>[.182*cos(k*PI/6),1.192+.182*sin(k*PI/6),.656];
    for(let k=0;k<12;k++)m.beam(a(k),a(k+1),.039,bronze);
    panel(m,0,.665,.263,1.058,1.322,lotus,0xabb198);
  });
  m.disc(0,0,.205,2.431,2.531,bronze,10);
  for(const s of sides) {
    const p=[[-.12*s,2.487,0],[-.19*s,2.673,0],[-.111*s,2.796,.019*s],[0,2.778,0]];
    for(let i=1;i<p.length;i++)m.beam(p[i-1],p[i],.089,patina,5);
    m.beam([s*.175,2.659,0],[s*.267,2.525,.026],.078,bronze,5);
  }
  m.beam([0,2.681,0],[0,3.868,0],.097,0x433b34,6);
  m.rect(0,0,1.362,1.362,2.8,.48);
}

// The inclined panels around the central coffer carry the documented
// dragon and lotus subjects. The curves below are original ornament.
function cove(m,w,d,dragon,gold) {
  const p=(u,v,z=0)=>{
    const r=.126+.416*v;
    return [u*(w/2-r),4.62+.475*v-z,d/2-r-z];
  };
  const quad=(u,v,s,t,c,z=.03)=>m.face(p(u,v,z),p(s,v,z),p(s,t,z),p(u,t,z),c);
  m.face(p(-1,0),p(1,0),p(1,1),p(-1,1),0x295551);
  if(!dragon) {
    for(let i=-2;i<=2;i++){
      const x=i*.4;
      m.face(p(x-.2,0,.024),p(x+.2,0,.024),p(x+.2,1,.024),p(x-.2,1,.024),0xffffff,art,lotus);
    }
    return;
  }
  const color=gold?0xd19a47:0x4d9297,light=gold?0xffdd94:0xa9d9c9;
  const wave=u=>.5+.18*sin(u*10);
  for(let i=0;i<18;i++){
    const u=-.94+i*.087,s=u+.087,a=wave(u),b=wave(s);
    m.face(p(u,a-.11,.052),p(s,b-.11,.052),p(s,b+.124,.052),p(u,a+.124,.052),color);
    m.face(p(u,a-.15,.056),p(s,b-.15,.056),p(s,b-.05,.056),p(u,a-.05,.056),light);
    if(i%2)m.tri(p(u,a+.12,.052),p(s,b+.12,.052),p(u-.034,a+.29,.052),0xce7a47);
  }
  for(const x of [-.55,-.24,.168,.53]) {
    const h=wave(x);
    m.tri(p(x-.034,h-.052,.074),p(x+.06,h-.066,.074),p(x-.047,h-.31,.074),light);
  }
  for(const [a,b]of [[.506,.873],[.648,.804]]){
    m.tri(p(.684,.677,.064),p(.767,.655,.064),p(a,b,.064),0xebbd78);
  }
  quad(.611,.35,.791,.711,color,.071);
  quad(.749,.389,.932,.535,light,.071);
  quad(.783,.291,.93,.392,0xb54a33,.078);
  quad(.697,.537,.762,.66,0x271f1e,.112);
  for(const v of [0,.923])quad(-1,v,1,v+.077,0xd1ac65,.052);
}

function galleryFraming(m) {
  const W=9.7,D=5.25,t=3.74;
  for(const s of sides) {
    for(let i=0;i<=5;i++){
      const x=(i-2.5)*3.88;
      post(m,x,D*s,.36,t,.197);
      m.rect(x,D*s,.391,.391,t,.34);
      if(m.near&&i!==2&&i!==3){
        for(const z of [-1.75,1.75])if(s===1) {
          post(m,x,z,.36,t,.182);
          m.rect(x,z,.368,.368,t,.34);
        }
      }
    }
    if(m.near)for(const x of [-1.94,1.94]){
      post(m,x,s*1.75,.36,t,.158);
      m.rect(x,s*1.75,.326,.326,t,.34);
    }
    m.frame(0,0,s*PI/2,()=>{
      cornice(m,10.5,W,3,t,.811,false);
      balustrade(m,12.53,10.583,12);
    });
    m.frame(s*6.366,0,0,()=>balustrade(m,8.41,-6.47,9));
  }
  balustrade(m,21.023,6.021,21);
  for(const a of [0,PI])m.frame(0,0,a,()=>{
    cornice(m,19.4,D,5,t,.803,true);
    // Outer bays retain the low dark timber panels visible behind the
    // veranda. The centre frames the view down the valley.
    for(const s of sides)for(const k of [1,2]){
      const x=s*k*3.88;
      m.box(x,D,3.61,.126,.39,1.162,wood);
      m.rect(x,D,3.63,.13,1.17,.365);
      if(!m.near)continue;
      m.box(x,D,3.61,.15,1.158,1.255,0x98613f);
      for(let i=-2;i<=2;i++)m.box(x+i*.644,D,.173,.211,1.27,3.7,0x6a412a);
      m.rect(x,D,3.56,.143,3.687,1.21);
    }
  });
  if(!m.near)return;
  const edge=.357;
  for(let i=-2;i<=2;i++){
    const x=3.88*i;
    for(let k=-1;k<=1;k++){
      const z=k*3.5,h=k===0&&i===0?5.1:4.623;
      const w=3.88/3,d=3.5/3;
      for(let r=0;r<3;r++)for(let j=0;j<3;j++){
        const u=x-1.94+r*w,v=z-1.75+j*d;
        m.face([u,h,v],[u+w,h,v],[u+w,h,v+d],[u,h,v+d],0xffffff,art,lotus);
      }
      if(k===0&&i===0)for(let a=0;a<4;a++)m.frame(0,0,a*PI/2,()=>{
        cove(m,a%2?3.5:3.88,a%2?1.94:1.75,a%2===0,a===0);
      });
    }
  }
  for(let i=0;i<=5;i++){
    const x=(i-2.5)*3.88;
    m.box(x,0,edge,11.6,3.752,4.043,jade);
    for(const s of sides)m.frame(x,0,s*PI/2,()=>{
      for(let j=-1;j<=1;j++)panel(m,j*3.5,.194,3.489,3.778,4.019,stripes);
    });
  }
  for(const z of [-1.75,1.75]) {
    m.box(0,z,19.71,.298,4.031,4.594,wood);
    for(const sign of sides)m.frame(0,z,sign===1?0:PI,()=>{
      for(let i=-2;i<=2;i++)panel(m,i*3.88,.16,3.876,4.052,4.53,stripes);
    });
  }
  m.box(7.58,1.42,.208,3.54,3.799,4.089,wood);
  m.frame(7.58,1.42,0,()=>bell(m));
  m.rect(0,0,23.75,14.26,9.32,3.751);
}

function manse(m) {
  galleryFloor(m);
  galleryFraming(m);
  tiles(m,24.68,15.37,5.19,3.51,false,0x6e706e);
}

function yangchonCourt(m) {
  plinth(m,-1.16,-.4,32.1,20.48,0,-2.073,0xddcebd,0xc4b39a);
  ascent(m,-11.7,9.84,3.2,0,-3.6,10,.43,1);
  plinth(m,-11.7,22.049,4.6,5.218,-3.6,-4.04);
  for(const [x,w] of [[-15.41,3.47],[-8.806,1.947],[14.18,1.394]]){
    m.box(x,9.687,w,.26,-.041,.43,grey);
    m.rect(x,9.687,w,.254,.435);
    if(m.near)m.box(x,9.687,w+.04,.31,.42,.522,granite);
  }
  m.frame(-2.8,-16.5,0,()=>{
    plinth(m,0,0,15.34,11.8,1.62,-.39);
    stairs(m,0,5.9,3.37,9,.43,1.62,0,1.756);
    hall(m,11.6,7.35,1.62,2.942,2.781,0);
    for(const s of sides) {
      for(let j=0;j<6;j++)bush(m,s*(2.54+.926*j),6.33,.07,.873+.177*cos(j),0x9abb69,j);
      if(m.near){
        m.box(s*4.68,5.946,5.97,.083,1.45,1.62,granite);
        const vine=(j,high)=>[s*(2.028+j*.465),high?1.59+.036*sin(j):.861+.312*cos(j*2.1),high?6.04:6.19+.084*cos(j)];
        for(let j=0;j<12;j++){
          const p=vine(j,0),q=vine(j+1,0);
          m.face(p,q,vine(j+1,1),vine(j,1),tint(0xa5c28b,.91+.09*sin(j)),art,spray);
          if(j%2)m.tri(p,q,up(mix(p,q,.56),-.33),0x8aaa75,art,spray);
        }
      }
    }
  });
  m.frame(-16.5,-3.4,-PI/2,()=>{
    plinth(m,0,0,10.4,6.93,.72,-.381);
    stairs(m,0,3.465,2.537,4,.421,.72,0,.872);
    hall(m,8.16,4.32,.72,2.384,1.96);
  });
}

export function yangchonTemple(m) {
  yangchonCourt(m);
  m.frame(2.8,16.5,0,()=>manse(m));
  for(const [x,z,h]of [[7.52,-18.47,8.7],[10.61,-16.33,7.18],[13.71,-18.83,9.05],[-15.05,-16.27,9.36],[-17.83,-14.7,8.24]])
    fir(m,x,z,-.16,h,z);
  if(m.near)for(let i=0;i<5;i++)bush(m,8.08+1.35*i,-12.28,.015,.97,0x92ba63,i);
}
