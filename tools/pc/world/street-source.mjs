// Optional, local only. Keep the web placement workers in charge of
// sidewalk fit, campus offsets, low-spec fallback and tile retirement.
// The optional northern row also has a translated parent and sheared wire spans.
export function installStreet(options=false) {
  const withRow=options===true || !!options?.row,sites=!!options?.sites;
  const g=globalThis.__game;
  if (!g?.scene?.isScene) return false;
  const old=new WeakMap();
  function read(mesh,model,ox,oz) {
    const m=mesh.instanceMatrix;
    if (mesh.count>(model===1?160:model===2?64:60) || !m || m.itemSize!==16 ||
        !Number.isInteger(mesh.count) || mesh.count<1 || mesh.count>m.count) return [];
    const previous=old.get(mesh);
    if (previous?.matrix===m && m.version===previous.version && previous.count===mesh.count &&
        previous.ox===ox && previous.oz===oz) return previous.rows;
    const a=m.array,rows=[];
    // The game fills the campus batch in order, before a possible
    // overflow to the standard post. Only use the matching source head.
    const lamps=model===2 ? g.streetlights?.lamps?.filter(p=>p.tee) : null;
    for (let j=0;j<mesh.count*16;j+=16) {
      const x=a[j+12]-ox,z=a[j+14]-oz,y=a[j+13];
      if (!(Math.abs(x)<5000 && Math.abs(y)<4000 && Math.abs(z)<5000)) continue;
      if (model===8) {
        // The first column includes the rise between attachments.
        // A rotation and scale would tilt the sag away from vertical.
        if (a[j+15]!==1 || [3,4,6,7,9,11].some(k=>a[j+k]!==0)) continue;
        rows.push([-z*100,x*100,y*100,-a[j+2]*100,a[j]*100,a[j+1]*100,
          a[j+5]*100,-a[j+10]*100,a[j+8]*100]);
        continue;
      }
      const c=a[j],s=a[j+8];
      // Follow Three's column-major rotation about +Y. Never reinterpret
      // a tilted, collapsed or mirrored sign as an upright rigid fixture.
      if (!(Math.abs(c*c+s*s-1)<.00001 && Math.abs(c-a[j+10])<.00001 &&
            Math.abs(s+a[j+2])<.00001 && a[j+5]===1 && a[j+15]===1 &&
            [1,3,4,6,7,9,11].every(k=>a[j+k]===0))) continue;
      if (model===4) {
        rows.push([-z*100,x*100,y*100,c,s]);
        continue;
      }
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
    let seen=0,heads,wires,power,active=0,willow;
    // The original view controls streaming, season and foliage cuts.
    // Sample it once with the other street fixtures. Do not inspect
    // arbitrary children, nor run another calendar or collision test.
    for (const m of g.scene.children){
      if (sites && m.isMesh && m.visible && m.material?.visible && m.name?.startsWith('KP ')) {
        if (m.name==='KP practice streets') active|=32;
        else if (m.name==='KP Hoeryong piers') active|=4;
        else if (m.name==='KP Kuju stonework' || m.name==='KP Hoeryong willows') {
          const g=m.geometry,n=g?.index?.count,range=g?.drawRange;
          if (n && range.start===0 && range.count>0 && (!m.isInstancedMesh || m.count)) {
            const all=range.count>=n;
            if (m.name==='KP Kuju stonework') active|=all?3:1;
            else if (m.material.color?.isColor) {
              active|=all?24:8;
              willow=m.material.color.toArray();
            }
          }
        }
      }
      if (!m.isInstancedMesh || !m.visible || !m.material?.visible || !m.count) continue;
      if (withRow && (m.name==='KP Onsong lamps' || m.name==='KP Onsong drops')) {
        const key=m.name==='KP Onsong lamps'?4:8;
        if ((seen&key) || m.position.y!==0 || m.scale.x!==1 || m.scale.y!==1 || m.scale.z!==1 ||
            m.quaternion.x || m.quaternion.y || m.quaternion.z || Math.abs(m.quaternion.w)!==1) continue;
        seen|=key;
        const poses=read(m,key,ox-m.position.x,oz-m.position.z);
        if (poses.length!==m.count) continue;
        if (key===4) {
          heads=poses;
          power=m.material.emissiveIntensity;
        } else wires=poses;
        continue;
      }
      const model=m.name==='bus-stops'?1:m.name==='streetlights-tee'?2:0;
      if (!model || (seen&model) || !m.matrixWorld.elements.every((x,i)=>x===(i%5?0:1))) continue;
      seen|=model;
      rows.push(...read(m,model,ox,oz));
      if (!sites && seen===(withRow?15:3)) break;
    }
    // Keep the original array shape on old sessions and all other roads.
    if (heads?.length || active) return {rows,
      ...(heads?.length && {heads,wires:wires??[],power,glow:g.streetlights?.glow}),
      ...(active && {seasons:{active,willow}})};
    return rows;
  };
  return true;
}
