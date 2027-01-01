import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { validate,source } from '../public/journey/regional-pass/desks/register.js';
import { start } from '../public/journey/regional-pass/desks/volunteer/roster/index.js';
import { slots, chapters, schedule } from '../public/journey/regional-pass/desks/volunteer/roster/schedules.js';
import { begin, team, planner, target, unavailable } from '../public/journey/regional-pass/desks/volunteer/roster/planner.js';

const data = validate(JSON.parse(readFileSync(source)));
const desk = {
  name:'Centre', area:'District', languages:'YYY', daily:true, day:'2026-09-03',
  summer:[540,1080], winter:[540,1020],
};

test('use only published hours and explicitly available languages throughout the register',()=>{
  const seen = new Set();
  for (const [area,name,,,day,languages,summer,winter,daily] of data.rows) {
    const record = { area, name, day, languages, summer:data.hours[summer], winter:data.hours[winter], daily };
    for (const chapter of chapters) {
      const game = schedule(record,[],chapter);
      const pair = record[chapter.hours];
      if (pair) {
        assert.equal(game.calls[0].interval[0],pair[0]);
        assert.equal(game.calls.at(-1).interval[1],pair[1]);
      }
      for (const [i,call] of game.calls.entries()) {
        if (!pair) assert.equal(call.interval,null);
        else {
          assert.ok(call.interval[0] < call.interval[1]);
          if (i) assert.equal(game.calls[i-1].interval[1],call.interval[0]);
        }
        for (const task of call.tasks) if (task.language) {
          const index = ['english','japanese','chinese'].indexOf(task.language);
          assert.equal(task.reported,languages[index]);
          assert.equal(task.skill,languages[index]==='Y' ? task.language : 'refer');
        }
      }
      const key = languages+'/'+chapter.id;
      if (seen.has(key)) continue;
      seen.add(key);
      const engine = planner(game);
      const plan = [];
      let report = engine.inspect(plan);
      assert.equal(report.maximum,game.calls.reduce((n,c)=>n+target(c),0),key);
      while (!report.done) {
        const best = report.choices.find(c=>c.value === report.best);
        assert.ok(best);
        plan.push([best.a,best.b]);
        report = engine.inspect(plan);
      }
      assert.equal(report.score,report.maximum);
    }
  }
  assert.equal(seen.size, new Set(data.rows.map(row=>row[5])).size * chapters.length);
});

test('a missing or tiny time window has no invented opening times',()=>{
  for (const missing of [null,undefined,[],[540,541],[1200,500],[0,1440],[-1,200],[0,NaN]]) {
    assert.equal(slots(missing,4),null);
  }
  assert.deepEqual(slots([601,664],4),[[601,616],[616,632],[632,648],[648,664]]);
});

test('two simultaneous calls need two people even with an identical request',()=>{
  const relay = schedule(desk,['First','Last'],chapters[2]);
  const a = team(relay,begin(),0,1);
  assert.equal(a.count,1);
  const both = team(relay,begin(),0,4);
  assert.equal(both.count,2);
  assert.equal(both.points,4);
  assert.equal(team(relay,begin(),0,0),null);
  assert.equal(team(relay,begin(),0,2),null);
  assert.equal(team(relay,begin(),0,5),null);
  assert.equal(team(relay,begin(),1,0),null);
  const handover = team(relay,both.next,0,1);
  assert.equal(handover.points,5);
  assert.equal(handover.carry,true);
  assert.equal(unavailable(relay,handover.next,0),'away');
  const noCarry = team(relay,both.next,1,3);
  assert.equal(noCarry.points,4);
  assert.equal(noCarry.carry,false);
  const reset = team(relay,noCarry.next,1,2);
  assert.equal(unavailable(relay,reset.next,0),null);
});

test('a break follows consecutive duty even when total capacity remains',()=>{
  const game = schedule(desk,[],chapters[0]);
  const expanded = {...game,crew:game.crew.map(worker=>({...worker,capacity:3}))};
  const a = team(expanded,begin(),0,1);
  const b = team(expanded,a.next,0,2);
  assert.equal(unavailable(expanded,b.next,0),'break');
  assert.equal(team(expanded,b.next,0,4),null);
  const c = team(expanded,b.next,1,3);
  assert.equal(unavailable(expanded,c.next,0),null);
  assert.equal(unavailable(game,b.next,0),'limit');
});

