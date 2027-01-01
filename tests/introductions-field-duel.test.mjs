import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph, fingerprint } from '../public/god/introductions/city-chain.js';
import { calendar } from '../public/god/introductions/city-calendar.js';
import { fieldSites } from '../public/god/introductions/field-course.js';
import { proofs } from '../public/god/introductions/field-press.js';
import { analyst, options, scout, guarantee } from '../public/god/introductions/field-duel-plan.js';
import { duelTable, duel, readDuel, reviewTurn } from '../public/god/introductions/field-duel.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/npc/'+key+'.json',import.meta.url)));
const routines = data('routines');
const graph = cityGraph(data('seoul-citizens').citizens,routines.rel,[],calendar(routines));
const districts = [...new Set(graph.people.map(p => p.district))];
const sites = fieldSites(graph);
const make = (area,legs,scale) => duelTable(proofs(sites,districts,area,legs,scale));
const decode = code => readDuel(sites,districts,code);
const first = make(0,2,1);

function open(run) {
  const v = run.view();
  if (v.covered) assert.ok(run.reveal(v.version));
  return run.view();
}
function begin(table,mode,a,b) {
  const run = duel(table,mode,b);
  assert.ok(run.choose(open(run).version,a));
  if (mode === 'pair') assert.ok(run.choose(open(run).version,b));
  return run;
}
function finish(run) {
  for (let step = 0; step < 28; step++) {
    const v = open(run);
    if (v.phase === 'end') break;
    assert.ok(v.questions.length);
    const q = v.questions[0];
    assert.equal(q.histogram.reduce((n,h) => n+h.count,0),v.candidates.length);
    assert.ok(q.largest < v.candidates.length);
    assert.ok(run.ask(v.version,q.column));
  }
  assert.equal(run.view().phase,'end');
  return run.view().report;
}

test('every district and setting admits a competitive game with no indistinguishable secrets',() => {
  for (let area = 0; area < 25; area++) for (let legs = 2; legs <= 5; legs++) {
    for (let scale = 0; scale < 4; scale++) {
      const table = make(area,legs,scale);
      assert.ok(table.routes.length >= 2);
      const counts = new Map();
      for (const row of table.sheet.rows) {
        const id = row.cells.join('/');
        counts.set(id,(counts.get(id) ?? 0)+1);
      }
      assert.equal(table.routes.length,[...counts.values()].filter(n => n === 1).length);
      for (const row of table.routes) assert.equal(counts.get(row.cells.join('/')),1);
      const last = table.routes.length-1;
      const result = finish(begin(table,'pair',0,last));
      assert.deepEqual(result.traces[0].path,table.routes[last].path);
      assert.deepEqual(result.traces[1].path,table.routes[0].path);
      assert.deepEqual(decode(result.code).report,result);
    }
  }
});

test('the cover hides both secrets, rejects stale taps and never accepts a wasted purchase',() => {
  const run = duel(first,'pair');
  const v = run.view();
  assert.equal(run.choose(v.version,0),false);
  assert.equal(run.ask(v.version,1),false);
  assert.equal(run.reveal(-1),false);
  assert.equal(run.cover(),false);
  const a = open(run);
  for (const n of [-1,first.routes.length,0.1,NaN,null,'1']) assert.equal(run.choose(a.version,n),false);
  assert.ok(run.choose(a.version,0));
  assert.equal(run.choose(a.version,1),false);
  const b = open(run);
  assert.equal(b.turn,1);
  assert.deepEqual(Object.keys(b).sort(),['covered','mode','phase','turn','version']);
  assert.ok(run.choose(b.version,1));
  const c = open(run);
  const previous = run.view();
  assert.ok(run.cover());
  assert.deepEqual(Object.keys(run.view()).sort(),Object.keys(b).sort());
  assert.equal(run.ask(c.version,c.questions[0].column),false);
  const d = open(run);
  d.candidates[0].length = 0;
  d.questions[0].histogram.length = 0;
  assert.deepEqual(run.view().candidates,previous.candidates);
  assert.deepEqual(run.view().questions,previous.questions);
  for (const col of [-1,null,99,'0']) assert.equal(run.ask(d.version,col),false);
  const q = previous.questions.find(q => q.histogram.some(h =>
    h.value === first.routes[1].cells[q.column] && h.count > 1));
  assert.ok(run.ask(d.version,q.column));
  assert.equal(run.ask(d.version,q.column),false);
  const other = open(run);
  assert.equal(other.turn,1);
  assert.deepEqual(other.history,[]);
  assert.equal(other.paid,0);
  assert.ok(run.ask(other.version,other.questions[0].column));
  const back = open(run);
  assert.equal(back.turn,0);
  assert.equal(back.paid,q.cost);
  assert.equal(run.ask(back.version,q.column),false);
  assert.deepEqual(run.view(),back);
  const report = finish(run);
  report.traces[0].history.length = 0;
  assert.ok(run.view().report.traces[0].history.length);
  assert.equal(run.cover(),false);
  assert.equal(run.ask(run.view().version,0),false);
});

