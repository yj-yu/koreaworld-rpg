import { branchPaint } from './north-belt-sprays.js';
import { makeStem } from './north-belt-wood.js';
import { footprint } from './north-display-kit.js';

function index(buf){
  // KTR1. The whole lookup is 37 kB, shared across every active field.
  if(buf.byteLength<20||(buf.byteLength-4)%16||new DataView(buf).getUint32(0)!==0x4b545231){
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unreadable tree rows');
  }
  const byCell=new Map(),marks=new DataView(buf);
  for(let i=4;i<buf.byteLength;i+=16){
    const x=marks.getInt32(i,true)*.1,z=marks.getInt32(i+8,true)*.1;
    const key=Math.floor(x/256)*8192+Math.floor(z/256);
    if(!byCell.has(key))byCell.set(key,[]);
    byCell.get(key).push(i);
  }
  return {marks,byCell};
}

function neighbours(book,x,z){
  const out=[];
  for(let i=Math.floor((x-176)/256);i<=Math.floor((x+176)/256);i++){
    for(let j=Math.floor((z-176)/256);j<=Math.floor((z+176)/256);j++){
      const bucket=book.byCell.get(i*8192+j);
      if(!bucket)continue;
      const {marks:m}=book;
      for(const at of bucket){
        const u=m.getInt32(at,true)*.1,v=m.getInt32(at+8,true)*.1;
        const d=(x-u)**2+(z-v)**2;
        if(d<176**2)out.push({at,x:u,y:m.getInt32(at+4,true)*.01,z:v,d,code:m.getUint32(at+12,true)});
      }
    }
  }
  return out.sort((p,q)=>p.d-q.d);
}

function draw(T,scene){
  const {map,tint}=branchPaint(T);
  const material=new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true,alphaTest:.386});
  function stand(white,limit){
    const mesh=new T.InstancedMesh(makeStem(T,white),material,limit);
    mesh.name=white?'KP roadside row':'KP field row';
    mesh.count=0;
    mesh.receiveShadow=true;
    scene.add(mesh);
    return mesh;
  }
  const roadside=stand(true,60),field=stand(false,66);
  const matrix=new T.Matrix4(),size=new T.Vector3(),colour=new T.Color();
  function fill(list,year,active){
    tint(year);
    const trunks=[];
    field.count=roadside.count=0;
    for(const t of list){
      const white=!!(t.code&32768),mesh=white?roadside:field;
      if(mesh.count>=mesh.instanceMatrix.count)continue;
      const seed=Math.imul(t.code&32767,15485863)>>>0;
      const k=Math.imul(Math.round(t.x*10)^seed,17471)^Math.imul(Math.round(t.z*10),2654435761);
      const weight=.889+((k>>>9)&255)*.00085;
      const tall=(seed>>>13)&1;
      const h=weight*((tall?1.048:.746)+.11*((seed>>>20)&3)/3);
      const w=(white?weight:.88+((k>>>6)&255)*.0008)*((tall?.83:1.07)+((k>>>17)&31)*.0033);
      const fade=Math.min(1,(176-Math.sqrt(t.d))/38);
      size.set(w*fade,h*fade,w*fade);
      matrix.makeRotationY((k&511)*.012272);
      matrix.scale(size);
      // The cut grass and roots share the grade of the local terrain.
      // Shear in Y only. A tree still grows upright on a sloping verge.
      const e=matrix.elements,sx=(t.code<<8>>24)/250,sz=(t.code>>24)/250;
      e[1]=sx*e[0]+sz*e[2];
      e[9]=sx*e[8]+sz*e[10];
      matrix.setPosition(t.x,t.y,t.z);
      mesh.setMatrixAt(mesh.count,matrix);
      const tone=.75+((k>>>22)&255)*.00133;
      colour.setRGB(tone+.027*(k&3),tone+.053*((k>>>7)&3),tone);
      mesh.setColorAt(mesh.count++,colour);
      if(t.d<55**2){
        active.add(t.at);
        const r=w*(white?.165:.195);
        trunks.push(footprint({x:t.x,y:t.y,z:t.z,angle:0},r,-r,r,h*7.3));
      }
    }
    for(const m of [roadside,field]){
      m.visible=m.count>0;
      if(!m.visible)continue;
      m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
      m.boundingSphere=null;
    }
    return trunks;
  }
  function dispose(){
    for(const m of [field,roadside]){
      scene.remove(m);
      m.geometry.dispose();m.dispose();
    }
    material.dispose();map.dispose();
  }
  return {fill,tint,dispose};
}

export function createRows({T,scene,buf,blocked}){
  let book=index(buf);
  let view,owner,trunks=[],active=new Set(),px=Infinity,pz=Infinity;
  let elevation,latitude,next=0,threshold=36;
  function clear(){
    if(trunks.length)owner.removeExtra(trunks);
    trunks=[];owner=null;
  }
  function hide(){
    clear();view?.dispose();view=null;active.clear();
  }
  function update(pos,collider,season){
    if(!book)return;
    const {x,z}=pos,now=Date.now();
    if(owner===collider&&(x-px)**2+(z-pz)**2<threshold){
      if(view&&now>=next){
        next=now+400;
        view.tint(season?.(now,latitude,elevation)?.k||'summer');
      }
      return;
    }
    px=x;pz=z;threshold=36;
    const visible=[];
    // Only suppress an initial spawn under a walker. Do not pull out a
    // standing trunk (and its collider) as the player gets close to it.
    const previous=owner===collider?active:null;
    clear();
    for(const t of neighbours(book,x,z)){
      if(blocked(t.x,t.z,2.55))continue;
      if(t.d<1.25&&!previous?.has(t.at)){
        threshold=.64;
        continue;
      }
      if(t.d<64**2&&(Number.isFinite(collider.roadAt?.(t.x,t.z))||
        collider.push?.({x:t.x,z:t.z},.42,t.y+.48)))continue;
      visible.push(t);
    }
    if(!visible.length){hide();owner=collider;return;}
    owner=collider;
    active=new Set();
    latitude=37.5665-z/110950;
    elevation=visible[0].y;
    next=now+400;
    view??=draw(T,scene);
    trunks=view.fill(visible,season?.(now,latitude,elevation)?.k||'summer',active);
    if(trunks.length)owner.addExtra(trunks);
  }
  function dispose(){hide();book=null;}
  return {update,dispose};
}
