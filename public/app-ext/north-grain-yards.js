import { footprint } from './north-display-kit.js';
import { yardPaint } from './north-grain-paint.js';
import { addCourt, courtKit } from './north-grain-models.js';
import { contacts } from './north-grain-soil.js';

function index(buf){
  // KGY1. Centre (dm, cm, dm), heading in turns / 65536, two signed
  // slopes in units of 1/500 and a layout number.
  function invalid(){
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unreadable farmyards');
  }
  if(buf.byteLength<21||(buf.byteLength-4)%17)invalid();
  const v=new DataView(buf),cells=new Map();
  if(v.getUint32(0)!==0x4b475931)invalid();
  for(let i=4;i<buf.byteLength;i+=17){
    const x=v.getInt32(i,true)*.1,z=v.getInt32(i+8,true)*.1;
    const k=Math.floor(x/256)*8192+Math.floor(z/256);
    if(v.getUint8(i+16)>2)invalid();
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push(i);
  }
  return (x,z)=>{
    const found=[];
    for(let i=Math.floor((x-136)/256);i<=Math.floor((x+136)/256);i++){
      for(let j=Math.floor((z-136)/256);j<=Math.floor((z+136)/256);j++){
        const group=cells.get(i*8192+j);
        if(!group)continue;
        for(const at of group){
          const u=v.getInt32(at,true)*.1,w=v.getInt32(at+8,true)*.1;
          const d=(u-x)**2+(w-z)**2;
          if(d>=136**2)continue;
          found.push({at,x:u,z:w,d,y:v.getInt32(at+4,true)*.01,
            angle:v.getUint16(at+12,true)*360/65536,
            sx:v.getInt8(at+14)/500,sz:v.getInt8(at+15)/500,kind:v.getUint8(at+16)});
        }
      }
    }
    return found.sort((a,b)=>a.d-b.d);
  };
}

// Keep verticals upright. Shear the bases, the mat and the contact
// shadows onto one plane. Tilt the collision bases by the same amount.
function stand(T,g,p,year){
  const {x,y,z,sx,sz,angle,kind}=p;
  const r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const seed=(Math.imul(Math.round(x*10),2654435761)^Math.imul(Math.round(z*10),67867967))>>>0;
  const flip=seed&1024?-1:1;
  const start=g.count,blocks=addCourt(g,kind,year,seed);
  const frame=new T.Matrix4().set(c*flip,0,-s,x,(c*sx+s*sz)*flip,1,c*sz-s*sx,y,s*flip,0,c,z,0,0,0,1);
  const hits=blocks.map(([u,v,facing,w,d,top])=>{
    const a=c*u*flip-s*v,b=s*u*flip+c*v;
    const base={x:x+a,y:y+sx*a+sz*b,z:z+b,angle:angle+flip*facing};
    return footprint(base,w/2,-d/2,d/2,top);
  });
  return {p,frame,flip,year,hits,start,end:g.count};
}

// Write all nearby yards into one vertex buffer. Anchor it at a yard
// instead of the world origin so a cob or a spoke stays sharp. Normals
// follow the inverse transpose of each shear. Reverse mirrored faces.
function batch(T,scene,material,visible){
  const g=courtKit(T);
  for(const [at,{p,year}] of visible)visible.set(at,stand(T,g,p,year));
  const first=visible.values().next().value;
  const geometry=g.finish(),mesh=new T.Mesh(geometry,material);
  mesh.matrixAutoUpdate=false;
  mesh.receiveShadow=true;
  if(visible.size===1){
    mesh.matrix.copy(first.frame);
    mesh.name='KP farmyard '+first.p.kind;
  }else{
    mesh.name='KP farmyard group';
    const {x,y,z}=first.p;
    mesh.matrix.makeTranslation(x,y,z);
    const {position,normal}=geometry.attributes;
    const idx=geometry.index.array,v=new T.Vector3(),m=new T.Matrix4(),n=new T.Matrix3();
    let j=0;
    for(const {frame,flip,start,end} of visible.values()){
      m.makeTranslation(-x,-y,-z).multiply(frame);
      n.getNormalMatrix(m);
      for(let i=start;i<end;i++){
        v.fromBufferAttribute(position,i).applyMatrix4(m);
        position.setXYZ(i,v.x,v.y,v.z);
        v.fromBufferAttribute(normal,i).applyNormalMatrix(n);
        normal.setXYZ(i,v.x,v.y,v.z);
      }
      // The workshop appends triangles in vertex order.
      for(;j<idx.length&&idx[j]<end;j+=3){
        if(flip<0){
          const b=idx[j+1];idx[j+1]=idx[j+2];idx[j+2]=b;
        }
      }
    }
    geometry.computeBoundingBox();geometry.computeBoundingSphere();
  }
  mesh.matrixWorldNeedsUpdate=true;
  scene.add(mesh);
  return ()=>{
    mesh.removeFromParent();
    globalThis.__koopRest?.discard?.(geometry);
    geometry.dispose();
  };
}

export function grainYards({T,scene,buf,blocked}){
  let nearby=index(buf),owner,material,drop,soil,hits=[],active=new Map();
  let px=Infinity,pz=Infinity,step=9,next=0;
  function clearHits(){
    if(hits.length)owner.removeExtra(hits);
    hits=[];owner=null;
  }
  function release(){
    drop?.();drop=null;
    soil?.dispose();soil=null;
    material?.map.dispose();
    material?.dispose();material=null;
  }
  function update(pos,collider,season){
    if(!nearby)return;
    const {x,z}=pos,now=Date.now();
    const year=p=>season?.(now,37.5665-p.z/110950,p.y)?.k||'summer';
    if(owner===collider&&(x-px)**2+(z-pz)**2<step){
      if(!active.size||now<next)return;
      next=now+500;
      let changed=false;
      for(const item of active.values())if(item.year!==year(item.p))changed=true;
      if(!changed)return;
    }
    const same=owner===collider;
    clearHits();
    owner=collider;
    px=x;pz=z;next=now+500;step=9;
    const visible=new Map();
    for(const p of nearby(x,z)){
      const prev=same&&active.get(p.at);
      const local=p.d<3.2**2;
      // Never spawn a sheaf under the player or trap their feet when
      // loose grain becomes a stack of full sacks at season change.
      if(local&&!prev){step=.36;continue;}
      if(blocked(p.x,p.z,2.65)||Number.isFinite(collider.roadAt?.(p.x,p.z))||
        collider.push?.({x:p.x,z:p.z},2.38,p.y+.4))continue;
      const k=year(p);
      let item;
      if(prev&&(prev.year===k||local)){
        item=prev;
        if(local&&prev.year!==k)step=.36;
      }else{
        item={p,year:k};
      }
      visible.set(p.at,item);
      // A nearer rejected candidate must not evict a valid yard.
      if(visible.size===3)break;
    }
    if(!visible.size){active.clear();release();return;}
    let changed=visible.size!==active.size;
    for(const [at,item] of visible)if(active.get(at)!==item)changed=true;
    if(changed){
      drop?.();
      material??=new T.MeshLambertMaterial({map:yardPaint(T),alphaTest:.45,side:T.DoubleSide,vertexColors:true});
      drop=batch(T,scene,material,visible);
      active=visible;
      soil??=contacts(T,scene);
      soil.fill(active);
    }
    for(const item of active.values())hits.push(...item.hits);
    if(hits.length)owner.addExtra(hits);
  }
  function dispose(){
    nearby=null;clearHits();
    active.clear();release();
  }
  return {update,dispose};
}
