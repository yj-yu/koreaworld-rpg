import {turn} from './north-pegae-turn.js';
import {shaft} from './north-pegae-tube.js';

const trim=0xf2dfb5,post=0x52352b,oak=0x85502d;
const dark=0x273d49,iron=0x3d595a,green=0x245459;

function door(k,base,i){
  const h=i===3?2.368:2.583;
  k.box(0,h/2,.062,2.07,h,.156,post);
  for(const s of [-1,1]){
    k.box(.471*s,h/2,.173,.891,h-.166,.097,oak);
    k.front(.471*s,.651+h*.342,.238,.723,h*.561,dark);
    k.box(.471*s,.452,.244,.663,.386,.064,post);
    k.box(.471*s,h*.747,.263,.731,.043,.066,trim);
    k.box(.124*s,h*.416,.311,.037,.359,.073,trim);
    k.box(1.28*s,1.352,1.251,.113,2.704,.122,post);
    k.box(1.28*s,.154,1.251,.205,.424,.227,0xa69d8c);
    shaft(k,[s*1.28,2.115,1.251],[s*.897,2.703,1.251],.077,oak);
  }
  k.box(0,2.683,.731,3.302,.112,1.637,trim);
  if(i){
    k.box(0,2.79,.772,3.412,.137,1.775,base);
    k.box(0,2.592,1.362,.874,.095,.217,0xfee7a5);
  }else{
    for(const s of [-1,1]){
      const z=s*1.689;
      k.face([z,2.774,1.636],[0,3.352,1.636],[0,3.352,-.064],[z,2.774,-.064],green);
      k.face([z,2.774,1.636],[0,3.352,1.636],[0,2.774,1.636],null,oak);
      shaft(k,[z,2.774,1.648],[0,3.352,1.648],.066,trim);
    }
  }
}

export function porch(k,i,lot,ground,block,tread){
  const [u,v,b,,d,y,off,tone]=lot,angle=b+(i===0?180:0);
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const x=u+c*off-s*d/2,z=v+s*off+c*d/2;
  const start=1.692,step=.302,h=y+.148;
  k.place(x,h,z,angle);
  door(k,tone,i);
  if(i===2)return turn(k,x,h,z,angle,ground,block,tread);
  let count=2,drop=0;
  for(let j=0;j<7;j++){
    const q=start+count*step;
    drop=h-ground(x-s*q,z+c*q);
    count=Math.max(1,Math.ceil(drop/.158));
  }
  const rise=drop/count;
  const wood=i===0||i===3;
  for(let j=0;j<=count;j++){
    const bt=j?start+(j-1)*step:.031,ft=start+j*step;
    const H=-j*rise;
    k.box(0,H-1.295,(bt+ft)/2,2.922,2.59,ft-bt,wood?0x83543d:0x9c9484);
    k.box(0,H-.024,ft-.053,2.952,.062,.127,wood?0xc78b54:0xd4cbb7);
    tread(x,z,c,s,bt,ft,h+H+.006);
  }
  const end=start+step*count;
  for(const side of [-1,1]){
    const l=1.298*side;
    const tint=wood?post:iron;
    for(let j=0;j<=3;j++){
      const t=j/3;
      k.box(l,.448-t*drop,start+(end-start)*t,.075,1.233,.081,tint);
    }
    for(const v of [.534,1.021]){
      shaft(k,[l,v,start],[l,v-drop,end],.049,tint,6);
      shaft(k,[l,v,1.246],[l,v,start],.047,tint,6);
    }
    const q=(1.18+end)/2;
    block(x+c*l-s*q,h-drop-.22,z+s*l+c*q,.156,end-1.147,3.026+drop,angle);
  }
}
