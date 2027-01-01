import {step} from './north-changsonggak-hall.js';
import {name,notice,relief} from './north-changsonggak-print.js';

const chalk=0xeae6dc,grey=0xbab1a5,pale=0xd7d2c8,white=0xfff8e7;
const ash=0x735746,brass=0xb2975f;

function column(k,x,z,top,block){
  const h=step;
  k.barrel(x,z,[[h,.347,pale],[h+.14,.341,chalk],[h+.21,.272,pale],
    [h+.47,.256,chalk],[top-.568,.221,grey],[top-.475,.327,chalk],[top-.412,.337]],8);
  k.box(x,top-.364,z,.692,.173,.691,white);
  k.box(x,top-.229,z,.535,.185,1.104,pale);
  k.box(x,top-.168,z,1.127,.166,.425,white);
  for(const a of [-.387,.387])k.box(x+a,top-.082,z+.103,.237,.23,.842,chalk);
  block(x,step-.12,z,.452,.452,top-step);
}

export function gate(k,block){
  for(const x of [-9.687,-5.885,-2.709,2.709,5.885,9.687])column(k,x,9.716,5.121,block);
  for(const s of [-1,1]){
    const x=s>0?17.58:-17.051;
    for(const u of [-5.947,-1.815,1.815,5.947])column(k,x+u,12.038,5.313,block);
    k.box(x,4.571,11.826,12.414,.466,.914,chalk);
    k.box(x,4.334,11.849,12.414,.097,.981,grey);
    for(const u of [-4.215,-2.545,2.545,4.215]){
      k.box(x+u,1.569,11.586,1.695,.126,.289,pale);
      k.box(x+u,2.703,11.584,.054,2.105,.114,white);
    }
    k.box(x,2.732,11.571,2.719,2.368,.143,chalk);
    k.box(x,2.745,11.667,2.513,2.164,.077,pale);
    k.front(x,2.741,11.728,2.477,2.132,white,relief);
    const u=s*4.192;
    k.box(u,2.679,9.258,2.663,2.527,.163,chalk);
    k.front(u,2.68,9.361,2.385,2.184,white,relief);
    k.box(u,1.476,9.276,2.671,.125,.245,pale);
  }
  k.box(0,4.545,9.605,20.921,.446,.928,chalk);
  k.box(0,4.317,9.701,20.812,.096,.858,pale);
  k.box(.013,4.104,10.148,3.442,1.064,.124,ash);
  k.front(.013,4.109,10.221,3.316,.992,0xffffff,name);
  k.front(-2.079,4.081,10.191,.758,.788,0xffffff,notice);
  for(const s of [-1,1]){
    k.box(s*2.331,3.071,9.303,.271,.135,.161,grey);
    k.box(s*2.331,2.792,9.36,.154,.527,.147,white);
    k.box(s*2.331,2.546,9.349,.164,.104,.155,ash);
    k.box(s*1.591,2.382,9.311,.831,2.027,.055,0x263031);
    k.box(s*1.095,2.568,9.351,.127,2.724,.112,pale);
    k.box(s*.512,2.423,9.321,.936,2.097,.063,0x364649);
    k.box(s*.049,2.54,9.349,.067,2.652,.109,ash);
    k.box(s*.186,2.266,9.453,.041,.461,.171,brass);
  }
  k.box(0,3.544,9.403,4.192,.079,.103,pale);
}
