// The +Z face opens on the platform. The two small halls have deliberately
// different elevations, wing plans and bay counts. All fittings are estimates.
import { TEX } from './model-kit.mjs';
const trim=0xeeeee4, dark=0x434844, stone=0xbab9ad, frame=0xf7f6ef;
const pair=[-1,1];
export function nameboard(m,z,w,base,h) {
  const d=w*.5,t=base+h;
  // Vertices are stored in 2 cm steps. Leave a real gap behind all decals,
  // including at an oblique angle where depth precision is lower.
  m.box(0,z-.16,w+.2,.20,base-.09,t+.09,stone);
  m.face([-d,base,z],[d,base,z],[d,t,z],[-d,t,z],0xffffff,TEX.station,
    [[.016,.024],[.984,.024],[.984,.284],[.016,.284]]);
}

// The panel shares the original station atlas, including the small version.
// The paired picture is original artwork based on the observed arrangement.
export function pictures(m,z,y,h) {
  const w=h*.745, r=w*1.13, edge=h*.039;
  m.box(0,z-.22,r*2,.30,y-edge*2,y+h+edge*2,trim);
  for(const s of pair) {
    const c=s*w*.53, a=c-w*.5, b=c+w*.5, t=y+h;
    const u=s<0?.013:.503, v=s<0?.497:.987;
    m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],0xffffff,TEX.station,
      [[u,.345],[v,.345],[v,.99],[u,.99]]);
    for(const x of [a,b]) m.box(x,z+.005,edge,edge*.75,y-edge*.4,t+edge*.4,0xc8b58d);
    for(const q of [y,t]) m.box(c,z+.005,w,edge,q-edge*.5,q+edge*.5,0xc8b58d);
  }
  m.box(0,z-.04,2*r+.32,.57,y+h+edge*2,y+h+edge*3.1,frame);
}

function bay(m,x,z,y,w,h,door=false) {
  m.box(x,z-.08,w+.36,.24,y-.16,y+h+.12,0xbbbeb8);
  m.box(x,z,w,.18,y,y+h,door?0x5b7278:0x3b4c54);
  if(!m.near)return;
  for(const a of [-1,0,1])m.box(x+a*w*.48,z+.114,.078,.07,y,y+h,trim);
  for(const t of [0,.74,1])m.box(x,z+.114,w,.08,y+t*h-.052,y+t*h+.052,trim);
}
function hall(m,w,d,h,center,color) {
  m.box(0,0,w,d,-2,h,color);
  m.rect(0,0,w,d,h);
  m.box(0,0,w+.35,d+.45,h-.34,h,trim,0,1,1,0x89908c);
  const f=d*.5;
  m.box(0,f,w,.23,-1,.52,stone);
  m.box(0,f,w,.32,h-1.5,h-1.28,trim);
  for(const s of pair) {
    for(const x of [center/2,w/2-.24]) {
      m.box(s*x,f,.52,.58,.47,h+.3,trim);
      m.box(s*x,f,.67,.7,h+.25,h+.42,frame);
    }
    m.box(s*(center+w)/4,f,(w-center)/2-.44,.28,h-1.13,h-.86,trim);
    // Leave the lettering off the obscured board at left.
    const width=(w-center)*.426, mid=s*(center+w)/4;
    m.box(mid,f+.27,width,.24,h-1.17,h+.017,frame);
    if(s>0) {
      const a=mid-width*.5,b=mid+width*.5,z=f+.448;
      m.face([a,h-1.13,z],[b,h-1.13,z],[b,h,z],[a,h,z],0xffffff,TEX.clock,
        [[.009,.884],[.991,.884],[.991,.998],[.009,.998]]);
    }
  }
  m.box(0,f-.48,center,2,h-1,h+2.9,color);
  m.box(0,f-.48,center+.6,2.46,h+2.81,h+3.1,trim);
  pictures(m,f+.74,h+.12,2.35);
  nameboard(m,f+.34,3.04,h-2.42,1.01);
  bay(m,0,f+.05,.5,2.86,h-3.13,true);
  m.box(0,f+1,center+.48,2.6,h-2.73,h-2.52,trim);
  for(let i=0;i<4;i++){
    m.box(0,f+.48+i*.45,center+.4+i*.23,1,-1,.53-i*.17,stone);
    m.tread(0,f+.48+i*.45,center+.4+i*.23,1,.53-i*.17);
  }
  if(m.near)for(let j=0;j<Math.floor(w/4);j++) {
    m.frame(-w*.5+2+j*4,-f,Math.PI,()=>bay(m,0,.03,1.15,1.5,2.26));
  }
}

function shrub(m,x,z,w,h,c) {
  m.disc(x,z,.11,-.56,h*.52,0x584a39,6);
  m.ring(x,z,w*.72,w*.66,h*.22,w,w*.85,h*.58,c,10);
  m.ring(x,z,w,w*.85,h*.58,w*.55,w*.47,h*.918,c,10);
  m.ring(x,z,w*.55,w*.47,h*.918,w*.12,w*.12,h,c,10);
}

