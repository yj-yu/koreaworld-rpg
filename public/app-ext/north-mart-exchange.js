import {reach} from './north-pedestrian.js';
import {stalls,runs} from './north-mart-cabinet.js';

export const sale=[stalls[2],runs[0]+.391];
export const stand=s=>[sale[0]+.61*s,.018,sale[1]-.197*s];
const clamp=x=>Math.max(0,Math.min(1,x));
function ease(t,a,b){
  const x=clamp((t-a)/(b-a));
  return x*x*(3-2*x);
}

// The shopper closes her hand before the seller lets go. Grip the
// bottle at different heights. Leave it on the counter by the bag.
export function trade(t){
  const take=ease(t,.097,.789),give=ease(t,1.73,2.671);
  const release=ease(t,3.134,4.062),away=ease(t,5.648,6.274);
  const pass=ease(t,1.248,2.514),draw=ease(t,3.43,4.966);
  const lift=ease(t,.892,1.787),place=ease(t,4.322,5.529);
  const up=lift-place;
  const bottle=[.211*(1-pass)-.214*draw,.937+.191*up,-.047*(1-pass)+.04*draw];
  function palm(s){
    const a=s>0?take-release:give-away;
    const u=.197+s*bottle[2],h=bottle[1]+(s>0?.172:.083)-.018;
    const d=.61-s*bottle[0]-.089;
    return [.259+(u-.259)*a,1.009+(h-1.009)*a,.289+(d-.289)*a];
  }
  return {bottle,hands:[palm(1),palm(-1)],up};
}

export function perform(T,mesh,first,local,offsets){
  const p=mesh.geometry.attributes.position;
  const {x:sx,y:sy,z:sz}=mesh.scale;
  const limb=reach(T),point=new T.Vector3(),target=new T.Vector3();
  const rig=Array.from({length:9},()=>new T.Object3D());
  function draw(t){
    const {bottle,hands,up}=trade(t);
    rig[8].position.set(sale[0]+bottle[0],bottle[1],sale[1]+bottle[2]);
    for(let i=0;i<2;i++){
      const a=i*4;
      const upper=rig[a],lower=rig[a+1],hand=rig[a+2],head=rig[a+3];
      target.fromArray(hands[i]);
      upper.position.set(.176,1.306,.026);
      limb(upper,lower,target,.323,.306,1,-.65,-.44);
      hand.position.copy(target);
      head.position.set(0,1.542,.044);
      head.rotation.set(.281-.153*up,.188-.093*up,i?.06:-.029);
    }
    for(let j=0;j<9;j++){
      const s=j<4?1:j<8?-1:0;
      const [u,h,v]=s?stand(s):[0,0,0];
      for(let i=offsets[j];i<offsets[j+1];i++){
        const b=rig[j];
        point.fromArray(local,i*3).applyQuaternion(b.quaternion).add(b.position);
        const x=s?u-s*point.z:point.x,z=s?v+s*point.x:point.z;
        p.setXYZ(first+i,x/sx,(h+point.y)/sy,z/sz);
      }
    }
    p.clearUpdateRanges();p.addUpdateRange(first*3,local.length);p.needsUpdate=true;
  }
  return draw;
}
