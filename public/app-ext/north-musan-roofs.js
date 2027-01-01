import {tiles,ribs,glass,nameplate,county} from './north-musan-print.js';

const red=0x96383c,stone=0xf6e9da,slate=0x4b5461,steel=0x8c8d91;
const tint=0x4b6884;
function cooling(k,x,z){
  k.box(x,10.43,z,1.46,.73,.76,0xc3bdad);
  k.box(x,10.82,z,1.53,.076,.82,0xa4a29c);
  k.box(x,10.42,z+.38,1.31,.582,.055,slate);
  for(let i=0;i<4;i++)k.front(x,10.21+i*.136,z+.425,1.27,.032,0x89959d);
}

export function* wings(k){
  // Roofline and the recessed loggia above the theatre.
  k.box(-.68,7.188,-12.53,71.48,5.741,11.82,0x905151);
  k.box(-13.8,7.196,-3.59,45.04,5.62,6.7,0xd2c4b7);
  k.box(30.5,7.23,-3.285,8.93,5.61,6.9,red,ribs);
  k.box(18.24,6.931,-4.7,19.31,3.38,3.99,slate,tiles);
  for(let i=0;i<4;i++){
    const x=11.48+i*4.27;
    k.box(x,6.04,-2.683,1.6,2.15,.122,0x253447);
    k.front(x,6.144,-2.603,1.43,1.82,0x72869a,glass);
    k.box(x,6.05,-2.558,.077,1.92,.114,0x374357);
    k.box(8.92+i*5.56,6.96,-.98,.47,4.06,.59,slate,tiles);
  }
  k.box(21.11,4.944,-1.401,27.97,.77,3.51,stone,tiles);
  k.box(21.09,4.575,.41,27.93,.124,.228,0xb3937c);
  k.box(21.32,9.277,-2.99,27.37,1.73,6.786,red,ribs);
  k.box(21.24,8.43,-.597,27.57,.085,2.06,0xd9cfc8);
  for(let i=0;i<3;i++){
    const x=28.349+i*2.331;
    k.box(x,6.96,.332,1.84,2.96,.242,0x47393a);
    k.front(x,6.96,.463,1.78,2.88,0xffffff,[4+57*i,169,49,81]);
  }
  // Pale corner, red fins and the projecting glass display window.
  k.box(-15.3,4.114,.056,17.46,1.65,.72,stone,tiles);
  k.box(-15.508,3.411,.43,17.71,.26,.142,0x93564b);
  k.box(-16.86,7.696,.107,14.15,5.72,.749,stone,tiles);
  k.box(-8.59,6.625,.043,3.08,3.67,.536,0xbcd8e3,glass);
  k.box(-8.59,9.504,.23,3.09,1.985,.488,stone,tiles);
  k.box(-8.59,7.481,.34,3,.061,.078,slate);
  k.box(-8.61,6.704,.34,.078,3.59,.086,slate);
  for(let i=0;i<16;i++){
    const x=-21.22+i*.603;
    k.box(x,8.046,.667,.585,4.884,.475,0x7d3033);
    k.box(x,8.046,.944,.34,4.92,.396,0xb34c45,ribs);
  }
  // Keep the name above the shadow of the theatre canopy, as in
  // the winter photographs of the front court.
  k.box(-16.704,9.03,1.113,3.79,1.124,.207,0x692e37);
  k.front(-16.704,9.053,1.226,3.75,1.08,0xffffff,county);
  k.box(-16.704,7.748,1.134,6.57,1.35,.216,0x592638);
  k.front(-16.704,7.79,1.257,6.5,1.313,0xffffff,nameplate);
  k.box(-30.465,6.298,2.548,11.83,6.384,5.12,0x3b556e);
  k.box(-30.5,10.04,2.539,12.58,1.29,6.695,red,ribs);
  k.box(-30.5,9.455,2.62,12.72,.122,6.683,0x66454b);
  k.box(-30.457,3.331,2.618,11.473,.455,5.021,0xe3dbce);
  yield;
  // Flashing follows both side parapets and the taller fly loft.
  k.box(-.75,10.044,-23.22,71.12,.234,45.329,0x8a9197);
  for(const x of [-36.29,34.82]){
    k.box(x,10.384,-23.16,.45,.791,45.69,red);
    k.box(x,10.796,-23.18,.623,.134,45.864,steel);
  }
  for(const z of [-45.861,-.667]){
    k.box(-.748,10.281,z,71.39,.57,.31,red);
    k.box(-.748,10.563,z,71.46,.112,.475,steel);
  }
  // Clerestory, exhaust stacks and condenser racks.
  k.box(-12.23,11.19,-31.427,38.535,2.14,13.2,0xb3aba8);
  k.box(-12.23,11.16,-24.683,38.515,1.46,.382,tint,glass);
  for(let i=0;i<=19;i++)k.box(-31.39+i*2.015,11.196,-24.471,.115,1.66,.121,steel);
  k.box(-12.23,12.102,-31.47,39.76,.386,14.19,red);
  k.box(24.118,11.108,-28.233,17.72,1.946,26.47,slate,tiles);
  k.box(24.11,12.1,-28.23,18.24,.532,27.12,0x858783);
  k.box(-9.5,10.37,-15.193,27,.372,.46,0x999d9a);
  for(let j=0;j<2;j++){
    for(let i=0;i<7;i++)cooling(k,-22+j*31.5+i*3.46,-13.4+j*5.41);
    yield;
  }
  for(let side=0;side<2;side++){
    const right=side===0;
    k.place(right?35.135:-36.538,0,-22.831,right?-90:90);
    k.box(0,4.981,0,45.795,10.192,.278,red,ribs);
    k.box(0,2.48,.125,45.64,5.06,.405,stone,tiles);
    for(let i=0;i<7;i++){
      const x=-17.45+5.62*i;
      k.box(x,6.677,.176,.987,1.552,.204,0x52292b);
      k.front(x,6.7,.3,.746,1.42,tint,glass);
      k.box(x,3.113,.345,1.512,2.286,.134,slate);
      k.front(x,3.113,.424,1.36,2.112,0xa6bed1,glass);
      k.box(x,3.115,.451,.056,2.11,.084,slate);
      k.box(x,2.001,.421,1.76,.133,.49,0xa29a91);
    }
    yield;
  }
  k.place(-.75,0,-46.537,180);
  for(let i=0;i<9;i++){
    const x=-31+i*7.81;
    k.box(x,6.92,0,4.718,2.132,.437,slate);
    k.front(x,6.95,.226,4.506,1.922,0xb1c5cf,glass);
    k.box(x,1.724,0,3.81,3.66,.517,0x837975,ribs);
    k.box(x,3.64,.32,4.573,.167,1.15,0xbdb5a6);
  }
  k.place(0,0,0,0);
}
