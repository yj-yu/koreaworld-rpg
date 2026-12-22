// An anonymous group by the lower cascade. The baked geometry and poses
// are read together and share one indexed material.
import {figureTier} from './north-tiers.js';
const {sin,cos,PI,min,max}=Math;

export function figures(T,bytes) {
  const view=new DataView(bytes);
  if(bytes.byteLength<8 || view.getUint32(0)!==0x4b505731)throw Error('Missing KP park geometry');
  const n=view.getUint16(4,true)*3,count=view.getUint16(6,true)*3;
  if(!n || !count || 8+count*2+n*13!==bytes.byteLength)throw Error('Incomplete KP park geometry');
  const g=new T.BufferGeometry();
  const index=new Uint16Array(bytes,8,count);
  g.setIndex(new T.BufferAttribute(index,1));
  const mm=new Int16Array(bytes,8+count*2,4*n);
  const shades=new Uint8Array(bytes,mm.byteOffset+mm.byteLength,n);
  const normals=new Int8Array(bytes,shades.byteOffset+n,4*n);
  const color=new Float32Array(n);
  for(let i=0;i<n;i++)color[i]=shades[i]*shades[i]/65025;
  g.setAttribute('color',new T.BufferAttribute(color,3));
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[];
  g.morphAttributes.normal=[];
  for(let j=0;j<4;j++){
    // Keep typed views onto the inflated bytes. The shared transform
    // converts both the base silhouette and its pose deltas into metres.
    const p=new T.BufferAttribute(mm.subarray(j*n,(j+1)*n),3);
    const a=new T.BufferAttribute(normals.subarray(j*n,(j+1)*n),3,true);
    if(j){
      g.morphAttributes.position.push(p);
      g.morphAttributes.normal.push(a);
    } else {
      g.setAttribute('position',p);
      g.setAttribute('normal',a);
    }
  }
  // Encloses the photographer, both arm poses and the three sitters.
  g.boundingSphere=new T.Sphere(new T.Vector3(-2180,620,0),3240);
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const mesh=new T.Mesh(g,m);
  mesh.name='KP park photograph';
  mesh.scale.setScalar(.001);
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

function fade(t) {
  const k=min(1,max(0,t));
  return k*k*(3-2*k);
}
export function posing(mesh,seconds,reduced) {
  const t=seconds%13,weights=mesh.morphTargetInfluences;
  if(reduced){weights.fill(0);return;}
  weights[0]=fade(t-4.1)*(1-fade(t-10.9));
  weights[1]=.17+.14*sin(seconds*1.81)+.67*fade((t-5.3)*2)*(1-fade((t-6.1)*2));
  weights[2]=fade(t-6.7)*(1-fade(t-9.51));
}

// The weekday and number of weddings are not simulated. Keep the group
// off the path at night and in bad weather. A whole shot can be walked
// around without becoming a permanent part of the pavement colliders.
export function portrait({T,scene,site,collider,bytes}) {
  const angle=site.angle*PI/180,c=cos(angle),s=sin(angle);
  const x=site.x-40.521346*c-26.476198*s,z=site.z-40.521346*s+26.476198*c;
  const u=x-4.47*c+.139*s,v=z-4.47*s-.139*c;
  const lo=u-.235,hi=u+.235,b=v-.204,d=v+.204;
  const bounds=[{pts:[lo,b,hi,b,hi,d,lo,d],x0:lo,z0:b,x1:hi,z1:d,low:site.y,top:site.y+1.82}];
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let mesh,active=false;
  function show(on){
    if(on===active)return;
    if(on)collider?.addExtra(bounds);
    else collider?.removeExtra(bounds);
    mesh.visible=active=on;
  }
  function update(pos,light,seconds=performance.now()/1000){
    const game=globalThis.__game,h=light??game?.clockH?.()??12,weather=game?.weather?.mode;
    const r2=(pos.x-x)**2+(pos.z-z)**2;
    const radius=(game?.mobile?.lowSpecActive?40:67)+(active?9:0);
    if(h<8 || h>=17.5 || weather==='rain' || weather==='snow' || weather==='storm' ||
      r2>radius*radius || (!active && (pos.x-u)**2+(pos.z-v)**2<1)){
      show(false);
      return;
    }
    if(!mesh){
      mesh=figures(T,bytes);
      mesh.position.set(x,site.y+.58,z);
      mesh.rotation.y=-angle;
      scene.add(mesh);
    }
    show(true);
    figureTier(T,mesh,Math.sqrt(r2),'portrait',.001);
    posing(mesh,seconds,reduced?.matches);
  }
  function dispose(){
    if(!mesh)return;
    show(false);
    scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh=null;
  }
  return {update,dispose};
}
