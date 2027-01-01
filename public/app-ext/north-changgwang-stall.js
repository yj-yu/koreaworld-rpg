import {rod} from './north-moorings.js';
import {snack,notice,glint,granite,slats} from './north-changgwang-art.js';

const white=0xeee9dc,steel=0x78928a,green=0x166e5e;
export const counter=[-4.179,-1.326],table=[-3.034,1.537];

function icebox(k,x,z){
  k.box(x,1.104,z,.457,.313,.391,0xd1dacf);
  k.front(x,1.135,z+.203,.354,.155,0xe3d7bb,slats);
  k.barrel(x,z,[[1.247,.128,steel],[1.334,.129,steel],[1.474,.158,white],
    [1.49,.148,0x72a6a3],[1.526,.093]],10);
  k.box(x,1.55,z,.12,.048,.047,green);
  rod(k,[x,1.547,z],[x+.203,1.628,z],.016,steel);
  k.box(x+.211,1.631,z,.07,.037,.036,dark);
}
const dark=0x46524e;
export function* stall(k,floor,block){
  const [x,z]=counter,y=floor(x,z);
  k.place(x,y,z,0);
  k.box(0,.023,0,2.671,.179,1.686,steel,granite);
  k.box(0,1.226,-.762,2.607,2.319,.084,white);
  k.front(0,1.53,-.707,2.151,.978,0x637166,glint);
  for(const d of [-1,1]){
    k.box(1.263*d,1.204,0,.079,2.29,1.503,white);
    k.box(1.233*d,1.531,.68,.087,1.156,.074,steel);
    k.box(1.264*d,.551,0,.126,.895,1.567,white);
    k.box(1.271*d,.954,0,.133,.081,1.704,steel);
    for(let j=0;j<6;j++){
      const z=-.598+.239*j;
      k.box(1.31*d,.446,z,.022,.746,.037,0xdad9cc);
    }
  }
  k.box(0,.501,.628,2.511,.844,.209,white,granite);
  k.box(0,.929,.632,2.643,.092,.497,steel);
  k.box(0,.967,.654,2.598,.035,.501,white);
  for(let j=0;j<12;j++)k.front(.201*(j-5.5),.5,.744,.008,.741,steel);
  k.box(0,2.317,0,2.791,.16,1.893,0xc6cdca);
  for(let i=-5;i<6;i++)k.box(i*.241,2.406,0,.061,.041,1.791,0xe3e3dc);
  k.box(0,2.171,.818,2.787,.229,.193,white);
  k.front(0,2.16,.928,.995,.196,0xffffff,snack);
  k.front(.813,1.71,.751,.414,.536,0xffffff,notice);
  icebox(k,-.829,.652);
  for(let i=0;i<6;i++)k.barrel(.854,.661,[
    [.978+i*.018,.058,0x448f6c],[1.043+i*.018,.11,white],[1.054+i*.018,.107]],12);
  block(x,y,z,2.687,1.729,2.441);
  yield;
  const [u,v]=table,h=floor(u,v);
  k.place(u,h,v,0);
  k.box(0,.742,0,1.597,.025,.861,green);
  k.box(0,.776,0,1.578,.043,.853,white);
  for(const s of [-1,1]){
    for(const t of [-1,1])k.box(.719*s,.351,.378*t,.043,.772,.051,green);
    k.box(.718*s,.334,0,.041,.046,.762,green);
    k.box(.411*s,.457,.774,.696,.059,.381,green);
    for(const t of [-1,1]){
      const a=s*.411+t*.254;
      k.box(a,.214,.774,.041,.445,.05,green);
      k.box(a,.064,.774,.042,.063,.429,green);
    }
  }
  k.box(-.27,.873,-.205,.232,.149,.145,0xb3bd9f);
  k.box(-.268,.953,-.205,.145,.04,.048,white);
  block(u,h,v,1.61,.891,.824);
  block(u,h,v+.771,1.508,.449,.507);
  k.place(0,0,0,0);
}
