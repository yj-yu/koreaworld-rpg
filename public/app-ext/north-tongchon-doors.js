import {shop,mark,slip} from './north-tongchon-print.js';
import {flecks} from './north-tongchon-ceramics.js';

export function entry(k){
  const cream=0xdcdaca,glass=0x283436;
  // Four door leaves and a row of lights over the lintel.
  for(let j=0;j<=4;j++){
    k.box((j-2)*1.019,2.22,.173,j%2?.071:.105,2.91,.201,cream);
    if(j===4)continue;
    const x=(j-1.5)*1.019;
    k.front(x,2.015,.148,.985,2.386,glass);
    k.box(x,1.255,.203,.975,.931,.135,0xc1c0b4);
    k.front(x,1.289,.278,.784,.638,0xeeeadd,flecks,.77);
    k.box(x,1.735,.219,.914,.072,.122,cream);
    k.box(x,3.014,.225,.96,.191,.125,cream);
    for(const d of [-1,1]){
      k.face([x+d*.193,2.97,.292],[x+d*.484,2.8,.292],
        [x+d*.486,3.005,.292],null,cream);
    }
    const v=j%2?-1:1;
    k.box(x+v*.289,1.939,.301,.056,.395,.076,0x494c45);
    k.box(x+v*.289,1.952,.353,.041,.267,.038,0xc9ba9e);
    if(j===0||j===3)k.front(x,2.271,.269,.362,.47,0xffffff,slip);
  }
  k.box(0,3.603,.206,4.28,.146,.188,cream);
  k.box(0,3.77,.656,7.171,.123,1.638,0xb3ada2);
  k.box(0,4.096,.831,7.545,.092,1.66,0xd8d1bd);
  k.box(0,4.017,1.594,7.571,.133,.122,0x827c71);
  for(const d of [-1,1]){
    k.box(2.835*d,2.364,.509,.302,3.081,.49,0xdcd5cb);
    k.box(2.835*d,3.6,.583,.398,.21,.61,0xb4aea2);
  }
  for(let i=-2;i<=2;i++){
    k.barrel(i*1.411,1.247,[[3.56,.102,0x625d53],[3.635,.139,0x9d9a8f],[3.728,.092,0xf3e6bc]],8);
    k.box(i*1.411,4.24,1.249,.082,.419,.215,0x3a4143);
  }
  k.box(.116,4.893,1.263,6.208,1.268,.18,0x937e57);
  k.front(.116,4.903,1.363,6.129,1.179,0xffffff,shop);
  k.box(-3.478,4.751,1.016,.757,1.176,.104,0x67806b);
  k.front(-3.478,4.758,1.078,.659,1.065,0xf3eedc,mark);
  for(const h of [4.31,5.17])k.box(-3.481,h,1.103,.586,.042,.059,0x42543c);
}
