import {footprint} from './north-display-kit.js';
import {porter,loop} from './north-ragwon-stride.js';
import {barrow} from './north-ragwon-barrow.js';
import {clothes} from './north-ragwon-porter.js';

// Stop before meeting a visitor. Only the parked barrow and the
// stationary pedestrian need contact shapes in the street grid.
export function* deliveries(T,k,part,site,deck,collider,offset){
  const frame=new T.Object3D(),keys=[];
  const mark=id=>{part('cart/'+id,frame);keys.push(id);};
  yield* barrow(k,mark);
  yield* clothes(k,mark);
  return joints=>{
    const local={};
    for(const key of keys)local[key]=joints['cart/'+key];
    const pose=porter(T,frame,local,deck,offset);
    const blocks=[];
    let at=14.398,point,stamp,shown=false,pace=0;
    function clear(){
      if(blocks.length)collider?.removeExtra(blocks);
      blocks.length=0;
    }
    function reset(){
      clear();stamp=undefined;shown=false;pace=0;point=null;
    }
    function add(u,w,d,h){
      const {x,z,c,s}=point;
      const base={x:site.x+x+u*c,y:point.h,z:site.z+z+u*s,angle:Math.atan2(s,c)*180/Math.PI};
      blocks.push(footprint(base,w,-d,d,h));
    }
    function advance(ms,pos,hold,open){
      if(!open){
        if(shown)reset();
        return false;
      }
      point??=pose(at,pace);
      const dx=pos.x-site.x-point.x,dz=pos.z-site.z-point.z;
      const u=dx*point.c+dz*point.s,v=dz*point.c-dx*point.s;
      const distance=v*v+(u-Math.max(-1.17,Math.min(u,.316)))**2;
      if(!shown&&distance<1.62)return false;
      const dt=stamp==null?0:Math.max(0,Math.min(.116,(ms-stamp)*.001));
      stamp=ms;shown=true;
      if(hold||distance<(blocks.length?4.41:2.7225)){
        if(pace>0){
          pace=hold?0:Math.max(0,pace-4.15*dt);
          point=pose(at,pace);
        }
        if(!blocks.length){
          add(.012,.529,.463,.881);add(-1.13,.258,.222,1.68);
          collider?.addExtra(blocks);
        }
      }else{
        clear();
        pace=Math.min(1,pace+3.2*dt);
        const speed=1.011/Math.hypot(1,1.164*point.curve);
        at=(at+pace*speed*dt)%loop;
        point=pose(at,pace);
      }
      return true;
    }
    return {advance,reset};
  };
}