function platformSign(m,x,z) {
  m.box(x,z,.86,.5,-.6,.21,0xb3b6ab);
  m.box(x,z,.43,.28,.2,.49,frame);
  m.box(x,z,1.03,.31,.49,1.35,trim);
  m.box(x,z,1.21,.44,1.35,1.47,0xc5c5ba);
  m.rect(x,z,1.12,.48,1.46);
  for(const s of pair)m.frame(x,z,s===1?0:Math.PI,()=>{
    m.face([-.5,.55,.19],[.5,.55,.19],[.5,1.35,.19],[-.5,1.35,.19],0xffffff,TEX.clock,
      [[0,.356],[1,.356],[1,.87],[0,.87]]);
  });
}

// Kwaksan. Mapped main hall and the detached, higher signal tower to the
// east. The rows of narrow bays and raised centre face the southern tracks.
export function kwaksan(m) {
  hall(m,33.5,6.95,6.72,5.72,0xdce1df);
  for(const s of pair)for(let j=0;j<4;j++)bay(m,s*(4.65+j*3.23),3.55,1.44,1.65,2.42);
  m.frame(24.7,2.78,.019,()=>{
    m.box(0,0,7.2,11.85,-3,10.8,0xd9dedb);
    m.rect(0,0,7.2,11.85,10.8);
    for(let k=-1;k<=1;k++)for(let i=0;i<3;i++)bay(m,k*2.08,5.97,.82+i*3.17,1.21,2);
    for(let k=-1;k<=1;k++)for(const s of pair)m.box(s*(3.33+k*.095),5.84,.14,.48,.25,11.4+.34*(k===0),trim);
    m.box(0,0,7.66,12.4,10.69,11,stone);
    if(m.near)for(const s of pair)for(let i=0;i<3;i++)m.frame(s*3.61,0,s*Math.PI/2,()=>bay(m,2.6,.04,1+i*3.17,.85,1.87));
  });
  for(const s of pair)m.box(0,s*3.61,34,.26,-1,.44,0x918b78);
  m.box(0,10.35,58,11.53,-1,-.09,0xbbbbb0,TEX.paving,2,3);
  m.box(0,28.32,69,9.72,-2,.17,0xbab7a9,TEX.paving,1.6,1.4);
  m.tread(0,28.32,69,9.72,.17);
  for(const s of pair) {
    m.box(0,28.32+s*4.75,69,.27,-.6,.2,frame);
    m.box(18.46*s,13.19,19.3,1.2,-.8,.25,stone);
    if(m.near){
      for(let j=0;j<21;j++)shrub(m,s*(9.24+j*.93),13.17,.66,1.36-.07*(j%3),j%3===1?0x43543a:0x4d613e);
      shrub(m,8*s,10.2,1.37,2.83,0x304d35);
      for(const a of [5,12]) {
        m.box(s*a,15.65,.33,.33,-1,1.5,trim);
        m.box(s*a,15.65,.52,.51,1.4,1.59,frame);
      }
    }
  }
  platformSign(m,-2.31,24.77);
  m.box(24.7,8.8,1.96,.14,3.17,4.75,frame);
  for(let i=0;i<16;i++){
    const t=i*Math.PI/8;
    m.box(24.7+.68*Math.cos(t),8.94,.16,.13,3.94+.66*Math.sin(t),4.07+.66*Math.sin(t),0xb49347);
  }
}

export function goeup(m) {
  const color=0xf1eddc;
  hall(m,33,10,6.22,6.38,color);
  for(const s of pair) {
    for(let j=0;j<4;j++)bay(m,s*(4.45+3.13*j),5.07,1.1,1.45,2.6);
    for(let j=0;j<2;j++)m.box(s*(6+j*9),5.1,.32,.37,.46,4.8,trim);
    m.box(s*23.75,-.89,14.5,7.6,-1.8,4.6,color);
    m.rect(s*23.75,-.89,14.5,7.6,4.6);
    for(let i=0;i<4;i++)bay(m,s*(18.3+3.37*i),2.97,1.05,1.16,2.2);
    // The two ends have corrugated grey roofs below the parapet.
    m.frame(s*23.75,-.89,0,()=>{
      for (const e of pair) {
        const lip=4.15*e;
        m.wall([-7.62,4.6,lip],[7.62,4.6,lip],[-7.62,5.4,0],[7.62,5.4,0],0xa7a69c,TEX.tile,16,6);
      }
    });
    m.box(s*9.08,9.71,10.24,2.96,-.83,.37,0xd3d6be);
    if(m.near) {
      for(let j=0;j<6;j++)shrub(m,s*(5.28+1.5*j),9.6,1.14,1.86+.17*(j%2),j%3===1?0x415638:0x4a5c2d);
      for(let j=0;j<3;j++)shrub(m,s*(16.4+4.18*j),7.7,.95,1.47,0x415d39);
      shrub(m,s*14.56,11.62,1.5,1.8,0x4c5c33);
      for(const x of [4.3,14])m.box(s*x,9.7,.55,3.21,-.5,.48,trim);
      m.rect(s*9.08,9.71,10.25,3.05,1.93);
    }
  }
  m.box(0,10.05,58,7.41,-1,-.17,0xbfbdb5,TEX.paving,3,3);
}
