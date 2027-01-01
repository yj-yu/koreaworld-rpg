import {beds} from './north-myongsasimni-beds.js';
import {trim,sides} from './north-myongsasimni-enamel.js';
import {asphalt,slab} from './north-myongsasimni-finish.js';
// Match the short stretches on either side of the join between
// the two 500 m road chunks. The existing pavement is 23 cm above
// the plot, with a 13 cm kerb on its road side.
const pavement=u=>76.045-(u+6.507)*(u< -6.507?.011156:.01194);
const ramp=v=>.071+.164*Math.min(1,Math.max(0,(v+2.478)/2.327));
function approach(k,x,u,v){
  const p=(a,b)=>[a,ramp(b),pavement(a)+b];
  k.face([x,.071,v],p(x,-2.478),p(u,-2.478),[u,.071,v],0x797978,asphalt);
  k.face(p(x,-2.478),p(x,-.151),p(u,-.151),p(u,-2.478),0xaba9a5,slab);
  k.face(p(x,-.151),p(x,.042),p(u,.042),p(u,-.151),0xcacbc7);
}

export function* plaza(k,block,steps){
  k.place(0,0,0,0);
  function row(x,z,r,b,y,color,art){
    k.face([x,y,b],[r,y,b],[r,y,z],[x,y,z],color,art);
  }
  for(let j=-9;j<9;j++){
    const x=j*9.881;
    for(let n=0;n<10;n++){
      const v=4.116+n*6.455;
      row(x,v,x+9.881,v+6.455,.071,(j+n*6)%13?0x787879:0x747578,asphalt);
    }
    approach(k,x,x+9.881,68.666);
    yield;
  }
  for(let j=-13;j<13;j++){
    const x=j*4.681;
    for(let n=0;n<5;n++){
      const v=7.547+n*3.059;
      row(x,v,x+4.681,v+3.059,.121,0xc6c3be,slab);
    }
    if(j%4===0)yield;
  }
  for(let i=-4;i<4;i++){
    for(let j=0;j<5;j++)row(i*4.483,15+j*3.101,(i+1)*4.483,18.101+j*3.101,
      .162,0xd4d5cf,slab);
  }
  for(const d of sides){
    for(let j=0;j<19;j++){
      const x=d*(21.912+j*2.834);
      row(x-.053,24.631,x+.053,30.528,.083,trim);
      row(x-.052,38.518,x+.052,44.62,.083,trim);
      if(j%6===0)yield;
    }
    for(const v of [24.622,44.631]){
      const x=d*47.423;
      row(x-25.545,v,x+25.545,v+.098,.083,trim);
    }
    for(let i=0;i<12;i++){
      const x=d*(18.197+i*.831);
      row(x-.189,47.702,x+.189,51.973,.084,0xe7e1ce);
    }
    for(let j=0;j<11;j++){
      const x=d*(24.651+j*5.278);
      row(x-1.327,56.93,x+1.327,57.049,.084,trim);
    }
    row(5.753*d,54.487,5.885*d,73.116,.084,0xf8f7e4);
    yield;
  }
  yield* beds(k,block,steps);
  steps.push((u,v)=>{
    const x=Math.abs(u);
    if(x<=17.963&&v>=11.505&&v<=30.587)return .162;
    if(x<=60.853&&v>=7.547&&v<=22.842)return .121;
    if(x<=88.929&&v>=4.116){
      const q=v-pavement(u);
      if(q<=.042)return ramp(q);
    }
  });
}
