// The flock waits when somebody steps in front of it. Keep these
// boxes still while registered with the street collision index.
import {footprint} from './north-display-kit.js';
const {cos,sin,PI,min,max}=Math;

export function presence(site,sets,collider){
  const rad=PI/180,c=cos(rad*site.angle),s=sin(rad*site.angle);
  const stand=[],line=[];
  let waiting=false,walk,then,stop=0;
  function release(a){
    if(!a.length)return;
    collider?.removeExtra(a);a.length=0;
  }
  function place(group,boxes){
    for(const {parent:p,spot}of sets){
      if(!!spot[5]!==group)continue;
      const {x,y,z}=p.position,r=-p.rotation.y,n=spot[3];
      const hand=spot[4]==='rake',reach=hand?.684:.074*n;
      const u=x+reach*cos(r),v=z+reach*sin(r);
      boxes.push(footprint({
        x:site.x+u*c-v*s,z:site.z+u*s+v*c,y:site.y+y,angle:site.angle+r/rad
      },hand?.951:.57*n,hand?-.29:-.223*n,hand?.867:.223*n,hand?1.77:1.071*n));
    }
    collider?.addExtra(boxes);
  }
  // All positions are local to the barn. A broader gap on departure
  // keeps the group from restarting while a walker is standing still.
  function advance(show,hold,t,x,z){
    const u=x*c+z*s,v=z*c-x*s;
    let far=true;
    if(!show){
      for(const {spot}of sets){
        if(!spot[5]&&(u-spot[0])**2+(v-spot[1])**2<(spot[4]==='rake'?5.1984:1.6129))return;
      }
      walk=t;then=t;
      for(const {sample}of sets)sample(t,t,0);
    }
    for(const {parent:p,spot}of sets){
      if(!spot[5])continue;
      const q=(p.position.x-u)**2+(p.position.z-v)**2;
      if(!show&&q<1.69)return;
      if(q<(waiting?2.27:1.834)**2)far=false;
    }
    const pause=!far||hold;
    const dt=min(.181,max(0,t-then));then=t;
    waiting=pause;
    if(!pause&&!stop){
      // Finish lifting any foot that was mid-swing when we stopped.
      release(line);
      walk+=dt;
    }
    stop=min(1,max(0,stop+(pause?1:-1)*dt*5.533));
    if(hold)stop=1;
    for(const {sample}of sets)sample(t,walk,stop);
    if(!stand.length)place(false,stand);
    if(pause&&!line.length)place(true,line);
    return true;
  }
  function reset(){
    release(stand);release(line);stop=0;waiting=false;
  }
  return {advance,reset};
}
