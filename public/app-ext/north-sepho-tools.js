// Split wood along the kitchen wall and a pair of long-handled tools.
// Keep the porch, its steps and the track to the lane clear.
import {both} from './north-sepho-roofs.js';
import {rod} from './north-moorings.js';
import {wood,tin} from './north-sepho-paint.js';

const board=0x754634,iron=0x566063,ash=0xc79a61;
function log(k,x,h,v,len,r,n){
  const tone=n%2?0x633d2d:0x735337;
  const a=(i,t)=>{
    const ang=1.256637*i+n*.772;
    return [x+r*Math.cos(ang),h+r*Math.sin(ang),v+t];
  };
  const end=n%3?0xa57a4d:0xd2ab72;
  for(let i=0;i<5;i++)k.face(a(i,0),a(i+1,0),a(i+1,len),a(i,len),tone);
  for(let i=1;i<4;i++)k.face(a(0,0),a(i,0),a(i+1,0),null,end);
}

function rack(k,x,v){
  for(const d of both){
    const a=x+1.071*d;
    for(const s of both)k.box(a,.426,v+s*.316,.085,1.018,.089,board);
    k.box(a,.231,v,.149,.124,.861,ash);
  }
  for(const s of both)k.box(x,.164,v+s*.265,2.366,.131,.086,board);
  k.box(x,.954,v,2.408,.078,.937,0x7e9d98,tin);
  k.box(x,.522,v+.057,1.886,.639,.423,0xb8a087,wood);
  for(let i=0;i<4;i++){
    for(let j=0;j<11-i;j++){
      const u=x+(j-5+.5*i)*.184,h=.307+.154*i+.017*Math.cos(21*j+i);
      const a=v-.403-.06*Math.cos(1.72*j+i);
      log(k,u,h,a,.592,.091+.018*Math.sin(i+j),i*12+j);
    }
  }
}

function fork(k,x,v){
  rod(k,[x,.306,v],[x+.309,1.948,v+.426],.022,ash);
  rod(k,[x,.296,v],[x+.021,.446,v+.036],.027,iron);
  k.box(x,.294,v,.272,.039,.059,iron);
  for(const d of [-3,-1,1,3]){
    const u=x+.041*d;
    rod(k,[u,.319,v],[u,.153,v-.032],.012,iron);
    rod(k,[u,.154,v-.032],[u,.036,v-.137],.009,iron);
  }
  const a=x-.543;
  rod(k,[a,.142,v+.034],[a+.168,1.469,v+.42],.027,0x966943);
  const p=(d,h,w)=>[a+d,h,v+w];
  k.face(p(-.117,.056,-.153),p(.117,.056,-.153),p(.087,.238,.031),p(-.081,.238,.031),0x707777);
  k.box(a,.216,v+.027,.062,.14,.065,iron);
}

export function tools(k,q,block){
  const v=-q.depth/2-.479;
  if(q.i===1){
    rack(k,4.883,v);
    block(4.883,-.137,v,2.419,.978,1.158);
    fork(k,-4.363,v);
    block(-4.595,-.152,v+.124,1.081,.61,1.964);
  }
  const x=q.i===1?-6.073:5.168;
  k.barrel(x,v,[[.01,.229,0x776d5f],[.572,.251,iron],[.641,.268,0xabab9e],
    [.691,.268,iron],[.691,.207,0x565249],[.677,.198,0x514237],[.579,.192]],10);
  k.box(x,.692,v,.566,.036,.123,ash,wood);
  block(x,-.127,v,.531,.538,.853);
}
