// Project the trim onto the window slots in the three worker boxes.
import {bays,roofs,door,sides} from './north-insam-bays.js';
import {stones} from './north-insam-paint.js';

const brown=0x7c4930,red=0x984833,dark=0x432c26,cream=0xe1be88;
export function* casements(k,at){
  for(const [u,y,v,w,h,a,b]of bays()){
    const big=Math.abs(u+14.479)<.009;
    at(u,v,Math.atan2(b,a)*180/Math.PI);
    for(const d of sides){
      k.box(.5*w*d,y+h*.5,.022,.117,h+.197,.099,brown);
      k.box(0,y+(1+d)*h*.5,.032,w+.163,.128,.147,d>0?dark:red);
    }
    const n=big?8:6;
    for(let j=1;j<n;j++){
      const x=w*(j/n-.5),wide=j===n*.5;
      k.front(x,y+h*.5,.048,wide?.071:.028,h,wide?red:0xa27850);
    }
    for(const r of [.177,.74,.842]){
      k.front(0,y+h*r,.047,w,.038,cream);
    }
    if(big){
      for(const d of sides){
        const x=d*w*.235;
        k.box(x,y+.329,.075,w*.472,.669,.067,red);
        k.front(x,y+.348,.113,w*.353,.422,brown);
        k.box(d*.087,y+.931,.096,.044,.212,.096,cream);
      }
    }
    yield;
  }
}

export function* base(k,at){
  for(const q of roofs){
    for(let i=0;i<4;i++){
      const w=i%2?q.d:q.w,n=Math.ceil(2*w/1.423);
      const x=i%2?q.x-(i-2)*(q.w+.019):q.x;
      const z=i%2?q.z:q.z-(i-1)*(q.d+.019);
      at(x,z,-90*i);
      for(let j=0;j<n;j++){
        k.front((2*(j+.5)/n-1)*w,-.436,.003,2*w/n,1.189,0xe9e3d6,stones);
      }
      k.box(0,q.h-.427,.093,w*2+.125,.149,.166,brown);
      if(q!==door||i!==3)k.box(0,.147,.055,w*2+.036,.138,.116,0x938373);
      for(const d of sides){
        k.box((w-.083)*d,(q.h-.073)*.5,.049,.211,q.h-.282,.198,brown);
      }
      yield;
    }
  }
}
