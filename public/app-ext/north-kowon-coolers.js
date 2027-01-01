import {rod} from './north-moorings.js';
import {boxCloth} from './north-kowon-print.js';

const rim=0xc0b8a4,ice=0xebece7;
export function* coolers(k){
  for(const d of [-1,1]){
    const x=.271*d,y=d<0?1.031:1.064;
    k.box(x,.858,.012,.493,.351,.511,0xf1f2f1,boxCloth);
    k.box(x,1.036,.012,.509,.052,.521,0x86bdcd);
    k.box(x,1.066,.012,.479,.028,.487,0xe2ece3);
    k.box(x,.929,-.258,.19,.089,.038,rim);
    k.box(x,y-.04,.281,.108,.104,.022,ice);
    yield;
  }
  // The dark enamel pail is open. The bright narrow band inside
  // the lip remains visible from above the striped awning.
  const u=-.243,v=.007;
  k.barrel(u,v,[[1.081,.133,0x324957],[1.109,.143,0x586573],
    [1.295,.147,ice],[1.319,.153,rim],[1.321,.132,0x45555b],
    [1.267,.128,0xeee3c8],[1.259,.114,0xeee3c8],[1.253,.112]],16);
  for(const d of [-1,1]){
    k.box(u+d*.166,1.267,v,.071,.035,.077,0x5e5f5d);
    rod(k,[u+d*.165,1.275,v],[u+d*.13,1.156,v+.109],.009,rim);
    rod(k,[u+d*.13,1.156,v+.109],[u,1.134,v+.19],.009,rim);
  }
  yield;
  k.barrel(.395,.137,[[1.082,.077,0x567373],[1.131,.074,ice],[1.345,.093,0xb8d4d6],
    [1.368,.098,ice],[1.375,.091]],12);
  for(const z of [.044,.188]){
    const x=.15;
    k.barrel(x,z,[[1.078,.047,0xede7d8],[1.182,.061,0xd2b985],[1.19,.061,ice],
      [1.202,.064,rim],[1.204,.056,0xc8a87c],[1.179,.05]],12);
  }
  yield;
  // A shallow green basin stands at the handle end.
  k.barrel(.989,-.272,[[0,.182,0x35a069],[.118,.222,0x69c886],
    [.136,.229,0x4faa73],[.14,.207,0x227855],[.019,.169]],16);
}
