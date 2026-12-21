import {prepareGrounds,surround,pavingHeight} from './palace-grounds.js';
import {prepareHall,installHall,releaseHall} from '../hall.js';
// Placement estimates in each existing landmark frame (metres, Y up).
// [asset, x, z, elevation, yaw, footprint half extents, model pivot, scale]
const sites={
  gwanghwamun:[['gwanghwamun',0,0,-.48,0,27,10]],
  'changdeokgung-donhwamun':[['donhwamun',0,0,.06,Math.PI/2,19,11,[-4.86,-7.08,-3.33]]],
  daehanmun:[['daehanmun',0,0,.06,1.3766,14,11,[0,.25,0]]],
  seokjojeon:[['seokjojeon',0,0,0,.017,33,24,[0,0,-3.1],[1,1,.97]]],
  changgyeonggung:[
    ['honghwamun',.45,65.3,-4.48,0,10.6,7],
    ['okcheongyo',0,39,-1.78,0,5.1,6.55,[0,.28,0],[1.22,1,1.35]],
    ['myeongjeongjeon',-.4,-65.3,.24,0,17,21]],
  'palace-gyeongbokgung':[
    ['gyeonghoeru',-70.74,24.74,-.95,-.034,22,20],
    ['heungnyemun',12,335.05,-1.25,Math.PI-.0417,11,8,[0,1.2,.3]]],
  'palace-changdeokgung':[
    ['changdeok-bridge',-124,129.99,-7,1.914,8,8,[6.8,-.76,-2.2]],
    ['injeongmun',-28.5,90.33,-4.55,Math.PI/2+.112,11,7,[3.1,-4.52,6.43]]],
  'palace-deoksugung':[
    ['junghwamun',-50.14,58.74,-3.5,-.2486,11,8],
    ['junghwajeon',-36.54,-5.16,.04,-.21354,19,21],
    ['deoksu-bridge',67.4,70.68,-3.94,-.191,4,4,[0,1.19,0]]]
};
// Relative, linear-light corrections for the game daylight rig. Night
// reference images guide silhouettes only. Preserve the time-of-day lights.
const finishes={
  // granite warmth/brightness, painted wood, brackets, ceramic tile
  gwanghwamun:[1.22,1.18,1.08,.91],
  heungnyemun:[1.14,1.44,1.12,.88],
  gyeonghoeru:[1.37,1.51,1.24,1.04],
  donhwamun:[1.53,1.39,1.21,1.06],
  injeongmun:[1.49,1.24,1.13,1.11],
  honghwamun:[1.45,1.87,1.66,1.21],
  myeongjeongjeon:[1.68,1.46,1.39,1.05],
  daehanmun:[1.40,1.67,1.44,1.02],
  junghwamun:[1.53,1.62,1.17,1.19],
  junghwajeon:[1.46,1.41,1.25,1.05],
  'changdeok-bridge':[1.34], 'deoksu-bridge':[1.96], okcheongyo:[1.92],
  fence:[1.19,1,1,.84], seokjojeon:[1.41]
};
function finish(name,m){
  const [stone,red,paint,tile]=finishes[name],id=m.name;
  const tint=(v,r,g,b)=>m.color.setRGB(v*r,v*g,v*b);
  if(name==='seokjojeon'){
    if(!/Lamp|Roof|Window|Glass/.test(id))tint(stone,1,1.015,1.03);
  }else if(name==='fence'){
    if(id==='Material #27')tint(stone,1,.96,.84);
    else tint(tile,1,.96,.92);
  }else if(!red||/stone|gidan|stair|step|dapdo|somae|GHM_(Wb|Ws|W0|3D|Gst|Fw)|KHL_Pillar/i.test(id)){
    tint(stone,1.12,1,.84);
    if(m.normalMap)m.normalScale.multiplyScalar(.83);
  }else if(/roof|giwa|GHM_Gw|GHM_Top/i.test(id)){
    tint(tile,1.05,1,.91);
    if(m.normalMap)m.normalScale.multiplyScalar(.72);
  }else if(/signboard|hangingborad|stela|throne|ilwol|baldachin/i.test(id)){
    tint(1.55,1.08,1,.92);
  }else if(/hanji|paper|whitewall/i.test(id)){
    tint(1.26,1.08,1,.91);
  }else if(/red|door|pillar|gate|HNM_Wood|GHM_Pole|KHL_Stair/i.test(id)){
    tint(red,1.16,.99,.83);
  }else if(/green|gongpo|gp0|changbang|boaji|purlin|buyeon|rafter|ceiling|soro|dori|jangyeo|beam|seokkalae|capital/i.test(id)){
    tint(paint,1.06,1.06,.94);
  }
  if(m.aoMap)m.aoMapIntensity=.46;
}

