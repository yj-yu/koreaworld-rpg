// Optional, local only. Keep the web placement workers in charge of
// sidewalk fit, campus offsets, low-spec fallback and tile retirement.
// Only the two fixed, unscaled batches have counterparts in the art pack.
export function installStreet() {
  const g=globalThis.__game;
  if (!g?.scene?.isScene) return false;
  const old=new WeakMap();
  function read(mesh,model,ox,oz) {
    const m=mesh.instanceMatrix;
    if (mesh.count>(model===1?160:64) || !m || m.itemSize!==16 ||
        !Number.isInteger(mesh.count) || mesh.count<1 || mesh.count>m.count) return [];
    const previous=old.get(mesh);
    if (previous?.matrix===m && m.version===previous.version && previous.count===mesh.count &&
        previous.ox===ox && previous.oz===oz) return previous.rows;
    const a=m.array,rows=[];
    // The game fills the campus batch in order, before a possible
    // overflow to the standard post. Only use the matching source head.
    const lamps=model===2 ? g.streetlights?.lamps?.filter(p=>p.tee) : null;
    for (let j=0;j<mesh.count*16;j+=16) {
      const c=a[j],s=a[j+8];
      // Follow Three's column-major rotation about +Y. Never reinterpret
      // a tilted, collapsed or mirrored sign as an upright rigid fixture.
      if (!(Math.abs(c*c+s*s-1)<.00001 && Math.abs(c-a[j+10])<.00001 &&
            Math.abs(s+a[j+2])<.00001 && a[j+5]===1 && a[j+15]===1 &&
            [1,3,4,6,7,9,11].every(k=>a[j+k]===0))) continue;
      const x=a[j+12]-ox,z=a[j+14]-oz,y=a[j+13];
      if (!(Math.abs(x)<5000 && Math.abs(y)<4000 && Math.abs(z)<5000)) continue;
      const lamp=lamps?.[j/16];
      const gain=lamp && Math.fround(lamp.x)===a[j+12] && Math.fround(lamp.z)===a[j+14] ? lamp.dim||1 : 1;
      rows.push([model,-z*100,x*100,y*100,c,s,gain]);
    }
    old.set(mesh,{matrix:m,version:m.version,count:mesh.count,ox,oz,rows});
    return rows;
  }
  globalThis.__koopStreet=(ox,oz)=>{
    const rows=[];
    if (!g.scene.visible) return rows;
    let seen=0;
    for (const m of g.scene.children){
      if (!m.isInstancedMesh || !m.visible || !m.material?.visible || !m.count) continue;
      const model=m.name==='bus-stops'?1:m.name==='streetlights-tee'?2:0;
      if (!model || (seen&model) || !m.matrixWorld.elements.every((x,i)=>x===(i%5?0:1))) continue;
      seen|=model;
      rows.push(...read(m,model,ox,oz));
      if (seen===3) break;
    }
    return rows;
  };
  return true;
}
