import {wall,pane,title,metal} from './north-unhung-paper.js';
import {white,green,trim,dark,teal,sides} from './north-unhung-palette.js';
import {rotunda} from './north-unhung-round.js';
import {rod} from './north-moorings.js';

export function* porch(k,block,circle){
  for(const d of sides)yield* rotunda(k,35.5+d*13.724,10.33,d,circle);
  const x=285,y=-5.21,z=35.5;
  k.place(x,y,z,-90);
  k.box(0,1.743,0,9.351,5.748,11.617,green,wall);
  k.box(0,4.659,.216,11.797,.897,12.794,trim);
  k.box(0,5.097,.306,12.047,.139,13.441,teal,metal);
  for(const d of sides){
    k.box(4.304*d,2.219,5.904,.486,4.538,.461,white);
    k.box(2.976*d,1.928,5.861,1.439,2.669,.194,0xffffff,pane);
    k.box(.977*d,1.834,5.866,1.837,2.812,.146,teal);
    k.box(.977*d,2.064,5.948,1.528,2.177,.102,0xffffff,pane);
    k.box(.259*d,1.829,6.113,.072,.538,.068,0xe8b677);
    k.box(4.721*d,1.708,8.311,.331,3.812,.338,white);
    k.box(4.721*d,.471,8.311,.51,.944,.492,dark);
  }
  k.box(0,3.728,7.152,10.02,.308,3.366,teal);
  k.box(0,4.287,8.656,6.399,1.338,.223,white);
  k.front(0,4.286,8.775,6.257,1.248,0xffffff,title);
  yield;
  for(let i=0;i<6;i++){
    const h=.431-i*.115;
    k.box(0,h-.432,6.199+i*.552,8.422,.864,.57,i%2?0xc5bba9:0xc9bdac,wall);
  }
  for(const d of sides){
    for(const v of [6.492,8.212]){
      const h=.347-(v-6.492)*.23;
      k.box(3.831*d,h+.427,v,.064,.937,.051,white);
    }
    rod(k,[3.831*d,1.352,6.188],[3.831*d,.799,8.623],.042,teal);
    block(292.289,y-.71,z+3.831*d,2.497,.11,1.97);
    block(293.311,y-.711,z+4.721*d,.456,.498,4.51);
  }
  block(x,y-1,z,11.913,9.233,6.211);
  return (u,v)=>{
    if(u>=290.88&&u<=294.24&&Math.abs(v-z)<=4.211)
      return y+.431-.115*Math.max(0,Math.min(5,Math.floor((u-290.923)/.552)));
  };
}
