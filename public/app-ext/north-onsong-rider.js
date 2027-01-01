import {shaft} from './north-pegae-tube.js';
const jersey=0x3076ab,sleeves=0x3587bd,pants=0x253855,white=0xfffdec;
const helmet=0xffbb22,skin=0xdd9b72,hair=0x30251d;
export function rider(k){
  const tube=(a,b,r,h,col,n=6)=>shaft(k,a,b,r,col,n,h,true);
  for(const s of [-1,1]){
    // Knees forward, soles resting on the pedals.
    tube([-.195,.473,s*.072],[.068,.497,s*.102],.074,.061,pants);
    tube([.063,.494,s*.102],[.157,.334,s*.131],.059,.047,pants);
    k.box(.196,.333,s*.136,.134,.081,.083,white);
    k.box(.194,.291,s*.138,.167,.024,.093,0x48474a);
    tube([-.159,.779,s*.108],[-.094,.647,s*.163],.061,.045,jersey);
    tube([-.094,.648,s*.163],[.022,.635,s*.121],.048,.037,sleeves);
    tube([.018,.636,s*.124],[.062,.628,s*.105],.044,.041,white);
  }
  k.barrel(-.168,0,[
    [.441,.13,pants],[.524,.128,jersey],[.604,.114,jersey],
    [.711,.141,white],[.733,.144,sleeves],[.797,.121,jersey],[.827,.066]
  ],8);
  shaft(k,[-.136,.772,0],[-.113,.89,0],.074,skin,7,.072);
  k.barrel(-.111,0,[
    [.837,.064,skin],[.874,.114,skin],[.944,.129,skin],[1.013,.114]
  ],10);
  tube([-.189,.876,0],[-.177,.974,0],.068,.113,hair,7);
  k.barrel(-.127,0,[
    [.928,.147,0x293951],[.955,.172,helmet],[1.024,.164,white],
    [1.047,.156,helmet],[1.086,.122,helmet],[1.114,.059]
  ],12);
  k.box(.031,.951,0,.083,.022,.226,helmet);
  for(const f of [-1,1]){
    k.box(.012,.911,.047*f,.011,.018,.013,hair);
    tube([-.073,.945,.118*f],[-.066,.858,.096*f],.011,.012,hair,4);
    tube([-.051,1.098,.052*f],[-.139,1.11,.044*f],.011,.012,0x6e5015,4);
  }
}
