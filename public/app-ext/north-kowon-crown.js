import {motif} from './north-kowon-motif.js';

// Alternating scallops, two cups and the iron sign stand.
export function crown(k){
  const jade=0x258356,lemon=0xd9a82c;
  for(const s of [-1,1]){
    k.box(s*1.637,.082,-.337,.067,.244,.898,0x374f47);
    k.box(s*1.637,.366,0,.043,.638,.061,0x374f47);
    for(const j of [0,1]){
      const length=j?1.751:2.162,y=j?.367:.129,d=j?.119:.078;
      const at=(x,h)=>[x*s,y+x*x*.052+h,d];
      for(let i=0;i<24;i++){
        const a=i*length/24,b=(i+1)*length/24;
        const curve=x=>.053*Math.cos(x*8*Math.PI/length);
        k.face(at(a,-.095+curve(a)),at(b,-.095+curve(b)),
          at(b,.138-curve(b)),at(a,.138-curve(a)),j?lemon:jade);
      }
    }
    for(let i=0;i<3;i++){
      const x=s*(1.651+i*.218),y=.583+i*.071;
      for(let j=0;j<9;j++){
        const at=a=>[x+.098*Math.cos(a),y+.097*Math.sin(a),.135];
        k.face([x,y,.135],at(j*.698),at((j+1)*.698),null,i===1?jade:lemon);
      }
    }
    const a=s*.155,d=s<0?.226:.288;
    k.face([a-.106,.291,.152],[a+.112,.291,.152],
      [a+.129,.453+d,.152],[a-.146,.453+d,.152],0xf3f4dc);
    k.face([a-.076,.32,.169],[a+.081,.32,.169],
      [a+.102,.39+d,.169],[a-.089,.39+d,.169],s===1?0xeec88c:0x87bbca);
  }
  motif(k);
}
