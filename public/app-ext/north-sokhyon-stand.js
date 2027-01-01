import {shelter} from './north-sokhyon-wait.js';
import {apron} from './north-sokhyon-bay.js';
import {trough} from './north-sokhyon-box.js';
import {workshop,footprint,plotHeight} from './north-display-kit.js';
import {lettering,white} from './north-sokhyon-paint.js';
import {wheels,axles} from './north-sokhyon-wheels.js';
import {skirts} from './north-sokhyon-skirts.js';
import {cab} from './north-sokhyon-front.js';
import {sides} from './north-sokhyon-sides.js';
import {cap} from './north-sokhyon-lid.js';
import {riders} from './north-sokhyon-inside.js';
import {power} from './north-sokhyon-wires.js';

// Fit the sprung body to the grade between the two axles.
// Each tyre still rests on its individual ground sample.
function rest(ground){
  const X=3.586,Z=-3.934;
  const at=(x,z)=>ground(x+X,z+Z)+.023;
  const h=x=>(at(x,-.998)+at(x,.998))/2;
  const tilt=x=>(at(x,.998)-at(x,-.998))/1.996;
  const [a,b]=axles,dx=(h(b)-h(a))/(b-a),dz=(tilt(a)+tilt(b))/2;
  const base=h(a)-dx*a;
  const height=(x,z)=>base+dx*x+dz*z;
  const bus=(x,y,z)=>[X+x,y+height(x,z),Z+z];
  return {X,Z,bus,offset:(x,z)=>at(x,z)-height(x,z)};
}

export function createScenery({T,scene,sites:[site],collider,terrain}){
  const {x,y,z,angle}=site,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000),bounds=[];
  const meshes=[];
  let gone=false;
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    const at=plotHeight(tx,tz,tile);
    const ground=(u,v)=>at(x+c*u-s*v,z+s*u+c*v)-y;
    function solid(u,v,w,d,h){
      bounds.push(footprint({x:x+c*u-s*v,z:z+s*u+c*v,angle,y:y+ground(u,v)-.134},w,-d,d,h+.134));
    }
    const k=workshop(T,64,white),gl=workshop(T,64,white);
    const {X,Z,bus,offset}=rest(ground);
    wheels(k,offset);
    skirts(k);cab(k,gl);sides(k,gl);cap(k,gl);riders(k);
    const first=k.count,windows=gl.count;
    solid(X,Z,5.521,1.19,3.479);
    power(k,ground,bus,solid);
    apron(k,ground);shelter(k,gl,ground,solid);trough(k,ground,solid);
    function show(source,n,name,material){
      const g=source.finish(),p=g.attributes.position;
      for(let i=0;i<n;i++)p.setXYZ(i,...bus(p.getX(i),p.getY(i),p.getZ(i)));
      const rgb=g.attributes.color;
      g.setAttribute('color',new T.BufferAttribute(Uint8Array.from(rgb.array,a=>Math.round(a/257)),3,true));
      g.computeBoundingBox();g.computeBoundingSphere();
      const m=new T.Mesh(g,material);
      m.name=name;
      m.castShadow=m.receiveShadow=!material.transparent;
      m.position.set(x,y,z);m.rotation.y=-t;
      m.updateMatrix();m.matrixAutoUpdate=false;
      scene.add(m);meshes.push(m);
    }
    show(k,first,'KP Sokhyon layover',new T.MeshStandardMaterial({
      map:lettering(T),vertexColors:true,roughness:.74,side:T.DoubleSide
    }));
    show(gl,windows,'KP Sokhyon glass',new T.MeshStandardMaterial({
      vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.48,
      roughness:.19,metalness:.15,depthWrite:false,forceSinglePass:true
    }));
    collider?.addExtra(bounds);
  });
  return {ready,dispose(){
    if(gone)return;
    gone=true;
    if(meshes.length)collider?.removeExtra(bounds);
    for(const m of meshes){
      m.removeFromParent();m.geometry.dispose();m.material.map?.dispose();m.material.dispose();
    }
    meshes.length=0;
  }};
}
