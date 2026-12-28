// Only loaded within walking distance of one of the two Kimchaek sites.
import {footprint,plotHeight,workshop} from './north-display-kit.js';
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
import {skinned} from './north-pedestrian.js';

const {PI,sin,cos,min,max,round,floor}=Math;
const sheet=128,white=[511,64,0,0],degree=PI/180,sides=[-1,1];

export function source(seed){
  let n=seed;
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)>>>8)/16777216;
}

// Keep a common local frame for the shell and the moving parts.
export function frame(kit,[x,y,z],angle=0,pitch=0,roll=0){
  const c=cos(angle*degree),s=sin(angle*degree);
  const a=cos(pitch),b=sin(pitch),d=cos(roll),e=sin(roll);
  function point([x0,y0,z0]){
    const u=x0*d-y0*e,h=y0*d+x0*e;
    const v=z0*a-h*b;
    return [x+u*c-v*s,y+h*a+z0*b,z+u*s+v*c];
  }
  function face(p,q,r,t,...rest){
    kit.face(point(p),point(q),point(r),t&&point(t),...rest);
  }
  function box(x,y,z,w,h,d,col,art){
    const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,f=z+d*.5,k=z-d*.5;
    const A=[l,b,f],B=[r,b,f],C=[r,t,f],D=[l,t,f];
    const E=[l,b,k],F=[r,b,k],G=[r,t,k],H=[l,t,k];
    face(A,B,C,D,col,art,.82);face(F,E,H,G,col,art,.82);
    face(B,F,G,C,col,art,.82);face(E,A,D,H,col,art,.82);
    face(D,C,G,H,col,art);face(E,F,B,A,col);
  }
  return {point:kit.point?p=>kit.point(point(p)):point,face,box};
}

function* print(T,pattern){
  const pixels=new Uint8Array(512*sheet*4).fill(255);
  function* ink([x,y,w,h],sample){
    const next=source(1662+x*y);
    for(let j=-3;j<h+3;j++){
      for(let i=-3;i<w+3;i++){
        const u=(min(w-1,max(i,0))+.5)/w,v=(min(h-1,max(j,0))+.5)/h;
        const l=4*(x+i+(sheet-y-1-j)*512);
        const col=sample(u,v,next()-.5);
        for(let k=0;k<3;k++)pixels[l+k]=min(255,max(0,round(col[k])));
      }
      if((j&15)===15)yield;
    }
  }
  yield* pattern(ink);
  const map=new T.DataTexture(pixels,512,sheet);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}


const hair=0x1c1818,ink=0x18191c,brow=0x4a2b21;
export function portrait(k,f,id){
  const shade=0xa8694b;
  rings(k,[
    [0,-.114,.052,.031,.043],[0,-.094,.038,.062,.067,f],
    [0,-.058,.023,.081,.089,f],[0,-.015,.006,.092,.096,f],
    [0,.032,.004,.094,.099,f],[0,.071,-.012,.096,.104,f],
    [0,.106,-.021,.081,.082,f],[0,.122,-.035,.067,.069,f]
  ],12);
  for(const s of sides){
    const q=frame(k,[.043*s,.006,.095],-s*17,0,s*.04);
    q.face([-.021,.009,.001],[.022,.01,.002],[.016,.017,.002],
      [-.015,.015,.002],brow);
    q.face([-.018,.001,.003],[0,-.006,.004],[.018,.002,.002],
      [0,.003,.004],hair);
    q.box(-s*.003,-.004,.004,.012,.009,.002,ink);
    k.face([s*.019,-.043,.107],[s*.072,-.028,.075],[s*.054,-.049,.088],
      null,0xd89675);
    rings(k,[[s*.094,-.042,.002,.012,.016],[s*.094,-.019,.001,.017,.024,f],
      [s*.092,.017,.006,.011,.023,f]],5);
  }
  const nose=[0,-.041,.124];
  for(const s of sides){
    k.face([0,.011,.1],[s*.019,-.041,.102],nose,null,f);
    k.face(nose,[s*.017,-.043,.104],[0,-.052,.106],null,shade);
    k.face([0,-.069,.11],[s*.027,-.065,.105],[0,-.077,.108],null,0x994638);
  }
  rings(k,[
    [0,-.054,-.068,.076,.051],[0,.011,-.036,.109,.096,hair],
    [0,.069,-.011,.112,.117,hair],[0,.116,-.012,.094,.097,0x281f20],
    [0,.157,-.031,.045,.05,hair]
  ],10);
  for(const s of sides){
    k.face([.027*s,.116,.091],[.085*s,.079,.069],[.101*s,.007,.042],
      [.073*s,.039,.079],hair);
    k.face([.013,.082,.106],[s*.076,.052,.086],
      [s*.044,.034,.096],null,0x2c2320);
    k.face([.078*s,.067,.071],[.104*s,.041,.022],[.099*s,-.091,.014],
      null,hair);
  }
  if(id===0){
    rings(k,[[0,-.046,-.139,.039,.04],[0,-.011,-.152,.082,.063,hair],
      [0,.034,-.16,.085,.07,0x251e1d],[0,.062,-.154,.048,.059,hair]],8);
    rod(k,[-.083,.017,-.136],[.086,.027,-.149],.009,0x64484a);
  }else if(id===1){
    for(const s of sides){
      rings(k,[
        [s*.121,-.126,-.017,.026,.051],[s*.106,-.082,-.041,.037,.076,hair],
        [s*.089,.018,-.039,.038,.082,hair],[s*.079,.073,-.045,.029,.057,hair]
      ],6);
    }
  }
}

