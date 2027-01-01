import { footprint } from './north-display-kit.js';
import { wallPaint } from './north-court-paint.js';
import { layer } from './north-court-batch.js';

// KCW1. Centre in decimetres, left height in cm, direction in turns
// / 65536, length (dm), rise (cm) and a finish. Decode only in range.
function index(buf){
  const v=new DataView(buf);
  function invalid(){
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unreadable street walls');
  }
  if(v.byteLength<21||(v.byteLength-4)%17||v.getUint32(0)!==0x4b435731)invalid();
  const rows=[];
  for(let at=4;at<v.byteLength;at+=17){
    const x=v.getInt32(at,true)*.1,z=v.getInt32(at+8,true)*.1;
    const w=v.getUint8(at+14)*.1,rise=v.getInt8(at+15)*.01,style=v.getUint8(at+16);
    if(w<5.5||w>17.41||Math.abs(rise)>w*.075||style>3)invalid();
    rows.push({x,z,at,w,rise,style});
  }
  return (x,z)=>{
    const found=[];
    for(const p of rows){
      const dx=x-p.x,dz=z-p.z;
      if(Math.abs(dx)>126||Math.abs(dz)>126)continue;
      const d=dx*dx+dz*dz;
      if(d>126**2)continue;
      if(!p.hit){
        const angle=v.getUint16(p.at+12,true)*360/65536;
        const y=v.getInt32(p.at+4,true)*.01+p.rise*.5,t=angle*Math.PI/180;
        Object.assign(p,{angle,y,c:Math.cos(t),s:Math.sin(t)});
        p.hit=footprint(p,p.w*.5,-.17,.17,p.style===3?1.26:1.82);
        p.hit.top+=Math.abs(p.rise)*.5;
        p.hit.low-=Math.abs(p.rise)*.5;
      }
      p.d=d;
      found.push(p);
    }
    return found.sort((a,b)=>a.d-b.d);
  };
}

function obstructed(p,owner,blocked){
  const n=Math.ceil(p.w/.88);
  for(let j=0;j<=n;j++){
    const u=(j/n-.5)*p.w,x=p.x+p.c*u,z=p.z+p.s*u;
    if(blocked(x,z,.68)||Number.isFinite(owner.roadAt?.(x,z))||
       owner.push?.({x,z},.49,p.y+(j/n-.5)*p.rise+.5))return true;
  }
  return false;
}

export function boundaryWalls({T,scene,buf,blocked}){
  let nearby=index(buf),owner,material,close,far,hits=[];
  let px=Infinity,pz=Infinity,step=9;

  function clear(){
    if(hits.length)owner.removeExtra(hits);
    hits=[];
  }
  function release(){
    material?.map.dispose();
    material?.dispose();material=null;
  }
  function draw(prev,rows,near){
    rows.sort((a,b)=>a.at-b.at);
    if(prev&&prev.rows.length===rows.length&&prev.rows.every((p,i)=>p===rows[i]))return prev;
    prev?.dispose();
    if(!rows.length)return null;
    material??=new T.MeshLambertMaterial({map:wallPaint(T),vertexColors:true});
    return layer(T,scene,material,rows,near);
  }
  function update({x,z},collider){
    if(!nearby)return;
    const same=owner===collider;
    if(same&&(x-px)**2+(z-pz)**2<step)return;
    const prev=hits;
    clear();owner=collider;
    px=x;pz=z;step=9;
    const a=[],b=[];
    for(const p of nearby(x,z)){
      // An asynchronous load must never put a wall through the walker.
      if(!same||!prev.includes(p.hit)){
        const dx=x-p.x,dz=z-p.z;
        if(Math.abs(dx*p.c+dz*p.s)<p.w*.5+1.3&&Math.abs(dz*p.c-dx*p.s)<1.3){
          step=.16;continue;
        }
        if(obstructed(p,owner,blocked))continue;
      }
      if(p.d<41**2&&a.length<4)a.push(p);
      else b.push(p);
      hits.push(p.hit);
    }
    close=draw(close,a,true);
    far=draw(far,b,false);
    if(hits.length)owner.addExtra(hits);
    else release();
  }
  function dispose(){
    nearby=null;clear();owner=null;
    close?.dispose();close=null;
    far?.dispose();far=null;
    release();
  }
  return {update,dispose};
}
