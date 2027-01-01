// The passage runs from the open pens to the meadow. Keep a clear
// path in the other direction as well, under the four roof ties.
import {both} from './north-sepho-roofs.js';
import {span,aisle} from './north-sepho-plans.js';
import {wood,brick,straw,feed} from './north-sepho-paint.js';
import {rod} from './north-moorings.js';

const russet=0x983d31,pine=0x714d36,steel=0x82765e;
function barrier(k,block,x,z,w,n,inside=false){
  const h=inside?.872:1.191,tint=inside?steel:russet;
  for(const d of [.291,h*.639,h])k.box(x,d,z,w+.061,.054,.062,tint);
  for(let j=0;j<=n;j++){
    const u=x+w*(j/n-.5);
    k.box(u,h*.481,z,.079,h*1.143,.079,tint);
    k.box(u,-.018,z,.149,.326,.167,0x918878);
  }
  block(x,-.166,z,w+.078,.116,h+.24);
}

// Steel half gates swing away from the central track. A block below
// the front rails never crosses the gap between the two jambs.
export function* pens(k,block,q){
  const v=-q.depth/2+.172,mid=q.i===1;
  for(const d of both){
    const w=mid?span-1.921:span;
    barrier(k,block,d*(span-w/2),v,w,6);
    if(mid){
      const u=1.984*d;
      for(let i=0;i<=4;i++){
        const z=v+i*2.19;
        k.box(u,.521,z,.104,1.387,.104,russet);
        k.box(u,.024,z,.178,.281,.178,0xa39682);
      }
      for(const h of [.319,.765,1.114])k.box(u,h,v+4.38,.06,.06,8.811,russet);
      block(u,-.227,v+4.37,.129,8.8,1.451);
      rod(k,[u,.312,v],[u,1.126,v+2.18],.033,russet);
    }
    yield;
  }
}

function trough(k,block,x,z){
  const woodwork=0xb9956e;
  for(const s of both){
    k.box(x+s*1.939,.28,z,.096,.657,.631,pine);
    k.box(x,.387,z+s*.309,3.964,.388,.093,woodwork,wood);
    for(const d of both)k.box(x+s*1.689,.168,z+d*.233,.109,.487,.104,pine);
    k.box(x,.59,z+s*.297,3.946,.056,.122,0xf0c897);
  }
  const p=(s,h,d)=>[x+s*1.91,h,z+d*.285];
  k.face(p(-1,.532,-1),p(1,.532,-1),p(1,.535,1),p(-1,.535,1),0xffedc8,feed);
  for(let i=0;i<10;i++){
    const u=x-1.631+.355*i;
    k.face([u-.24,.474,z-.168],[u+.212,.474,z-.143],
      [u+.221,.57+.084*Math.sin(i),z+.163],[u-.19,.679,z+.088],0xf0d29a,feed);
  }
  block(x,-.135,z,4.056,.694,.821);
}

export function* interior(k,block){
  k.box(0,-.187,aisle,23.92,.449,8.869,0x98896d);
  for(let j=0;j<8;j++)for(const s of both){
    const x=(j-4)*2.969,z=aisle+s*4.389,y=.052;
    k.face([x,y,aisle],[x+2.97,y,aisle],[x+2.97,y,z],[x,y,z],0xb5a495,brick);
  }
  for(const s of both)for(const d of both){
    const x=s*7.168,z=aisle+d*1.704;
    barrier(k,block,x,z,8.645,6,true);
    trough(k,block,x,d*1.24+aisle);
    for(let j=0;j<5;j++){
      const u=s*(3.168+j*1.987),v=z+d*.967;
      k.box(u,.136,v,1.916,.178,1.82,0xa1845a,straw);
      k.face([u-.94,.237,v-.893],[u+.94,.237,v-.893],
        [u+.94,.237,v+.893],[u-.94,.237,v+.893],0xcea564,straw);
    }
    block(x,-.084,z+1.015*d,8.586,2.198,.449);
    yield;
  }
  for(const u of [-10.992,-7.087,-3.21,3.21,7.087,10.992]){
    k.box(u,2.956,aisle,.177,.199,8.224,pine);
    k.box(u,4.016,aisle,.114,2.03,.114,pine);
    for(const d of both){
      const z=aisle+3.825*d;
      k.box(u,1.61,z,.145,3.173,.16,pine);
      rod(k,[u,3.038,z],[u,4.765,aisle],.083,pine);
      rod(k,[u,2.27,z],[u,2.936,z-1.102*d],.064,pine);
    }
    yield;
  }
  k.box(0,3.134,aisle,23.951,.127,.135,pine);
  for(const u of [-8,0,8]){
    k.box(u,2.976,aisle,.018,.335,.018,steel);
    k.barrel(u,aisle,[[2.692,.058,0xf8e6b6],[2.754,.104,0x77807c],
      [2.775,.218,0x697c7f],[2.882,.049]],8);
  }
}
