import {rod} from './north-moorings.js';
import {sides} from './north-unhung-palette.js';

const blue=0x225ece,navy=0x162842,cream=0xffe590,black=0x252429;
export const valve=[.125,.022,-.264];
export const grip=[-.216,.009,.171];
export const nozzle=[0,-.123,.383];
export function pump(k){
  k.barrel(0,-.27,[[-.028,.137,navy],[.023,.142,blue],
    [.092,.138,blue],[.346,.139,blue],[.391,.136,0x1c4cab],
    [.418,.103,navy],[.419,.079,cream],[.46,.079,cream],
    [.463,.049,0xe5d79e],[.546,.038]],12);
  for(const d of sides){
    const points=[[d*.069,.346,-.372],[d*.116,.427,-.126],
      [d*.143,.459,.009],[d*.139,.409,.109],[d*.143,.289,.138],
      [d*.187,.123,.035],[d*.13,.039,-.237]];
    for(let i=1;i<points.length;i++)rod(k,points[i-1],points[i],.016,navy);
    k.box(d*.144,.323,.143,.036,.027,.022,0xb7ac8f);
  }
  k.box(0,.55,-.269,.173,.039,.044,black);
  k.box(...valve,.041,.05,.052,black);
  rod(k,[-.15,-.022,-.22],[-.212,-.022,-.071],.016,navy);
  rod(k,[-.212,-.022,-.071],grip,.014,black);
  rod(k,grip,[-.216,.021,.238],.021,black);
}
export function wand(k,add){
  add('wand');
  rod(k,[0,.037,-.098],[0,-.041,.093],.021,black);
  rod(k,[0,-.04,.067],[-.014,-.059,.117],.013,cream);
  rod(k,[-.012,-.052,.096],nozzle,.009,0xb7b4ab);
  k.box(0,-.123,.383,.035,.036,.043,0xeea949);
  k.box(0,-.14,.392,.028,.032,.032,black);
  for(let i=0;i<8;i++){
    add('hose'+i);rod(k,[0,0,-.026],[0,0,1.026],.011,black);
  }
  for(let i=0;i<12;i++){
    add('drop'+i);
    k.box(0,0,0,.0077,.023,.008,0xc0e5f2);
  }
}
