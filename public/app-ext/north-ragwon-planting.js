// Slender new planting along the curved walk. Young conifers keep
// their needles. The deciduous crowns share the seasonal cut.
import {bend} from './north-ragwon-quay.js';
import {foliage as green} from './north-ragwon-paint.js';
const {sin,cos,PI}=Math;
const bark=0x6d553f;

function crown(k,[x,y,z,r,h,c,j]){
  function p(i,t){
    const a=j+i*PI*.4;
    const w=r*(t===0?.67:1)*(1+.131*cos(j*17+i*7.17));
    return [x+w*cos(a),y+h*(t===0?-.378:.036+.192*sin(i*2+j)),z+w*sin(a)];
  }
  for(let i=0;i<5;i++){
    const q=(i+1)%5;
    k.face(p(i,0),p(q,0),p(q,1),p(i,1),c,green,.647);
    k.face(p(i,1),p(q,1),[x+r*.145,y+h*.455,z+r*.19],null,c,green,.86);
    k.face(p(i,0),p(q,0),[x,y-h*.464,z],null,0x668543,green,.74);
  }
}

function fir(k,x,z,y,j){
  const h=3.176+.71*sin(j*3.63);
  k.barrel(x,z,[[y-.23,.084,bark],[y+h*.72,.021]],4);
  for(let t=0;t<5;t++){
    const r=h*(.224-.031*t),v=y+.672+t*(h-.91)*.186;
    const point=i=>[x+r*cos(j+i*PI/3),v+.107*sin(j*i),z+r*sin(j+i*PI/3)];
    for(let i=0;i<6;i++){
      k.face(point(i),point((i+1)%6),[x,v+h*.263,z],null,
        t%2?0x58804e:0x497663,green,.65);
    }
  }
}

export function* orchard(k,land,block){
  const tips=[];
  function conifer(x,z,j){
    const y=land(x,z);
    block(x,y-.113,z,.236,.236,2.1);
    fir(k,x,z,y,j);
  }
  function tree(x,z,j){
    const y=land(x,z),v=1.71+.29*sin(4.91*j),r=.586+.14*cos(j*1.168);
    block(x,y-.113,z,.217,.217,2.9);
    k.barrel(x,z,[[y-.211,.088,bark],[y+v+.463,.043]],5);
    const b=j%3?0x8b9f51:0x738c48;
    for(let i=0;i<3;i++){
      const a=j*.81+i*2.094,dx=cos(a)*r,dz=sin(a)*r;
      const t=y+v+.94+.163*cos(i+j);
      const q=[x+dx,t,z+dz];
      k.face([x+.046,y+v-.332,z],[x-.046,y+v-.332,z],q,null,bark);
      k.face([x,y+v-.332,z-.051],[x,y+v-.332,z+.051],q,null,bark);
      tips.push([x+dx*.83,t-.01,z+dz*.83,r+.266,1.928,b,j+i]);
    }
    tips.push([x,y+v+1.542,z,r*.89,1.736,0x90a857,j+4]);
  }
  const lower=[-48,-34,-23,-10,11,32,39,61,68,86,95];
  const upper=[-53,-36,-26,-8,6,16,29,39,51,65,89,102];
  for(const [i,x]of lower.entries()){
    tree(x,bend(x)+10.31,i);
    yield;
  }
  for(const [i,x]of upper.entries()){
    tree(x,bend(x)-9.12,i+26);
    yield;
  }
  for(const [i,x]of [-42,-31,-16,1,9,29,37,53,63,83].entries()){
    const z=20.81+.61*sin(i)+(x>=63?5:0);
    if(x>80)tree(x,z,i+12);
    else conifer(x,z,i+18);
    yield;
  }
  for(const [i,x]of [-63,-47,-17,-6,7,18,25,40].entries()){
    const z=i===0?-12.18:i%2?-9.62:-21.17;
    conifer(x,z,i+6);
    if(i%3===0)yield;
  }
  for(const [i,x]of lower.entries()){
    const z=bend(x)+10.31;
    for(let t=0;t<3;t++){
      const u=x-.984+t*.862;
      tips.push([u,land(u,z)+.336,z,.649,.86,0x718c37,i*3+t]);
    }
  }
  for(const [j,x]of [-43.46,-39.41,-37.58,-46.1,-41.817].entries()){
    const z=j<3?-45.426:-22.68;
    tips.push([x,land(x,z)+.273,z,.658,.892,0x5a743e,2*j]);
  }
  return tips;
}

export function* foliage(k,tips){
  for(const [i,a]of tips.entries()){
    crown(k,a);
    if(i%5===0)yield;
  }
}
