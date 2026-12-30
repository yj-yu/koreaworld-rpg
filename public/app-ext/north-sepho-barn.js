// Side pens flank an open gate into the long shed. The two outer
// farms keep their doors shut. Keep the middle passage open at both ends.
import {aisle,eaves,peak,span} from './north-sepho-plans.js';
import {roof,tin,glaze,milk,cream,stone,trim,both} from './north-sepho-roofs.js';
const rust=0xa34833,glass=0x3b5863;

export function barn(m,q,bottom){
  const {block,pane,hit}=m;
  const w=q.width,b=q.depth/2,tone=q.i?glaze:tin;
  const open=q.i===1;
  const panel=(u,v,a,d)=>{
    block(u,bottom,v,a,eaves-bottom,d,milk);
    block(u,bottom-.016,v,a+.061,.381-bottom,d+.058,stone);
  };
  for(const s of both){
    const deep=w/2-span,u=s*(span+deep/2);
    panel(u,0,deep,q.depth);
    block(u,.376,-b-.058,deep+.049,.178,.194,cream);
    const g=u-1.435*s;
    block(g,.022,-b-.104,2.951,2.661,.173,rust);
    for(const j of both)block(g+j*1.367,0,-b-.141,.119,2.806,.16,trim);
    block(g,2.746,-b-.154,2.85,.153,.16,trim);
    pane(u+1.929*s,1.454,-b-.047,2.421,1.067,glass,-1);
    for(let k=-2;k<=2;k++)pane((w/2+.05)*s,1.667,k*3.331,2.132,1.047,glass,0,-s);
    for(const t of both)pane(u+1.715*t,1.612,b+.055,2.428,1.046,glass);
    hit(u,0,deep,q.depth,peak);
  }
  const depth=(b-aisle)*2,front=b-depth;
  if(open){
    for(const d of both)for(const s of both){
      const v=d>0?b-.137:front+.137,u=s*(span+1.93)/2;
      const side=span-1.93;
      panel(u,v,side,.274);
      for(const j of [-3.159,0,3.159])pane(u+j,1.514,v+.178*d,2.192,1.216,glass,d);
      hit(u,v,side,.28,eaves);
      block(s*1.994,.063,v,.164,3.259,.398,rust);
    }
    for(const d of both)block(0,2.946,aisle+d*(depth/2-.128),3.89,.402,.366,milk);
    hit(0,aisle,span*2,depth,peak,2.946);
  }else{
    panel(0,aisle,span*2,depth);
    for(const d of both){
      for(let i=-3;i<=3;i++){
        const v=aisle+d*(depth/2+.151);
        if(i)pane(i*3.185,1.439,v,2.174,1.107,glass,d);
        else block(0,.015,v,3.314,2.781,.217,rust);
      }
    }
    hit(0,aisle,span*2,depth,peak);
  }
  roof(m,0,aisle,w+1.096,depth+1.292,eaves+.022,peak,2.721,tone);
  for(const s of both){
    const u=s*(w/2+span)/2;
    const deep=w/2-span;
    roof(m,u,-b*.5+.026,b+1.192,deep+.922,eaves+.016,peak-.132,1.113,tone,true);
    for(const x of [3.056,9.267,15.495]){
      block(x*s,peak-.162,aisle,.744,.74,.642,cream);
      block(x*s,peak+.38,aisle,.76,.19,.668,0x38443e);
      block(x*s,peak+.574,aisle,1.018,.164,.859,tin);
    }
  }
}
