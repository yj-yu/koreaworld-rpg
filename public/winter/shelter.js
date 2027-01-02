export function shelter(c){
  const cache=new Map(),coll=c.g.streamer.collider;
  c.sheltered=(x,y,z)=>{
    // Check before the cache: the player can cross a portal within one cell.
    if(c.g.tunnels?.coveredAt?.(x,y,z))return true;
    const key=Math.floor(x)+','+Math.round(y)+','+Math.floor(z);
    const a=cache.get(key);
    if(a&&a.until>c.time)return a.roof;
    const h=coll.roadCeilAt?.(x,z,y+1.1,y+26);
    const roof=(Number.isFinite(h)&&h>y+.7) || c.g.heightAt?.(x,z)>y+2 ||
      coll.roofAt?.(x,z,Infinity)>y+1.4;
    if(cache.size>=512)cache.delete(cache.keys().next().value);
    cache.set(key,{roof,until:c.time+.8});return roof;
  };
  return {dispose:()=>cache.clear()};
}
