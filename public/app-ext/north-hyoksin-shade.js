// The square trees are whitewashed up to the first fork. Group
// leaves at the branch tips and keep those triangles last for winter.
import {rod} from './north-moorings.js';
import {granite,spray} from './north-hyoksin-paint.js';

const {sin,cos,PI}=Math;
const tau=2*PI,limb=0x504438;
const trees=[[-14.679,26.85,6.536],[-12.894,34.236,7.127],
  [14.133,28.21,6.913],[12.724,34.171,7.595]];
function curb(k,at,x,z){
  const p=(i,r,h)=>{
    const a=tau*i/16,u=x+r*cos(a),v=z+r*sin(a);
    return [u,at(u,v)+h,v];
  };
  for(let i=0;i<16;i++){
    const j=i+1;
    k.face(p(i,1.06,-.054),p(j,1.06,-.054),p(j,1.06,.083),p(i,1.06,.083),0xc8b9b6,granite);
    k.face(p(i,1.06,.083),p(j,1.06,.083),p(j,.874,.083),p(i,.874,.083),0xe4ded6,granite);
    k.face(p(i,.874,.083),p(j,.874,.083),p(j,.874,.027),p(i,.874,.027),0x675e4e);
    k.face(p(i,.884,.043),p(j,.884,.043),p(i,0,.035),null,i%3?0x715440:0x725843);
  }
}

export function* shade(k,at,block){
  for(const [x,z,h]of trees){
    const y=at(x,z),r=h*.029;
    curb(k,at,x,z);
    k.barrel(x,z,[[y-.147,1.34*r,0xbfbaa8],[y+.181,r*1.124,0xeee8dc],
      [y+1.231,r,0x654b3d],[y+2.308,.916*r,limb],[y+h*.582,.357*r,0x473b31]],9);
    block(x,y-.098,z,.466,.477,h*.506);
    yield;
    for(let i=0;i<8;i++){
      const {u,v,w,a}=tip(x,y,z,h,i);
      const fork=[x+(u-x)*.58,y+2.437+.417*sin(a),z+(v-z)*.42];
      rod(k,[x,y+1.716+.23*cos(i),z],fork,.109+.024*sin(i*x),limb);
      const end=[u,w,v];
      rod(k,fork,end,.086,0x524635);
      for(const sign of [-1,1]){
        const b=a+.816*sign;
        const p=[u+.481*cos(b),w+.417+.069*sign,v+.431*sin(b)];
        rod(k,end,p,.038,0x564739);
        rod(k,p,[p[0]+.423*cos(b-.618),p[1]+.374,p[2]+.386*sin(b-.618)],.018,0x443a31);
        rod(k,p,[p[0]+.342*cos(b+1),p[1]+.247,p[2]+.411*sin(b+1)],.016,limb);
      }
      rod(k,fork,[u+.851*cos(a+1),w-.544,v+.769*sin(a+1)],.052,0x58432e);
    }
    yield;
  }
}

function tip(x,y,z,h,i){
  const a=i*2.396+.663*z,r=h*(.317-i*.029+.017*sin(i+z));
  return {u:x+r*cos(a),v:z+r*sin(a),w:y+(i*.045+.476+sin(a*4)*.046)*h,a};
}
export function* canopies(k,at){
  for(const [x,z,h]of trees){
    for(let j=0;j<8;j++){
      const {u,v,w,a}=tip(x,at(x,z),z,h,j),r=h*(.187+.054*cos(a));
      const p=(i,d,t)=>{
        const b=(i%9)*tau/9+a,s=d*r*(1.023+.12*sin(2*b));
        return [u+s*cos(b),w+r*t+.117*cos(b*4),v+s*sin(b)];
      };
      const lower=[u,w-.784*r,v],upper=[u,w+.92*r,v];
      for(let i=0;i<9;i++){
        const b=p(i,.801,0),c=p(i+1,.801,0);
        k.face(b,c,lower,null,0x37512b);
        k.face(b,c,upper,null,i%2?0x557333:0x4b6f38);
        const l=p(i-.91,.795,-.514),q=p(i+1.327,.921,-.512);
        k.face(l,q,p(i+1.591,.675,.842),p(i-1.124,.442,.765),0xcce7a8,spray,.87);
        if(i%2)k.face(q,l,p(i-.562,.728,.313),p(i+1.731,1.053,.23),0xd4d879,spray);
      }
      if(j%3===2)yield;
    }
    yield;
  }
}
