// White ventilated crates beside the blue walking tractor. The old
// display supplies the position and tint of the apples in each stack.
// Photographs and estimates in docs/NORTH_PHOTOS.md#kosan-picking.
import { workshop } from './north-display-kit.js';
import { rod } from './north-moorings.js';

const {PI,sin,cos,hypot,min,abs}=Math,tau=2*PI;
const rim=0xf3efdf,light=0xfff9ed,dust=0xc4bfab,shadow=0x857f70;
const sides=[-1,1];

function frame(k,[x,y,z],i){
  const warm=[0xe8e3d5,0xe3decf,0xede7d6,0xece8d8][i%4];
  for(const [a,b] of [[0,1],[1,0],[0,-1],[-1,0]]){
    const end=!!a,w=end? .1955:.2985,d=end? .2985:.1955;
    const p=(u,h,v)=>[x+a*(d+v)+b*u,y+h,z+b*(d+v)-a*u];
    const face=(l,r,h,t,q,v,c,s=.917)=>k.face(p(l,h,q),p(r,h,q),p(r,t,v),p(l,t,v),c,null,s);
    // The lip turns back under the rim so the next crate above seats
    // between the corner posts.
    face(-w,w,.011,.018,.001,.005,dust);
    face(-w,w,.018,.033,.005,.005,warm);
    face(-w,w,.033,.035,.005,.001,rim);
    face(-w,w,.261,.266,.001,.005,dust);
    face(-w,w,.266,.282,.005,.005,rim);
    face(-w,w,.282,.287,.005,.001,light);
    face(-w,w,.287,.287,.001,-.021,warm);
    face(-w+.011,w-.011,.251,.287,-.021,-.021,dust);
    // The four reveals go behind the opening in the lattice.
    const width=w*19/61;
    face(-width,width,.255,.255,-.021,.004,shadow);
    face(-width,width,.255,.262,.004,.004,warm);
    face(-width,width,.209,.209,.004,-.018,rim);
    face(-width,width,.204,.211,.003,.004,dust);
    for(const s of sides){
      const u=s*(w-.012);
      face(u-.012,u+.012,.035,.261,.0041,.0041,warm,.821);
      const rib=u-s*.012;
      k.face(p(rib,.035,.0041),p(rib,.035,-.003),p(rib,.261,-.003),p(rib,.261,.0041),dust);
      const stop=s*width;
      k.face(p(stop,.209,-.018),p(stop,.209,.004),p(stop,.255,.004),p(stop,.255,-.021),dust);
      const f=s*(width+.007);
      face(f-.007,f+.007,.035,.261,.0025,.0025,rim);
      face(f-.008,f+.008,.192,.263,.0034,.0034,warm);
      const l=s>0?f+.008:u+.012,r=s>0?u-.012:f-.008;
      face(l,r,.223,.229,.0023,.0023,warm);
      face(l,r,.229,.23,.0023,.0005,light);
      if(!end){
        const spine=s*(width+.081);
        face(spine-.0038,spine+.0038,.035,.26,.0038,.0038,warm);
      }
    }
    face(-w+.024,w-.024,.135,.141,.0039,.0039,warm);
    face(-w+.024,w-.024,.141,.143,.0039,.001,dust);
  }
}

