import { forecast } from '../public/god/introductions/field-cup-planner.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph, fingerprint } from '../public/god/introductions/city-chain.js';
import { calendar } from '../public/god/introductions/city-calendar.js';
import { fieldSites } from '../public/god/introductions/field-course.js';
import { replayContact } from '../public/god/introductions/field-contact.js';
import {
  cupSchedule, cupRolls, channelPlans, allocateChannels, radioCup, cupCode, readCup,
  judgeStage, judgeCup, cupDebrief, betterCup,
} from '../public/god/introductions/field-cup.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/npc/'+key+'.json',import.meta.url)));
const routines = data('routines');
const graph = cityGraph(data('seoul-citizens').citizens,routines.rel,[],calendar(routines));
const districts = [...new Set(graph.people.map(p => p.district))];
const sites = fieldSites(graph);
const schedule = n => cupSchedule(sites,districts,n);
const decode = code => readCup(sites,districts,code);
const score = p => p.cost*100 + p.calls;

// Independent forward relaxation over subsets of the possible routes.
// This tests the weighted solver without calling its turn generator.
function oracle(film,mode) {
  const bits = film.paths.map((_,i) => 1n<<BigInt(i));
  const all = bits.reduce((a,b) => a|b);
  const rows = film.cards.map(c => ({
    side:c.side,mask:bits.reduce((n,b,i) => c.matches[i] ? n|b : n,0n),
    price:100*(c.side+1 === mode ? 1 : c.b ? 2 : 3)+1,
  }));
  let best = Infinity;
  const work = [[all,0,0]];
  const seen = [new Map(),new Map()];
  for (const [mask,turn,total] of work) {
    if (total >= best) continue;
    if ((mask & (mask-1n)) === 0n) { best = total; continue; }
    for (const side of [turn,1-turn]) {
      let useful = false;
      for (const c of rows) {
        if (side !== c.side) continue;
        const next = mask & c.mask;
        if (next === mask) continue;
        useful = true;
        const value = total+c.price;
        if ((seen[side].get(next) ?? Infinity) <= value) continue;
        seen[side].set(next,value);
        work.push([next,1-side,value]);
      }
      if (useful) break;
    }
  }
  return best;
}

function enumerate(options,budget) {
  let best = Infinity;
  for (let k = 0; k < 3**5; k++) {
    const modes = k.toString(3).padStart(5,'0').split('').map(Number);
    if (modes.filter(Boolean).length > budget) continue;
    best = Math.min(best,modes.reduce((sum,m,i) => sum+score(options[i][m]),0));
  }
  return best;
}

function solve(schedule,steps) {
  return steps.map((step,i) => {
    const film = schedule.films[i];
    const state = replayContact(film,step.ids);
    assert.equal(state.pool.length,1);
    return { ...step,answer:film.paths[state.pool[0]] };
  });
}

test('the cup calendar covers all rolls once and weighted optima match independent enumeration', () => {
  const all = new Set();
  for (let i = 0; i < 45; i++) {
    const s = schedule(i);
    assert.equal(new Set(s.films.map(f => f.area)).size,5);
    const options = s.films.map(f => {
      all.add(f.index);
      const plans = channelPlans(f);
      for (const mode of [0,1,2]) assert.equal(score(plans[mode]),oracle(f,mode));
      return plans;
    });
    for (const n of [0,1,2,3,4,5]) assert.equal(score(allocateChannels(options,n)),enumerate(options,n));
    const optimum = allocateChannels(options);
    const code = cupCode(s,solve(s,optimum.steps));
    const restored = decode(code);
    assert.equal(score(restored),score(optimum));
    assert.equal(cupCode(s,restored.steps),code);
  }
  assert.equal(all.size,225);
  for (const bad of [null,1.5,-1,45,NaN]) assert.equal(cupRolls(bad),null);
});

