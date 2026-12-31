import {rod} from './north-moorings.js';
import {side} from './north-jangja-berth.js';

const {sin,cos,PI}=Math;
const jade=0x507b72,celadon=0x78a398,trim=0xf4d8a3,ivory=0xf7eed9;
function stem(k,x,y,z,s){
  const h=.316+.04*s,u=x+s*.087,v=z-.043*s,bud=[u,y+h,v];
  rod(k,[x,y+.149,z],bud,.0059,0x607646);
  for(const a of side){
    const root=[x+s*.033,y+.214,z-.017*s],tip=[x+a*.071,y+.277,z+.072*s*a];
    const edge=d=>[x+a*.068,y+.249+.014*d,z+.044*a*s-.021*d];
    k.face(root,edge(-1),tip,edge(1),0x6d894b);
  }
  const colors=s>0?[0x922b36,0xc43347,0xec5c5a]:[0xe67442,0xfbb167,0xffdc8d];
  const at=(i,r,j)=>[u+r*cos(i*PI/3),y+h+j,v-r*sin(i*PI/3)];
  for(let i=0;i<6;i++){
    const hi=at(i+.5,.076,.066),lo=at(i,.062,.045),out=at(i+1,.062,.045);
    const fold=at(i+.5,.038,.014);
    k.face(bud,lo,fold,null,colors[0]);
    k.face(bud,fold,out,null,colors[1]);
    k.face(lo,hi,out,fold,colors[2]);
    k.face(fold,at(i+.35,.032,.081),at(i+1.38,.019,.067),bud,colors[1]);
  }
  k.barrel(u,v,[[y+h+.014,.029,colors[0]],[y+h+.061,.016,trim]],6);
}

export function posy(k,x,y,z){
  k.barrel(x,z,[[y,.055,jade],[y+.021,.06,celadon],[y+.083,.085,jade],
    [y+.095,.083,trim],[y+.106,.078,celadon],[y+.153,.038,jade],
    [y+.189,.035,trim],[y+.197,.038,0x273c30],[y+.197,.031]],9);
  for(const s of side)stem(k,x,y,z,s);
}

export function setting(k,x,y,z,s){
  k.barrel(x,z,[[y,.086,ivory],[y+.024,.146,0x537597],
    [y+.033,.147,ivory],[y+.017,.092]],10);
  const a=x-.046*s,b=x+.051*s;
  const p=[a,y+.017,z-.082],q=[b,y+.018,z+.077];
  k.face(p,[a,y+.02,z+.071],q,null,0xc5d3dd);
  k.face(p,q,[a,y+.083,z+.053],null,0x98acbf);
  k.barrel(x-s*.057,z+.333,[[y,.038,ivory],[y+.098,.05,0x57758b],
    [y+.103,.051,ivory],[y+.103,.042,0x918878],[y+.062,.037]],8);
}
