import {soil} from './north-insam-paint.js';

// Raised earth beds drain into the narrow furrows beside the poles.
export function earth(k,read,block,{v,lo,hi}){
  const n=Math.ceil((hi-lo)/3.77);
  let prev;
  for(let i=0;i<=n;i++){
    const x=lo+(hi-lo)*i/n;
    const at=(d,h)=>[x,read(x,v+d)+h,v+d];
    const p=[at(-.766,-.076),at(-.515,.258),at(.515,.258),at(.766,-.076)];
    if(i===0||i===n)k.face(p[0],p[1],p[2],p[3],0xbda884,soil);
    if(i){
      k.face(prev[0],p[0],p[1],prev[1],0xa18d6d,soil,.68);
      k.face(prev[2],p[2],p[1],prev[1],0xe3d4b1,soil);
      k.face(p[3],prev[3],prev[2],p[2],0xcaa774,soil,.67);
    }
    prev=p;
  }
  const m=Math.ceil((hi-lo)/8.64);
  for(let i=0;i<m;i++){
    const a=lo+(hi-lo)*i/m,b=lo+(hi-lo)*(i+1)/m;
    const y=read(a,v),t=read(b,v);
    block((a+b)*.5,Math.min(y,t)-.046,v,b-a+.046,1.993,2.186+Math.abs(t-y));
  }
}
