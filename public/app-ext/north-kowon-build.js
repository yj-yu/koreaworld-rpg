import {arcade} from './north-kowon-arcade.js';
import {lines,plants} from './north-kowon-lines.js';
import {kiosk} from './north-kowon-kiosk.js';
import {trees,branches} from './north-kowon-grove.js';
import {workshop} from './north-display-kit.js';
import {lot} from './north-kowon-row.js';
import {white} from './north-kowon-paint.js';
import {sashes} from './north-kowon-sashes.js';
import {entry} from './north-kowon-doors.js';
import {portals,landing} from './north-kowon-landing.js';
import {display} from './north-kowon-display.js';
import {walk} from './north-kowon-walk.js';

export function* build(T,read,steps,block){
  const k=workshop(T,256,white);
  const lots=[0,1,2,3].map(lot);
  for(const a of lots){
    k.place(a.x,a.y,a.z,0);
    k.box(0,a.roof+.255,0,a.w+.426,.147,a.d+.416,0xeaeffa);
  }
  const first=k.count;
  for(const [i,a]of lots.entries()){
    yield* sashes(k,a,i);
    yield* display(k,a,i);
    for(const u of portals(i)){
      steps.push(landing(k,a,i,u,read,block));
      entry(k,a,i,u);
      yield;
    }
  }
  yield* arcade(k,lots[0],block);
  yield* lines(k,lots);
  steps.push(yield* walk(k,read));
  yield* kiosk(k,read,block);
  const grove=yield* trees(k,read,block);
  const snow=k.count;
  for(const a of lots){
    k.place(a.x,a.y,a.z,0);
    k.box(0,a.roof+.212,0,a.w+.399,.074,a.d+.375,0x8e8b85);
  }
  yield* plants(k,lots);
  const leaves=k.count;
  yield* branches(k,grove);
  return {first,snow,leaves,g:k.finish()};
}
