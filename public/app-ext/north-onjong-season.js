// Keep the plants when it rains, take the washing inside.
// Ask the shared tree calendar on arrival and on a new Korean day.
export function seasons(site){
  let day,source,kind;
  return (read,hour,mesh,winter,rain)=>{
    const now=Date.now(),today=Math.floor((now+32400000)/86400000);
    if(today!==day||source!==read){
      day=today;source=read;
      kind=typeof read==='function'?read(now,site.lat,site.y)?.k:read?.k;
    }
    const w=globalThis.__game?.weather?.mode;
    const dry=w!=='storm'&&w!=='rain'&&w!=='snow';
    const leafy=kind!=='bare',out=leafy&&dry,h=hour??globalThis.__game?.clockH?.()??12;
    mesh.material.emissiveIntensity=h>=18||h<6?.817:0;
    const g=mesh.geometry;
    const n=leafy?(dry&&h>=7&&h<18?g.index.count:rain):winter;
    if(g.drawRange.count!==n)g.setDrawRange(0,n);
    return out;
  };
}
