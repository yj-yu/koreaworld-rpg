import {sign,plates} from './north-sabong-prints.js';

const iron=0x414b4b,pale=0xe4dec8,teal=0x297470;
export function* stops(k,block,west,east){
  for(const [u,v,read,d] of [[7.72,4.13,west,1],[-8.16,-24.08,east,-1]]){
    const h=read(u,v);
    k.place(u,h,v,d*76);
    k.barrel(0,0,[[-.058,.193,0x918879],[.123,.176,0x827e70],
      [.198,.091,pale],[.832,.074,teal],[.894,.073,pale],
      [2.77,.062,iron],[2.793,.082,iron],[2.831,.079]],9);
    k.box(0,2.265,0,1.184,.61,.137,teal);
    k.box(0,2.265,0,1.11,.539,.156,0xffffff,sign);
    k.box(0,2.595,0,1.213,.062,.222,iron);
    k.box(0,2.617,0,1.241,.03,.227,pale);
    k.box(0,1.832,0,.92,.188,.085,pale);
    for(let i=-2;i<=2;i++){
      k.box(i*.152,1.832,0,.149,.024,.09,teal);
      k.box(i*.152,1.832,0,.051,.075,.103,i===0?0xad4531:teal);
    }
    block(u,h,v,.33,.33,2.85);
    yield;
  }
  k.place(-5.4043,0,19.661,178.780482);
  for(let i=-1;i<=1;i++){
    const u=i*19.064;
    k.box(u,2.978,6.704,2.286,.652,.129,iron);
    k.box(u,2.978,6.789,2.195,.572,.072,0xffffff,plates[i+1]);
  }
  k.place(0,0,0,0);
}
