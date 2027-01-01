import {rod} from './north-moorings.js';
import {load} from './north-hamhung-cabbage.js';
import {wheel} from './north-hamhung-spokes.js';

const steel=0x51534b,wood=0x927052,cord=0xc0ab79;
export const grips=[[.944,.55,.262],[-.388,.775,.194]];

// The double drawbar extends past the front gate. There is no
// matching handle at the back. The second porter braces the load.
export function* cart(k,add){
  add('bed');
  rod(k,[0,0,-.457],[0,0,.457],.018,steel);
  for(let i=-4;i<=4;i++)k.box(i*.13,.045,0,.123,.031,.762,i%2?wood:0x7a5c43);
  for(const s of [-1,1]){
    const v=.366*s;
    k.box(0,.025,v,1.197,.051,.045,steel);
    k.box(0,.14,v,1.198,.048,.031,0x644d35);
    k.box(0,.242,v,1.2,.032,.033,steel);
    for(const u of [-.582,.582]){
      k.box(u,.168,v,.039,.401,.053,steel);
      k.box(u,.268,v+s*.026,.052,.021,.012,0x98866b);
      k.box(u,.124,v,.044,.028,.076,cord);
    }
    k.box(.553,.161,s*.235,.05,.26,.033,steel);
    const end=[.996,.57,s*.253];
    rod(k,[.072,.192,v],end,.015,steel);
    rod(k,[.449,.043,v],end,.014,steel);
    rod(k,[.117,.194,v],[.45,.046,v],.013,steel);
    rod(k,[.849,.51,s*.277],end,.022,0x3e3935);
    yield;
  }
  for(const s of [-1,1])k.box(s*.568,.223,0,.046,.062,.749,wood);
  yield* load(k);
  for(const e of [-1,1]){
    for(const s of [-1,1]){
      const p=[.314*e,.05,s*.389],q=[.314*e,.637,s*.39];
      rod(k,p,q,.007,cord);
      rod(k,q,[.308*e,.813,s*.237],.007,cord);
      rod(k,[.369*e,.034,s*.32],p,.011,cord);
      rod(k,p,[.361*e,.109,s*.39],.006,cord);
      rod(k,[.361*e,.109,s*.39],[.394*e,-.051,s*.362],.006,cord);
    }
    rod(k,[.308*e,.813,-.237],[.308*e,.813,.237],.007,cord);
    yield;
  }
  for(const s of [-1,1]){
    add('wheel'+s);
    yield* wheel(k,s);
  }
}
