// Seuldo Lighthouse, Dong-gu, Ulsan. Tower centre from way 476948389,
// © OpenStreetMap contributors, ODbL (https://www.openstreetmap.org/copyright).
// https://ibiblio.org/lighthouse/krulsa.htm : 16 m octagonal tower.
// https://access.visitkorea.or.kr/ms/detail.do?cotId=0fb3c628-566e-4128-a52e-84b0bafd9f6c
// Gallery proportions and stair runs are estimates from the public photos.
// The marine decoration is original geometry. There are no image maps.
import {model, hidden} from './steel.js';

const {cos,sin,hypot,PI,min,max}=Math, tau=2*PI;
const white=0xf5f3ea, cream=0xe2e0d7, concrete=0xc5c3ba, shade=0xaeb2ac;
const steel=0xa6b3b4, steelLight=0xd6dfdf, seam=0x687277, brass=0x988d70;
const slate=0x263941, teal=0x0a5265, blue=0x0585a1, sky=0x38b9ca;
const deck=3.6, edge=3.67, crown=13.22;
const base=[[-6.82,-5.3],[-5.8,-6.18],[1.9,-6.18],[4.9,-3.9],[5.64,-.64],[4.52,3.9],
  [1.59,5.4],[-3.15,5.4],[-5.48,3.86],[-6.82,.24]];
export function samples({x,z}){
  return [[x,z],...base.map(([a,b])=>[x+a,z+b])];
}
const P=([x,z],y)=>[x,y,z];
const F=(x=0,z=0,u=1,v=0)=>({x,z,u,v});
const mix=([a,b],[c,d],t)=>[a+(c-a)*t,b+(d-b)*t];
const box=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]];
const ring=(r,n=8)=>Array.from({length:n},(_,i)=>{
  const a=(i-.5)*tau/n,k=r/cos(PI/n);
  return [k*sin(a),-k*cos(a)];
});
function floor({solid},pts,y,t){
  solid(pts,y,t).walkableRoof=true;
}
function post({block},[x,z],a,b,r,k){
  block(F(x,z),-r,r,-r,r,a,b,k,false,-r,r,false,hidden.bottom);
}
// A continuous profile includes its horizontal ledges. Radii are measured
// across the flats so the shaft, gallery and lantern all share an axis.
function lathe({face},n,profile,close=false){
  const outline=ring(1,n);
  for(let i=0;i<n;i++){
    const p=([h,r],j)=>[outline[j%n][0]*r,h,outline[j%n][1]*r];
    for(let j=1;j<profile.length;j++){
      const a=profile[j-1],b=profile[j];
      face(p(a,i),p(b,i),p(b,i+1),p(a,i+1),b[2]);
    }
    if(close){
      const t=profile.at(-1),o=[0,t[0],0];
      face(p(t,i+1),p(t,i),o,o,t[2]);
    }
  }
}
function line({face},a,b,y,t,w,h,k){
  const u=b[0]-a[0],v=b[1]-a[1],r=w/hypot(u,v);
  const p=([x,z],H,s)=>[x-v*r*s,H,z+u*r*s];
  const A=p(a,y,-1),B=p(b,t,-1),C=p(b,t,1),D=p(a,y,1);
  const E=p(a,y+h,-1),F=p(b,t+h,-1),G=p(b,t+h,1),H=p(a,y+h,1);
  face(A,E,F,B,k);face(D,C,G,H,k);face(E,H,G,F,k);face(A,B,C,D,k);
}
function railing(kit,a,b,y,t=y,h=1.07,foot=0,top=true){
  const u=b[0]-a[0],v=b[1]-a[1],l=hypot(u,v),n=Math.ceil(l/1.34);
  const p=([x,z],s)=>[x-v*s/l,z+u*s/l];
  kit.solid([p(a,-.048),p(b,-.048),p(b,.048),p(a,.048)],min(y,t)-.11,max(y,t)+h);
  for(let j=0;j<n+(top?1:0);j++){
    const base=y+(t-y)*j/n;
    post(kit,mix(a,b,j/n),base+foot-.03,base+h,.026,cream);
  }
  if(foot>0){
    for(let j=1;j<4*n;j++)if(j%4)
      post(kit,mix(a,b,j/(4*n)),y+foot+(h-foot)*.48,y+h-.02,.015,white);
  }
  for(const k of foot>0?[foot+(h-foot)*.47,h-.02]:[.37,.705,h-.02])
    line(kit,a,b,y+k,t+k,.023,.042,white);
}

