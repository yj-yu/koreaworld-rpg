// Onggi, a winnowing tray and flower pots on the sunny ledges.
import {wicker} from './north-pukan-paint.js';
import {rod} from './north-moorings.js';
import {court} from './north-pukan-plots.js';
import {place} from './north-pukan-finish.js';
const {cos,sin}=Math;
const glaze=0x673e2c,rim=0x412a23,clay=0x995536,reed=0xb68b52;
const pots=[[1.79,1.291],[1.79,1.687],[-1.81,-.593],[-1.81,-.18]];
function jar(k,x,z,d,hue){
  const b=.379,p=(h,r,t)=>[b+d*h,d*r,t];
  k.barrel(x,z,[p(0,.119,rim),p(.137,.158,hue),p(.308,.175,glaze),
    p(.341,.169,rim),p(.449,.118,hue),p(.458,.119,rim),p(.497,.15,rim),
    p(.521,.107,hue),p(.532,.057)],10);
}
export function* ledges(k,y){
  place(k,court,y);
  jar(k,1.78,-.518,1.05,0x75442d);
  jar(k,1.78,-.11,.792,0x814935);
  jar(k,1.78,.315,.918,0x493537);
  jar(k,-1.78,3.17,.841,0x513832);
  yield;
  for(const [x,z]of pots){
    k.barrel(x,z,[[.379,.093,clay],[.555,.143,0xd1875c],[.59,.144,0x653c24],[.59,.124]],8);
  }
  k.box(-1.81,.431,2.48,.312,.092,.798,0x936a3d);
  k.box(-1.81,.503,2.48,.391,.064,.768,0xf5d9a6,wicker);
  for(const s of [-1,1]){
    k.box(-1.81+s*.196,.517,2.48,.036,.12,.757,reed);
    k.box(-1.81,.525,2.48+s*.383,.397,.106,.036,reed);
  }
  for(let i=0;i<23;i++){
    const x=-1.82+.123*cos(i*2.771),z=2.216+.521*(i/22),h=.562+i%3*.012;
    const p=[x+.019,h+.023,z+.061];
    rod(k,[x-.023,h,z-.066],p,.011,i%3?0xae3721:0xea6228);
    rod(k,p,[x+.015,h+.048,z+.077],.006,0x556031);
  }
}
export function blossom(k,y){
  place(k,court,y);
  for(const [x,z]of pots){
    for(let i=0;i<9;i++){
      const a=i*2.398,t=.721+.091*sin(i*3.579),v=sin(a),u=cos(a);
      const b=[x+.131*u,t,z+.131*v];
      const p=(s,h)=>[x+.073*u-s*v,h,z+.073*v+s*u];
      k.face([x,.581,z],p(.044,t-.086),b,p(-.047,t-.092),i%2?0x6f9a35:0x487544);
      if(i%2===0){
        const [r,h,d]=b;
        k.face([r-.044,h,d],[r,h+.038,d-.049],[r+.044,h,d],[r,h-.014,d+.047],i%3?0xe79452:0xf9e295);
        k.face([r-.033,h+.036,d+.022],[r,h-.005,d+.02],[r+.031,h+.033,d-.022],null,0xe54530);
      }
    }
  }
}
