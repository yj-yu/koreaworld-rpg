import {cluster} from './north-pyongsong-spray.js';
import {source} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';

const {sin,cos,PI}=Math;
const stems=[[-15.4,-10.1],[-16.1,1.75],[-13.81,-17.36],[-6.23,-17.67],
  [3.06,-17.61],[13.71,-17.87],[18.713,-11.33],[16.08,-4.29],
  [16.11,2.06],[16.25,15.468]];
const timber=0x564737,whitewash=0xe7e4d1;
export function* line(k,{ground,block}){
  const next=source(7811),leaves=[];
  for(const [x,z] of stems){
    const y=ground(x,z),h=9.854+next()*4.07;
    const r=.161+next()*.075,w=1.16+next()*.636;
    k.barrel(x,z,[[y-.166,r*1.38,whitewash],[y+.131,r,whitewash],
      [y+1.14,r*.921,0x574c3d],[y+1.348,r*.959,timber],
      [y+2.776,r*.724,timber],[y+h*.7,r*.318,0x655741],
      [y+h*.97,.035]],7);
    block(x,z,2*r,2*r,y+h*.663);
    yield;
    for(let j=0;j<16;j++){
      const a=2.39997*j+2*x,t=j/16;
      const point=(v,u)=>[x+cos(a)*v,y+u,z+sin(a)*v];
      const height=2.184+(h-3.34)*t;
      const span=w*(.72+.29*next()-t*t*.52);
      const end=point(span,height+1.21);
      rod(k,point(0,height-.6),end,.053-t*.031,timber);
      const tip=point(span*1.186,height+1.773);
      tip[0]+=.159*sin(a);tip[2]-=.226*cos(a);
      rod(k,end,tip,.022-t*.011,timber);
      if(j%2)rod(k,point(span*.6,height+.484),
        point(span*.532,height+1.462),.023-t*.014,0x655340);
      leaves.push([end,h,t,span,a]);
    }
    yield;
  }
  return leaves;
}
export function* crown(k,leaves){
  const next=source(683);
  const greens=[0x607934,0x617b37,0x8a9f52,0x95a14d,0x7c9142];
  for(const [[x,y,z],h,t,w,a] of leaves){
    for(let j=0;j<5;j++){
      const b=a+j*PI*.379,c=cos(b),s=sin(b);
      const size=w*(.849+.582*next())+.21;
      const height=h*(.099+.088*next());
      const loft=next()*.792-.47;
      const p=(u,v)=>{
        const sag=v*.577*(j%2?1:-1)-.173;
        return [x+c*size*u-s*sag,y+height*v+loft,z+s*size*u+c*sag];
      };
      const color=greens[Math.floor((next()*.743+.242*t)*5)];
      k.face(p(-1,-1),p(1,-1),p(1,1),p(-1,1),color,
        cluster(Math.floor(next()*6)),.701);
    }
    yield;
  }
}