// Infill where a shared low-detail corridor was cut at triangle centroids.
// Only the short returns beyond the outermost columns are covered.
function connect(T,obj,name,ground){
  const wing=name==='heungnyemun'||name==='injeongmun';
  if(!wing&&name!=='deoksu-bridge')return;
  const parts=[],o=new T.Object3D();
  function block(x,y,z,w,h,d,color,angle=0){
    o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(angle,0,0);
    o.updateMatrix();parts.push([o.matrix.clone(),color]);
  }
  if(wing){
    const isH=name==='heungnyemun',root=new T.Group();
    if(!isH)root.rotation.y=-Math.PI/2;
    const edge=isH?8.1:8.25,end=isH?13:12.7,w=end-edge;
    for(const side of [-1,1]){
      const x=side*(edge+end)/2;
      block(x,-.24,0,w,1.06,2.2,0xb7ab98);
      block(x,1.97,0,w,3.4,.29,0xba7964);
      for(let j=0;j<4;j++)block(side*(edge+j*w/3),1.98,0,.23,3.53,.4,0x772e24);
      for(const y of [.41,1.22,3.46])block(x,y,0,w,.14,.43,0x803728);
      block(x,3.72,0,w,.33,1.12,0x325c4b);
      for(const s of [-1,1])block(x,4.01,s*.95,w,.16,2.16,0x404047,s*.39);
      block(x,4.48,0,w,.17,.34,0xbab2a0);
    }
    if(isH)root.position.z=-3.85;
    obj.add(root);obj=root;
  }else{
    // Follow the sampled ground at each paving joint, including the walk surface.
    // The lawn rises on the western bank. Ease the deck onto the paving.
    const deck=obj.children[0];
    deck.position.y+=.19;
    deck.rotation.z=-.043;
    obj.updateWorldMatrix(true,false);
    const point=new T.Vector3();
    const level=(x,z)=>{
      point.set(x,0,z).applyMatrix4(obj.matrixWorld);
      const sampled=ground(point.x,point.z)-obj.matrixWorld.elements[13];
      // Feather into the deck at both ends even on coarser terrain tiles.
      const t=Math.min(1,Math.max(0,(Math.abs(x)-3.5)/4));
      const bank=sampled+.13,edge=.22-.043*x;
      return Math.max(bank,edge*(1-t)+bank*t);
    };
    // Use the same interpolation for the visual deck and the walking surface.
    obj.userData.walkHeight=(x,z)=>Math.abs(x)<=3.5 ? .22-.043*x:level(x,z);
    const palette=[0xb2a38c,0xbcae97,0xc1b59f,0xb8ac98,0xafa28f];
    for(const s of [-1,1])for(let i=0;i<7;i++)for(let j=-2;j<=2;j++){
      const x=s*(3.5+(i+.5)*1.28),z=j*1.21;
      const a=level(x-.64,z),b=level(x+.64,z);
      block(x,(a+b)/2-.13,z,1.274,.26,1.204,palette[(i*3+j+2)%5]);
      const m=parts.at(-1)[0];m.elements[1]=b-a;
      m.elements[9]=level(x,z+.605)-level(x,z-.605);
    }
  }
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.91}),parts.length);
  parts.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(c));});
  mesh.name='palace-join-'+name;mesh.receiveShadow=true;mesh.castShadow=wing;obj.add(mesh);
}

