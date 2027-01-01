import {boundary} from './north-kangbuk-edge.js';
import {fret} from './north-kangbuk-ink.js';

export function* lattice(k,id){
  const rows=[];
  boundary(id,(...args)=>rows.push(args));
  const ivory=0xffefd2,cap=0xe9dbc6;
  for(const [x,z,w,d,h] of rows){
    const L=Math.max(w,d),n=Math.round(L/2.424),span=L/n;
    k.place(x,0,z,d>w?90:0);
    for(let j=0;j<=n;j++){
      const u=-L*.5+j*span,end=!j||j===n;
      const b=end ? .278 : .22;
      // The deep foundation follows the terrace down to the field.
      k.box(u,(h-2.08)*.5,0,b,h+2.08,.271,cap);
      k.box(u,h+.043,0,b+.074,.093,.323,ivory);
      k.box(u,h-.567,0,b+.034,.038,.299,ivory);
      if(j===n)continue;
      const wide=(span-.19)*.5;
      for(const side of [-1,1]){
        const c=u+span*.5+side*wide*.5;
        for(const v of [-.038,.038]){
          const left=c-wide*.5,right=c+wide*.5,top=h-.108,low=h-.642;
          k.face([left,low,v],[right,low,v],[right,top,v],[left,top,v],0xffffff,fret,.91);
        }
      }
      k.box(u+span*.5,h-.666,0,span-.212,.069,.227,ivory);
      k.box(u+span*.5,h-.143,0,span-.2,.058,.178,0xb89d74);
    }
    yield;
  }
  k.place(0,0,0,0);
}
