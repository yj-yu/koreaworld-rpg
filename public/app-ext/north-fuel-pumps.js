import {base} from './north-fuel-masts.js';
import {dial} from './north-fuel-dials.js';
import {petrol,diesel} from './north-fuel-signs.js';
import {hoses} from './north-fuel-hose.js';
const silver=0xcccac0,dark=0x303639,white=0xfffbee;
function panel(k,sign,c){
  k.front(-.298,1.46,.318,.181,.588,white,sign);
  k.box(.086,1.517,.323,.537,.301,.029,silver);
  k.front(.086,1.518,.342,.492,.251,white,dial);
  k.box(.255,1.246,.326,.196,.092,.057,dark);
  k.box(.254,1.246,.362,.128,.061,.03,0xc09649);
  k.box(-.041,1.24,.332,.219,.112,.064,c);
  for(const s of [-1,1]){
    k.box(s*.381,.597,.286,.028,.684,.018,silver);
    k.box(s*.27,.905,.287,.086,.023,.023,0xf2dcac);
  }
  for(let i=0;i<9;i++)k.front(-.021,.262+.041*i,.288,.461,.014,0x3f4542);
}
export function* dispensers(k,{row,col,arch,tiled},block){
  for(const s of [-1,1]){
    for(const q of [-1,1]){
      if(tiled&&q<0)continue;
      const x=col*.423*q,z=s*row;
      const type=(tiled?s:q)>0,c=type?0xbc3f32:arch?0x348169:0x326089;
      const set=a=>k.place(x,base,z,a);
      set(0);
      k.box(0,.072,0,1.028,.144,.677,0x494d4a);
      k.box(0,.563,0,.892,.912,.568,c);
      k.box(0,1.025,0,.94,.139,.623,silver);
      k.box(0,1.445,0,.903,.723,.61,dark);
      k.box(0,1.812,0,.984,.071,.675,white);
      k.box(0,1.876,0,.917,.067,.633,c);
      for(const a of [0,180]){
        set(a);panel(k,type?petrol:diesel,c);yield;
      }
      yield* hoses(k);
      block(x,z,.946,.695,base+1.912);
    }
  }
  k.place(0,0,0,0);
}
