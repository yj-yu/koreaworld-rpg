// For ui:visual, serve each revision's apps/desktop/pc.html locally.
// An old revision without that file returns 404 for the empty matte.
import assert from 'node:assert/strict';
import { turn } from '../apps/desktop/dialogue.js';
import { installBytes } from '../apps/desktop/local-ai.js';

export const views = { pc:[870,630,false], compact:[740,500,false] };
const resident={actor:'2',company:'friend',facts:{activity:'out',doing:'walk',
  next:'shift',nextMinute:810,hobby:'골목 카페,편집숍 나들이'}};
const replies=[true,false].map(ko=>['지금 누구랑 같이 걸어요?','다음 일정은 몇 시예요?','취미가 뭐예요?']
  .map(question=>turn(resident,question,ko).direct));
const meeting={...resident,meeting:1,facts:{...resident.facts,met:'cow'}};
const recent=[true,false].map(ko=>[turn(meeting,'아까 누구 만났어요?',ko).direct]);
const model={ id:'small', name:'Qwen3-1.7B', size:1107409472 };
const worker={...resident,facts:{...resident.facts,homewardMinute:1080,homewardIn:278,fromDuty:'shift'}};
const questions=[['오늘 몇 시 퇴근해?', '그럼 얼마나 남았어요?'],['When do you get off work?', 'How long is left?']];
const clock=questions.map(([when,left],i)=>{
  const first=turn(worker,when,!i);
  return [first.direct,turn(worker,left,!i,first).direct];
});

export async function run({ page, url, side, device, capture }) {
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(answers => {
    // Fixed panel inputs. Do not install a model or load any saved game.
    const params = new URL(location.href).searchParams;
    const ko = params.get('lang') === 'ko', ready = params.has('ready');
    const scene = { name:'한지은', actor:'2', session:1, revision:2, topic:'company', timed:true,
      gpu:'WebGL 2', quality:'high', scale:100, reason:'active', fps:58, work:6,
      samples:[56,60,59,57,58,60,60,59,58,58,58,59,60,58] };
    const ai = { free:params.has('space')?1.25e9:23e9, supported:true, task:'', engine:ready,
      list:[{ ...answers.model, installed:ready }] };
    let publish;
    if (params.has('meeting')) scene.topic='meeting';
    const lines=answers[scene.topic][ko ? 0 : 1];
    window.pc = {
      onWords(f) { publish=f; },
      async call(action, id, input) {
        if (action === 'state') return { scene, ai, ko, enabled:true };
        if (action === 'chat') {
          window.pc.lastQuestion = input;
          const text=lines.shift() ?? answers.clock[ko?0:1].shift();
          publish(text);
          return { actor:scene.actor, text };
        }
        throw Error(action);
      }
    };
  },{company:replies,meeting:recent,clock,model:{...model,required:installBytes(model,false)}});
  for (const lang of ['ko','en']) for (const mode of ['quick','ready','meeting','space']) {
    const low=mode==='space', ready=mode!=='quick' && !low, met=mode==='meeting'||low;
    const view = mode + '-' + lang;
    const answers='answers-'+lang;
    const typed='typed-'+lang;
    const response = await page.goto(url + '?lang=' + lang + (ready ? '&ready' : '') +
      (met ? '&meeting' : '') + (low ? '&space' : ''));
    if (side === 'before' && response.status() === 404) {
      await capture(view,'#missing-f8',{allowMissing:true});
      if (mode==='quick') await capture(answers,'#missing-f8',{allowMissing:true});
    if (mode==='quick') await capture(typed,'#missing-f8',{allowMissing:true});
      continue;
    }
    assert.equal(response.status(),200);
    await page.waitForFunction(() => document.querySelector('#ai')?.textContent);
    await capture(view,'header, main');
    if (side === 'before' && !await page.locator('#askHobby').count()) {
      if (mode==='quick') await capture(answers,'#askHobby',{allowMissing:true});
    if (mode==='quick') await capture(typed,'#askHobby',{allowMissing:true});
      continue;
    }
    const basic=await page.locator('#input').isVisible();
    if (side==='after' || ready) assert.ok(basic);
    if (!ready && side==='after') {
      assert.equal(await page.locator('#install').isDisabled(),low);
      assert.match(await page.locator('#msg').textContent(),low ? /0\.52 GB/ : /1\.77 GB/);
    }
    assert.equal(await page.locator('#questions button:visible').count(),4);
    const clipped = await page.evaluate(() => [...document.querySelectorAll('button, #privacy, #videos')]
      .filter(el => {
        if (!el.clientWidth) return false;
        const b = el.getBoundingClientRect();
        return b.left < 0 || b.right > innerWidth || b.top < 0 || b.bottom > innerHeight || el.scrollWidth > el.clientWidth + 1;
      }).map(el => el.id));
    assert.deepEqual(clipped,[],device + ' ' + view);
    if (met && side==='before') continue;
    if (met) assert.ok(await page.locator('#askMore').evaluate(b=>b.clientHeight<40),'keep the question row on one line');
    await page.locator('#askMore').click();
    const request = await page.evaluate(() => window.pc.lastQuestion);
    assert.ok(request.directOnly && request.revision === 2);
    if (met) assert.equal(request.text,lang==='ko' ? '아까 누구 만났어요?' : 'Who did you meet earlier?');
    else {
      assert.equal(request.text,lang === 'ko' ? '지금 누구랑 같이 걸어요?' : 'Who are you walking with?');
      for (const id of ['askNext','askHobby']) await page.locator('#'+id).click();
    }
    await page.waitForFunction(() => !document.querySelector('#askHobby').disabled);
    const bubbles=page.locator('#transcript .reply');
    assert.deepEqual(await bubbles.allTextContents(),(met ? recent : replies)[lang==='ko' ? 0 : 1]);
    if (mode==='quick') {
      await capture(answers,'header, main');
      if (basic) {
        const box=page.locator('#input'), i=lang==='ko'?0:1;
        for (const [n,question] of questions[i].entries()) {
          await box.fill(question);
          await box.press('Enter');
          await page.waitForFunction(t=>document.querySelector('#transcript').lastElementChild.textContent===t,clock[i][n]);
          const req=await page.evaluate(()=>window.pc.lastQuestion);
          assert.ok(req.basic && req.directOnly && req.text===question);
          assert.ok(await box.evaluate(el=>el===document.activeElement));
        }
        await capture(typed,'header, main');
      } else await capture(typed,'#chat',{allowMissing:true});
    }
    if (side==='after') {
      const visible=await bubbles.last().evaluate(el=>{
        const r=el.getBoundingClientRect(), box=el.parentElement.getBoundingClientRect();
        return r.top>=box.top-1 && r.bottom<=box.bottom+1;
      });
      assert.ok(visible,device+' '+view+' last answer');
    }
  }
  assert.deepEqual(errors,[]);
}
