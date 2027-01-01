// Two anonymous people on the Jangdok sea walk. They do not fish for the
// player or enter the population database. One draw for the person, bucket,
// rod, line and float. The far end of the line moves with the water.
import {figureTier} from './north-tiers.js';
const coats=[
  [0,0x212630,0x151923,0x968f83,0x3a3b41,0xe5e1d5,0x272b35,0x41454c],
  [0,0x615643,0x443f36,0xc0ac88,0x363b38,0x5e644e,0x746a57,0x4a483a],
];
const cold=[
  [0,0x282e3a,0x161d29,0x978671,0x32343d,0xbdbcb4,0x353e49,0x232530],
  [0,0x3d483f,0x303731,0x966c5a,0x33322f,0x393633,0x545b4d,0x242b28],
];

export function angler(T,bytes,seated){
  const d=new DataView(bytes);
  if(bytes.byteLength<16 || d.getUint32(0)!==0x4b504631)throw Error('Invalid angler');
  const n=d.getUint16(4,true),count=d.getUint16(6,true),common=d.getUint16(8,true);
  const sitting=d.getUint16(10,true),k=d.getUint16(12,true);
  if(!n||!common||!sitting||common+sitting>=count||count%3||common%3||sitting%3||
    k<8||k>64||16+k*4+count*2+n*8!==bytes.byteLength)throw Error('Invalid pier mesh layout');
  const palette=new Uint32Array(bytes,16,k);
  const all=new Uint16Array(bytes,16+k*4,count);
  const vertices=new Int16Array(bytes,all.byteOffset+count*2,n*3);
  const cloth=new Uint8Array(bytes,vertices.byteOffset+n*6,n);
  const bones=new Uint8Array(bytes,cloth.byteOffset+n,n);
  for(const i of all)if(i>=n)throw Error('Invalid pier index');
  const index=new Uint16Array(seated?common+sitting:count-sitting);
  index.set(all.subarray(0,common));
  index.set(seated?all.subarray(common,common+sitting):all.subarray(common+sitting),common);
  const ids=new Uint8Array(n*4),weights=new Float32Array(n*4);
  const colors=new T.BufferAttribute(new Float32Array(n*3),3);
  const xyz=new Float32Array(n*3);
  for(let i=0;i<n;i++){
    if(cloth[i]>=k||bones[i]>=5)throw Error('Invalid pier skin');
    ids[i*4]=bones[i];weights[i*4]=1;
    for(let j=3*i;j<3*i+3;j++)xyz[j]=vertices[j]*.001;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('color',colors);
  g.setAttribute('skinIndex',new T.BufferAttribute(ids,4));
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
  g.setIndex(new T.BufferAttribute(index,1));
  g.computeVertexNormals();
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const mesh=new T.SkinnedMesh(g,mat);
  const [root,head,pole,tip,cork]=Array.from({length:5},()=>new T.Object3D());
  root.add(head,pole,cork);
  head.position.set(0,1.404,.069);
  pole.position.set(.013,1.066,.453);
  // Section ten of sixteen starts at the flexible end of the pole.
  const t=10/16;
  tip.position.set(.047*t,1.955*t-.46*t*t-.242*t**6,4.12*t);
  pole.add(tip);
  root.updateMatrixWorld(true);
  mesh.bindMode='detached';
  mesh.bind(new T.Skeleton([root,head,pole,tip,cork]));
  mesh.name=seated?'KP seated angler':'KP standing angler';
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,-.35,2.68),4.43);
  mesh.castShadow=mesh.receiveShadow=true;
  let last;
  function dress(feels,month){
    const winter=Number.isFinite(feels)?feels<8:month<=3||month>=11;
    if(winter===last)return;
    last=winter;
    const outfit=(winter?cold:coats)[seated?0:1];
    const rgb=Array.from(palette,(c,i)=>new T.Color(i<8?outfit[i]:c));
    for(let i=0;i<n;i++){
      const c=rgb[cloth[i]];
      colors.setXYZ(i,c.r,c.g,c.b);
    }
    colors.needsUpdate=true;
  }
  function pose(seconds,level,reduced=false){
    const t=reduced?0:seconds+(seated?0:6.4),a=t%16.5;
    // A small dip precedes the lift. A delayed, damped return in the outer
    // section gives the pole a little spring. The cork stays at sea level.
    const dip=a>4.2&&a<5.2?Math.sin((a-4.2)*Math.PI)**2:0;
    const lift=a>5&&a<7.8?Math.sin((a-5)*Math.PI/2.8)**2:0;
    const bounce=a>5&&a<9?Math.sin(8*(a-5))*Math.exp(-1.6*(a-5)):0;
    head.rotation.x=.158+.054*dip-.091*lift;
    head.rotation.y=reduced?0:.123*Math.sin(.46*t);
    pole.rotation.x=(seated?.037:.118)+.011*Math.sin(.87*t)-.086*lift;
    tip.rotation.x=.043*dip+.049*bounce+.016*lift;
    cork.position.y=level+.019+.026*Math.sin(2.17*t)-.084*dip+.031*lift;
    cork.position.x=reduced?0:.052*Math.sin(.81*t);
    cork.position.z=-.097*lift;
    root.updateMatrixWorld(true);
  }
  function dispose(){
    mesh.removeFromParent();
    mesh.skeleton.dispose();
    mat.dispose();
    g.dispose();
  }
  return {mesh,dress,pose,dispose};
}

export function fishing({T,scene,collider,site,bytes,x,z,spot}){
  const {yaw,seated}=spot,c=Math.cos(yaw),s=Math.sin(yaw);
  const y=site.y+(seated?-.785:.003),reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  function bound(a,b,w,d,h){
    const pts=[];
    for(const [u,v] of [[a-w,b-d],[a+w,b-d],[a+w,b+d],[a-w,b+d]])
      pts.push(x+u*c+v*s,z-u*s+v*c);
    const xs=[pts[0],pts[2],pts[4],pts[6]],zs=[pts[1],pts[3],pts[5],pts[7]];
    return {x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),
      pts,low:site.y,top:site.y+h};
  }
  const bounds=[bound(0,.021,.222,.166,seated?.965:1.74),bound(-.563,-.108,.135,.135,.345)];
  let actor,active=false;
  function hide(){
    if(!active)return;
    actor.mesh.visible=active=false;
    collider?.removeExtra(bounds);
  }
  function update(pos,light,seconds=performance.now()/1000){
    const game=globalThis.__game,h=light??game?.clockH?.()??12,wx=game?.weather?.mode;
    const d2=(pos.x-x)**2+(pos.z-z)**2,r=(game?.mobile?.lowSpecActive?39:65)+(active?7:0);
    if(h<6.5||h>=18.5||wx==='storm'||wx==='snow'||wx==='rain'||d2>r*r||(!active&&d2<1.44))
      return hide();
    if(!actor){
      actor=angler(T,bytes,seated);
      actor.mesh.rotation.y=yaw;
      actor.mesh.position.set(x,y,z);
      scene.add(actor.mesh);
    }
    if(!active){
      collider?.addExtra(bounds);
      actor.mesh.visible=active=true;
    }
    actor.dress(game?.weather?.feelsC,new Date().getUTCMonth()+1);
    figureTier(T,actor.mesh,Math.sqrt(d2),seated?'anglerSeated':'anglerStanding');
    actor.pose(seconds,-y,reduced?.matches);
  }
  return {update,dispose(){hide();actor?.dispose();actor=null;}};
}
