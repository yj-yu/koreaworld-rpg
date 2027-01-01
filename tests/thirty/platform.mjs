import test from 'node:test';
import assert from 'node:assert/strict';
import {layout,walk,trip,blank,inspect,solution,tile} from '../../public/journey/thirty/platform/path.js';
import {sites} from '../../public/journey/thirty/platform/sites.js';
import {workshop} from '../../public/journey/thirty/platform/session.js';

const pedestrian = {id:'A',pace:3,at:0,due:10};
const signal = {cycle:19,open:8,offset:4};
const lift = {cycle:17,ride:5,offset:8};

test('signal permits the full walk up to the boundary, then requires a fresh window',()=>{
  const site = {signal};
  assert.equal(walk(site,'~',4,pedestrian).arrival,7);
  assert.equal(walk(site,'~',9,pedestrian).arrival,12);
  assert.equal(walk(site,'~',10,pedestrian).arrival,26);
  assert.equal(walk(site,'~',11,pedestrian).delay,12);
  assert.equal(walk(site,'~',23,pedestrian).delay,0);
  assert.equal(walk(site,'~',0,pedestrian).delay,4);
  assert.equal(walk(site,'~',0,{pace:9}),null);
});

test('lift departs exactly at the offset, including after several cycles',()=>{
  const site = {lift};
  assert.equal(walk(site,'=',7,pedestrian).arrival,13);
  assert.equal(walk(site,'=',8,pedestrian).arrival,13);
  assert.equal(walk(site,'=',9,pedestrian).arrival,30);
  assert.equal(walk(site,'=',59,pedestrian).arrival,64);
});

test('edge costs preserve FIFO for every pace used by the puzzles',()=>{
  const paces = new Set(sites.flatMap(s=>s.riders.map(r=>r.pace)));
  for (const pace of paces) {
    for (const ground of ['.','^','~','=']) {
      let last = -Infinity;
      for (let i=0;i<120;i++) {
        const step = walk({signal,lift},ground,i,{pace});
        assert.ok(step.arrival>=last);
        assert.equal(step.arrival,i+step.travel+step.delay);
        last = step.arrival;
      }
    }
  }
});

test('the same stair adds three seconds or blocks a level-only route',()=>{
  const site = layout({map:['A1a']});
  assert.equal(trip(site,[0],pedestrian,false).arrival,Infinity);
  assert.equal(trip(site,[1],pedestrian,false).arrival,9);
  const pram = {...pedestrian,flat:true};
  assert.equal(trip(site,[1],pram,false).arrival,Infinity);
  assert.equal(trip(site,[2],pram,false).arrival,6);
});

test('a longer detour can beat the lift even though it has more edges',()=>{
  const site = layout({map:['A=a','...'],lift});
  const path = trip(site,[],pedestrian,false);
  assert.deepEqual(path.steps.map(s=>s.cell),[3,4,5,2]);
  assert.equal(path.arrival,12);
  assert.equal(path.ok,false);
  assert.equal(trip(site,[],pedestrian,true).ok,true);
});

test('holding a bus never postpones another operator’s connection',()=>{
  const site = layout({map:['A..a']});
  const rider = {...pedestrian,due:8,connection:true};
  assert.equal(trip(site,[],rider,true).due,8);
  assert.equal(trip(site,[],rider,true).ok,false);
  assert.equal(trip(site,[],{...rider,due:9},false).ok,true);
});

test('no row wrap, diagonal hop or blocked tile can make a false route',()=>{
  const site = layout({map:['##A','a##']});
  assert.deepEqual(site.neighbours[2],[]);
  assert.equal(trip(site,[],pedestrian,true).arrival,Infinity);
  const diagonal = layout({map:['A#','#a']});
  assert.deepEqual(trip(diagonal,[],pedestrian,true).steps,[]);
});

test('all sites have exactly one source and destination for each rider',()=>{
  assert.equal(sites.length,8);
  for (const raw of sites) {
    const site = layout(raw);
    assert.ok(raw.map.every(row=>row.length===site.width));
    assert.deepEqual(site.plots,site.plots.map((_,i)=>String(i+1)));
    for (const {id} of site.riders) {
      assert.equal(site.cells.split(id).length,2);
      assert.equal(site.cells.split(id.toLowerCase()).length,2);
    }
    if (site.cells.includes('~')) assert.ok(site.signal.open<site.signal.cycle);
    if (site.cells.includes('=')) assert.ok(site.lift.ride>0);
  }
});

// Reference search expands each reachable cell at each second. Unlike the
// production algorithm this explicitly includes waiting and multiple
// arrivals at a single tile. Bound the horizon at the bus departure.
function reachable(site,plan,rider,hold) {
  const end = rider.due + (hold && !rider.connection ? 30 : 0);
  const front = Array.from({length:end+1},()=>new Set());
  front[rider.at].add(site.cells.indexOf(rider.id));
  for (let now=rider.at;now<=end;now++) {
    for (const cell of front[now]) {
      if (site.cells[cell]===rider.id.toLowerCase()) return now;
      front[now+1]?.add(cell);
      for (const next of site.neighbours[cell]) {
        const ground = tile(site,plan,next);
        if (ground==='x' || (rider.flat && ground==='^')) continue;
        let time = rider.pace;
        if (ground==='^') time += 3;
        if (ground==='=') {
          if ((now-site.lift.offset)%site.lift.cycle) continue;
          time = site.lift.ride;
        }
        if (ground==='~') {
          const {cycle,open,offset} = site.signal;
          const start = offset+Math.floor((now-offset)/cycle)*cycle;
          if (now+time>start+open) continue;
        }
        front[now+time]?.add(next);
      }
    }
  }
  return Infinity;
}

