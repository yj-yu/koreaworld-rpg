import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { capitalIndex, railIndex, nearestDoor, railTime, trainOrders, fieldTrips } from '../public/god/introductions/field-metro.js';
import { trailOptions, planTrail, relaxTrail } from '../public/god/introductions/field-itinerary.js';
import { sight } from '../public/god/introductions/field-course.js';

const city = JSON.parse(readFileSync(new URL('../public/data/subway-stations.json', import.meta.url)));
const capital = capitalIndex(city);
const point = x => ({ lat: 37.56, lon: 126.97 + x / 88000 });
function line(ids, line) { return { line, stops: ids.split('') }; }
function tiny(services) {
  const ids = [...new Set(services.flatMap(s => s.stops))].sort();
  const stations = ids.map((id,i) => {
    const p = point(i * 350);
    return { id, ...p, exits: [[p.lat, p.lon, 0, '1'], [p.lat, p.lon + .0003, 90, '2']] };
  });
  return railIndex({ stations, services, lines: {} });
}

test('Line 2 wraps City Hall and Line 6 does not reverse the Eungam loop', () => {
  const ring = tiny([line('ABCDA','2')]);
  const trip = (net,a,b) => fieldTrips(net, net.stations.get(a), net.stations.get(b), { limit: 30, changes: 0 });
  assert.equal(trip(ring,'D','B').plans[0].stops, 2);
  assert.equal(trip(ring,'D','A').plans[0].stops, 1);
  const fork = tiny([line('ABCADE','6')]);
  assert.deepEqual(trainOrders(line('ABCADE','6')), ['EDABCADE'.split('')]);
  // From the end of the loop the train continues down the trunk.
  // Reaching its first branch stop again requires reboarding at A.
  assert.equal(trip(fork,'C','B').reason, 'changes');
  const around = fieldTrips(fork, fork.stations.get('C'), fork.stations.get('B'), { limit: 30, changes: 1 });
  assert.deepEqual(around.plans[0].legs.map(l => l.stations), [['C','A'], ['A','B']]);
  assert.deepEqual(trip(fork,'D','C').plans[0].legs[0].stations, ['D','A','B','C']);
  assert.deepEqual(trip(fork,'B','E').plans[0].legs[0].stations, ['B','C','A','D','E']);
});

test('two branches with one line number need a real transfer and excluded stations still allow through travel', () => {
  const net = tiny([line('ABCD','5'), line('ABEF','5')]);
  const from = net.stations.get('D'), to = net.stations.get('F');
  assert.equal(fieldTrips(net, from, to, { limit: 30, changes: 0 }).reason, 'changes');
  const best = fieldTrips(net, from, to, { limit: 30, changes: 1 }).plans[0];
  assert.equal(best.changes, 1);
  assert.equal(best.legs[0].stations.at(-1), 'B');
  const change = fieldTrips(net, from, to, { limit: 30, closed: new Set(['B']) }).plans[0];
  assert.equal(change.legs[0].stations.at(-1), 'A');
  assert.equal(change.stops, 6);
  assert.equal(fieldTrips(net, from, to, { limit: 30, closed: new Set(['D']) }).reason, 'start');
  assert.equal(fieldTrips(net, from, to, { limit: 30, closed: new Set(['F']) }).reason, 'exit');
});

// Enumerate every combination of train and stop, without prefix pruning.
function oracle(net, from, to, options) {
  const { changes, closed, limit } = options;
  const answers = [];
  function visit(origin, at, access, rides, stops) {
    if (origin !== at && rides) {
      const exit = nearestDoor(net.stations.get(at), to);
      if (exit.metres <= limit) {
        const walk = access + exit.metres;
        answers.push({ walk, stops, changes: rides - 1, seconds: railTime(walk, stops, rides) });
      }
    }
    if (rides > changes) return;
    for (const { order } of net.runs) {
      for (let i = 0; i < order.length; i++) {
        if (order[i] !== at) continue;
        for (let j = i+1; j < order.length; j++) {
          const next = order[j];
          if (next !== at && !closed.has(next)) visit(origin, next, access, rides + 1, stops + j - i);
        }
      }
    }
  }
  for (const station of net.stations.values()) {
    const door = nearestDoor(station, from);
    if (door.metres <= limit && !closed.has(station.id)) visit(station.id, station.id, door.metres, 0, 0);
  }
  return answers;
}

test('all three criteria agree with independent enumeration when entry and exit sets overlap', () => {
  const net = tiny([line('ABC','1'), line('BDE','1'), line('CE','3'), line('EF','4')]);
  for (const x of [0,200,655]) for (const z of [112,710,1680]) {
    for (const changes of [0,1,2]) for (const limit of [220,800]) {
      for (const closed of [new Set(), new Set(['B'])]) {
        const options = { limit, changes, closed };
        const rows = oracle(net, point(x), point(z), options);
        const trips = fieldTrips(net, point(x), point(z), options);
        assert.equal(!!rows.length, !!trips.plans.length);
        if (!rows.length) continue;
        for (const goal of ['time','walk','changes']) {
          const found = trips.plans.find(p => p.goals.includes(goal));
          const best = rows.sort((a,b) => (goal === 'time' ? 0 : a[goal] - b[goal]) ||
            a.seconds - b.seconds || a.walk - b.walk)[0];
          assert.notEqual(found.start.id, found.exit.id);
          assert.ok(Math.abs(found.seconds - best.seconds) < .00001);
          assert.equal(found.changes, best.changes);
          assert.equal(found.walk, best.walk);
        }
      }
    }
  }
});

