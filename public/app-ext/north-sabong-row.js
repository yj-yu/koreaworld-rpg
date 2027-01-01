// A three-storey row on an estimated footprint. The two upper
// storeys share the same balcony posts and brick-red parapets.
import {signs,strip,shell,haze,coal,clay,sand,rear,entry,windowAt} from './north-sabong-windows.js';

const grey=0x677579;
function parapet(m,x,h){
  const v=5.546;
  m.rail(x,h-.137,5.08,5.636,.21,1.395,shell);
  m.rail(x,h+.108,v,5.298,.202,.175,clay);
  m.rail(x,h+.907,v,5.298,.112,.187,clay);
  for(let i=-7;i<=7;i++){
    const a=x+i*.34;
    strip(m,a,h+.295,v+.053,.128,.633,clay);
    strip(m,a,h+.404,v+.085,.167,.384,0xd49472);
  }
  for(const d of signs)windowAt(m,x+1.344*d,h+.676,4.42,1.883,1.523,d);
}
function shop(m,x,tone){
  const v=5.64;
  m.block(x,.52,5,3.812,1.976,1.218,0xa95e47);
  entry(m,x,.116,v,tone);
  for(const d of signs){
    const u=x+4.887*d;
    // Keep a real display recess. Lights and stock are set back
    // from the rail, never in the footway.
    m.block(x+8.645*d,.52,5,1.911,1.976,1.217,0xa95e47);
    m.block(u,.539,5.084,6.071,.143,1.393,shell);
    m.block(u,2.332,5.09,6.071,.136,1.412,shell);
    for(const t of signs){
      m.block(u+2.929*t,.665,5.073,.176,1.672,1.434,shell);
      m.rail(u+.96*t,.617,5.714,.103,1.768,.219,shell);
    }
    for(let j=-1;j<=1;j++){
      const k=u+1.916*j;
      m.pane(k,.636,4.495,1.922,1.764,j===0?haze:coal);
      strip(m,k,2.013,5.84,1.822,.057,shell);
    }
    m.rail(u,.477,5.758,6.358,.143,.463,0xdddccc);
  }
  m.rail(x,2.941,5.731,18.974,.286,.583,shell);
}

export function row(m){
  m.block(0,-.348,-.59,57.23,9.845,10.011,sand);
  m.block(0,2.413,5.003,57.227,.751,1.209,0xa95e47);
  m.block(0,-.331,5.111,57.332,.882,1.132,0x796e68);
  for(const i of [-1,0,1]){
    const u=i*19.064;
    shop(m,u,i===-1?clay:grey);
    for(const d of signs){
      const x=u+6.106*d;
      m.block(x,3.182,5.004,6.859,6.256,1.229,sand);
      m.block(u+2.727*d,3.154,5.101,.243,6.343,1.389,shell);
      for(const dd of signs){
        const a=x+1.656*dd;
        for(const j of [1,2])windowAt(m,a,.854+j*3.115,5.624,1.852,1.518,i+j+dd);
        rear(m,3,.224,3.1,a,1.716,-5.619);
      }
      rear(m,3,.198,3.1,u+d*1.577,1.658,-5.619);
    }
    for(const j of [1,2])parapet(m,u,.129+j*3.126);
    m.block(u+8.776,9.841,-.619,.751,1.413,.655,0xa69379);
    m.block(u+8.776,11.216,-.619,.916,.151,.784,grey);
  }
  m.block(0,9.44,0,57.951,.264,11.933,shell);
  for(const d of signs){
    const x=d*28.582;
    m.face([[x,9.585,5.823*d],[x,9.583,-5.823*d],[x,10.536,0]],sand);
    for(const v of [-2.596,2.596])for(let k=0;k<3;k++){
      m.pane(x+d*.121,.926+k*3.115,v,1.639,1.535,haze,0,-d);
    }
    const a=5.976*d,b=29.124*d;
    m.face([[-b,9.712,a],[b,9.712,a],[b,10.692,0],[-b,10.692,0]],grey);
    m.block(0,9.59,a,58.222,.172,.18,grey);
    for(let j=-14;j<=14;j++){
      const u=j*1.989;
      m.face([[u,9.77,a],[u+d*.094,9.77,a],[u+d*.094,10.75,0],[u,10.75,0]],0x9ba3a1,true);
    }
    m.block(x*.961,-.052,5.697,.141,9.67,.144,grey);
  }
  m.block(0,10.595,0,58.332,.195,.357,0x46595e);
  m.hit(0,0,57.37,11.22,10.65);
}
