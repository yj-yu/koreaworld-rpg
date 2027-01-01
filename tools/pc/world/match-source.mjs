// Local scene extension for the game's rigid puppets. A single field is
// active at a time. Never transfer a skeleton hierarchy, a player name,
// an input, a scoreboard or a second copy of the match simulation.
export function installMatch() {
  const g=globalThis.__game,T=g?.THREE;
  if (!g?.scene?.isScene || !T || !globalThis.__koopScenes) return false;
  const basis=new T.Matrix4(),bone=new T.Matrix4();
  const rigs=new WeakMap();
  function bind(m) {
    if (!m.isSkinnedMesh || m.material.map || m.bindMode!=='detached' ||
        !m.bindMatrix.equals(new T.Matrix4()) || !m.bindMatrixInverse.equals(new T.Matrix4())) return;
    const {position,skinIndex,skinWeight,aWave}=m.geometry.attributes;
    const count=m.skeleton.bones.length;
    if (!count || count>256 || !position || !skinIndex || !skinWeight || !aWave ||
        position.count>96000 || [skinIndex,skinWeight,aWave].some(v=>v.count!==position.count)) return;
    for (let i=0;i<position.count;i++) {
      const b=skinIndex.getX(i);
      if (!Number.isInteger(b) || b<0 || b>=count || skinWeight.getX(i)!==1 ||
          skinWeight.getY(i) || skinWeight.getZ(i) || skinWeight.getW(i)) return;
    }
    // Keep the very same uniform object, even when the browser has not
    // compiled a particular team's shirt material yet.
    const program={vertexShader:'',fragmentShader:'',uniforms:{}};
    m.material.onBeforeCompile(program);
    if (!program.uniforms.uNight) return;
    return {geometry:m.geometry,mat:m.material,count,light:program.uniforms.uNight,
      rows:new Float32Array(12*count)};
  }
  globalThis.__koopMatch=(ox,oz,hall)=>{
    const scene=hall?g.st.seat?.indoor?.()?.scene:g.scene;
    const m=scene?.visible && (hall?scene.getObjectByName('kbo-diamond'):
      scene.children.find(v=>v.visible && (v.name==='Jamsil football' || v.name==='kbo-diamond')));
    if (!m?.visible || !m.material?.visible) return;
    for (let p=m.parent;p;p=p.parent) if (!p.visible) return;
    let rig=rigs.get(m);
    if (!rig || rig.mat!==m.material || rig.geometry!==m.geometry) {
      rig=bind(m);
      if (!rig) return;
      rigs.set(m,rig);
    }
    m.updateWorldMatrix(true,false);
    basis.copy(m.matrixWorld);
    const a=basis.elements,centre=[(oz-a[14])*100,(a[12]-ox)*100,a[13]*100];
    basis.setPosition(0,0,0);
    const {rows}=rig,poses=m.skeleton.boneMatrices;
    for (let i=0;i<rig.count;i++) {
      bone.fromArray(poses,i*16).premultiply(basis);
      const b=bone.elements;
      // C B C^-1 for C(east,up,south) = (-south,east,up).
      // A hidden part is an all-zero matrix. Leave it collapsed.
      const j=12*i;
      rows[j]=b[10];  rows[j+1]=-b[2]; rows[j+2]=-b[6]; rows[j+3]=-b[14]*100;
      rows[j+4]=-b[8]; rows[j+5]=b[0]; rows[j+6]=b[4];  rows[j+7]=b[12]*100;
      rows[j+8]=-b[9]; rows[j+9]=b[1]; rows[j+10]=b[5]; rows[j+11]=b[13]*100;
    }
    const shape=globalThis.__koopScenes.rig(m);
    if (!shape) return;
    // Avoid serializing thousands of doubles through page.evaluate().
    // Only the small uniform palette crosses the page on the next pose.
    const bytes=new Uint8Array(rows.buffer);
    const palette=bytes.toBase64?.()??btoa(String.fromCharCode(...bytes));
    return {...shape,kind:hall?3:m.name==='kbo-diamond'?2:1,palette,centre,
      light:rig.light.value,rough:m.material.roughness};
  };
  return true;
}

export function matchBlock(value) {
  if (!value?.resident) return;
  const {resident,kind,light,rough,centre,palette}=value;
  if (!Number.isInteger(resident) || resident<1 || resident>0x7fffffff ||
      ![1,2,3].includes(kind) || !Number.isFinite(light) || !Number.isFinite(rough) ||
      !(light>=0 && light<=1 && rough>=0 && rough<=1) ||
      !Array.isArray(centre) || centre.length!==3 || !centre.every(n=>Number.isFinite(n) && Math.abs(n)<1e6) ||
      typeof palette!=='string' || !palette.length || palette.length%64 || palette.length>256*64) return;
  const count=palette.length/64;
  const b=Buffer.alloc(32+48*count);
  if (b.write(palette,32,'base64')!==48*count) return;
  // A malformed optional layer must not invalidate the other layers.
  const rows=new Float32Array(b.buffer,b.byteOffset+32,count*12);
  const dot=(i,j)=>rows[i]*rows[j]+rows[i+1]*rows[j+1]+rows[i+2]*rows[j+2];
  for (let i=0;i<rows.length;i+=12) {
    const scale=dot(i,i);
    if (!(scale<=64 && (!scale || scale>1e-8))) return;
    for (let j=i;j<i+12;j+=4) {
      if (!(Math.abs(rows[j+3])<=(scale?40000:0) && Math.abs(dot(j,j)-scale)<=.00019*scale)) return;
      for (let k=i;k<j;k+=4) if (!(Math.abs(dot(j,k))<=.00019*scale)) return;
    }
  }
  b.writeUInt32LE(resident); b.writeUInt32LE(kind,4); b.writeUInt32LE(count,8);
  [light,rough,...centre].forEach((v,i)=>b.writeFloatLE(v,12+4*i));
  return b;
}
