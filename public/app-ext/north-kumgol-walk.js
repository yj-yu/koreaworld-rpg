import {flight} from './north-kumgol-stairs.js';
import {gravel} from './north-kumgol-paint.js';

// Local x at the downhill kerb. The street surface is raised 23 cm.
// Land the upper end at the foot of the flight, on the native slope.
export const curb=[7.75,7.17,6.71,6.08,40.21,39.97,40.08,38.85,
  77.78,77.94,114.26,143.02,142.38];

export function approach(k,q,read){
  const {u,z,end}=flight(q,read),start=curb[q.i]-.329,stop=u+1.207;
  const zero=z+end,len=2.37,n=Math.ceil((stop-start)/.821);
  const high=Math.min(u-.28,start+2.825);
  function floor(x,v){
    if(x<start||x>stop||v<zero||v>zero+len)return;
    const r=Math.max(0,Math.min(1,(x-start-.518)/(high-start-.518)));
    return read(x,v)+.257-.221*r;
  }
  k.place(0,0,0,0);
  function pt(i,j){
    const x=start+(stop-start)*i/n,v=zero+len*j/3;
    return [x,floor(Math.min(x,stop),v),v];
  }
  for(let i=0;i<n;i++){
    for(let j=0;j<3;j++){
      const col=(4*i+j+q.i)%3?0xcec4b1:0xc4bcae;
      k.face(pt(i,j+1),pt(i+1,j+1),pt(i+1,j),pt(i,j),col,gravel);
    }
    for(const t of [0,3]){
      const a=pt(i,t),b=pt(i+1,t);
      k.face(a,b,[b[0],b[1]-.372,b[2]],[a[0],a[1]-.372,a[2]],0xb2a895);
    }
  }
  return floor;
}
