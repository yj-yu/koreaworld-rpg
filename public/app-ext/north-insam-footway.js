import {dirt} from './north-insam-paint.js';
import {aisle,stop} from './north-insam-beds.js';

// Reach w36406551 from the field. The narrow southern exit bends
// with the boundary and stops on the shoulder of w138630709.
export const ways=[
  [true,-63,70.54,1.242,()=>aisle],
  [true,-61,60.277,.89,v=>-19.319+.094*Math.sin(v*.177)],
  [false,-27.113,10.118,2.211,u=>4.015+.186*Math.sin(u*.137)+.429/(1+.056*(u-stop)**2)],
  [false,-26.072,33.859,1.176,u=>-33.239+.093*Math.sin(u*.352)]
];
function pavement(read,[along,lo,hi,w,line],j){
  function height(s,t){
    const l=line(s)+t;
    const h=along?read(l,s):read(s,l);
    const lip=j===2?Math.max(0,1-(s-lo)*.41):j===0?Math.max(0,1-(hi-s)*.54):0;
    return h+.041+j*.012+lip*.066;
  }
  function floor(u,v){
    const s=along?v:u;
    if(s<lo||s>hi)return;
    const t=(along?u:v)-line(s);
    if(Math.abs(t)<w+.027)return height(s,t);
  }
  function* walk(k){
    const n=Math.ceil((hi-lo)/1.339);
    for(let i=0;i<n;i++){
      const point=(m,d)=>{
        const s=lo+(hi-lo)*(i+m)/n,t=d*(w+.058*Math.sin(s*2.21)),l=line(s)+t;
        return along?[l,height(s,t),s]:[s,height(s,t),l];
      };
      const cols=[0xaca07e,0xb6a77f,0xb8aa88,0xaa9b76];
      for(const d of [-1,1]){
        const t=along?d:-d;
        const p=t<0?1:0;
        k.face(point(p,0),point(1-p,0),point(1-p,d),point(p,d),cols[j],dirt,.927);
      }
      if(i%24===0)yield;
    }
  }
  return {walk,floor};
}
export function walks(read){
  const lanes=ways.map((way,j)=>pavement(read,way,j));
  function* build(k){for(const p of lanes)yield* p.walk(k);}
  function cross(u,v){
    for(let i=lanes.length-1;i>=0;i--){
      const h=lanes[i].floor(u,v);
      if(h!=null)return h;
    }
  }
  return {build,cross};
}
