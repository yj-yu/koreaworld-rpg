import assert from 'node:assert/strict';
import {shift, inspect, washLine, bestLine, dispatch, bestRoute, depot, report, bins}
  from '../public/journey/fair/reuse/dishes/shift.js';

function* permutations(ids) {
  if (!ids.length) yield [];
  for (const id of ids) {
    for (const suffix of permutations(ids.filter(n=>n!==id))) yield [id,...suffix];
  }
}

// Independent reference for the two stages. Each combination of gaps
// between adjacent stalls is a possible set of trips.
function minimumWash(game, prefix) {
  const free = game.racks.map((_,i)=>i).filter(i=>!prefix.includes(i));
  let best = Infinity;
  for (const rest of permutations(free)) {
    let wet=0, dry=0;
    for (const id of [...prefix,...rest]) {
      wet += game.racks[id].wash;
      dry = Math.max(dry,wet)+game.racks[id].dry;
    }
    best = Math.min(best,dry);
  }
  return best;
}

function minimumReturn(game, ready) {
  let best = Infinity;
  const distance = (a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
  for (const order of permutations(game.racks.map((_,i)=>i))) {
    for (let cuts=0;cuts<2**(order.length-1);cuts++) {
      let time=0, load=0, duration=0, pos=game.start;
      for (let i=0;i<order.length;i++) {
        const id=order[i];
        const rack=game.racks[id];
        load += rack.size;
        if (load > game.capacity) {
          time=Infinity;
          break;
        }
        time=Math.max(time,ready[id]);
        duration += 1+distance(pos,rack.pos);
        pos=rack.pos;
        if ((cuts & (1<<i)) || i===order.length-1) {
          time += duration+distance(pos,game.start);
          duration=0;
          load=0;
          pos=game.start;
        }
      }
      best=Math.min(best,time);
    }
  }
  return best;
}

let improved=0;
for (const level of [1,2,3]) {
  for (let month=1; month<=12; month++) {
    const seed=month*12347;
    const game=shift(seed,level,month);
    const choices=game.items.map(i=>i.action);
    assert.deepEqual(new Set(choices),new Set(bins));
    assert.deepEqual(shift(seed,level,month),game);
    assert.equal(new Set(game.racks.map(r=>r.booth)).size,game.racks.length);
    assert.equal(inspect(game,choices).waiting,0);
    assert.equal(inspect(game,[]).waiting,choices.length);
    assert.throws(()=>inspect(game,[bins.find(b=>b!==choices[0])]));
    assert.equal(game.racks.flatMap(r=>r.pieces).length,game.items.length);

    const line=bestLine(game);
    assert.equal(line.end,minimumWash(game,[]));
    assert.equal(bestLine(game,[1,0]).end,minimumWash(game,[1,0]));
    for (const [i,row] of line.rows.entries()) {
      assert.ok(row.transfer>=row.wet);
      assert.ok(row.transfer>=(line.rows[i-1]?.dry||0));
      assert.equal(line.ready[row.id],row.dry);
    }
    const delivery=bestRoute(game,line.ready);
    assert.equal(delivery.end,minimumReturn(game,line.ready));
    assert.ok(delivery.complete);
    for (const trip of delivery.trips) {
      assert.ok(trip.weight<=game.capacity);
      for (const stop of trip.stops) assert.ok(trip.leave>=line.ready[stop.id]);
    }
    for (let i=0;i<delivery.path.length;i++) {
      const prefix=delivery.path.slice(0,i);
      const fromHere=bestRoute(game,line.ready,prefix);
      assert.equal(fromHere.end,delivery.end);
      assert.deepEqual(fromHere.path.slice(0,i),prefix);
    }
    const single=line.order.flatMap(id=>[id,depot]).slice(0,-1);
    if (dispatch(game,line.ready,single).end>delivery.end) ++improved;
    assert.equal(report(game,choices,0,line.order,delivery.path).stars,3);
    assert.equal(report(game,choices,1,line.order,delivery.path).stars,2);
    assert.throws(()=>report(game,choices,0,line.order,[]));
    assert.throws(()=>report(game,choices.slice(0,-1),0,line.order,delivery.path));
    assert.throws(()=>report(game,choices,0,[],delivery.path));
    assert.throws(()=>washLine(game,[2,2]));
    assert.throws(()=>washLine(game,[42]));
    assert.throws(()=>dispatch(game,[],[]));
    assert.throws(()=>dispatch(game,line.ready,[0,0]));
    assert.throws(()=>dispatch(game,line.ready,[depot]));
    assert.throws(()=>dispatch(game,line.ready,line.order));
  }
}
assert.ok(improved>0);
console.log('Dish returns: optimized wash and dispatch matched exhaustive searches in all months and levels');
