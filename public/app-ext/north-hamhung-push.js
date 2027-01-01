import {grips} from './north-hamhung-cart.js';
import {walk,stride,offsets} from './north-hamhung-steps.js';
import {reach} from './north-pedestrian.js';

const {cos,sin,PI}=Math;

export function rig(T,i,body,j,level){
  const pose=reach(T),step=walk(i,level);
  const [forward,height,width]=grips[i];
  j.jacket.add(j.winter);
  for(const s of [-1,1]){
    j['arm'+s].add(j['upper'+s]);
    j['elbow'+s].add(j['wrist'+s]);
  }
  return (d,p,still)=>{
    const y=step(d,p,body,j,still),t=d/stride[i]*2*PI;
    const theta=i?.612:.108,lean=theta+(still?0:.015*sin(t+.61));
    const c=cos(lean),s=sin(lean),l=sin(p.roll),r=cos(p.roll);
    const look=still?0:sin(d*.925+i*3.27)*.096;
    const down=(i?.279:.091)+(still?0:.044*sin(t));
    j.jacket.position.set(0,y,0);j.jacket.rotation.x=lean;
    j.head.position.set(0,y+.574*c,.574*s+.024);
    j.head.rotation.set(down,look,0,'YXZ');
    // Roll the grips with the cart. Cancel the sway of each pelvis
    // before solving the elbows so neither hand slides off the load.
    const sway=(body.position.x-p.x)*p.s-(body.position.z-p.z)*p.c;
    for(const e of [-1,1]){
      const hip=j['hip'+e],arm=j['arm'+e],palm=j['hand'+e];
      hip.position.set(.099*e,y,0);
      arm.position.set(.192*e,y+.369*c,.369*s+.013);
      palm.position.set(width*e*r-height*l-sway,
        p.y+height*r+width*e*l-body.position.y,forward-offsets[i]);
      palm.rotation.set(i?.421:-.182,.127*e,p.roll);
      pose(hip,j['knee'+e],j['shoe'+e].position,.417,.413,e*.057,.021,1);
      pose(arm,j['elbow'+e],palm.position,.314,.293,e*.524,-.8,i?-.438:-1);
    }
  };
}
