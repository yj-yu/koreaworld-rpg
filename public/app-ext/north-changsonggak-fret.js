import {rod} from './north-moorings.js';

const cream=0xe5d9c3,brown=0xad9d8a,pale=0xf6f1df;
function brackets(k,x,z,y,w,count){
  k.box(x,y-.275,z-.288,w,.153,.422,cream);
  k.box(x,y-.416,z-.31,w,.077,.359,brown);
  for(let i=0;i<count;i++){
    const u=x-w*.5+(i+.5)*w/count;
    const e=Math.pow(Math.abs(2*(i+.5)/count-1),5);
    const top=y+e*.279;
    rod(k,[u,top-.075,z+.24],[u,y-.178,z-.864],.059,i%4?cream:pale);
    if(i%2===0){
      k.box(u,y-.297,z-.366,.105,.212,.636,pale);
      k.box(u,y-.383,z-.518,.133,.124,.503,cream);
    }
  }
}

export function eaves(k){
  brackets(k,-.102,10.136,5.164,21.648,67);
  for(const s of [-1,1]){
    const x=s>0?17.58:-17.051;
    brackets(k,x,12.752,5.433,13.265,42);
  }
}
