import {beds} from './north-onjong-concrete.js';
import {sides} from './north-onjong-plots.js';
const {sin,cos,PI}=Math;
const colors=[0xef6977,0xffecaa,0xef8e48,0xffc58f,0xeb6872];
function plant(k,x,y,v,i){
  const r=.094+.036*sin(17*i),h=.561+.171*cos(i*3.791);
  const u=x+.081*sin(i);
  const front=v+.111*cos(i);
  k.face([x-.011,y-.021,v],[x+.012,y-.021,v],[u+.01,y+h,front],[u-.008,y+h,front],0x708030);
  for(const d of sides){
    k.face([x,y+.09,v],[x+d*.177,y+.38,v+.044],[x+d*.228,y+.497,v+.155],
      [x+.127*d,y+.213,v+.107],d<0?0x96a34d:0x668338,null,.72);
    const center=[u,y+h,front];
    function petal(j,a){
      const th=j*PI*.4;
      return [u+a*r*cos(th),y+h+a*r*sin(th),front+d*.047*a+.066*a*r*sin(th)];
    }
    for(let j=0;j<5;j++){
      const tint=colors[i%colors.length];
      k.face(center,petal(j,1),petal(j+.46,1.191),petal(j+1,.823),tint,null,.838);
    }
  }
}

export function* garden(k,rows,origin){
  let index=0;
  for(const [i,left,z,n]of beds){
    const {level}=rows[i].place(origin);
    for(let j=0;j<n*3;j++){
      const x=left+.252+j*.612+.084*cos(14*j);
      const v=z+.413+.104*sin(i+j);
      plant(k,x,level(x,v),v,index++);
    }
    yield;
  }
}
