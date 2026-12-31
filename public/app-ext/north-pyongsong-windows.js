import {cloth,glass} from './north-pyongsong-paint.js';
import {skirt} from './north-pyongsong-skirt.js';
const iron=0x1b2026,pale=0xc7c6be;
export function* side(q,t,f){
  const {l,paint,h,i,trim,band,sill,top}=t;
  yield* skirt(q,t,f);
  const belt=sill+.141;
  const hold=!i&&f===1?1.297:0;
  q.box(-hold/2,sill-.019,.007,2*l-.362-hold,.248,.041,band);
  q.box(-hold/2,sill-.078,.033,2*l-.334-hold,.033,.02,trim);
  q.box(-hold/2,belt+.023,.013,2*l-.334-hold,.068,.032,pale);
  q.box(0,top+.021,.011,2*l-.36,.049,.038,i===0?iron:band);
  const a=-l+.212,end=l-1.386,n=i===2?6:7;
  const width=(end-a)/n,base=belt+.068;
  for(let j=0;j<=n;j++){
    if(j===n&&f===1&&i===0)break;
    const x=j===n?end:a+j*width,y=j===n?l-.438:x+width;
    const u=.043+x,v=y-.037,glint=j===n?glass:
      (i+j)%7===6?[391,4,114,98]:cloth;
    q.face([u*f,base,.014],[v*f,base,.014],[v*f,top-.05,.014],[u*f,top-.05,.014],
      j%4===0?0xdeddee:0xffffff,glint);
    q.box(x*f,(top+base)/2,.017,.06,top-base+.072,.041,i===0?iron:paint);
    if(j!==n||f===-1){
      const z=(u+v)*f/2,w=v-u;
      q.box(z,top-.371,.028,w,.038,.024,iron);
      q.box(z,top-.359,.041,w,.012,.017,pale);
      q.box(z+.055,top-.212,.025,.019,.301,.024,pale);
    }
    if(j<n&&j%3===0)q.box((u+.16)*f,1.238,.049,.126,.059,.034,0xd66b18);
    yield;
  }
  q.box(0,h-.091,.009,2*l-.548,.028,.065,pale);
}
