// A blue school suit and dark satchel, a burgundy jacket with a
// rose-coloured satchel. The straps go over both shoulders.
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';

const white=0xffe6cc,piping=0xeeafc1,pink=0xcf3863;
export function bag(k,girl,colours){
  const [base,top,seam]=colours??(girl?[pink,0xe06081,piping]:[0x27304c,0x363f5b,0xc84a3c]);
  rings(k,[[-.242,.024,0,.111,.17],[-.242,.083,0,.119,.186,base],
    [-.246,.39,0,.115,.18,base],[-.241,.472,0,.101,.165,top],
    [-.241,.519,0,.071,.116,top],[-.229,.528,0,.027,.038,seam]],9);
  k.box(-.348,.186,0,.068,.247,.319,base);
  k.box(-.368,.192,0,.044,.208,.297,top);
  k.box(-.387,.274,0,.013,.018,.292,seam);
  k.box(-.395,.263,.121,.012,.058,.019,white);
  for(const s of [-1,1]){
    const x=.114*s;
    rod(k,[.113,.106,x],[.129,.394,x],.021,base);
    rod(k,[.129,.394,x],[.058,.507,x],.021,top);
    rod(k,[.058,.507,x],[-.182,.476,x],.021,top);
    rod(k,[.113,.106,x],[-.236,.137,.159*s],.018,base);
    k.box(.14,.286,x,.035,.054,.056,seam);
    k.box(-.245,.152,s*.18,.131,.177,.057,base);
    k.box(-.245,.227,s*.207,.122,.03,.023,seam);
    rod(k,[-.212,.505,s*.075],[-.23,.582,s*.054],.013,base);
  }
  k.box(-.23,.58,0,.026,.026,.127,base);
  if(girl){
    for(const s of [-1,1]){
      for(let i=0;i<5;i++){
        const t=i*1.257;
        k.box(-.397,.189+.035*Math.sin(t),s*.061+.035*Math.cos(t),.012,.027,.029,s<0?white:0x8a468f);
      }
      k.box(-.398,.189,s*.061,.014,.035,.036,0xf5c051);
    }
  }else{
    k.box(-.378,.333,0,.013,.024,.29,seam);
    k.box(-.379,.388,0,.015,.053,.073,0x6aafd6);
  }
}
