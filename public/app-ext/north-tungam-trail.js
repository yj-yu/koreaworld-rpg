import {trail,seam} from './north-tungam-paint.js';
import {divide,lane,trailX,forkX} from './north-tungam-rows.js';

// The field lanes meet the mapped road from one side. Keep the
// road and its own collision samples intact between the two ends.
export const routes=[
  [true,trailX,-82,-2.09,.951],
  [true,forkX,-82,-2.113,.832],
  [false,lane,-78,56,1.318],
  [false,divide,-81,54,.734]
];
function strip(read,[along,line,lo,hi,half],j){
  const uv=(s,t)=>along?[line(s)+t,s]:[s,line(s)+t];
  function at(s,t){
    return read(...uv(s,t))+.067-.008*Math.abs(t)+j*.012;
  }
  function floor(u,v){
    const s=along?v:u;
    if(s<lo||s>hi)return;
    const t=(along?u:v)-line(s);
    if(Math.abs(t)<half+.024)return at(s,t);
  }
  function* path(k){
    const n=Math.ceil((hi-lo)/1.47);
    for(let i=0;i<n;i++){
      const edge=(step,t)=>{
        const a=lo+(hi-lo)*(i+step)/n;
        const b=t*(half+.053*Math.sin(a*1.043)+.027*Math.sin(a*3.383));
        const [x,z]=uv(a,b);
        return [x,at(a,b),z];
      };
      function band(a,b,art){
        const t=[0xe3ceb2,0xe1ccb1,0xdec9ab,0xe7d2b4];
        const col=j===2?t[(i*7+(i%3))%4]:0xd1bb9f;
        const p=[edge(0,a),edge(1,a),edge(1,b),edge(0,b)];
        if(along===(a>b))k.face(p[1],p[0],p[3],p[2],col,art,.982);
        else k.face(...p,col,art,.982);
      }
      band(-.826,.826,trail);
      for(const side of [-1,1])band(.826*side,side,seam);
      if(i%18===0)yield;
    }
  }
  return {floor,path};
}
export function lanes(read){
  const strips=routes.map((a,i)=>strip(read,a,i));
  function cross(u,v){
    for(let i=strips.length-1;i>=0;i--){
      const y=strips[i].floor(u,v);
      if(y!=null)return y;
    }
  }
  function* make(k){
    for(const s of strips)yield* s.path(k);
  }
  return {make,cross};
}