function foundation(kit,low){
  const {face,solid,block}=kit;
  const centre=[0,0,0];
  for(let i=0;i<base.length;i++){
    const a=base[i],b=base[(i+1)%base.length],p=mix(a,[0,0],.026),q=mix(b,[0,0],.026);
    face(P(a,low),P(a,0),P(b,0),P(b,low),0x8d7160);
    face(P(a,0),P(p,0),P(q,0),P(b,0),0xb88469);
    face(P(q,0),P(p,0),centre,centre,0xb57861);
  }
  floor(kit,base.map(p=>p.slice()),low,0);
  // Deep concrete bench at the base, with narrow lights under the slab.
  lathe(kit,8,[[0,2.67],[.083,2.67,shade],[.106,2.71,concrete],[.447,2.71,cream],
    [.47,2.68,white],[.47,1.97,cream],[.94,1.81,cream],[3.015,1.71,white]]);
  floor(kit,ring(2.68),0,.47);
  solid(ring(1.88),0,3.01);
  const origin=ring(1);
  for(let i=0;i<8;i++){
    const a=i*PI/4,u=cos(a),v=sin(a),f=F(1.746*v,-1.746*u,u,v);
    if(i%2===0){
      block(f,-.49,.49,-.04,.1,2.078,2.46,cream);
      for(const j of [-1,1]){
        const x=.225*j;
        block(f,x-.207,x+.207,-.055,-.036,2.108,2.428,slate);
        block(f,x-.173,x+.173,-.06,-.054,2.138,2.4,0x276473);
        block(f,x-.155,x+.155,-.069,-.058,2.353,2.376,0x598993);
      }
    }
    const p=origin[i];
    line(kit,[1.98*p[0],1.98*p[1]],[2.66*p[0],2.66*p[1]],.471,.471,.009,.003,concrete);
    line(kit,[1.71*p[0],1.71*p[1]],[3.42*p[0],3.42*p[1]],2.944,2.944,.061,.078,concrete);
  }
}
function balcony(kit){
  const {block,face}=kit,outline=ring(edge),inside=ring(1.63);
  lathe(kit,8,[[3.015,1.71],[3.015,3.545,concrete],[3.12,edge,cream],
    [3.39,edge,white],[3.414,edge,concrete],[deck,edge,cream],[deck,1.62,0xb6b6a9]]);
  floor(kit,outline,3.015,deck);
  for(let i=0;i<8;i++){
    const a=i*PI/4,u=cos(a),v=sin(a),span=edge*Math.tan(PI/8);
    const f=F(edge*v,-edge*u,u,v);
    for(const [l,r] of i? [[-span,span]]:[[-span,-.68],[.68,span]]){
      block(f,l,r,-.034,.14,deck,deck+.21,white,false,-.034,.14,false,hidden.bottom);
      const p=j=>[(edge-.05)*v+j*u,-(edge-.05)*u+j*v];
      railing(kit,p(l),p(r),deck,deck,1.02,.21);
    }
    const out=outline[i],inn=inside[i];
    line(kit,inn,mix(inn,out,.93),deck+.001,deck+.001,.008,.002,0x92988d);
    // Exterior floodlights on the visitor gallery, facing the shaft.
    if(!i)continue;
    block(f,-.042,.042,-.09,.018,deck-.19,deck+1.08,steel);
    for(const j of [-1,1]){
      block(f,.21*j-.02,.21*j+.02,-.18,-.129,deck+.941,deck+1.235,steel);
    }
    block(f,-.228,.228,-.184,-.128,deck+.925,deck+.972,steel);
    block(f,-.197,.197,-.261,-.033,deck+1.015,deck+1.37,brass);
    block(f,-.17,.17,-.032,-.012,deck+1.045,deck+1.34,0xf1dfa9);
    const p=(x,y)=>[(edge+.264)*v+u*x,y+deck,-(edge+.264)*u+v*x];
    for(const y of [1.12,1.2,1.28])face(p(-.16,y),p(.16,y),p(.16,y+.025),p(-.16,y+.025),seam);
  }
}

