import {branches} from './north-chilbo-twigs.js';
import {source} from './north-kimchaek-kit.js';
import {X,Z,H} from './north-chilbo-clay.js';

// Tall windbreak along the uphill edge, a gap at the entrance
// and a thinner row on the verge between the benches and the road.
export const trees=[
  [-43.336,18.698,9.961],
  [-39.443,19.441,9.317],
  [-36.303,18.173,10.848],
  [-32.493,19.437,8.25],
  [-29.081,18.421,8.664],
  [-25.838,19.697,9.78],
  [-22.012,20.312,8.95],
  [-46.09,21.733,8.619],
  [-42.532,23.075,7.271],
  [-43.808,26.968,8.32],
  [-42.571,31.967,9.938],
  [-44.08,35.487,7.812],
  [-46.774,24.959,10.794],
  [-47.264,30.688,8.736],
  [-48.639,33.783,8.713],
  [-49.302,19.468,7.053],
  [-14.771,23.956,7.572],
  [-11.72,26.138,6.818],
  [-13.441,28.795,8.531],
  [-14.148,34.725,8.192],
  [-10.681,36.355,6.954],
  [-19.864,37.25,6.578],
  [-24.962,37.304,7.512],
  [-32.968,37.329,6.943],
  [-37.815,37.518,7.08]
];

const {sin,cos,PI}=Math;
const needles=[0x233e30,0x294935,0x365436,0x3a5837,0x496443,0x567648,0x6b7e4a];
function pine(k,rand,h){
  // The narrow white band and bare lower trunk are visible below
  // the dark branches at the edge of the ground.
  k.barrel(0,0,[[-.169,.207,0xb5b49d],[.364,.137,0xdedcc7],[.923,.127,0x76513a],
    [h*.414,.106,0x67432c],[h*.847,.051]],7);
  const wide=.225+rand()*.058,lean=rand()*.382-.191;
  for(let level=0;level<7;level++){
    const p=level/6,r=wide*h*(1-.728*p);
    const m=level===6?8:14;
    const y=h*(.306+.534*p),top=h*(.592+.412*p);
    const twig=h*.047;
    const peak=[lean*p,top,0],base=[0,y+.486,0];
    let old,first;
    const phi=rand()*PI*2;
    for(let j=0;j<=m;j++){
      const u=phi+j*2*PI/m,a=cos(u),b=sin(u);
      const spiked=j%2===0,d=r*(spiked?.546+rand()*.219:.314+rand()*.183);
      const tip=j===m?first.tip:[lean*p+a*d,y+(spiked?rand()*.268:rand()*.31+.213),b*d];
      const raised=[lean*p+a*d*.627,(y+top)*.5+(rand()-.5)*twig,b*d*.651];
      const q={tip,raised:j===m?first.raised:raised};
      if(old){
        const n=Math.min(6,1+Math.floor(p*3.1+rand()*2));
        if(spiked)branches(k,a,b,r,y,h,needles[Math.min(6,n+1)],sin(u*5)*.5+.5);
        k.face(old.tip,q.tip,q.raised,old.raised,needles[n],null,.718);
        k.face(old.raised,q.raised,peak,null,needles[Math.min(6,n+(spiked?1:0))],null,.843);
        k.face(q.tip,old.tip,base,null,needles[Math.max(0,n-2)]);
        if(spiked&&level<4){
          const end=[a*d*.892,tip[1]+.063,b*d*.89];
          k.face([.064*a,y+.551,.064*b],end,[-.102*b,y+.485,.097*a],null,0x714c36);
        }
      }else{
        first=q;
      }
      old=q;
    }
  }
}
export function* grove(k,read,block){
  const rand=source(134113);
  for(const [x,z,h]of trees){
    const y=read(x,z);
    k.place(x,y,z,0);
    pine(k,rand,h);
    block(x-X,y-H-.15,z-Z,.311,.311,h*.764);
    for(let i=0;i<13;i++){
      const a=2*PI*rand(),d=.23+rand()*.491,u=x+d*cos(a),v=z+d*sin(a);
      if(v>38.018)continue;
      k.place(u,read(u,v),v,360*rand());
      for(const e of [-1,1]){
        k.face([-.062,-.036,0],[.06,-.041,0],[e*.145,.113+rand()*.153,.013],
          null,i%3?0x818947:0x646f3a);
      }
    }
    yield;
  }
}
