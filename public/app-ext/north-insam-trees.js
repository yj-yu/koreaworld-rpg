// The same seeded forks place both the winter silhouettes and
// the fans of leaves. Keep the lower branches above the lane.
import {rod} from './north-moorings.js';
import {tufts} from './north-insam-weeds.js';
import {seed} from './north-insam-paint.js';

const {sin,cos,PI}=Math;
const grove=[[-24.417,-6.811,.902],[-24.869,16.246,1.13],
  [-24.59,-25.61,.811],[-24.633,47.312,.864],[13.492,12.879,.935]];
const bark=0x554134;

function trunk(k,x,y,z,w){
  const point=(j,t)=>{
    const a=j*PI/3,r=w*(.223-.044*t)*(j%2?.93:1.057);
    return [x+cos(a)*r+.039*t,y+w*(t===0?-.226:t),z+sin(a)*r-.031*t];
  };
  for(let j=0;j<6;j++)for(let i=0;i<4;i++){
    k.face(point(j,i),point(j+1,i),point(j+1,i+1),point(j,i+1),
      j%2?0x5e503e:bark);
  }
}

function spray(k,r,p,w){
  const [x,y,z]=p;
  const a=r()*PI,h=.511+.215*r();
  const rings=[[],[]];
  for(let j=0;j<6;j++){
    const b=a+j*1.0472,v=w*(.8+.549*r());
    const dx=v*cos(b),dz=v*sin(b);
    rings[0].push([x+dx,y+.247*r(),z+dz]);
    rings[1].push([x+dx*.653,y+h*w,z+dz*.653]);
  }
  const [l,t]=rings;
  for(let j=0;j<6;j++){
    const m=(j+1)%6;
    k.face(l[j],l[m],[x,y-w*.413,z],null,0x485828);
    k.face(l[j],t[j],t[m],l[m],r()>.53?0x6f882e:0x849838);
    k.face(t[m],t[j],[x+.102,y+h*w+.346,z+.108],null,0x9fb34b);
  }
}

export function* trees(k,read,block){
  if(!block)yield* tufts(k,read);
  const r=seed(9194);
  for(const [x,z,w]of grove){
    const y=read(x,z);
    if(block){
      block(x,y,z,.445*w,.445*w,w*4.08);
      trunk(k,x,y,z,w);
    }
    for(let j=0;j<9;j++){
      const a=2.387*j+.283*r(),b=(1.047+.711*(1-j/9))*w;
      const h=y+w*(2.211+j*.229);
      const dx=b*cos(a),dz=b*sin(a);
      const fork=[x+dx*.449,h+.41*w,z+dz*.433];
      const end=[x+dx,h+w*(1.149+.366*r()),z+dz];
      if(block){
        const start=[x+.118,Math.min(y+w*3.912,h),z-.092];
        rod(k,start,fork,w*.074,bark);
        rod(k,fork,end,w*.042,0x62503d);
      }else spray(k,seed(1341+j+Math.floor(x)),end,w*(j>5?1.265:1.096));
    }
    yield;
  }
}
