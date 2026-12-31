// Rounded rubber soles, contrasting toe caps and laces.
import {rings} from './north-arm-poses.js';
export function sneaker(k,i){
  const girl=i===1;
  const rubber=i===2?0x574949:0xd7d5cc,heel=0x494652;
  const shoe=girl?0x913549:0x263453,trim=girl?0xcc6276:0x406797;
  rings(k,[[.052,0,0,.125,.06],[.052,.012,0,.131,.062,heel],
    [.052,.035,0,.132,.066,rubber],[.051,.055,0,.126,.063,trim],
    [.02,.087,0,.095,.058,shoe],[-.002,.123,0,.071,.052,shoe],
    [-.002,.129,0,.069,.051,trim]],11);
  if(i===2)return;
  for(let j=0;j<3;j++){
    const x=.112-.013*j,h=.091+.009*j;
    k.box(x,h,0,.011,.009,.061,rubber);
  }
}
