// Four maize sheets by six. The same diagonal supports the loose ears,
// the surface of each sheet and the player's feet.
import {bed} from './north-kaesong-kernels.js';

const {cos,min,floor}=Math;
const stepX=1.536,stepZ=1.696,left=1.081,back=-3.332,cols=4,rows=6;
export const patch={u:left,v:back,w:cols*stepX,d:rows*stepZ};

export function stack(k,ground){
  const corners=[];
  for(let j=0;j<=rows;j++){
    const line=[];
    for(let i=0;i<=cols;i++){
      const u=left+stepX*i,v=back+stepZ*j;
      const h=(i===0||j===0||i===cols||j===rows)?.042:.089+.016*cos(i*14+j*3.1);
      line.push([u,ground(u,v)+h,v]);
    }
    corners.push(line);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=corners[j+1][i],b=corners[j+1][i+1],c=corners[j][i+1],d=corners[j][i];
    k.face(a,b,c,d,0xfff8df,bed);
    const skirt=(p,q)=>k.face(q,p,[p[0],p[1]-.116,p[2]],[q[0],q[1]-.116,q[2]],0xbf7826);
    if(!i)skirt(d,a);if(!j)skirt(c,d);
    if(i===cols-1)skirt(b,c);if(j===rows-1)skirt(a,b);
  }
  return function height(u,v){
    const a=(u-left)/stepX,b=(v-back)/stepZ;
    if(a<0||a>cols||b<0||b>rows)return;
    const i=min(cols-1,floor(a)),j=min(rows-1,floor(b)),x=a-i,z=b-j;
    const c=corners[j],d=corners[j+1];
    return x+z<1?(1-x-z)*c[i][1]+x*c[i+1][1]+z*d[i][1]
      :(x+z-1)*d[i+1][1]+(1-z)*c[i+1][1]+(1-x)*d[i][1];
  };
}
