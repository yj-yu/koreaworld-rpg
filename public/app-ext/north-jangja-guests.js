import {workshop,footprint} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {people} from './north-jangja-people.js';
import {kettle,tea} from './north-jangja-pot.js';
import {crockery} from './north-jangja-china.js';
import {focus,place,top} from './north-jangja-dining.js';
import {deck} from './north-jangja-berth.js';
import {pour} from './north-jangja-pour.js';
import {serving,player,seats} from './north-jangja-place.js';

// The table is laid only while people are present. On closing,
// remove the server's contact along with the shared actor mesh.
export function* guests(T,scene,site,collider){
  const parts=[],parents=[],k=workshop(T);
  for(let i=0;i<3;i++){
    const p=new T.Object3D();
    parents.push(p);
    const add=name=>parts.push([i+'/'+name,[0,0,0],k.count,p]);
    yield* people(k,add,i);
    if(!i){add('urn');kettle(k);add('flow');tea(k);yield;}
    if(i===2)yield* seats(k,add);
  }
  parts.push(['dinner',[0,0,0],k.count]);
  yield* crockery(k,0,0,0);
  const {mesh,root,joints}=skinned(T,k,parts,null,'KP Jangja tea',
    new T.Vector3(focus,deck+.832,place-.457),2.375);
  const g=mesh.geometry;
  function release(){
    mesh.skeleton.dispose();g.dispose();mesh.material.dispose();
  }
  let ready=false;
  try{
    yield* bindActors(T,mesh,0);
    mesh.material.alphaHash=false;
    ready=true;
  }finally{if(!ready)release();}
  const {x,z,y,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  mesh.position.set(x,y,z);mesh.rotation.y=-r;
  mesh.matrixAutoUpdate=false;mesh.updateMatrix();
  const visits=parents.map((p,i)=>{
    const j={};
    for(const [key,bone]of Object.entries(joints))
      if(key.startsWith(i+'/'))j[key.slice(2)]=bone;
    return i?player(T,j,p,i):pour(T,j,p);
  });
  joints.dinner.position.set(focus,top,place);
  const origin={x:x+c*focus-s*serving,z:z+s*focus+c*serving,y:y+deck,angle};
  const blocks=[footprint(origin,.426,-.366,.517,1.845)];
  const pref=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let last=-Infinity,still;
  mesh.visible=false;
  scene.add(mesh);
  function close(){
    if(mesh.visible)collider?.removeExtra(blocks);
    mesh.visible=false;
  }
  function frame(ms,pos,hour=globalThis.__game?.clockH?.()??12){
    const dx=pos.x-origin.x,dz=pos.z-origin.z,d=dx*dx+dz*dz;
    const open=(hour>=11&&hour<14||hour>=17&&hour<21.5)&&d<10000;
    if(!open){close();return;}
    const hold=!!pref?.matches;
    if(!mesh.visible){
      if(Math.abs(c*dx+s*dz)<.913&&Math.abs(c*dz-s*dx)<.981)return;
      collider?.addExtra(blocks);mesh.visible=true;
    }else if(still===hold&&(hold||ms>=last&&ms-last<(d>1296?121:31)))return;
    still=hold;last=ms;
    for(const pose of visits)pose(hold?1.328:ms*.001);
    root.updateMatrixWorld(true);
  }
  return {frame,dispose(){
    close();scene.remove(mesh);globalThis.__koopRest?.discard?.(g);release();
  }};
}
