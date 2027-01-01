import {shaft} from './north-pegae-tube.js';

// Bright shells, dark bib trousers and tinted goggles. Keep the feet
// above the loading deck even where the cable wraps around the wheel.
export function skier(k,i){
  const shell=i?0x31a4c2:0xe8628c,bib=i?0x503924:0x354558;
  const trim=i?0xf1cb59:0xffe7c5,cap=i?0x283951:0xe5dfe2;
  const x=i?.297:-.297;
  for(const s of [-1,1]){
    const u=x+s*.119;
    shaft(k,[u,-2.312,-.039],[u,-2.305,.308],.113,bib,5,.108,true);
    shaft(k,[u,-2.31,.302],[u,-2.752,.405],.103,bib,5,.093);
    k.box(u,-2.804,.452,.126,.156,.284,0x262832);
    k.box(u,-2.783,.514,.133,.031,.207,trim);
    k.box(u,-2.88,.44,.128,.05,.334,0x3c424e);
    k.box(u,-2.914,.483,.094,.032,1.403,i?0xe65430:0x4a778b);
    shaft(k,[u,-2.914,1.178],[u,-2.849,1.38],.056,trim,4,.039,true);
    shaft(k,[x+.185*s,-1.891,-.003],[x+.211*s,-2.14,.097],.091,shell,5,.081);
    shaft(k,[x+.211*s,-2.14,.097],[x+.152*s,-2.086,.347],.085,shell,5,.072);
    k.box(x+.151*s,-2.068,.405,.104,.109,.12,bib);
  }
  k.barrel(x,-.012,[[-2.35,.201,shell],[-2.217,.227,trim],
    [-2.157,.221,shell],[-1.902,.223,shell],[-1.834,.164,trim],[-1.797,.128]],7);
  k.box(x,-2,.201,.013,.29,.016,0x363a4c);
  k.barrel(x,.04,[[-1.829,.112,bib],[-1.714,.132,cap],
    [-1.578,.149,cap],[-1.49,.101]],8);
  k.box(x,-1.672,.165,.219,.086,.06,0x214054);
  k.box(x-.015,-1.65,.198,.158,.015,.007,0x91d6e1);
}