// The outer flight rises to a blind concrete half-landing. The return
// flight and four short steps meet a single opening in the gallery rail.
function stairs(kit){
  const {block,solid}=kit;
  const slab=(a,b,c,d,y,h)=>{
    block(F(),a,b,c,d,y,h,cream);
    floor(kit,box(a,b,c,d),y,h);
  };
  const run=(x,z,u,v,h,n)=>{
    const tread=n===10 ? .3 : .31;
    const f=F(x,z,u,v),along=(a,b)=>[x+a*u-b*v,z+a*v+b*u];
    for(let i=0;i<n;i++){
      const a=i*tread,b=(i+1)*tread,y=h+(i+1)*.18;
      block(f,a,b,-.68,.68,y-.18,y-.026,cream,false,-.68,.68,false,hidden.bottom|hidden.top|hidden.end);
      block(f,a,b,-.68,.68,y-.026,y,0xc7bfb2,false,-.68,.68,false,hidden.bottom|hidden.end);
      kit.face(P(along(a+.02,-.63),y+.004),P(along(a+.02,.63),y+.004),P(along(a+.06,.63),y+.004),P(along(a+.06,-.63),y+.004),0x817f74);
      floor(kit,[along(a,-.68),along(b,-.68),along(b,.68),along(a,.68)],y-.34,y);
    }
    const t=n*tread,end=h+n*.18;
    line(kit,[x,z],along(t,0),h-.21,end-.21,.68,.22,white);
    for(const side of [-1,1]){
      const a=along(0,side*.651),b=along(t,side*.651);
      railing(kit,a,b,h+.11,end+.11,1.02);
      line(kit,a,b,h-.06,end-.06,.03,.24,white);
    }
  };
  run(-5.75,-4.81,0,1,0,10);
  run(-4.39,-1.81,0,-1,1.8,6);
  run(-3.71,-4.35,1,0,2.88,4);
  slab(-6.43,-3.71,-1.81,-.4,0,1.8);
  solid(box(-6.43,-3.71,-1.81,-.4),0,1.8);
  slab(-5.07,-3.71,-5.03,-3.67,2.69,2.88);
  slab(-2.47,.68,-5.03,-3.67,3.4,deck);
  for(const [a,b,c,d,h] of [[-6.4,-1.81,-6.4,-.43,1.8],[-6.4,-.43,-3.74,-.43,1.8],
    [-3.74,-.43,-3.74,-1.81,1.8],[-5.04,-3.67,-5.04,-5,2.88],[-5.04,-5,-3.71,-5,2.88],
    [-2.47,-5,.65,-5,deck],[.65,-5,.65,-3.67,deck],[-2.47,-3.7,-.68,-3.7,deck]]){
    railing(kit,[a,b],[c,d],h,h,1.12,0,false);
  }
  // Leave the space under the outer landing clear to the path.
  for(const x of [-4.39,-2.09]){
    const h=x< -3 ? 2.69 : 3.4;
    post(kit,[x,-4.35],0,h,.194,cream);
    post(kit,[x,-4.35],0,.094,.248,concrete);
    post(kit,[x,-4.35],h-.136,h,.244,white);
    solid(box(x-.194,x+.194,-4.544,-4.156),0,h);
  }
  // Close the low underside. Leave the higher part open above head height.
  solid(box(-5.06,-3.72,-2.82,-1.81),0,1.47);
  for(const x of [-5.75,-4.39]){
    const t=x<-5 ? 3 : 1.01;
    for(const w of [-.565,.565]){
      const p=(a,h)=>[x+w,h,-1.81-a];
      kit.face(p(0,0),p(t,0),p(t,x< -5 ? .02 : 2.09),p(0,1.61),concrete);
    }
  }
  kit.face([-4.955,0,-2.82],[-4.955,2.12,-2.82],[-3.825,2.12,-2.82],[-3.825,0,-2.82],cream);
  // Trim and backplate on the landing wall.
  block(F(),-5.91,-4.23,-.42,-.36,.58,1.48,slate);
  block(F(),-5.86,-4.28,-.36,-.35,.64,1.42,0x425057);
  block(F(),-5.86,-4.28,-.35,-.34,.64,.72,blue);
  for(let j=0;j<5;j++)
    block(F(),-5.723,j===0?-4.99:-4.442,-.355,-.34,.84+.102*j,.853+.102*j,steel);
  for(const x of [-5.874,-4.266])for(const z of [.61,1.454])
    post(kit,[x,-.349],z,z+.018,.013,brass);
}

