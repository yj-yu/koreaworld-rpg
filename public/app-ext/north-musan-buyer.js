// The shopper on the other side of the aisle keeps his cloth carry
// bag in one hand while looking over the open sacks on the bench.
import {frame,portrait} from './north-kimchaek-kit.js';
import {arm,rings} from './north-arm-poses.js';
import {heels} from './north-pedestrian.js';
import {rod} from './north-moorings.js';

const jacket=0x6b745b,hem=0x4a5346,slate=0x373b46,cap=0x393a3b;
const skin=0xb07959,bag=0xa59f87,trim=0x5b4c41;

export function buyer(k,part){
  // Relative to the grain seller, facing across the western counter.
  const p=frame(k,[-2.619,0,-7.004],-63);
  for(const n of [-1,1]){
    const u=n*.118,v=n*.071;
    heels(frame(p,[u,0,v],90-n*11),[0,0,0]);
    rings(p,[[u,.073,v,.081,.069],[u,.134,v,.084,.074,slate],
      [u,.229,v,.082,.077,slate],[u,.439,v+.042,.095,.089,slate],
      [u,.539,v+.042,.097,.09,slate],[u,.82,-.032,.121,.124,slate]],7);
  }
  rings(p,[[0,.717,-.032,.178,.123],[0,.821,-.02,.215,.15,slate],
    [0,.859,-.018,.228,.16,hem],[0,.933,-.011,.243,.162,jacket],
    [0,1.195,.049,.22,.153,jacket],[0,1.338,.083,.265,.156,jacket],
    [0,1.403,.091,.191,.146,jacket],[0,1.458,.11,.089,.076,hem],
    [0,1.537,.132,.059,.07,skin]],9);
  for(let i=0;i<4;i++)p.box(0,.932+i*.113,.151+i*.028,.02,.018,.017,trim);
  arm(frame(p,[0,0,0],90),[.067,1.321,.21],[.069,.756,.292],1,jacket,skin);
  arm(frame(p,[0,0,0],90),[.084,1.32,-.21],[.576,1.195,-.157],-1,jacket,skin);
  const b=frame(p,[-.298,.46,.069],-6);
  b.box(0,0,0,.176,.333,.422,bag);
  for(const n of [-1,1]){
    b.box(n*.091,-.079,0,.019,.032,.428,0x884e44);
    b.box(n*.091,-.131,0,.019,.034,.428,hem);
    rod(b,[0,.17,n*.128],[0,.299,n*.048],.018,trim);
  }
  rod(b,[0,.297,-.048],[0,.297,.048],.016,trim);
  part('buyer',p.point([0,1.453,.118]));
  const head=frame(p,[0,1.571,.157],-7,-.346);
  portrait(head,skin,2);
  rings(head,[[0,.023,0,.102,.111],[0,.081,-.009,.116,.13,cap],
    [0,.125,-.013,.11,.12,cap],[0,.161,-.021,.066,.066,cap]],9);
  head.box(0,.049,.12,.196,.021,.142,cap);
}
