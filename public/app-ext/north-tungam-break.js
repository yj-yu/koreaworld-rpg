// A low sorting bench fits the narrow strip behind the footpath.
// The feet have different lengths on the approach to the field.
import {rod} from './north-moorings.js';
import {slats} from './north-tungam-paint.js';
import {basket,leafLoad} from './north-tungam-wicker.js';

const u=2.516,v=-5.937;
const wood=0x654929,slate=0x2f4544;
const side=[-1,1],ivory=0xfff6d4;
export function bench(k,read,block){
  const h=read(u,v);
  k.place(u,h,v,0);
  for(const s of side){
    for(const d of side){
      const z=.169*d,x=.93*s,y=read(u+x,v+z)-h-.045;
      k.box(x,(.363+y)/2,z,.072,.363-y,.071,wood);
    }
    k.box(0,.126,s*.156,1.886,.056,.056,0x886639);
    k.box(.931*s,.338,0,.164,.071,.462,0x5d4128);
    k.box(0,.395,.127*s,2.245,.064,.242,0xac7943,slats);
    for(const t of side)k.box(.936*t,.428,.169*s,.017,.005,.017,slate);
  }
  rod(k,[-.934,.106,.134],[-.458,.357,.134],.031,0x916342);
  rod(k,[.934,.106,.134],[.458,.357,.134],.031,0x916342);
  for(const x of [-.885,-.453]){
    k.place(u+x,h+.777,v,0);
    basket(k,16,true);
    for(const d of side){
      rod(k,[.166*d,-.018,0],[.11*d,.176,.023],.012,wood);
      rod(k,[.11*d,.176,.023],[0,.221,.024],.012,wood);
    }
  }
  k.place(0,0,0,0);
  block(u,h,v,2.248,.508,1.036);
}

function cup(k,x,z){
  const rim=0x287787;
  k.barrel(x,z,[[0,.037,slate],[.006,.042,ivory],[.08,.05,rim],
    [.086,.053,rim],[.092,.049,ivory],[.081,.043,0x865628],[.065,.042]],12);
  for(const d of [0,.048])rod(k,[x+.033,.015+d,z],[x+.077,.018+d,z],.007,ivory);
  rod(k,[x+.077,.018,z],[x+.077,.066,z],.007,ivory);
}
export function* teaBreak(k,read){
  const h=read(u,v);
  k.place(u-.885,h+.777,v,0);
  leafLoad(k,74);
  yield;
  k.place(u,h+.427,v,0);
  k.barrel(.37,-.058,[[0,.061,slate],[.021,.083,0x156761],[.103,.083,ivory],
    [.133,.082,0x217c6d],[.282,.082,ivory],[.338,.061,0xddd6ba],
    [.363,.048,slate],[.389,.052,ivory],[.401,.044]],16);
  for(const h of [.081,.287])rod(k,[.43,h,-.056],[.501,h,-.056],.012,ivory);
  rod(k,[.501,.081,-.056],[.501,.287,-.056],.016,ivory);
  cup(k,.643,.074);cup(k,.828,-.045);
  k.place(0,0,0,0);
}
