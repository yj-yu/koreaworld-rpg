import {mesh} from './north-pegae-print.js';
import {shaft} from './north-pegae-tube.js';

const red=0xd44420,top=0xe34c22,orange=0xf79424;
const lines=[
  [-764,-9.9,-723,-10.57],[-716,-10.6,-657,-10.52],
  [-215,-8.19,-159,-7.452],[-149,-7.24,-82,-6.998],
  [-81,-6.99,-36.56,-6.735],[-36.56,-6.735,-24.088,-6.682],
  [-14.91,-8.712,-15.26,-20.852],[-15.26,-20.852,-11.78,-27.181],
  [-11.78,-27.181,3.521,-28.105],[12.391,-29.321,23.185,-33.134],
  [26.114,-34.019,39.483,-39.416]
];

// Between stakes the net sags at the centre. Openings let a skier
// cross from the foot of the run to the signs and the lift.
export function* nets(k,ground,block){
  k.place(0,0,0,0);
  for(const [x,z,u,v]of lines){
    const a=Math.atan2(v-z,u-x)*180/Math.PI,d=Math.hypot(v-z,u-x);
    const n=Math.ceil(d/3.718);
    let p,q,prev;
    for(let j=0;j<=n*2;j++){
      const f=j/(2*n),l=x+(u-x)*f,r=z+(v-z)*f;
      const h=ground(l,r),lo=[l,h+.139,r],hi=[l,h+(j%2?1.145:1.303),r];
      if(j%2===0){
        shaft(k,[l,h-.097,r],[l,h+1.399,r],.041,red);
        shaft(k,[l,h+1.32,r],[l,h+1.459,r],.049,orange,4,.056,true);
        if(prev&&(j%6===0||j===2*n)){
          const [s,b,t]=prev;
          block((l+s)/2,Math.min(h,b)-.137,(r+t)/2,Math.hypot(l-s,r-t)+.048,.073,1.611+Math.abs(h-b),a);
        }
        if(!prev||j%6===0)prev=[l,h,r];
      }
      if(j){
        k.face(p,lo,hi,q,0xffffff,mesh);
        shaft(k,q,hi,.029,top);
        shaft(k,p,lo,.025,top);
      }
      p=lo;q=hi;
    }
    yield;
  }
}
