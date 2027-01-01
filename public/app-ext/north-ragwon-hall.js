import {door,view,setts,glow} from './north-ragwon-paint.js';
import {drum} from './north-ragwon-drum.js';

const white=0xecebe8,silver=0xb4b6b3,frame=0x454850;
function facade(k,block){
  const v=10.169;
  for(let j=0;j<10;j++){
    const a=-10.18+j*2.036;
    for(let i=0;i<3;i++){
      const h=.182+2.53*i;
      k.front(a+1.018,h+1.264,v,2.051,2.549,i===2?0x7390a3:0x647384,view);
    }
    k.box(a,3.946,v,.081,7.642,.193,frame);
  }
  block(0,-.182,v-.12,20.332,.312,8);
  for(const y of [2.711,5.25])k.box(0,y,v+.052,20.295,.11,.134,frame);
  k.box(0,1.591,10.527,7.716,3.02,.807,0x505465);
  k.box(0,3.382,11.728,8.013,.523,3.46,0x43557a);
  k.box(0,3.673,11.728,8.079,.092,3.613,silver);
  block(0,-.151,10.541,7.71,.791,3.501);
  for(const s of [-1,1]){
    for(const x of [3.331,8.966]){
      const z=x<4?13.24:10.81;
      k.barrel(s*x,z,[[-.35,.274,silver],[.481,.28,white],[7.853,.212]],10);
      block(s*x,-.125,z,.498,.498,8.121);
    }
    k.front(s*1.063,1.651,10.967,2.039,2.659,white,door);
    k.front(s*2.927,1.694,10.974,1.462,2.473,0xa4b3ce,view);
    k.box(s*1.518,3.107,12.085,.794,.043,.29,white,glow);
  }
  k.box(0,.005,11.574,6.18,.595,2.942,0xddd9ce,setts);
  k.box(0,-.017,13.217,6.183,.427,.362,white);
}

export function* rotunda(k,land,course,blockers){
  const x=-58,z=-34,y=land(x,z),angle=-90;
  const block=blockers({x,z,y,angle});
  k.place(x,y,z,angle);
  yield* drum(k,block);
  facade(k,block);
  course.slab(x+11.574,z,2.942,6.18,y+.3025);
  course.slab(x+13.217,z,.362,6.183,y+.1965);
  k.place(0,0,0,0);
  yield;
  const p=(u,v)=>{
    const a=u??-32.761-.285*(v+34);
    return [a,land(a,v)+(a>=-40?.132:.086),v];
  };
  const line=[-47.94,-45.24,-43.02,-40,-38.52,-37.06,-35.81,null];
  for(let i=1;i<line.length;i++){
    for(let j=0;j<9;j++){
      const a=-44+j*2,b=a+2;
      const q=[p(line[i-1],a),p(line[i],a),p(line[i],b),p(line[i-1],b)];
      k.face(...q,0xe2dece,setts);
      course.top(...q);
    }
    if(i%2===0)yield;
  }
}
