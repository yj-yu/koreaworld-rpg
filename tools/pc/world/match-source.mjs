// Local scene extension for the game's rigid puppets. A single field is
// active at a time. Never transfer a skeleton hierarchy, a player name,
// an input, a scoreboard or a second copy of the match simulation.
export function installMatch(options=false) {
  const withFans=options===true || options?.supporters,withBadges=options?.badges;
  const g=globalThis.__game,T=g?.THREE;
  if (!g?.scene?.isScene || !T || !globalThis.__koopScenes) return false;
  const basis=new T.Matrix4(),bone=new T.Matrix4();
  const rigs=new WeakMap();
  function bind(m) {
    if (!m.isSkinnedMesh || m.bindMode!=='detached' ||
        !m.bindMatrix.equals(new T.Matrix4()) || !m.bindMatrixInverse.equals(new T.Matrix4())) return;
    const {position,skinIndex,skinWeight,aWave,uv}=m.geometry.attributes;
    const sheet=m.material.map;
    if (sheet && (m.name!=='kbo-diamond' || !sheet.isCanvasTexture ||
        sheet.colorSpace!==T.SRGBColorSpace || !sheet.flipY || m.material.alphaTest!==.33 ||
        uv?.itemSize!==2 || uv.count!==position?.count)) return;
    const print=new Set(),plain=new Set();
    const count=m.skeleton.bones.length;
    if (!count || count>256 || !position || !skinIndex || !skinWeight || !aWave ||
        position.count>96000 || [skinIndex,skinWeight,aWave].some(v=>v.count!==position.count)) return;
    for (let i=0;i<position.count;i++) {
      const b=skinIndex.getX(i);
      if (!Number.isInteger(b) || b<0 || b>=count || skinWeight.getX(i)!==1 ||
          skinWeight.getY(i) || skinWeight.getZ(i) || skinWeight.getW(i)) return;
      if (!sheet) continue;
      const u=uv.getX(i),v=uv.getY(i);
      if (u===-1 && v===-1) plain.add(b);
      else if (u>=0 && u<=1 && v>=0 && v<=1) print.add(b);
      else return;
    }
    // A previous viewer can still draw the mitt, ball, helmets and bat.
    // Never leave a plain white panel on the chest without its alpha mask.
    for (const b of print) {
      if (plain.has(b)) return;
    }
    // Keep the very same uniform object, even when the browser has not
    // compiled a particular team's shirt material yet.
    const program={vertexShader:'',fragmentShader:'',uniforms:{}};
    m.material.onBeforeCompile(program);
    if (!program.uniforms.uNight) return;
    return {geometry:m.geometry,mat:m.material,sheet,panels:[...print],count,light:program.uniforms.uNight,
      rows:new Float32Array(12*count)};
  }
  globalThis.__koopMatch=(ox,oz,hall)=>{
    const scene=hall?g.st.seat?.indoor?.()?.scene:g.scene;
    const m=scene?.visible && (hall?scene.getObjectByName('kbo-diamond'):
      scene.children.find(v=>v.visible && (v.name==='Jamsil football' || v.name==='kbo-diamond')));
    if (!m?.visible || !m.material?.visible) return;
    for (let p=m.parent;p;p=p.parent) if (!p.visible) return;
    let rig=rigs.get(m);
    if (!rig || rig.mat!==m.material || rig.sheet!==m.material.map || rig.geometry!==m.geometry) {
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
    const shape=globalThis.__koopScenes.rig(m,withBadges && rig.panels.length>0);
    if (!shape) return;
    // Avoid serializing thousands of doubles through page.evaluate().
    // Only the small uniform palette crosses the page on the next pose.
    const bytes=new Uint8Array(rows.buffer);
    const palette=bytes.toBase64?.()??btoa(String.fromCharCode(...bytes));
    const kind=hall?3:m.name==='kbo-diamond'?2:1;
    let supporters;
    if (withFans && kind===1) {
      const group=scene.children.find(p=>p.name==='Jamsil supporters' && p.visible && p.material?.visible);
      const count=group?.geometry?.drawRange?.count/6;
      if (group?.isMesh && Number.isInteger(count) && count>0 && count<=16384 &&
          group.geometry.getIndex()?.count>=count*6) {
        const {x,y,z}=group.position;
        supporters=[count,(oz-z)*100,(x-ox)*100,y*100];
      }
    }
    let cast;
    if (globalThis.__koopRoster) {
      try { cast=globalThis.__koopRoster(scene,m); }
      catch { delete globalThis.__koopRoster; console.warn('선수 동작 생략 / Skipping roster poses'); }
    }
    return {...shape,kind,palette,centre,...(cast && {cast}),...(rig.panels.length && {panels:rig.panels}),...(supporters && {supporters}),
      light:rig.light.value,rough:m.material.roughness};
  };
  return true;
}

export function matchBlock(value,allowFans=false,allowBadges=false) {
  if (!value?.resident) return;
  const {resident,kind,light,rough,centre,palette}=value;
  if (!Number.isInteger(resident) || resident<1 || resident>0x7fffffff ||
      ![1,2,3].includes(kind) || !Number.isFinite(light) || !Number.isFinite(rough) ||
      !(light>=0 && light<=1 && rough>=0 && rough<=1) ||
      !Array.isArray(centre) || centre.length!==3 || !centre.every(n=>Number.isFinite(n) && Math.abs(n)<1e6) ||
      typeof palette!=='string' || !palette.length || palette.length%64 || palette.length>256*64) return;
  const count=palette.length/64;
  const {supporters:s}=value,tail=32+48*count;
  const fans=allowFans && kind===1 && Array.isArray(s) && s.length===4 &&
    Number.isInteger(s[0]) && s[0]>0 && s[0]<=16384 &&
    centre.every((x,i)=>Number.isFinite(s[i+1]) && Math.abs(x-s[i+1])<=400);
  const {panels,sheet}=value;
  if (panels && (kind===1 || !Array.isArray(panels) || panels.length>count ||
      !panels.every(i=>Number.isInteger(i) && i>=0 && i<count))) return;
  const printed=allowBadges && panels?.length && Number.isInteger(sheet) && sheet>0 &&
    sheet<=0x7fffffff && sheet!==resident;
  const b=Buffer.alloc(tail+(fans?16:printed?4:0));
  if (b.write(palette,32,48*count,'base64')!==48*count) return;
  if (printed) b.writeUInt32LE(sheet,tail);
  else if (panels) for (const i of panels) b.fill(0,32+48*i,32+48*(i+1));
  if (fans) {
    b.writeUInt32LE(s[0],tail);
    for (let i=1;i<=3;i++) b.writeFloatLE(s[i],tail+4*i);
  }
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