// Paint in the local plane of each facet, without segmenting the concrete.
// A loose geometric cetacean and a curling band suggest the colours visible
// from the harbour. The figures do not trace the artwork on the tower.
function waves({face},p,i){
  const ribbon=(q,a,b,n,k)=>{
    for(let j=0;j<n;j++){
      const l=j/n,r=(j+1)/n;
      face(q(l,a(l)),q(l,b(l)),q(r,b(r)),q(r,a(r)),k);
    }
  };
  for(const [h,s] of [[5.81,1],[10.54,-1]]){
    const q=(t,w)=>p(t*2-1,h+s*w);
    const wave=t=>.16+.138*sin(t*tau);
    ribbon(q,()=>-.054,wave,10,teal);
    ribbon(q,t=>wave(t)+.037,t=>wave(t)+.109,10,sky);
    const crest=t=>.48+.076*sin(t*tau);
    ribbon(q,t=>crest(t)-.055,crest,9,blue);
  }
  for(const [u,y,r,k] of [[-.61,6.63,.111,sky],[.71,9.85,.072,teal],[.56,6.56,.064,blue],[-.59,9.68,.11,sky]]){
    const c=p(u,y);
    const q=j=>p(u+1.67*r*cos(j*tau/10),y+r*sin(j*tau/10));
    for(let j=0;j<10;j++)face(q(j),q(j+1),c,c,k);
  }
  if(i===3||i===7)return;
  const sign=i%2||i===2||i===4 ? 1 : -1, scale=i%2 ? .61 : 1;
  const q=(u,v,d=.016)=>p(sign*scale*(u-.507+.421*v),6.87+scale*v,d);
  // Body, reflected belly, tail and two narrow flippers.
  const xs=[-1,-.61,.23,.73,1];
  const colours=[0x1c5167,0x0f6481,0x1d8fab,0x82c4c7];
  const spans=[[0,.055],[.36,.126],[.96,.353],[1.63,.498],[2.12,.529],[2.5,.453],[2.75,.238],[2.81,.066]];
  for(let j=1;j<spans.length;j++){
    const [a,l]=spans[j-1],[b,r]=spans[j];
    for(let m=1;m<xs.length;m++){
      const u=xs[m-1],v=xs[m];
      face(q(u*l,a),q(u*r,b),q(v*r,b),q(v*l,a),colours[m-1]);
    }
  }
  const eye=q(.024,2.44,.025);
  face(q(-.034,2.414,.025),q(.06,2.384,.025),eye,eye,slate);
  for(const s of [-1,1]){
    face(q(0,0),q(.52*s,.17),q(.313*s,-.146),q(0,-.237),teal);
    const c=q(.731*s,.74,.023);
    face(q(s*.283,1.85,.023),q(s*.628,1.48,.023),c,c,blue);
    const a=q(s*.36,1.15,.023);
    face(q(s*.283,1.85,.023),c,a,a,teal);
  }
}
function shaft(kit){
  const {block,solid,face}=kit;
  lathe(kit,8,[[deck,1.62],[crown,1.07,white]]);
  solid(ring(1.62),deck,crown);
  const radius=y=>1.62-.55*(y-deck)/(crown-deck);
  for(let i=0;i<8;i++){
    const a=i*PI/4,u=cos(a),v=sin(a);
    const p=(s,y,d=.012)=>{
      const r=radius(y),w=s*(r+d)*Math.tan(PI/8);
      return [(r+d)*v+w*u,y,-(r+d)*u+w*v];
    };
    waves(kit,p,i);
    if(!i)continue;
    if(i%2===0){
      const c=i===4 ? 11.52 : 4.61,d=radius(c);
      const q=(j,r,t)=>[v*(d+t)+r*u*cos(j*PI/8),c+r*sin(j*PI/8),-u*(d+t)+r*v*cos(j*PI/8)];
      for(let j=0;j<16;j++){
        face(q(j,.14,-.03),q(j+1,.14,-.03),q(j+1,.14,.083),q(j,.14,.083),concrete);
        face(q(j,.14,.083),q(j+1,.14,.083),q(j+1,.11,.083),q(j,.11,.083),white);
        const centre=q(0,0,.052);
        face(q(j,.11,.083),q(j+1,.11,.083),centre,centre,seam);
      }
    }
  }
  const f=F(0,-1.62);
  block(f,-.48,.48,-.071,.157,deck,deck+2.05,cream);
  block(f,-.413,.413,-.083,-.071,deck,deck+1.99,seam);
  block(f,-.39,.39,-.089,-.083,deck,deck+1.966,0xced6d2);
  block(f,-.582,.582,-.318,.183,deck+2.05,deck+2.14,white);
  for(let j=0;j<7;j++)
    block(f,-.28,.28,-.102,-.089,deck+.19+.043*j,deck+.211+.043*j,shade);
  block(f,.273,.345,-.157,-.088,deck+.903,deck+1.056,seam);
  block(f,.14,.31,-.183,-.157,deck+.988,deck+1.02,brass);
  for(const y of [deck+.256,deck+1.69])
    block(f,-.423,-.353,-.119,-.066,y,y+.102,steel);
  block(f,-.258,.258,-.113,-.089,deck+1.523,deck+1.707,steel);
  block(f,-.229,.229,-.12,-.113,deck+1.542,deck+1.687,0x345363);
}

