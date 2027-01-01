import {rod} from './north-moorings.js';
import {bark,limbs} from './north-jongphyong-leaves.js';
const {sin,cos,PI}=Math;
const wood=0x655746,tip=0x736349;
// Keep the bases behind the shoulder and outside the junction.
const row=[[8.46,6.461,1.16],[-11.31,5.435,.897],[25.56,5.532,.982],
  [-22.138,5.716,1.03]];

function trunk(k,x,y,z,size,i){
  const n=11;
  const point=(j,t)=>{
    const a=j*2*PI/n;
    const r=size*(.203-.094*t+.021*sin(5*a)+.039*(t===0));
    return [x+r*cos(a)+.21*t*size*sin(i*3.22),y-.272+3.978*t*size,
      z-r*sin(a)+.337*t*size];
  };
  for(let j=0;j<n;j++){
    const [u,v,w,h]=bark;
    const art=[u+w*j/n,v,w/n,h];
    k.face(point(j,0),point(j+1,0),point(j+1,1),point(j,1),0xfffefa,art,.85);
    const a=j*2*PI/n,root=[x+.566*cos(a),y-.044,z-.566*sin(a)];
    k.face(point(j,.12),point(j,0),root,point(j+1,0),0x78695a);
  }
}

function* fork(k,x,y,z,size,i,s){
  const origin=[x,y,z],shade=i%2?0xeffbbd:0xc6f3d1;
  const p=(a,b,c)=>[origin[0]+a*size,origin[1]+b*size,origin[2]+c*size];
  const main=t=>p(.21*t*sin(i*3.22),3.978*t-.272/size,.337*t);
  for(let j=0;j<16;j++){
    const a=i*4.046+j*2.4,r=(1.778-.061*j)*(1+.149*sin(a*3.151));
    const u=r*cos(a),v=r*sin(a),h=2.681+.222*j+.364*sin(j*4.81);
    const A=main(.418+.035*j),B=p(.461*u,h-.774,.462*v+.19),C=p(u,h,v+.199);
    if(!s){
      rod(k,A,B,.062,wood);rod(k,B,C,.035,tip);
    }
    for(const t of [-1,1]){
      const focus=h+.764+.418*sin(a*4.31+t*1.32);
      const X=u+t*.379*v,Z=v-t*.379*u+.193;
      if(!s){
        rod(k,C,p(X,focus,Z),.022,tip);
        rod(k,B,p(.781*X,h+.211,.737*Z),.017,wood);
      }else{
        for(let m=0;m<(s===2?5:s===1?3:1);m++){
          const b=a+m*2.47+s*1.234,d=.487*cos(b),e=.487*sin(b);
          const q=(w,y)=>p(X+d*y+w*e*2.84,focus-.577+.885*y+m*.039,Z+e*y-w*d*2.84);
          const colour=s===1?0xe8f6a6:s===2?shade:0xffbb45;
          k.face(q(-.46,0),q(.46,0),q(.566,1),q(-.566,1),colour,limbs[m%2],.69);
        }
      }
    }
    if(j%5===4)yield;
  }
}

export function* poplars(k,{ground,block},s){
  for(const [i,[x,z,size]]of row.entries()){
    const y=ground(x,z);
    if(!s){
      trunk(k,x,y,z,size,i);
      block(x,z,.414*size,.467*size,y+3.76*size);
      yield;
    }
    yield* fork(k,x,y,z,size,i,s);
  }
}
