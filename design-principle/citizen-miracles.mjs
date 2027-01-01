// Serve each revision's checkout root over localhost. Isolate the actual menu, touch controls
// and life module with one fixed citizen. No camera, live NPCs, WebGL or random HUD messages.
export const views = {
  pc:[1280,720,false], mobile:[390,844,true], landscape:[844,390,true],
  compact:[320,440,true], fold:[653,280,true],
};

export async function setup(page, url, touch) {
  const base = new URL('/public/', url).href;
  const html = await (await page.request.get(new URL('/', url).href)).text();
  const skin = html.slice(html.indexOf(':root {'), html.indexOf('canvas#c {'));
  const css = ['/src/mobile-touch','/src/ui/ui','/src/ui/exploration','/src/ui/panels','/src/ui/map',
    'ui/controls','ui/instruments','ui/screens','ui/menus','ui/transport'];
  await page.route(base, r => r.fulfill({ contentType:'text/html', body:`<!doctype html>
    <html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <style>${skin}#god-miracle::backdrop{background:transparent!important}</style>
    ${css.map(p => '<link rel="stylesheet" href="'+p+'.css">').join('')}
    <body class="explore"><span id="where" hidden>마포구, 서울</span><span id="ui-clock" hidden></span>
    <div id="ui-menu" role="dialog"><div class="ui-card world">
      <div class="ui-body" data-p="quick"><div class="ui-overview"></div><div class="ui-sections"></div></div>
      <div class="ui-body" data-p="help" hidden></div>
    </div></div></body></html>` }));
  await page.clock.setFixedTime(new Date('2026-12-20T12:15:00Z'));
  await page.goto(base);
  // Reuse the HUD icon definitions from the revision being captured.
  const src = await (await page.request.get(new URL('ui/exploration.js', base).href)).text();
  await page.addScriptTag({content:src.slice(src.indexOf('const draw ='),src.indexOf('const $ =')) +
    'const body=document.body;' + src.slice(src.indexOf('for (const key of Object.keys(draw))'),src.indexOf("body.classList.add('explore')"))});
  await page.evaluate(async ({ touch, html }) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const group = doc.querySelector('#ui-god').closest('details');
    group.open = true;
    group.querySelectorAll('.ui-grid,[data-a=door],#ui-goal-shelf').forEach(el => el.remove());
    document.querySelector('.ui-sections').append(group);
    const help = doc.querySelector('#ui-help-empty + details');
    help.open = true;
    document.querySelector('[data-p=help]').append(help);
    const n = { uuid:'kr:10103', displayName:'김지윤', age:31, districtShort:'마포구', rel:[] };
    const st = { mode:'walk', pos:{x:0,y:0,z:0}, onGround:true };
    const menu = document.getElementById('ui-menu');
    const ui = { addBusy() {}, open:() => menu.classList.add('open'), close:() => menu.classList.remove('open') };
    const game = window.__game = { st, npc:{life:{n}}, keys:new Set(), clockH:() => 21.25, ui, ensureUi:async () => ui,
      place:() => [document.getElementById('where').textContent] };
    game.screens = (await import('./ui/screens.js')).screens(game,ic);
    window.__god = { s:{ a:{possess:1} }, sv() {}, hit(id) { this.s.a[id] = 1; } };
    localStorage.setItem('seoulworld-rpg.life.v1', JSON.stringify({ n:{hun:27,ene:54,fun:75,soc:62,hyg:85} }));
    await (await import('./life/life.js')).createLife({ G:game });
    if (touch) {
      game.mobile = (await import('./mobile/mobile.js')).createMobileTouch({ st, keys:game.keys, env:{}, map:{} });
      game.mobile.update(0);
    }
    (await import('./god/god.js')).menu();
    ui.open();
    await document.fonts.ready;
    group.scrollIntoView({ block:'start' });
  }, { touch, html });
  // Execute only the actual click entry, without boot-time events elsewhere in the enclosing script.
  if (html.includes('window.__god.miracle = ')) {
    const code = html.slice(html.indexOf('const gm = f => import('),html.indexOf('// 카드가 뜰'));
    await page.addScriptTag({ content:code });
  }
}

