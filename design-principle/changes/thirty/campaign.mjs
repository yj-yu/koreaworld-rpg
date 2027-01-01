// End-to-end content audit. Unlike the visual scenario (real pointer clicks)
// this drives the mounted buttons in the page to exhaust all 160 puzzles,
// including both clocks on every evening. No answers or saved states are
// injected. Reload before replay to exercise the stored journal.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import {serve} from '../seoul-coop/fixture.mjs';
import {enter,profiles,selectors} from './scenario.mjs';
import {levels,bookKey,book,puzzles,slot,summary,nextTrip} from '../../../public/journey/thirty/book.js';
import {overview} from '../../../public/journey/thirty/review.js';

const checkout = resolve(process.argv[2] || '.');
const device = process.env.THIRTYPHONE || 'mobile';
const [width,height,touch] = profiles[device];
const errors = [];
const audit = [];
const browser = await chromium.launch();
const server = await serve(checkout);
const context = await browser.newContext({
  viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'
});
let page;
context.on('page',p=>p.on('pageerror',error=>errors.push(error.message)));
context.on('response',r=>{
  if (r.status()>=400) errors.push(r.url()+' '+r.status());
});

async function launch(en) {
  if (page) await page.close();
  page = await context.newPage();
  const entry = await enter(page,server.url,en);
  await entry.click();
  await page.waitForSelector('[data-thirty=continue], [data-thirty=day-0]');
}

async function read() {
  const snapshot = await page.evaluate(key=>localStorage.getItem(key),bookKey);
  const journal = book(()=>snapshot,()=>assert.fail('The audit reader cannot write'));
  assert.equal(journal.issue,'');
  return journal;
}

async function story(level,hold,focus) {
  await page.evaluate(i=>{
    document.querySelector('[data-thirty="day-'+i+'"]').click();
    document.querySelector('[data-thirty=people]').click();
  },level);
  await page.waitForSelector('.ts-people-ask');
  await page.evaluate(({hold,focus})=>{
    const panel = document.getElementById('thirty');
    function pick(cls,index=0) {
      const key = panel.querySelectorAll('.ts-people-'+cls)[index];
      if (!key || key.disabled) throw Error('Missing story action '+cls);
      key.click();
    }
    pick('person',focus);
    pick('ask');
    pick(hold?'hold':'now');
    pick('finish');
  },{hold,focus});
  await page.waitForSelector('[data-thirty=next]');
  const journal = await read();
  const record = journal.story(level);
  assert.equal(record.hold,hold);
  assert.equal(record.focus,focus);
  assert.ok(!journal.inProgress(level,'people'));
}

async function puzzle(level,game,hold) {
  const key = selectors(game);
  const commands = Object.fromEntries(['go','hint','apply','check','finish'].map(k=>[k,key(k)]));
  const auto = ['dispatch','depot','cabin'].includes(game);
  await page.evaluate(({game,hold})=>{
    document.querySelector('[data-thirty='+(hold?'wait':'now')+']').click();
    document.querySelector('[data-thirty="'+game+'"]').click();
  },{game,hold});
  await page.waitForSelector(key('hint'));
  const stats = await page.evaluate(({game,commands,auto})=>{
    const panel = document.querySelector('#thirty .ts-page');
    let calls = 0;
    let maxOverflow = 0;
    let largest = 0;
    function inspect() {
      maxOverflow = Math.max(maxOverflow,panel.scrollWidth-panel.clientWidth);
      largest = Math.max(largest,panel.querySelectorAll('button').length);
    }
    function find(id) {
      return [...panel.querySelectorAll(commands[id])].find(node=>
        !node.disabled && node.getClientRects().length);
    }
    function act(id) {
      const el = find(id);
      if (!el) throw Error(game+' cannot '+id+' at action '+calls);
      calls++;
      el.click();
    }
    inspect();
    while (!find('finish') && calls<150) {
      if (game==='letters' && find('check')) {
        act('check');
        break;
      }
      if (!auto || !calls) act('hint');
      act(auto?'go':'apply');
      inspect();
    }
    inspect();
    act('finish');
    return {calls,maxOverflow,largest};
  },{game,commands,auto});
  await page.waitForSelector('[data-thirty=next]');
  const journal = await read();
  const result = journal.record(level,game,hold);
  assert.ok(result,slot(level,game,hold));
  assert.ok(Number.isFinite(result.seconds));
  assert.equal(journal.inProgress(level,game,hold),false);
  assert.ok(stats.maxOverflow<=1,JSON.stringify({game,level,hold,stats}));
  audit.push({level,hold,game,...stats,...result});
}

async function evening(level,hold) {
  await story(level,hold,(level+Number(hold))%3);
  for (const game of puzzles) {
    try {
      await puzzle(level,game,hold);
    } catch (error) {
      console.error('Failure at',slot(level,game,hold));
      throw error;
    }
    assert.deepEqual(errors,[]);
  }
  const journal = await read();
  const day = summary(journal,level);
  assert.equal(day.complete,true);
  assert.equal(day.voices,hold?2:1);
  assert.deepEqual(day.clocks[Number(hold)].solved,puzzles);
  assert.equal(day.clocks[Number(!hold)].solved.length,hold?puzzles.length:0);
  await page.locator('[data-thirty=back]').click();
  console.log('Complete',level+1,hold?'wait':'now',audit.length);
}

async function remainingVoices() {
  for (const level of levels) {
    for (const hold of [false,true]) {
      for (let focus=0;focus<3;focus++) {
        if (focus===(level+Number(hold))%3) continue;
        await story(level,hold,focus);
        await page.locator('[data-thirty=back]').click();
      }
    }
    const journal = await read();
    assert.equal(summary(journal,level).voices,6);
    assert.equal(journal.story(level).seen,63);
  }
}

async function finalReview() {
  const journal = await read();
  const total = overview(journal);
  assert.equal(total.paired,levels.length*puzzles.length);
  assert.equal(total.solved,audit.length);
  assert.equal(total.voiceCount,levels.length*6);
  assert.equal(total.complete,levels.length);
  assert.equal(nextTrip(journal),null);
  assert.deepEqual(journal.recent(),[]);
  await page.click('[data-thirty=report]');
  const filters = page.locator('.ts-filter select');
  await filters.nth(1).selectOption('paired');
  for (const game of puzzles) {
    await filters.nth(0).selectOption(game);
    const cells = page.locator('[data-thirty^="cell-"]');
    assert.equal(await cells.count(),levels.length*2);
    const rendered = await cells.allInnerTexts();
    const expected = audit.filter(item=>item.game===game)
      .sort((a,b)=>a.level-b.level || Number(a.hold)-Number(b.hold));
    assert.deepEqual(rendered.map(s=>parseInt(s,10)),expected.map(item=>item.seconds));
  }
  await page.click('[data-thirty=voices]');
  assert.equal(await page.locator('.ts-table strong').count(),levels.length*8);
  assert.deepEqual(errors,[]);
}

try {
  for (const hold of [false,true]) {
    await launch(hold);
    for (const i of levels) {
      if (i && i%2===0) {
        await page.keyboard.press("Escape");
        await launch(hold);
      }
      await evening(i,hold);
    }
    const journal = await read();
    assert.equal(overview(journal).solved,levels.length*puzzles.length*(hold?2:1));
    await page.keyboard.press('Escape');
  }
  await launch(false);
  await remainingVoices();
  await launch(true);
  await finalReview();
  console.log('All exercises, both departures, all story perspectives and result cells verified');
} finally {
  await browser.close();
  server.close();
}
