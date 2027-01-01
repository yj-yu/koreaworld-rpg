// A recessed entrance on each side of the pale wall. Park the
// sliding leaves behind the sidelights and leave a clear centre line.
import {tiles,glass,film} from './north-musan-print.js';

const frame=0x5d656b,chrome=0xd0d0ca,cream=0xfff8f1;
const bronze=0x6d4643,shade=0x526578;

function sliders(k,block,x,z,w,h){
  const jamb=1.54;
  const pane=(w/2-jamb)/2;
  k.box(x,h+.15,z,w,.18,.23,chrome);
  k.box(x,h+.385,z,w,.285,.098,shade,glass);
  k.box(x,h+.38,z+.086,w,.052,.066,frame);
  k.box(x,.201,z,w,.013,.316,frame);
  for(let i=-2;i<=2;i++)k.box(x+i*.19*w,h+.387,z+.072,.051,.41,.09,chrome);
  for(const sign of [-1,1]){
    const dx=sign*(w/2+jamb)/2;
    block(x+dx,z,w/2-jamb,.34,3.25);
    for(let i=0;i<2;i++){
      const u=x+sign*(jamb+(i+.5)*pane);
      k.box(u,1.281,z,pane,2.14,.094,0x8a9ba7,glass);
      k.box(u,1.253,z+.081,pane,.047,.048,chrome);
      k.box(u,1.255,z+.112,.105,.403,.052,frame);
      k.box(u,1.25,z+.141,.072,.431,.042,chrome);
    }
    for(let i=0;i<=2;i++){
      const u=x+sign*(jamb+i*pane);
      k.box(u,1.294,z,.083,2.205,.221,frame);
      k.front(u,1.294,z+.121,.054,2.18,chrome);
    }
    k.box(x+sign*(jamb+pane/2),1.293,z-.167,pane,2.19,.077,shade,glass);
    k.box(x+dx,.278,z,pane*2,.135,.247,chrome);
  }
}

export function* entry(k,block){
  const cavity=0x57474b;
  sliders(k,block,0,-2.06,8.2,2.33);
  sliders(k,block,22.6,-2.13,6.22,2.33);
  for(const side of [-1,1]){
    k.box(side*4.46,1.623,-.85,.69,2.97,2.81,side===-1?bronze:shade,tiles);
    block(side*4.46,-.85,.69,2.81,3.08);
    k.box(22.6+side*5.72,1.63,-2.11,5.24,3.01,.37,cavity);
    block(22.6+side*5.72,-2.11,5.24,.38,4.85);
    k.box(22.6+side*3.5,1.78,-1.87,.106,.649,.177,0xfff8d9);
    k.box(22.6+side*3.5,1.43,-1.88,.151,.057,.19,frame);
  }
  k.box(0,3.034,-.8,9.66,.222,2.91,cream);
  k.box(22.6,3.205,-1,16.8,.613,2.46,0x5a4340);
  for(const x of [-3,-1.5,0,1.5,3]){
    k.box(x,2.921,-1.06,.123,.012,.123,0xfff5c9);
    k.box(22.6+x,2.89,-.85,.123,.012,.123,0xffefcf);
  }
  yield;
  // The central cashier lobby and the cinema share one deep ceiling.
  k.box(-11.086,3.739,-10.49,50.843,1.54,15.67,0xe3dacb);
  k.box(33,3.739,-10.49,4.21,1.54,15.67,0xe3dacb);
  k.box(22.6,3.739,-4.72,16.77,1.54,4.365,0xa2896b);
  k.box(22.6,4.367,-12.34,17.257,.188,11.794,0xc6a384);
  k.box(0,3.764,-1.378,71,1.39,2.62,0xf3ebe0);
  k.box(-.75,5,-32.31,71.52,10.25,28.2,0xb59e91);
  block(-.75,-32.31,71.52,28.2,10.17);
  for(const [x,z,w,d] of [[-36.36,-9.07,.49,18.47],[34.83,-9.1,.52,18.4],
    [8.45,-10.06,.47,16.4],[11.17,-.93,5.99,2.64],[32.95,-.93,4.13,2.64]]){
    k.box(x,1.76,z,w,3.64,d,cream,tiles);
    block(x,z,w,d,10.1);
  }
  k.box(7.12,1.694,.08,5.06,3.3,.465,cream,tiles);
  block(7.12,.08,5.06,.465,3.38);
  k.box(11.24,3.041,-1.76,5.8,1.13,.74,0xb5a397);
  k.box(22.6,3.946,.065,16.91,1.14,.53,cream,tiles);
  k.box(22.6,3.978,.492,3.59,.958,.27,0x76362c);
  k.front(22.6,3.982,.64,3.46,.882,0xffffff,film);
  for(let i=-2;i<=2;i++){
    k.box(22.6+i*3.26,3.218,.254,3.2,.12,.075,bronze);
  }
  // Stacked side lights flank the cream entry. The windows of the
  // shop look into the actual display cases through the projecting bay.
  k.box(-14.79,1.751,.02,20.16,3.65,.36,bronze);
  k.box(-14.79,1.74,.24,19.95,2.39,.185,0x8d9faf,glass);
  k.box(-14.79,1.144,.422,19.95,.028,.044,chrome);
  for(let i=0;i<=12;i++){
    const x=-24.727+i*1.656;
    k.box(x,1.778,.351,.072,2.445,.095,frame);
    if(i%3===0)k.box(x,1.767,.382,.193,2.48,.158,shade);
  }
  k.box(-14.81,2.46,.364,19.96,.05,.083,frame);
  k.box(-14.79,1.61,-.462,20.14,2.89,.118,0xb4c9d4,glass);
  for(let i=0;i<=12;i++)k.box(-24.727+i*1.656,1.609,-.562,.109,2.9,.105,chrome);
  block(-14.79,.022,20.16,1.19,3.28);
  yield;
  // Keep the display window bay open to the shop.
  wall(k,block,-36.44,-24.7,5.28,0);
  wall(k,block,0,5.28,-36.44,90);
  wall(k,block,-5.28,0,-24.7,-90);
}

function wall(k,block,left,right,front,turn){
  const width=right-left,mid=(left+right)*.5;
  const x=turn===0?mid:front,z=turn===0?front:mid*(turn===90?1:-1);
  k.place(x,0,z,turn);
  k.box(0,.347,0,width,.568,.47,bronze);
  k.box(0,3.136,0,width,.42,.43,frame);
  k.box(0,6.411,0,width,6.25,.459,0xbddee7,glass);
  k.box(0,2.39,.013,width,.071,.237,frame);
  k.box(0,6.394,.267,width,.073,.105,frame);
  const bays=Math.ceil(width/1.78);
  for(let i=0;i<=bays;i++){
    const u=width*(i/bays-.5);
    k.box(u,4.96,.218,.103,9.15,.151,frame);
    k.box(u,5.23,.301,.04,8.56,.026,0x91a3aa);
  }
  k.place(0,0,0,0);
  block(x,z,width,.56,9.74,turn);
}
