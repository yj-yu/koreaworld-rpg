// Installed only in the local PC process, after SCN1 negotiation. A scene
// supplies drawables and light values, never executable code, HTML or saves.
// The source keeps its route, doors, simulation, camera and all input logic.
export function installScenes(dome=false) {
  const g=globalThis.__game,T=g?.THREE;
  if (!T || !g.st || !g.camera) return false;
  const world=new T.Matrix4(),instance=new T.Matrix4(),rotation=new T.Quaternion();
  const scale=new T.Vector3(),origin=new T.Vector3(),translation=new T.Vector3();
  let slots=new WeakMap(),shapes=new WeakMap(),plates=new WeakMap();
  let serial=0,next=0,active=false,observed,commuters,draw,installed;
  const queued=new Map();
  let field;
  let prepared,signs,room;
  const warm=new Set();
  const published=new Map();
  const id=()=>{
    if (next>=0x7fffffff) throw Error('Scene id overflow');
    return ++next;
  };
  function clear() {
    if (!active) return;
    active=false;
    queued.clear();
    warm.clear();
    prepared=signs=undefined;
    slots=new WeakMap(); shapes=new WeakMap(); plates=new WeakMap();
    commuters=undefined;
  }
  function follow(npc) {
    if (!npc || npc===observed || typeof npc.metroGuests!=='function') return;
    release();
    draw=npc.metroGuests;
    // Keep only a reference to the transient draw list. The controller
    // empties this same array before every render. Never call draw twice.
    installed=npc.metroGuests=function(dt,records) {
      const value=draw.apply(this,arguments);
      commuters=value ? records : undefined;
      return value;
    };
    observed=npc;
  }
  function release() {
    if (observed && observed.metroGuests===installed) observed.metroGuests=draw;
    observed=commuters=undefined;
  }
  // A short exchange at the open doorway, timed by the space left
  // between the two travellers, not by a second station clock. Only
  // use this frame's passengers and its private copies of their poses.
  function passDoors(faces) {
    if(!commuters || faces.size<2) return;
    const leaving=[],waiting=[];
    for(const q of commuters) {
      const a=q.lk, f=faces.get(a), at=q.at;
      if(!f || !q.platform || !at?.frame || q.held || q.lifted || q.scared ||
          a.sit || a.shv || a.act || a.say || a.chat || a.nodWeight>0 || a.wv>0 ||
          Math.abs(f[1])>.23 || Math.abs(f[3])>.55) continue;
      if(q.mode==='walk' && Math.cos(at.turn)<-.85) leaving.push(q);
      if(q.mode==='stand' && at.turn===0) waiting.push(q);
    }
    function smooth(x) {
      x=Math.min(1,Math.max(0,x));
      return x*x*(3-2*x);
    }
    for(const q of leaving) for(const p of waiting) {
      // Doors are at least 4.8 m apart. Skip the second waiting lane,
      // opposite platform and anyone who has already started forward.
      if(q.at.frame!==p.at.frame) continue;
      const x=p.at.x-q.at.x, z=q.at.z-p.at.z;
      if(!(x>.4 && x<1 && z>.1 && z<3.4)) continue;
      const a=faces.get(q.lk), b=faces.get(p.lk);
      const angle=Math.atan2(x,z), seed=((q.lk.hs0^p.lk.hs0)>>>0)%17/17;
      // Some pass without looking back. A glance may be returned
      // with only a smile, or a small bow as well.
      if(seed>.82) continue;
      const glance=smooth((3.4-z)/.92)*smooth((z-.67)/1.08);
      const reply=seed>=.65 ? 0 : smooth((2.88-.34*seed-z)/.87)*smooth((z-.1)/1.07);
      // Ease back before passing. Looking a little ahead beats trying
      // to keep the other person centred even when shoulder to shoulder.
      a[1]-=Math.min(.44,a[1]+angle+q.at.turn-Math.PI)*glance*(.7+.2*seed);
      b[1]-=Math.min(.5,b[1]+angle)*reply*(.86-.18*seed);
      if(a[3]>=0) a[3]+=.056*glance;
      if(b[3]>=0) b[3]+=.094*reply;
      // A little inclination after meeting their gaze. FAC1 stores
      // forward and backward spine angles in different half ranges.
      const s=(z-1.38+.21*seed)/.56;
      if(seed<.4 && Math.abs(s)<1) {
        const bend=(b[2]<.5?-b[2]*.14:(b[2]-.5)*.44)+(.024+.016*seed)*smooth(1-Math.abs(s));
        b[2]=bend<0 ? -bend/.14 : Math.min(1,.5+bend/.44);
      }
      break;
    }
  }
  function request(record,distance) {
    // Hidden chunks expire independently. A prefetched sibling may still be live.
    if (serial-record.last>90) { record.id=id(); record.sent=false; }
    if (!record.sent) {
      record.priority=record.last===serial?Math.min(record.priority,distance):distance;
      queued.set(record.id,record);
    }
    record.last=serial;
    return record.id;
  }
  function plate(mesh,map,dist,kit=false) {
    // The sports sheet can only come from rig(), never a scene scan.
    // Ignore unrelated canvases before waking a texture.
    const badge=kit && mesh.name==='kbo-diamond';
    const hall=mesh.name==='metro-hall-prints',fascia=mesh.name==='metro-station-fascia';
    if (!badge && !hall && !fascia && !mesh.name.startsWith('metro-sign-')) return 0;
    if (!map?.isCanvasTexture) return 0;
    const mat=mesh.material;
    if (hall && (!mat.isMeshBasicMaterial || mat.toneMapped)) return 0;
    if (fascia && (!mat.isMeshStandardMaterial || mat.emissiveMap!==map)) return 0;
    const canvas=map.image;
    if (!canvas || canvas.isConnected!==false || canvas.tagName!=='CANVAS' ||
        !canvas.width || !canvas.height || canvas.width>4096 || canvas.height>2048 ||
        canvas.width*canvas.height>2097152) return 0;
    if (badge && (canvas.width!==256 || canvas.height!==192)) return 0;
    if (hall) {
      const {position,uv}=mesh.geometry.attributes;
      if (canvas.width!==1024 || canvas.height!==560 || mesh.isInstancedMesh ||
          position.count%4 || uv?.itemSize!==2 || uv.count!==position.count ||
          mesh.geometry.index?.count!==position.count*1.5) return 0;
    }
    if (fascia && (canvas.width!==896 || canvas.height!==128)) return 0;
    let data=plates.get(map);
    // A station sign repaints one canvas. Reassigning Texture.image does
    // not bump its version, so also pin the source throughout the upload.
    if (data && data.canvas!==canvas) return 0;
    if (!data || data.version!==map.version) {
      data={id:id(),map,canvas,version:map.version,width:canvas.width,height:canvas.height,
        bytes:16+canvas.width*canvas.height*4};
      plates.set(map,data);
    }
    return request(data,dist+25);
  }
  function material(mesh,mat) {
    // Use only the authored footprint batch. Never transfer shader code.
    if (mat.isShaderMaterial && mesh.isInstancedMesh && mesh.name==='metro-foot-shadows') return 5;
    if (mat.map) return 3;
    if (mat.isMeshStandardMaterial) return mat.transparent?1:0;
    if (mat.isMeshBasicMaterial) return mesh.geometry.attributes.section?4:2;
    return -1;
  }
  function shape(mesh,mat) {
    const geo=mesh.geometry, {position:p,normal:n,uv,color:c,section,daylight}=geo.attributes;
    if (!p || p.itemSize!==3 || p.count<3) return;
    // metro-tunnel.sweep emits one indexed mesh for the whole run. Only
    // that source uses independent consecutive quads on both tracks.
    const span=30720,split=mesh.name==='metro-track' && p.count>span;
    if (!split && p.count>240000) return;
    if (split && (!section || mesh.isInstancedMesh ||
        !geo.index || geo.drawRange.start || p.count%4)) return;
    const start=geo.drawRange.start;
    const count=Math.min(geo.drawRange.count,(geo.index?.count??p.count)-start);
    if (!Number.isInteger(start) || start<0 || count<3 || count%3 || count>1440000) return;
    if (split && count!==p.count*1.5) return;
    const {r,g,b}=mat.color??{r:.046,g:.06,b:.074};
    // The same unit panel can be drawn by two different finish materials.
    let byMaterial=shapes.get(geo);
    if (!byMaterial) shapes.set(geo,byMaterial=new WeakMap());
    let data=byMaterial.get(mat);
    // Versions change only when the source really replaces an attribute.
    const coat=!!mat.userData?.metroPlatform;
    const signature=[p.version,n?.version,uv?.version,c?.version,geo.index?.version,
      coat,section?.version,daylight?.version,
      start,count,mat.side,mat.vertexColors,r,g,b,mat.map?.flipY].join('/');
    if (!data || data.signature!==signature || data.position!==p || data.normal!==n ||
        data.uv!==uv || data.colour!==c || data.index!==geo.index ||
        data.section!==section || data.daylight!==daylight) {
      const gain=Math.max(1,r,g,b);
      data={id:id(),signature,position:p,normal:n,uv,colour:c,index:geo.index,
        origin:new T.Vector3().fromBufferAttribute(p,0),gain,base:[r/gain,g/gain,b/gain],
        coat,section,daylight,tinted:mat.vertexColors,flip:mat.map?.flipY,start,count,side:mat.side,
        bytes:16+56*p.count+4*count*(mat.side===T.DoubleSide?2:1)};
      if (split) {
        // 30,720 vertices including both windings fit a 2 MiB upload.
        const parts=[];
        for (let first=0;first<p.count;first+=span) {
          const vertices=Math.min(span,p.count-first);
          const indices=vertices*1.5;
          parts.push({...data,id:id(),first,vertices,start:first*1.5,count:indices,
            // Exact centimetres at the kilometre origin avoid rounding
            // both the pose and the local vertex at opposite ends of a run.
            origin:new T.Vector3().fromBufferAttribute(p,first).round(),
            bytes:16+56*vertices+4*indices*(mat.side===T.DoubleSide?2:1)});
        }
        data.parts=parts;
      }
      byMaterial.set(mat,data);
    }
    return data;
  }
  // The hall already owns the train and platform before the stairs come
  // into view. Queue static geometry once behind the visible scene. Do not
  // touch visibility, schedule extra sim steps or read hidden sign canvases.
  function anticipate(scene) {
    if (prepared===scene) return;
    prepared=scene;
    warm.clear();
    let bytes=0;
    function gather(mesh) {
      if (warm.size>=256 || mesh.name==='mp-peers' || mesh.name==='metro-citizens') return;
      if (mesh.isMesh && !mesh.isSkinnedMesh && !mesh.isBatchedMesh) {
        const mat=mesh.material;
        if (mat?.visible && !mat.map && (mat.isMeshStandardMaterial || mat.isMeshBasicMaterial)) {
          const data=shape(mesh,mat);
          if (data) for (const part of data.parts || [data]) {
            if (warm.size>=256 || warm.has(part) || bytes+part.bytes>32*1024*1024) continue;
            warm.add(part);
            bytes+=part.bytes;
          }
        }
      }
      for (const child of mesh.children) gather(child);
    }
    gather(scene);
  }
  function collect(scene,ox,oz,flags) {
    ++serial;
    active=true;
    const rows=[];
    let sky=0,key=0;
    const eye=g.camera.position;
    scene.updateMatrixWorld();
    function visit(mesh) {
      if (!mesh.visible || mesh.name==='mp-peers' || mesh.name==='metro-citizens') return;
      if (mesh.isHemisphereLight) sky+=mesh.intensity;
      if (mesh.isDirectionalLight) key=Math.max(key,mesh.intensity);
      if (mesh.isMesh && !mesh.isSkinnedMesh && !mesh.isBatchedMesh) {
        const mat=mesh.material;
        const kind=mat?.visible && mat.opacity>.01?material(mesh,mat):-1;
        const data=kind>=0 && shape(mesh,mat);
        if (data) {
          let refs=slots.get(mesh);
          if (!refs) slots.set(mesh,refs=[]);
          const instances=mesh.isInstancedMesh?mesh.count:(data.parts?.length??1);
          if (instances+rows.length>4096) throw Error('Scene exceeds draw limit');
          for (let i=0;i<instances;i++) {
            world.copy(mesh.matrixWorld);
            if (mesh.isInstancedMesh) {
              mesh.getMatrixAt(i,instance); world.multiply(instance);
            }
            world.decompose(translation,rotation,scale);
            if (!(Math.min(scale.x,scale.y,scale.z)>.00001)) continue;
            const part=data.parts?.[i]??data;
            origin.copy(part.origin).applyMatrix4(world);
            const d=origin.distanceToSquared(eye);
            const panel=kind===3?plate(mesh,mat.map,d):0;
            if (kind===3 && !panel) continue;
            // Three (+east, up, south) to Unreal (+north, east, up).
            // Quaternions are axial, so the reflection changes their sign.
            rows.push([refs[i]??=id(),request(part,kind===3?d:d*.001),panel,kind,
              (oz-origin.z)*100,(origin.x-ox)*100,origin.y*100,
              rotation.z,-rotation.x,-rotation.y,rotation.w,scale.z,scale.x,scale.y,
              data.gain,mat.roughness??1]);
          }
        }
      }
      for (const child of mesh.children) visit(child);
    }
    visit(scene);
    anticipate(scene);
    for (const record of warm) request(record,Number.MAX_SAFE_INTEGER);
    for (const [k,item] of queued) if (item.last!==serial) queued.delete(k);
    const sample={flags,sky,key,rows,pending:queued.size>0};
    if (!(serial%30) && warm.size) sample.keep=Array.from(warm,r=>r.id);
    return sample;
  }
  function lettering(groups,ox,oz) {
    ++serial;
    if (!signs || signs.source!==groups) {
      clear();
      active=true;
      if (groups.length>48) throw Error('Too many stop sheets');
      signs={source:groups,items:groups.map(item=>{
        const {position,normal,uv,index,raster,bytes}=item;
        if (position.count>80000 || bytes>16+4*2097152) throw Error('Stop sheet exceeds size');
        const origin=new T.Vector3().fromBufferAttribute(position,0);
        const mesh={id:id(),origin,position,normal,uv,index,side:T.FrontSide,base:[1,1,1],
          start:0,count:index.count,bytes:16+56*position.count+4*index.count};
        const panel={id:id(),raster,bytes};
        return {slot:id(),mesh,panel};
      })};
    }
    const rows=signs.items.map(({slot,mesh,panel})=>{
      const p=mesh.origin;
      return [slot,request(mesh,0),request(panel,1),3,(oz-p.z)*100,(p.x-ox)*100,p.y*100,
        0,0,0,1,1,1,1,1,.5];
    });
    return {labels:true,flags:1,sky:0,key:0,rows,pending:queued.size>0};
  }
  function tour(control,ox,oz) {
    const interior=control?.indoor?.();
    if (interior?.kind!=='hall' || !interior.scene?.isScene) return;
    const scene=interior.scene;
    if (room?.scene!==scene) {
      const bowl=scene.getObjectByName('gocheok-vault')?.parent;
      const sky=scene.children.find(m=>m.isHemisphereLight);
      if (!bowl || !sky || !bowl.getObjectByName('gocheok-turf')) return;
      bowl.updateWorldMatrix(true,false);
      const a=bowl.matrixWorld.elements;
      if (a.some((x,i)=>i<12 && x!==(i%5===0?1:0))) return;
      const seats=bowl.children.reduce((n,m)=>n+
        (m.isInstancedMesh && m.name.startsWith('gocheok-seats-') ? m.count : 0),0);
      if (!seats) return;
      room={scene,sky,seats,x:a[12],y:a[13],z:a[14]};
    }
    const seated=!!control.netPose?.()?.sit;
    const hidden=g.cj?.fp || g.st.camDist<=.45;
    return {flags:(hidden?2:0)|(seated?4:0),sky:room.sky.intensity,
      centre:[room.x-ox,room.y,room.z-oz],seats:room.seats};
  }
  function sample(ox,oz) {
    const t=g.st.metro,view=t?.cross?.view || t?.view;
    if (dome && !t && g.st.mode==='walk' && g.st.home?.active &&
        g.st.home.K?.site?.id==='gocheok') {
      if (active) {clear();release();}
      const hall=tour(g.st.seat,ox,oz);
      if (hall) return {flags:hall.flags,hall};
    }
    room=undefined;
    if (!view?.scene?.isScene || g.st.mode!=='walk') {
      if (!t && globalThis.__koopStopLetters) {
        if (active && !signs) { clear();release(); }
        const groups=globalThis.__koopStopLetters();
        if (groups?.length) return lettering(groups,ox,oz);
      }
      if (active) {clear();release();}
      return;
    }
    if (signs) clear();
    follow(g.npc);
    const exterior=(t.streetView || t.outdoor || t.ride?.daylight) && !t.cross;
    return collect(view.scene,ox,oz,(exterior?1:0)|(t.hideSelf?2:0)|(t.ride?.seated?4:0));
  }
  function build(item) {
    const out=new ArrayBuffer(item.bytes);
    const u=new Uint32Array(out),v=new Float32Array(out);
    if (item.raster) {item.raster(out);return out;}
    if (item.map) {
      const canvas=item.map.image;
      if (item.canvas!==canvas || item.version!==item.map.version || canvas.isConnected!==false ||
          item.width!==canvas.width || item.height!==canvas.height) return;
      const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height);
      u.set([0x3147534b,canvas.width,canvas.height,4]); // KSG1, RGBA8
      new Uint8Array(out,16).set(pixels.data);
      return out;
    }
    const {position:p,normal:n,colour:c,uv,base,origin:a,side,index,start,count}=item;
    const reverse=side===T.BackSide,sign=reverse?-1:1;
    const total=side===T.DoubleSide?2*count:count;
    const first=item.first??0,vertices=item.vertices??p.count;
    u.set([0x314d574b,vertices,total,14]); // Existing KWM1 layout.
    let at=4;
    for (let i=first;i<first+vertices;i++) {
      v[at++]=(a.z-p.getZ(i))*100;
      v[at++]=(p.getX(i)-a.x)*100;
      v[at++]=(p.getY(i)-a.y)*100;
      v[at++]=n?-n.getZ(i)*sign:0;
      v[at++]=n?n.getX(i)*sign:0;
      v[at++]=n?n.getY(i)*sign:1;
      if (item.joints) {
        v[at++]=item.joints.getX(i);
        v[at++]=Math.max(0,-item.wave.getX(i));
        // UV0 is the joint and stadium light. UV1 is spare. The source
        // uses negative U for all of the unprinted sports equipment.
        const x=uv?.getX(i)??-1;
        v[at++]=x;
        v[at++]=x<0 ? -1 : item.flip ? 1-uv.getY(i) : uv.getY(i);
      } else if (item.section) {
        // Sweep distance, lateral offset, height and daylight are authored
        // by the track builder, including on curved and elevated sections.
        v[at++]=item.section.getX(i); v[at++]=item.section.getY(i);
        v[at++]=item.section.getZ(i); v[at++]=item.daylight?.getX(i)??0;
      } else if (item.coat && uv && n) {
        // Use the station shader's projection. Grain must travel with a
        // carriage instead of sliding across it as the origin changes.
        const finish=uv.getX(i),y=p.getY(i)-uv.getY(i);
        v[at++]=finish; v[at++]=y;
        if (finish===15 || finish===16) {
          v[at++]=(Math.atan2(n.getZ(i),n.getX(i))/(2*Math.PI)+.5)*2.28;
          v[at++]=y;
        } else if (Math.abs(n.getY(i))>.66 || finish>=18) {
          v[at++]=p.getX(i); v[at++]=p.getZ(i);
        } else {
          v[at++]=Math.abs(n.getX(i))>.66?p.getZ(i):p.getX(i);
          v[at++]=y;
        }
      } else {
        v[at++]=uv?.getX(i)??0;
        v[at++]=item.flip?1-uv.getY(i):uv?.getY(i)??0;
        at+=2;
      }
      const tint=item.tinted && c;
      v[at++]=base[0]*(tint?c.getX(i):1);
      v[at++]=base[1]*(tint?c.getY(i):1);
      v[at++]=base[2]*(tint?c.getZ(i):1);
      v[at++]=1;
    }
    for (let j=0;j<count;j+=3) {
      const i=j+start;
      const a=index?index.getX(i)-first:i,b=index?index.getX(i+1)-first:i+1,c=index?index.getX(i+2)-first:i+2;
      if (item.vertices && (Math.min(a,b,c)<0 || Math.max(a,b,c)>=vertices)) throw Error('Invalid track quad');
      u[at++]=a; u[at++]=reverse?c:b; u[at++]=reverse?b:c;
      if (side===T.DoubleSide) {u[at++]=a;u[at++]=c;u[at++]=b;}
    }
    return out;
  }
  async function drain(available) {
    if (available) {
      published.clear();
      for (const [size,hash] of available) {
        if (!published.has(size)) published.set(size,new Set());
        published.get(size).add(hash);
      }
    }
    const pending=[...queued.values()].sort((a,b)=>a.priority-b.priority);
    const batch=[];
    let total=0;
    for (const item of pending) {
      if (total && total+item.bytes>2097152) break;
      const data=build(item);
      queued.delete(item.id);
      if (!data) continue;
      item.sent=true;
      batch.push([item.id,data]);
      total+=item.bytes;
    }
    if (!batch.length) return;
    // Alighting rebuilds the Three scene, even for the same train. Match
    // identical blobs before compressing and sending them over the link.
    // Only examine sizes present in the private receiver's current cache.
    const group=[],aliases=[];
    const matches=await Promise.all(batch.map(async([,bytes])=>{
      const known=published.get(bytes.byteLength);
      if (!known || !globalThis.crypto?.subtle) return;
      const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
      const hex=Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('');
      if (known.has(hex)) return hex;
    }));
    for (let i=0;i<batch.length;i++) {
      if (matches[i]) aliases.push([batch[i][0],matches[i]]);
      else group.push(batch[i]);
    }
    if (!group.length) return {aliases,items:[],data:''};
    const stream=new Blob(group.map(r=>r[1])).stream().pipeThrough(new CompressionStream('gzip'));
    const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
    let data;
    if (bytes.toBase64) data=bytes.toBase64();
    else {
      const parts=[];
      for (let i=0;i<bytes.length;i+=16384)
        parts.push(String.fromCharCode(...bytes.subarray(i,i+16384)));
      data=btoa(parts.join(''));
    }
    return {data,aliases,items:group.map(([k,b])=>[k,b.byteLength])};
  }
  globalThis.__koopScenes={drain,clear,release,passDoors,
    endMatch() {
      if (field) queued.delete(field.id);
      field=undefined;
    },
    rig(mesh,badges=false) {
      // Reuse the bounded KWM1 uploader. Each vertex belongs to one
      // source joint. UE handles the reverse faces in the material.
      const raw=shape(mesh,mesh.material);
      if (!raw || raw.parts) return;
      if (field?.raw!==raw) {
        if (field) queued.delete(field.id);
        const {skinIndex:joints,aWave:wave}=mesh.geometry.attributes;
        field={...raw,id:id(),raw,sent:false,joints,wave,origin:new T.Vector3(),side:T.FrontSide,
          bytes:16+56*raw.position.count+4*raw.count};
      }
      const map=mesh.material.map;
      const print=badges && map ? plate(mesh,map,0,true) : 0;
      return {asset:request(field,0),pending:!field.sent || !!print && !plates.get(map).sent,
        ...(print && {print})};
    },
    sample(ox,oz) {
      try { return sample(ox,oz); }
      catch { release(); clear(); delete globalThis.__koopScenes; console.warn('Unsupported secondary scene'); }
    },
    get guests(){
      // stepGuest keeps its cached rig when a passenger moves offstage.
      // Never draw that old pose at the previous door.
      return commuters?.filter(q=>q.lk && Number.isFinite(q.y) && q.y!==-1e4).map(q=>q.lk)??[];
    }};
  return true;
}
