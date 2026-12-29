// The tap fills a long concrete trough. Downpipes, a shutter in the
// wing wall and the kitchen rack are small details inferred for the yard.
import {both} from './north-sepho-roofs.js';
import {span} from './north-sepho-plans.js';
import {rod} from './north-moorings.js';
import {gate} from './north-sepho-paint.js';

const rim=0xc6c6b2,stone=0x9b9d95,metal=0x617479,steel=0xb6c3c2;
const red=0x96412f;
function drink(k,s,z,block,tap){
  const x=s*11.103,pipe=s*11.628;
  for(const d of both){
    k.box(x,.173,z+1.247*d,.697,.528,.129,stone);
    k.box(x,.449,z+1.247*d,.728,.087,.139,rim);
    k.box(x+d*.336,.195,z,.093,.469,2.511,stone);
    k.box(x+d*.336,.456,z,.127,.091,2.652,rim);
  }
  const at=(a,b)=>[x+a,.377,z+b];
  k.face(at(-.312,-1.211),at(.312,-1.211),at(.312,1.211),at(-.312,1.211),0x608183);
  block(x,-.173,z,.773,2.63,.689);
  if(!tap)return;
  const u=z+.984;
  k.barrel(pipe,u,[[-.039,.066,metal],[.078,.066,metal],[.081,.038,steel],
    [.868,.038,metal],[.883,.054,metal],[.992,.054]],8);
  rod(k,[pipe,.931,u],[x,.931,u],.031,steel);
  k.box(pipe,1.029,u,.07,.093,.071,metal);
  k.box(pipe,1.097,u,.049,.054,.294,red);
  k.box(pipe,1.124,u-.117,.059,.053,.071,red);
  k.box(x,.856,u,.072,.205,.072,metal);
  k.box(x,.773,u,.093,.062,.095,steel);
  for(let i=0;i<11;i++){
    const v=1.167-i*.203+.045*Math.sin(i*2.73),d=.069+i%3*.092;
    k.face(at(-d,v),at(.194,v-.027),at(.069,v+.017),null,i%2?0x79989b:0x9caeae);
  }
}

function hatch(k,s,v){
  const u=(span-.031)*s;
  const p=(d,y)=>[u,y,v+d];
  k.face(p(-.933,.243),p(.933,.243),p(.933,2.427),p(-.933,2.427),0xcb8967,gate);
  for(const d of both){
    k.box(u,1.366,v+d*.972,.134,2.423,.127,0xe3d2b5);
    k.box(u-s*.027,1.153,v+d*.106,.182,.275,.04,metal);
    for(const h of [.701,2.098])k.box(u-.06*s,h,v+.781*d,.085,.083,.367,metal);
  }
  k.box(u,2.48,v,.167,.166,2.207,rim);
  k.box(u,.093,v,.361,.311,2.139,stone);
}

export function* water(k,q,block){
  for(const s of both){
    drink(k,s,-2.93,block,q.i===1);
    if(q.i===1){
      hatch(k,s,-6.516);
      const x=11.811*s,z=-8.523;
      k.box(x,1.734,z,.123,3.298,.13,steel);
      for(const h of [.462,1.837,3.149])k.box(x,h,z,.212,.088,.155,metal);
      rod(k,[x,.512,z],[x-.35*s,.167,z],.066,steel);
      k.box(x-.366*s,.047,z,.654,.121,.44,stone);
    }
    yield;
  }
}
