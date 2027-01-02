import {wing,door} from './north-mart-form.js';
import {tower} from './north-mart-glass.js';

const buff=0xf2d49a,clay=0xb45f53,band=0xf9eacb,iron=0x4b4141;
const glass=[0x3b4852,0x344450,0x43484d,0x3e494f];
export function frontage(m,base){
  const {block,hit}=m;
  block(0,base,.05,wing*2,-base,.66,0x9e8770);
  for(const s of [-1,1]){
    const l=s<0?-9.9:door+3.28,r=s<0?door-3.28:9.9;
    block((l+r)/2,0,.155,r-l,4.54,.58,clay);
    block(s*32.89,0,-.077,45.98,10.25,.25,buff);
    block(s*32.89,4.94,.112,45.98,.212,.358,band);
    block(s*32.89,9.93,.111,45.98,.335,.387,0xffefd1);
    block(s*32.89,10.23,.02,45.98,.203,.49,0xcab799);
    for(let i=0;i<7;i++){
      const w=i<3?6.028:5.202;
      const x=s*(i<3?9.9+w*(i+.5):35.072+w*(i-2.5));
      bay(m,x,w,i,s);
    }
    tower(m,31.525*s);
    hit(31.525*s,.593,7.09,1.51,10.33);
    hit(35.9*s,.1,39.8,.64,10.35);
  }
  block(0,4.283,.12,19.8,8.171,.678,clay);
  block(0,5.087,.479,19.95,.178,.222,0xf5e8dd);
  block(0,12.4,.224,19.98,.12,.923,0x804949);
  block(0,10.18,-.1,19.78,2.207,.23,0x7c423b);
  for(const s of [-1,1])block(s*9.827,10.137,.071,.165,2.298,.77,0x994539);
  for(const x of [2.51,7.224])doorway(m,x,2.46,.58,0x573e40);
  block(door,3.229,.18,6.57,1.195,.549,clay);
  block(door,3.266,.476,6.64,.987,.115,iron);
  m.pane(door,3.41,.573,6.42,.716,0x474549);
  for(let i=-2;i<=2;i++)block(door+i*1.318,3.356,.64,.109,.833,.094,0xd3c0a8,true);
  block(door,3.233,.5,6.75,.145,.344,band);
  for(const s of [-1,1])block(door+s*3.246,.013,.269,.142,3.238,.562,iron);
}
function doorway({block,pane},x,w,z,edge){
  block(x,0,z-.158,w,3.647,.193,edge);
  pane(x,.204,z,w-.238,3.273,0x353842);
  block(x,0,z+.02,.108,3.54,.101,edge);
  block(x,2.815,z+.02,w,.162,.128,edge);
}
function bay(m,x,w,i,s){
  const {block,pane}=m;
  const trim=0xe0c08b;
  block(x+s*w*.49,.02,.2,.241,9.89,.271,trim);
  block(x+s*w*.49,5.227,.347,.119,4.671,.104,band,true);
  const a=w*.607;
  block(x,7.096,.093,a+.3,2.358,.149,iron);
  pane(x,7.225,.222,a,2.046,glass[i%4]);
  for(const j of [-1,1])block(x+j*a*.336,7.148,.281,.122,2.201,.122,band,true);
  block(x,9.012,.328,a+.352,.101,.136,trim,true);
  block(x,6.969,.16,a+.558,.132,.426,band);
  doorway(m,x,w*.665,.227,iron);
  block(x,3.628,.128,w*.69,.141,.476,trim);
}
