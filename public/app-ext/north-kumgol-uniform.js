import {rings} from './north-arm-poses.js';
import {portrait} from './north-kimchaek-kit.js';
import {sides} from './north-kumgol-blocks.js';

const orange=0xe34728,lime=0xe4ec74,red=0x832f38,ivory=0xf1dec0;
export const skin=[0xe3ac83,0xd19976],blue=0x243f5f,cloth=0xebdbbf;
function apron(k){
  const panel=(s,y,z=.178)=>[s,y,z];
  k.face(panel(-.192,-.214),panel(.192,-.214),
    panel(.169,.193,.171),panel(-.169,.193,.171),ivory);
  k.face(panel(-.169,.192,.171),panel(.169,.192,.171),
    panel(.121,.375,.159),panel(-.121,.375,.159),ivory);
  k.front(.002,.049,.187,.249,.143,0xd3a597);
  k.front(.002,.052,.19,.224,.119,0xefc8b6);
  for(const d of sides){
    k.face(panel(d*.089,.374,.16),panel(d*.12,.374,.16),
      panel(d*.146,.465,.087),panel(d*.109,.484,.075),ivory);
    k.face(panel(d*.014,.32,.166),panel(d*.021,.427,.156),
      panel(d*.099,.468,.106),panel(d*.123,.403,.134),0xfff6dd);
  }
}
export function jacket(k,i){
  const c=i?orange:red;
  rings(k,[
    [0,-.098,0,.219,.156],[0,.042,.003,.209,.157,c],
    [0,.102,.006,.207,.149,i?lime:red],[0,.322,.009,.223,.148,c],
    [0,.423,.018,.224,.139,c],[0,.492,.019,.11,.084,i?blue:ivory],
    [0,.571,.017,.062,.069,skin[i]]
  ],14);
  if(!i){apron(k);return;}
  for(const d of sides)for(const t of sides){
    const p=(u,v,w)=>[d*u,v,t*w+.01];
    k.face(p(.031,.102,.15),p(.089,.102,.149),
      p(.174,.402,.106),p(.134,.429,.134),lime);
    k.face(p(.133,.43,.134),p(.174,.402,.106),
      p(.172,.464,.011),p(.121,.489,.023),lime);
  }
  k.front(0,.221,.167,.009,.406,blue);
}
export function head(k,i){
  portrait(k,skin[i],i?2:0);
  if(!i){
    rings(k,[[0,.054,-.031,.106,.104],[0,.087,-.043,.122,.112,ivory],
      [0,.136,-.067,.11,.107,ivory],[0,.171,-.061,.076,.079,cloth]],12);
    k.box(0,.076,-.142,.078,.057,.043,red);
    return;
  }
  rings(k,[[0,.032,-.017,.104,.113],[0,.081,-.021,.114,.124,red],
    [0,.145,-.024,.101,.112,0x682a35],[0,.162,-.032,.063,.087,red]],12);
  k.box(0,.047,.122,.196,.021,.128,red);
}
