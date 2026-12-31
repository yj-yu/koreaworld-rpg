import {bud,flowers} from './north-phungdok-plants.js';
import {blades} from './north-phungdok-paint.js';
import {gates} from './north-phungdok-walls.js';
import {source} from './north-kimchaek-kit.js';

export function* beds(k,homes){
  for(const [i,[x,z,,h]]of homes.entries()){
    const side=gates[i]>0?-1:1;
    k.place(x,h-.113,z,0);
    k.box(side*2.941,.041,7.246,3.223,.09,1.86,0x63482e);
    k.box(side*5.714,.044,7.29,2.171,.096,1.786,0x59432f);
    for(const t of [-1,1])k.box(side*4.127,.065,7.268+t*.937,5.856,.124,.097,0x9a896d);
    for(const u of [1.249,4.61,6.991])k.box(side*u,.066,7.273,.105,.117,1.874,0x998770);
    yield;
  }
}
function tuft(k,x,y,z,w,h,ink,r){
  for(const a of [r()*2.7,r()*.62+3.461]){
    const c=Math.cos(a)*w,s=Math.sin(a)*w;
    const pt=(u,v,t)=>[x+c*u-s*v,y+t*h,z+s*u+c*v];
    k.face(pt(-.47,0,0),pt(.47,0,0),pt(.64,.3,.94),pt(-.64,.3,.94),0xffffff,ink,.692);
  }
}
export function* crops(k,homes){
  const r=source(67713);
  k.place(0,0,0,0);
  for(const [i,[x,z,,h]]of homes.entries()){
    const side=gates[i]>0?-1:1;
    for(let j=0;j<3;j++)for(let m=0;m<6;m++){
      const u=x+side*(1.529+m*.538),v=z+6.608+j*.63;
      const b=1+r()*.223;
      tuft(k,u,h-.046,v,.521*b,.38*b,bud,r);
    }
    if(i%4!==0)for(let j=0;j<2;j++){
      const u=x+side*2.962,v=z+6.89+j*.762;
      k.front(u,h+.86,v,3.062,1.817,0xffffff,blades,.673);
      for(let t=0;t<2;t++)tuft(k,u+.6-t*1.56,h-.027,v,1.52,1.919,blades,r);
    }
    for(let j=0;j<6;j++){
      const a=side*(1.373+j*.961+.195*r());
      if(Math.abs(a)>4.7&&(i===1||i===3||i===9||i===14))continue;
      const y=h-.183-.181*r(),v=z+8.886;
      k.front(x+a,y+.187,v,1.027,.618,0xffffff,flowers,.73);
    }
    yield;
  }
}

export function seasons(mesh,start,first,plants,dry,harvest){
  const g=mesh.geometry,c=g.attributes.color;
  const initial=c.array.slice(start*3,first*3);
  let last;
  return (k,time=12)=>{
    const cold=k==='winter'||k==='bare';
    const w=globalThis.__game?.weather?.mode;
    const outside=time>=8&&time<17&&w!=='storm'&&w!=='rain'&&w!=='snow';
    const n=cold?plants:!outside?dry:k==='autumn'?g.index.count:harvest;
    if(g.drawRange.count!==n)g.setDrawRange(0,n);
    if(last===k)return;
    last=k;
    if(cold)return;
    const t=k==='autumn'?[.762,.443,.086]:k==='spring'?[.334,.587,.129]:[.149,.393,.072];
    for(let i=0;i<initial.length;i++)c.array[start*3+i]=Math.round(initial[i]*t[i%3]);
    c.clearUpdateRanges();c.addUpdateRange(start*3,initial.length);c.needsUpdate=true;
  };
}
