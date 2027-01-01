const {min,max,hypot,round,cos,sin,abs}=Math;

function fades(parts,{color,skinIndex}){
  let from=0;
  for(let i=0;i<parts.length;i++){
    const start=from,limit=parts[i+1]?.index??256;
    while(from<color.count&&skinIndex.getX(from)<limit)from++;
    const stop=from;
    let level=65535;
    parts[i].fade=f=>{
      const k=round(max(0,min(1,f))*65535);
      if(k===level)return;
      for(let u=start;u<stop;u++)color.array[u*4+3]=k;
      if(!color.updateRanges.some(r=>r.start===start*4))
        color.addUpdateRange(start*4,(stop-start)*4);
      color.needsUpdate=true;level=k;
    };
  }
}
export function operate(parts,site,root,mesh){
  fades(parts,mesh.geometry.attributes);
  const a=site.angle*Math.PI/180,c=cos(a),s=sin(a);
  const preference=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let last=-Infinity,frozen,where;
  return (ms,pos,h)=>{
    const mode=globalThis.__game?.weather?.mode;
    if(!pos||h<7||h>=18||mode==='storm'){mesh.visible=false;return;}
    const x=pos.x-site.x,z=pos.z-site.z,u=x*c+z*s,v=z*c-x*s;
    const d=hypot(u,v-5);
    if(d>=83){mesh.visible=false;return;}
    const still=!!preference?.matches,fade=min(1,(83-d)/15);
    if(!mesh.visible||still!==frozen||!still&&(ms<last||ms-last>(d<21?16:d<46?33:72))){
      const t=still?6.321:ms*.001,dist=t*.991;
      where=parts[0].pose(dist);
      for(let j=1;j<3;j++)parts[j].pose(dist,where,still);
      for(let j=3;j<parts.length;j++)parts[j].pose(t);
      root.updateMatrixWorld(true);
      frozen=still;last=ms;
    }
    mesh.visible=true;
    const dx=u-where.x,dz=v-where.z;
    const forward=dx*where.c+dz*where.s;
    const beside=abs(dx*where.s-dz*where.c);
    const along=forward-max(-1.421,min(1.61,forward));
    const near=min(fade,(hypot(along,beside)-.812)*1.966);
    for(let i=0;i<parts.length;i++){
      const p=parts[i],q=p.body.position;
      p.fade(i<3?near:min(fade,(hypot(u-q.x,v-q.z)-.477)*2.151));
    }
  };
}
