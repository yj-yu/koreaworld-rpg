import {footprint} from './north-display-kit.js';
import {deck,water} from './north-jangja-berth.js';
import {level} from './north-jangja-course.js';
import {inside} from './north-jangja-etch.js';
import {spectators} from './north-jangja-cheer.js';
import {passage} from './north-jangja-passage.js';
import {rest} from './north-jangja-bench.js';
import {heat} from './north-jangja-heat.js';
import {hours} from './north-jangja-frost.js';

export function* race(T,scene,site,collider,install){
  const {x,z,y,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const crowd=spectators.map(([u,v,d])=>footprint({
    x:x+c*u-s*v,z:z+s*u+c*v,y:y+deck,angle:angle-d*180/Math.PI
  },.271,-.24,.397,1.826));
  const [l,d]=rest;
  crowd.push(footprint({x:x+c*l-s*d,z:z+s*l+c*d,y:y+deck,angle},
    .698,-.29,.269,.859));
  const pref=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const {crew,mesh,draw,root,release}=yield* heat(T);
  // Cast from the reverse side. The cleared sheet faces upwards
  // and receives shadows without drawing its own silhouette.
  mesh.material.shadowSide=T.BackSide;
  mesh.position.set(x,y+water,z);
  mesh.rotation.y=-r;
  mesh.matrixAutoUpdate=false;
  mesh.updateMatrix();
  const fade=passage(mesh,crew);
  let open=false,still,last;
  scene.add(mesh);
  draw(true,0);

  function close(){
    if(!open)return;
    collider?.removeExtra(crowd);
    draw(true,0);
    open=false;
  }
  function frame(ms,pos,hour){
    const dx=pos.x-x,dz=pos.z-z,u=c*dx+s*dz,v=c*dz-s*dx;
    const dist=(u+48)**2+(v-94)**2;
    if(!hours(hour)||dist>44604){close();return;}
    const hold=!!pref?.matches;
    if(!open){
      if(Math.abs(u-l)<1.29&&Math.abs(v-d)<.954)return;
      if(spectators.some(([a,b])=>(u-a)**2+(v-b)**2<1.041))return;
      collider?.addExtra(crowd);
      open=true;
      draw(true,1);
    }else if(still===hold&&(hold||ms>=last&&ms-last<(dist<4096?23:59))){
      fade(u,v);
      return;
    }
    last=ms;still=hold;
    const t=hold?1.334:ms*.001;
    for(const m of crew)m.pose(t);
    root.updateMatrixWorld(true);
    fade(u,v);
  }
  install({frame,inside,level,dispose(){
    close();scene.remove(mesh);release();
  }});
}
