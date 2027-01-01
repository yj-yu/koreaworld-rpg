import {axis,line,west,east,radius} from './north-onsong-circuit.js';
import {shaft} from './north-pegae-tube.js';

const blue=0x2257a6,red=0xc44337,white=0xf4f3dc;
function fence(k,x,z,n,step,col,block){
  let y=k.floor(x,z);
  for(let i=0;i<=n;i++){
    const b=z+i*step,h=k.floor(x,b);
    shaft(k,[x,h+.287,b],[x,h+.891,b],.063,white);
    k.box(x,h+.155,b,.133,.282,.132,blue);
    k.box(x,h+.906,b,.128,.071,.125,col);
    if(i){
      for(const v of [.401,.776])shaft(k,[x,y+v,b-step],[x,h+v,b],.044,col);
      for(const u of [-.26,0,.26]){
        shaft(k,[x,y+.401,b-step*(.5+u)],[x,h+.776,b-step*(.5+u)],.027,white);
      }
    }
    y=h;
  }
  block(x,z+n*step/2,.079,n*step/2+.063,.926);
}

export function grounds(k,block){
  for(const s of [-1,1]){
    const x=axis+s*3.043;
    fence(k,x,-35.134,3,1.5,red,block);
    fence(k,x,-26.629,5,1.716,blue,block);
    for(let j=0;j<10;j++){
      const v=-33.915+2.6*j;
      const w=2.05+.24*Math.sin(j*.462);
      k.rect(x+s*1.012,v,w,2.601,.023,j%3===0?0x92914e:0x919450);
      k.rect(x-s*.227,v,.587,2.576,.028,0xc8bfaa);
    }
  }
  const z=line+radius,grass=0x8e994d;
  k.rect((west+east)/2,z,east-west,6.398,.018,grass);
  k.ring(west,z,.024,3.199,.029,grass,Math.PI/2,3*Math.PI/2,14);
  k.ring(east,z,.024,3.199,.029,grass,-Math.PI/2,Math.PI/2,14);
}
