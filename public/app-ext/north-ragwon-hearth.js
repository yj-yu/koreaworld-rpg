import {rod} from './north-moorings.js';
import {floor,wood,pebble,view,glow,rose} from './north-ragwon-paint.js';

const ivory=0xf4f2e8,warm=0xc89973,elm=0x935c39,iron=0x545458;
const sides=[-1,1];
function range(k){
  k.box(2.52,.414,-3.615,3.141,.776,.714,0xc8d0cb);
  k.box(2.52,.846,-3.615,3.29,.126,.804,ivory,pebble);
  for(let j=0;j<4;j++){
    const x=1.365+j*.767;
    k.box(x,.462,-3.231,.721,.66,.048,j<2?0x668791:0x709097);
    k.box(x,.692,-3.17,.247,.033,.081,ivory);
  }
  for(const x of [1.464,2.274]){
    k.barrel(x,-3.601,[[.901,.316,iron],[.93,.307,0x252831],[.946,.247]],13);
    k.barrel(x,-3.601,[[.946,.242,0x929893],[.987,.239,0xb4bebb],[1.03,.083,iron],[1.094,.04]],12);
    k.box(x,1.098,-3.601,.153,.029,.065,iron);
  }
  k.box(1.183,2.005,-3.898,1.408,1.231,.311,ivory);
  k.box(1.183,1.377,-3.887,1.44,.112,.381,0xa3a196);
  k.box(1.185,1.51,-3.71,1.296,.156,.086,0xdde1da);
  for(const x of [.934,1.331])k.barrel(x,-3.605,[[.913,.017,0x8d8980],[1.34,.017]],6);
  k.box(1.183,1.49,-3.65,.108,.078,.061,0x59929a);
  k.box(3.447,.899,-3.612,.708,.033,.503,0x93a3a7);
  k.box(3.447,.917,-3.612,.587,.029,.391,0x627980);
  k.box(3.45,1.065,-3.875,.047,.335,.048,iron);
  k.box(3.45,1.217,-3.743,.054,.057,.253,0x9cabae);
  k.box(3.45,1.189,-3.631,.047,.087,.055,iron);
}

function crockery(k,u,h,v){
  for(let i=0;i<3;i++){
    const x=u+.32*(i-1),t=i%2?0x6b97a6:ivory;
    k.barrel(x,v,[[h,.06,t],[h+.055,.106,t],[h+.088,.101,0x9daba7],[h+.089,.09,0x987f61],
      [h+.047,.078]],9);
  }
}

function table(k){
  const x=-2.42,z=-.541;
  k.box(x,.028,z,3.233,.029,2.411,0x924e4a);
  k.box(x,.052,z,3.146,.023,2.318,0xfae7c7,floor);
  k.box(x,.064,z,3.06,.014,2.217,0x876653);
  k.box(x,.078,z,2.935,.017,2.084,0x93635d);
  k.box(x,.417,z,1.442,.077,.896,elm,wood);
  for(const s of sides){
    for(const t of sides)k.box(x+s*.55,.217,z+t*.296,.117,.352,.107,elm);
    const v=z+s*.704;
    k.box(x,.126,v,.851,.061,.396,s===1?0x839997:0xbba177,pebble);
  }
  crockery(k,x-.108,.461,z+.058);
  k.barrel(x+.462,z-.085,[[.461,.089,ivory],[.57,.129,0xb8c5b9],
    [.68,.081,ivory],[.704,.052,elm],[.746,.028]],10);
  rod(k,[x+.389,.527,z],[x+.296,.661,z+.035],.031,ivory);
}

// A low table, two lidded pots and the cream basin take their cues
// from the kitchen pictures. The arrangement is for this open room.
export function inside(k,block){
  range(k);block(2.52,0,-3.615,3.32,.831,1.25);
  table(k);block(-2.42,0,-.541,1.546,.932,.492);
  k.box(-3.17,.55,-3.558,2.894,1.051,.784,elm,wood);
  for(const x of [-4.22,-3.52,-2.82,-2.12]){
    k.box(x,.54,-3.147,.667,.934,.043,warm,wood);
    k.box(x,.771,-3.088,.133,.05,.083,0x59443b);
  }
  k.box(-3.17,1.112,-3.559,3.014,.092,.885,0x925538);
  crockery(k,-2.472,1.159,-3.596);
  block(-3.17,0,-3.54,3.03,.956,1.22);
  for(const s of sides){
    const x=s*4.75;
    k.box(x,1.618,0,.183,1.555,2.434,ivory);
    for(const t of sides){
      const z=t*1.026;
      k.box(x-s*.107,1.558,z,.156,2.28,.55,0x78958c,wood);
    }
    const u=x-s*.106;
    k.face([u,.923,.73],[u,.923,-.73],[u,2.29,-.73],[u,2.29,.73],ivory,view);
    k.box(x,2.702,0,.24,.131,2.83,ivory);
    block(x,.21,0,.395,2.82,2.5);
  }
  // A slatted shoe shelf at the edge of the inner mat.
  k.box(1.908,.27,3.705,1.28,.49,.391,0x85593f);
  k.box(1.908,.52,3.705,1.38,.077,.465,warm,wood);
  for(let j=0;j<6;j++)k.box(1.407+j*.199,.31,3.489,.124,.372,.053,0xc29670);
  block(1.907,0,3.706,1.406,.487,.617);
  k.barrel(2.24,3.728,[[.561,.116,0x877655],[.768,.17,0x739485],[.795,.156,0x644130],[.78,.142]],9);
  for(let j=0;j<5;j++){
    const x=2.109+.066*j,h=1.07+.115*Math.sin(j*2.31);
    rod(k,[2.24,.78,3.728],[x,h,3.731],.012,0x3f6735);
    k.front(x,h,3.755,.141,.139,j%2?0xfaac90:ivory,rose);
  }
  k.face([-.62,2.903,.315],[.62,2.903,.315],[.62,2.903,-.315],[-.62,2.903,-.315],ivory,glow);
}
