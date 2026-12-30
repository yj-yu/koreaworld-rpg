import {strict as assert} from 'node:assert';
import {REGIONS} from '../public/journey/regional-pass/relay/directory.js';
import {loadRegion} from '../public/journey/regional-pass/relay/packs.js';
import {districtRows} from '../public/journey/regional-pass/access/packs.js';
import {atStop,KINDS,heading,metres} from '../public/journey/regional-pass/access/ranking.js';
import {nearby,routeFacilities} from '../public/journey/regional-pass/access/near.js';

let routes=0, stops=0, cards=0;
for(const region of REGIONS) {
  for(const route of await loadRegion(region)) {
    routes++;
    const rows=await districtRows(region,route.district,{stops:route.stops});
    const best=new Map();
    for(const [index,stop] of route.stops.entries()){
      stops++;
      const groups=atStop(rows,stop);
      const expected=nearby(rows,route.district,stop[2],stop[3]);
      for(const [k,kind] of KINDS.entries()) {
        const group=groups[k]??[];
        const actual=group.map(({row,score})=>{
          cards++;
          const [,,name,lat,lon]=row;
          const bearing=score?heading(stop[2],stop[3],lat,lon):0;
          return {kind,name,lat,lon,metres:metres(score),bearing};
        });
        assert.deepEqual(actual,expected.filter(p=>p.kind===kind),route.id);
        if(actual.length && (!best.has(kind)||actual[0].metres<best.get(kind).metres)){
          best.set(kind,{...actual[0],index});
        }
      }
    }
    assert.deepEqual(KINDS.map(k=>best.get(k)).filter(Boolean),routeFacilities(rows,route));
  }
}
assert.ok(routes&&stops&&cards);
console.log({routes,stops,cards});
