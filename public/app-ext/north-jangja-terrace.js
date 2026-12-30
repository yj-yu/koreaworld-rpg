import {bands,turn,edge,apron,quay,lower,threshold} from './north-jangja-stone.js';
import {high,lip,deck,bridges,end,side} from './north-jangja-berth.js';
import {rock,board,flagstone} from './north-jangja-paint.js';
import {lamps} from './north-jangja-rail.js';

const zinc=0xc1c2b4,tan=0xdab985,steel=0x3b5051,grey=0x676162;
function aprons(k){
  for(const s of side){
    const l=s>0?49.62:-edge,r=s>0?edge:-49.62;
    k.box((l+r)*.5,high-.982,(apron+turn)*.5,r-l,1.918,turn-apron,grey,rock);
    bands(k,l,r,high,apron,4.57,flagstone,0xd5c9bc,turn-apron);
  }
  for(let j=0;j<4;j++){
    const d=(lip-apron)/4;
    bands(k,-49.62,49.62,high,apron+j*d,5.057,flagstone,j%3?0xe4dacf:0xd6c7ba,d);
  }
  for(const v of [apron+.263,turn,lip-.51])
    k.box(0,high+.003,v,99.24,.012,.204,0x9b8980);
  for(const x of [-43,-15,14,45])
    k.box(x,high+.006,30.213,.52,.026,1.263,0x786d68,rock);
}
function link(k,block,x){
  const v=threshold,w=quay-.14,d=v-w,z=(v+w)*.5;
  k.box(x,deck-.103,z,2.632,.167,d,grey);
  bands(k,x-1.316,x+1.316,deck,w,3,board,tan,d);
  for(const s of side){
    const a=x+s*1.259;
    for(const y of [.444,.981])k.box(a,deck+y,z,.064,.065,d,zinc);
    for(const b of [w+.045,z,v-.066])k.box(a,deck+.491,b,.069,1.051,.063,steel);
    block(a,deck-.26,z,.115,d,1.328);
    k.box(x+s*1.148,deck+.009,z,.092,.022,d,0xeece79);
  }
}

export function* terrace(k,block){
  aprons(k);yield;
  for(const x of [-44.6,-12.58,17.81,46.45])lamps(k,block,x,lip-1.05,high,-1);
  yield;
  const [a,b]=lower;
  bands(k,a,b,deck,end,4.84,flagstone,0xcec0ad,quay-end);
  for(const x of [-29.03,-16.474,-1.451,13.756,31,44.663]){
    lamps(k,block,x,end+.662,deck,1);
    k.box(x,deck-.917,quay+.057,.693,2.004,.308,grey,rock);
  }
  for(const x of bridges)link(k,block,x);
}
