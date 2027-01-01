import {sides} from './north-songgok-palette.js';
import {rod} from './north-moorings.js';
import {nose,paint,fold,edge} from './north-songgok-bonnet.js';

const glass=0x455b6b,gasket=0x282e34,sky=0x8098ab;
function door(k,d){
  const p=(x,h,v=.97)=>[x,h,v*d];
  const segment=(a,b,v,w,t)=>k.face(p(...a,v),p(...b,v),p(...b,w),p(...a,w),t);
  k.box(-1.481,1.301,d*.924,1.314,.832,.081,fold);
  k.box(-1.482,1.3,d*.94,1.288,.797,.072,paint);
  k.box(-1.481,1.476,d*.981,1.29,.022,.017,edge);
  k.box(-1.021,1.609,d*.995,.172,.041,.039,gasket);
  const pts=[[-2.155,1.78],[-.832,1.78],[-.832,2.427],[-1.887,2.427]];
  const inner=[[-2.074,1.821],[-.882,1.821],[-.882,2.379],[-1.859,2.379]];
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    k.face(p(...pts[i]),p(...pts[j]),p(...inner[j]),p(...inner[i]),gasket);
    segment(pts[i],pts[j],.95,.974,paint);
  }
  k.face(...inner.map(([x,y])=>p(x,y)),glass,null,.526);
  k.face(p(-1.828,2.366,.977),p(-1.58,2.366,.977),
    p(-1.039,1.835,.977),p(-1.157,1.835,.977),0x4d6677);
  k.box(-1.784,2.095,d*.983,.034,.58,.02,gasket);
  for(const y of [1.526,2.299])rod(k,p(-2.01,y),p(-2.213,2.12,1.291),.018,gasket);
  k.box(-2.213,2.119,d*1.3,.084,.349,.19,gasket);
  k.box(-2.166,2.119,d*1.3,.02,.308,.16,sky);
  k.box(-1.531,.639,d*1.006,1.012,.089,.344,0x32363a);
  for(const x of [-1.92,-1.187])k.box(x,.759,d*.891,.114,.263,.07,fold);
  for(let i=0;i<4;i++)k.box(-1.531,.684,d*(.946+.057*i),.976,.017,.022,0x535457);
}
function screen(k){
  // Sloped windscreen, thin rebate with a rubber gasket and two wipers.
  const p=(s,v,t=0)=>[-2.277+s*.326-t,1.757+s*.711,v];
  function face(a,b,h,m,t,col){
    k.face(p(a,h,t),p(a,m,t),p(b,m,t),p(b,h,t),col,null,.52);
  }
  face(0,1,-.923,.923,0,gasket);
  face(.061,.945,-.873,.873,.01,glass);
  k.face(p(.166,.183,.017),p(.168,.394,.017),p(.936,.819,.017),p(.936,.492,.017),0x577388);
  for(const d of sides){
    rod(k,p(.055,d*.526,.032),p(.226,d*.487-.25,.034),.015,gasket);
    rod(k,p(.189,d*.461-.379,.042),p(.215,d*.461+.171,.042),.014,gasket);
  }
}
export function* cabin(k){
  yield* nose(k);
  k.box(-1.474,1.321,0,1.586,.892,1.866,paint);
  k.box(-.714,2.092,0,.196,.801,1.92,paint);
  k.box(-1.286,2.503,0,1.497,.124,2.023,edge);
  k.box(-1.281,2.581,0,1.301,.059,1.896,paint);
  k.box(-1.483,2.203,0,.825,.12,1.884,gasket);
  screen(k);
  for(const d of sides){
    rod(k,[-2.22,1.757,.916*d],[-1.895,2.475,.916*d],.074,paint);
    door(k,d);
    yield;
  }
}
