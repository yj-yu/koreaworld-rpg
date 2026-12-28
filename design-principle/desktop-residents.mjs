// For ui:visual, serve each revision's apps/desktop/pc.html locally.
// An old revision without that file returns 404 for the empty matte.
import assert from 'node:assert/strict';

export const views = { pc:[870,630,false], compact:[740,500,false] };

export async function run({ page, url, side, device, capture }) {
  await page.addInitScript(() => {
    // Fixed panel inputs. Do not install a model or load any saved game.
    const params = new URL(location.href).searchParams;
    const ko = params.get('lang') === 'ko', ready = params.has('ready');
    const scene = { name:'한지은', actor:'2', session:1, revision:2, topic:'company', timed:true,
      gpu:'WebGL 2', quality:'high', scale:100, reason:'active', fps:58, work:6,
      samples:[56,60,59,57,58,60,60,59,58,58,58,59,60,58] };
    const ai = { free:23e9, supported:true, task:'', engine:ready,
      list:[{ id:'small', name:'Qwen3-1.7B', size:1107409472, installed:ready }] };
    window.pc = {
      onWords() {},
      async call(action, id, input) {
        if (action === 'state') return { scene, ai, ko, enabled:true };
        if (action === 'chat') {
          window.shortcut = input;
          return { actor:scene.actor, text:'OK' };
        }
        throw Error(action);
      }
    };
  });
  for (const lang of ['ko','en']) for (const ready of [false,true]) {
    const view = (ready ? 'ready-' : 'quick-') + lang;
    const response = await page.goto(url + '?lang=' + lang + (ready ? '&ready' : ''));
    if (side === 'before' && response.status() === 404) {
      await capture(view,'#missing-f8',{allowMissing:true});
      continue;
    }
    assert.equal(response.status(),200);
    await page.waitForFunction(() => document.querySelector('#ai')?.textContent);
    await capture(view,'header, main');
    if (side === 'before') continue;
    assert.equal(await page.locator('#input').isVisible(),ready);
    assert.equal(await page.locator('#questions button:visible').count(),4);
    const clipped = await page.evaluate(() => [...document.querySelectorAll('button, #privacy, #videos')]
      .filter(el => {
        if (!el.clientWidth) return false;
        const b = el.getBoundingClientRect();
        return b.left < 0 || b.right > innerWidth || b.top < 0 || b.bottom > innerHeight || el.scrollWidth > el.clientWidth + 1;
      }).map(el => el.id));
    assert.deepEqual(clipped,[],device + ' ' + view);
    await page.locator('#askMore').click();
    const request = await page.evaluate(() => window.shortcut);
    assert.ok(request.directOnly && request.revision === 2);
    assert.equal(request.text,lang === 'ko' ? '지금 누구랑 같이 걸어요?' : 'Who are you walking with?');
  }
}
