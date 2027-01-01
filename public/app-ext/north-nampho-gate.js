import {paving} from './north-nampho-walkway.js';
import {plotHeight} from './north-display-kit.js';
import {kerb} from './north-nampho-kerb.js';
import {schoolmates} from './north-nampho-schoolmates.js';

// These two children belong to this scene only. They have no resident
// records. Place both pupils and the roadside posts on the same DEM.
export function createScenery({T,scene,terrain,sites:[site],collider}){
  const {x,y,z,angle}=site,tx=Math.floor(x/1000),tz=Math.floor(z/1000);
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
  const bounds=[],quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let task,gone=false,posts,team,shown=false,stamp,d=5.3,still;
  function* build(crown){
    posts=yield* kerb(T,site,crown,at,bounds);
    collider?.addExtra(bounds);
    scene.add(posts);
    yield;
    team=yield* schoolmates(T,site,(u,v)=>crown(u,v)+paving(u,v));
    scene.add(team.mesh);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    const read=plotHeight(tx,tz,tile);
    task=build((u,v)=>read(x+u*c-v*s,z+u*s+v*c)-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(task);
    while(!task.next().done){ /* previews and local checks */ }
  });
  function frame(now,pos,hour){
    if(!team||gone)return;
    const g=globalThis.__game,wx=g?.weather,m=wx?.mode;
    const hr=hour??g?.clockH?.()??12;
    const d2=(x-pos.x)**2+(z-pos.z)**2;
    const far=(g?.mobile?.lowSpecActive?34:56)+(shown?8:0);
    if(d2>far*far||hr<7||hr>=17.25||m==='storm'||m==='snow'||m==='rain'||wx?.feelsC<9){
      team.mesh.visible=shown=false;
      stamp=undefined;return;
    }
    const freeze=!!quiet?.matches;
    if(shown&&freeze&&still)return;
    const elapsed=stamp==null?0:Math.min(125,Math.max(0,now-stamp));
    if(shown&&freeze===still&&elapsed<(d2>900?65:29))return;
    stamp=now;
    if(!freeze)d=(d+elapsed*.001075)%team.lap;
    team.pose(d,freeze?1:0);
    team.mesh.visible=shown=true;still=freeze;
  }
  return {ready,frame,dispose(){
    if(gone)return;
    gone=true;task?.return();
    if(posts){
      collider?.removeExtra(bounds);
      posts.removeFromParent();posts.geometry.dispose();posts.material.dispose();
    }
    team?.dispose();team=posts=task=null;
  }};
}
