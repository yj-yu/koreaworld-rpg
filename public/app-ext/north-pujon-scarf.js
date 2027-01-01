import {features} from './north-pedestrian.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';

const {sin,cos,PI}=Math;
const hair=0x261c1c,skin=0xc3845f,edge=0xef9bad,bloom=0xffdca9;
const dark=0x664060,red=0xb95372,rose=0xcc748e;

// Each fold runs from the rim above the forehead to the longer
// triangular flap at the nape. A light border turns around the tie.
export function scarf(k){
  k.place(0,-1.413,0,0);
  features(k,0,hair,skin,0xac684b,.112);
  k.place(0,0,0,0);
  rings(k,[[-.061,.074,0,.055,.096],[-.048,.133,0,.068,.103,hair],
    [-.039,.19,0,.085,.104,hair],[-.02,.215,0,.097,.104,hair],
    [-.018,.248,0,.075,.085,hair],[0,.251,0,.016,.014,hair]],13);
  function fringe(i,t){
    const z=.077*i,r=.091-.054*i*i;
    return [r+.005*cos(2*t),.211-t*(.048+.014*i+.006*sin(9*i)),z-.004*t];
  }
  for(let i=-6;i<6;i++){
    const a=i/6,b=(i+1)/6;
    k.face(fringe(a,0),fringe(a,1),fringe(b,1),fringe(b,0),i%3?hair:0x3b2925);
    const join=u=>[.049-.074*u*u,.233,.071*u];
    k.face(fringe(a,0),fringe(b,0),join(b),join(a),hair);
  }
  function at(a,t){
    const w=cos(a);
    return [.097-.232*t-.034*sin(t*PI)-.041*Math.abs(sin(a)),
      .097+(.181+.052*sin(t*PI))*w-.068*t*t-.119*t*(1-w),
      (.122+.032*t+.014*sin(t*PI))*sin(a)];
  }
  for(let i=0;i<16;i++)for(let j=0;j<5;j++){
    const a=(i-8)*PI/16,b=a+PI/16,u=j/5,v=(j+1)/5;
    k.face(at(a,u),at(a,v),at(b,v),at(b,u),j===0?edge:j===4?dark:i%3?red:rose);
    if(j===2&&i%2===0){
      const p=at(a,.512);
      k.box(...p,.016,.016,.016,bloom);
      for(const b of [-1,1])k.box(...at(a+.091*b,.505),.012,.011,.011,edge);
    }
  }
  for(const s of [-1,1]){
    rod(k,[.043,.094,s*.101],[.086,-.007,s*.027],.026,red);
    rod(k,[.087,.045,s*.069],[.113,-.067,s*.056],.022,edge);
    k.face([-.121,.195,s*.091],[-.191,-.109,s*.142],
      [-.104,-.137,s*.137],[.039,.097,s*.093],rose);
  }
  k.box(.09,-.007,0,.045,.052,.073,red);
}