function lamp(kit){
  const {face,solid}=kit;
  lathe(kit,8,[[13.08,1.078],[13.08,1.145,concrete],[crown,1.145,cream]]);
  lathe(kit,24,[[crown,1.06],[crown,1.924,concrete],[13.29,1.981,white],
    [13.38,1.981,concrete],[13.45,1.958,white],[13.8,1.958,cream],[13.856,2.031,white],
    [13.951,2.031,cream],[13.98,1.998,white],[13.98,.915,concrete],[14.168,.915,slate]]);
  // Alternating relief under the upper gallery lip.
  const rim=ring(1.914,24),belt=ring(1.965,24);
  for(let i=0;i<24;i++){
    const p=(s,h)=>P(mix(belt[i],belt[(i+1)%24],s),h);
    for(let j=0;j<3;j++){
      const h=13.467+j*.112;
      face(p(.06,h),p(.06,h+.035),p(.5,h+.086),p(.5,h+.052),white);
      face(p(.5,h+.052),p(.5,h+.086),p(.94,h+.035),p(.94,h),shade);
    }
  }
  for(let i=0;i<24;i++){
    const a=rim[i],b=rim[(i+1)%24];
    if(i%2===0)post(kit,a,13.98,14.539,.022,seam);
    line(kit,a,b,14.204,14.204,.015,.023,steel);
    line(kit,a,b,14.487,14.487,.024,.047,seam);
  }
  for(const [j,h,r] of [[4,15.16,.033],[19,16.61,.027]]){
    post(kit,rim[j],13.98,h,r,slate);
    post(kit,rim[j],h,h+.21,r*.5,brass);
    for(const y of [14.17,14.51])post(kit,rim[j],y,y+.05,r*1.54,steelLight);
  }
  const panes=ring(.857,16);
  const skyGlass=[0x407790,0x305263,0x3e6373,0x254152],seaGlass=[0x202f3c,0x294b5c,0x376075,0x385965];
  for(let i=0;i<16;i++){
    const a=panes[i],b=panes[(i+1)%16],q=(t,y,d=1)=>{
      const [x,z]=mix(a,b,t);
      return [x*d,y,z*d];
    };
    for(const [k,low,high] of [[seaGlass,14.168,14.47],[skyGlass,14.47,14.837]]){
      face(q(0,low),q(0,high),q(1,high),q(1,low),k[i%4]);
      face(q(0,low,1.012),q(0,low+.052,1.012),q(1,low+.052,1.012),q(1,low,1.012),slate);
    }
    face(q(.274,14.805,1.009),q(.584,14.805,1.009),q(.873,14.522,1.009),q(.563,14.522,1.009),0x588396);
    post(kit,a,14.168,14.835,.029,steelLight);
  }
  lathe(kit,20,[[14.828,.837],[14.828,.992,slate],[14.896,.992,teal],
    [15.09,.887,0x126079],[15.243,.672,0x0c7289],[15.318,.37,0x207e90],
    [15.34,.224,teal],[15.46,.224,slate],[15.46,.303,teal],
    [15.568,.303,0x10687e],[15.695,.221,0x117e8f],[15.752,.084,blue]],true);
  post(kit,[0,0],15.752,16,.023,slate);
  solid(ring(2.012,16),crown,14.5);
  solid(ring(.98,12),14.5,15.75);
}

export function build({THREE,x,z,height}){
  const heights=samples({x,z}).map(([u,v])=>height(u,v));
  const datum=max(...heights)+.135,kit=model(THREE,0,0);
  foundation(kit,min(...heights)-datum-.21);
  balcony(kit);
  stairs(kit);
  shaft(kit);
  lamp(kit);
  const result=kit.finish();
  result.mesh.position.set(x,datum,z);
  result.datum=datum;
  for(const b of result.solids){
    b.x0+=x;b.x1+=x;b.z0+=z;b.z1+=z;b.top+=datum;b.bottom+=datum;
    for(const p of b.pts){p[0]+=x;p[1]+=z;}
  }
  return result;
}
