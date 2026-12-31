import {frame} from './north-kimchaek-kit.js';
import {steps} from './north-pyongsong-steps.js';
import {side} from './north-pyongsong-windows.js';
import {engine} from './north-pyongsong-engine.js';
import {nose} from './north-pyongsong-nose.js';

const coal=0x1e262e,zinc=0x878980;
function contour(w,y,back,front,r){
  return [[-w+r,y,front],[w-r,y,front],[w,y,front-r],[w,y,-back+r],
    [w-r,y,-back],[-w+r,y,-back],[-w,y,-back+r],[-w,y,front-r]];
}
export function* coach(b,t){
  const {i,l,h,paint}=t;
  const top=h-(i===2?.252:i===1?.193:.297),sill=i===0?1.471:1.346;
  const rake=[.223,.063,.106][i];
  const shell=[
    [1.165,.341,l-.066,l-.094,.156,zinc],
    [1.224,.469,l,l,.147,paint],
    [1.224,1.139,l,l,.147,paint],
    [1.224,sill,l,l,.147,coal],
    [1.224,top,l-.04,l-rake,.149,i===0?coal:paint],
    [1.218,h-.126,l-.068,l-rake-.035,.156,paint],
    [1.171,h-.036,l-.117,l-rake-.099,.192,paint],
    [1.052,h,l-.209,l-rake-.189,.199]
  ];
  const rows=shell.map(a=>contour(...a));
  for(const [j,r]of rows.entries()){
    if(!j)continue;
    const below=rows[j-1];
    for(let m=0;m<8;m++){
      if(j<3&&(m===2||m===6))continue;
      const n=(m+1)%8;
      if(i===0&&m===6&&j<=4){
        const we=([x,y])=>[x,y,l-1.404];
        b.face(below[m],we(below[m]),we(r[m]),r[m],shell[j-1][5]);
        continue;
      }
      b.face(below[m],below[n],r[n],r[m],shell[j-1][5],null,.84);
    }
    if(j===rows.length-1)for(let m=1;m<7;m++)
      b.face(r[0],r[m],r[m+1],null,paint);
  }
  b.box(0,1.102,-.697,2.407,.11,2*l-1.628,coal);
  yield;
  const spec={...t,sill,top,rake};
  for(const s of [-1,1]){
    const q=frame(b,[1.224*s,0,0],-90*s);
    yield* side(q,spec,-s);
    if(s<0)yield* steps(q,spec);
    yield;
  }
  yield* engine(b,spec);
  yield* nose(b,spec);
}
