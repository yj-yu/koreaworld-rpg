// Spurs above the first four trees in each of the three roadside rows.
// The farm supplies the coordinates once for both levels of detail.
import { workshop } from './north-display-kit.js';
import { rod } from './north-moorings.js';

const {PI,cos,sin,abs,max}=Math,tau=PI*2;
const ivory=0xffffff,plain=[504,.5,0,0];
const inks=Array.from({length:8},(_,i)=>[8+16*i,.5,0,0]);
const green=[0x667d22,0x96b131,0xadc133,0xc8d352,0xa1bb31,0xbec346,0xe2e365,0xf8f3ae];
const red=[0x891f21,0xb52421,0xcf3023,0xd43822,0xe4432c,0xe95026,0xf38a44,0xffdf94];

// The eight skin colours can change with one small upload. Leaves and
// twigs sample the white end of the strip in both seasons.
function colour(map,ripe){
  const tones=ripe?red:green;
  for(let i=0;i<tones.length;i++){
    const c=tones[i],j=i*4,a=map.image.data;
    a[j]=c>>16;a[j+1]=c>>8;a[j+2]=c;
  }
  map.needsUpdate=true;
}

function leaf(k,[x,y,z],a,s,turn){
  const dx=cos(a),dz=sin(a);
  const p=(u,v,h)=>[x+s*(dx*u-dz*v),y+s*h,z+s*(dz*u+dx*v)];
  const root=[x,y,z],tip=p(1,0,turn),mid=p(.448,.023,.168);
  for(const side of [-1,1]){
    const rim=p(.467,side*.256,.099+turn*.14);
    const tone=side>0?0x53732c:0x83a53e;
    k.face(root,rim,mid,null,tone,null,.778);
    k.face(rim,tip,mid,null,tone,null,.879);
  }
}

// A broken crescent and two lenticels on the sunward shoulder.
// Use the same facets as the skin so the markings follow its tilt.
function freckle(k,p,q,t,x,y,z,r){
  const pos=(u,v)=>{
    const pt=(j,o)=>o+(p[j]-o+u*(q[j]-p[j])+v*(t[j]-p[j]))*(1+.0011/r);
    return [pt(0,x),pt(1,y),pt(2,z)];
  };
  const a=inks[7],b=inks[6];
  k.face(pos(.11,.433),pos(.248,.393),pos(.222,.595),pos(.102,.608),ivory,a);
  k.face(pos(.102,.608),pos(.222,.595),pos(.159,.747),null,ivory,a);
  k.face(pos(.48,.17),pos(.556,.174),pos(.502,.241),null,ivory,b);
  k.face(pos(.69,.04),pos(.74,.067),pos(.694,.126),null,ivory,b);
}

function fruit(k,[x,y,z,size,a,u,t,v],i){
  const low=abs(x-15.003)<.006&&abs(z-14.288)<.006;
  const r=low? .064:size*(.344+.023*sin(i*1.713));
  const n=low?19:7;
  const rows=low?
    [[-.84,.228],[-.707,.654],[-.262,.937],[.218,1],[.595,.851],[.827,.548],[.854,.292],[.632,.073]]:
    [[-.773,.406],[-.398,.894],[.189,1],[.688,.762],[.844,.334]];
  const ring=rows.map(([h,w])=>Array.from({length:n},(_,j)=>{
    const b=(low?0:a)-tau*j/n,f=cos(5*b);
    return [x+r*w*(1+.035*f)*cos(b),y+h*r*(1+.059*f),z+r*w*(1+.035*f)*sin(b)];
  }));
  const end=rows.length-1;
  for(let j=0;j<n;j++){
    const b=(j+1)%n;
    const hue=2+(i+j*3)%4;
    for(let l=0;l<end;l++){
      const m=l===0?1:l===end-1?6:hue;
      const p=ring[l],q=ring[l+1];
      k.face(p[j],p[b],q[b],null,ivory,inks[m],.917);
      k.face(q[b],q[j],p[j],null,ivory,inks[m]);
      if(l===(low?3:2)&&j===(low?16:(i*3)%n)){
        freckle(k,p[j],p[b],q[b],x,y,z,r);
      }
    }
    k.face([x,y-r*.724,z],ring[0][b],ring[0][j],null,ivory,inks[0]);
    k.face([x,y+r*.619,z],ring[end][j],ring[end][b],null,ivory,inks[1]);
  }
  const neck=[x+r*.134,y+r*1.179,z-r*.147];
  const joint=[x+.59*(u-x),max(neck[1]+.016,t+.084),z+.593*(v-z)];
  rod(k,[u,t,v],joint,.0051,0x67422e);
  rod(k,joint,neck,.0039,0x70452b);
  rod(k,neck,[x,y+.577*r,z],.0025,0x725028);
  leaf(k,neck,a+1.63,r*1.518,.122+.193*cos(i*.714));
  leaf(k,joint,a-.932,r*2.15,-.021+.264*cos(i*2.78));
}

export function createScenery({T,scene,sites:[site]}){
  let old,job,ready,mesh,ripe,stopped=false;
  function* build(who){
    const k=workshop(T,1,plain),bunches=who.spurs;
    k.place(0,0,0,site.angle);
    for(let i=0;i<bunches.length;i++){
      fruit(k,bunches[i],i);
      if(i%4===3)yield;
    }
    const geometry=k.finish();
    const map=new T.DataTexture(new Uint8Array(32*4).fill(255),32,1);
    map.colorSpace=T.SRGBColorSpace;
    const material=new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true});
    mesh=new T.Mesh(geometry,material);
    mesh.position.set(site.x,0,site.z);
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    mesh.visible=false;mesh.name='KP Kosan apple spurs';
    mesh.receiveShadow=mesh.castShadow=true;
    scene.add(mesh);
    update();
  }

  function update(){
    if(old.fruit!==mesh.visible){
      mesh.visible=old.fruit;
      old.detail(mesh.visible);
    }
    if(!mesh.visible||ripe===old.ripe)return;
    ripe=old.ripe;
    colour(mesh.material.map,ripe);
  }
  function release(){
    if(mesh){
      scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
      old.detail(false);
    }else job?.return();
    mesh=ready=ripe=job=old=null;
  }
  function watch(orchard){
    if(stopped)return;
    if(old&&old!==orchard)release();
    if(mesh)return update();
    if(job||!orchard?.fruit||!orchard.spurs?.length)return;
    old=orchard;
    job=build(orchard);
    if(globalThis.__koopWork){
      const pending=job;
      ready=globalThis.__koopWork.run(pending);
      ready.catch(error=>{
        if(pending===job)console.warn('Kosan fruit',error);
      });
    }else while(!job.next().done){ /* offline viewer */ }
  }
  return {watch,get ready(){return ready;},dispose(){
    if(stopped)return;
    stopped=true;
    release();
  }};
}
