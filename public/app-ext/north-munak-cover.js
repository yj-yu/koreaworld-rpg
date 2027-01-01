import {rod} from './north-moorings.js';
import {lime} from './north-munak-swatch.js';

const {sin,cos,PI}=Math;
const hemp=0x7f6b4e;
// A folded sheet lying over the western end of the maize. The upper
// folds turn in towards the rope at the two tie points.
export function cover(k){
  const x=-7.81,v=3.789;
  const rings=[];
  for(let i=0;i<=10;i++){
    const a=(i-5)*.224;
    const tie=i===2||i===8;
    const scale=i===0||i===10?.531:tie?.774:1;
    const ring=[];
    for(let j=0;j<14;j++){
      const t=2*PI*j/14;
      const r=scale*(1+.187*cos(j*2.932+i*.931));
      ring.push([x+a+.03*sin(t+i),
        3.483+.272*r*sin(t)+.051*cos(a*3),v+.518*r*cos(t)]);
    }
    rings.push(ring);
  }
  for(let i=0;i<=10;i++){
    const here=rings[i],prev=rings[i-1];
    for(let j=0;j<14;j++){
      const b=(j+1)%14;
      if(i){
        k.face(prev[j],here[j],here[b],null,0xc9bfab,lime,.893);
        k.face(here[b],prev[b],prev[j],null,0xbdb7a7,lime);
      }
      if(i===0||i===10)k.face(here[j],here[b],
        [x+(i-5)*.232,3.441,v],null,0xafa894,lime);
      if(i===2||i===8)rod(k,here[j],here[b],.012,hemp);
    }
  }
}
