import {verge} from './north-chonsam-parcel.js';
import {rod} from './north-moorings.js';
import {wings} from './north-chonsam-wings.js';

const rust=0x733e2b,iron=0x463731,wood=0x83583c;

// Open roadside shelter, no assumed timetable or route.
export function* shelter(k,{ground,stop}){
  const u=-10.5,v=20.6,y=ground(u,v);
  k.place(u,y,v,180);
  for(const x of [-2.48,2.48]){
    const h=ground(u-x,v)-y;
    k.barrel(x,0,[[h-.15,.412,0x988974],[h+.047,.391,0xd7c4a9],[h+.095,.308]],8);
    k.box(x,h+.109,0,.271,.036,.239,iron);
    k.barrel(x,0,[[h+.122,.09,iron],[h+.217,.072,rust],[2.283,.061,iron],[2.356,.099]],8);
    for(const s of [-1,1]){
      k.box(x+s*.094,h+.136,.059*s,.03,.034,.03,0x928878);
      rod(k,[x,2.275,0],[x,2.405,.514*s],.021,iron);
    }
    k.box(x,2.34,0,.254,.038,.247,iron);
    k.box(x,.418,0,.126,.043,.471,iron);
    stop(u-x,v,.182,.182,2.42);
    yield;
  }
  k.box(0,.171,0,.098,.52,.104,rust);
  k.box(0,.405,0,.143,.064,.483,iron);
  for(const x of [-2.22,0,2.22]){
    for(const z of [-.139,.139])k.box(x,.493,z,.029,.012,.029,iron);
  }
  for(const z of [-.106,.106])k.box(0,.465,z,4.856,.054,.202,z>0?wood:0x946849);
  stop(u,v,4.856,.416,.56);
  yield* wings(k);
  verge(k,(x,z)=>ground(u-x,v-z)-y);
  k.place(0,0,0,0);
}
