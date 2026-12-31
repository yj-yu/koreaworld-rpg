import {reach} from './north-pedestrian.js';
import {drape} from './north-hyoksin-hem.js';
import {flutter} from './north-hyoksin-flags.js';

const {sin,cos,PI,atan2,max}=Math;
export function sequence(T,j,parent,at,mark,i){
  const {body,head,bag}=j;
  const {u,v,a,h}=mark,c=cos(a),s=sin(a),y=at(u,v);
  parent.position.set(u,y,v);parent.rotation.y=-a;parent.scale.setScalar(h);
  const floor=(x,z)=>(at(u+h*(c*x-s*z),v+h*(s*x+c*z))-y)/h;
  const tilt=(x,z)=>atan2(floor(x+.11,z)-floor(x-.061,z),.171);
  bag.position.set(1.079,floor(1.079,.054)+.008,.054);
  bag.rotation.set(0,.083*sin(i*3.1),tilt(1.079,.054));
  const limb=reach(T),axis=new T.Vector3();
  const arms=[-1,1].map(d=>{
    const x=d*.062,z=d*(.136+.013*sin(i*4.5));
    const pitch=tilt(x,z),heel=floor(x-.044,z),toe=floor(x+.119,z);
    const foot=new T.Vector3(x,max(heel+.044*sin(pitch),toe-.119*sin(pitch))+.105,z);
    const pivot=new T.Vector3(.119,-.103,0);
    const shoe=j['shoe'+d];
    shoe.rotation.z=pitch;
    const hold=pivot.clone().applyQuaternion(shoe.quaternion).add(foot);
    return {d,pitch,hold,pivot,shoe,hip:j['hip'+d],shin:j['shin'+d],
      arm:j['arm'+d],cuff:j['cuff'+d],wand:j['wand'+d],flag:flutter(T,j,d)};
  });
  const phase=.051*sin(i*3.71)+.036*(i%3);
  return t=>{
    const p=2*PI*t/5.712+phase,w=sin(2*p),shift=sin(2*p+.54);
    body.position.set(.016+.015*cos(2*p),.824-.026*cos(4*p),.049*shift);
    body.rotation.set(.052*w,.29*sin(p),-.097+.055*cos(2*p),'YXZ');
    head.position.set(.016,.535,0).applyQuaternion(body.quaternion).add(body.position);
    head.rotation.set(.014*w,.237*sin(p)-.13+.039*sin(i*5),-.019+.032*sin(4*p));
    for(const {d,pitch,hold,pivot,shoe,hip,shin,arm,cuff,wand,flag}of arms){
      shoe.rotation.z=pitch-.171*max(0,-shift*d)**3;
      shoe.position.copy(hold).sub(axis.copy(pivot).applyQuaternion(shoe.quaternion));
      hip.position.set(0,0,.091*d).applyQuaternion(body.quaternion).add(body.position);
      limb(hip,shin,shoe.position,.383,.379,1,0,.108*d);
      arm.position.set(.003,.399,.179*d).applyQuaternion(body.quaternion).add(body.position);
      const lift=.241-.703*cos(p)+d*.461*w;
      const spread=.641+.208*sin(p*d-.85)+.138*shift*d;
      const l=.512+.033*cos(p*3+d);
      wand.position.set(cos(spread)*cos(lift),sin(lift),d*sin(spread)*cos(lift))
        .multiplyScalar(l).add(arm.position);
      limb(arm,cuff,wand.position,.294,.271,-.64,-1,.524*d);
      flag(.693+.547*lift,.643+.213*sin(p+1.25*d),.291*d+.418*sin(3*p),6*p+i*.131+d);
    }
    drape(j);
  };
}
