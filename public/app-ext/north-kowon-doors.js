import {boards} from './north-kowon-boards.js';
import {wall,glass,night} from './north-kowon-paint.js';

function lettering(k,i,u){
  const width=i===1?2.72:2.293;
  const y=i?2.211:2.476;
  k.box(0,y,.272,width+.097,.577,.143,0x433728);
  if(i===0&&u>0){
    for(const d of [-1,1]){
      k.front(d*width*.25,y,.355,width*.495,.549,0xffffff,boards[d<0?2:3]);
    }
  }else k.front(0,y,.355,width,.529,0xffffff,boards[i===1?0:1]);
}
export function entry(k,a,i,u){
  const big=i===1,v=a.front+(big?.789:.321),x=a.x+u;
  const rise=big?.719:i===3?.296:.368,lit=i===1||i===0&&u<0;
  const jade=big?0x73c1b5:i?0xc6cabb:0x827970;
  k.place(x,a.y+rise,v,0);
  k.box(0,1.329,-.175,3.072,3.11,.37,jade,wall);
  for(const d of [-1,1]){
    k.box(d*1.376,1.354,-.004,.312,3.079,.62,jade,wall);
  }
  k.box(0,2.809,.184,3.365,.143,.687,0xdad9ca);
  k.box(0,2.705,.091,3.215,.089,.542,0x93897e);
  k.box(0,1.169,.047,2.202,2.337,.066,0x383a39);
  const ivory=0xdcddd4,edge=0xb3b0a3;
  const h=big?1.95:i===0?2.182:2.263;
  for(const d of [-1,1]){
    const x=d*.523;
    k.box(x,h*.5,.114,1.04,h,.082,ivory);
    k.front(x,h*.5+.148,.17,.816,h-.556,lit?0xe0e0c7:0xb8bfbb,lit?night:glass);
    k.box(x,.917,.201,.824,.038,.079,edge);
    k.box(.136*d,.881,.242,.033,.384,.048,0x916341);
    k.box(.136*d,.881,.199,.086,.511,.045,0xcaa361);
    k.box(x,.19,.174,.841,.219,.028,0xc4c0b5);
    if(big){
      k.box(x,1.139,.199,.034,1.369,.041,ivory);
      k.box(x,1.467,.209,.867,.044,.039,ivory);
    }
  }
  if(i<2)lettering(k,i,u);
  else k.box(0,2.469,.105,1.896,.15,.204,0xaaa896);
}
