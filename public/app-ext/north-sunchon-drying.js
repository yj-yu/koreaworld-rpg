import {rod} from './north-moorings.js';

const lines=[[21.421,-36.002],[-24.574,-54.483]];
const length=6.171,peg=0xb99360;
const high=u=>2.389-.004*u*(length-u)*3;
const cotton=[
  [0xe2dac8,0x44677b,0xdbc0a9,0x82988c,0xb6c1cb],
  [0x8f6355,0xd6caac,0x577174,0xc3a397,0xd5cebd]
];

export function* supports(k,land,place){
  const line=[];
  for(const [x,z]of lines){
    const y=land(x+length/2,z);
    place(x+length/2,z,0,y,length+.126,.179,2.48);
    place(0,0,0,0);
    line.push([x,y,z]);
    for(const a of [x,x+length]){
      const base=land(a,z),h=y+2.48-base;
      k.box(a,base+h/2-.053,z,.092,h+.115,.101,0x765c42);
      k.box(a,y+2.375,z,.123,.131,.125,0x695750);
    }
    let before;
    for(let j=0;j<=24;j++){
      const u=j*length/24,p=[x+u,y+high(u),z];
      if(before)rod(k,before,p,.0073,0x55493c);
      before=p;
    }
    yield;
  }
  return line;
}

// Seven rows of cloth, with two narrow stripes at the hem. Pins
// are part of the seasonal run but do not move with the lower edge.
export function* wash(k,lines,weight){
  for(const [i,[x,y,z]] of lines.entries()){
    for(const [j,color]of cotton[i].entries()){
      const l=x+.207+j*1.182,w=j%3===1?.796:1.035,h=j%2?.757:1.071;
      for(const u of [l+.059,l+w-.059]){
        const prev=k.count;
        k.box(u,y+high(u-x),z,.049,.157,.067,peg);
        weight.push(...Array(k.count-prev).fill(0));
      }
      const p=(a,b)=>{
        const u=l+w*a/8,d=h*b/7;
        return [u,y+high(u-x)-d,z+.051*Math.sin(2.457*a+j)*(.255+d)];
      };
      for(let b=0;b<7;b++)for(let a=0;a<8;a++){
        const c=b===5&&j!==1?0xebe3cd:a===0&&j===1?0x354853:color;
        k.face(p(a,b),p(a,b+1),p(a+1,b+1),p(a+1,b),c);
        weight.push(b*h/7,(b+1)*h/7,(b+1)*h/7,b*h/7);
      }
      yield;
    }
  }
}
