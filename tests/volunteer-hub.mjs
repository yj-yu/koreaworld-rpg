import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deskFixture } from './lib/desk-fixture.mjs';
import { openHub } from '../public/journey/regional-pass/desks/volunteer/hub.js';

function fixture(load) {
  const {body,d,ui} = deskFixture();
  const controller = new AbortController();
  const scores = new Map();
  const desk = {name:'Central',languages:'NNY'};
  const route = ['Bridge','Park'];
  const reset = ()=>body.replaceChildren();
  const back = ()=>{ reset(); ui.note('Details'); };
  openHub({ui,reset,signal:controller.signal,desk,scores,route,back},
    [['one','A','A',load],['two','B','B',load],['three','C','C',load]]);
  const get = key=>body.children.find(n=>n.textContent.startsWith(key));
  return {controller,scores,get,d,desk,route};
}

test('late loading cannot replace another screen, a closed dialog or an aborted visit',async()=>{
  for (const end of ['back','close','abort']) {
    let resolve, count = 0;
    const f = fixture(()=>new Promise(r=>{ resolve = r; }));
    const loading = f.get('A').click();
    if (end==='back') f.get('‹').click();
    if (end==='close') f.d.close();
    if (end==='abort') f.controller.abort();
    resolve({start:()=>count++});
    await loading;
    assert.equal(count,0);
    assert.equal(f.scores.size,0);
  }
});

test('retry the same activity after a failed import, finish once and keep the best run',async()=>{
  let attempts = 0, score = 63;
  const f = fixture(async()=>{
    if (!attempts++) throw Error('offline');
    return {start({action,title,desk,route,finish}) {
      assert.equal(desk,f.desk);
      assert.equal(route,f.route);
      title('Shift');
      action('Finish',()=>finish(score));
    }};
  });
  await f.get('A').click();
  await f.get('다시 시도').click();
  const finish = f.get('Finish');
  finish.click();
  finish.click();
  assert.deepEqual(f.scores.get('one'),{best:63,plays:1});
  assert.ok(f.get('다음 체험 / B'));
  for (const next of [45,87]) {
    score = next;
    await f.get('다시 하기').click();
    f.get('Finish').click();
    assert.deepEqual(f.scores.get('one').best,Math.max(next,63));
  }
  assert.equal(f.scores.get('one').plays,3);
  await f.get('다음 체험 / B').click();
  f.get('Finish').click();
  await f.get('다음 체험 / C').click();
  f.get('Finish').click();
  assert.equal(f.get('다음 체험'),undefined);
  f.get('‹').click();
  assert.ok(f.get('종목별 최고점 합계 261/300'));
  f.get('‹').click();
  assert.ok(f.get('Details'));
});
