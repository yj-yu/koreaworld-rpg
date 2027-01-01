// Local arms bend in opposite directions. Solve from the point of
// contact each time so the lid and the can stay between the fingers.
import {reach} from './north-pedestrian.js';

const {sin,cos,PI,min,max}=Math;
const sides=[-1,1],tau=2*PI;

export function arrange(T,model,spots){
  const limb=reach(T),j=model.joints;
  function show(t,delay,duration){
    const s=t-delay;
    const u=max(0,min(1,s,duration-s));
    return u*u*(3-2*u);
  }
  return function pose(t){
    const h=show(t,1,4.8),d=show(t,5.23,4.62);
    const a=t*tau/11,u=sin(a),v=cos(a*2);
    const x=spots[0]+h*.057,z=.312+.133*h,y=1.099+.126*h+.017*u;
    j.case.position.set(x,y,z);
    j.case.rotation.y=.173*u;
    const b=spots[1]+.075+.062*d,c=.293+.099*d,f=1.109+.171*d+.016*v;
    j.drink.position.set(b,f,c);
    j.drink.rotation.y=.721*v;
    for(let i=0;i<2;i++){
      j['head'+i].rotation.set(.169-(i?d:h)*.214+.052*sin(a*4+i),
        i?-.115+.142*u:.238*(1-h)+.129*v,.047*sin(a*3+i));
      for(const n of sides){
        const tag=i+'_'+n,palm=j['palm'+tag];
        if(!i){
          const sign=j.case.rotation.y;
          palm.position.set(x+n*.18*cos(sign)-.042*sin(sign),y-.015,z-n*.18*sin(sign)-.042*cos(sign));
          palm.rotation.set(.063,sign,-n*1.086);
        }else if(n===1){
          palm.position.set(b+.071,f-.017,c-.034);
          palm.rotation.set(.18,0,-1.32);
        }else{
          palm.position.set(b-.057-.092*(1-d),f-.127-.061*d+.033*u,c-.052);
          palm.rotation.set(-.279,.108,.156);
        }
        limb(j['arm'+tag],j['wrist'+tag],palm.position,.31,.279,n*.78,-1,-.327);
      }
    }
    model.root.updateMatrixWorld(true);
  };
}
