import {title,glyph} from './north-tongchon-print.js';
import {rod} from './north-moorings.js';

export function* rooftop(k){
  // A smaller curved parapet set back above the tiled corner.
  for(let j=0;j<=22;j++){
    const a=-.24+(j+.5)*2.102/23;
    const t=j===0||j===22;
    const x=-Math.cos(a),z=Math.sin(a);
    k.place(6.58*x,0,6.58*z,90-a*180/Math.PI);
    k.box(0,12.419,-.625,.615,2.007,1.046,0x766f68);
    k.box(0,13.428,-.642,.682,.161,1.52,0x686762);
    k.box(0,13.527,.107,.685,.178,.254,0x918d84);
    k.box(0,13.659,.112,.133,.188,.23,0x817e76);
    if(t)k.box(0,13.3,-1.795,.57,.421,1.58,0x918d84);
  }
  for(let i=0;i<title.length;i++){
    const a=(i-4.1)*.249,along=i<4?-(4-i)*1.913:0;
    if(i<4)k.place(-8.043,0,along,90);
    else k.place(-7.72*Math.cos(a),0,7.72*Math.sin(a),90-a*180/Math.PI);
    k.box(0,12.282,0,1.424,1.482,.121,0xaaa899);
    k.front(0,12.304,.073,1.371,1.424,0xffffff,glyph(i));
    for(const u of [-.441,.441]){
      k.box(u,12.246,-.102,.071,1.686,.092,0x444849);
      rod(k,[u,12.953,-.116],[u,11.516,-.992],.043,0x565851);
    }
    yield;
  }
  k.place(0,0,0,0);
}
