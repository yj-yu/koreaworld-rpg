// At the counter. The cook pushes the removable arm of the press
// towards the pot. The hand grips are part of the moving lever.
import {frame,portrait} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
import {heels} from './north-pedestrian.js';

export const sides=[-1,1],hipX=.467,hipZ=-.558;
export const grip=d=>.819+d*.17;
const skin=0xc88d6b,linen=0xefeee4,ink=0x30333a,blue=0x637e85,pale=0xabc2c2;
const wood=0x764927,mark=0x946442,iron=0x5b5143;

function trousers(k){
  for(const s of sides){
    const x=hipX+s*.125,z=hipZ+s*.045;
    heels(frame(k,[x,0,z],90-s*6),[0,0,0]);
    rings(k,[[x,.087,z,.073,.071],[x,.126,z,.084,.079,ink],
      [x,.415,z+.067,.084,.088,0x3d434b],[x,.524,z+.058,.094,.086,ink],
      [hipX+.107*s,.834,hipZ,.115,.127,0x3a3f49]],8);
  }
}

function tunic(k){
  rings(k,[[0,-.114,0,.197,.143],[0,.131,0,.174,.112,linen],
    [0,.302,.009,.211,.141,linen],[0,.427,.014,.214,.116,linen],
    [0,.494,.013,.132,.089,0xe2dfd0],[0,.518,.017,.073,.069,pale],
    [0,.577,.025,.071,.076,skin]],10);
  rings(k,[[0,-.362,.057,.218,.164],[0,-.131,.031,.216,.151,blue],
    [0,.095,.031,.189,.137,blue],[0,.131,.026,.179,.123,pale]],10);
  k.face([-.171,.12,.138],[.171,.12,.138],[.116,.388,.151],
    [-.116,.388,.151],0x8da7a3);
  for(const d of sides){
    k.face([d*.074,.383,.15],[d*.108,.383,.15],[d*.136,.488,.092],
      [d*.116,.498,.092],blue);
    k.face([d*.013,.385,.147],[d*.113,.46,.116],[d*.069,.518,.073],null,0xc4cccc);
  }
  k.box(-.012,-.121,.211,.189,.108,.012,0x739198);
  k.box(-.012,-.061,.211,.198,.02,.019,0xcfddd9);
  k.box(.084,.101,.152,.144,.029,.016,0xd3dcd4);
}

function tool(k){
  k.box(.531,0,0,1.218,.069,.069,wood);
  k.box(.163,0,0,.334,.12,.078,mark);
  k.box(.003,0,0,.092,.126,.083,iron);
  k.box(1.059,0,0,.055,.085,.086,mark);
  for(const d of sides){
    const x=grip(d);
    k.box(x,.019,-.054,.102,.064,.078,skin);
    k.box(x,.043,-.006,.105,.048,.078,skin);
    for(let i=-1;i<=2;i++){
      const u=x+(i-.5)*.021;
      rod(k,[u,.042,.021],[u,.009,.053],.011,skin);
      rod(k,[u,.009,.053],[u,-.029,.041],.01,skin);
    }
    k.box(x-d*.059,-.013,-.029,.026,.036,.063,0xd5a080);
  }
}

export function* prepare(k,part){
  part('legs');trousers(k);
  part('coat');tunic(k);
  yield;
  part('chef');portrait(k,skin,1);
  rings(k,[[0,.072,-.006,.112,.113],[0,.127,-.008,.117,.12,pale],
    [0,.146,-.009,.132,.132,linen],[0,.217,-.019,.129,.127,linen],
    [0,.237,-.02,.086,.091,0xdce4de]],11);
  for(const s of sides){
    part('arm'+s);
    rings(k,[[0,-.325,0,.063,.061],[0,-.144,0,.071,.077,0xe6e3dc],
      [0,-.038,0,.083,.086,linen],[0,.036,0,.068,.069,linen],
      [0,.071,0,.031,.034,linen]],8);
    part('sleeve'+s);
    rings(k,[[0,-.306,0,.031,.032],[0,-.193,0,.046,.046,skin],
      [0,-.201,0,.057,.06,0xbecac5],[0,-.146,0,.063,.065,pale],
      [0,-.048,0,.073,.071,linen],[0,.031,0,.052,.059,0xd8dede]],8);
  }
  yield;
  part('lever');tool(k);
  part('pestle');
  rings(k,[[0,-.246,0,.073,.073],[0,-.151,0,.077,.077,mark],
    [0,-.136,0,.061,.061,iron],[0,-.044,0,.059,.059,mark],
    [0,0,0,.035,.035,wood]],12);
  yield;
  part('strands');
  for(let i=0;i<17;i++){
    const a=i*2.4,x=.012*Math.sqrt(i)*Math.cos(a),z=.012*Math.sqrt(i)*Math.sin(a);
    const p=t=>[x+.004*Math.sin(a+t*3.14),-.183*t,z+.011*t*t*Math.cos(i)];
    for(let j=0;j<3;j++)rod(k,p(j/3),p((j+1)/3),.00237,i%3?0xe3cda0:0xb4996d);
  }
  yield;
}
