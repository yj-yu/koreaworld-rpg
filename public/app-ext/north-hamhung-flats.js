import {landings,pane} from './north-hamhung-sashes.js';
import {balcony} from './north-hamhung-loggias.js';
import {stone} from './north-hamhung-sheet.js';

export function* frontage(k,block){
  // Span the long elevation up to the parapet of the packed wall.
  // The four landings follow the existing stair cores.
  k.box(0,10.061,.081,74.36,20.724,.21,0xe6d4b9);
  k.box(0,.394,.182,74.365,1.236,.035,0x8e7963);
  k.box(0,20.32,.29,74.643,.193,.553,0xb9b7a8);
  k.box(0,20.429,.291,74.72,.06,.585,0x608781);
  block(0,.197,74.41,.389,20.427);
  for(const x of [-26.391,-7.773,7.773,26.391])yield* landings(k,x);
  const sections=[[-32.462,9.272],[-17.074,15.943],[0,12.806],[17.074,15.943],[32.462,9.272]];
  for(const [mid,width] of sections){
    const end=Math.abs(mid)>30;
    const bays=end?3:mid===0?4:5,w=width/bays;
    for(let j=0;j<bays;j++){
      const x=mid+(j-(bays-1)*.5)*w;
      const porch=bays===4?j===1||j===2:end?j===1:j===1||j===3;
      if(mid)pane(k,x,1.82,.214,1.894,1.605,3*j+6);
      for(let i=0;i<6;i++){
        const y=3.407+i*2.805,n=11+(Math.round(mid)+42)*7+11*j+i;
        if(porch)yield* balcony(k,x,w,y,n);
        else{
          pane(k,x,y+1.483,.211,1.35+(j%2)*.27,1.39,n);
          if(n%4===0)k.front(x,y+.457,.207,w-.575,.312,0xe8ded2,stone);
        }
      }
      yield;
    }
    if(mid){
      k.box(mid,3.308,.41,width+.187,.146,.517,0xddd1bd);
      k.box(mid,3.376,.428,width+.243,.058,.583,0x65978d);
    }
    yield;
  }
}