test('Seoul to Gangnam returns valid stops, branches and entrance references in the playable network', () => {
  const a = capital.stations.get('seoul-stn'), b = capital.stations.get('gangnam');
  const result = fieldTrips(capital, a, b);
  assert.ok(result.plans.some(p => p.changes === 0));
  assert.ok(result.plans.some(p => p.changes === 1));
  for (const plan of result.plans) {
    let id = plan.start.id;
    for (const leg of plan.legs) {
      assert.equal(leg.stations[0], id);
      assert.equal(leg.stations[1], leg.direction);
      assert.ok(capital.runs.some(run => run.line === leg.line && run.service === leg.service &&
        run.order.some((_, i) => leg.stations.every((s,j) => s === run.order[i+j]))));
      id = leg.stations.at(-1);
    }
    assert.equal(id, plan.exit.id);
    assert.equal(plan.walk, sight(a, plan.start.place).metres + sight(b,plan.exit.place).metres);
    for (const end of [plan.start,plan.exit]) {
      const door = capital.stations.get(end.id).exits[end.index];
      assert.equal(end.ref, door[3]);
      assert.ok(end.metres <= 1200);
    }
  }
  assert.equal(fieldTrips(capital, a, b, { changes: -1 }), null);
  assert.equal(fieldTrips(capital, a, b, { limit: Infinity }), null);
  assert.equal(fieldTrips(capital, null, b), null);
});

test('every useful combination of access distance, changes and travel time survives station pruning', async () => {
  const net = tiny([line('ABC','1'), line('BDE','1'), line('CE','3'), line('EF','4')]);
  for (const x of [19, 480, 945]) for (const y of [583, 1231, 1700]) {
    for (const closed of [new Set(),new Set(['B'])]) {
      const settings = { limit: 720, changes: 2, closed };
      const from = point(x), to = point(y);
      const [choices] = await trailOptions(net,[from,to],settings);
      const rail = choices.slice(1);
      const rows = oracle(net,from,to,settings).map(r => ({
        walk: Math.ceil(r.walk), changes: r.changes, seconds: railTime(Math.ceil(r.walk),r.stops,r.changes+1),
      }));
      for (const r of rows) assert.ok(rail.some(a => a.walk <= r.walk && a.changes <= r.changes &&
        a.seconds <= r.seconds));
      for (const a of rail) assert.ok(rows.some(r => r.walk === a.walk && r.seconds === a.seconds &&
        r.changes === a.changes));
    }
  }
});

function step(walk, stops = 0, changes = 0) {
  const entries = stops ? 1 : 0;
  return { walk, stops, changes, entries, seconds: railTime(walk,stops,entries + changes) };
}
const choices = [
  [step(2200), step(390,3,1), step(750,3), step(120,12)],
  [step(790), step(80,4), step(40,2,1)],
  [step(3000), step(930,2), step(180,5,1)],
];

test('whole trail objectives agree with the full product across budgets and forced modes', () => {
  for (const walk of [1000,1800,6000]) for (const changes of [0,1,3]) {
    for (const entries of [0,2,3]) for (const minutes of [40,90]) {
      for (const modes of [[], ['auto','walk'], ['rail','rail']]) {
        const all = [];
        for (const a of choices[0]) for (const b of choices[1]) for (const c of choices[2]) {
          const list = [a,b,c];
          if (list.some((x,i) => modes[i] === 'rail' && !x.entries || modes[i] === 'walk' && x.entries)) continue;
          const total = key => list.reduce((n,x) => n + x[key],0);
          if (total('walk') > walk || total('changes') > changes ||
              total('entries') > entries || total('seconds') > minutes * 60) continue;
          all.push(total);
        }
        for (const goal of ['walk','changes','entries','seconds']) {
          const { plans } = planTrail(choices,{ goal,walk,changes,entries,minutes,modes });
          assert.equal(!!plans.length,!!all.length);
          if (!all.length) continue;
          assert.ok(Math.abs(plans[0][goal] - Math.min(...all.map(f => f(goal)))) < 1e-8);
          for (const plan of plans) {
            assert.ok(all.some(f => f('walk') === plan.walk && f('entries') === plan.entries &&
              f('changes') === plan.changes && Math.abs(f('seconds') - plan.seconds) < 1e-8));
          }
        }
      }
    }
  }
});

test('recovery changes one constraint and suggests the smallest workable integer limit', () => {
  const modes = ['rail','walk','rail'];
  const settings = { modes, entries: 1, walk: 5000 };
  assert.equal(planTrail(choices,settings).failed,2);
  assert.deepEqual(relaxTrail(choices,settings), [
    { key:'entries', value:2 }, { key:'mode', value:0 }, { key:'mode', value:2 },
  ]);
  for (const key of ['walk','minutes','changes','entries']) {
    const constrained = { modes, [key]:0 };
    if (key === 'changes') constrained.walk = 1100;
    const fix = relaxTrail(choices,constrained).find(f => f.key === key);
    assert.ok(fix);
    assert.ok(planTrail(choices,{ ...constrained, [key]:fix.value }).plans.length);
    assert.equal(planTrail(choices,{ ...constrained, [key]:fix.value - 1 }).plans.length,0);
  }
  assert.deepEqual(modes,['rail','walk','rail']);
});

test('invalid points, cancellation and missing stations never produce a partial trail', async () => {
  const net = tiny([line('ABC','2')]);
  for (const list of [[],[point(1)],[null,point(0)]]) assert.equal(await trailOptions(net,list),null);
  let live = true;
  const points = [point(0),point(400),point(900)];
  assert.equal(await trailOptions(net,points,{ active: () => live, progress: () => { live = false; } }),null);
  const rows = await trailOptions(net,points,{ closed: new Set('ABC') });
  assert.equal(planTrail(rows).plans[0].entries,0);
  assert.equal(planTrail(rows,{ modes:['rail'] }).failed,0);
});
