// One anonymous traffic officer outside Okryu Restaurant.
// A visual study from photographs. No effect on the traffic simulation.
import {figureTier} from './north-tiers.js';
const colors=[
  [0,0x21344a,0x273341,0x49505a],
  [0,0x25578a,0x2f6899,0x224870],
  [0,0xe9e9e5,0xf5f4ed,0xb6c0c8]
];
function style(feels,month) {
  if(Number.isFinite(feels))return feels<8?0:feels<21?1:2;
  return month<=3||month>=11?0:month>=6&&month<=9?2:1;
}

export function uniform(T,buf){
  const d=new DataView(buf);
  if(buf.byteLength<12||d.getUint32(0)!==0x4b505431)throw Error('Bad KP signal figure');
  const n=d.getUint16(4,true),count=d.getUint16(6,true),regular=d.getUint16(8,true),k=d.getUint16(10,true);
  if(!n||!regular||regular>count||count%3||regular%3||k<4||k>64||12+4*k+2*count+7*n!==buf.byteLength)
    throw Error('Invalid signal mesh header');
  const palette=new Uint32Array(buf,12,k);
  const index=new Uint16Array(buf,12+4*k,count);
  const mm=new Int16Array(buf,index.byteOffset+2*count,n*3);
  const tags=new Uint8Array(buf,mm.byteOffset+6*n,n);
  const ids=new Uint8Array(n*4),weights=new Float32Array(n*4);
  const xyz=new Float32Array(n*3),rgb=new T.BufferAttribute(new Float32Array(n*3),3);
  for(const id of index)if(id>=n)throw Error('Invalid signal mesh index');
  for(let i=0;i<n;i++){
    if((tags[i]&63)>=k)throw Error('Missing signal pigment');
    ids[i*4]=tags[i]>>6;
    weights[i*4]=1;
    for(let j=i*3;j<i*3+3;j++)xyz[j]=mm[j]*.001;
  }
  const g=new T.BufferGeometry();
  g.setIndex(new T.BufferAttribute(index,1));
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('skinIndex',new T.BufferAttribute(ids,4));
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
  g.setAttribute('color',rgb);
  g.computeVertexNormals();
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const mesh=new T.SkinnedMesh(g,mat);
  // Keep joints in local metres even at the large world coordinates of
  // the Taedong. The hand, glove, grip and tip share a rigid forearm.
  const [root,head,arm,elbow]=Array.from({length:4},()=>new T.Object3D());
  head.position.set(0,1.44,0);
  arm.position.set(-.222,1.311,.012);
  elbow.position.set(0,-.273,0);
  root.add(head,arm);
  arm.add(elbow);
  root.updateMatrixWorld(true);
  mesh.bindMode='detached';
  mesh.bind(new T.Skeleton([root,head,arm,elbow]));
  mesh.name='KP Okryu signal';
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1.02,.13),1.32);
  mesh.castShadow=mesh.receiveShadow=true;
  let current=-1;
  function dress(feels,month){
    const season=style(feels,month);
    if(current===season)return;
    current=season;
    const paint=Array.from(palette,(c,i)=>new T.Color(colors[season][i]??c));
    for(let i=0;i<n;i++)paint[tags[i]&63].toArray(rgb.array,i*3);
    rgb.needsUpdate=true;
    g.setDrawRange(0,season===0?count:regular);
  }
  // A lookout, two deliberate signals and a pause. Smooth the shoulder
  // and forearm separately so the wand describes an arc, not a slide.
  function pose(seconds,reduced=false){
    const t=reduced?0:seconds%13;
    const ease=(a,w)=>{
      const f=Math.max(0,Math.min(1,(t-a)/w));
      return f*f*(3-2*f);
    };
    const raise=ease(1.7,.75)-ease(7.55,.94);
    const sweep=ease(2.7,.45)-ease(3.55,.52)+ease(5.7,.42)-ease(6.38,.53);
    arm.rotation.set(-1.34*raise,-.43*raise,-.087*raise,'YXZ');
    elbow.rotation.x=-.036-.17*raise-.62*sweep;
    head.rotation.y=.43*(ease(.3,1)-ease(3.9,.78))-.28*(ease(4.8,.63)-ease(9.6,1.2));
    head.rotation.x=.04*sweep;
    root.updateMatrixWorld(true);
  }
  function dispose(){
    mesh.removeFromParent();
    mesh.skeleton.dispose();
    g.dispose();
    mat.dispose();
  }
  return {mesh,dress,pose,dispose};
}

export function signalFigure({T,scene,collider,bytes,x,z}){
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let actor,active=false,bounds;
  function hide(){
    if(!active)return;
    actor.mesh.visible=active=false;
    collider?.removeExtra(bounds);
  }
  function update(pos,light,seconds=performance.now()/1000){
    const game=globalThis.__game,h=light??game?.clockH?.()??12;
    const d2=(pos.x-x)**2+(pos.z-z)**2,r=(game?.mobile?.lowSpecActive?38:63)+(active?7:0);
    if(h<7||h>=18.5||d2>r*r||(!active&&d2<1)||game?.weather?.mode==='storm')return hide();
    const y=collider?.sidewalkAt?.(x,z,2);
    if(!Number.isFinite(y)||Math.abs(y-14.86)>.32)return hide();
    if(!actor){
      actor=uniform(T,bytes);
      actor.mesh.rotation.y=-.41;
      scene.add(actor.mesh);
      const a=x-.222,b=x+.222,c=z-.177,d=z+.177;
      bounds=[{x0:a,x1:b,z0:c,z1:d,pts:[a,c,b,c,b,d,a,d],low:y,top:y+1.74}];
    }
    if(!active){
      collider.addExtra(bounds);
      actor.mesh.visible=active=true;
    }
    actor.mesh.position.set(x,y+.002,z);
    actor.dress(game?.weather?.feelsC,new Date().getUTCMonth()+1);
    figureTier(T,actor.mesh,Math.sqrt(d2),'officer');
    actor.pose(seconds,reduced?.matches);
  }
  return {update,dispose(){hide();actor?.dispose();actor=null;}};
}
