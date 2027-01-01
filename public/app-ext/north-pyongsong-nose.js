import {frame} from './north-kimchaek-kit.js';
import {screen} from './north-pyongsong-screen.js';
import {lamps} from './north-pyongsong-lamps.js';

const tar=0x232629,chrome=0xcacbc2,rim=0x787f7c,yellow=0xe9a63a;
export function* nose(b,t){
  const {h,l,band,trim,sill,i,rake}=t;
  const q=frame(b,[0,0,l]);
  yield* screen(q,t);
  q.box(0,sill-.057,.025,2.239,.079,.061,chrome);
  q.box(0,sill-.138,.016,2.432,.086,.058,band);
  q.box(0,sill-.209,.023,2.424,.034,.041,trim);
  if(i)return yield* lamps(q,t);
  q.box(0,.795,.041,2.354,.382,.109,band);
  q.box(0,.753,.104,1.431,.265,.038,tar);
  for(let j=0;j<4;j++)q.box(0,.662+j*.061,.127,1.406,.025,.025,rim);
  yield;
  q.box(0,.512,.078,2.389,.224,.224,chrome);
  q.box(0,.457,.197,2.394,.059,.041,tar);
  q.box(-.12,.648,.21,.474,.155,.041,0x4d5850);
  q.box(-.12,.702,.237,.425,.014,.021,0xddd7bc);
  q.box(0,1.121,.053,.338,.084,.048,chrome);
  q.box(0,1.12,.081,.221,.025,.031,tar);
  for(const s of [-1,1]){
    q.box(s*.952,.779,.094,.402,.22,.11,tar);
    q.box(s*1.097,.773,.156,.069,.173,.036,yellow);
    for(let j=0;j<2;j++){
      const x=s*(.842+.15*j);
      q.box(x,.778,.148,.132,.152,.045,chrome);
      q.box(x,.782,.176,.117,.116,.027,j?0xd0ccb6:0xf9f7e4);
      for(let a=-2;a<=2;a++)q.box(x+a*.022,.786,.192,.008,.101,.01,0xd8d2bc);
    }
    q.box(s*.911,.54,.197,.205,.063,.039,0xf1d786);
    q.box(s*.834,h-.14,-rake+.002,.116,.051,.063,0xe5a138);
    yield;
  }
}
