// Board the default car and compare the shortcut bar, the boarding notice and the key list.
export const views = { pc: [1280, 720, false] };

const LANG = process.env.UI_LANG === 'en' ? 'en' : 'ko';

export async function run({ page, url, side, capture }) {
  await page.addInitScript(() => localStorage.setItem('seoulworld.ui.v1', JSON.stringify({ guide: 1, tips: 1 })));
  await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ status: 200, body: '', contentType: 'text/css' }));
  await page.goto(new URL(`?lang=${LANG}&npc=0`, url).href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game && document.getElementById('start')?.style.display === 'block', null, { timeout: 120000 });
  await page.evaluate(async () => {
    const g = window.__game;
    await g.ensureUi();
    await g.ensureAll();
    document.getElementById('loading').style.display = 'none';
    document.getElementById('start').style.display = 'none';
    document.exitPointerLock();
    const { mount } = await import(new URL('ui/exploration.js', document.baseURI).href);
    mount(g, g.ensureLife);
    window.__loopHook = () => {};
    window.__boarding = [];
    const toast = document.getElementById('toast');
    new MutationObserver(() => window.__boarding.push(toast.textContent)).observe(toast, { childList: true, characterData: true, subtree: true });
    g.toggleCar(true);
    for (let i = 0; i < 100 && g.st.mode !== 'drive'; i++) await new Promise(r => setTimeout(r, 100));
    g.tick(2, 1 / 60);
  });
  await page.waitForFunction(() => document.getElementById('keys').dataset.mode === 'drive');
  await page.waitForTimeout(900);
  const hint = await page.locator('#keys .k-hint.drive').innerText();
  if (side === 'after' && !/Space\s*(핸드브레이크|Handbrake)/.test(hint)) throw Error('Missing handbrake hint: ' + hint);
  console.log(side, hint.replace(/\s+/g, ' '), JSON.stringify(await page.evaluate(() => window.__boarding)));
  await capture('bar', '#keys');
  await page.locator('#keys-toggle').click();
  await page.locator('#keys-pop [data-cat="ctrl"]').click();
  await capture('list', '#keys-pop');
}
