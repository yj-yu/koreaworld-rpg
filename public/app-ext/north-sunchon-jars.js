// Brown glazed jars on a footing below the window. Make the lip and
// lid separate profiles so a narrow band of shade shows under the knob.
import {rough,wood} from './north-sunchon-ink.js';

const sites=[
  [12.228,-39.028,.91],[27.533,-23.491,.83],
  [44.121,-38.897,.87],[26.661,-55.33,.722],
  [-24.798,-64.551,.97],[-34.333,-24.444,.913],
];
const clay=[0x653e29,0x5b3830,0x563930,0x755139];
function jar(k,u,r,t){
  k.barrel(u,0,[[0,.181*r,t],[.186*r,.239*r,t],[.433*r,.284*r,t],
    [.583*r,.237*r,t],[.644*r,.191*r,0x392824],
    [.673*r,.203*r,0x8a5e44],[.698*r,.252*r,t],
    [.753*r,.217*r,t],[.768*r,.098*r,t]],9);
}
export function* crockery(k,land,place){
  for(const [i,[x,z,size]]of sites.entries()){
    const y=land(x,z);
    place(x,z,0,y+.112,1.847,.662,.731);
    k.box(0,-.164,0,1.866,.331,.682,0x918775,rough);
    jar(k,-.607,size*.752,clay[i%4]);
    jar(k,0,size,clay[(i+1)%4]);
    jar(k,.624,size*.938,clay[(i+3)%4]);
    k.box(0,.792*size,0,.233,.052,.065,0x865d40,wood);
    yield;
  }
}
