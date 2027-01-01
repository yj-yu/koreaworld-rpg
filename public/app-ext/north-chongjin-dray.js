import {rod} from './north-moorings.js';
import {sides} from './north-chongjin-yard-paint.js';
import {parcel} from './north-chongjin-parcel.js';
import {offset} from './north-chongjin-rims.js';

const frame=0x574237,galvanized=0x807562,rail=0x634a3f,strap=0x413b35;
export const grip=1.627,width=.32,height=.539;
function side(k,d){
  const z=d*.351;
  for(const x of [-.648,-.221,.233,.662]){
    rod(k,[x,.072,z],[x,.853,z],.017,frame);
    k.box(x,.231,z,.057,.046,.049,0x726255);
    k.box(x,.388,z,.038,.074,.036,0x785347);
  }
  for(const [t,c] of [[.117,rail],[.365,frame],[.614,galvanized],[.853,rail]]){
    rod(k,[-.665,t,z],[.682,t,z],.016,c);
  }
  rod(k,[.666,.811,z],[.983,.446,d*width],.017,frame);
  rod(k,[.259,.16,z],[1.541,.517,d*width],.023,frame);
  rod(k,[1.51,.517,d*width],[1.767,.57,d*width],.031,strap);
  rod(k,[1.477,.504,d*width],[1.509,.511,d*width],.033,galvanized);
  k.box(0,.033,d*.298,.126,.113,.12,galvanized);
  k.box(0,.008,d*.284,.176,.047,.171,strap);
  k.box(.647,-.017,z,.038,.299,.043,frame);
  rod(k,[.387,.06,z],[.645,-.138,z],.019,frame);
}
export function* dray(k){
  k.box(0,0,0,.073,.073,offset*2+.064,strap);
  for(let j=0;j<9;j++){
    k.box(.014,.114,(j-4)*.078,1.346,.051,.076,
      [0x966848,0x885e46,0x80553b,0x815a43][j%4]);
  }
  for(const x of [-.541,-.038,.535])k.box(x,.067,0,.081,.058,.734,frame);
  for(const d of sides){
    side(k,d);
    const x=d*.657;
    for(const h of [.146,.365,.614,.853])k.box(x,h,0,.037,.039,.722,rail);
    k.box(x,.222,0,.046,.124,.713,0x876247);
    for(const z of [-.237,.259])k.box(x+d*.021,.222,z,.021,.037,.032,galvanized);
    yield;
  }
  k.box(.647,-.172,0,.053,.034,.732,rail);
  parcel(k);yield;
}