export function loadHeritage(loader,name){
  return loader().then(l=>l.loadAsync('models/khs/'+name+'.glb')).then(({scene})=>{
    scene.name='khs-'+name;
    const done=new Set();
    scene.traverse(o=>{
      if(!o.isMesh)return;
      o.castShadow=o.receiveShadow=true;
      const m=o.material;
      if(!m.map)throw Error('Missing heritage texture '+name+'/'+m.name);
      // Keep the plaque in front of the lower eave from courtyard eye level.
      if(name==='heungnyemun'&&m.name==='M_HNM_Signboard'){
        o.position.z-=1.15/o.parent.scale.z;
        o.position.y-=2.3/o.parent.scale.y;
      }
      if(!done.has(m)){finish(name,m);done.add(m);}
      m.map.anisotropy=8;
      if(m.normalMap)m.normalMap.anisotropy=4;
      if(m.roughnessMap)m.roughnessMap.anisotropy=4;
      o.material.shadowSide=0;
    });
    return scene;
  });
}
// Preserve surrounding halls, courtyards, lights and gardens in shared meshes.
// Rebuild the index only on a detail transition, never on ordinary frames.
function swap(T,e){
  const group=e.nearGroup,active=e.khs.filter(s=>s.obj);
  for(const o of group.children){
    if(!o.isMesh)continue;
    const g=o.geometry,p=g.attributes.position;
    if(!o.khsIndex)o.khsIndex={base:g.index};
    const {base}=o.khsIndex;
    if(!active.length){g.setIndex(base);g.setDrawRange(0,Infinity);continue;}
    if(['gwanghwamun','daehanmun','changdeokgung-donhwamun'].includes(e.id)){
      g.setDrawRange(0,0);continue;
    }
    o.updateMatrix();
    const out=[],v=new T.Vector3(),count=base?base.count:p.count;
    for(let k=0;k<count;k+=3){
      const a=base?base.getX(k):k,b=base?base.getX(k+1):k+1,c=base?base.getX(k+2):k+2;
      v.set((p.getX(a)+p.getX(b)+p.getX(c))/3,(p.getY(a)+p.getY(b)+p.getY(c))/3,(p.getZ(a)+p.getZ(b)+p.getZ(c))/3).applyMatrix4(o.matrix);
      if(!active.some(({spec:[name,x,z,,yaw,w,d]})=>{
        const dx=v.x-x,dz=v.z-z,cs=Math.cos(yaw),sn=Math.sin(yaw);
        const u=Math.abs(dx*cs-dz*sn),along=dx*sn+dz*cs;
        // Remove the old plain markers and path strips, preserving the side galleries.
        if(name==='myeongjeongjeon'&&along>=17&&along<61&&u<6.1)return true;
        if(name==='junghwajeon'&&along>=21&&along<55&&u<6.2)return true;
        return u<w && Math.abs(along)<d && name!=='deoksu-bridge';
      }))out.push(a,b,c);
    }
    // Reuse the GPU index buffer during repeated near/far switches.
    const pool=o.khsIndex.pool??=new T.BufferAttribute(new Uint32Array(count),1);
    pool.array.set(out);pool.needsUpdate=true;
    g.setIndex(pool);g.setDrawRange(0,out.length);
  }
}
export function heritageStream(T,loader,free,ground,source,surface,garden){
  let bridge=null;
  const local=new T.Vector3();
  function platformAt(x,z,ceiling){
    const paving=pavingHeight(x,z,ceiling);
    if(!bridge)return paving;
    const m=bridge.matrixWorld.elements;
    if(Math.abs(x-m[12])>16||Math.abs(z-m[14])>16)return paving;
    bridge.worldToLocal(local.set(x,m[13],z));
    const u=local.x,v=local.z;
    if(Math.abs(u)>12.46||Math.abs(v)>3.025)return paving;
    const y=m[13]+bridge.userData.walkHeight(u,v);
    return y<=ceiling?Math.max(y,paving):paving;
  }
  function release(obj){
    obj.userData.releaseGrounds?.();
    if(bridge===obj)bridge=null;
    obj.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
    releaseHall(obj);obj.removeFromParent();free(obj);
  }
  function clear(e){
    if(!e.khs)return;
    for(const s of e.khs)if(s.obj){release(s.obj);}
    e.khs=null;
  }
  function update(e,dx,dz){
    if(!sites[e.id]||!e.nearLoaded)return;
    const group=e.nearGroup,cs=Math.cos(group.rotation.y),sn=Math.sin(group.rotation.y);
    const slots=e.khs??=sites[e.id].map(spec=>({spec}));
    for(const s of slots){
      const [name,x,z,y,yaw,,,pivot=[0,0,0],scale=[1,1,1]]=s.spec;
      const r=Math.hypot(dx+x*cs+z*sn,dz-x*sn+z*cs);
      if(r>185&&s.obj){
        release(s.obj);s.obj=null;swap(T,e);
      }
      if(r>138||s.obj||s.busy||performance.now()<s.retry)continue;
      s.busy=true;
      Promise.all([prepareGrounds(),prepareHall()]).then(()=>loadHeritage(loader,name)).then(model=>{
        if(e.khs!==slots){free(model);return;}
        const obj=new T.Group();obj.position.set(x,y,z);obj.rotation.y=yaw;obj.scale.set(...scale);
        // Match the existing sloping walkway in its survey frame.
        if(name==='changdeok-bridge'){
          obj.rotation.y=1.674;obj.rotateX(-Math.atan(.268));obj.rotateY(.24);
        }
        if(name==='okcheongyo')obj.rotateX(.15);
        model.position.set(...pivot).multiplyScalar(-1);
        installHall(name,model);obj.add(model);group.add(obj);s.obj=obj;
        connect(T,obj,name,ground);
        if(name==='deoksu-bridge')bridge=obj;
        swap(T,e);
        obj.userData.releaseGrounds=surround(T,obj,name,source,surface,garden);
      }).catch(err=>{s.retry=performance.now()+30000;console.warn('KHS',name,err);}).finally(()=>{s.busy=false;});
    }
  }
  return {update,clear,platformAt};
}