// Split just the diagonals where a quad bends. The two new corners
// inherit the print, tint and joint weights. Keep the draw order and the
// first vertex of each patch for the two seasonal draw ranges.
function creases(T,g){
  const {position:p,normal:n}=g.attributes,idx=g.index.array;
  const a=new T.Vector3(),b=new T.Vector3(),normal=new T.Vector3();
  const copies=[];
  for(let i=3;i<idx.length;i+=3){
    const j=idx[i];
    if(idx[i-3]!==j)continue;
    a.fromBufferAttribute(p,j);
    b.fromBufferAttribute(p,idx[i+1]).sub(a);
    normal.fromBufferAttribute(p,idx[i+2]).sub(a);
    b.cross(normal).normalize();
    if(b.dot(a.fromBufferAttribute(n,j))>.99)continue;
    copies.push(i,b.x,b.y,b.z);
  }
  if(!copies.length)return;
  for(const [name,attr]of Object.entries(g.attributes)){
    const {itemSize:w,array,normalized}=attr;
    const out=new array.constructor(array.length+w*copies.length/2);
    out.set(array);
    let pos=array.length;
    for(let i=0;i<copies.length;i+=4){
      for(let j=0;j<2;j++){
        const k=w*idx[copies[i]+j];
        for(let a=0;a<w;a++)out[pos++]=array[k+a];
      }
    }
    g.setAttribute(name,new T.BufferAttribute(out,w,normalized));
  }
  let next=p.count;
  for(let i=0;i<copies.length;i+=4){
    const j=copies[i];
    idx[j]=next++;idx[j+1]=next++;
    for(let k=0;k<3;k++)g.attributes.normal.setXYZ(idx[j+k],copies[i+1],copies[i+2],copies[i+3]);
  }
}


export function tableau({T,scene,terrain,sites:[origin],collider},make,pattern,steps){
  const {x,y,z,angle}=origin;
  const c=cos(angle*degree),s=sin(angle*degree);
  const bounds=[],people=[],toXZ=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
  function block(u,v,w,d,b,t,turn=0,list=bounds){
    const [X,Z]=toXZ(u,v);
    const box=footprint({x:X,z:Z,y:y+b,angle:angle+turn},w,-d,d,t-b);
    list.push(box);
  }
  let gone=false,show=false,job,mesh,crew,update,season;
  function* build(h){
    const kit=workshop(T,sheet,white);
    const actors=workshop(T,sheet,white),joints=[];
    const group=(name,p,parent)=>joints.push([name,p,actors.count,parent]);
    const {name,label,focus,radius,dye,prepare,play}=yield* make(
      {T,origin,h,kit,block,actors,group,people,steps});
    const map=yield* print(T,pattern);
    const rig=skinned(T,actors,joints,map,label,new T.Vector3(...focus),radius);
    crew=rig.mesh;crew.visible=false;
    crew.material.alphaHash=false;
    mesh=new T.Mesh(kit.finish(),crew.material);
    mesh.name=name;
    dye?.(mesh.geometry);
    creases(T,mesh.geometry);
    creases(T,crew.geometry);
    season=prepare(mesh.geometry);
    update=play(rig);
    for(const item of [mesh,crew]){
      item.position.set(x,y,z);item.rotation.y=-angle*degree;
      item.castShadow=item.receiveShadow=true;
      item.updateMatrix();item.matrixAutoUpdate=false;
      scene.add(item);
    }
    collider?.addExtra(bounds);
  }
  const i=floor(x/1000),j=floor(z/1000);
  const ready=terrain(i,j).then(tile=>{
    if(gone)return;
    const read=plotHeight(i,j,tile);
    job=build((u,v)=>read(...toXZ(u,v))-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,hour,pos,now=performance.now()){
    if(!mesh)return;
    const light=hour??globalThis.__game?.clockH?.()??12;
    const mode=globalThis.__game?.weather?.mode;
    const work=!season(read)&&light>=7&&light<18&&mode!=='rain'&&mode!=='snow'&&mode!=='storm';
    if(show!==work){
      if(work&&pos&&people.some(b=>pos.x>b.x0-.48&&pos.x<b.x1+.48&&pos.z>b.z0-.48&&pos.z<b.z1+.48))return;
      if(work)collider?.addExtra(people);
      else collider?.removeExtra(people);
      crew.visible=show=work;
    }
    if(show)update(pos,now);
  }
  const surface=steps&&{x0:x-13,z0:z-13,x1:x+13,z1:z+13,
    floor(a,b){
      if(!mesh)return;
      const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
      for(const [p,q,w,d,t]of steps){
        if(Math.abs(v-q)<=d&&Math.abs(u-p)<=w)return t+y;
      }
    }
  };
  return {ready,watch,surface,dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(mesh){
      collider?.removeExtra(bounds);
      if(show)collider?.removeExtra(people);
      crew.skeleton.dispose();
      for(const item of [mesh,crew]){
        scene.remove(item);
        globalThis.__koopRest?.discard?.(item.geometry);
        item.geometry.dispose();
      }
      mesh.material.map.dispose();mesh.material.dispose();
    }
    if(steps)steps.length=0;
    mesh=crew=job=update=season=null;
  }};
}
