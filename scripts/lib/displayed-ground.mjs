// Sample the actual Seoul terrain, streams and lakes, independently of
// the worker's bank correction and collision data.
import fs from 'node:fs';
import {quadH} from '../../src/chunk-decode.js';
import {buildTerrainTileMesh} from '../../src/streamer.js';
import {setHanRiverData} from '../../src/hanriver.js';

const {min,max,floor}=Math;
const read=f=>fs.readFileSync(new URL('../../public/'+f,import.meta.url));

export async function displayedGround(keys,edgeLevels=null) {
  const mesh=new Map();
  setHanRiverData(JSON.parse(read('data/han-river.json')));
  for(const key of keys) {
    const [a,b]=key.split(',').map(Number);
    const {pos,idx,lake}=await buildTerrainTileMesh(read('chunks/height_'+a+'_'+b+'.bin'),true,true,edgeLevels);
    const y=new Float32Array(10201),flip=new Uint8Array(10000);
    for(let i=0;i<10201;i++)y[i]=pos[3*i+1];
    for(let i=0;i<10000;i++) {
      const v=idx[i*6+2],w=idx[i*6+5],id=i%100+floor(i/100)*101;
      flip[i]=v?+(v===id+102):w?+(idx[i*6+3]===id):2;
    }
    // Stream edges can have multiple heights at one grid point. Keep
    // both triangles of each rendered cell separate.
    let water;
    if(lake) {
      const p=lake.pos,tri=lake.idx;
      water=new Float32Array(60000).fill(-Infinity);
      const corners=new Int32Array(4);
      for(let i=0;i<tri.length;i+=3){
        const A=tri[i]*3,B=tri[i+1]*3,C=tri[i+2]*3;
        const x=Math.min(p[A],p[B],p[C]),z=Math.min(p[A+2],p[B+2],p[C+2]);
        const key=((x-a*1000)+(z-b*1000)*100)/10;
        corners.fill(-1);
        for(let q of [A,B,C])corners[(p[q]-x+2*(p[q+2]-z))/10]=q;
        const start=corners[0]<0?1:0;
        for(let l=0;l<3;l++) {
          const w=key*6+start*3+l;water[w]=Math.max(water[w],p[corners[start+l]+1]);
        }
      }
    }
    mesh.set(a*65536+b,{y,flip,water})
  }
  return (x,z)=>{
    const a=floor(x/1000),b=floor(z/1000),t=mesh.get(a*65536+b);
    if(!t)return -Infinity;
    const X=(x-a*1000)/10,Z=(z-b*1000)/10,i=min(99,floor(X)),j=min(99,floor(Z));
    const idx=i+j*101,flip=t.flip[i+100*j],y=t.y;
    let h=flip===2?-Infinity:quadH(y[idx],y[idx+1],y[idx+101],y[idx+102],X-i,Z-j,flip);
    const w=t.water;
    if(w){
       const x=X-i,z=Z-j,q=(i+100*j)*6;
       if(x+z<=1+1e-7&&w[q]>-Infinity)h=max(h,w[q]*(1-x-z)+w[q+1]*x+w[q+2]*z);
       if(x+z>=1-1e-7&&w[q+3]>-Infinity)h=max(h,w[q+3]*(1-z)+w[q+4]*(1-x)+w[q+5]*(x+z-1));
    }
    return h;
  };
}
