// Match the small clipped bushes that flank the lower flight in
// amrok.mjs. New leaves and stalks have no effect on the contacts.
import {source} from './north-kimchaek-kit.js';
import {foliage,shade} from './north-kuju-grit.js';

const {sin,cos,PI}=Math;
function tuft(k,x,z,next){
  const r=.073+.13*next();
  for(let i=0;i<6;i++){
    const a=i*2.43+next(),c=cos(a),s=sin(a);
    const d=r*(.511+.768*next()),h=.12+r*(.46+.45*next());
    const A=[x+.021*s,.069,z-.021*c],B=[x-.021*s,.069,z+.021*c];
    k.face(A,B,[x+c*d,h,z+s*d],null,i%2?0x91a04f:0x757b39,null,.59);
  }
}

export function shadow(k,x,z,w,d){
  k.face([x-w,.084,z+d],[x+w,.084,z+d],[x+w,.084,z-d],[x-w,.084,z-d],0xffffff,shade);
}

function bush(k,x,z,r,next){
  shadow(k,x,z,r*1.29,r*1.165);
  for(let i=0;i<33;i++){
    const w=(i%3===1?.238:.151)*r,t=i*2.4,h=i%3===0?.354:i%3===1?.775:1.101;
    const d=i%3===0?.951:i%3===1?.963:.638;
    const q=.17*next()-.072;
    const x0=x+r*cos(t)*(d+q),z0=z+r*sin(t)*(d+q)*.884,y0=.082+r*(h+q);
    function point(u,v){
      const s=u*w,e=-v*w*.616;
      return [x0+s*sin(t)+e*cos(t),y0+v*w,z0-s*cos(t)+e*sin(t)];
    }
    k.face(point(-1,-1),point(1,-1),point(1,1),point(-1,1),
      i%3===0?0x9eac88:i%3===1?0xbfd592:0xd4e5aa,foliage,.584);
  }
  for(let j=0;j<6;j++)tuft(k,x+r*cos(j*2),z+r*.941*sin(j*2),next);
}

export function* verge(k){
  const next=source(1405);
  for(const s of [-1,1]){
    for(const n of [-1,1]){
      for(const [x,z,r]of [[12.8,9.3,.62],[10.3,12.3,1.25],[7.9,12.6,.86],[4.58,10.99,.54]]){
        bush(k,x*s,z*n,r*(n>0?1:.74),next);
      }
      yield;
    }
    // Low tufts mostly stay along the base. Leave the worn track clear.
    for(let i=0;i<21;i++){
      const side=i%2?-1:1,u=2.82+next()*10.936;
      tuft(k,u*s,side*((u>8.2?7.04:7.67)+next()*.461),next);
      tuft(k,s*(1.811+.624*next()),side*(9.71+next()*13.36),next);
    }
    shadow(k,6.185*s,9.712,1.431,.671);
  }
  shadow(k,-11.432,14.274,.964,.795);
}
