import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph, fingerprint } from '../public/god/introductions/city-chain.js';
import { calendar } from '../public/god/introductions/city-calendar.js';
import { capitalIndex } from '../public/god/introductions/field-metro.js';
import { interchanges, platformBoard } from '../public/god/introductions/platform-hall.js';
import { shiftPlanner } from '../public/god/introductions/platform-shift.js';
import { guideAt } from '../public/god/introductions/platform-log.js';
import {
  alerts, interruption, reschedule, recoveryPlan, rateAlert, relocate, repairMove, alertBook,
} from '../public/god/introductions/platform-alert.js';
import { rescue, readRescue, rescueCode, compareRecoveries } from '../public/god/introductions/platform-rescue.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/'+key+'.json',import.meta.url)));
const routines = data('npc/routines');
const graph = cityGraph(data('npc/seoul-citizens').citizens,routines.rel,[],calendar(routines));
const hubs = interchanges(capitalIndex(data('subway-stations')));
function example(area,level,edition = 0) {
  const board = platformBoard(graph,hubs[area],level,edition);
  return { board,moves:shiftPlanner(board).complete().moves };
}
const first = example(0,0);
const firstCase = () => rescue(first.board,first.moves,0);
const read = text => readRescue(graph,hubs,text);
const score = state => [state.hold,state.late,state.changes,state.finish];

test('every roster supports delay response and no dispatcher can rewrite a started approach',() => {
  let saved = 0, steady = 0, underway = 0;
  for (const [area] of hubs.entries()) for (let level = 0; level < 3; level++) for (let day = 0; day < 4; day++) {
    const { board,moves } = example(area,level,day);
    const events = alerts(board,moves);
    assert.ok(events.length);
    for (const [i,event] of events.entries()) {
      const scene = interruption(board,moves,i);
      const baseline = reschedule(scene,scene.queues);
      assert.ok(baseline.hold > 0);
      assert.ok(event.ready > board.jobs[event.id].ready);
      assert.ok(event.tick <= board.jobs[event.id].ready);
      assert.ok(scene.open.includes(event.id));
      assert.ok(scene.open.length >= 2 && scene.open.length <= 6);
      const best = recoveryPlan(scene);
      const result = reschedule(scene,best.queues);
      assert.deepEqual(score(result),score(best));
      assert.ok(rateAlert(result,baseline) <= 0);
      if (result.hold < baseline.hold) saved++;
      else steady++;
      for (const [g,guide] of scene.old.guides.entries()) {
        const locked = scene.fixed[g].length;
        assert.deepEqual(result.guides[g].legs.slice(0,locked),guide.legs.slice(0,locked));
        let t = board.starts[g].time;
        for (const [index,leg] of guide.legs.entries()) {
          assert.equal(index < locked,t < event.tick);
          if (t < event.tick && leg.meet >= event.tick) underway++;
          t = leg.time;
        }
        const last = scene.fixed[g].at(-1);
        assert.ok(!last || last.time >= event.tick || guide.legs.length === locked);
        for (let tick = 0; tick < event.tick; tick++) {
          assert.deepEqual(guideAt(board.starts[g],guide,tick),guideAt(board.starts[g],result.guides[g],tick));
        }
      }
    }
  }
  assert.ok(saved > 0 && steady > 0 && underway > 0);
});

// Assign each remaining ticket to every available position on both
// queues. Unlike the production planner, score only complete pairs.
function brute(scene) {
  let best;
  function insert(queues,at) {
    if (at === scene.open.length) {
      const value = reschedule(scene,queues);
      if (!best || rateAlert(value,best) < 0) best = value;
      return;
    }
    for (const q of queues) {
      for (let pos = 0; pos <= q.length; pos++) {
        q.splice(pos,0,scene.open[at]);
        insert(queues,at+1);
        q.splice(pos,1);
      }
    }
  }
  insert([[],[]],0);
  return best;
}

test('all four tie breaks match exhaustive insertion for different halls and shift sizes',() => {
  for (const args of [[0,0],[9,1],[3,2],[11,1],[4,2]]) {
    const { board,moves } = example(...args);
    const scene = interruption(board,moves,0);
    assert.deepEqual(score(recoveryPlan(scene)),score(brute(scene)));
  }
});

