import {planks} from './north-kangbuk-ink.js';

const paper=0xf9f1de,putty=0xcbc5ad,steel=0x645d53;
// Glazing and lights are on the tile. Keep the rebates open at night.
function sash(k,x,z,angle,w,low=.81,h=1.47){
  k.place(x,low,z,angle);
  const middle=w>1.7 ? .218 : .185,rail=h*.733;
  k.box(0,-.064,.074,w+.32,.127,.218,putty);
  k.box(0,-.014,.074,w+.29,.047,.25,paper);
  k.box(0,h+.064,.035,w+.25,.142,.129,paper);
  k.box(0,h+.132,.061,w+.31,.054,.188,putty);
  k.box(0,.027,.052,w,.055,.059,steel);
  k.box(0,rail,.058,w,.047,.067,putty);
  k.box(0,h*.5,.066,.059,h,.084,paper);
  for(const s of [-1,1]){
    k.box(s*(w*.5+.056),h*.5,.041,.131,h,.134,paper);
    k.box(s*(w*.5-.036),h*.5,.052,.038,h,.05,steel);
    k.box(s*(w*.5-middle),h*.5,.047,.031,h,.037,putty);
    k.box(s*.058,.584,.097,.022,.122,.027,steel);
  }
}
export function* frames(k){
  for(const x of [3.9075,12.815])sash(k,x,9.36,0,1.94);
  for(const x of [7.12,9.341])sash(k,x,8.15,0,1.486);
  yield;
  for(const x of [1.83,5.93,10.82,14.92])sash(k,x,0,180,1.86,.96,1.29);
  sash(k,0,2.82,90,1.5,.89,1.33);
  sash(k,16.75,2.82,-90,1.5,.89,1.33);
  yield;
  for(const u of [.89,15.86,8.375]){
    const back=u===8.375,W=back?1.16:1.069;
    k.place(u,0,back?0:6.22,back?180:0);
    k.front(0,1.035,.046,W-.07,2.07,back?0xc2b1a9:0xffeee1,planks,.84);
    for(const s of [-1,1]){
      k.box(s*(W*.5+.042),1.055,.059,.137,2.11,.144,paper);
      k.box(s*(W*.5-.025),1.055,.063,.042,2.11,.092,0x694434);
    }
    k.box(0,2.26,.052,W+.213,.305,.141,paper);
    k.front(0,2.265,.126,W-.041,.195,0x64696a);
    for(const x of [-.16,.16])k.box(x,2.265,.134,.034,.2,.046,putty);
    k.box(.363,.931,.057,.085,.19,.038,steel);
    k.box(.34,.97,.093,.155,.034,.04,0xdbaf69);
    k.box(.389,.97,.073,.038,.043,.057,0xdbaf69);
    k.box(0,.013,.066,W,.038,.165,0x7e6752);
  }
  k.place(0,0,0,0);
}