const materials = [[3,2],[4,2],[4,3],[5,4],[6,4],[5,4],[6,4],[6,4]];
for (const [level,raw] of sites.entries()) {
  test('site '+(level+1)+' has distinct accessible solutions on both clocks',()=>{
    const site = layout(raw);
    for (const hold of [false,true]) {
      const empty = blank(site);
      assert.equal(inspect(site,empty,hold).solved,false);
      const best = solution(site,empty,hold);
      assert.equal(best.cost,materials[level][Number(hold)]);
      const report = inspect(site,best.plan,hold);
      assert.ok(report.solved);
      assert.equal(report.reached,site.riders.length);
      for (const path of report.trips) {
        assert.equal(path.arrival,reachable(site,best.plan,path.rider,hold));
        let previous = path.start;
        let time = path.rider.at;
        for (const step of path.steps) {
          assert.equal(step.from,previous);
          assert.ok(site.neighbours[previous].includes(step.cell));
          assert.equal(step.arrival,time+step.delay+step.travel);
          if (path.rider.flat) assert.notEqual(step.ground,'^');
          previous = step.cell;
          time = step.arrival;
        }
        assert.equal(previous,path.end);
        assert.equal(time,path.arrival);
      }
    }
  });
}

test('impossible budgets give no hint, overbudget plans are never solved',()=>{
  const site = layout({...sites[0],budget:1});
  assert.equal(solution(site,blank(site),false),null);
  assert.equal(inspect(site,[2,2],false).solved,false);
});

test('after a wrong first build, a sequence of legal hints survives reload at each step',()=>{
  for (let i=0;i<8;i++) for (const hold of [false,true]) {
    let game = workshop(i,hold);
    assert.ok(game.edit(0,1));
    for (let n=0;!game.result && n<12;n++) {
      const {i:plot,value} = game.recommend();
      assert.ok(game.edit(plot,value));
      const copy = workshop(i,hold,JSON.parse(JSON.stringify(game.draft)));
      assert.ok(copy.restored);
      assert.deepEqual(copy.report,game.report);
      game = copy;
    }
    assert.ok(game.result);
    assert.equal(game.result.seconds,game.report.seconds);
    assert.equal(game.recommend(),null);
    assert.deepEqual(game.alternate,inspect(game.site,game.plan,!hold));
  }
});

test('budget repair removes excess cost first and cannot silently clear another plot',()=>{
  const game = workshop(0,false);
  assert.ok(game.edit(0,2));
  assert.ok(game.edit(1,1));
  assert.equal(game.edit(1,2),false);
  assert.deepEqual(game.plan,[2,1]);
  const hint = game.recommend();
  assert.equal(hint.i,0);
  assert.equal(hint.value,1);
  assert.ok(game.edit(hint.i,hint.value));
  assert.ok(game.edit(1,2));
  assert.equal(game.result.moves,4);
});

test('undo, replay, branch and reset keep the plan and path cursor consistent',()=>{
  const game = workshop(0,false);
  game.edit(0,1);
  game.edit(1,2);
  game.travel(999);
  assert.equal(game.tick,6);
  game.select(1);
  assert.equal(game.tick,0);
  assert.ok(game.rewind(-1));
  assert.equal(game.result,null);
  const copy = workshop(0,false,game.draft);
  assert.equal(copy.focus,1);
  assert.ok(copy.redo);
  assert.ok(copy.rewind(1));
  assert.ok(copy.result);
  copy.rewind(-1);
  copy.edit(1,1);
  assert.equal(copy.redo,false);
  copy.reset();
  assert.deepEqual(copy.plan,[0,0]);
  assert.equal(copy.undo,false);
  assert.equal(copy.redo,false);
});

test('history truncation still restores moves and permits 71 reversals',()=>{
  const game = workshop(0,false);
  for (let i=0;i<100;i++) assert.ok(game.edit(0,i%2+1));
  const copy = workshop(0,false,game.draft);
  assert.ok(copy.restored);
  assert.equal(copy.draft.turns,100);
  let n = 0;
  while (copy.rewind(-1)) n++;
  assert.equal(n,71);
});

test('malformed drafts do not partially restore a plan',()=>{
  const game = workshop(0,false);
  game.edit(0,1);
  const draft = game.draft;
  for (const delta of [
    {level:1},{hold:true},{position:-1},{person:3},{v:2},{turns:0},
    {stack:[]},{stack:[null,null]},{stack:[[0,0],[2,2]]},
    {stack:[[0,0],[0,0]]},{stack:[[0,0],[1,2]]},{stack:[[0,0],[3,0]]}
  ]) {
    const copy = workshop(0,false,{...draft,...delta});
    assert.equal(copy.restored,false);
    assert.deepEqual(copy.plan,[0,0]);
    assert.equal(copy.result,null);
  }
});
