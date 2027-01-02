// Serialized into the private PC session only after a renderer asks for
// ACT1. The original factories own their schedule, weather and interaction.
// Accept only these authored outdoor roots. Do not traverse private actors,
// effects, live UI, cameras or unknown children of an allowed prop.
export function installActivities(settings) {
  const level=settings?.level??settings;
  const g=globalThis.__game,T=g?.THREE;
  if (!T || !g.scene || !['mini','full','ultra'].includes(level)) return false;
  const batches=['SphereGeometry','CylinderGeometry','BoxGeometry'];
  const groups=new Set(['KP ice skaters','KP inline skaters']);
  const people=new Set(['KP standing angler','KP seated angler','KP Hamhung travellers',
    'KP Okryu signal','KP park photograph','KP waiting passenger','KP seated reader',
    'KP platform passenger','KP exhibition kiosk','KP Seomun florist','KP Wonsan seafood']);
  const primitives=new WeakMap(),shapes=new Map();
  let next=1;
  // Riders by look: null while they are being made. KAM1 has room for 64 joints: a toe goes with the foot, the root moves nothing.
  const riders=globalThis.__koopRiders=new Map(),requests=new Map();
  let request=0;
  const carried=bones=>[...bones.keys()].filter(i=>bones[i].name!=='Root' && !bones[i].name.startsWith('Toe'));
  const point=new T.Matrix4(),bone=new T.Matrix4(),tint=new T.Color();
  const packet=new ArrayBuffer(160*1024),out=new Float32Array(packet),ids=new Uint32Array(packet);
  function encode(bytes) {
    if (bytes.toBase64) return bytes.toBase64();
    const fragments=[];
    for (let i=0;i<bytes.length;i+=0x4000)
      fragments.push(String.fromCharCode(...bytes.subarray(i,i+0x4000)));
    return btoa(fragments.join(''));
  }
  // A higher tier increases tessellation, never the dimensions or the
  // number, colour and placement of people. Reuse each source primitive.
  function rounded(geo) {
    if (level==='mini') return geo;
    if (primitives.has(geo)) return primitives.get(geo);
    const p=geo.parameters,high=level==='ultra';
    let detail=geo;
    if (geo.type==='SphereGeometry')
      detail=new T.SphereGeometry(p.radius,Math.max(p.widthSegments,high?16:11),
        Math.max(p.heightSegments,high?10:7),p.phiStart,p.phiLength,p.thetaStart,p.thetaLength);
    if (geo.type==='CylinderGeometry')
      detail=new T.CylinderGeometry(p.radiusTop,p.radiusBottom,p.height,
        Math.max(p.radialSegments,high?18:12),p.heightSegments,p.openEnded,p.thetaStart,p.thetaLength);
    primitives.set(geo,detail);
    return detail;
  }
  function shape(mesh,geo,bones,targets) {
    const {position:v,normal:n,color:colour,skinIndex,skinWeight}=geo.attributes;
    const mat=mesh.material,idx=geo.index,relative=geo.morphTargetsRelative;
    const total=idx?.count??v.count,first=geo.drawRange.start;
    const count=Math.min(total-first,geo.drawRange.count);
    const flat=mat.flatShading || !n,flags=Number(mat.side===2)+2*Number(flat);
    const stride=9+(bones?5:0)+6*targets;
    if (v.count<3 || v.count>65536 || count<3 || count>300000 || count%3 || first<0 ||
        (bones && (!skinIndex || !skinWeight || skinIndex.itemSize!==4 || skinWeight.itemSize!==4)) ||
        v.count*stride+count>1048568) return;
    const bytes=new Uint8Array(32+4*(v.count*stride+count));
    const u=new Uint32Array(bytes.buffer),f=new Float32Array(bytes.buffer);
    u.set([0x314d414b,v.count,count,bones,targets,flags,stride,0]);
    let at=8;
    for (let i=0;i<v.count;i++) {
      for(let c=0;c<3;c++) f[at++]=v.getComponent(i,c);
      for(let c=0;c<3;c++) f[at++]=n?.getComponent(i,c)??0;
      const src=mat.vertexColors && colour;
      f[at++]=mat.color.r*(src?src.getX(i):1);
      f[at++]=mat.color.g*(src?src.getY(i):1);
      f[at++]=mat.color.b*(src?src.getZ(i):1);
      if (bones) {
        for(let c=0;c<4;c++) {
          const k=skinIndex.getComponent(i,c);
          if (!Number.isInteger(k) || k<0 || k>=bones) return;
          bytes[4*at+c]=k;
        }
        at++;
        for(let c=0;c<4;c++) f[at++]=skinWeight.getComponent(i,c);
      }
      for(let j=0;j<targets;j++) {
        const a=geo.morphAttributes.position[j],b=geo.morphAttributes.normal?.[j];
        for(let c=0;c<3;c++) f[at++]=a.getComponent(i,c)-(relative?0:v.getComponent(i,c));
        for(let c=0;c<3;c++) f[at++]=b?b.getComponent(i,c)-(relative?0:n.getComponent(i,c)):0;
      }
    }
    for(let i=0;i<count;i++) {
      const j=idx?idx.getX(first+i):first+i;
      if (!Number.isInteger(j) || j<0 || j>=v.count) return;
      u[at++]=j;
    }
    return {id:next++,data:bytes,vertices:flat?count:v.count,indices:count*(1+(flags&1))};
  }
  // The five nearest bicycles within 110 m whose rider is on the saddle and has a body on the PC. transport-source.mjs
  // draws the bicycles and activity-source.mjs their riders. Keep this choice the same in both, so that nobody
  // floats and no empty bicycle rolls along.
  function cycling(x,y,z,waiting) {
    const found=[];
    const add=(e,item)=>{
      const d=(e[12]-x)**2+(e[13]-y)**2+(e[14]-z)**2;
      if (d>=110**2) return;
      const person=item.body.children.find(o=>o.userData.look);
      if (!person) return;
      if (riders.get(person.userData.look)) found.push({d,person,...item});
      else if (!riders.has(person.userData.look)) waiting?.push({d,person});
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
  // Store 3x4 in column order. Keep the world offset in double precision
  // until after subtracting the same cell origin as the player.
  function matrix(at,m,x,z) {
    const e=m.elements;
    for (let j=0;j<12;j++) out[at+j]=e[j+Math.floor(j/3)];
    out[at+9]=e[12]-x;out[at+11]=e[14]-z;
  }
  // Two original road builders share ACT1 with the outdoor actors.
  // The cart-road pivots are absolute. The flowers use a translated root.
  const margins=new Map([['north-cart-grasses',336],['north-cart-gravel',96],
    ['KP field markers',12],['KP roadside cosmos',48]]);
  let lastMargin,revision=0;
  function roadside(mesh) {
    const cap=margins.get(mesh.name),a=mesh.instanceMatrix,c=mesh.instanceColor;
    if (!cap || !mesh.visible || !mesh.isInstancedMesh || !mesh.material?.isMeshLambertMaterial ||
        !mesh.material.vertexColors || !mesh.geometry?.attributes?.color || mesh.geometry.type!=='BufferGeometry' ||
        mesh.geometry.morphAttributes?.position?.length || mesh.skeleton || mesh.morphTargetInfluences?.length ||
        !Number.isInteger(mesh.count) || mesh.count<1 || mesh.count>cap ||
        a?.array?.length!==cap*16 || c?.array?.length!==cap*3 ||
        a?.count!==cap || a.itemSize!==16 || c?.count!==cap || c.itemSize!==3) return;
    mesh.updateWorldMatrix(true,false);
    const m=mesh.matrixWorld.elements;
    if (!m.every((v,i)=>i>=12&&i<=14?Number.isFinite(v):v===(i%5?0:1))) return;
    return {mesh,a,c,stamp:[mesh.id,mesh.count,m[12],m[13],m[14],a.version,c.version].join('/')};
  }
  function withinRange({mesh,a,c},x,y,z) {
    const e=mesh.matrixWorld.elements;
    for(let i=0;i<mesh.count;i++) {
      const u=a.array,k=i*16;
      const distance=(e[12]+u[k+12]-x)**2+(e[14]+u[k+14]-z)**2;
      if (!(distance<=88**2 && Math.abs(e[13]+u[k+13]-y)<142 &&
          u[k+5]>0 && u[k+5]<=8 && u[k+4]===0 && u[k+6]===0 && u[k+15]===1 &&
          u[k+3]===0 && u[k+7]===0 && u[k+11]===0 &&
          (u[k]*u[k+10]-u[k+2]*u[k+8])*u[k+5]>1e-15)) return false;
      for (let j=0;j<11;j++) if (!(Math.abs(u[k+j])<=8)) return false;
      for (let j=0;j<3;j++) if (!(c.array[3*i+j]>=0 && c.array[3*i+j]<=4)) return false;
    }
    return true;
  }
  // A paint insert moves only in its wheel plane. Two relative targets
  // reproduce every position from the current source pose, including a
  // late join midway through a lap. No clock and no Three buffer writes.
  const karts=new WeakMap();
  function practice(mesh) {
    const spec=settings?.practice,geo=mesh.geometry,p=geo?.attributes?.position;
    const mat=mesh.material;
    if (!spec || !mesh.isMesh || mesh.isInstancedMesh || mesh.isSkinnedMesh || !mat?.isMeshStandardMaterial ||
        !mat.vertexColors || mat.map || mat.transparent || !mat.visible || mat.side!==T.FrontSide ||
        !p || p.count!==spec.points || p.itemSize!==3 || geo.index?.count!==spec.indices ||
        !geo.attributes.color || !geo.attributes.normal || geo.morphAttributes.position ||
        geo.drawRange.start!==0 || geo.drawRange.count<geo.index.count) return;
    const {ranges,wheel}=spec;
    let rig=karts.get(geo);
    if (!rig || rig.live!==p || rig.shape.index!==geo.index ||
        rig.shape.attributes.color!==geo.attributes.color || rig.shape.attributes.normal!==geo.attributes.normal) {
      const rest=p.clone(),radial=new T.BufferAttribute(new Float32Array(p.count*3),3);
      const tangent=new T.BufferAttribute(new Float32Array(p.count*3),3);
      for (const [x,a,b] of ranges) for (let i=a;i<b;i++) {
        const u=p.getX(i)-x,v=p.getY(i)-wheel;
        if (!(u*u+v*v>1e-6 && u*u+v*v<wheel*wheel)) return;
        radial.setXY(i,u,v);tangent.setXY(i,-v,u);
      }
      const shape={id:geo.id,drawRange:geo.drawRange,index:geo.index,
        attributes:{...geo.attributes,position:rest},morphTargetsRelative:true,
        morphAttributes:{position:[radial,tangent]}};
      rig={shape,live:p,weights:new Float32Array(2)};
      karts.set(geo,rig);
    }
    if (rig.version!==p.version) {
      const [x,i]=ranges[0],ref=rig.shape.attributes.position;
      const u=ref.getX(i)-x,v=ref.getY(i)-wheel,a=p.getX(i)-x,b=p.getY(i)-wheel,r=u*u+v*v;
      const c=(u*a+v*b)/r,s=(u*b-v*a)/r;
      if (!(Math.abs(c*c+s*s-1)<.00001)) return;
      // Do not trust stale vertex offsets or renderer update ranges,
      // which may already have been cleared by a WebGL upload.
      for (const [axle,start,end] of ranges) for (let j=start;j<end;j++) {
        const dx=ref.getX(j)-axle,dy=ref.getY(j)-wheel;
        if (!(Math.abs(p.getX(j)-axle-c*dx+s*dy)<.000002 &&
              Math.abs(p.getY(j)-wheel-s*dx-c*dy)<.000002 && p.getZ(j)===ref.getZ(j))) return;
      }
      rig.weights[0]=c-1;rig.weights[1]=s;
      rig.version=p.version;
    }
    return rig;
  }
  function frame(x,y,z,ox,oz) {
    let at=0,records=0,total=0,vertices=0,indices=0,bytes=0;
    const live=new Set(),models=[],venues=[],edge=[];
    function read(mesh,group,byRoad=false,rig) {
      const m=mesh.material;
      if (!mesh.visible || !mesh.isMesh || !m?.visible || m.transparent || m.map ||
          m.side===T.BackSide || !m.color || group!==!!mesh.isInstancedMesh) return;
      if (!mesh.geometry?.attributes?.position || m.isShaderMaterial || m.alphaMap || m.displacementMap) return;
      const geo=rig?.shape??(group?rounded(mesh.geometry):mesh.geometry);
      const elements=mesh.matrixWorld.elements;
      if (!byRoad && (elements[12]-x)**2+(elements[13]-y)**2+(elements[14]-z)**2>250**2) return;
      const bones=mesh.skeleton?.bones.length??0,targets=geo.morphAttributes.position?.length??0;
      const count=group?mesh.count:1;
      if (!Number.isInteger(count) || count<=0 || count+total>2048 || records>=64 || bones>64 || targets>16 ||
          (group && (bones || targets || count>mesh.instanceMatrix.count)) ||
          at+4+15*count+12*bones+targets>out.length) return;
      const key=[geo.id,geo.drawRange.start,geo.drawRange.count,geo.index?.version,bones,targets,
        ...Object.values(geo.attributes).map(a=>a.version),
        ...Object.values(geo.morphAttributes).flat().map(a=>a.version),
        m.id,m.version,m.color.r,m.color.g,m.color.b,m.side,m.vertexColors,m.flatShading].join('/');
      let info=shapes.get(key);
      if (!info) {
        info=shape(mesh,geo,bones,targets);
        if (!info || bytes+info.data.length>8*1048576) return;
      }
      if (vertices+count*info.vertices>240000 || indices+count*info.indices>1440000) return;
      return {mesh,group,info,key,count,bones,targets,weights:rig?.weights??mesh.morphTargetInfluences,words:4+15*count+12*bones+targets};
    }
    function emit({mesh,group,info,key,count,bones,targets,weights},shift=0) {
      if (info.data) {
        bytes+=info.data.length;
        models.push([info.id,encode(info.data)]);
        delete info.data;
        shapes.set(key,info);
      }
      live.add(key);total+=count;records++;
      vertices+=count*info.vertices;indices+=count*info.indices;
      ids.set([info.id,count,bones,targets],at);
      at+=4;
      for(let i=0;i<count;i++) {
        if (group) {
          mesh.getMatrixAt(i,point);point.premultiply(mesh.matrixWorld);
          if (shift) point.elements[13]+=shift;
        } else point.copy(mesh.matrixWorld);
        matrix(at,point,ox,oz);
        if (group && mesh.instanceColor) mesh.getColorAt(i,tint);
        else tint.setRGB(1,1,1);
        tint.toArray(out,at+12);
        at+=15;
      }
      if (bones) {
        const sk=mesh.skeleton;
        for(let i=0;i<bones;i++) {
          bone.multiplyMatrices(mesh.bindMatrixInverse,sk.bones[i].matrixWorld)
            .multiply(sk.boneInverses[i]).multiply(mesh.bindMatrix);
          matrix(at,bone,0,0);at+=12;
        }
      }
      if (targets) {
        out.set(weights,at);
        at+=targets;
      }
    }
    for (const root of g.scene.children) {
      if (!root.visible) continue;
      if (level!=='mini' && margins.has(root.name)) {
        const item=roadside(root);
        if (item && !edge.some(other=>other.mesh.name===root.name)) edge.push(item);
        continue;
      }
      if (groups.has(root.name) && root.isGroup) {
        // The venue draws bodies, limbs and equipment in three batches.
        // Reserve all three before publishing anything. A far group or
        // a missing batch must never leave isolated limbs or equipment.
        // Web contact shadows and other arbitrary children stay private.
        root.updateWorldMatrix(true,false);
        const parts=[];
        let count=total,verts=vertices,faces=indices,words=at,size=bytes;
        for (let i=0;i<batches.length;i++) {
          const part=root.children[i];
          if (part?.geometry?.type!==batches[i] || !part.isInstancedMesh ||
              !part.instanceColor || part.material!==root.children[0].material) break;
          part.updateWorldMatrix(false,false);
          const record=read(part,true);
          if (!record) break;
          const {info}=record;
          count+=record.count;
          verts+=record.count*info.vertices;
          faces+=record.count*info.indices;
          words+=record.words;
          size+=info.data?.length??0;
          if (records+i>=64 || count>2048 || words>out.length || size>8*1048576 ||
              verts>240000 || faces>1440000) break;
          parts.push(record);
        }
        if (parts.length===batches.length) {
          const inline=root.name==='KP inline skaters';
          if (level!=='mini') venues.push({start:at*4,inline});
          const dy=settings?.shift?.[Number(inline)];
          const shift=level!=='mini' && Number.isFinite(dy) && dy>=-.05 && dy<=0?dy:0;
          for (const part of parts) emit(part,shift);
        }
      } else if (root.name==='KP practice kart' && g.scene.visible && settings?.practice &&
                 g.scene.children.some(m=>m.name==='KP practice streets' && m.isMesh && m.visible && m.material?.visible)) {
        const rig=practice(root);
        if (!rig) continue;
        root.updateWorldMatrix(true,false);
        const kart=read(root,false,false,rig);
        if (kart) emit(kart);
      } else if (people.has(root.name)) {
        root.updateWorldMatrix(true,false);
        const person=read(root,false);
        if (person) emit(person);
      }
    }
    // Riders of the bicycles that transport-source.mjs draws. The browser keeps a realistic body in its own buffers and gives
    // others only the joints. rider.mjs builds the same person once, from the look, and here that model gets this moment's pose.
    const waiting=[],asked=[];
    for (const {person} of cycling(x,y,z,waiting)) {
      const model=riders.get(person.userData.look),{bones,boneInverses}=person.children.find(o=>o.name==='joints').skeleton;
      const list=carried(bones);
      if (records>=64 || total>=2048 || at+19+12*list.length>out.length ||
          vertices+model.vertices>240000 || indices+model.indices>1440000) continue;
      person.updateWorldMatrix(true,true);
      records++;total++;vertices+=model.vertices;indices+=model.indices;
      ids.set([model.id,1,list.length,0],at);
      matrix(at+4,person.matrixWorld,ox,oz);out.fill(1,at+16,at+19);at+=19;
      point.copy(person.matrixWorld).invert();
      for (const i of list) {
        matrix(at,bone.multiplyMatrices(point,bones[i].matrixWorld).multiply(boneInverses[i]),0,0);at+=12;
      }
    }
    for (const {person} of waiting.sort((a,b)=>a.d-b.d).slice(0,5)) {
      const look=person.userData.look,{bones}=person.children.find(o=>o.name==='joints').skeleton;
      riders.set(look,null);
      requests.set(++request,look);
      asked.push({key:request,look,joints:carried(bones).map(i=>bones[i].name)});
    }
    // Never let flowers displace a passenger, rider, or part of a rink.
    // Keep each original batch whole, including the sheared bank basis.
    const still=!at && !asked.length && edge.length>0;
    const previous=lastMargin;
    lastMargin=undefined;
    if (still && previous && previous.ox===ox && previous.oz===oz &&
        (x-previous.x)**2+(y-previous.y)**2+(z-previous.z)**2<64 &&
        previous.edge.length===edge.length && edge.every((r,i)=>{
          const p=previous.edge[i];
          return p.a===r.a && p.c===r.c && p.stamp===r.stamp && p.key===read(r.mesh,true,true)?.key;
        })) {
      lastMargin=previous;
      return {sameVerge:previous.revision};
    }
    for (const item of edge) {
      const part=withinRange(item,x,y,z) && read(item.mesh,true,true);
      if (part) {
        item.key=part.key;
        emit(part);
      }
    }
    if (still && records===edge.length) lastMargin={edge,x,y,z,ox,oz,revision:++revision};
    for (const k of shapes.keys()) if (!live.has(k)) shapes.delete(k);
    if (!at) return asked.length?{asked}:undefined;
    const result={models,poses:encode(new Uint8Array(packet,0,4*at)),...(asked.length && {asked})};
    if (lastMargin) result.verge=lastMargin.revision;
    if (venues.length) Object.assign(result,{venues,focus:[x-ox,y,z-oz]});
    return result;
  }
  // The answer to a request: a model, or false for a rider who could not be made. null asks again when the rider is next seen.
  globalThis.__koopRiderReady=(key,model)=>{
    const look=requests.get(key);
    if (!look) return;
    if (model===null) { riders.delete(look);requests.delete(key); } else riders.set(look,model);
  };
  globalThis.__koopActivities=(...args)=>{
    try { return frame(...args); }
    catch { shapes.clear();lastMargin=undefined;return undefined; }
  };
  globalThis.__koopActivities.clear=()=>{shapes.clear();lastMargin=undefined;};
  return true;
}