// Keep all the fruit from the wider scene. Narrow two shoulders when
// the slightly staggered centres in a layer are too close together.
function finish(k,caps,[x,y,z,r,h,c],i){
  let radius=r;
  for(let j=0;j<caps.length;j++){
    if(i===j)continue;
    const [u,v,w,t]=caps[j];
    if(abs(v-y)>.08||abs(x-u)>.116||abs(z-w)>.116)continue;
    radius=min(radius,hypot(x-u,z-w)*r/(r+t)*.976);
  }
  const a=i*2.391+z,apple=c===0xc2cf3a;
  const glow=apple?0xdbda4b:0xf87a32,berry=apple?0xf3f099:0xffda89;
  const count=9,elevation=h-y+.477*r;
  const point=(j,t,w)=>{
    const b=a-j*tau/count,l=1+.037*cos(5*b);
    return [x+w*radius*l*cos(b),y+elevation*t*l,z+w*radius*l*sin(b)];
  };
  const ring=(t,w)=>Array.from({length:count},(_,j)=>point(j,t,w));
  const rows=[ring(-.086,.951),ring(.266,.973),ring(.759,.784),ring(1,.396)];
  for(let j=0;j<count;j++){
    const next=(j+1)%count;
    for(let l=0;l<3;l++){
      const p=rows[l],q=rows[l+1];
      const tone=l===2&&(i+j)%6<3?glow:c;
      k.face(p[j],p[next],q[j],null,tone,null,l? .937:.756);
      k.face(q[j],p[next],q[next],null,tone);
    }
    const p=rows[3],core=[x,y+elevation*.739,z];
    k.face(p[j],p[next],core,null,c,null,.797);
    if(j===i%count){
      const p0=rows[2][j],p1=rows[2][next],p2=rows[3][j];
      const dot=(u,v)=>p0.map((n,m)=>n+(p1[m]-n)*u+(p2[m]-n)*v+(m===1? .00086:0));
      k.face(dot(.094,.15),dot(.34,.229),dot(.16,.617),null,berry);
    }
  }
  const tip=[x+.0132*cos(a),y+elevation+.017,z+.0132*sin(a)];
  rod(k,[x,y+elevation*.68,z],tip,.0023,0x664427);
  if(i%9===5){
    const dir=a+.922,root=tip.map((v,k)=>v-(k===1? .006:0));
    const p=(s,h,w)=>[root[0]+cos(dir)*s+sin(dir)*w,root[1]+h,root[2]+sin(dir)*s-cos(dir)*w];
    const edge=p(.059,.003,0),mid=p(.033,.009,0);
    for(const s of sides){
      const side=p(.027,.002,s*.0136),tone=s<0?0x637e2d:0x879d38;
      k.face(root,side,mid,null,tone);
      k.face(mid,side,edge,null,tone);
    }
  }
}

export function createScenery({T,scene,sites:[site]}){
  let orchard,job,ready,mesh,cut,ripe,stopped=false;
  function* build({rails,caps}){
    const k=workshop(T);
    k.place(0,0,0,site.angle);
    for(let i=0;i<rails.length;i++){
      frame(k,rails[i],i);
      if(i%3===2)yield;
    }
    const first=k.count;
    for(let i=0;i<caps.length;i++){
      finish(k,caps,caps[i],i);
      if(i%5===4)yield;
    }
    const geo=k.finish(),mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    cut=geo.index.array.indexOf(first);
    mesh=new T.Mesh(geo,mat);
    mesh.name='KP Kosan crate rims';
    mesh.position.set(site.x,0,site.z);
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);
    update();
  }
  function update(){
    if(ripe===orchard.ripe)return;
    ripe=orchard.ripe;
    const g=mesh.geometry;
    g.setDrawRange(0,ripe?g.index.count:cut);
    orchard.packing(ripe);
  }
  function release(){
    if(mesh){
      orchard.packing(false);
      scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }else job?.return();
    mesh=job=orchard=ripe=ready=null;
  }
  function watch(next){
    if(stopped)return;
    if(orchard&&orchard!==next)release();
    if(mesh)return update();
    if(job||!next?.crates?.caps?.length)return;
    orchard=next;
    job=build(next.crates);
    if(globalThis.__koopWork){
      const pending=job;
      ready=globalThis.__koopWork.run(pending);
      ready.catch(e=>{
        if(job===pending)console.warn('Kosan crates',e);
      });
    }else while(!job.next().done){ /* offline viewer */ }
  }
  return {watch,get ready(){return ready;},dispose(){
    if(stopped)return;
    stopped=true;
    release();
  }};
}
