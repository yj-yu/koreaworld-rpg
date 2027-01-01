import {source} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {twig,bark,limestone} from './north-jongju-stone.js';

const {PI,sin,cos}=Math;
const trees=[[-10.756,44.386,9.08],[10.977,44.461,10.203],
  [-26.295,46.423,8.461],[32.684,39.203,7.163]];
const wood=0x604330,plane=0xc4b9a4;

function trunk(k,x,y,z,h,r){
  let row;
  for(const [a,scale] of [[-.03,.449],[.087,.291],[.211,.228],[.343,.186],[.536,.134],[.722,.085]]){
    const p=[];
    for(let j=0;j<9;j++){
      const d=j*2*PI/9,w=scale*(.816+.267*r());
      p.push([x+cos(d)*w+.065*sin(a*14),y+a*h,z+sin(d)*w]);
    }
    if(row)for(let j=0;j<9;j++){
      const i=(j+1)%9;
      k.face(row[i],row[j],p[j],p[i],a<.123?plane:0xd4c0a7,a<.123?null:bark);
    }
    row=p;
  }
}

function spray(k,r,[x,y,z],h,t){
  for(let i=0;i<8;i++){
    const a=t+PI*i*.25,c=cos(a),s=sin(a);
    const reach=.498+r()*.774,w=.523+r()*.466;
    const point=(v,b,d)=>[x+d*c+v*w*s,y+b,z+d*s-v*w*c];
    const b=.244+.542*r(),half=-h*.424,end=-h*(.637+.49*r());
    const u=point(-.768,b,reach),v=point(.768,b,reach);
    const m=point(-.582,half,reach+.263),n=point(.582,half,reach+.263);
    const f=point(-.216,end,reach+.252),g=point(.191,end-.103,reach+.351);
    const c0=i%3===1?0xfffddd:i%3?0xddddbd:0xc3c8ae;
    k.face(u,v,point(.6,0,0),point(-.6,0,0),c0,twig,.76);
    k.face(m,n,v,u,c0,twig,.83);k.face(f,g,n,m,c0,twig,.886);
  }
}

export function* willows(k,floor,block){
  const r=source(41761),tips=[];
  for(const [x,z,h] of trees){
    const y=floor(x,z)+.066;
    k.box(x,y-.029,z,1.931,.086,1.926,0x6d583f);
    for(const s of [-1,1]){
      k.box(x+s,y-.021,z,.113,.21,2.117,plane,limestone);
      k.box(x,y-.021,z+s,1.912,.21,.114,plane,limestone);
    }
    trunk(k,x,y,z,h,r);
    block(x,y,z,.631,.618,h*.71);
    for(let i=0;i<18;i++){
      const t=PI*2*(i*.382+r()*.137);
      const d=h*(.273-.0081*i);
      const u=x+cos(t)*d,v=z+sin(t)*d,b=y+h*(.581+i*.019+r()*.078);
      const elbow=[x+(u-x)*.61,b-h*.167,z+(v-z)*.687];
      rod(k,[x,y+h*(.303+i*.022),z],elbow,.087-i*.0028,wood);
      rod(k,elbow,[u,b,v],.039,wood);
      const f=[u-.573*sin(t),b+.146,v+.642*cos(t)];
      rod(k,elbow,f,.028,wood);
      tips.push([[u,b,v],h*.39,t]);
    }
    yield;
  }
  const cut=k.count;
  for(const tip of tips){
    spray(k,r,...tip);
    yield;
  }
  return cut;
}

export function colours(mesh,start,bare){
  const g=mesh.geometry,c=g.attributes.color,source=c.array.slice(start*3);
  const {count}=g.index;
  let prior;
  mesh.material.alphaTest=.417;
  return k=>{
    const cold=k==='winter'||k==='bare';
    g.setDrawRange(0,cold?bare:count);
    if(cold||prior===k)return;
    prior=k;
    const leaf=k==='autumn'?[.411,.356,.057]:
      k==='spring'?[.167,.386,.093]:[.089,.245,.039];
    for(let i=0;i<source.length;i++)
      c.array[start*3+i]=Math.round(source[i]*leaf[i%3]);
    c.clearUpdateRanges();c.addUpdateRange(start*3,source.length);c.needsUpdate=true;
  };
}