// Exhaustive oracle for the short shift, independent of masks and the
// planner. Enumerate ordered assignments before grouping unordered teams.
test('recommendations preserve the real optimum even after poor decisions',()=>{
  const game = schedule(desk,[],chapters[0]);
  const engine = planner(game);
  const byPrefix = new Map();
  function visit(plan,value) {
    if (plan.length === game.calls.length) {
      for (let i=0;i<=plan.length;i++) {
        const key = JSON.stringify(plan.slice(0,i));
        byPrefix.set(key,Math.max(byPrefix.get(key) || 0,value));
      }
      return;
    }
    const call = game.calls[plan.length];
    for (const [i,a] of game.crew.entries()) for (const [j,b] of game.crew.entries()) {
      if (i === j) continue;
      if (plan.filter(p=>p.includes(i)).length >= a.capacity) continue;
      if (plan.filter(p=>p.includes(j)).length >= b.capacity) continue;
      const first = a.skills.includes(call.tasks[0].skill);
      const second = b.skills.includes(call.tasks[1].skill);
      visit([...plan,[Math.min(i,j),Math.max(i,j)]],value+2*(Number(first)+Number(second)));
    }
  }
  visit([],0);
  for (const [key,maximum] of byPrefix) {
    const report = engine.inspect(JSON.parse(key));
    assert.equal(report.best + report.score,maximum);
    assert.equal(report.log.reduce((n,r)=>n+r.lost,0),report.maximum-maximum);
  }
  for (const invalid of [null,{},[[0]],[[1,1]],[[1,9]],[[0,1],[0,1],[0,1]]]) {
    assert.equal(engine.inspect(invalid),null);
  }
});

function screen(en) {
  const lines = [], buttons = new Map(), scores = [];
  const t = (ko,english)=>en?english:ko;
  function inspect(line) {
    assert.ok(line && !/undefined|NaN/.test(line));
    if (en) assert.doesNotMatch(line,/[가-힣]/);
    lines.push(line);
  }
  start({
    title(text) { lines.length=0; buttons.clear(); inspect(text); },
    note:inspect,
    action(text,click) {
      inspect(text);
      assert.ok(!buttons.has(text),text);
      buttons.set(text,click);
    },
    t,en,desk,route:['Museum','Market'],finish:value=>scores.push(value),exit:()=>scores.push('exit'),
  });
  function press(ko,english) {
    const label = t(ko,english);
    assert.ok(buttons.has(t('그만두기','Leave')));
    assert.ok(buttons.has(label),label+' '+lines.join(' / '));
    buttons.get(label)();
  }
  return { lines, buttons, scores, press };
}

for (const en of [true,false]) test('brief, team preview, undo, revision, three shifts and exit / '+en,()=>{
  const { press,scores,buttons } = screen(en);
  press('근무 규칙','Shift rules');
  press('돌아가기','Back');
  press('첫 근무표','First shift');
  press('전체 일정','Full schedule');
  press('근무표로','Back to rota');
  const pair = ()=>[...buttons].find(([s])=>s.includes(' + '))[1]();
  pair();
  press('다른 조 살펴보기','Try another pair');
  pair();
  press('이 조로 확정','Confirm this pair');
  press('직전 조 취소','Undo last team');
  for (let i=0;i<4;i++) {
    pair();
    press('이 조로 확정','Confirm this pair');
  }
  press('그때부터 다시 짜기','Revise from there');
  for (const chapter of chapters) {
    for (let i=0;i<chapter.periods.length;i++) {
      press('추천과 이유','Get a hint');
      press('추천 조 배정','Assign suggested team');
    }
    if (chapter.id === 'relay') press('전체 근무 결과','All shifts');
    else press('다음 근무표','Next shift');
  }
  assert.deepEqual(scores,[]);
  press('점수 기록','Record score');
  assert.deepEqual(scores,[100]);
  const quit = screen(en);
  quit.press('첫 근무표','First shift');
  quit.press('그만두기','Leave');
  assert.deepEqual(quit.scores,['exit']);
});
