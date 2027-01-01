// Daytime work on two level sections of the existing station paving.
// The two stands have separate loading radii. Keep their collision
// shapes and figures together when the clock or weather changes.
import {footprint} from './north-display-kit.js';

const {PI,cos,sin}=Math;

// The two triangles of a twisted piece of fabric have different normals.
export function cloth(kit,a,b,c,d,color){
  kit.face(a,b,c,null,color);
  kit.face(a,c,d,null,color);
}

export function daytime({T,scene,collider,sites:[site]},u,v,turn,parts,build,movement){
  const t=site.angle*PI/180,c=cos(t),s=sin(t),angle=site.angle+turn;
  const x=site.x+u*c-v*s,z=site.z+u*s+v*c,y=site.y+.12;
  const a=angle*PI/180,m=cos(a),n=sin(a);
  const hits=parts.map(([i,j,w,d,h])=>footprint(
    {x:x+m*i-n*j,z:z+n*i+m*j,y,angle},w/2,-d/2,d/2,h));
  let mesh,move,closed=false;
  function* assemble(){
    const rig=yield* build(T);
    move=movement(T,rig);
    mesh=rig.mesh;
    mesh.position.set(x,y,z);
    mesh.rotation.y=-a;
    mesh.visible=false;
    scene.add(mesh);
  }
  const job=assemble();
  let ready;
  if(globalThis.__koopWork)ready=globalThis.__koopWork.run(job);
  else while(!job.next().done){ /* source preview */ }
  function watch(hour,pos,now=performance.now(),offSeason=false){
    if(!mesh)return;
    const game=globalThis.__game,day=hour??game?.clockH?.()??12,sky=game?.weather?.mode;
    const d=pos?(pos.x-x)**2+(pos.z-z)**2:0;
    const open=!offSeason&&d<91**2&&day>=8&&day<18&&sky!=='rain'&&sky!=='snow'&&sky!=='storm';
    if(open&&!mesh.visible){
      if(pos&&hits.some(b=>pos.x>b.x0-.45&&pos.x<b.x1+.45&&pos.z>b.z0-.45&&pos.z<b.z1+.45))return;
      collider?.addExtra(hits);
      mesh.visible=true;
    }else if(!open&&mesh.visible){
      collider?.removeExtra(hits);
      mesh.visible=false;
    }
    if(mesh.visible)move(now,d>37**2);
  }
  return {ready,watch,dispose(){
    if(closed)return;
    closed=true;
    job.return();
    if(!mesh)return;
    if(mesh.visible)collider?.removeExtra(hits);
    scene.remove(mesh);
    mesh.skeleton.dispose();
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh=move=null;
  }};
}
