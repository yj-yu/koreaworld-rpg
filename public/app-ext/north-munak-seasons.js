import {stalk,reed} from './north-munak-swatch.js';
import {green,gold} from './north-munak-leaves.js';

const scale=65535/512;
function palette(uv,index,start,end,base,ripe){
  const first=index[start]*2,last=index[end]*2;
  const dx=Math.round(scale*(ripe[0]-base[0]));
  const from=Math.floor(scale*base[0])-1,to=Math.ceil(scale*(base[0]+base[2]))+1;
  return autumn=>{
    // Keep the peppers and the leaves at the base of the stalks green.
    for(let i=first;i<last;i+=2){
      const n=uv.array[i]-(autumn?0:dx);
      if(n>=from&&n<=to)uv.array[i]=n+(autumn?dx:0);
    }
    uv.addUpdateRange(first,last-first);
  };
}
export function season(mesh,bare,tips,cut,greens){
  const g=mesh.geometry,uv=g.attributes.uv,index=g.index.array;
  const crowns=palette(uv,index,bare,tips,green,gold);
  const field=palette(uv,index,greens,cut,stalk,reed);
  let old=false;
  return (winter,phase,dry)=>{
    const autumn=phase==='autumn';
    g.setDrawRange(0,winter?bare:phase==='spring'?greens:dry?g.index.count:cut);
    if(winter||old===autumn)return;
    uv.clearUpdateRanges();crowns(autumn);field(autumn);
    uv.needsUpdate=true;old=autumn;
  };
}
