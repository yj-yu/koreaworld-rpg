import {rod} from './north-moorings.js';
const brass=0xb38b55,rubber=0x302f2e,alloy=0xa9ada5;
const {cos,sin,PI}=Math;
function* loop(k,s){
  // Carry the hose from the back of the head in a long U to the
  // handle. The curved steel spout seats in a dark recessed cup.
  const p=(x,h,z)=>[s*x,h,z];
  const end=p(.461,1.68,-.011);
  let old=end;
  const next=(a,w=.027,c=rubber)=>{rod(k,old,a,w,c);old=a;};
  next(p(.586,1.68,-.011),.047,brass);
  for(let i=1;i<=8;i++){
    const a=i*PI/16;
    next(p(.586+.384*sin(a),1.68-.462*(1-cos(a)),-.016-.131*sin(a)));
  }
  yield;
  next(p(.922,.413,-.122));
  for(let i=1;i<=16;i++){
    const a=PI*i/16;
    next(p(.738+.184*cos(a),.413-.256*sin(a),-.122+.302*i/16));
    if(i%8===0)yield;
  }
  next(p(.642,1.015,.153));
  next(p(.668,1.103,.153),.047,brass);
  for(let i=0;i<4;i++)next(p(.668+.004*i,1.14+i*.026,.153),i%2?.046:.039,rubber);
  next(p(.757,1.462,.153),.039,0x277660);
  next(p(.617,1.594,.153),.058,0x256252);
  next(p(.551,1.607,.135),.041,alloy);
  next(p(.469,1.622,.091),.032,alloy);
  old=p(.677,1.181,.153);
  next(p(.566,1.237,.153),.016);
  next(p(.602,1.431,.153),.016);
  next(p(.744,1.492,.153),.021);
  old=p(.699,1.498,.153);next(p(.65,1.288,.153),.014,alloy);
  yield;
}
export function* hoses(k){
  for(const s of [-1,1]){
    k.box(s*.463,1.569,.078,.053,.304,.196,0x343738);
    yield* loop(k,s);
  }
}