test('a preset is paid once, wrong routes cannot advance and scoring requires all five reconstructed paths', () => {
  const s = schedule(3), cup = radioCup(s);
  assert.equal(cup.advance(),false);
  assert.equal(cup.tune(-1),false);
  let total = 0;
  for (let i = 0; i < 5; i++) {
    const mode = i < 3 ? 2 : 0;
    if (!mode) assert.equal(cup.tune(1),false);
    assert.ok(cup.tune(mode));
    assert.equal(cup.tune(0),false);
    const { desk,film } = cup.view().entry;
    assert.equal(desk.restart ?? desk.advise ?? desk.receive,undefined);
    const plan = channelPlans(film)[mode];
    for (const id of plan.ids) {
      assert.ok(desk.reveal());
      assert.ok(desk.send(id));
    }
    total += plan.cost;
    assert.equal(cup.view().spent,total);
    const route = film.paths[replayContact(film,plan.ids).pool[0]];
    for (const n of route.slice(1).reverse()) assert.ok(desk.place(n));
    assert.equal(desk.verify(),false);
    assert.equal(cup.advance(),false);
    while (desk.erase()) assert.equal(cup.view().spent,total);
    for (const n of route.slice(1)) assert.ok(desk.place(n));
    assert.ok(desk.verify());
    assert.equal(cup.view().result,null);
    assert.ok(cup.advance());
    assert.equal(cup.advance(),false);
    assert.equal(cup.view().spent,total);
  }
  assert.equal(cup.view().result.cost,total);
  assert.equal(cup.view().available,0);
  assert.equal(cup.tune(0),false);
});

test('postgame review separates call selection from spending presets on the wrong rolls', () => {
  const s = schedule(38);
  const steps = s.films.map(film => {
    const ids = [];
    for (;;) {
      const { turn } = replayContact(film,ids);
      if (!turn) break;
      ids.push(turn.options.sort((a,b) => b.left.length-a.left.length)[0].id);
    }
    return { mode:0,ids };
  });
  const result = judgeCup(s,solve(s,steps));
  const { optimal,same,tuningLoss,callLoss } = cupDebrief(s,result);
  assert.ok(tuningLoss > 0 && callLoss > 0);
  assert.equal(result.cost-optimal.cost,tuningLoss+callLoss);
  assert.equal(result.cost-callLoss,same.reduce((sum,p) => sum+p.cost,0));
  assert.ok(betterCup(optimal,result));
  assert.ok(betterCup({ cost:7,calls:3 },{ cost:7,calls:4 }));
  assert.equal(betterCup({ cost:8,calls:2 },{ cost:7,calls:4 }),false);
  assert.equal(cupDebrief(s,{ ...result,stamp:0 }),null);
});

test('CUP1 never trusts counts, duplicate clues, hidden answers or extra presets', () => {
  const s = schedule(0);
  const steps = solve(s,s.films.map(f => ({ ...channelPlans(f)[0],mode:0 })));
  const clean = cupCode(s,steps);
  assert.ok(clean);
  const fake = steps.map(v => ({ ...v,cost:-99,calls:-1 }));
  assert.equal(cupCode(s,fake),clean);
  assert.equal(cupCode(s,steps.slice(0,4)),null);
  assert.equal(cupCode(s,steps.map(v => ({ ...v,mode:1 }))),null);
  const { ids,answer } = steps[0];
  assert.equal(judgeStage(s.films[0],0,ids.slice(1),answer),null);
  assert.equal(judgeStage(s.films[0],0,ids,[0,1,1]),null);
  const body = clean.split('/')[1], parts = body.split('.');
  const recode = text => 'CUP1/'+text+'/'+fingerprint(text).toString(36);
  for (const bad of [null,'','x'.repeat(151),clean+'!',recode('0'+body),
    recode(body.replace(parts[1],'1')),recode(body.replace(parts[2],'011-12')),
    recode(body.replaceAll('.0'+ids[0],'.9'+ids[0])),
    recode(parts.map((x,i) => i<2 ? x : '1'+x.slice(1)).join('.'))]) {
    assert.equal(decode(bad),null);
  }
});

test('preview allocates only remaining presets and never charges twice for finished rolls', () => {
  const prices = Array.from({ length:5 },() => [9,6,4]);
  const v = { totals:[{ cost:10 },{ cost:8 }],available:1,spent:18 };
  assert.deepEqual(forecast(v,prices,[1,1,0,2,0]),{ cost:40,remaining:0 });
  assert.deepEqual(forecast(v,prices,[1,1,0,0,0]),{ cost:45,remaining:1 });
  assert.equal(forecast(v,prices,[0,0,1,1,1]).remaining,-2);
  assert.equal(forecast(v,prices,[1,1,3,0,0]),null);
  assert.equal(forecast({ ...v,entry:{} },prices,[1,1,0,0,0]),null);
  assert.equal(v.available,1);
});
