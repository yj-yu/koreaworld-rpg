// Sample the actual Seoul terrain, streams and lakes, independently of
// the worker's bank correction and collision data.
import fs from 'node:fs';
import {quadH} from '../../src/chunk-decode.js';
import {buildTerrainTileMesh,triHitY} from '../../src/streamer.js';
import {setHanRiverData} from '../../src/hanriver.js';

const {min,max,floor}=Math;
const read=f=>fs.readFileSync(new URL('../../public/'+f,import.meta.url));

// Lakes use full grid triangles. Streams may choose either diagonal and
// split a cell into four triangles through an extra centre vertex.
export function waterSampler({pos,idx},tx,tz) {
  const first=new Int32Array(10000).fill(-1),next=new Int32Array(idx.length/3);
  for(let t=0;t<idx.length;t+=3) {
    const a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3;
    const i=floor((min(pos[a],pos[b],pos[c])-tx*1000)/10);
    const j=floor((min(pos[a+2],pos[b+2],pos[c+2])-tz*1000)/10);
    const key=i+j*100;
    next[t/3]=first[key];
    first[key]=t;
  }
  return (i,j,x,z)=>{
    let h=-Infinity;
    for(let t=first[i+j*100];t>=0;t=next[t/3]) {
      const y=triHitY(pos,idx[t]*3,idx[t+1]*3,idx[t+2]*3,x,z);
      if(y>h)h=y;
    }
    return h;
  };
}

export async function displayedGround(keys,edgeLevels=null) {
  const mesh=new Map();
  setHanRiverData(JSON.parse(read('data/han-river.json')));
  for(const key of keys) {
    const [a,b]=key.split(',').map(Number);
    const {pos,idx,lake}=await buildTerrainTileMesh(read('chunks/height_'+a+'_'+b+'.bin'),true,true,edgeLevels);
    // A surveyed patch replaces 25 coarse cells with 2500 small quads.
    // Their triangle offsets no longer correspond to coarse cell numbers.
    if(idx.length>60000){
      mesh.set(a*65536+b,{land:waterSampler({pos,idx},a,b),water:lake&&waterSampler(lake,a,b)});
      continue;
    }
    const y=new Float32Array(10201),flip=new Uint8Array(10000);
    for(let i=0;i<10201;i++)y[i]=pos[3*i+1];
    for(let i=0;i<10000;i++) {
      const v=idx[i*6+2],w=idx[i*6+5],id=i%100+floor(i/100)*101;
      flip[i]=v?+(v===id+102):w?+(idx[i*6+3]===id):2;
    }
    const water=lake && waterSampler(lake,a,b);
    mesh.set(a*65536+b,{y,flip,water})
  }
  return (x,z)=>{
    const a=floor(x/1000),b=floor(z/1000),t=mesh.get(a*65536+b);
    if(!t)return -Infinity;
    const X=(x-a*1000)/10,Z=(z-b*1000)/10,i=min(99,floor(X)),j=min(99,floor(Z));
    if(t.land)return max(t.land(i,j,x,z),t.water?.(i,j,x,z)??-Infinity);
    const idx=i+j*101,flip=t.flip[i+100*j],y=t.y;
    const h=flip===2?-Infinity:quadH(y[idx],y[idx+1],y[idx+101],y[idx+102],X-i,Z-j,flip);
    return t.water ? max(h,t.water(i,j,x,z)) : h;
  };
}
