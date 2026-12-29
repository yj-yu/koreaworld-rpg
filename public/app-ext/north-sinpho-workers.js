// The warm hats, blue coats, rubber gloves and aprons are taken from
// the indoor sorting line. The day shift checking a lantern net here
// on the landing is an estimate. Both workers are scenery.
import { rings, arm } from './north-arm-poses.js';
import { heels, features } from './north-pedestrian.js';
import { rod } from './north-moorings.js';
import { nets } from './north-sinpho-paint.js';
import { y } from './north-sinpho-piers.js';

const steel=0x667776,net=0x559087,boot=0x213136,dark=0x27303a;
const x=5.19,z=89.787,radius=.279;
const {PI,cos,sin}=Math;

export function bench(k,block){
  k.place(x,y,z,0);
  for(const a of [-.544,.544]){
    for(const b of [-.3,.3])k.box(a,.429,b,.063,.858,.063,steel);
    k.box(a,.252,0,.047,.064,.65,steel);
  }
  k.box(0,.838,0,1.251,.063,.721,0xa3b5b2);
  k.box(0,.248,0,1.149,.042,.051,steel);
  k.box(-.008,.795,0,1.218,.055,.695,steel);
  block(x,z,1.23,.701,y,.91);
  // Two nesting baskets below the table remain when the shift ends.
  for(const a of [-.26,.26]){
    k.box(a,.203,-.017,.478,.388,.456,0x477c85,nets);
    k.box(a,.401,-.017,.497,.043,.478,0x204c58);
    k.box(a,.436,-.017,.51,.037,.481,0x5b9490);
  }
  k.place(0,0,0,0);
}

// Tip each head about the base of the neck so the eyes follow the net.
function leaning(k,x,a){
  const c=cos(a),s=sin(a);
  function move([u,h,v]){
    return [x+c*(u-x)-s*(h-1.43),1.43+s*(u-x)+c*(h-1.43),v];
  }
  return {box:(u,h,v,...rest)=>k.box(...move([u,h,v]),...rest),
    face:(a,b,d,e,...args)=>k.face(move(a),move(b),move(d),e&&move(e),...args)};
}

function cover(k,x){
  // Pleats sit above the lips and below the bridge of the nose.
  const profile=[[1.413,.093,.069,.044],[1.435,.116,.084,.063],
    [1.453,.117,.09,.073],[1.459,.121,.092,.074],
    [1.476,.123,.095,.078],[1.497,.126,.096,.079]];
  for(const s of [-1,1]){
    let prev;
    for(const [i,[h,a,b,c]] of profile.entries()){
      const row=[[x+a,h,0],[x+b,h+.005,.049*s],[x+.052,h+.007,c*s]];
      if(prev)for(let j=0;j<2;j++){
        const col=i%2?0xe6ebed:0xd7e1e2;
        k.face(prev[j],prev[j+1],row[j+1],null,col,null,.932);
        k.face(prev[j],row[j+1],row[j],null,col,null,.932);
      }
      prev=row;
    }
    const ear=[x-.009,1.508,s*.09];
    rod(k,[x+.051,1.451,s*.072],ear,.0024,0xe8efeb);
    rod(k,[x+.05,1.499,s*.079],ear,.0024,0xe8efeb);
  }
}

function coat(k,side){
  const smock=side>0?0xf1843c:0xc96438,blue=side>0?0x335bad:0x385489;
  const cuff=side>0?0x91c1ee:0xabbec7;
  const glove=side>0?0xced7cd:0xb9bfab;
  const hair=0x2e2826,skin=0xd1a17e;
  const front=.174+(side>0 ? .013 : -.011);
  k.place(x,y,z-.748*side,90*side);
  for(const s of [-1,1]){
    const dz=s*.117,dx=s*side*.074;
    heels(k,[dx,0,dz]);
    rings(k,[[dx,.068,dz,.077,.05],[dx,.165,dz,.072,.056,boot],
      [.937*dx,.334,dz,.083,.07,boot],[.78*dx,.364,dz,.087,.076,0x364449],
      [.041+.6*dx,.47,dz,.089,.079,dark],[.024,.67,dz,.11,.091,dark],
      [0,.807,dz*.81,.119,.106,dark]],7);
  }
  rings(k,[[0,.737,0,.141,.208],[0,.876,0,.164,.224,blue],
    [.032,1.063,0,.143,.184,blue],[.083,1.24,0,.147,.206,blue],
    [.098,1.332,0,.12,.208,blue],[.102,1.385,0,.107,.112,blue],
    [.129,1.448,0,.093,.097,0x233d65]],10);
  // A belted oilskin bib and two straps over the quilted shoulders.
  const bands=[[.532,.18,.194],[.867,.176,.187],[1.066,.195,.162],[1.226,.238,.137]];
  for(let i=0;i<3;i++){
    const [a,b,c]=bands[i],[d,e,f]=bands[i+1];
    k.face([b,a,-c],[b,a,c],[e,d,f],[e,d,-f],smock,null,.754);
  }
  for(const s of [-1,1]){
    rod(k,[.235,1.212,s*.109],[.208,1.321,s*.101],.016,smock);
    rod(k,[.208,1.321,s*.101],[.111,1.394,s*.094],.016,smock);
    k.box(.197,1.038,s*.137,.042,.036,.075,0x91472f);
    // Match the top ring at 41 degrees either side of the body axis.
    const hand=[.748-.211,1.066,.182*s];
    arm(k,[.101,1.305,.192*s],hand,s,blue,glove);
  }
  const head=leaning(k,front,side>0?-.214:-.331);
  features(head,front,hair,skin,0xbc8866);
  rings(head,[[front-.007,1.544,0,.106,.093],[front-.01,1.584,0,.115,.106,cuff],
    [front-.017,1.608,0,.113,.107,cuff],[front-.021,1.661,0,.099,.087,blue],
    [front-.048,1.692,0,.066,.055,blue],[front-.066,1.701,0,.041,.038,blue]],11);
  cover(head,front);
}

export function* sorters(k){
  coat(k,1);yield;
  coat(k,-1);yield;
  k.place(x,y,z,0);
  const pt=(i,h,r=radius)=>[r*cos(i*PI/8),h,r*sin(i*PI/8)];
  for(let i=0;i<16;i++){
    k.face(pt(i,.884),pt(i+1,.884),pt(i+1,1.054),pt(i,1.054),net,nets);
    for(const h of [.893,.976,1.061])rod(k,pt(i,h),pt(i+1,h),.009,steel);
  }
  k.barrel(0,0,[[.88,.256,net],[.987,.264]],12);
  for(let i=0;i<7;i++){
    const [a,,b]=pt(i*2.667,1,i===6?0:.147);
    for(let j=0;j<8;j++){
      const fan=j=>[a+.1*cos(i+j*.296),1.001,b+.1*sin(i+j*.296)];
      k.face([a,1.018,b],fan(j),fan(j+1),null,j%2?0xd0a380:0xe0c6a0);
    }
  }
  k.place(0,0,0,0);
}
