import { execFileSync } from 'node:child_process';

// Local fixture for ui:visual. Serve the same quest section and player state in both revisions.
// Only the selected UI modules are loaded. The world, quest rewards and movement are outside this test.
const revisions = {
  before: '391150709b1747661685371f903c581aa631d9ae',
  after: 'f29f0b582233264e079a98c6173d3c3277a23675',
};
export function revisionReader(base) {
  const cache = new Map();
  // Avoid hundreds of separate Git processes when discovery imports the regional modules.
  const files = execFileSync('git', ['ls-tree', '-r', '--name-only', base, 'public/journey'], { encoding: 'utf8' })
    .split('\n').filter(path => path.endsWith('.js'));
  const packed = execFileSync('git', ['cat-file', '--batch'], {
    input: files.map(file => base + ':' + file + '\n').join(''), maxBuffer: 32 * 1024 * 1024,
  });
  let offset = 0;
  for (const file of files) {
    const end = packed.indexOf(10, offset);
    const length = Number(packed.toString('ascii', offset, end).split(' ')[2]);
    cache.set(file, packed.toString('utf8', end + 1, end + 1 + length));
    offset = end + 2 + length;
  }
  return function read(path) {
    if (!cache.has(path)) cache.set(path, execFileSync('git', ['show', base + ':' + path],
      { encoding: 'utf8', maxBuffer: 12 * 1024 * 1024 }));
    return cache.get(path);
  };
}
const sources = {};

function section(s, first, stop) {
  const start = s.indexOf(first), end = s.indexOf(stop, start + first.length);
  if (start === -1 || end === -1) throw Error('Review changed fixture boundaries ' + first);
  return s.slice(start, end);
}

export function fixture(read, mobile, album = false) {
  const js = read('public/quests/quests.js');
  const Q = JSON.parse(read('public/data/quests-catalog.json'));
  const origin = JSON.parse(read('public/chunks/manifest.json')).origin;
  const styles = ['src/ui/panels.css', 'public/ui/controls.css', 'public/ui/screens.css', 'public/quests/quests.css'];
  const css = section(read('index.html'), ':root {\n      --bg-glass', '/* Location Plate') + styles.map(read).join('\n');
  const html = '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<style>' + css + '</style><body class="explore' + (mobile ? ' mb-touch' : '') + '"><div id="quest-modal" style="display:flex">' +
    Q.modalHtml + '</div><script type="module" src="/quests/fixture.js"></script></body></html>';
  const script = [
    "import { createCityDiscovery } from '../journey/city-discovery.js';",
    "import { screens } from '../ui/screens.js';",
    js.includes('lineIcons(c, D)') ? "import { lineIcons } from '../ui/line-icons.js';" : '',
    section(read('public/ui/exploration.js'), 'const draw =', 'const $ ='),
    'const O = ' + JSON.stringify(origin) + ', Q = ' + JSON.stringify({ cardTpl: Q.cardTpl, btn: Q.btn }) + ';',
    "const toXZ=(la,lo)=>[(lo-O.lon)*O.kx,(O.lat-la)*O.kz], [x,z]=toXZ(33.32272,126.83038), P={x,z};",
    "const G=window.__game={map:{},env:{tod:'noon'}}, teleport=()=>{}, toggle=()=>{}, onToast=console.log;",
    "const cd=createCityDiscovery({toXZ,teleport,G,toast:onToast});",
    "const D=document, bodyEl=D.querySelector('#q-body'), tabBtns=[...D.querySelectorAll('.qtabs button')];",
    "const QB=Q.btn, QI={23:'qcard'}, open=true; let qcN=0;",
    "const fmt=(s,a)=>s.replace(/[{](\\w+)[}]/g,(_,k)=>a[k]);",
    "const mkEl=(tag,opts,parent)=>parent.appendChild(Object.assign(D.createElement(tag),opts));",
    section(js, 'const CTAB =', 'let mapSel ='),
    "for(const b of tabBtns)b.setAttribute('aria-pressed',String(b.dataset.qtab===CTAB));",
    "bodyEl.dataset.section=CTAB; screens(G,ic).header(D.querySelector('.qpanel'),2);",
    section(js, 'function addCard(', 'function renderModal()'),
    "const tok=1, cityTok=1, tab=CTAB;",
    js.includes('const directoryOptions') ? section(js, 'const directoryOptions', 'if (cd.todayCard)') : '',
    "window.mount = heritage => { bodyEl.replaceChildren(); if (heritage) {",
    section(js, 'if (cd.todayCard)', 'if (cd.souvenirCard)'),
    album ? section(js, 'if (cd.albumCard)', 'if (cd.marketCard)') : '',
    "} else {",
    section(js, 'if (cd.marketCard)', 'for (const c of cd.photoCards'),
    "} }; window.mount(false);",
  ].join('\n');
  return { html, script };
}

export async function run({ page, side, device, url, capture }) {
  sources[side] ??= revisionReader(revisions[side]);
  const read = path => sources[side](path).replace(/\r\n/g, '\n');
  let provinceRequests = 0;
  const { html, script } = fixture(read, device === 'mobile');
  page.on('pageerror', e => console.error(e.message));
  await page.route('**/*', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.startsWith('/data/heritage-local/')) provinceRequests++;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: html });
    if (path === '/quests/fixture.js') return route.fulfill({ contentType: 'text/javascript', body: script });
    if (!/^\/[a-z0-9-]+\/[a-z\d_./-]+\.(js|json|css)$/i.test(path) || path.includes('..')) {
      console.log('Ignored request', path);
      return route.abort();
    }
    const type = path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'application/json';
    await route.fulfill({ contentType: type, body: read('public' + path) });
  });
  await page.clock.setFixedTime(new Date('2026-12-12T10:00:00+09:00'));
  await page.goto(url, { timeout: 90000 });
  await page.locator('.qcard').first().waitFor({ timeout: 5000 });
  await page.locator('[data-qtab=cities]').evaluate(el =>
    el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' }));
  await capture('quest', '#quest-modal');
  if (side === 'after') {
    await page.getByText('지역 장날 찾기', { exact: true }).click();
    await page.locator('#market-directory article').first().waitFor({ timeout: 5000 });
    await page.locator('#market-directory input[type=search]').fill('표선면');
    await page.locator('#market-directory input[type=search]').blur();
  }
  await capture('directory', '#quest-modal, #market-directory');
  if (side === 'after') {
    await page.keyboard.press('Escape');
    await page.locator('#market-directory').waitFor({ state: 'detached' });
  }
  await page.evaluate(() => window.mount(true));
  await capture('heritage', '#quest-modal');
  if (provinceRequests) throw Error('Premature heritage load');
  if (side === 'after') {
    await page.getByText('지역 국가유산 찾기', { exact: true }).click();
    await page.locator('#heritage-directory article').first().waitFor({ timeout: 5000 });
    if (provinceRequests !== 1) throw Error('Expected only one region');
  }
  await capture('heritage-directory', '#quest-modal, #heritage-directory');
}
