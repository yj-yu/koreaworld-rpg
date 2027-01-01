// A flock grazes while four sheep follow a ring in the open meadow.
// Front and hind support fractions follow the walkway study linked in
// NORTH_PHOTOS. The trail is a whole number of strides around.
import {reach} from './north-pedestrian.js';
import {lengths} from './north-sepho-fleece.js';

const {sin,cos,asin,atan2,PI,min,max,floor}=Math;
const stride=.795,R=stride*76/(2*PI),speed=1.06;
const clip=x=>max(0,min(1,x));
const ease=x=>{const t=clip(x);return t*t*(3-2*t);};
const shoulder=.307,hoof=.066;

export function graze(T,j,group,ground,spot,i){
  const [u,v,yaw,size,,moving]=spot;
  const {body,neck,head}=j;
  const down=reach(T),target=new T.Vector3(),hip=new T.Vector3();
  const legs=Array.from({length:4},(_,k)=>({
    a:j['thigh'+k],b:j['shin'+k],foot:j['hoof'+k],s:k%2?1:-1,front:k>1
  }));
  group.scale.setScalar(size);
  let x,z,c,s,y;
  function h(a,b){
    return (ground(x+size*(a*c-b*s),z+size*(a*s+b*c))-y)/size;
  }
  // A hoof at local offset (a,b) at another point on the same ring,
  // expressed in the current frame. This is constant in world space
  // from strike to release, even as the animal follows the curve.
  function anchor(a,b,arc){
    const t=arc/R,r=R-b;
    target.set(a*cos(t)+r*sin(t),0,b+r*(1-cos(t))+a*sin(t));
  }
  const fixed=new T.Vector3();
  return (t,walk,halt)=>{
    const d=speed*walk+u,turn=moving?d/R:yaw;
    c=cos(turn);s=sin(turn);
    x=moving?7.39+R*s:u;z=moving?45-R*c:v;
    y=ground(x,z);
    group.position.set(x,y,z);group.rotation.y=-turn;
    const climb=atan2(h(shoulder,0)-h(-shoulder,0),shoulder*2);
    const time=t+i*.749,step=d/stride;
    const phase=time*.503+i*2.134;
    const bite=moving?0:ease((sin(phase)+.739)*1.63);
    const bob=moving?.012*cos(step*4*PI):.004*sin(time*2.324);
    body.position.set(0,(moving?.531:.578)+bob-.022*bite,0);
    body.rotation.z=climb-.104*bite+(moving?.037*sin(step*2*PI):0);
    for(const {a,b,foot,s,front}of legs){
      const f=front?1:-1,x0=f*shoulder,z0=s*.134;
      const length=lengths[front?1:0];
      let rise=0,bearing=0;
      if(moving){
        const duty=front?.663:.689;
        const at=step-(front?.171:0)-(s>0?.5:0);
        const p=at-floor(at),arc=(duty*.5-p)*stride;
        anchor(x0,z0,arc);bearing=arc/R;
        if(p>duty){
          fixed.copy(target);
          anchor(x0,z0,arc+stride);
          const a=(p-duty)/(1-duty);
          target.lerp(fixed,1-ease(a));
          bearing+=stride*ease(a)/R;
          rise=.094*sin(PI*a)**2*(1-halt);
        }
      }else target.set(x0+(front?.063*bite:0)+.053*s,0,z0);
      foot.position.set(target.x,h(target.x,target.z)+hoof+rise,target.z);
      const u=cos(bearing),v=sin(bearing);
      const dy=h(target.x+.07*u,target.z+.07*v)-h(target.x-.038*u,target.z-.038*v);
      foot.rotation.set(0,-bearing,atan2(dy,.108));
      hip.set(x0,.014,s*.139).applyQuaternion(body.quaternion).add(body.position);
      if(moving)hip.x+=(target.x-hip.x)*.128;
      a.position.copy(hip);
      down(a,b,foot.position,...length,f,.031,.093*s);
    }
    neck.position.set(.315,.041,0).applyQuaternion(body.quaternion).add(body.position);
    const nod=moving?.076*cos(step*2*PI)+.054*halt*sin(time*2.1):.093*cos(time*1.97);
    let tilt=.938+nod,look=-.398+nod;
    if(bite>0){
      look+=(-1.194+.079*cos(time*3.01)-look)*bite;
      const dx=.239*cos(look)+.054*sin(look),dy=.239*sin(look)-.054*cos(look);
      const lift=.019+.017*sin(time*3.31);
      let low=-.774;
      for(let j=0;j<2;j++){
        const groundY=h(neck.position.x+.438*cos(low)+dx,0);
        low=asin(max(-.998,min(.998,(groundY+lift-dy-neck.position.y)/.438)));
      }
      tilt+=(low-tilt)*bite;
    }
    neck.rotation.z=tilt;
    head.position.set(.438,0,0).applyQuaternion(neck.quaternion).add(neck.position);
    head.rotation.set(.044*sin(2.17*time),(.117+.236*cos(time))*(1-bite),look);
  };
}
