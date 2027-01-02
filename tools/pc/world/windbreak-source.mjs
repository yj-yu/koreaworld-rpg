// Runs inside the opted-in private game. Read the two actual draw calls
// after spawn clearance, terrain shear, thinning and seasonal paint.
export const seasons=Object.freeze(['spring','summer','autumn','bare']);

export async function installWindbreaks(order) {
  const g=globalThis.__game;
  if (!g?.scene?.isScene || !g.THREE) return false;
  const objects=new Set();
  function track(m) {
    if (m.name==='KP roadside row' || m.name==='KP field row') objects.add(m);
  }
  // Rows are direct children. Other parts of the country should not
  // scan the scene on every frame just to discover an empty field.
  g.scene.children.forEach(track);
  g.scene.addEventListener('childadded',e=>track(e.child));
  g.scene.addEventListener('childremoved',e=>objects.delete(e.child));
  let scratch;
  let prior=[],ox,oz,sent=0,stamp=0,known,building,version,used,season;

  // The source canvas has no season field. Match the original painter's
  // first spray on this device. No calendar estimate and no pixel transfer
  // across the link. Read again only when the source repaints the canvas.
  function signature(canvas) {
    if (canvas?.width!==512 || canvas.height!==320) return;
    if (!scratch) {
      const sample=document.createElement('canvas');
      sample.width=48;sample.height=80;
      scratch=sample.getContext('2d',{willReadFrequently:true});
      scratch.globalCompositeOperation='copy';
    }
    scratch.drawImage(canvas,65,5,141,242,0,0,48,80);
    const p=scratch.getImageData(0,0,48,80).data;
    const s=[0,0,0,0];
    for (let i=0;i<p.length;i+=4) {
      s[3]+=p[i+3];
      for (let c=0;c<3;c++) s[c]+=p[i+c]*p[i+3]/255;
    }
    return s.map(v=>v/(p.length/4));
  }
  async function palette() {
    const {branchPaint}=await import(new URL('app-ext/north-belt-sprays.js',location.href).href);
    const {map,tint}=branchPaint(g.THREE),refs=[];
    try {
      for (const key of order) {
        await new Promise(done=>globalThis.requestIdleCallback ?
          requestIdleCallback(done,{timeout:160}) : setTimeout(done,0));
        tint(key);
        refs.push(signature(map.image));
      }
      if (refs.every(Boolean)) known=refs;
    } finally {map.dispose();}
  }
  function read(m) {
    if (!m.isInstancedMesh || !m.visible || !m.material?.visible || !m.count) return;
    const k=m.name==='KP roadside row' ? 0 : m.name==='KP field row' ? 1 : -1;
    if (k<0) return;
    const {instanceMatrix:t,instanceColor:c,count,material:{map}}=m;
    if (!map?.isCanvasTexture || map.flipY || m.material.alphaTest!==.386 ||
        !Number.isInteger(count) || count<1 || count>(k?66:60) || t?.itemSize!==16 ||
        c?.itemSize!==3 || count>Math.min(t.count,c.count) ||
        !m.matrixWorld.elements.every((v,i)=>v===(i%5?0:1))) return;
    return {k,t,c,count,map,a:t.version,b:c.version,v:map.version};
  }
  function same(b,i) {
    const a=prior[i];
    return a && a.t===b.t && a.c===b.c && a.map===b.map && a.k===b.k &&
      a.count===b.count && a.a===b.a && a.b===b.b && a.v===b.v;
  }
  function sample(tx,tz,pos) {
    if (!objects.size && !used) return;
    const batches=[];
    if (g.scene.visible) for (const m of objects) {
      const b=read(m);
      if (b) batches.push(b);
    }
    if (!batches.length) {
      prior=[];
      used=null;
      return;
    }
    if (!known) {
      building??=palette().catch(()=>{});
      return;
    }
    if (tx===ox && tz===oz && batches.length===prior.length && batches.every(same) &&
        g.worldFrames>=sent && g.worldFrames-sent<90) return [stamp];
    prior=[];
    const map=batches[0].map;
    if (batches.length>2 || (batches.length===2 &&
        (batches[1].k===batches[0].k || batches[1].map!==map))) return;
    if (used!==map || version!==map.version) {
      const value=signature(map.image);
      if (!value) return;
      const ids=known.flatMap((r,i)=>r.every((x,j)=>Math.abs(x-value[j])<1) ? [i] : []);
      if (ids.length!==1) return;
      [season]=ids;
      used=map;version=map.version;
    }
    const rows=[];
    for (const {k,t,c,count} of batches) for (let i=0;i<count;i++) {
      const a=t.array,j=i*16,col=c.array;
      const w=Math.hypot(a[j],a[j+2]),h=a[j+5];
      // A new row starts at zero size on the outer 176 m boundary.
      if (w<.0001 || h<.0001) continue;
      if (!(w<=2 && h<=2 && Math.abs(a[j]-a[j+10])<1e-6 && Math.abs(a[j+2]+a[j+8])<1e-6 &&
            a[j+15]===1 && [3,4,6,7,11].every(n=>a[j+n]===0) &&
            Math.hypot(a[j+12]-pos.x,a[j+14]-pos.z)<192 && Math.hypot(a[j+1],a[j+9])<=.74*w)) return;
      const row=[k,(tz-a[j+14])*100,(a[j+12]-tx)*100,a[j+13]*100,a[j]/w,-a[j+2]/w,w,h,w,
        col[i*3],col[i*3+1],col[i*3+2],-a[j+9],a[j+1],season];
      if (!row.every(Number.isFinite) || Math.abs(row[3])>400000 ||
          row.slice(9,12).some(v=>v<0 || v>2)) return;
      rows.push(row);
    }
    ox=tx;oz=tz;sent=g.worldFrames;prior=batches;
    return [++stamp,rows.sort((a,b)=>a[0]-b[0])];
  }
  globalThis.__koopWindbreaks=(tx,tz,pos)=>{
    try {return sample(tx,tz,pos);}
    catch {prior=[];used=null;}
  };
  return true;
}
