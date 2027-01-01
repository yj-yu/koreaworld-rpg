import {rod} from './north-moorings.js';

const parchment=0xf6ebcf,crimson=0xb82e21,leather=0x623c28,bronze=0xbd9466;
function slip(k){
  k.box(0,.013,.067,.157,.005,.111,parchment);
  k.box(0,.016,.027,.154,.002,.009,crimson);
  for(let j=0;j<3;j++)k.box(-.021,.016,.059+j*.014,.067,.002,.005,leather);
  k.box(.051,.016,.071,.027,.002,.021,crimson);
}
export function* luggage(k,add,i){
  if(i===2||i===5){
    add('ticket');slip(k);
  }
  if(i===3||i===4){
    add('bag');
    const tone=i===3?0x745039:0x35394b;
    for(const s of [-1,1]){
      rod(k,[0,-.107,s*.079],[0,-.008,s*.063],.011,leather);
      k.box(0,-.128,s*.097,.191,.064,.03,leather);
      k.box(.111,-.143,s*.097,.021,.019,.029,bronze);
    }
    k.box(0,0,0,.031,.035,.153,leather);
    k.box(0,-.248,0,.192,.266,.414,tone);
    k.box(0,-.157,0,.209,.086,.411,leather);
    k.box(0,-.115,0,.142,.045,.371,tone);
    k.box(.103,-.206,0,.022,.061,.056,bronze);
    k.box(0,-.38,0,.182,.043,.405,leather);
  }
  if(i===0||i===3){
    add('pack');
    k.box(0,.22,-.206,.299,.356,.194,0x41443a);
    k.box(0,.294,-.233,.32,.174,.183,0x5a5939);
    for(const s of [-1,1]){
      rod(k,[s*.092,.151,-.302],[s*.092,.366,-.328],.021,0x292a22);
      rod(k,[s*.117,.359,-.244],[s*.139,.433,.016],.024,0x28251e);
      rod(k,[s*.139,.432,.016],[s*.16,.211,.109],.019,0x272625);
      rod(k,[s*.16,.214,.11],[s*.16,.122,-.143],.018,0x272625);
    }
  }
  yield;
}
