import {bank} from './north-rice-plots.js';
import {skirt,shoulder,flood,crest} from './north-rice-tread.js';
import {clay,series} from './north-rice-ink.js';

const {ceil}=Math;
function path(p,i,d,y){
  const a=bank(p,i,d,y),b=bank(p,i+1,d,y);
  return t=>[a[0]+(b[0]-a[0])*t,y,a[2]+(b[2]-a[2])*t];
}

export function* edges(k,p){
  const rand=series(719+p.i);
  for(const [i,e] of p.edges.entries()){
    const sides=[path(p,i,skirt,-.031),path(p,i,shoulder,crest),
      path(p,i,-shoulder,crest),path(p,i,-skirt,flood)];
    const n=ceil(e.w/2.717);
    for(let j=0;j<n;j++){
      const a=j/n,b=(j+1)/n;
      for(let v=0;v<3;v++){
        const l=sides[v],r=sides[v+1];
        k.face(l(a),l(b),r(b),r(a),v===1?0xfff5d7:v?0x908675:0xabb482,clay);
      }
      const [x,y,z]=sides[1]((j+rand())/n);
      for(let l=0;l<4;l++){
        const u=x+(rand()-.5)*.23,v=z+(rand()-.5)*.22;
        const h=y+.05+.183*rand();
        k.face([u-.021,y-.044,v],[u+.029,y-.048,v],
          [u+rand()*.19-.11,h,v+rand()*.18-.09],null,l%2?0x86914c:0x646e39,null,.57);
      }
      if(j%6===0)yield;
    }
  }
}