// Independent feasibility search: can every branch finish within a
// fixed budget? Unlike the policy this never computes expected costs.
function within(sheet,rows,budget) {
  if (rows.length <= 1) return true;
  return sheet.columns.some(({cost},c) => {
    if (cost > budget) return false;
    const values = new Set(rows.map(r => r.cells[c]));
    return values.size > 1 && [...values].every(v =>
      within(sheet,rows.filter(row => row.cells[c] === v),budget-cost));
  });
}

test('policy worst case is both feasible and tight, including independent branch review',() => {
  for (const table of [first,make(6,2,3),make(14,3,0)]) {
    const { sheet,routes,plan } = table;
    const best = plan(routes);
    assert.equal(within(sheet,routes,best.worst-1),false);
    assert.equal(within(sheet,routes,best.worst),true);
    const costs = [];
    for (const route of routes) {
      let pool = routes, paid = 0;
      while (pool.length > 1) {
        const { column } = plan(pool);
        const next = pool.filter(row => row.cells[column] === route.cells[column]);
        assert.ok(next.length < pool.length);
        pool = next;
        paid += sheet.columns[column].cost;
      }
      costs.push(paid);
    }
    assert.equal(Math.max(...costs),best.worst);
    assert.equal(costs.reduce((s,c) => s+c,0),best.total);
    for (const q of options(sheet,routes)) {
      const forecast = guarantee(sheet,routes,q.column,plan);
      assert.ok(forecast.worst >= best.worst);
      assert.equal(forecast.branches.reduce((n,b) => n+b.remaining,0),routes.length);
    }
    assert.equal(plan([]),null);
    assert.equal(plan([routes[0],routes[0]]),null);
    assert.equal(plan([{}]),null);
    assert.equal(scout(sheet,[routes[0]]),null);
    assert.equal(analyst(sheet)([routes[0]]).worst,0);
  }
});

test('public candidate information alone determines CPU moves and review risk',() => {
  for (const mode of ['scout','analyst']) {
    const table = make(7,4,2);
    const report = finish(begin(table,mode,1,0));
    assert.equal(decode(report.code).report.code,report.code);
    for (const [i,trace] of report.traces.entries()) {
      let pool = table.routes;
      for (const [step,h] of trace.history.entries()) {
        const review = reviewTurn(table,trace,step);
        assert.ok(review.excess >= 0);
        assert.equal(review.before,pool.length);
        if (i === 1) {
          assert.equal(h.column,mode === 'scout' ? scout(table.sheet,pool) : table.plan(pool).column);
          if (mode === 'analyst') assert.equal(review.excess,0);
        }
        pool = pool.filter(row => row.cells[h.column] === h.value);
        assert.deepEqual(review.survivors,pool.map(row => row.path));
      }
      assert.equal(reviewTurn(table,trace,trace.history.length),null);
    }
  }
});

test('records are replayed to completion and cannot relabel human choices as CPU play',() => {
  const tie = finish(begin(first,'pair',0,0));
  assert.equal(tie.winner,null);
  function rewrite(i,value) {
    const parts = tie.code.split('-').slice(0,-1);
    parts[i] = value;
    const body = parts.join('-');
    return body+'-'+fingerprint(body).toString(36);
  }
  const moves = tie.code.split('-')[8];
  assert.ok(moves.length > 1);
  // A shorter legal investigation is a different complete record.
  // The final question alone distinguishes this particular secret.
  const direct = decode(rewrite(8,moves.slice(1)));
  assert.equal(direct.report.winner,0);
  assert.equal(direct.report.traces[0].history.length,1);
  assert.notEqual(tie.traces[1].history[0].column,first.plan(first.routes).column);
  for (const code of [false,{},tie.code+'!',rewrite(0,'DUEL2'),rewrite(1,'00'),rewrite(2,'7'),
    rewrite(3,'5'),rewrite(4,'1'),rewrite(5,'analyst'),rewrite(5,'none'),rewrite(6,'zzz'),
    rewrite(7,'00'),rewrite(8,''),rewrite(8,moves.slice(0,-1)),rewrite(8,moves+moves[0]),
    rewrite(9,moves[0]+moves),rewrite(9,'x'),rewrite(8,'0'.repeat(160))]) assert.equal(decode(code),null);
  assert.equal(duel(first,'scout',-1),null);
  assert.equal(duel(first,'invalid'),null);
  assert.equal(duelTable(null),null);
})
