// Only the local, negotiated match bridge calls this function. A uniform
// belongs to the body the game has actually shown. Never read the current
// citizen, the score, a name or a save to guess who is on the field.
export function installRoster(detail=false) {
  const T=globalThis.__game?.THREE;
  if (!T?.DataUtils) return false;
  const slots=new WeakMap(),near=new Float32Array(66*12),far=new Float32Array(27*12);
  const fromHalf=T.DataUtils.fromHalfFloat,turn=new T.Matrix4(),spin=new T.Quaternion();
  let stage,requested=false,last=0,selected=new WeakSet();
  const encode=a=>{
    const b=new Uint8Array(a.buffer);
    return b.toBase64?.()??btoa(String.fromCharCode(...b));
  };
  // Match public/people/batch.js. A live row already contains its world
  // placement relative to the crowd origin. The rows in a recorded walk
  // are half floats in bind space and still need the seat transform.
  function palette(p,levels,delta,detail) {
    const seat=p.seat*16,q=levels.place,row=q[seat+3];
    if (row) {
      const {data,width,height}=levels.batches.joints.image;
      if (!(data instanceof Float32Array) || width!==94*3 || row!==p.row+1 ||
          !Number.isInteger(row) || row<1 || row>height) return;
      const start=(row-1)*width*4;
      for (const [out,base] of detail?[[far,66*12],[near,0]]:[[far,66*12]]) {
        out.set(data.subarray(start+base,start+base+out.length));
        for (let j=0;j<out.length;j+=12) {
          out[j+3]+=delta.x;
          out[j+7]+=delta.y;
          out[j+11]+=delta.z;
        }
      }
      return true;
    }
    const {data,width,height}=levels.walks.texture.image;
    const a=Math.floor(q[seat]),b=Math.floor(q[seat+1]),f=q[seat]-a;
    if (!(data instanceof Uint16Array) || width!==81 || a<0 || b<0 || a>=height || b>=height) return;
    const x=q[seat+8],y=q[seat+9],s=q[seat+10];
    if (x>2) {
      const z=q[seat+7],v=x-4;
      spin.set(v,y,z,Math.sqrt(Math.max(0,1-v*v-y*y-z*z)));
      turn.makeRotationFromQuaternion(spin);
    } else turn.set(x,0,y,0,0,1,0,0,-y,0,x,0,0,0,0,1);
    const e=turn.elements;
    for (let j=0;j<far.length;j++) {
      const i=a*far.length+j,k=b*far.length+j;
      far[j]=s*((1-f)*fromHalf(data[i])+f*fromHalf(data[k]));
    }
    for (let j=0;j<far.length;j+=12) {
      for (let c=j;c<j+4;c++) {
        const u=far[c],v=far[c+4],w=far[c+8];
        far[c]=e[0]*u+e[4]*v+e[8]*w;
        far[c+4]=e[1]*u+e[5]*v+e[9]*w;
        far[c+8]=e[2]*u+e[6]*v+e[10]*w;
      }
      far[j+3]+=q[seat+4]+delta.x;
      far[j+7]+=q[seat+5]+delta.y;
      far[j+11]+=q[seat+6]+delta.z;
    }
    return true;
  }
  const delta=new T.Vector3(),anchor=new T.Vector3();
  globalThis.__koopRoster=(scene,mesh)=>{
    if (!requested) {
      requested=true;
      import(new URL('people/stage.js',document.baseURI).href).then(m=>{stage=m;}).catch(()=>{});
    }
    const levels=stage?.stageNow()?.levels;
    const football=mesh.name==='Jamsil football';
    const root=football?scene.children.find(c=>c.name==='Jamsil squad'):mesh;
    if (!levels || !root?.visible || !levels.group.visible || levels.group.parent!==scene) return;
    // Object identity matters. Two shirts can have the same colours,
    // and actors can leave or trade places while a uniform is arriving.
    const wanted=new Set();
    for (const obj of root.children) if (obj.visible && obj.isGroup &&
        (football ? obj.name==='person' : obj.name.startsWith('kbo-')) && obj.userData.look)
      wanted.add(obj.userData.look);
    if (!wanted.size || wanted.size>48) return;
    mesh.getWorldPosition(anchor);
    levels.group.getWorldPosition(delta).sub(anchor);
    const visible=[];
    for (const p of levels.people.values()) if (wanted.has(p.look) && p.shown && p.visible &&
        p.level>=0 && !p.outside && !p.lent && !p.dye && p.info?.bones?.length===66) visible.push(p);
    if (!visible.length || visible.length>48) return;
    visible.sort((p,q)=>p.distance-q.distance);
    // Only live rows contain the full palette. A recorded walk has
    // 27 joints. Keep a two metre margin when two players trade places.
    if (detail) {
      const rank=p=>p.distance-(selected.has(p)?2:0);
      const preferred=visible.filter(p=>p.own && p.row>=0 && levels.place[p.seat*16+3] && rank(p)<18);
      selected=new WeakSet(preferred.sort((a,b)=>rank(a)-rank(b)).slice(0,4));
    }
    const cast=[];
    for (const p of visible) {
      const close=detail && selected.has(p);
      if (!palette(p,levels,delta,close)) continue;
      let item=slots.get(p);
      // Re-announce an older wardrobe before the private receiver can
      // evict it after a long succession of other matches.
      const fresh=!item || item.field!==mesh || last-item.id>=96;
      if (fresh) {
        item={id:++last,field:mesh};
        slots.set(p,item);
      }
      cast.push({id:item.id,rig:p.info.rig,pose:encode(far),...(close && {close:encode(near)}),
        ...(fresh && {look:p.look})});
    }
    if (cast.length) return cast;
  };
  return true;
}
