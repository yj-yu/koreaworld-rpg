// Open work shirt, tied cuffs and rolled trousers, as on the cart
// route. A short coil hangs below the fingers of the leading hand.
import {rings} from './north-arm-poses.js';
import {features,heels} from './north-pedestrian.js';
import {rod} from './north-moorings.js';
import {bean,line} from './north-oxen.js';
const skin=0xba7e55,palm=0xa96b49,hair=0x201e1f;
const shirt=0xd0c6ac,fold=0xb8b19c,stitch=0xe4ddc6;
const cloth=0x3b3432,rib=0x564837,cap=0x47534b,peak=0x33403c;
const cord=0xb78b54;
const sides=[-1,1];
export const thigh=.421,shin=.405,elbow=.306,wrist=.269;

function jacket(k){
  rings(k,[[0,.795,0,.106,.151],[0,.861,0,.122,.178,cloth],
    [.005,.962,0,.112,.154,cloth],[0,.979,0,.115,.153,rib]],9);
  rings(k,[[.002,.917,0,.148,.192],[0,.944,0,.14,.188,fold],
    [.013,1.009,0,.13,.164,shirt],[-.008,1.07,0,.124,.167,shirt],
    [-.023,1.214,0,.133,.204,shirt],[-.034,1.32,0,.126,.214,shirt],
    [-.038,1.362,0,.126,.192,shirt],[-.049,1.412,0,.097,.104,stitch],
    [-.06,1.427,0,.072,.068,skin],[-.061,1.506,0,.056,.057,skin]],11);
  for(const s of sides){
    k.face([-.166,1.364,.126*s],[-.15,1.412,.043*s],
      [-.173,1.296,.063*s],null,0x999486);
    k.face([-.171,1.326,.088*s],[-.144,1.41,.069*s],
      [-.119,1.424,.09*s],[-.137,1.37,.142*s],stitch);
    const a=[-.14,1.217,s*.122],b=[-.153,1.227,s*.047];
    k.face([-.124,1.12,s*.115],[-.151,1.112,s*.047],b,a,fold);
    rod(k,a,b,.006,stitch);
  }
  k.face([-.168,1.336,0],[-.127,1.419,-.058],[-.127,1.419,.058],null,palm);
  for(let i=0;i<5;i++)k.box(-.123-.011*i,.979+.082*i,0,.018,.015,.015,0xf1ecde);
  k.place(-.063,.018,0,180);
  features(k,0,hair,skin,palm);
  rings(k,[[.001,1.542,0,.095,.088],[0,1.588,0,.112,.099,hair],
    [-.006,1.618,0,.101,.092,peak],[-.013,1.662,0,.099,.085,cap],
    [-.009,1.672,0,.076,.076,cap]],10);
  k.place(0,0,0,0);
  k.face([-.127,1.602,-.097],[-.258,1.567,-.069],
    [-.264,1.571,.062],[-.119,1.6,.101],peak);
  k.box(-.157,1.635,0,.021,.019,.028,0xb0ad90);
}

export function* handler(k,part){
  part('jacket');
  jacket(k);
  yield;
  for(const s of sides){
    part('hip'+s);
    rings(k,[[0,-thigh-.032,0,.065,.077],[0,-thigh+.093,0,.087,.088,cloth],
      [0,-.221,0,.083,.078,rib],[0,-.099,0,.092,.087,cloth],[0,.046,0,.099,.079,cloth]]);
    part('calf'+s);
    rings(k,[[0,-shin-.028,0,.044,.043],[0,-.263,0,.049,.047,palm],
      [0,-.204,0,.053,.05,skin],[0,-.168,0,.067,.062,skin],
      [0,-.163,0,.079,.073,rib],[0,-.103,0,.077,.069,rib],
      [0,-.074,0,.076,.063,cloth],[0,-.022,0,.079,.074,cloth],
      [0,.022,0,.071,.068,cloth]]);
    part('shoe'+s);
    k.place(0,0,0,180);
    heels(k,[0,0,0]);
    k.place(0,0,0,0);
    part('arm'+s);
    rings(k,[[0,-elbow-.037,0,.028,.028],[0,-elbow+.046,0,.049,.05,palm],
      [0,-.193,0,.051,.049,skin],[0,-.182,0,.077,.071,fold],
      [0,-.147,0,.079,.075,stitch],[0,-.051,0,.072,.076,shirt],
      [0,.016,0,.069,.068,shirt],[0,.051,0,.042,.047,shirt]]);
    part('sleeve'+s);
    rings(k,[[0,-wrist-.014,0,.025,.025],[0,-.211,0,.032,.032,skin],
      [0,-.081,0,.047,.041,skin],[0,.028,0,.047,.043,palm]]);
    part('hand'+s);
    bean(k,0,-.015,0,.047,.055,.037,skin);
    for(let i=0;i<4;i++)rod(k,[-.037+.018*i,-.027,.024*s],
      [-.035+.018*i,-.069,.004*s],.008,0xc8875d);
    bean(k,-.035,-.021,-.021*s,.029,.019,.021,palm,5);
    if(s<0){
      const p=[[0,-.035,0]];
      for(let i=0;i<19;i++){
        const a=.719*i;
        p.push([.046+.073*Math.sin(a),-.153+.14*Math.cos(a),.014-.0016*i]);
      }
      line(k,p,.006,cord);
    }
    yield;
  }
  for(let i=0;i<7;i++){
    part('rein'+i);
    rod(k,[0,0,0],[1,0,0],.006,cord);
  }
}
