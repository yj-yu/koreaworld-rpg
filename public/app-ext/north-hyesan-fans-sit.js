import {frame,portrait} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {reach} from './north-pedestrian.js';
import {shoes} from './north-hyesan-fans-skirt.js';

const {sin,cos,PI}=Math;
const slacks=0x383e4a,fold=0x272832,skin=0xc78865,beige=0xe6c6a5;
function seat(k,coat){
  for(const s of [-1,1]){
    const x=s*.112;
    const leg=frame(k,[x,0,.432]);
    shoes(leg);
    rings(leg,[[0,.072,0,.068,.071],[0,.092,0,.07,.072,fold],
      [0,.217,-.013,.066,.078,slacks],[0,.456,-.025,.081,.081,slacks],
      [0,.493,-.043,.076,.081,slacks],[0,.533,-.053,.047,.043,slacks]]);
    const thigh=frame(k,[x,.521,0],0,-PI*.5);
    rings(thigh,[[0,-.108,0,.099,.062],[0,.134,0,.103,.081,fold],
      [0,.319,.025,.085,.068,slacks],[0,.421,.048,.081,.067,slacks]]);
  }
  rings(k,[[0,.446,.017,.171,.123],[0,.573,.023,.195,.151,coat],
    [0,.739,.031,.169,.126,coat],[0,.885,.045,.197,.143,coat],
    [0,.961,.044,.169,.121,coat],[0,1.018,.039,.089,.068,beige],
    [0,1.082,.054,.055,.053,skin]],12);
  for(const s of [-1,1]){
    k.face([0,.813,.192],[s*.118,.961,.153],[s*.05,1.021,.115],null,beige);
  }
}
export function* seated(k,add,clap){
  const coat=clap?0x915058:0x667675;
  add('seat');seat(k,coat);
  if(!clap){
    const satchel=frame(k,[0,.693,.259],0,.274);
    satchel.box(0,0,0,.385,.181,.129,0x69452c);
    satchel.box(0,.026,.071,.354,.085,.025,0x855834);
    satchel.box(0,-.008,.085,.049,.051,.024,0xb89053);
  }
  add('head');portrait(k,skin,clap?0:1);
  if(!clap){
    k.barrel(0,-.017,[[.051,.121,fold],[.071,.122,slacks],[.129,.106,slacks],[.151,.078]],12);
    k.box(0,.05,.097,.196,.023,.117,0x344546);
  }
  yield;
  for(const s of [-1,1]){
    add('arm'+s);k.barrel(0,0,[[-.326,.062,coat],[-.146,.082,coat],[.022,.086,coat],[.065,.048]],8);
    add('armlet'+s);k.barrel(0,0,[[-.262,.046,beige],[-.233,.063,coat],
      [-.091,.065,coat],[.021,.069]],8);
    add('hand'+s);
    k.box(0,0,.01,.051,.076,.079,skin);
    for(let i=0;i<4;i++){
      const len=.061-.004*(i-1)**2;
      k.box(-.008*s,i*.018-.027,.043+.5*len,.03,.017,len,skin);
    }
    k.box(s*.022,.041,.037,.027,.025,.061,skin);
  }
  yield;
}

// One spectator applauds the high sweep, the other turns to
// follow the fans while holding a satchel across the knees.
export function follow(T,q,clap){
  const bend=reach(T);
  return time=>{
    const a=2*PI*time/4.8;
    const t=clap?.5-.5*cos(7*a):0;
    q.head.position.set(0,1.125,.071);
    q.head.rotation.set(-.116+.06*cos(a),clap?.72+.104*sin(a):-.67+.138*cos(a),.021*cos(2*a),'YXZ');
    for(const s of [-1,1]){
      const arm=q['arm'+s],elbow=q['armlet'+s],hand=q['hand'+s];
      arm.position.set(s*.183,.918,.043);
      if(clap){
        hand.position.set(s*(.0255+t*.146),.879+.073*sin(a),.375-.049*t);
        hand.rotation.x=-.51;
      }else{
        hand.position.set(.159*s,.776,.231);
        hand.rotation.x=.208;
      }
      bend(arm,elbow,hand.position,.316,.257,s*.665,-1,-.23);
    }
  };
}
