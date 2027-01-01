import {rod} from './north-moorings.js';
import {frame} from './north-kimchaek-kit.js';
import {lathe,steel,chrome,rubber} from './north-jongphyong-wheel.js';

export function spanner(k){
  const flat=0xa9b3b8;
  lathe(k,0,0,[[-.012,.014,0x4a5050],[-.011,.025,chrome],
    [.011,.025,steel],[.011,.014,flat],[-.012,.014]],10);
  k.box(-.101,0,0,.174,.019,.014,steel);
  k.box(-.099,0,-.007,.126,.014,.003,chrome);
  for(const s of [-1,1]){
    rod(k,[-.176,0,0],[-.188,.013*s,0],.008,flat);
    rod(k,[-.189,.014*s,0],[-.215,.015*s,0],.0062,chrome);
  }
}

export function* workbag(k){
  const q=frame(k,[-1.247,.004,-.276],-17);
  const sack=0x596355,pocket=0x404e43;
  q.box(0,.03,0,.415,.065,.308,pocket);
  q.box(0,.062,-.122,.429,.073,.055,sack);
  q.box(-.192,.065,.023,.043,.072,.281,sack);
  q.box(.003,.071,.139,.404,.076,.042,sack);
  q.box(.006,.014,.276,.407,.028,.228,sack);
  q.box(.003,.033,.308,.103,.021,.057,pocket);
  q.box(0,.038,.327,.041,.021,.029,steel);
  yield;
  rod(q,[-.137,.109,-.058],[.107,.101,.086],.013,rubber);
  rod(q,[-.093,.118,.075],[.147,.091,-.078],.014,steel);
  rod(q,[-.128,.093,.065],[-.054,.091,-.033],.016,0xbe4832);
  for(let j=0;j<3;j++)q.box(.049*j,.086,-.041,.031,.044,.031,chrome);
  const trail=frame(q,[.147,.04,.232],10,1.571);
  spanner(trail);
  yield;
}
