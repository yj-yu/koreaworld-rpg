import {rod} from './north-moorings.js';
import {wall,lit,pane} from './north-unhung-paper.js';
import {green,white,dark,trim} from './north-unhung-palette.js';

const {sin,cos,PI}=Math;
const roof=0xd2e3e0;
export function* rotunda(k,z,r,flip,block){
  const x=285,y=-5.21,t=PI/16;
  k.place(x,y,z,-90);
  const p=(i,h,d=r)=>[sin(i*t)*d,h,cos(i*t)*d];
  function band(i,b,h,d,e,c,art){
    k.face(p(i,b,d),p(i+1,b,d),p(i+1,h,e),p(i,h,e),c,art,.887);
  }
  for(let i=-16;i<16;i++){
    const front=i>=-5&&i<5,back=i%4===0;
    band(i,-2,-.243,r,r,0x87887b);
    band(i,-.243,.082,r+.148,r+.148,0x98aca1);
    band(i,.082,.174,r+.165,r,white);
    if(front||back){
      band(i,.174,1.154,r,r,green,wall);
      band(i,1.154,1.232,r+.156,r+.138,white);
      band(i,1.232,3.552,r-.039,r-.039,0xffffff,(i+flip)%4?pane:lit);
      band(i,3.552,3.683,r+.133,r+.121,white);
      band(i,3.683,4.514,r,r,green,wall);
      const a=p(i,1.209),b=p(i,3.639);
      rod(k,a,b,.063,back?trim:white);
      if(front)rod(k,p(i,2.919,r+.053),p(i+1,2.919,r+.053),.04,white);
    }else band(i,.174,4.514,r,r,green,wall);
    band(i,4.514,4.931,r+.21,r+.3,0x6eae95);
    band(i,4.931,4.966,r+.303,r+.825,0x5e8176);
    band(i,4.966,5.556,r+.825,r+.825,white);
    band(i,5.556,7.927,r+.784,1.347,i%3?roof:0xc5dbdb);
    if(i%2===0)rod(k,p(i,5.591,r+.771),p(i,7.975,1.332),.042,white);
    if(i%4===3||i%4===-1)yield;
  }
  k.barrel(0,0,[[7.886,1.386,dark],[8.026,1.484,white],[8.688,1.409,roof],
    [8.692,1.701,white],[8.865,1.658,roof],[9.217,.303]],16);
  block(x,y-1,z,r,6.612);
}
