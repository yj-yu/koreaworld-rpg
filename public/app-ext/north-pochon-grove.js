import {source} from './north-kimchaek-kit.js';
import {cluster} from './north-pochon-print.js';

const {sin,cos,PI}=Math;
const bark=0x4b3e33;
function bough(k,p,q,r1,r2){
  const n=r1>.15?7:4;
  function ring([x,y,z],r,i){
    const t=2*PI*i/n;
    return [x+r*cos(t),y,z+r*sin(t)];
  }
  for(let i=0;i<n;i++)k.face(ring(p,r1,i),ring(q,r2,i),ring(q,r2,i+1),ring(p,r1,i+1),
    i%3===1?0x655849:bark,null,.856);
}


const planting=[
  [-23.527,13.26,1.102],[-2.04,26.72,1.13],[15.46,12.4,1.17],
  [21.55,17.56,1.04],[17.91,28.33,.973],
  [-7.14,-12.659,1.29],[9.482,-13.471,1.14]
];

export function* grove(k,block,ground){
  const next=source(39358),clusters=[];
  for(const [x,z,r] of planting){
    const y=ground(x,z);
    block(x,z,.47*r,.442*r,y+3.4*r);
    const a=[x,y-.22,z],b=[x+.114,y+1.92*r,z-.066],c=[x-.082,y+3.16*r,z+.028];
    bough(k,a,b,.295*r,.179*r);
    bough(k,b,c,.18*r,.169*r);
    for(let j=0;j<5;j++){
      const angle=2*PI*j/5+.4*next(),len=.943+.826*next();
      const u=x+Math.cos(angle)*len*r,v=z+Math.sin(angle)*len*r;
      const d=[u,c[1]+r*(1.206+1.211*next()),v];
      bough(k,c,d,.101*r,.059*r);
      for(let i=-1;i<2;i++){
        const t=angle+1.22*i;
        const point=[u+r*cos(t),d[1]+r*(1.37+1.08*next()),v+r*sin(t)];
        bough(k,d,point,.052*r,.024*r);
        clusters.push([point,r*(1.7+.992*next()),next()]);
      }
    }
    yield;
  }
  return function* leaves(){
    let n=0;
    for(const [[x,y,z],r,seed] of clusters){
      for(let i=0;i<3;i++){
        const t=i*PI/3+seed*2.74;
        const u=cos(t)*r,v=sin(t)*r;
        const a=i===2?r*.256:r*.822,b=i===2?r*.83:r*.135;
        k.face([x-u+b*sin(t),y-a,z-v-b*cos(t)],[x+u+b*sin(t),y-a,z+v-b*cos(t)],
          [x+u-b*sin(t),y+a,z+v+b*cos(t)],[x-u-b*sin(t),y+a,z-v+b*cos(t)],
          seed<.27?0x648c42:seed<.65?0x839b50:0x588455,cluster,.628);
      }
      if(++n%21===0)yield;
    }
  };
}
