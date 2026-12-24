// Evaluated only in the private PC game after a MOV1 handshake. Only the
// original service roots can contribute. No scene dump, names, textures,
// DOM or saved citizens are transmitted. Motion and service remain in JS.
export function installTransport(level,staging) {
  if (staging==='service') return service;
  if (staging) return shape;
  // A service owns its paint and its lights. This identifier never
  // leaves the PC pack and cannot name a file or contain a citizen ID.
  function service(kind,name) {
    const key=kind+'/'+name;
    let code=2166136261;
    for (let i=0;i<key.length;i++) code=Math.imul(code^key.charCodeAt(i),16777619);
    return Math.max(2,code&0x7fffffff);
  }
  const g=globalThis.__game,T=g?.THREE;
  if (!T || !g.scene || !['mini','full','ultra'].includes(level)) return false;
  const kinds=new Map([
    ['regional-trains',1],['KP regional trains',2],['KP trolleybus',3],
    ['KP streetcars',4],['regional-cyclists',5],['regional-cyclists-city',5],
    ['seoul-cyclists-city',5],['KP cycleways',5],['KP plaza cyclists',5],
    ['crossing-booms',6],['crossing-lamps',7],['KP street shelter',8],
  ]);
  const [radius,limit,budget]=level==='ultra'?[850,768,8]:level==='full'?[620,384,6]:[320,160,4];
  const matrix=new T.Matrix4(),test=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion();
  const scale=new T.Vector3(),tint=new T.Color();
  const cache=new Map();
  let next=1,identifier=1;
  const slots=new WeakMap();
  function slot(mesh,index) {
    let ids=slots.get(mesh);
    if (!ids) slots.set(mesh,ids=[]);
    return ids[index]??=identifier++;
  }
  // The five nearest bicycles within 110 m whose rider is on the saddle and has a body on the PC. transport-source.mjs
  // draws the bicycles and activity-source.mjs their riders. Keep this choice the same in both, so that nobody
  // floats and no empty bicycle rolls along.
  function cycling(x,y,z) {
    const found=[];
    const add=(e,item)=>{
      const d=(e[12]-x)**2+(e[13]-y)**2+(e[14]-z)**2;
      if (d>=110**2) return;
      const person=item.body.children.find(o=>o.userData.look);
      if (person && globalThis.__koopRiders?.get(person.userData.look)) found.push({d,...item});
    };
    for (const root of g.scene.children) {
      if (!root.visible) continue;
      if (['regional-cyclists','regional-cyclists-city','seoul-cyclists-city'].includes(root.name)) {
        for (const {i,person} of root.cyclists??[]) {
          if (!person?.d || !person.o.visible) continue;
          const at=new T.Matrix4();
          root.getMatrixAt(i,at);
          add(at.premultiply(root.matrixWorld).elements,{at,i,mesh:root,body:person.o});
        }
      } else if (['KP cycleways','KP plaza cyclists'].includes(root.name)) for (const o of root.children) {
        const body=o.visible && o.children.find(m=>m.name==='rider'),mesh=body && o.children.find(m=>m.isMesh && m.visible);
        if (!mesh || !body.children.length || mesh.material.opacity<.1) continue;
        o.updateWorldMatrix(true,false);
        add(o.matrixWorld.elements,{at:o.matrixWorld,i:0,mesh,body});
      }
    }
    return found.sort((a,b)=>a.d-b.d).slice(0,5);
  }
  // A bicycle turns its wheels, crank and pedals in the shader by the part tag of each vertex (traffic-ext/bicycle.js).
  // Here every moving part is a model of its own. Only the painted tubes take the instance colour.
  const PARTS=[t=>t<.5 || t>15.5,t=>t>7.5 && t<15.5,t=>t===1,t=>t===2,t=>t===3,(t,x)=>t===4 && x>0,(t,x)=>t===4 && x<0];
  const turned=new T.Matrix4(),shift=new T.Matrix4();
  function bicycle({at,i,mesh},part) {
    const near=mesh.near?mesh.near.geometry:mesh.geometry,F=near.userData.fit;
    const [wheel,crank]=mesh.near?mesh.geometry.attributes.aTurn.array.subarray(2*i,2*i+2):mesh.material.userData.turn.value;
    matrix.copy(at);
    if (part>1 && part<5) {
      const [y,z]=part===2?[F.hub,F.rear]:part===3?[F.hub,F.front]:F.crank;
      // A bicycle that a nearer version draws carries 100 on top of its wheel angle.
      matrix.multiply(turned.makeRotationX(part===4?crank:wheel%100).setPosition(0,y,z)).multiply(shift.makeTranslation(0,-y,-z));
    } else if (part>4) {
      const arm=(part===5?1:-1)*F.reach;
      matrix.multiply(shift.makeTranslation(0,-arm*Math.sin(crank),arm*(Math.cos(crank)-1)));
    }
    if (part===1 && mesh.near) mesh.getColorAt(i,tint);
    else tint.setRGB(1,1,1);
    return near;
  }
  // KWM1 local coordinates. Select exactly one train car from the
  // aPart/iKind vertex shader. Selection is by triangle, including trim.
  function shape(geometry,part,material) {
    const {position:v,normal:n,color,uv,aPart,aE}=geometry.attributes,idx=geometry.index;
    const range=geometry.drawRange,first=range.start;
    const end=Math.min(idx?.count??v.count,first+range.count);
    if (first<0 || end<=first || end-first>900000 || (end-first)%3 ||
        v.itemSize!==3 || v.count>300000 || !n || n.count!==v.count) return;
    const remap=new Uint32Array(v.count);
    const points=[],tri=[];
    const vertex=i=>idx?idx.getX(i):i;
    function add(j) {
      if (!remap[j]) {
        const dir=material.side===1?-1:1;
        const col=material.vertexColors && color;
        const pigment=material.color;
        points.push(-100*v.getZ(j),100*v.getX(j),100*v.getY(j),
          -dir*n.getZ(j),dir*n.getX(j),dir*n.getY(j),uv?.getX(j)??0,uv?.getY(j)??0,
          aE?.getX(j)??0,0,
          (pigment?.r??1)*(col?col.getX(j):1),
          (pigment?.g??1)*(col?col.getY(j):1),
          (pigment?.b??1)*(col?col.getZ(j):1),1);
        remap[j]=points.length/14;
      }
      return remap[j]-1;
    }
    for (let i=first;i<end;i+=3) {
      const a=vertex(i),b=vertex(i+1),c=vertex(i+2);
      if (a>=v.count || b>=v.count || c>=v.count) return;
      if (typeof part==='function') {
        if (![a,b,c].every(j=>part(aPart.getX(j),v.getX(j)))) continue;
      } else if (aPart && (Math.abs(aPart.getX(a)-part)>.5 ||
          Math.abs(aPart.getX(b)-part)>.5 || Math.abs(aPart.getX(c)-part)>.5)) continue;
      const x=add(a),y=add(b),z=add(c);
      if (material.side===1) tri.push(x,z,y);
      else tri.push(x,y,z);
      if (material.side===2) tri.push(x,z,y);
      if (points.length+tri.length>1048572) return;
    }
    if (!tri.length || !points.every(Number.isFinite)) return;
    const data=new Uint8Array(16+4*(points.length+tri.length));
    new Uint32Array(data.buffer,0,4).set([0x314d574b,points.length/14,tri.length,14]);
    new Float32Array(data.buffer,16,points.length).set(points);
    new Uint32Array(data.buffer,16+4*points.length).set(tri);
    return data;
  }
  function encode(data) {
    if (data.toBase64) return data.toBase64();
    const fragments=[];
    for (let i=0;i<data.length;i+=0x4000)
      fragments.push(String.fromCharCode(...data.subarray(i,i+0x4000)));
    return btoa(fragments.join(''));
  }
  // One short section per local grid square. The game rebuilds its wire
  // supports on movement. Fold hundreds of unchanging instanced boxes
  // once per rebuild and keep them out of the per-frame pose stream.
  const lines=new WeakMap();
  function overhead(mesh) {
    const key=[mesh.count,mesh.instanceMatrix.version,mesh.instanceColor?.version].join('/');
    const prior=lines.get(mesh);
    if (prior?.key===key) return prior.sections;
    const g=mesh.geometry,v=g.attributes.position,n=g.attributes.normal,idx=g.index;
    if (!idx || v.count!==24 || idx.count!==36 || !mesh.instanceColor || mesh.count>16384) return [];
    const cells=new Map();
    for (let i=0;i<mesh.count;i++) {
      mesh.getMatrixAt(i,matrix);
      const x=Math.round(matrix.elements[12]/200)*200,z=Math.round(matrix.elements[14]/200)*200;
      const id=x+','+z;
      let cell=cells.get(id);
      if (!cell) cells.set(id,cell={x,z,items:[]});
      cell.items.push(i);
    }
    const sections=[],normal=new T.Matrix3();
    for (const {x,z,items} of cells.values()) for (let start=0;start<items.length;start+=1024) {
      const count=Math.min(items.length-start,1024);
      const pos=new Float32Array(count*72),norm=new Float32Array(pos.length);
      const col=new Float32Array(pos.length),indices=new Uint16Array(count*36);
      for (let i=0;i<count;i++) {
        mesh.getMatrixAt(items[start+i],matrix);
        mesh.getColorAt(items[start+i],tint);
        matrix.elements[12]-=x;
        matrix.elements[14]-=z;
        normal.getNormalMatrix(matrix);
        for (let j=0;j<24;j++) {
          const k=72*i+j*3;
          p.fromBufferAttribute(v,j).applyMatrix4(matrix).toArray(pos,k);
          p.fromBufferAttribute(n,j).applyNormalMatrix(normal).toArray(norm,k);
          tint.toArray(col,k);
        }
        for (let j=0;j<36;j++) indices[i*36+j]=i*24+idx.getX(j);
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.BufferAttribute(pos,3));
      geometry.setAttribute('normal',new T.BufferAttribute(norm,3));
      geometry.setAttribute('color',new T.BufferAttribute(col,3));
      geometry.setIndex(new T.BufferAttribute(indices,1));
      sections.push({geometry,x,z});
    }
    lines.set(mesh,{key,sections});
    return sections;
  }
  function place(ox,oz,id) {
    return [-(p.z-oz)*100,(p.x-ox)*100,p.y*100,q.z,-q.x,-q.y,q.w,
      scale.z,scale.x,scale.y,tint.r,tint.g,tint.b,id];
  }
  const absent=new Set();
  function sample(x,y,z,ox,oz) {
    const candidates=[],models=[],rows=[],liveries=[],seen=new Set();
    let line;
    let bytes=0;
    function read(mesh,kind) {
      if (!mesh.isMesh || mesh.isSkinnedMesh || mesh.morphTargetInfluences ||
          seen.has(mesh) || !mesh.material?.visible || mesh.material.opacity<.1) return;
      seen.add(mesh);
      if (mesh.isInstancedMesh && (mesh.name==='KP trolley contact wires' || mesh.name==='KP tram overhead')) {
        const material={visible:true,vertexColors:true,id:mesh.material.id,version:mesh.material.version};
        for (const section of overhead(mesh)) {
          const matrixWorld=new T.Matrix4().makeTranslation(section.x,0,section.z).premultiply(mesh.matrixWorld);
          read({isMesh:true,geometry:section.geometry,material,matrixWorld,section},kind);
        }
        return;
      }
      const geometry=mesh.geometry;
      const {position,normal,color,uv,aPart,aE,iKind}=geometry.attributes;
      if (!position || !!aPart!==!!iKind || geometry.morphAttributes.position) return;
      const count=mesh.isInstancedMesh?Math.min(mesh.count,mesh.instanceMatrix.count):1;
      const mat=mesh.material;
      let paint;
      if (kind===1 && aE && mat.userData?.railLight) {
        const {value,gain}=mat.userData.railLight,light=value*gain;
        if (Number.isFinite(light)) paint=[1,light,light,light];
      }
      if (kind>=2 && kind<=4 && mat.map?.isCanvasTexture && mat.emissiveMap?.isCanvasTexture &&
          mat.emissive && Number.isFinite(mat.emissiveIntensity)) {
        const code=service(kind,kind===2?'':kind===3?line:mesh.name);
        paint=[code,...mat.emissive.toArray().map(v=>v*mat.emissiveIntensity)];
      }
      // A THREE.Color change does not increment material.version. The
      // material and vertex state is common to all instances of this mesh.
      const signature=[geometry.id,position.version,normal?.version,color?.version,uv?.version,
        aPart?.version,aE?.version,geometry.index?.version,geometry.drawRange.start,geometry.drawRange.count,
        mat.id,mat.version,mat.vertexColors,mat.side,mat.color?.r,mat.color?.g,mat.color?.b].join('/')+'/';
      for (let i=0;i<count;i++) {
        if (mesh.isInstancedMesh) {
          mesh.getMatrixAt(i,matrix);
          matrix.premultiply(mesh.matrixWorld);
        } else matrix.copy(mesh.matrixWorld);
        const e=matrix.elements;
        const d=(e[12]-x)**2+(e[13]-y)**2+(e[14]-z)**2;
        if (!(d<=radius**2) || Math.abs(matrix.determinant())<1e-9) continue;
        matrix.decompose(p,q,scale);
        if (Math.min(scale.x,scale.y,scale.z)<.0001 || Math.max(scale.x,scale.y,scale.z)>256) continue;
        // Reject shear instead of silently changing a vehicle's dimensions.
        q.normalize();
        test.compose(p,q,scale);
        if (e.some((v,j)=>!Number.isFinite(v) || Math.abs(v-test.elements[j])>.0001)) continue;
        if (mesh.isInstancedMesh && mesh.instanceColor) mesh.getColorAt(i,tint);
        else tint.setRGB(1,1,1);
        const part=iKind?.getX(i)??0;
        if (!Number.isInteger(part) || part<0) continue; // folded, a near car draws it
        const key=signature+part;
        // B(x,y,z)=(-z,x,y) reverses handedness. The quaternion vector
        // transforms as -B, unlike position and the unsigned scale.
        const pose=place(ox,oz,slot(mesh.section??mesh,i));
        if (pose.every(Number.isFinite)) candidates.push({d,key,part,mat,geometry,kind,pose,paint});
      }
    }
    // All service roots are scene children. Never walk terrain, building
    // layers or unknown subtrees while searching for transport.
    for (const root of g.scene.children) {
      const kind=kinds.get(root.name);
      if (!kind || kind===5 || !root.visible) continue; // bicycles: cycling() below
      if (kind===3) line=root.children.find(m=>m.name.includes(' 무궤도전차 '))?.name;
      root.updateWorldMatrix(true,true);
      root.traverseVisible(mesh=>read(mesh,kind));
    }
    for (const pair of cycling(x,y,z)) PARTS.forEach((want,part)=>{
      const geometry=bicycle(pair,part),mat=pair.mesh.material,key=['bicycle',geometry.id,mat.id,mat.version,part].join('/');
      if (absent.has(key)) return;
      matrix.decompose(p,q,scale);
      q.normalize();
      const pose=place(ox,oz,slot(pair.mesh,pair.i*PARTS.length+part));
      if (pose.every(Number.isFinite)) candidates.push({d:pair.d,key,part:want,mat,geometry,kind:5,pose,maybe:true});
    });
    candidates.sort((a,b)=>a.d-b.d);
    const active=new Set();
    let geometryCost=0;
    for (const item of candidates) {
      if (rows.length>=limit) break;
      const {key,geometry,part,mat,kind,pose}=item;
      let ref=cache.get(key);
      if (!ref) {
        if (bytes>=budget*1048576) continue;
        const data=shape(geometry,part,mat);
        if (!data && item.maybe) absent.add(key); // no painted tubes on this one
        if (!data || bytes+data.length>budget*1048576) continue;
        if (geometryCost+data.length>96*1048576) continue;
        bytes+=data.length;
        ref={id:next++,bytes:data.length};
        models.push([ref.id,encode(data)]);
        cache.set(key,ref);
      }
      if (geometryCost+ref.bytes>96*1048576) continue;
      geometryCost+=ref.bytes;
      active.add(key);
      rows.push([ref.id,kind,...pose]);
      if (item.paint) liveries.push([pose[13],...item.paint]);
    }
    for (const key of cache.keys()) if (!active.has(key)) cache.delete(key);
    return rows.length ? {models,rows,liveries} : undefined;
  }
  globalThis.__koopTransport=(...coords)=>{
    try { return sample(...coords); }
    catch { cache.clear(); return undefined; }
  };
  return true;
}
