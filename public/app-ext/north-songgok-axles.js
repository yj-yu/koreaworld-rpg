import {sides} from './north-songgok-palette.js';

const rubber=0x25272a,iron=0x2e3237;
const {cos,sin,PI}=Math;
function tyre(k,x,z,d){
  // Squared shoulders, deep pressed rim, recessed hub and nuts.
  const tint=0x454850;
  const p=(i,r,v)=>[x+r*cos(i*PI/8),.532+r*sin(i*PI/8),z+v*d];
  const bands=[[.289,-.129,rubber],[.496,-.127,0x333438],[.531,-.09,rubber],
    [.531,.093,0x38393b],[.489,.136,rubber],[.308,.139,iron],
    [.294,.148,0x545860],[.26,.086,0x383d41],[.138,.091,tint],
    [.115,.157,0x373b40]];
  for(let i=0;i<16;i++){
    for(let j=1;j<bands.length;j++){
      const [a,b,c]=bands[j-1],[r,s]=bands[j];
      k.face(p(i,a,b),p(i+1,a,b),p(i+1,r,s),p(i,r,s),c,null,j===3&&i%2?.853:.966);
    }
    k.face(p(i,.115,.157),p(i+1,.115,.157),[x,.532,z+.157*d],null,iron);
    if(i%2===0){
      const [u,h,v]=p(i,.177,.101);
      k.box(u,h,v,.04,.04,.036,0x777777);
    }
  }
}
export function* chassis(k){
  for(const d of sides){
    k.box(0,.831,d*.449,8.152,.225,.145,iron);
    k.box(.316,.746,d*.811,.875,.466,.493,0x444445);
    for(const t of [-.251,.242])k.box(.316+t,.746,d*.811,.055,.49,.52,iron);
    k.box(.782,.881,d*.926,.066,.087,.104,0x605e58);
  }
  for(const u of [-2.979,1.711,3.021]){
    k.box(u,.576,0,.246,.214,2.11,iron);
    k.box(u,.525,0,.467,.369,.548,0x343639);
    for(const d of sides){
      tyre(k,u,1.023*d,d);
      k.box(u+.564,.643,d*.958,.045,.681,u<0?.367:.646,rubber);
      if(u>0){
        const p=(i,v)=>[u+.516*cos(i*PI/6),.532+.516*sin(i*PI/6),v*d];
        for(let i=0;i<12;i++){
          k.face(p(i,.615),p(i+1,.615),p(i+1,.879),p(i,.879),rubber);
          k.face(p(i,.615),p(i+1,.615),[u,.532,d*.615],null,iron);
        }
      }
      yield;
    }
  }
}
