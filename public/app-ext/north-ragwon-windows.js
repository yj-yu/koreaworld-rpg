import {view,pair,door,rail,wood} from './north-ragwon-paint.js';
import {rod} from './north-moorings.js';

export const ivory=0xfffbf0;
const sill=0xe8e3d9,trim=0xe2ded4,black=0x46464a;

// A deep reveal around the panes next to the path. Simplify the same
// surround to two faces on the distant plots behind the first row.
export function window(k,x,y,z,w,h,rich,curtains=false){
  const glass=curtains?pair:view;
  if(rich){
    k.box(x,y,z+.077,w+.262,h+.239,.216,trim);
    k.front(x,y,z+.192,w+.093,h+.092,black);
    k.box(x,y-h*.5-.095,z+.129,w+.39,.122,.357,ivory);
    k.front(x,y,z+.202,w,h,ivory,glass,.927);
  }else{
    k.front(x,y,z+.086,w+.23,h+.199,ivory);
    k.front(x,y,z+.094,w,h,ivory,glass);
  }
}

export function entrance(k,x,y,z,rich){
  if(rich){
    k.box(x,y+1.144,z+.071,1.592,2.301,.142,ivory);
    k.box(x,y+2.323,z+.29,1.947,.127,.652,trim);
  }
  k.front(x,y+1.089,z+(rich?.153:.066),1.39,2.174,0xfff7ea,door,.819);
}

// Each pair of white columns shares a sill. Solid braces close the
// nearest balustrades. Further up the slope a cutout carries the pattern.
export function veranda(k,w,z,trimColor,rich){
  const half=w*.5-.6,h=3.236,edge=z+1.39;
  k.box(0,h-.108,z+.832,w-.264,.25,1.851,ivory);
  k.box(0,h+.031,edge+.322,w-.221,.131,.159,sill);
  for(const s of [-1,1]){
    const x=half*s;
    k.box(x,h,edge,.36,h*2,.357,ivory);
    if(rich){
      for(const base of [0,h]){
        k.box(x,base+1.196,edge,.413,2.293,.419,sill);
        k.box(x,base+2.663,edge,.43,.316,.44,ivory);
        k.box(x,base+.283,edge,.49,.55,.451,ivory);
        k.box(x,base+.59,edge,.565,.092,.505,trimColor);
      }
      k.box(x,h+2.868,edge,.596,.119,.588,ivory);
      k.box(x,h+.59,z+.644,.113,1.059,1.279,sill);
    }
    const a=edge-.067;
    if(!rich)for(let i=0;i<2;i++){
      const u=s*(half+.029),b=a-i*.62;
      k.face([u,h+.175,b],[u,h+.175,b-.62],[u,h+1.073,b-.62],[u,h+1.073,b],ivory,rail);
    }
  }
  k.box(0,h+1.1,edge,w-.33,.131,.153,rich?0x703e34:trimColor);
  if(!rich){
    for(let i=-1;i<=1;i++)k.front(i*half*2/3,h+.625,edge,half*2/3,.973,ivory,rail);
    return;
  }
  k.box(0,h+.214,edge,w-.442,.097,.136,ivory);
  for(let i=0;i<6;i++){
    const a=-half+2*half*i/6,b=a+2*half/6;
    if(i)k.box(a,h+.66,edge,.12,.94,.14,ivory);
    for(const s of [-1,1]){
      const v=edge+s*.038;
      rod(k,[a,h+.66+s*.41,v],[b,h+.66-s*.41,v],.05,ivory);
    }
  }
}

export function trellis(k,x,z,oak){
  k.box(x,2.591,z+.594,4.25,.152,1.316,oak,wood);
  for(const s of [-1,1]){
    k.box(x+1.817*s,1.244,z+1.014,.16,2.583,.147,oak,wood);
    rod(k,[x+1.817*s,1.889,z+1.014],[x+1.15*s,2.51,z+1.014],.071,oak);
  }
  for(let j=0;j<=9;j++)k.box(x-2+j*.445,2.713,z+.687,.104,.14,1.633,oak);
}
