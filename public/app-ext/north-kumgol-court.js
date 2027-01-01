import {gravel} from './north-kumgol-paint.js';
import {flight} from './north-kumgol-stairs.js';

// A flared footway links the corner, the grocer and the sixth lane.
export function* court(k,q,read){
  const a=flight(q,read),z0=a.z+a.end+2.37;
  function level(u,v){
    const edge=39.41-Math.min(0,Math.max(-1,v+12))*.36+Math.max(0,v+7.11)*.982;
    const r=Math.max(0,Math.min(1,(u-edge-.751)/2.27,(-v-5.214)/1.27));
    return read(u,v)+.257-r*.22;
  }
  const areas=[[39.77,47.86,z0,-12.04],[39.41,47.86,-12.04,-5.56],
    [40.13,47.86,-5.56,-4.726]];
  k.place(0,0,0,0);
  for(const [l,r,b,f] of areas){
    const n=11,m=Math.ceil((f-b)/.522);
    function pt(i,j){
      const x=l+(r-l)*i/n,z=b+(f-b)*j/m;
      return [x,level(x,z),z];
    }
    for(let j=0;j<m;j++){
      for(let i=0;i<n;i++){
        const c=i===0||i===n-1?0xbaada1:(i+j)%3?0xd4ccba:0xc9c1b1;
        k.face(pt(i,j+1),pt(i+1,j+1),pt(i+1,j),pt(i,j),c,gravel);
      }
    }
    for(const j of [0,m]){
      for(let i=0;i<n;i++){
        const p=pt(i,j),e=pt(i+1,j);
        k.face(p,e,[e[0],e[1]-.33,e[2]],[p[0],p[1]-.33,p[2]],0xb7ac9d);
      }
    }
    yield;
  }
  return (u,v)=>{
    for(const [l,r,b,f]of areas){
      if(v>=b&&v<=f&&u>=l&&u<=r)return level(u,v);
    }
  };
}