test('a locked passenger cannot be edited, and hints converge without rewriting the original board',() => {
  const game = firstCase();
  const { scene } = game;
  const snapshot = JSON.stringify(scene);
  assert.deepEqual(game.status(),{ phase:'vote' });
  assert.equal(game.move(0,scene.open[0],1,0),false);
  assert.equal(game.seek(0,1),false);
  assert.equal(game.hint(0),null);
  assert.equal(game.confirm(0),false);
  assert.equal(rescueCode(game),null);
  assert.equal(game.decide('0'),false);
  assert.equal(game.decide(false),true);
  assert.equal(game.decide(true),false);
  assert.equal(game.status().correct,false);
  assert.equal(game.confirm(0),false);
  assert.equal(game.move(0,scene.fixed.flat()[0].id,0,0),false);
  assert.equal(game.move(0,scene.open[0],1,-1),false);
  const stale = game.status().version;
  const tip = game.hint(stale);
  assert.equal(game.move(stale,tip.id,tip.guide,tip.index),false);
  assert.equal(game.hint(stale),null);
  assert.equal(game.move(game.status().version,tip.id,tip.guide,tip.index),true);
  assert.ok(game.seek(game.status().version,-1));
  assert.deepEqual(game.status().queues,scene.queues);
  assert.ok(game.seek(game.status().version,1));
  game.status().queues[0].push(72);
  assert.ok(reschedule(scene,game.status().queues));
  for (let i = 0; i < scene.open.length && !game.status().perfect; i++) {
    const hint = game.hint(game.status().version);
    assert.ok(game.move(game.status().version,hint.id,hint.guide,hint.index));
  }
  assert.ok(game.status().perfect);
  assert.ok(game.confirm(game.status().version));
  assert.equal(game.seek(game.status().version,-1),false);
  assert.equal(game.confirm(game.status().version),false);
  assert.equal(JSON.stringify(scene),snapshot);
  assert.ok(read(rescueCode(game)));
});

test('solution cards cannot forge a guide switch or accept excessive holds even with a fresh checksum',() => {
  const game = firstCase();
  game.decide(true);
  const { scene } = game;
  const best = recoveryPlan(scene);
  while (!game.status().perfect) {
    const tip = repairMove(game.status().queues,best.queues);
    assert.ok(game.move(game.status().version,tip.id,tip.guide,tip.index));
  }
  game.confirm(game.status().version);
  const code = rescueCode(game);
  const restored = read(code);
  assert.deepEqual(restored.queues,game.status().queues);
  const report = compareRecoveries(scene,restored.queues,scene.queues);
  assert.equal(report.reduce((sum,r) => sum+r.delta,0),best.hold-game.original.hold);
  function change(values) {
    const parts = code.split(':').slice(0,5);
    Object.assign(parts,values);
    const body = parts.join(':');
    return body+':'+fingerprint(body).toString(36);
  }
  for (const bad of [null,'',[],code+'!',change({0:'HOLD2'}),change({1:'bad'}),change({2:'00'}),
    change({2:'99'}),change({3:'111'}),change({3:'z'}),change({3:'',4:''}),
    change({3:scene.queues[0].join(''),4:scene.queues[1].join('')})]) assert.equal(read(bad),null);
  assert.equal(readRescue({...graph,rosterKey:7},hubs,code),null);
  assert.equal(compareRecoveries(scene,null,scene.queues),null);
});

test('queue validation rejects duplicated, absent or out-of-scope riders and keeps at most 64 revisions',() => {
  const { scene } = firstCase();
  const [id,...rest] = scene.open;
  for (const queues of [null,[[id],rest,[1]],[[id],scene.open],[null,[]],[[id,id],rest.slice(1)],
    [[-1],rest],[[],rest]]) assert.equal(reschedule(scene,queues),null);
  assert.equal(alertBook(scene,[[],[]]),null);
  assert.equal(relocate(scene.queues,id,3,0),null);
  const book = alertBook(scene);
  for (let i = 0; i < 70; i++) {
    const { version,queues } = book.view();
    assert.ok(book.move(version,id,Number(queues[0].includes(id)),0));
  }
  let count = 0;
  while (book.seek(book.view().version,-1)) count++;
  assert.equal(count,63);
  assert.ok(book.view().redo);
  assert.ok(book.move(book.view().version,id,Number(book.view().queues[0].includes(id)),0));
  assert.equal(book.view().redo,false);
  assert.deepEqual(alerts(first.board,[]),[]);
  assert.equal(rescue(first.board,first.moves,-1),null);
  assert.equal(rescue(first.board,first.moves,1.5),null);
})
