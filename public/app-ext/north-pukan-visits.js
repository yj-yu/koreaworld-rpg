// The yard and the two pupils share a skin. Pause before a walker
// reaches them. Only register stationary contacts with the street grid.
import {footprint} from './north-display-kit.js';
import {length} from './north-pukan-walk.js';

const {cos,sin,min,max,PI}=Math;
export function visits(site,collider,cast){
  const [keeper,...pupils]=cast;
  const r=PI/180,c=cos(site.angle*r),s=sin(site.angle*r);
  const line=[],home=[];
  let stop=0,at=20.67,pause=false,last,shown=false;
  function clear(boxes){
    if(boxes.length)collider?.removeExtra(boxes);
    boxes.length=0;
  }
  function box(id,boxes){
    const {parent}=id,{x,y,z}=parent.position;
    const p={x:site.x+x*c-z*s,z:site.z+x*s+z*c,y:site.y+y,angle:site.angle-parent.rotation.y/r};
    boxes.push(footprint(p,id===keeper?.231:.186,-.213,.213,1.69));
  }
  function reset(){
    clear(line);clear(home);
    pause=shown=false;stop=0;last=undefined;
  }
  function advance(ms,hold,dx,dz,growing){
    const x=dx*c+dz*s,z=dz*c-dx*s;
    const near=({parent:p},limit)=>(x-p.position.x)**2+(z-p.position.z)**2<limit*limit;
    const dt=last==null?0:min(.137,max(0,ms-last)*.001);last=ms;
    if(!shown)for(const child of pupils)child.pose(at,stop);
    const room=shown||!pupils.some(k=>near(k,1.07));
    pause=hold||pupils.some(k=>near(k,pause?1.97:1.54));
    stop=hold?1:min(1,max(0,stop+(pause?1:-1)*dt*5));
    if(room){
      if(!pause&&!stop){
        clear(line);at=(at+dt*1.043)%length;
      }
      for(const child of pupils)child.pose(at,stop);
      if(pause&&!line.length){
        for(const child of pupils)box(child,line);
        collider?.addExtra(line);
      }
    }
    shown=room;
    const yard=growing&&(!!home.length||!near(keeper,.735));
    if(yard){
      keeper.pose(hold?2.32:ms*.001);
      if(!home.length){box(keeper,home);collider?.addExtra(home);}
    }else clear(home);
    return {yard,room};
  }
  return {advance,reset};
}
