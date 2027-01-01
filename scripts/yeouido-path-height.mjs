import {WORKER_TABLES} from '../src/worker-tables.js';
import {decodeTerrainOverview,ROOF_PALETTE} from '../src/chunk-format.js';
import {heightAt} from './bake-props.mjs';

export async function createPathSampler(buffer,man){
  const round = x => Math.round(x*1000)/1000;
  let last;
  globalThis.self={location:{href:new URL('../src/chunk-worker.js',import.meta.url).href},postMessage:m=>last=m};
  await import('../src/chunk-worker.js');
  await self.onmessage({data:{type:'init',grid:man.grid,overview:decodeTerrainOverview(buffer('terrain_overview.bin')),roofPalette:ROOF_PALETTE,tables:WORKER_TABLES}});

  return async function ribbonHeight(tz) {
    const key='-9_'+tz;
    await self.onmessage({data:{type:'build',id:1,key,lod:'near',buffer:buffer('c_'+key+'.bin'),demBuf:buffer('height_-5_'+Math.floor(tz/2)+'.bin')}});
    if(last.type!=='built')throw Error('Cannot sample paths in '+key);
    const {pos,col,idx}=last.road,red=(tz===7?.75:.59)**2.2,tri=[];
    for(let j=0;j<idx.length;j+=3){
      if(Math.abs(col[idx[j]*3]-red)>1e-5)continue;
      tri.push([...idx.slice(j,j+3)].map(i=>pos.subarray(i*3,i*3+3)));
    }
    return (x,z)=>{
      for(const [[a,b,c],[d,e,f],[g,h,k]] of tri){
        const det=(f-k)*(a-g)+(g-d)*(c-k);
        if(Math.abs(det)<1e-8)continue;
        const u=((f-k)*(x-g)+(g-d)*(z-k))/det,v=((k-c)*(x-g)+(a-g)*(z-k))/det;
        if(u>=-.001&&v>=-.001&&u+v<=1.001)return round(b*u+e*v+h*(1-u-v));
      }
      return round(heightAt(x,z)+.08);
    };
  };
}
