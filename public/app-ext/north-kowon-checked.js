import {rings} from './north-arm-poses.js';
import {check} from './north-kowon-print.js';

export const skin=0xd49b78;
const brown=0x543f37;

// The checked weave wraps around the sleeves and waist, with a
// shorter repeat on each sleeve. Keep the collar and cuffs plain.
function jacket(k,rows,count=12){
  const [u,v,w,h]=check;
  const p=(j,i)=>{
    const [y,a,b,d=0]=rows[j],t=-2*i*Math.PI/count;
    return [a*Math.cos(t),y,d+b*Math.sin(t)];
  };
  const across=i=>u+i*w/count;
  for(let j=1;j<rows.length;j++){
    const y=v+h*(1-j/(rows.length-1));
    for(let i=0;i<count;i++){
      k.face(p(j-1,i),p(j-1,i+1),p(j,i+1),p(j,i),0xf1ddc6,
        [across(i),y,w/count,h/(rows.length-1)],.844);
    }
  }
}
export function shirt(k){
  rings(k,[[0,.358,0,.089,.084],[0,.472,0,.058,.064,skin],
    [0,.578,0,.052,.052,skin]],10);
  jacket(k,[[-.093,.219,.155],[.011,.212,.151],[.117,.17,.121],
    [.236,.189,.15,.014],[.327,.201,.163,.016],[.41,.214,.134],
    [.453,.149,.093],[.47,.066,.067]],16);
  k.box(0,.193,.151,.028,.31,.021,brown);
  for(const d of [-1,1]){
    k.face([.079*d,.456,.076],[.161*d,.419,.107],[.078*d,.347,.192],
      [.016*d,.388,.16],0xf3ddbb);
    k.face([.078*d,.347,.193],[.016*d,.388,.161],[0,.323,.192],
      [.058*d,.317,.191],brown);
  }
  for(const [h,z] of [[.068,.164],[.15,.166],[.23,.184],[.309,.195]])
    k.box(0,h,z,.017,.021,.008,0xefcd91);
}

export function sleeves(k,add,d){
  add('arm'+d);
  jacket(k,[[-.312,.068,.061],[-.22,.073,.079],[-.081,.092,.097],
    [.019,.089,.083],[.052,.063,.057],[.066,.011,.013]],9);
  add('cuff'+d);
  rings(k,[[0,-.269,0,.032,.034],[0,-.199,0,.043,.043,skin],
    [0,-.142,0,.059,.059,skin],[0,-.089,0,.073,.079,skin],
    [0,-.061,0,.077,.084,brown]],9);
  jacket(k,[[-.117,.08,.091],[-.087,.081,.092],[-.026,.081,.076],[.023,.068,.076]],9);
  add('hand'+d);
  rings(k,[[0,-.06,0,.022,.028],[0,-.037,0,.037,.051,skin],
    [0,.022,0,.038,.051,skin],[0,.044,0,.021,.03,skin]],9);
  k.box(-.033*d,.006,.032,.022,.052,.035,skin);
  for(let i=0;i<4;i++)k.box(-.021*d,-.041,-.026+i*.019,.035,.038,.016,skin);
}
