// Local u runs along the cart track. The rows of narrow roofs sit
// on the dry yards. Between them, each inlet feeds two sets of pans.
import {random,wet,dry,mud,cartway} from './north-hwado-paint.js';

const {abs,max,min}=Math;
const edges=[-175,-146,-110,-83,-55,-29,-1.43,1.43,29,55,83,110,139,169];
const steps=[4.81,19.79,34.66,49.6,64.42];
const brown=0xc7b39f,loam=0xb89c80;
const brines=[0xbbc4c1,0x98abad,0xc3bfaf,0xbdb8ab,0xc7cbd0,0xa1afb3,0xbdc0b8];
const margin=0x9e8f80,earth=0xc4af9b;
const gravel=0xf1dec5;
const sides=[-1,1];
const cut=x=>abs(x)<2?.811:.409;
const rim=(x,d,h)=>h*(1-max(0,min(1,(abs(x)-d)/.226)));

// The road is higher at its south edge. End this apron under the
// near lip, keeping the two travel lanes on their original profile.
const edge=z=>203.5-.04138*z;
const onRamp=(u,v)=>{
  const t=max(0,min(1,(u-175.14)/(edge(v)-175.14)));
  return .133+t*(.547+.0124*v)+.373*t*(1-t)*(t-.369);
};
function approach(k){
  const q=(a,v)=>{
    const u=a===4?edge(v)+.093:175.14+7.069*a;
    return [u,onRamp(u,v),v];
  };
  for(let n=0;n<4;n++){
    for(let j=0;j<4;j++){
      const v=(j-2)*2.198,b=v+2.198;
      const a=q(n,v),d=q(n+1,v),e=q(n+1,b),f=q(n,b);
      k.face(f,e,d,a,gravel,cartway,.957);
    }
    for(const m of sides){
      const v=m*4.396,[x,y]=q(n,v),[u,h]=q(n+1,v);
      k.face([x,0,v+.384*m],[u,0,v+.384*m],[u,h,v],[x,y,v],earth,mud);
      for(const a of [1.887,2.153]){
        const t=a*m,[l,w]=q(n,t),[r,z]=q(n+1,t);
        k.face([l,w+.011,t+.07],[r,z+.011,t+.07],
          [r,z+.011,t-.07],[l,w+.011,t-.07],t>0?0xbdac8b:0xb7a587,mud);
      }
    }
  }
}

export function bed(u,v){
  const z=abs(v);
  if(u>=175&&z<4.4&&u<edge(v)+.108)return onRamp(u,v);
  if(u< -175.6||u>175||z>125.5)return;
  if(z<4.4)return .133;
  if(abs(u+5.85)<=6.71&&abs(v+87)<=18.7)return .104;
  if(u>169.63||z>65.14)return .049;
  let h=.037;
  for(const x of edges){
    if(abs(u-x)>1.043)continue;
    h=max(h,.037+rim(u-x,cut(x),.128));
  }
  if(abs(u)>.575)for(const a of steps){
    if(abs(z-a)>.67)continue;
    h=max(h,.037+rim(z-a,.438,.105));
  }
  return h;
}

function patch(k,l,r,b,f,h,tone,print,shade=.82){
  if(f<b)[b,f]=[f,b];
  k.face([l,h,f],[r,h,f],[r,h,b],[l,h,b],tone,print,shade);
}

export function* beds(k){
  // Separate the two kerbs of the central way. The road at its
  // east end sits beyond this grade, on its original relief.
  for(let i=-9;i<=8;i++){
    const l=i*19.46,r=l+19.46;
    patch(k,l,r,-4.396,4.396,.133,gravel,cartway,.96);
    for(const n of sides){
      k.face([l,.035,n*4.715],[r,.035,n*4.715],
        [r,.133,n*4.394],[l,.133,n*4.394],earth,mud);
      for(const a of [1.877,2.143]){
        const t=a===1.877?0xc7ad90:0xd3b598;
        patch(k,l,r,n*a-.087,n*a+.087,.14,t,cartway,.96);
      }
    }
  }
  approach(k);
  yield;
  const r=random(120273594);
  for(const n of sides){
    for(let i=1;i<edges.length;i++){
      const l=edges[i-1],h=edges[i];
      if(l<0&&h>0){
        for(let a=4.492;a<63;a+=15)
          patch(k,l,h,n*a,n*(a+15),.037,0x8e9b9a,wet);
        continue;
      }
      for(let j=0;j<steps.length-1;j++){
        const b=steps[j],f=steps[j+1];
        const tone=brines[Math.trunc(r()*brines.length)];
        patch(k,l,h,n*b,n*f,.037,tone,r()<.316?dry:wet,.697+.263*r());
      }
      for(let j=0;j<steps.length;j++){
        const z=steps[j]*n;
        patch(k,l,h,z-.44,z+.44,.142,brown,mud);
        for(const a of sides)
          k.face([l,.015,z+a*.689],[h,.015,z+a*.689],[h,.142,z+a*.439],[l,.142,z+a*.439],loam,mud);
      }
    }
    yield;
    for(const x of edges){
      const radius=cut(x);
      for(let j=0;j<4;j++){
        const b=n*(steps[j]-(j?0:.51)),f=n*(steps[j+1]+(j===3?.595:0));
        // One piece per bay keeps the mud and salt print legible.
        const a=x-radius,h=x+radius;
        const p=min(b,f),q=max(b,f);
        k.face([a,.165,p],[a,.165,q],[h,.165,q],[h,.165,p],earth,mud);
        for(const s of sides){
          const i=x+s*radius,o=i+s*.262;
          k.face([o,.01,b],[o,.01,f],[i,.165,f],[i,.165,b],margin,mud);
        }
      }
    }
    yield;
    for(let j=0;j<11;j++){
      const a=-175+j*31.8;
      for(let i=0;i<3;i++){
        const b=64.553+i*20.149;
        patch(k,a,a+31.8,n*b,n*(b+20.149),.049,i===1?brown:earth,cartway,.927);
      }
    }
  }
}
