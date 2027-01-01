import {sides} from './north-kumgol-blocks.js';
import {stone,gravel} from './north-kumgol-paint.js';

// Short level runs, higher on the uphill side of each garden.
export function bed(k,read,block,x,z,w,length,across,trees,count,n){
  const yaw=across?0:90;
  const point=p=>across?[x+p,z]:[x,z+p];
  const step=length/count;
  k.place(x,0,z,yaw);
  for(let j=0;j<count;j++){
    const u=(j+.5-count*.5)*step;
    const [a,b]=point(u),h=read(a,b)+.54;
    const base=h-1.072;
    k.box(u,base+.49,0,step,.98,w,0xc7b9a1,stone);
    k.box(u,h-.093,0,step+.001,.073,w,0x88745b,gravel);
    for(const d of sides){
      k.box(u,h-.058,d*w*.455,step,.116,.138,0xecdccb);
    }
    if(j===0||j+1===count){
      const t=u+(j===0?-1:1)*(step*.5-.063);
      k.box(t,h-.062,0,.13,.121,w,0xe3daca);
    }
    if(trees)trees.push([a,h-.061,b,1.83+.947*Math.abs(Math.sin(n+13*j)),n+j]);
  }
  const low=read(...point(-length/2))-.49;
  block(x,low,z,length,w,read(...point(length/2))-low+.82,yaw);
}
