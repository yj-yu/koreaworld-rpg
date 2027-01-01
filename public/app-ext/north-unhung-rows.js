import {rod} from './north-moorings.js';
import {source} from './north-kimchaek-kit.js';
import {level,bed,pot,pipe,stake} from './north-unhung-pots.js';
import {marker} from './north-unhung-marker.js';
import {sapling} from './north-unhung-branches.js';

export const treeX=263.21,treeZ=39.031;
const spacing=2.833;
export const depth=spacing*6+3.281;
export const beds=[16.227,treeZ],soil=.674;
export function inBed(x,z){
  return (x>=257.991&&x<=264.689||x>=269.316&&x<=274.248)&&
    beds.some(v=>z>=v-1.658&&z<=v-1.658+depth);
}
function row(k,block,x,z,id,rand,summer){
  const y=level(x);
  for(let j=0;j<8;j++){
    const v=z+spacing*(j-.5);
    stake(k,x-.344,v,.937);
    if(j===7)break;
    k.place(x,y,v,0);
    pipe(k,[-.307,.938,0],[-.307,.826,spacing*.5]);
    pipe(k,[-.307,.826,spacing*.5],[-.307,.938,spacing]);
    const a=v+spacing*.5;
    const r=.323+rand()*.051,h=x===treeX&&j===0&&z===treeZ?soil:.612+.092*rand();
    const q=[];
    pot(k,x,a,h,r);
    k.box(-.306,.828,0,.051,.049,.053,0x51544b);
    rod(k,[-.299,.826,0],[-.241,.794,0],.012,0x2c312b);
    rod(k,[-.241,.803,0],[-.197,h-.031,.044],.009,0x2c312b);
    sapling(k,h,.729+rand()*.493,(j+id*2)%5<2,rand,q);
    if(q.length)summer.push([x,y,a,q]);
  }
  // Continuous lengths of pipe stop the walker. Keep the gap
  // between the two beds and all the long alleys open.
  block(x-.022,y,z+3*spacing,.808,spacing*7+.055,.978);
}
export function* rows(k,block){
  const rand=source(198163),summer=[];
  for(const z of beds){
    bed(k,257.991,z-1.658,depth,6.698);
    bed(k,269.316,z-1.658,depth,4.932);
    for(const [i,x] of [259.038,261.124,treeX,270.54,272.862].entries()){
      row(k,block,x,z,i,rand,summer);yield;
    }
  }
  marker(k,block);
  return summer;
}