// The furniture menu registers itself with ui.addBusy. ui-modal must hide
// the rest of the HUD, but not the choices inside that very same menu.
export async function kitchen(page) {
  await page.route('**/ui/indoor-map.js', r => r.fulfill({ contentType:'text/javascript', body:'' }));
  await page.evaluate(async () => {
    window.__game.ui.close();
    window.__game.life.close();
    const { indoorUi } = await import('./interact/indoor-ui.js');
    const src = await (await fetch('./home/home.js')).text();
    const LU = await (await fetch('./data/life-ui.json')).json();
    const D = document;
    const css = D.createElement('style');
    const start = src.indexOf('#hm-fade{position:fixed');
    css.textContent = src.slice(start, src.indexOf(String.fromCharCode(96),start));
    D.head.appendChild(css);
    D.body.classList.add('hm-in','ui-modal');
    const ind = indoorUi({ D, cls:'hm-in', id:'hm-ui', active:() => true });
    ind.draw('우리 집', [['x',LU.home.t.ui.out,() => {}]]);
    const menu = D.createElement('div');
    menu.id = 'hm-menu';
    const open = src.slice(src.indexOf('function openMenu(sp'), src.indexOf('function closeMenu()'));
    const pick = new Function('D','menu','ind','T','LU', 'let menuActs; ' + open + ';return openMenu;');
    pick(D,menu,ind,LU.home.t,LU)({acts:['cook']});
    await D.fonts.ready;
  });
}

export async function run({ page, url, device, side, capture }) {
  const touch = views[device][2], before = side === 'before';
  await setup(page, url, touch);
  const press = selector => touch ? page.locator(selector).tap() : page.locator(selector).click();
  const open = async () => {
    if (touch) await press('#mb-btn-power');
    await press(touch ? '[data-power=miracle]' : '[data-gp=miracle]');
  };
  // Extra sizes cover wrapping, the three-column touch menu and visibility of Confirm.
  if (device !== 'compact' && device !== 'fold') {
    await capture('menu', '#ui-menu .ui-sections details');
    const tab = help => page.evaluate(help => {
      for (const el of document.querySelectorAll('.ui-body')) el.hidden = (el.dataset.p === 'help') !== help;
    }, help);
    await tab(true);
    await capture('help','#ui-menu [data-p=help] details');
    await tab(false);
  }
  if (touch) {
    await page.evaluate(() => window.__game.ui.close());
    await press('#mb-btn-power');
    await capture('powers','#mb-powers, #mb-btn-power');
  }
  const dialog = '#god-miracle';
  const compare = name => capture(name, dialog, { allowMissing:before });
  if (!before) {
    await press(touch ? '[data-power=miracle]' : '[data-gp=miracle]');
    await press(dialog + ' label:first-of-type');
  }
  await compare('wish');
  if (!before) {
    await press(dialog + ' .primary');
    await page.locator(dialog + '.answered').waitFor();
  }
  await compare('reply');
  if (!before) {
    await press(dialog + ' header button');
    await page.evaluate(async () => {
      (await import('./lib/game-day.js')).nextGameDay();
      window.__game.clockH = () => 10;
    });
    await open();
    await page.locator(dialog + ' .yesterday').waitFor();
  }
  await compare('tomorrow');
  if (!before) await press(dialog + ' header button');
  // The same old letter and kitchen action on both revisions. The in-game
  // clock and weather are explicit so a retake shows the same evening.
  await page.evaluate(async before => {
    const g = window.__game;
    g.ui.close();
    const time = await import('./lib/game-day.js');
    if (before) {
      g.life.state.miracle = [time.gameDay(), 'snack', 0, 'cook'];
      time.nextGameDay();
    }
    g.clockH = () => 19.5;
    document.getElementById('ui-clock').textContent = '19:30';
    g.weather = {mode:'rain'};
    await g.life.open('diary');
  }, before);
  if (!before) await page.locator('#life-win .lf-next').waitFor();
  if (device === 'pc' || device === 'mobile') await capture('plan','#life-win');
  await page.evaluate(async () => {
    const g = window.__game;
    g.life.close();
    const items = await (await fetch('./data/life-ui.json')).json();
    g.life.apply(items.uses.cook, '🍳 요리하기', 'cook');
    await g.life.open('diary');
  });
  if (!before) await page.locator('#life-win .lf-keepsake').waitFor();
  await capture('diary','#life-win');
  if (device === 'pc' || device === 'mobile' || device === 'landscape') {
    await page.evaluate(() => window.__game.life.close());
    if (!before) {
      if (!touch) await page.evaluate(() => window.__game.ui.open());
      await open();
      await page.locator(dialog + ' .yesterday').waitFor();
    }
    await compare('remember');
    if (!before) await press(dialog + ' header button');
  }
  if (device === 'pc' || device === 'mobile') {
    await page.evaluate(async () => {
      const g = window.__game;
      g.ui.close();
      const { nextGameDay } = await import('./lib/game-day.js');
      const { uses } = await (await fetch('./data/life-ui.json')).json();
      g.weather.mode = 'clear';
      g.clockH = () => 8.25;
      document.getElementById('ui-clock').textContent = '08:15';
      for (let i = 0; i < 2; ++i) {
        nextGameDay();
        g.life.apply(uses.cook, '🍳 요리하기', 'cook');
      }
      await g.life.open('diary');
    });
    if (!before) await page.locator('#life-win .lf-keepsake.day').waitFor();
    await capture('routine','#life-win');
  }
  await kitchen(page);
  await capture('kitchen','#hm-ui.choosing', { allowMissing:before });
}
