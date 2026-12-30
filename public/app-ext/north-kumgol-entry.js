import {plaster,sides,snow} from './north-kumgol-blocks.js';
import {bulb} from './north-kumgol-glass.js';
import {metal} from './north-kumgol-paint.js';

export function hood(k,q,frost){
  const {x,y,z,tin}=q;
  k.place(x,y,z,90);
  if(!frost){
    for(const d of sides){
      const v=d*1.285;
      k.box(v,2.521,7.34,.12,.093,2.241,0x625d52);
      k.face([v,1.69,6.23],[v,2.41,7.796],[v,2.41,7.99],
        [v,1.503,6.23],0x725d4c);
      k.box(d*.841,1.181,6.29,.081,2.164,.12,0x955436);
    }
    k.box(0,2.481,7.381,3.244,.081,2.429,plaster);
    k.box(0,2.419,6.901,.44,.087,.336,0x635549);
    k.box(0,2.34,6.91,.354,.094,.257,0xf2e0ba,bulb);
    k.box(0,2.5,8.59,3.276,.179,.113,tin);
    k.box(-.502,1.25,6.283,.049,.233,.076,0xdeb879);
  }
  const r=frost?.045:0;
  k.face([-1.645,2.592+r,8.65],[1.645,2.592+r,8.65],
    [1.645,2.823+r,6.184],[-1.645,2.823+r,6.184],frost?snow:tin,frost?null:metal);
}
