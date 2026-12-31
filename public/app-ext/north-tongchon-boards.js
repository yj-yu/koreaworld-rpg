import {boards} from './north-tongchon-print.js';
import {rod} from './north-moorings.js';

function board(k,floor,block,u,v,angle,w,i){
  const h=floor(u,v),steel=0x534842,edge=0x562b28;
  k.place(u,h,v,angle);
  k.box(0,1.539,0,w,.989,.127,edge);
  k.front(0,1.539,.071,w-.089,.886,0xffffff,boards[i]);
  for(const y of [1.027,2.053])k.box(0,y,0,w+.092,.072,.158,0x764331);
  const n=i?4:3;
  for(let j=0;j<n;j++){
    const x=w*(j/(n-1)-.5)*.889;
    k.box(x,.831,-.085,.102,2.282,.104,steel);
    k.box(x,.037,-.17,.161,.144,.519,steel);
    rod(k,[x,.039,-.375],[x,1.424,-.153],.046,steel);
    if(j)rod(k,[x,.071,-.093],[x-w*.881/(n-1),1.075,-.101],.026,steel);
  }
  const a=angle*Math.PI/180;
  block(u+.132*Math.sin(a),h,v-.132*Math.cos(a),w,.563,2.092,angle);
}
export function boardsAtEnds(k,floor,block){
  board(k,floor,block,-9.291,-20.41,90.63,6.426,0);
  board(k,floor,block,9.43,9.581,-1.6,7.657,1);
  k.place(0,0,0,0);
}
