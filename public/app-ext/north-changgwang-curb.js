import {rod} from './north-moorings.js';
import {stone,slats} from './north-changgwang-art.js';

const pole=0x989d9b,dull=0x666b68;
export function* curb(k,lit,floor,block){
  for(const x of [-123,-74,-30,23.276,52.2,102.9,134.2]){
    const z=9.882,y=floor(x,z);
    k.barrel(x,z,[[y-.137,.293,dull],[y+.16,.292,pole],[y+.46,.188,pole],
      [y+6.922,.087,dull],[y+7.072,.111]],8);
    const p=[x,y+6.944,z],q=[x,y+7.653,z+3.162];
    rod(k,p,q,.047,dull);rod(k,[x,y+6.361,z],[x,y+7.537,z+2.727],.025,pole);
    k.box(x,y+7.548,z+3.468,.432,.233,1.13,pole,stone);
    k.box(x,y+7.411,z+3.468,.314,.096,.983,0xe9e4d9);
    lit.box(x,y+7.397,z+3.468,.347,.119,1.016,0xffe5ae);
    block(x,y,z,.434,.423,6.942);
    yield;
  }
  for(const x of [-94,-45.8,.73,20.57,86.618,128.69]){
    const z=8.785,y=floor(x,z),c=0x205644;
    k.box(x,y+.434,z,.783,.927,.419,c);
    k.box(x,y+.941,z,.834,.172,.454,0x3d745d);
    k.box(x,y+1.04,z,.826,.047,.424,0x589177);
    for(const s of [-1,1]){
      k.box(x+s*.4,y+.438,z,.04,.963,.431,0x37654d);
      for(const u of [-.19,.19]){
        k.front(x+u,y+.786,z+s*.218,.262,.135,0x151f1c);
        k.front(x+u,y+.477,z+s*.225,.218,.112,0x92b195,slats);
      }
    }
    block(x,y,z,.825,.429,1.041);
  }
}
