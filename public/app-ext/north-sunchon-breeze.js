// A small pendulum swing about each line. Use each point's original
// distance from the line, so the pins stay still and the cloth keeps
// its length. Only the tail of the packed position buffer is dirty.
export function wind(mesh,first,weights,site){
  const g=mesh.geometry,p=g.attributes.position;
  const base=p.array.slice(first*3);
  const sy=32767/mesh.scale.y,sz=32767/mesh.scale.z;
  const w=Float32Array.from(weights);
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const span=weights.length/10;
  let last=-Infinity,rest=true;
  return (now,pos)=>{
    const far=!pos||Math.hypot(site.x-pos.x,site.z-43-pos.z)>72;
    const frozen=far||still?.matches;
    if(frozen?rest:!rest&&now>=last&&now-last<47)return;
    if(frozen)p.array.set(base,3*first);
    else for(let j=0;j<10;j++){
      const t=now*.001+j*.357;
      const a=.151*Math.sin(t*1.637)+.085*Math.sin(t*3.327-.57*j);
      const y=(1-Math.cos(a))*sy,z=Math.sin(a)*sz;
      for(let i=span*j;i<span*(j+1);i++){
        const k=i*3,l=(first+i)*3;
        p.array[l+1]=base[k+1]+Math.round(w[i]*y);
        p.array[l+2]=base[k+2]+Math.round(w[i]*z);
      }
    }
    p.clearUpdateRanges();p.addUpdateRange(3*first,base.length);
    p.needsUpdate=true;last=now;rest=!!frozen;
  };
}
