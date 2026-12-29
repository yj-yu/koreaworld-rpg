// Two concentric eaves. The band over the window is deep enough
// for five separate enamel plaques. The pavement runs under both.
import {tiles,ribs,glass} from './north-musan-print.js';

const {cos,sin,PI}=Math;
const cream=0xfff8f0,enamel=0x8b393a,rail=0x354450;
const origin=.64;
function at(t,r,h){
  return [r*sin(t),h,origin+r*cos(t)];
}

function arc(k,r,low,high,col,art,cover,lip=0,n=24){
  for(let i=0;i<n;i++){
    const u=PI*(i/n-.5),v=u+PI/n;
    const a=at(u,r,low),b=at(v,r,low),c=at(v,r,high),d=at(u,r,high);
    k.face(a,b,c,d,col,art,.91);
    if(cover){
      const to=(u,h)=>lip?at(u,lip,h):[0,h,origin];
      k.face(d,c,to(v,high),lip?to(u,high):null,cover);
      k.face(b,a,to(u,low),lip?to(v,low):null,cream);
    }
  }
}

export function* rotunda(k,block){
  // The lower rim wraps the underside of a deep covered entrance.
  arc(k,7.23,3.03,3.35,0xe5d9ce,null,0xb9a8a4);
  arc(k,7.85,3.32,4.31,cream,tiles,0xbfb6ae);
  arc(k,7.9,3.32,3.39,0xc0aba1,null,0xeee9e0,7.81);
  arc(k,6.96,4.3,5.08,enamel,ribs);
  arc(k,7.04,5.06,5.16,0x614345,null,0x8d7772,6.85);
  arc(k,7.84,8.66,10.23,cream,tiles,0xa19591);
  arc(k,7.89,8.66,8.72,0xb5a391,null,0xdad0c6,7.81);
  arc(k,6.93,10.22,11.09,enamel,ribs,0x9d9fa2);
  arc(k,7,11.04,11.13,0x6c6261,null,0xbab2aa,6.77);
  for(const x of [-5.24,5.24]){
    k.barrel(x,4.84,[[0,.474,0x908482],[.21,.467,0xe3d8cd],[.24,.406,cream],
      [3.02,.405,0xd6cbbf],[3.16,.47]],16);
    k.barrel(x,4.84,[[4.28,.36,0xece1d6],[8.68,.36]],16);
    block(x,4.84,.78,.78,3.04);
  }
  for(let i=-3;i<=3;i++){
    k.box(i*1.27,3.007,3.84,.13,.04,.13,0xfffce4);
    if(Math.abs(i)<3)k.box(i*1.65,3.007,.5,.14,.04,.14,0xfffce4);
  }
  yield;
  // Divide the reflection among the individual facets. The two
  // smaller opening lights have a second frame at the bottom.
  const panes=14,r=6.86;
  for(let i=0;i<panes;i++){
    const a=PI*(i/panes-.5),b=a+PI/panes;
    const [x,y,w,h]=glass;
    const uv=[x+i*w/panes,y,w/panes,h];
    const pane=(lo,hi,color,art,tint=.92,d=r)=>{
      k.face(at(a,d,lo),at(b,d,lo),at(b,d,hi),at(a,d,hi),color,art,tint);
    };
    pane(5.12,8.66,i%4?0xd3e6f9:0xc3d7eb,uv,.6);
    pane(7.79,7.86,rail,null,.9,6.91);
    if(i===4||i===9)pane(5.73,5.79,rail,null,.94,6.92);
    const [u,,v]=at(a,6.89,0);
    k.place(u,0,v,-a*180/PI);
    k.box(0,6.89,0,.072,3.59,.103,rail);
    k.box(0,6.92,.06,.028,3.53,.021,0xb9c3ca);
    k.place(0,0,0,0);
  }
  for(let j=-2;j<=2;j++){
    const t=j*.1592,[x,,z]=at(t,7.875,0);
    k.place(x,0,z,-t*180/PI);
    k.box(0,9.42,0,1.145,1.285,.124,0x273249);
    k.front(0,9.43,.075,1.13,1.25,0xffffff,[4+55*(j+2),105,47,48]);
    k.box(.005,9.993,.091,.046,.047,.055,0xb8bbc7);
  }
  for(const a of [-1,1])for(let i=0;i<4;i++){
    const t=a*(.64+i*.192),[x,,z]=at(t,7.89,0);
    k.place(x,0,z,-t*180/PI);
    k.box(0,9.39,.017,.084,.105,.14,0x727778);
    k.box(0,9.38,.087,.082,.078,.033,0xede0c0);
  }
  k.place(0,0,0,0);
}
