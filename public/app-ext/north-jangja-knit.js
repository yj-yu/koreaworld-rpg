import {rings} from './north-arm-poses.js';
import {portrait} from './north-kimchaek-kit.js';

const {cos,sin,PI}=Math;
const skin=[0xd69972,0xc78b64,0xdeaa82,0xc28261];
const frost=0xf6eddd;

export function knit(k,i,dye,band){
  const f=skin[i%4];
  portrait(k,f,i%4===1?0:2);
  const mark=i%2===0;
  rings(k,[[0,.044,-.016,.116,.126],
    [0,.047,-.016,.126,.138,dye],[0,.082,-.021,.129,.143,dye],
    [0,.096,-.022,.122,.141,band],[0,.119,-.028,.116,.136,dye],
    [0,.131,-.029,.111,.13,mark?frost:dye],
    [0,.159,-.035,.091,.113,dye],[0,.178,-.041,.063,.083,dye],
    [0,.189,-.048,.005,.006,dye]],12);
  for(let j=0;j<23;j++){
    const a=j*2*PI/23;
    const p=(q,h,w,d)=>[cos(a+q)*w,h,sin(a+q)*d-.019];
    k.face(p(-.032,.049,.128,.14),p(-.026,.079,.131,.144),
      p(.034,.079,.131,.144),p(.028,.049,.128,.14),dye,null,.674);
  }
  if(i%3===1){
    rings(k,[[0,.172,-.052,.021,.023],[0,.201,-.054,.046,.043,frost],
      [0,.229,-.058,.036,.033,band],[0,.242,-.062,.004,.005,frost]],8);
  }
}
export function muffler(k,dye,band){
  rings(k,[[0,.409,.029,.117,.097],
    [0,.437,.031,.134,.131,dye],[0,.456,.034,.141,.131,band],
    [0,.479,.034,.133,.136,dye],[0,.488,.032,.101,.102,dye],
    [0,.49,.026,.059,.075,band]],10);
}
