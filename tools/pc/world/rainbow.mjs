// Read the two rings actually drawn by public/app-ext/weather.js. This
// runs only in a paired game whose renderer has opted into the effect.
export function installRainbow() {
  let root,mesh,chart,shader,dimensions;
  globalThis.__koopRainbow=(current,eye)=>{
    if (!current?.visible) return;
    if (root!==current || mesh?.parent!==current) {
      root=current;
      mesh=root.getObjectByName?.('weather-rainbow');
      chart=undefined;
    }
    if (!mesh?.visible) return;
    const {geometry,material,position:p,quaternion:q,scale}=mesh;
    if (!geometry || !material || scale.x!==1 || scale.y!==1 || scale.z!==1) return;
    if (chart!==geometry || shader!==material.fragmentShader) {
      chart=geometry;
      shader=material.fragmentShader;
      dimensions=undefined;
      const pos=chart.getAttribute('position'),band=chart.getAttribute('rbT');
      if (!pos || !band || pos.count!==band.count || pos.count<12) return;
      const radius=[];
      for (let i=0;i<band.count;i++) {
        const tag=band.getX(i),r=Math.hypot(pos.getX(i),pos.getY(i));
        if (!Number.isInteger(tag) || tag<0 || tag>3 || pos.getZ(i)!==0) return;
        if (radius[tag]===undefined) radius[tag]=r;
        else if (Math.abs(radius[tag]-r)>.001) return;
      }
      // The secondary gain is embedded in the source fragment program.
      // Read the numeric literal once. Skip an unfamiliar program.
      const factor=/mix\(\s*1\.0\s*,\s*(\d*\.\d+)\s*,\s*s2\s*\)/.exec(shader);
      if (!factor || radius.length!==4) return;
      dimensions=[...radius,Number(factor[1])];
    }
    if (!dimensions) return;
    const a=material.uniforms?.uA?.value,cut=material.uniforms?.uY?.value;
    // The local +Z axis points back towards the actual directional light.
    // Positions stay relative to the same camera through a tile rebase.
    const x=2*(q.x*q.z+q.w*q.y),y=2*(q.y*q.z-q.w*q.x),z=1-2*(q.x*q.x+q.y*q.y);
    return [eye.z-p.z,p.x-eye.x,p.y-eye.y,-z,x,y,...dimensions,a,p.y-cut];
  };
}

// RBW1. North, east, up, in metres. The receiver mirrors these limits.
export function rainbowBlock(row) {
  if (!Array.isArray(row) || row.length!==13 || !row.every(Number.isFinite)) return;
  const values=Float32Array.from(row);
  const [x,y,z,n,e,h,i,j,k,l,gain,alpha,cut]=values;
  if (!(Math.hypot(x,y,z)<5000 && Math.abs(Math.hypot(n,e,h)-1)<.001 &&
      i>1 && j>i+.1 && k>j+.1 && l>k+.1 && l<4000 && gain>=0 && gain<=1 &&
      alpha>0 && alpha<=1 && Math.abs(cut)<5000)) return;
  const bytes=Buffer.alloc(52);
  values.forEach((v,index)=>bytes.writeFloatLE(v,4*index));
  return bytes;
}
