import assert from 'node:assert/strict';
import { planRegionalBuses, remapRoad } from '../public/traffic-ext/regional.js';

// The bus missed its northbound turn while the map was streaming. Its
// lane is 6.5 m from the road centre, beyond the ordinary 5 m snap.
function fixture() {
  const nodes = [[30,150],[130,150],[130,220],[30,50]].map(([x,z]) => [x,z,0,[]]);
  const edges = [], graph = { nodes, edges, edgeBuckets: new Map([[0,[]]]) };
  function add(u,v) {
    const id = edges.length, [x,z] = nodes[u], [X,Z] = nodes[v], L = Math.hypot(X-x,Z-z);
    const e = { u,v,id, L, kr:1, c:2, w:16, mx:(x+X)/2, mz:(z+Z)/2, pts:[x,z,X,Z], cumLen:[0,L], stopS:-1 };
    nodes[u][3].push(id); edges.push(e); graph.edgeBuckets.get(0).push(id);
    return e;
  }
  const back = add(1,0), from = add(0,1), turn = add(1,2), join = add(2,0);
  const north = add(0,3), south = add(3,0);
  const stops = [{x:35,z:90,name:'시청앞'}, {x:25,z:90,name:'맞은편'}];
  const old = e => ({ ...e, id:0, dead:1, u:0, v:0, pts:e.pts.slice() });
  const seq = [old(south),old(north)];
  seq[1].sn = stops[0].name;
  const bus = { edge:old(from), kro:{seq,loop:0}, kri:0, nx:old(turn), nf:old(from),
    motion:[81,3,0,0,111,0,156.5], lane:2, spawnN:7, turn:1 };
  return {graph,stops,bus,from,back,turn,join,north,south};
}

{
  const {graph,stops,bus,from,turn,join,north,south} = fixture();
  const { routes } = planRegionalBuses(graph,0,stops,bus);
  assert.equal(routes.length,1);
  assert.equal(bus.edge,from);
  assert.equal(bus.nx,null);
  assert.equal(bus.nf,null);
  assert.deepEqual(bus.motion,[81,3,0,0,111,0,156.5]);
  assert.equal(bus.lane,2);
  assert.equal(bus.spawnN,7);
  assert.ok(!from.b && !turn.b && !join.b, 'private connector cannot spawn other buses');
  assert.deepEqual(bus.kro.seq,[from,turn,join,north,south]);
  assert.equal(bus.kro.loop,3);
  assert.equal(bus.kro.seq[bus.kro.loop].sn,stops[0].name);
  for (let i=0;i<bus.kro.seq.length;i++) {
    const e = bus.kro.seq[i];
    assert.ok(!e.dead);
    assert.equal(e.v,(bus.kro.seq[i+1] ?? bus.kro.seq[bus.kro.loop]).u);
  }
}
for (const change of [e => e.pts.reverse(), e => e.w++, e => e.c++, e => e.pts[2]++]) {
  const {graph,stops,bus,from} = fixture(), before = bus.edge;
  change(from);
  planRegionalBuses(graph,0,stops,bus);
  assert.equal(bus.edge,before,'a changed road needs the normal remap');
}
// A far edge was evicted, but the current stretch and next stop remain.
// Keep the usable part without importing any retired edge into the loop.
{
  const {graph,stops,bus,from,turn,join,north} = fixture();
  const old = e => ({ ...e, dead:1 });
  bus.kro.seq = [bus.edge, old(turn), old(join), bus.kro.seq[1], old({...north,w:12})];
  planRegionalBuses(graph,0,stops,bus);
  assert.deepEqual(bus.kro.seq.slice(0,4),[from,turn,join,north]);
  assert.ok(bus.kro.seq.every(e => !e.dead));
}
// An outer lane can be more than 5 m from the centre and closer to a
// parallel side street. Keep the directed match and its progress even if
// the rebuilt graph gave its old id to the opposite direction.
{
  const { graph, bus, from, back } = fixture();
  const car = { edge:bus.edge, lane:2, motion:[81,3,0,0,111,0,156.5,1,0] };
  const before = car.motion.slice();
  assert.equal(car.edge.id, back.id);
  const side = { ...from, id:graph.edges.length, pts:[30,157,130,157], mz:157 };
  graph.edges.push(side);
  graph.edgeBuckets.get(0).push(side.id);
  assert.equal(remapRoad(graph,0,car),from);
  graph.edgeBuckets.get(0).pop();
  graph.edges.pop();
  assert.deepEqual(car.motion,before);
  assert.equal(remapRoad(graph,from.id+1,car),undefined,'skip the fixed graph');
  car.isBus = true;
  assert.equal(remapRoad(graph,0,car),undefined,'an empty bus still needs a live route');
  from.b = true;
  assert.equal(remapRoad(graph,0,car),from);
  car.isBus = false;
  for (const change of [{dead:1}, {ow:true}, {c:4}, {w:12}, {pts:back.pts}]) {
    graph.edges[from.id] = { ...from, ...change };
    assert.equal(remapRoad(graph,0,car),undefined);
    assert.deepEqual(car.motion,before);
  }
  car.motion[6] = 151;
  graph.edges[from.id] = { ...from, pts:[20,150,120,150], mx:70 };
  assert.equal(remapRoad(graph,0,car),graph.edges[from.id]);
  assert.equal(car.motion[0],91,'reproject if the road really changed');
}
{
  const {graph,from,back} = fixture();
  const car = {motion:[0,0,0,0,100,0,154.9,1,0]};
  assert.equal(remapRoad(graph,0,car),from);
  assert.equal(car.motion[0],70);
  car.motion[7] = -1;
  assert.equal(remapRoad(graph,0,car),back);
  assert.equal(car.motion[0],30);
  car.motion[6] = 155;
  assert.equal(remapRoad(graph,0,car),undefined);
  car.motion[6] = 150;
  car.isBus = true;
  assert.equal(remapRoad(graph,0,car),undefined,'a bus without a rider still needs a service');
  assert.equal(car.motion[0],30);
  back.b = true;
  assert.equal(remapRoad(graph,0,car),back);
}
{
  const {graph,from} = fixture();
  const car = {edge:{...from,dead:1,ys:[2,2]},motion:[70,0,0,0,100,0,155.25,1,0]};
  for (const ys of [undefined,[2],[2,8]]) {
    from.ys = ys;
    assert.equal(remapRoad(graph,0,car),undefined,'no wider snap onto a different deck');
  }
  from.ys = [2,2];
  assert.equal(remapRoad(graph,0,car),from);
  assert.equal(car.motion[0],70);
}
console.log('[PASS] boarded bus recovers its stop after road turnover without teleport or U-turn');
