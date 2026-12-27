// Serve each checkout root over localhost. Isolate the card from the 3D scene.
export const views = { mobile: [390, 664, true] };
export async function run({ page, url, capture, side }) {
  const base = new URL('/public/', url).href;
  await page.route(base, route => route.fulfill({ contentType: 'text/html', body: `<!doctype html>
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <link rel="stylesheet" href="/src/ui/exploration.css">
    <body class="explore mb-touch mb-port" style="--mb-t:0px;--mb-b:0px;font-family:system-ui">` }));
  await page.goto(base);
  for (const lang of ['ko', 'en']) {
    await page.evaluate(async lang => {
      const card = await import('./god/story-card.js'), visit = await import('./god/visit.js');
      const { choice } = await import('./god/story.js');
      (await import('./ui/side-dock.js')).start();
      card.css();
      const data = await (await fetch('data/god/stories.json')).json();
      const en = await (await fetch('i18n/en.json')).json();
      const tr = s => lang === 'ko' ? s : en[s];
      document.documentElement.lang = lang;
      const q = choice({ k: 'interview', i: 1 }, data);
      const title = card.head({ i: 'interview', name: lang === 'ko' ? '김지윤' : 'Kim Jiyun',
        sub: tr(data.k.interview.t), at: 2, of: 3, g: [1], ok: 1 });
      const gain = card.meta('', tr('+{x} XP, {w}원').replace('{x}', data.xp).replace('{w}', data.won.toLocaleString('en')));
      window.picked = null;
      await visit.sideCard(title + gain + card.main(tr(q.q)), q.o.map(s => ({ t: tr(s) })),
        i => { window.picked = i; }, tr('편한 대로 하세요'), 'dayc ask');
    }, lang);
    await page.waitForSelector('#god-vg.on');
    await capture('interview-' + lang, '#god-vg');
    const fits = await page.locator('#god-vg').evaluate(el => {
      const buttons = [...el.querySelectorAll('.c button')];
      return buttons.length === 4 && el.scrollHeight <= el.clientHeight && buttons.every(b =>
        b.clientWidth >= 44 && b.clientHeight >= 44 && b.scrollWidth <= b.clientWidth);
    });
    if (side === 'after' && !fits) throw Error('Story choices do not fit in ' + lang);
    await page.locator('#god-vg [data-i="2"]').tap();
    if (await page.evaluate(() => window.picked !== 2)) throw Error('Incorrect answer');
    await page.waitForSelector('#god-vg', { state: 'detached' });
  }
}
