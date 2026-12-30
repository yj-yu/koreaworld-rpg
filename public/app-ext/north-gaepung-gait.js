// Travel runs along local -X. A hoof on the ground gains exactly
// the distance that the animal travels. A cubic swing brings the
// hoof forward without a velocity jump at toe-off or landing.
import {reach} from './north-pedestrian.js';
import {measures,fetlock} from './north-gaepung-cattle.js';
const {sin,cos,PI,floor,atan2,pow,max,sqrt}=Math;
export const stride=1.388;
const tau=PI*2;
export function step(out,cycles,duty,length,lift){
  const t=cycles-floor(cycles);
  let p=0;
  if(t>duty)p=(t-duty)/(1-duty);
  out.x=length*(t-.5*duty-p*p*(3-2*p));
  out.y=lift*sin(PI*p)**2;
  out.z=sin(tau*p);
}

export function team(T,j,skull,nose){
  const limb=reach(T),foot=new T.Vector3(),swing=new T.Vector3();
  const {back,left,right}=j,tail=j.switch;
  const legs=[];
  for(const [end,e] of Object.entries(measures))for(const sign of [-1,1]){
    const id=end+sign;
    legs.push({...e,sign,fore:end==='front',high:j[id+'high'],low:j[id+'low'],shoe:j[id+'foot']});
  }
  const ring=new T.Vector3(),beam=new T.Vector3();
  const anchors={ring,beam};
  return (road,dist)=>{
    const t=dist/stride,p=t*tau;
    const h=road(-.535,0),b=road(.634,0);
    const pitch=atan2(b-h,1.169);
    const roll=.027*sin(p-.41);
    const sway=.028*cos(p-.24);
    back.position.set(0,(h+b)*.5+.014*cos(2*p+.77),sway);
    back.rotation.set(roll,.026*cos(p+1.17),pitch+.017*sin(2*p));
    tail.position.set(.857,1.21,0).applyQuaternion(back.quaternion).add(back.position);
    tail.rotation.set(.226*cos(.68*p)+.187*sin(.19*p),.035*sin(p),.079+.088*cos(.5*p));
    skull.position.set(-1.009,1.055,0).applyQuaternion(back.quaternion).add(back.position);
    skull.rotation.set(.018*sin(2*p),.041*sin(p+.52)+.057*cos(.31*p),
      pitch+.334+.058*cos(2*p+.411)+.055*cos(p*.247));
    left.rotation.x=.062*sin(p*.91)+.364*pow(max(0,sin(p*.174)),13);
    right.rotation.x=.069*cos(p*.71)-.358*pow(max(0,cos(p*.217)),12);
    for(const {x,z,h,upper,lower,duty,phase,sign,fore,high,low,shoe} of legs){
      step(swing,t-phase+(sign>0?.5:0),duty,stride,fore?.112:.136);
      const u=x+swing.x,v=z*sign;
      const top=road(u,v);
      const slope=atan2(road(u+.09,v)-road(u-.09,v),.18);
      shoe.position.set(u,top+swing.y+.004,v);
      shoe.rotation.z=slope+.223*swing.z-.031;
      foot.set(0,fetlock,0).applyQuaternion(shoe.quaternion).add(shoe.position);
      high.position.set(x+.116*swing.x,h,v).applyQuaternion(back.quaternion).add(back.position);
      // The shoulder blade slides under the withers. Carry the
      // attachment up as the leg passes the vertical. This keeps
      // the planted front cannon almost straight, without stretching
      // either segment. Leave a larger bend at the rear hock.
      const dx=high.position.x-foot.x,dz=high.position.z-foot.z;
      const length=upper+lower-(fore?.008:.044)-swing.y*.824;
      high.position.y=foot.y+sqrt(max(.001,length*length-dx*dx-dz*dz));
      limb(high,low,foot,upper,lower,fore?-1:1,0,.072*sign);
    }
    ring.fromArray(nose).applyQuaternion(skull.quaternion).add(skull.position);
    beam.set(-.89,1.345,0).applyQuaternion(back.quaternion).add(back.position);
    return anchors;
  };
}
