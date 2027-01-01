import {rod,ring} from './north-moorings.js';
import {floral,folds} from './north-kowon-print.js';

export const X=-66.337,Z=-13.468;
const iron=0x414048,metal=0x938c79;
function* wheel(k,x,z){
  ring(k,x,.119,z,.1,.019);
  const p=j=>[x+.094*Math.sin(j*Math.PI/7),.119+.094*Math.cos(j*Math.PI/7),z+.013];
  for(let j=0;j<14;j++){
    const a=p(j),b=p(j+1);
    k.face([x,.119,z+.032],b,a,null,metal);
    k.face([x,.119,z-.021],a,b,null,0x83796c);
  }
  k.box(x,.118,z,.088,.091,.092,iron);
  yield;
}
function* skirt(k,x,z,u,v){
  const n=18;
  const pt=(i,h)=>{
    const d=.019*Math.cos(i*2.458+h*.84)+.027;
    return [x+(u-x)*i/n+(z-v)*d,.198+.452*h+.011*Math.sin(i*1.82),z+(v-z)*i/n+(u-x)*d];
  };
  const [a,b,w,d]=folds;
  for(let i=0;i<n;i++){
    const c=i%3?0x405a96:0x395392;
    const m=pt(i,0),r=pt(i+1,0);
    k.face(m,r,pt(i+1,1),pt(i,1),c,[a+i*w/n,b,w/n,d],.74);
    rod(k,m,r,.007,0x243966);
  }
  yield;
}
export function* cart(k){
  for(const x of [-.461,.461]){
    for(const z of [-.249,.252])yield* wheel(k,x,z);
    k.box(x,.128,0,.039,.036,.525,iron);
    k.box(x,.183,0,.054,.137,.312,metal);
  }
  k.box(0,.431,0,1.145,.449,.592,0x233965);
  k.box(0,.658,0,1.281,.043,.719,iron);
  const p=[[-.586,.303],[.586,.303],[.586,-.303],[-.586,-.303]];
  for(let j=0;j<4;j++)yield* skirt(k,...p[j],...p[(j+1)%4]);
  for(const z of [-.296,.296]){
    rod(k,[.59,.219,z],[.761,.849,z],.011,iron);
    rod(k,[.59,.632,z],[.688,.632,z],.012,iron);
  }
  k.box(.754,.845,0,.028,.031,.631,metal);
  k.box(-.719,.387,-.028,.141,.362,.444,0xf9d8d4,floral);
  for(const x of [-.744,-.691]){
    for(const z of [-.139,.086]){
      rod(k,[x,.558,z],[-.635,.738,-.027],.009,0x952c3d);
    }
  }
  yield;
}
