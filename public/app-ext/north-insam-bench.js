// Inspection bench between the open shade and the road. Rest
// the sample case at a slight angle above the board joints.
import {frame} from './north-kimchaek-kit.js';
import {root} from './north-insam-roots.js';
import {log,seed} from './north-insam-paint.js';
import {basket,lining} from './north-insam-trays.js';
import {sides,stop} from './north-insam-beds.js';

const oak=0x845139,cedar=0xd3965d,stain=0x802a19;
function rack(k){
  const h=.298,w=.428;
  k.box(0,.015,0,w*2,.03,h*2,0x60613b);
  for(const d of sides){
    k.box(d*w,.049,0,.024,.094,2*h,stain);
    k.box(0,.049,d*h,w*2+.024,.094,.019,stain);
    k.box(0,.094,d*h,w*2+.026,.008,.021,0xe2b065);
    k.box(d*w,.094,0,.027,.008,2*h,0xe2b065);
    k.box(.351*d,.055,h+.011,.094,.051,.007,0xc78537);
    k.box(d*.14,.052,0,.011,.066,.577,cedar);
  }
  const r=seed(31713);
  for(let i=0;i<117;i++){
    const x=.786*(r()-.5),z=.506*(r()-.5);
    const q=frame(k,[x,.031+.007*r(),z],360*r());
    q.face([-.041,.012,-.033],[.041,.008,-.03],[.034,.026,.032],
      [-.033,.011,.028],i%3?0x7c8b41:0x4b632b);
  }
}

export function* bench(k,read,block){
  const u=stop,v=1.193,h=read(u,v)+.712;
  block(u,h-.71,v,2.49,.733,1.137);
  const q=frame(k,[u,h,v]);
  for(const s of sides){
    for(const d of sides){
      const y=read(u+s*1.04,v+d*.269)-h-.089;
      q.box(s*1.04,y*.5,d*.269,.079,-y,.079,0xfde5cd,log);
    }
    q.box(s*1.04,-.429,0,.061,.066,.624,oak);
    q.box(0,-.085,s*.269,2.274,.113,.052,oak);
    for(let i=0;i<8;i++)q.box(-1.036+.296*i,-.078,.298*s,.018,.018,.009,0x392923);
  }
  q.box(0,-.435,0,2.194,.071,.056,cedar);
  for(let i=-2;i<=2;i++){
    q.box(0,-.02,i*.147,2.49,.041,.143,i%2?0xffe9c8:0xf5e1be,log);
  }
  yield;
  q.box(0,.062,-.236,.758,.123,.045,oak);
  const tray=frame(q,[0,.078,0],0,-.233);
  rack(tray);
  for(let j=-1;j<=1;j++){
    root(frame(tray,[j*.28,.084,-.174],j*2.04,1.57),j>0?1:-1);
    yield;
  }
  for(const s of sides){
    const b=frame(q,[s*.832,.012,0],s*11.36);
    basket(b,.292,.228,.126);
    lining(b,seed(18589+s),.292,.228,.063);
    root(frame(b,[s*.065,.124,-.124],s*37.16,1.47),s);
    yield;
  }
}
