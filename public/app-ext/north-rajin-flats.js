// w1159667045. The apartment end behind the shop is narrower than
// the seven long bays along the lane. Roof and hidden return estimated.
import {mason} from './north-rajin-masonry.js';
import {flat,sill,storey,landings} from './north-rajin-form.js';

const sun=0xf2bc97,pale=0xffedcc,lime=0xffffe8,grey=0x92857b;
const slate=0x3b6472,teal=0x45776d,iron=0x455e5a;
const sides=[-1,1];

export function flats(args,base){
  const {block,face,rail,pane,hit}=mason(flat,args);
  const bottom=Math.min(-3.67,base-flat.y-.24);
  block(0,bottom,0,15.481,22.47-bottom,46.68,sun);
  block(0,bottom-.011,0,15.598,2.687-bottom,46.742,grey);
  for(const h of [8.1,14.14,20.18])block(0,h,.033,15.61,1.613,46.833,pale);

  // Shadowed recesses and pairs of pale balconies at the short end.
  // The partitions rise through the slabs. One return per bay avoids
  // seams and internal caps at each storey.
  block(0,bottom,23.948,7.345,sill-.642-bottom,1.586,grey);
  block(0,sill-.493,24.091,.273,6*storey+2.887,1.532,pale);
  for(const s of sides)block(s*3.576,sill-.581,24.091,.252,6*storey+2.921,1.532,pale);
  for(let j=0;j<7;j++){
    const h=sill+j*storey;
    for(const s of sides){
      pane(s*4.36,h+.174,-23.598,1.522,1.434,slate,-1);
      pane(s*5.69,h+.157,23.61,1.424,1.44,j%3?0x496673:0x58696b);
      pane(s*1.78,h-.271,23.596,2.793,2.012,j%2?slate:iron);
      rail(s*1.781,h+.025,24.722,3.689,.889,.186,j%2?pale:lime);
    }
    pane(0,h-.461,-23.613,1.871,1.637,iron,-1);
    rail(0,h-.673,24.047,7.304,.209,1.619,pale);
  }
  for(const [s,v,level]of landings){
    const y=level-flat.y;
    block(s*8.118,bottom,v,1.066,y+2.339-bottom,3.57,grey);
    block(s*8.749,y,v,.174,2.21,2.442,iron,true);
    block(s*8.946,y+2.273,v,2.715,.227,4.116,pale);
    hit(s*8.18,v,1.293,3.57,y+2.511);
    hit(s*9.541,v,1.506,4.116,y+2.51,y+2.262);
  }
  for(const sign of sides){
    for(let i=-3;i<=3;i++){
      const v=i*6.37;
      const projecting=(i===-3||i===0||i===3);
      if(i===3){
        block(sign*8.231,bottom,v,1.388,sill-.576-bottom,5.13,grey);
        hit(sign*8.231,v,1.388,5.13,22.387);
      }
      if(projecting)for(const s of sides)
        block(sign*8.278,sill-.592,v+2.491*s,1.452,6*storey+2.916,.227,pale);
      for(let j=0;j<7;j++){
        const y=sill+j*storey;
        if(projecting){
          rail(sign*8.234,y-.593,v,5.121,.265,1.448,pale,sign);
          rail(sign*8.844,y-.409,v,5.07,.997,.214,j%2?sun:pale,sign);
        }
        for(const s of sides){
          const z=v+s*1.376;
          const key=(i+3)*7+j+(s+1)*3+(sign+1);
          const x=sign*7.937;
          // Outward normal along the width of the mapped block.
          pane(x,y,z,1.793,1.466,key%3?slate:iron,0,-sign);
        }
      }
    }
  }

  // Hipped green roof, white ridges and paired flues.
  block(0,22.364,0,16.317,.284,47.05,pale);
  const ridge=25.232;
  for(const d of sides){
    const a=[8.092*d,22.611,-23.45*d],b=[8.092*d,22.611,23.45*d];
    const e=[0,ridge,16*d],f=[0,ridge,-16*d];
    face([a,f,e,b],teal);
    face([b,e,[-8.092*d,22.611,23.45*d]],0x468878);
    for(const s of sides){
      const l=[s*8.087,22.66,23.45*d],r=[s*7.712,22.66,23.45*d];
      const n=[s*.126,ridge+.05,16*d],m=[-s*.126,ridge+.05,16*d];
      face(s===d?[l,n,m,r]:[r,m,n,l],pale,true);
      block(s*4.716,23.55,12.815*d,.791,2.741,.97,pale);
      block(s*4.716,26.101,12.815*d,.997,.241,1.246,iron,true);
    }
  }
  block(0,ridge-.056,0,.361,.169,32.34,pale);
  hit(0,0,15.48,46.71,ridge);
  hit(0,24,7.36,1.53,22.44);
}
