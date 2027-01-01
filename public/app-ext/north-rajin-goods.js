// A display under the three fanlights, a wrapping counter, a scale
// and a low run of bins. Leave the aisle clear beside the threshold.
import {scene,bottle,glassware,scale,apples,lamp,tile} from './north-rajin-paint.js';
const oak=0xb57e4b,trim=0xebcd91,cocoa=0x653f2f,cream=0xffeed1;
const shell=0x4f877e,coal=0x293637,silver=0xbec7bf,pearl=0xece6d1;
const sides=[-1,1];

export function* rooms(k){
  const {box,face}=k;
  for(let i=0;i<12;i++){
    const x=i*4-24;
    for(const z of [-4.26,-.09])
      face([x,.097,z+4.17],[x+4,.097,z+4.17],[x+4,.097,z],[x,.097,z],0xffffff,tile);
    box(x+2,3.971,-4.176,3.98,.155,.083,i<6?oak:cream);
    if(i%3===0)yield;
    for(const z of [-1.918,2.17]){
      box(x+2,3.935,z,1.681,.124,.41,silver);
      for(const d of sides)box(x+2,3.852,z+d*.121,1.573,.066,.072,pearl,lamp);
    }
  }
  box(-11.118,3.783,-4.113,25.84,.144,.086,0x6b3932);
  box(-11.115,3.614,-4.109,25.87,.056,.091,trim);
}

function crate(k,x,z,y,fruit,goods){
  const {box,face}=k;
  box(x,y,z,1.065,.326,.721,oak);
  for(const d of sides){
    box(x,y+.191,z+d*.33,1.124,.113,.097,trim);
    box(x+d*.53,y+.183,z,.074,.127,.712,cocoa);
    box(x,y+.004,z+d*.356,.797,.064,.037,trim);
  }
  face([x-.512,y+.227,z+.3],[x+.512,y+.227,z+.3],
    [x+.512,y+.227,z-.3],[x-.512,y+.227,z-.3],goods,apples);
  // A few loose apples on the top layer.
  for(let i=0;i<4;i++){
    const u=x-.37+i*.226,v=z+.126*Math.cos(3.6*i);
    const h=y+.249+(i%2)*.038;
    k.barrel(u,v,[[h-.035,.052,fruit],[h+.025,.082,fruit],
      [h+.081,.045]],6);
    k.face([u,h+.082,v],[u+.074,h+.099,v-.042],
      [u+.055,h+.124,v+.061],null,0x708541);
  }
}

function balance(k,x,y,z){
  k.box(x,y+.024,z,.598,.077,.445,coal);
  k.box(x,y+.136,z,.428,.218,.298,shell);
  k.box(x,y+.291,z,.198,.308,.107,silver);
  k.box(x,y+.212,z+.111,.374,.363,.175,shell);
  k.front(x,y+.207,z+.204,.341,.341,pearl,scale);
  k.barrel(x,z-.06,[[y+.381,.08,coal],[y+.527,.053,silver],
    [y+.594,.217,silver],[y+.658,.328,cream],[y+.687,.341]],10);
  k.box(x+.454,y+.064,z,.139,.092,.101,coal);
  k.box(x+.454,y+.13,z,.092,.072,.076,trim);
}

export function* produce(k,block){
  const {box,front}=k;
  // Whitewashed cupboard with shallow shelves and enamel rails.
  for(let j=0;j<6;j++){
    const x=-21.49+j*3.732;
    box(x,.534,-3.691,3.72,.85,.889,shell);
    box(x,.991,-3.653,3.765,.077,1.037,oak);
    for(let i=0;i<4;i++){
      box(x-1.39+.933*i,.542,-3.221,.889,.754,.058,pearl);
      box(x-1.203+.933*i,.731,-3.184,.137,.032,.044,coal);
    }
    block(x,-3.69,3.75,.97,1.124);
    if(j===2){
      box(x,2.281,-4.079,5.157,2.071,.203,cocoa);
      front(x,2.281,-3.96,5.066,1.98,0xffffff,scene);
    }else{
      const w=j===1||j===3?2.215:3.445;
      for(const s of sides)box(x+s*w/2,1.964,-3.909,.067,2.032,.538,trim);
      for(let i=0;i<2;i++){
        const h=1.352+.767*i;
        front(x,h,-3.837,w,.751,0xf6f0de,(i+j)%3?glassware:bottle);
        box(x,h+.392,-3.887,w+.13,.064,.62,trim);
      }
    }
    yield;
  }
  const z=-.687;
  for(const [x,w]of [[-17.948,8.738],[-6.435,10.06]]){
    block(x,z,w,1.21,1.179);
    box(x,.544,z,w,.877,1.116,cocoa);
    box(x,.882,z,w+.049,.592,1.196,0x316565);
    box(x,1.161,z,w+.108,.067,1.254,trim);
    box(x,.286,z+.583,w+.051,.077,.103,trim);
    const n=9,d=w/n;
    for(let i=0;i<n;i++){
      const u=x+d*(i-(n-1)/2);
      box(u,.473,z+.59,d-.043,.276,.058,0xc58454);
      box(u,.472,z+.631,d*.66,.187,.031,0xd7ae7b);
      front(u,.881,z+.612,d-.062,.446,0xfff5df,i%3===0?glassware:bottle);
      box(u-d*.5,.863,z+.617,.037,.538,.082,pearl);
    }
    yield;
  }
  for(let i=0;i<5;i++){
    const x=-20.97+i*1.196;
    crate(k,x,z+.109,1.362,i%2?0xe7a03c:0xc1432f,i%2?0xffe559:0xffffff);
    yield;
  }
  balance(k,-4.658,1.205,z+.051);
  for(let i=0;i<3;i++){
    const u=-3.76+.055*i;
    box(u,1.253+.101*i,z,.627,.1,.465,0xf2d9aa);
    box(u,1.267+.101*i,z,.069,.09,.473,0x935739);
  }
  for(let i=0;i<13;i++){
    const x=-10.444+i*.236;
    const c=i%3===0?0xa15826:0x39564b;
    k.barrel(x,z,[[1.202,.077,c],[1.451,.071,c],
      [1.51,.036,c],[1.605,.027,trim],[1.649,.027]],6);
    front(x,1.347,z+.079,.098,.108,0xf2da8a);
    if(i===6)yield;
  }

  // Two low display cases in the windows. Their backs face the aisle.
  for(const [x,w]of [[-18.75,8.891],[-9.455,6.712]]){
    box(x,.496,3.652,w,.78,1.202,shell);
    box(x,.897,3.652,w+.093,.078,1.272,trim);
    block(x,3.65,w,1.24,1.327);
    for(let j=-1;j<=1;j++){
      const u=x+w*.312*j;
      box(u,1.285,3.642,w*.294,.664,.756,oak);
      front(u,1.288,4.041,w*.275,.535,0xffffff,j?glassware:bottle);
      box(u,1.591,3.622,w*.301,.062,.869,pearl);
    }
    yield;
  }
}
