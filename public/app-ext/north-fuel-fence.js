import {rod} from './north-moorings.js';
const green=0x4f806a,dark=0x456d5f,stone=0xbdbdb1;
export function* fence(k,{arch},block){
  if(!arch)return;
  const z=15.177;
  for(const s of [-1,1]){
    const step=2.567;
    for(let i=0;i<=4;i++){
      const x=s*(5.89+i*step);
      k.box(x,.041,z,.212,.501,.203,stone);
      k.box(x,.886,z,.088,1.714,.09,green);
      k.box(x,1.743,z,.128,.059,.122,dark);
      if(i===4)break;
      const a=Math.min(x,x+s*step),span=l=>a+l*step;
      for(let j=0;j<=10;j++){
        const p=span(j/10);
        for(const d of [-1,1]){
          const t=Math.min(d>0?1-j/10:j/10,.4);
          if(t<.01)continue;
          rod(k,[p,.251,z],[p+d*t*step,.251+t*3.39,z],.0075,dark);
          if(t<.399)rod(k,[p,1.607,z],[p+d*t*step,1.607-t*3.39,z],.0075,dark);
        }
        if(j%5===4)yield;
      }
      k.box(span(.5),.014,z,step,.387,.167,stone);
      for(const h of [.24,1.613])k.box(span(.5),h,z,step,.06,.056,green);
      yield;
    }
    block(s*(5.89+2*step),z,step*4+.23,.221,1.782);
  }
}
