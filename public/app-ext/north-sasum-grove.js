import {source} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {spray} from './north-sasum-sprig.js';

const {cos,sin}=Math;

// Vary the distant canopy down to the shallower bank. Leave a gap up
// the mapped footpath, and break the taller stand on the lake side.
export function* grove(k,ground,block){
  const rng=source(935623),tips=[];
  function tree(x,z,size){
    const y=ground(x,z),a=rng()*6.284;
    const h=size*(.76+.57*rng()),d=h*.012;
    const u=x+cos(a)*h*.039,v=z+sin(a)*h*.039;
    const col=[0xaec29e,0x95a676,0xd8e6ac,0xdbe8da][Math.floor(rng()*4)];
    rod(k,[x,y-.23,z],[u,y+h*.764,v],d,0x58422e);
    block(x,y-.092,z,d*2,d*2,h*.542);
    for(let j=0;j<5;j++){
      const t=a+2.4*j,q=h*(.229-.037*j);
      const r=[u+q*cos(t),y+h*(.49+.101*j),v+q*sin(t)];
      const rise=h*(.314+.091*j),m=(rise+.23)/(h*.764+.23);
      const p=[x+(u-x)*m,y+rise,z+(v-z)*m];
      const X=sin(t)*d*.814,Z=cos(t)*d*.814;
      k.face([p[0]-X,p[1],p[2]+Z],[p[0]+X,p[1],p[2]-Z],r,null,0x65513b);
      k.face([p[0],p[1]-.83*d,p[2]],[p[0],p[1]+.83*d,p[2]],r,null,0x514436);
      tips.push([...r,h*(.352+rng()*.18),t,col]);
    }
  }
  for(let j=0;j<3;j++){
    for(let i=0;i<9;i++)tree(i*6-11.78+3.4*rng(),-22.6-7.17*j+3.96*rng(),10.87);
    yield;
  }
  for(let i=0;i<8;i++){
    const z=i*6.13-13.17;
    tree(27.586+8*rng(),z,9.52);
    tree(40.286+4*rng(),z+3.31,10.175);
    tree(-37.519+5*rng(),z-6,9.78);
    tree(-45.714+5*rng(),z-8,10.327);
    if(i%3===1)yield;
  }
  return tips;
}

export function* crown(k,tips){
  for(let i=0;i<tips.length;i++){
    const [x,y,z,w,a,color]=tips[i];
    for(const d of [0,2.22,4.33]){
      const u=x+.153*w*cos(a+d),v=z+.153*w*sin(a+d);
      spray(k,u,y-w*.433,v,w,w*.861,a+d,color);
    }
    if(i%29===28)yield;
  }
}
