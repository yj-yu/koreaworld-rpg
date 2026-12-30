import standard from './north-fronts.js';
import {mason} from './north-rajin-masonry.js';
import {bank,mapped,lip,high,deck,end,half,stairs} from './north-jangja-berth.js';
import {shell} from './north-jangja-shell.js';

export default Object.assign(draw,standard);

function draw(...args){
  if(!mapped(args[0]))return standard(...args);
  const m=mason(bank,args),{face,block}=m;
  shell(m);
  // Support the existing rail on top and the landing below, also
  // visible from the other bank before the steps and tables load.
  block(0,-2.01,33.67,99.32,2.065,12.263,0x92857e);
  block(7.68,-11.26,64.737,78.236,3.418,4.4,0x625f5c);
  for(const [l,r]of [[-49.66,stairs[0]-half],[stairs[0]+half,stairs[1]-half],
    [stairs[1]+half,49.66]]){
    const a=[l,high-.084,lip],b=[r,high-.084,lip];
    const c=[r,deck-.121,end],d=[l,deck-.121,end];
    face([d,c,b,a],0x847974);
    for(const [p,q]of [[a,d],[c,b]]){
      const x=p[0];
      face([p,q,[x,-11,q[2]],[x,-11,p[2]]],0x66635e);
    }
  }
  return true;
}
