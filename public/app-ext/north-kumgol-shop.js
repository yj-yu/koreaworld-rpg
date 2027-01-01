import {sides,plaster,snow} from './north-kumgol-blocks.js';
import {counters} from './north-kumgol-counter.js';
import {pavement} from './north-kumgol-pavement.js';
import {door} from './north-kumgol-glass.js';
import {brick,shop,metal} from './north-kumgol-paint.js';

const x=54.6,z=-8.422;
const tile=0xb1634e,band=0x356263;

export function canopy(k,q,frost){
  k.place(x,q.y+.298,z,0);
  const r=frost?.046:0;
  for(let i=0;i<6;i++){
    const a=i*2.09-6.27,b=a+2.09;
    k.face([a,2.439+r,1.162],[b,2.439+r,1.162],
      [b,2.83+r,-.161],[a,2.83+r,-.161],frost?snow:i%2?plaster:band,frost?null:metal);
    if(!frost)k.box((a+b)*.5,2.348,1.116,b-a,.182,.091,i%2?plaster:band);
  }
}
export function* grocer(k,q,read,block){
  const y=q.y+.298;
  const stairs=pavement(k,read,x,y,z,block);
  k.place(x,y,z,0);
  k.box(0,-.932,-1.753,12.23,1.882,3.49,tile,brick);
  k.box(0,.039,-1.78,12.292,.118,3.606,plaster);
  k.box(0,1.21,-2.744,12.23,2.429,2.206,0x735d4f);
  k.box(0,1.369,-.827,2.973,2.602,1.69,tile,brick);
  k.front(0,1.192,.028,1.869,2.192,plaster);
  k.front(0,1.17,.062,1.754,2.127,0xffffff,door);
  for(const d of sides){
    k.box(d*5.896,1.293,-.83,.439,2.571,1.778,tile,brick);
    k.box(d*3.57,.312,-.829,4.212,.48,1.727,tile,brick);
    k.box(d*3.57,.559,-.806,4.3,.095,1.848,plaster);
    k.box(d*1.47,1.317,0,.141,2.469,.211,plaster);
  }
  yield* counters(k);
  k.box(0,2.722,-1.615,12.31,.722,3.499,tile,brick);
  k.box(0,3.079,-1.617,12.483,.118,3.729,plaster);
  k.box(0,3.314,.48,3.916,.977,.117,band);
  k.front(0,3.328,.554,3.835,.911,0xffffff,shop);
  for(const d of sides){
    k.box(d*1.335,3.012,.298,.091,.55,.275,0x5e493f);
    k.box(d*5.91,2.53,.63,.071,.059,.902,0x584938);
    k.box(d*5.91,2.163,1.052,.056,.743,.056,band);
  }
  canopy(k,q,false);
  block(x,y-2,z-1.66,12.24,3.389,5.21);
  return stairs;
}
