import {centre,table,glow,dial,station,guide} from './north-pegae-print.js';
import {decks} from './north-pegae-route.js';

export function signage(k,ground,block){
  for(const [x,z,h,s]of decks){
    k.place(x-2.56*s,h,z-3.276*s,s>0?180:0);
    k.box(0,3.811,0,4.671,.91,.126,0x466577);
    k.front(0,3.811,.081,4.545,.782,0xffffff,station);
    for(const j of [-1,1])k.box(2.427*j,3.813,.088,.132,.754,.146,0xf7e3b2,glow);
    k.place(x+3.48*s,h,z,s>0?-90:90);
    k.box(0,4.384,0,5.874,.987,.15,0x724629);
    k.front(0,4.388,.089,5.753,.866,0xffffff,centre);
    k.place(x-8.862*s,h,z,s>0?90:-90);
    k.box(0,4.642,.06,.861,.861,.11,0x364754);
    k.front(0,4.643,.139,.805,.805,0xffffff,dial);
  }
  for(const [x,z,a,pc]of [[8.52,-9.31,-85,table],[45,-28,115,guide],[-27,-22,1,guide]]){
    const h=ground(x,z);
    k.place(x,h,z,a);
    for(const s of [-1,1]){
      k.box(s*.786,.731,0,.113,2.323,.164,0x4a3427);
      k.box(s*.786,.093,0,.232,.51,.294,0x99917e);
    }
    k.box(0,1.53,0,2.05,1.132,.153,0x795337);
    k.box(0,2.153,0,2.213,.144,.455,0x346374);
    k.front(0,1.549,.089,1.891,.995,0xffffff,pc);
    block(x,h-.32,z,2.103,.284,2.57,a);
  }
}
