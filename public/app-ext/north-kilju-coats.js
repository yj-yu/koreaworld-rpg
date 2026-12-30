// Upright jackets with a folded collar, a ribbed cuff and a low cap.
// Body coordinates face along the bicycle. The two legs are articulated.
import {features,heels} from './north-pedestrian.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
const both=[-1,1],skin=0xc1825e,palm=0xb37358,hair=0x262328;
const glove=0x393635,cuff=0x3c4140,leg=0x3e454d;
export const hip=[-.179,1.013,.099],inseam=.401,shin=.403;
export function jacket(k,second,palette){
  const coat=palette?.coat??(second?0x414c47:0x505b72);
  const fold=palette?.fold??(second?0x353f39:0x384457);
  const knit=palette?.knit??(second?0x945340:0x76684b);
  rings(k,[[-.171,.933,0,.135,.181],[-.154,.991,0,.15,.198,fold],
    [-.131,1.033,0,.152,.211,coat],[-.107,1.079,0,.143,.19,coat],
    [-.073,1.155,0,.14,.187,coat],[-.016,1.306,0,.141,.22,coat],
    [.002,1.387,0,.123,.208,coat],[.024,1.449,0,.083,.124,fold]],10);
  rings(k,[[.021,1.401,0,.114,.146],[.053,1.454,0,.138,.145,knit],
    [.067,1.483,0,.119,.121,knit],[.081,1.507,0,.083,.092,skin],
    [.087,1.548,0,.069,.062,skin]],10);
  for(let j=0;j<4;j++)k.box(.029+.033*j,1.069+.086*j,0,.018,.017,.019,0x8a8c85);
  for(const side of both){
    const a=[.001,1.359,.204*side],b=[.086,1.104,.239*side],c=[.277,1.086,.243*side];
    const w=(p,q,h)=>p.map((v,j)=>v+(q[j]-v)*h);
    // Elbows stay low on the swept handlebars. Both fists cover the grips.
    rings(k,[[b[0],b[1]-.041,b[2],.061,.052],
      [...b,.078,.074,fold],[...w(b,a,.232),.075,.068,coat],
      [...w(b,a,.611),.083,.075,coat],[...a,.077,.077,coat],
      [a[0],a[1]+.054,a[2],.048,.051,coat]],8);
    rod(k,b,w(b,c,.784),.052,coat);
    rod(k,w(b,c,.718),w(b,c,.945),.041,cuff);
    rings(k,[[.294,1.057,.249*side,.03,.022],
      [.291,1.088,.247*side,.054,.041,glove],
      [.281,1.119,.243*side,.039,.036,glove]],8);
    rod(k,[-.191,1.081,.151*side],[-.097,1.33,.185*side],.011,fold);
    rod(k,[-.092,1.354,.159*side],[.061,1.382,.116*side],.008,fold);
  }
  k.place(.076,.079,0,0);
  features(k,0,hair,skin,palm);
  if(second){
    rings(k,[[-.032,1.541,0,.081,.095],[-.015,1.579,0,.119,.113,fold],
      [-.018,1.612,0,.113,.111,knit],[-.04,1.663,0,.106,.093,fold],
      [-.053,1.689,0,.059,.049,fold]],12);
    for(const s of both)k.box(-.057,1.516,.086*s,.085,.099,.033,fold);
  }else{
    rings(k,[[-.007,1.576,0,.099,.098],[.025,1.587,0,.154,.106,fold],
      [.021,1.6,0,.145,.108,coat],[-.006,1.619,0,.111,.113,fold],
      [-.021,1.657,0,.13,.122,coat],[-.024,1.672,0,.108,.096,coat]],12);
  }
  k.place(0,0,0,0);
}

export function trousers(k,part){
  for(const s of both){
    part('thigh'+s);
    rings(k,[[0,-inseam-.034,0,.052,.052],[0,-inseam,0,.077,.076,leg],
      [0,-.228,0,.085,.076,leg],[0,-.099,0,.097,.085,leg],
      [0,.026,0,.095,.079,leg]],8);
    part('shin'+s);
    rings(k,[[0,-shin-.017,0,.068,.062],[0,-shin+.029,0,.069,.057,cuff],
      [0,-.311,0,.059,.057,leg],[0,-.174,0,.073,.063,leg],
      [0,-.03,0,.069,.067,leg],[0,0,0,.064,.067,leg]],8);
    part('shoe'+s);
    heels(k,[0,0,0]);
    k.box(.094,-.013,0,.084,.026,.099,0x262627);
    k.box(.094,-.011,.052*s,.052,.01,.008,0xe09738);
  }
}
