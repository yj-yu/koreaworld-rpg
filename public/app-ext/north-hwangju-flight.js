import {source} from './north-kimchaek-kit.js';
import {wax,wing,wood} from './north-hwangju-wax.js';

const ink=0x332322,amber=0xdf9634,ochre=0xaf6324;
const {cos,sin,PI}=Math;

function frame(k){
  for(const s of [-1,1]){
    k.box(s*.215,0,0,.018,.202,.032,0xb67034,wood);
    k.box(0,s*.098,0,s<0?.442:.49,.015,.032,0xe2a75d,wood);
    k.front(0,0,.012*s,s*.421,.187,0xffffff,wax);
  }
  const next=source(8051);
  // Small groups clinging to the outer cells. Seen from both sides.
  for(let i=0;i<93;i++){
    const x=next()*.396-.198,y=(next()-.5)*.142-.012;
    const a=x<0?-1:1;
    if(i%3===2&&Math.abs(x)<.069)continue;
    const z=i%4===1?-.014:.014;
    k.front(x,y,z,Math.sign(z)*.008,.016,ink);
    k.front(x,y+.003,z*1.04,Math.sign(z)*.009,.005,ochre);
    k.face([x,y,z],[x+.006*a,y+.001,z],[x+.01*a,y+.013,z*1.4],null,0xbda883);
  }
}

function bee(k){
  // Long axis along X. The two wings catch a little transmitted light.
  const top=[0,.005,0],belly=[0,-.004,0];
  for(const s of [-1,1]){
    const tip=[s*.012,0,0],a=[0,.001,s*.004],b=[0,.001,-s*.004];
    k.face(a,tip,top,null,amber);
    k.face(top,tip,b,null,s<0?ink:ochre);
    k.face(b,tip,belly,null,ink);
    k.face(belly,tip,a,null,ink);
    k.face([.004,.003,0],[0,.004,s*.003],[-.01,.013,s*.012],
      [-.006,.012,s*.009],0xffffff,wing);
  }
}

export function* colony(k,parts,ports){
  k.place(0,0,0,0);
  parts.push(['comb',[0,0,0],k.count]);
  frame(k);
  yield;
  const nest=[];
  for(let i=0;i<30;i++){
    parts.push(['bee'+i,[0,0,0],k.count]);
    bee(k);
    nest.push(ports[6+(i*17%7)]);
  }
  return nest;
}

// Take off at the landing board, arc above the verge and return to
// the same slit. Individual periods avoid pulsing the whole group.
export function flight(j,nest){
  const bees=nest.map(([x,y,z],i)=>({
    b:j['bee'+i],x,y,z,speed:2*PI/(2731+(i*173)%3180),span:.51+.051*i
  }));
  return now=>{
    for(let i=0;i<bees.length;i++){
      const {b,x,y,z,speed,span}=bees[i],a=now*speed+i*1.635;
      const u=.5-.5*cos(a);
      b.position.set(x+.052*sin(a+i)+u*(.52*sin(2*a+i)+.09*cos(9*a)),
        y+u*(.45+.35*span+.193*sin(5*a)+.038*sin(14*a)),z+u*(span+.091*cos(6*a+i)));
      b.rotation.set(.48*sin(a*17),a*2.5+i,.59*cos(4*a));
    }
  };
}
