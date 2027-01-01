import {source} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';

const ink=[343,4,28,33],white=0xffffff;
export function* leafPrint(g){
  const [x,y,w,h]=ink,r=source(609);
  g.clearRect(x-2,y-2,w+4,h+4);
  const colors=['#918975','#bdbd98','#d3cfb1','#e3dab9','#efeee5'];
  for(let i=0;i<24;i++){
    const a=2.396*i,b=Math.sqrt(r())*.358;
    const u=x+w*(.5+b*Math.cos(a)),v=y+h*(.5+b*Math.sin(a));
    for(let j=0;j<9;j++){
      const d=(r()-.5)*5;
      const hue=(d<0?1:0)+(j>=4?1:0)+(r()<.64?1:0)+(i%2);
      g.fillStyle=colors[hue];
      g.beginPath();g.ellipse(u+4.591*(r()-.5),v+d,.933+r()*.575,.68+r()*.91,
        3.14*r(),0,6.284);g.fill();
    }
    if(i%12===11)yield;
  }
}
function post(k,x,h,z,height){
  const y=h+height;
  k.barrel(x,z,[[h-.08,.112,0xb9afa2],[h+.741,.127,0xdedbd4],[h+.827,.117,0x75634e],
    [h+2.51,.106,0x837262],[h+height*.66,.072,0x5c5344],[y,.028,0x4c483b]],9);
  for(let i=0;i<8;i++){
    const a=i*.7854;
    const p=t=>[x+.457*Math.cos(a+t),h+.013,z+.457*Math.sin(a+t)];
    k.face([x,h+.01,z],p(0),p(.786),null,0x74614e);
  }
}
function tuft(k,x,y,z,d,a){
  const {cos,sin}=Math;
  for(let j=0;j<4;j++){
    const u=a+1.577*j,c=d*cos(u)*.58,s=d*sin(u)*.58;
    const p=(q,t)=>[x+q*c+t*.427*s,y+d*t*(j%2?.491:.273),z+q*s-t*.427*c];
    k.face(p(-1,-1),p(1,-1),p(1,1),p(-1,1),j%3?white:0xece6ca,ink,.582);
  }
}
export function* trees(k,foot,block){
  const rand=source(67321),tips=[];
  for(const [x,v,h,r]of [[32.5,10.691,12.758,1.61],[46.5,9.607,10.229,1.85],[59.5,8.827,12.377,1.762]]){
    const y=foot(x,v);
    post(k,x,y,v,h);
    block(x,y,v,.253,.253,h*.73);
    for(let j=0;j<34;j++){
      const a=j*2.41+rand()*.456,u=Math.cos(a),w=Math.sin(a);
      const height=y+3.816+(h-3.887)*j/34,spread=r*(1-j*.021)*(.757+.394*rand());
      const start=[x,height-1.859,v],elbow=[x+u*spread*.74,height-.759,v+w*spread*.74];
      rod(k,start,elbow,.043,0x625344);
      for(const d of [-1,1]){
        const end=[x+u*spread+d*w*.311,height+rand()*.528,v+w*spread-d*u*.311];
        rod(k,elbow,end,.026,0x665a4c);
        tips.push([...end,1.31+rand()*.741,a+rand()]);
      }
      tips.push([...elbow,1.439,a]);
      if(j%9===0)yield;
    }
    yield;
  }
  const first=k.count;
  for(let j=0;j<tips.length;j++){
    tuft(k,...tips[j]);
    if(j%18===17)yield;
  }
  return first;
}
