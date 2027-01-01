import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { separateJeongeup } from '../scripts/bus/cities/jeongeup-branches.mjs';
import { officialRoutes } from '../scripts/bus/lib.mjs';
import { joinTiles, dayOf, departures } from '../public/traffic-ext/bus-net.js';

const read = name => JSON.parse(readFileSync(new URL('../'+name+'.json',import.meta.url)));
const pairs = [
  ['018','195','151-5','151',['09:55','12:12','15:45'],['08:10']],
  ['024','197','151-5','151',['18:15'],['11:40']],
  ['078','348','151','151-2',['08:53'],['14:18']],
  ['113','456','232','232-1',['08:18','09:44','11:55','16:09','17:44'],['07:19','18:54']]
];
const key = code => 'je309000'+code;
const registry = officialRoutes().filter(r=>r.city==='정읍시');

test('Jeongeup suffixes keep exact origin calls and the same estimated intermediate stops',()=>{
  const city = read('data/bus/routes/jeolla/jeongeup');
  const phone = read('public/data/regional-transit/kr-jeolla-jeongeup');
  const tiles = ['-1_26','-1_27','-2_26','-2_27','0_26','0_27','1_27'];
  const game = joinTiles(tiles.map(id=>read('public/bus/jeolla/t_'+id)));
  for (const [a,b,first,second,x,y] of pairs) {
    const lines = [a,b].map(code=>city.routes.find(r=>r.id===key(code)));
    assert.deepEqual(lines[0].stops,lines[1].stops);
    const [u,v] = [0,-1].map(i=>city.stops[lines[0].stops.at(i)][0]);
    for (const [index,r] of lines.entries()) {
      const times = index ? y : x;
      assert.equal(r.no,index ? second : first);
      assert.deepEqual(r.est,['stops']);
      assert.deepEqual(r.wd,times);
      const rows = registry.filter(t=>t.fromId===u && t.toId===v && t.no===r.no);
      assert(rows.some(t=>'je'+t.id===r.id));
      const pack = phone.routes.find(t=>t.id==='jeongeup-'+r.id);
      const tile = game.get('jeongeup:'+r.id);
      assert.equal(tile.no,r.no);
      assert.equal(pack.name,r.no);
      assert.equal(pack.orderEstimated,true);
      for (const [day,wd] of [['wd',1],['sat',6],['sun',0]]) {
        const all = rows.flatMap(t=>{
          const [start,end,count] = t[day];
          assert(count===1 ? start===end : count===2 && start<end);
          return [start,end].slice(0,count);
        });
        assert.deepEqual(all.sort(),times);
        assert.deepEqual(dayOf(pack.service,wd),times);
        assert.deepEqual(departures(dayOf(tile,wd)),times.map(t=>60*Number(t.slice(0,2))+Number(t.slice(3))));
      }
    }
    assert.deepEqual(game.get('jeongeup:'+key(a)).stops,game.get('jeongeup:'+key(b)).stops);
  }
});

test('An ambiguous sibling, a changed count or a missing day leaves the pooled list untouched',()=>{
  const raw = registry.filter(row=>['309000024','309000197'].includes(row.id));
  function result(change) {
    const rows=structuredClone(raw);
    const {fromId,toId,from,to} = rows[0];
    const line = {id:key('024'),no:'151-5',from,to,wd:['11:40','18:15'],stops:[{id:fromId},{id:toId}]};
    const routes = [line];
    change(rows,line);
    const before = structuredClone(routes);
    separateJeongeup(routes,new Map([[line,rows]]));
    return {routes,before};
  }
  const pass = result(()=>{});
  assert.deepEqual(pass.routes.map(r=>r.wd),[['18:15'],['11:40']]);
  for (const change of [
    r=>r[1].sun=null, r=>r[1].sat[2]=3, r=>r[1].fromId+='-other',
    r=>r[1].no='150', r=>r.push(r[1]), (_,r)=>r.turn=1,
    (_,r)=>r.est=['hours'], (_,r)=>r.wd.push('21:00')
  ]) {
    const {routes,before} = result(change);
    assert.deepEqual(routes,before);
  }
});
