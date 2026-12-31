// Only fade the skater passing the camera. A long view from either
// end of the bank should still show the other five crossing the line.
export function passage(mesh,crew){
  const {skinIndex,color}=mesh.geometry.attributes;
  let v=0;
  for(const m of crew){
    while(v<skinIndex.count&&skinIndex.getX(v)<m.start)v++;
    m.from=v;
    while(v<skinIndex.count&&skinIndex.getX(v)<m.end)v++;
    m.to=v;
    m.alpha=65535;
  }
  return (x,z)=>{
    let changed=false;
    for(const m of crew){
      const p=m.group.position;
      const r=(x-p.x)**2+(z-p.z)**2;
      const next=r>1?65535:Math.max(0,Math.round(65535*(r-.2025)/.7975));
      if(next===m.alpha)continue;
      m.alpha=next;
      for(let j=4*m.from+3;j<4*m.to;j+=4)color.array[j]=next;
      color.addUpdateRange(4*m.from,4*(m.to-m.from));
      changed=true;
    }
    if(changed){
      // A player can walk past without ever looking back at the track.
      if(color.updateRanges.length>24){
        color.clearUpdateRanges();
        color.addUpdateRange(0,color.array.length);
      }
      color.needsUpdate=true;
    }
  };
}
