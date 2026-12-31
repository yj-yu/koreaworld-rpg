import {cover} from './north-songo-tiles.js';

const rim=0xeee4c8,smoke=0x515349,iron=0x584e43;
const shades=[0x487366,0x73624c,0x526e74];
const sides=[-1,1];

// A shallow frame round two leaves. Project the boards onto the
// shutter face, then raise the hasp and lintel in front.
function doors(m,u,z,h,d,i,floor){
  const at=(x,y,off=.218)=>[u+d*x,y,d*(z+off)];
  const strap=(x,y,a,b,width,col,off)=>{
    const s=width*.5;
    m.face([at(x,y-s,off),at(a,b-s,off),at(a,b+s,off),at(x,y+s,off)],col,true);
  };
  const w=3.176,c=shades[i],k=h-.872;
  m.block(u,floor-.19,d*z,w+.544,.243,.763,0x9a9382);
  m.block(u,floor,d*z,w,k-floor,.31,c);
  m.block(u,k,d*z,w+.629,.264,.818,rim);
  m.block(u,k+.234,d*z,w+.806,.113,.997,0x5f6258,true);
  for(const s of sides){
    const x=w*.5*s;
    m.block(u+x,floor,d*z,.158,k-floor,.437,rim);
    strap(s<0?x+.082:.033,k-.363,s<0?-.033:x-.082,floor+.229,.099,smoke,.226);
    m.block(u+s*.223,1.187,d*(z+.229),.091,.29,.091,iron,true);
    for(const height of [floor+.214,k-.261]){
      strap(s<0?x:.012,height,s<0?-.012:x,height,.114,smoke,.249);
      strap(s<0?x:x-.336,height,s<0?x+.336:x,height,.129,iron,.277);
    }
  }
  for(let j=-4;j<=4;j++){
    const x=j*.328;
    m.face([at(x-.029,floor+.026,.176),at(x+.029,floor+.026,.176),
      at(x+.029,k,.176),at(x-.029,k,.176)],j===0?iron:0x465647,true);
  }
}

function slot(m,u,z,y,d,i){
  const w=i===2?1.317:1.842;
  m.pane(u,y,d*(z+.084),w,.902,0x344745,d,0);
  m.block(u,y-.118,d*z,w+.215,.129,.434,rim,true);
  const p=(x,h)=>[u+d*x,y+h,d*(z+.137)];
  for(const side of [-1,0,1]){
    const a=side*w*.5;
    m.face([p(a-.055,0),p(a+.055,0),p(a+.055,.919),p(a-.055,.919)],rim,true);
  }
  for(const h of [.244,.822]){
    const r=w*.5+.11;
    m.face([p(-r,h),p(r,h),p(r,h+.088),p(-r,h+.088)],rim,true);
  }
}

export function storehouse(m,w,d,i,wing,side){
  const h=wing?3.468:[4.27,3.65,4.033][i],a=d/2;
  m.block(0,-1.921,0,w,h+1.902,d,[0xe5d8b9,0xc7c8b1,0xe1d9bc][i]);
  m.block(0,-1.906,0,w+.14,2.286,d+.121,0x948671);
  const roof=cover(m,w,d,h,i,wing);
  if(wing){
    slot(m,0,a,1.903,-1,i);
    m.pane(Math.sign(side)*(w/2+.088),1.479,-.189,1.24,1.39,0x405653,0,-Math.sign(side));
    m.hit(0,0,w+.137,d+.124,roof);
    return;
  }
  const n=[6,4,7][i],step=w/n;
  for(let j=0;j<n;j++){
    const u=(j+.5)*step-w*.5,s=i===2?-1:1;
    const floor=[[-.29,.133,.139,.09,-.165,-.64],[-.095,.012,-.032,-.11],
      [-.29,-.207,.044,.065,-.26,-.42,-.657]][i][j];
    doors(m,u,a,h,s,i,floor);
    for(const b of sides)slot(m,u+step*.319*b,a,h-1.533,s,i);
    if(i||j>0&&j<n-1)slot(m,u,a,h-1.411,-s,i);
    if(j>0){
      const x=u-step*.5;
      m.block(x,-1.159,s*a,.36,h+1.183,.416,0xd8cdb6);
      m.block(x,-1.157,s*(a+.241),.117,h+1.084,.13,smoke,true);
    }
  }
  for(const b of sides){
    m.pane(b*(w/2+.085),h-1.356,0,2.226,.787,0x3d4a4e,0,-b);
    m.block(b*w/2,h-1.439,0,.453,.106,2.394,rim,true);
  }
  m.hit(0,0,w+.143,d+.121,roof);
}
