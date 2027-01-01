import {rod} from './north-moorings.js';
import {frame} from './north-kimchaek-kit.js';
import {lathe,steel,chrome,blue,rubber} from './north-jongphyong-wheel.js';
const caseGrey=0x697073,oil=0x464747,lip=0xb5bdba,foot=0x26272b;
export function* drive(q){
  const cylinder=frame(q,[-.088,.271,0],0,0,-.282);
  cylinder.box(-.077,0,0,.196,.114,.169,oil);
  for(let i=0;i<7;i++){
    cylinder.box(-.072-i*.016,.002,0,.008,.142,.196,i===6?caseGrey:lip);
  }
  cylinder.box(-.206,0,0,.056,.121,.177,steel);
  lathe(cylinder,-.211,0,[[-.101,0,chrome],[-.101,.024,lip],
    [-.094,.038,caseGrey],[.094,.038,chrome],[.101,.024,lip],[.101,0]],9);
  rod(q,[-.354,.494,-.008],[-.232,.357,-.01],.018,steel);
  rod(q,[-.213,.38,-.106],[-.26,.366,-.056],.014,rubber);
  yield;
  q.box(.069,.259,0,.216,.158,.241,caseGrey);
  for(const [x,r]of [[.021,.097],[.16,.067]]){
    lathe(q,x,.259,[[-.14,0,steel],[-.14,r*.79,chrome],
      [-.124,r,lip],[.124,r,chrome],[.14,r*.79,steel],[.14,0]],14);
    for(const s of [-1,1]){
      for(let a=.2;a<6;a+=1.571){
        q.box(x+Math.cos(a)*r*.74,.259+Math.sin(a)*r*.74,s*.141,.012,.012,.008,oil);
      }
    }
  }
  yield;
  // Enclosed drive on the left, a two piece silencer opposite it.
  const cover=frame(q,[.381,.253,.099],0,0,.102);
  cover.box(0,0,0,.464,.084,.053,lip);
  cover.box(0,0,.027,.455,.061,.009,caseGrey);
  for(const s of [-1,1])cover.box(0,s*.017,.032,.42,.004,.006,steel);
  rod(q,[-.259,.31,-.084],[-.24,.146,-.117],.021,oil);
  rod(q,[-.24,.146,-.117],[.261,.156,-.137],.021,caseGrey);
  rod(q,[.232,.156,-.137],[.772,.229,-.15],.044,steel);
  rod(q,[.249,.158,-.178],[.69,.217,-.19],.017,chrome);
  rod(q,[.772,.229,-.15],[.838,.241,-.151],.019,oil);
  yield;
  for(const s of [-1,1]){
    const z=s*.12;
    rod(q,[-.125,.217,z],[-.125,.217,s*.246],.02,foot);
    rod(q,[.156,.183,s*.062],[.198,.012,s*.168],.012,oil);
    q.box(.209,.007,s*.168,.088,.016,.044,oil);
    rod(q,[.238,.317,z],[.616,.293,s*.079],.017,steel);
    rod(q,[.609,.296,s*.091],[.489,.693,s*.137],.016,chrome);
    const damper=frame(q,[.609,.296,s*.091],0,-s*.109,.293);
    for(let i=0;i<7;i++){
      damper.box(0,.058+i*.019,0,.049,.009,.049,i%2?steel:lip);
    }
    damper.box(0,.279,0,.04,.188,.04,blue);
    yield;
  }
}
