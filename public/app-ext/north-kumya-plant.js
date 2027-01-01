import {locate} from './north-kumya-loop.js';
import {reach} from './north-pedestrian.js';
import {measures,fetlock} from './north-gaepung-cattle.js';
import {thigh,shin} from './north-gaepung-handler.js';

// Map the along-track offset of a planted foot back to the point
// where its owner passed it. This also preserves the cubic swing
// from the straight-line gait when entering or leaving a turn.
export function plant(T,j){
  const contact=new T.Vector3(),edges=[-1,1];
  const limbs=[],solve=reach(T),point=new T.Vector3(),old={};
  for(const s of [-1,1]){
    for(const [part,m]of Object.entries(measures)){
      const id=part+s;
      limbs.push({s,...m,z:s*m.z,foot:j[id+'foot'],hi:j[id+'high'],lo:j[id+'low'],
        bend:part==='front'?-1:1});
    }
    limbs.push({s,x:-1.209,z:1.121+s*.114,foot:j['shoe'+s],hi:j['hip'+s],
      lo:j['calf'+s],upper:thigh,lower:shin,bend:-1,human:true});
  }
  return (path,road,d)=>{
    for(const {s,x,z,foot,hi,lo,upper,lower,bend,human} of limbs){
      const p=foot.position;
      locate(old,d-(p.x-x));
      const turn=old.angle-path.angle;
      const u=old.x+x*old.c+z*old.s-path.x,v=old.z-x*old.s+z*old.c-path.z;
      const lift=p.y-road(p.x,p.z)-(human?.009:.004);
      p.x=u*path.c-v*path.s;p.z=u*path.s+v*path.c;
      p.y=road(p.x,p.z)+lift+(human?.009:.004);
      foot.rotation.set(0,turn,foot.rotation.z,'YXZ');
      if(lift<.033){
        const w=human?.041:.064;
        for(const end of edges)for(const side of edges){
          const edge=human?(end<0?-.154:.066):(end<0?-.133:.032);
          contact.set(edge,0,side*w).applyQuaternion(foot.quaternion);
          const y=road(p.x+contact.x,p.z+contact.z)-contact.y;
          p.y=Math.max(p.y,y+.0015);
        }
      }
      point.set(0,human?.114:fetlock,0).applyQuaternion(foot.quaternion).add(p);
      if(!human){
        const dx=hi.position.x-point.x,dz=hi.position.z-point.z;
        const span=upper+lower-(bend<0?.008:.044)-lift*.824;
        hi.position.y=point.y+Math.sqrt(Math.max(.001,span*span-dx*dx-dz*dz));
      }
      solve(hi,lo,point,upper,lower,bend,0,s*(human?.067:.072));
    }
  };
}
