import {hub} from './north-kumya-draw.js';
import {sweep} from './north-oxen.js';
import {rod} from './north-moorings.js';

const {sin,cos,PI}=Math;
const metal=0x504b46,oak=0x9d8874,wood=0x92806c,heart=0x746450;
const tau=PI*2;
export function wheel(k,s){
  const p=(i,r,h)=>[r*cos(i*tau/48),r*sin(i*tau/48),h*s];
  for(let i=0;i<48;i++){
    const sole=i%7?0x675f56:0x786d61;
    const face=(a,b,r,t,col)=>{
      k.face(p(i,r,a),p(i+1,r,a),p(i+1,t,b),p(i,t,b),col);
    };
    face(-.034,.034,hub,hub,sole);
    for(const side of [-1,1]){
      const w=.034*side;
      face(w,w,hub-.017,hub,metal);
      face(w*.91,w*.91,hub-.045,hub-.017,i%11?oak:wood);
    }
    face(-.031,.031,hub-.045,hub-.045,heart);
  }
  for(let i=0;i<12;i++){
    const l=i*4,a=p(l,.102,0),b=p(l,.495,0);
    rod(k,a,b,i%3?.019:.022,i%4?oak:wood);
    rod(k,p(l,.458,0),p(l,.494,0),.025,heart);
    if(i%2)rod(k,p(l,.476,.031),p(l,.476,.039),.009,metal);
  }
  sweep(k,[
    [0,0,-.126,.052,.052,metal],[0,0,-.116,.084,.084,wood],
    [0,0,-.071,.114,.114,oak],[0,0,.072,.111,.111,heart],
    [0,0,.087,.1,.1,oak],[0,0,.115,.086,.086,wood],
    [0,0,.126,.045,.045,metal]
  ],14,2);
  k.box(0,0,s*.131,.076,.078,.021,0x302f30);
  k.box(.013,0,s*.152,.014,.105,.024,metal);
  k.box(.011,.047,s*.154,.042,.011,.021,0x847765);
}
