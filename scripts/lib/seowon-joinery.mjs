// Dimensions in metres, estimated from the exterior photographs of Dodong
// (Commons Dodong1.jpg and 달성_도동서원_-_중정당.jpg) and Donam Seowon.
// Positive facing is south in local coordinates. The name faces are picked
// up by seowonFinish in surface-highlights.js.
import {addBox, addStrut} from './heritage-park-kit.mjs';

export function tablet(b, y, z, facing, halfWidth=1.18) {
  const board=(w,h,a,d,color)=>{
    const back=z-facing*d,front=z-facing*a;
    addBox(b,-w,w,y-h,y+h,Math.min(front,back),Math.max(front,back),color);
  };
  board(halfWidth,.41,.04,.18,'#805135');
  board(halfWidth-.06,.36,0,.05,'#241e19');
}

// Fitted beam heads over each column, projecting rafters following the
// parabolic eave, visible decking and framed panels below the lattice.
export function hallJoinery(b, xs, z, facing, floor, top, eave, lift, width) {
  const part=(l,r,y0,y1,a,d,color)=>{
    const p=z+facing*a,q=z+facing*d;
    addBox(b,l,r,y0,y1,Math.min(p,q),Math.max(p,q),color);
  };
  for (const x of xs) {
    part(x-.27,x+.27,top-.51,top-.34,-.23,.29,'#523324');
    part(x-.42,x+.42,top-.34,top-.19,-.28,.47,'#795538');
    part(x-.14,x+.14,top-.19,top+.03,-.5,.71,'#5e3827');
  }
  for(let i=-22;i<=22;i++){
    const x=i*width/23;
    const y=eave+lift*(x/width)**2;
    addStrut(b,[x,y+.27,z+facing*.32],[x,y-.1,z+facing*(facing>0?2.34:1.74)],.085,'#865539',0);
  }
  for(let i=1;i<xs.length;i++){
    const l=xs[i-1]+.16,r=xs[i]-.16;
    part(l,r,top-.45,top-.27,-.11,.11,'#68422a');
    const depth=facing>0?1.95:.91;
    for(let j=0;j<6;j++){
      const a=-depth+j*depth/6;
      part(l,r,floor-.01,floor+.019,a,a+depth/6-.012,j%2?'#865837':'#976946');
    }
    const height=facing>0?.92:.08;
    part(l,r,floor+height-.09,floor+height+.03,-depth,-depth+.09,'#563620');
    for(const x of [l,r])part(x-.06,x+.06,floor,top-.42,-depth-.02,-depth+.08,'#65412c');
  }
}
