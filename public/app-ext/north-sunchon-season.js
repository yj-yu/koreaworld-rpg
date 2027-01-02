// Winter hides the vines. At night or in rain, leave the lines bare.
export function foliage(g,first,winter,clothes,dry,site){
  const {color}=g.attributes,start=first*3;
  const summer=color.array.slice(start,3*clothes);
  let last;
  return (read,light)=>{
    const k=(typeof read==='function'?read(Date.now(),site.lat,site.y):read)?.k||'summer';
    const hour=globalThis.__game?.clockH?.()??light??12;
    const weather=globalThis.__game?.weather?.mode;
    const out=hour>=8&&hour<17.5&&(!weather||weather==='clear'||weather==='cloudy');
    g.setDrawRange(0,k==='bare'?winter:out?g.index.count:dry);
    if(k==='bare'||k===last)return;
    const t=k==='autumn'?[1.833,.731,.45]:k==='spring'?[1.175,1.182,.789]:[1,1,1];
    for(let i=0;i<summer.length;i++)color.array[start+i]=Math.min(255,Math.round(summer[i]*t[i%3]));
    color.clearUpdateRanges();color.addUpdateRange(start,summer.length);
    color.needsUpdate=true;last=k;
  };
}
