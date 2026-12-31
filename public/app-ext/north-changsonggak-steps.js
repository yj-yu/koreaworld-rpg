import {step} from './north-changsonggak-hall.js';
import {rod} from './north-moorings.js';

const snow=0xeeeae1,marble=0xd9d6ce,cloud=0xc8c6c1,low=0x716e66;
export const edge=13.817,run=.377,rise=.152,end=edge+7*run;

function stairs(k,block){
  for(let i=0;i<7;i++){
    const y=step-(1+i)*rise,z=edge+(i+.5)*run;
    k.box(0,y-.385,z,5.968,.77,run,i%2?0xb5b3a8:0xafa89c);
    k.box(0,y-.023,z+.013,5.997,.047,run+.021,marble);
    k.box(0,y+.003,z+.068,4.983,.008,.026,low);
  }
  for(const s of [-1,1]){
    const x=3.056*s;
    const p=(u,i,h)=>[u,step-.134-i*rise+h,edge+run*i];
    for(const u of [x-.129,x+.129])k.face([u,-.544,edge],
      [u,-.544,end],p(u,7,.123),p(u,0,.123),marble);
    k.face(p(x-.129,0,.123),p(x+.129,0,.123),p(x+.129,7,.123),p(x-.129,7,.123),snow);
    rod(k,p(x,0,.9),p(x,7,.9),.083,snow);
    for(const i of [0,7]){
      const h=step-.134-i*rise;
      k.box(x,h-.201,edge+run*i,.364,2.273,.346,marble);
      k.box(x,h+.961,edge+run*i,.385,.119,.381,snow);
    }
    block(x,-.26,(end+edge)*.5,.369,end-edge+.363,2.37);
  }
}

export function terrace(k,paths,block){
  const h=step;
  k.box(0,-.597,11.31,48.093,2.044,4.339,low);
  k.box(0,h-.495,11.486,48.207,.704,4.669,cloud);
  k.box(0,h-.082,11.47,48.307,.164,4.694,snow);
  for(const s of [-1,1]){
    const w=21.031,x=s*13.59,z=edge-.156;
    k.box(x,h+.076,z,w,.164,.249,marble);
    k.box(x,h+.817,z,w,.163,.179,snow);
    for(let j=0;j<13;j++){
      const u=s*(4.536+j*1.605);
      k.box(u,h+.445,z,.176,.727,.174,snow);
      if(j%3===0)k.box(u,h+.118,z,.275,.223,.281,snow);
      k.box(u,h+.087,z+.149,.175,.385,.166,marble);
    }
    k.box(s*24.023,h+.429,12.583,.155,.882,2.214,marble);
    block(x,-.663,z,w,.275,2.766);
    block(s*24.033,-.87,11.98,.259,3.473,2.969);
  }
  stairs(k,block);
  paths.push((u,v)=>{
    if(v<9.133||Math.abs(u)>24.121||v>end)return;
    if(v<=edge)return h;
    if(Math.abs(u)>3.056)return;
    return h-rise*Math.min(7,Math.floor((v-edge)/run)+1);
  });
}
