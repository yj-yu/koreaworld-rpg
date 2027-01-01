// Exercise the actual client with a guest ticket. A film may contain
// complete tours from another browser, including works not in our save.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { enter } from '../design-principle/shadow-troupe.mjs';
import { advance, departure, ticket } from '../public/journey/troupe/circuit.js';
import { festivalTicket, openFestival } from '../public/journey/troupe/festival-cut.js';
import { filmTimeline } from '../public/journey/troupe/festival-film.js';
import { galleryEntry } from '../public/journey/troupe/gallery-ticket.js';
import { exhibits } from '../public/journey/troupe/gallery-calls.js';
import { findWalk, enterGallery } from '../public/journey/troupe/exhibition.js';
import { weaveOrders } from '../public/journey/troupe/weave-orders.js';
import { shuttleStart, traceWeave } from '../public/journey/troupe/loom.js';
import { sampler } from '../public/journey/troupe/loom-register.js';
import { templateSolution } from '../public/journey/troupe/patchwork.js';
import { clothOrders } from '../public/journey/troupe/cloth-orders.js';
import { stitchCode } from '../public/journey/troupe/cloth-book.js';
import { orderAt, showTextile } from '../public/journey/troupe/textile-tour.js';
import { parades } from '../public/journey/troupe/parade-calls.js';
import { assemble, shortMarch } from '../public/journey/troupe/procession.js';
import { marchSlip } from '../public/journey/troupe/parade-log.js';

function guestTicket() {
  const gallery = exhibits.get('paper').plan;
  const { winner } = findWalk(gallery, enterGallery(gallery));
  const walk = 'exhibit:' + galleryEntry('paper', winner.path);
  const i = orderAt('sun');
  const { spec } = weaveOrders[i];
  const { map } = parades[i];
  const { pattern } = clothOrders[i];
  const procession = showTextile('parade',
    sampler(i, traceWeave(spec, shuttleStart(spec)).result.suffix),
    stitchCode(i, templateSolution(pattern).rows),
    marchSlip(i, shortMarch(map, assemble(map)).best.code));
  let state = departure('bridge', 5);
  for (const step of ['street','go:paper',walk,'go:sun',procession]) {
    state = advance(state, step);
    assert.ok(state, step);
  }
  return festivalTicket(state, 'lanterns', [0,1,2,3,4]);
}
const guest = guestTicket();
const timeline = filmTimeline(openFestival(guest));
assert.ok(timeline.shots.some(s => s.type === 'gallery'));
assert.ok(timeline.shots.some(s => s.type === 'march'));

const browser = await chromium.launch(process.env.CHROMIUM_PATH ?
  { executablePath: process.env.CHROMIUM_PATH } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel: 'chrome' } : {});
const tourKey = 'koop.shadow.circuit.v1';
const archiveKey = 'koop.shadow.festival-cuts.v1';
const local = ['street','go:mill','street'].reduce(advance, departure('bridge', 5));
const recorded = festivalTicket(local, 'ford', [0,1,2]);
const invalid = guest.replace('STP1:lanterns:01234', 'STP1:lanterns:01233');

async function rehearse(en) {
  const page = await browser.newPage({
    viewport: { width: en ? 1080 : 340, height: 720 },
    isMobile: !en, hasTouch: !en, reducedMotion: 'reduce',
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">' +
        '<script src="/i18n/i18n.js"></script><body></body>',
    });
    if (!/^\/[\w/-]+\.(?:css|json|js)$/.test(path)) return route.abort();
    return route.fulfill({
      contentType: path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'application/json',
      body: readFileSync(new URL('../public' + path, import.meta.url)),
    });
  });
  await page.goto('http://localhost:19355/');
  await enter(page, en);
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [tourKey, ticket(local)]);
  const dialog = page.locator('#shadow-troupe');
  const fest = dialog.locator('.st-screenings');
  const viewer = fest.locator('.st-viewing');
  const archive = fest.locator('.st-festival-library');
  const storage = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage)
    .filter(([k]) => k.startsWith('koop.shadow.'))));
  async function open() {
    await page.locator('#open-shadow-troupe').click();
    await dialog.locator('.st-nav button').nth(2).click();
    await fest.locator(':scope > summary').click();
    // The toggle handler builds the initial cut and computes the premiere state.
    await fest.locator('.st-film-choices button').first().waitFor();
  }
  await open();
  assert.ok(await fest.locator('.st-screen-now').isDisabled());
  for (let step = 0; step < 3; step++) {
    await fest.locator('.st-film-choices button').first().click();
  }
  await fest.locator('.st-screen-now').click();
  assert.equal(await viewer.locator('textarea').inputValue(), recorded);
  const original = await storage();
  assert.deepEqual(JSON.parse(original[archiveKey]), [recorded]);
  assert.equal(original[tourKey], ticket(local));
  const incoming = fest.locator('.st-festival-import');
  await incoming.locator('summary').click();
  await incoming.locator('textarea').fill(invalid);
  await incoming.locator('button').click();
  assert.equal(await viewer.locator('textarea').inputValue(), recorded);
  assert.deepEqual(await storage(), original);
  await incoming.locator('textarea').fill(guest);
  await incoming.locator('button').click();
  assert.equal(await viewer.locator('textarea').inputValue(), guest);
  assert.equal(await viewer.locator('.st-shot-list button').count(), timeline.shots.length);
  const captions = new Set();
  for (const [index, shot] of timeline.shots.entries()) {
    await viewer.locator('.st-shot-list button').nth(index).click();
    const tick = Number(await viewer.locator('input').inputValue());
    assert.equal(tick, shot.start + shot.length / 2);
    const canvas = viewer.locator(':scope > canvas');
    captions.add(await canvas.getAttribute('aria-label'));
    // A missing backdrop or a draw into a detached canvas can otherwise
    // look like a successful seek. Sample the visible centre of the shot.
    const colours = await canvas.evaluate(el => {
      const ctx = el.getContext('2d');
      const out = new Set();
      for (let x = 120; x < 1080; x += 45) for (let y = 70; y < 600; y += 40) {
        const pixel = ctx.getImageData(x, y, 1, 1).data;
        if (pixel[3]) out.add(pixel.slice(0, 3).join('/'));
      }
      return out.size;
    });
    assert.ok(colours >= 2, shot.type);
  }
  assert.ok(captions.size >= 6);
  await viewer.locator('summary').click();
  const download = viewer.locator('a');
  await download.waitFor();
  assert.equal(await download.getAttribute('download'), 'shadow-lanterns.png');
  assert.ok(await download.evaluate(a => a.href.startsWith('data:image/png;base64,')));
  assert.deepEqual(await viewer.locator('details canvas').evaluate(el => [el.width, el.height]), [1280,1660]);
  assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  assert.deepEqual(await storage(), original);
  await viewer.locator('input').press('Home');
  const toggle = viewer.locator(':scope > .st-tools button').nth(1);
  await toggle.click();
  await page.waitForFunction(() => +document.querySelector('.st-viewing input').value > 0);
  await dialog.locator('.st-nav button').first().click();
  const stopped = await viewer.locator('input').inputValue();
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  assert.equal(await viewer.locator('input').inputValue(), stopped);
  await dialog.locator('.md-header button').click();
  await dialog.waitFor({ state: 'detached' });
  await open();
  await archive.locator('summary').click();
  await archive.locator('button').first().click();
  assert.equal(await viewer.locator('textarea').inputValue(), recorded);
  assert.deepEqual(await storage(), original);
  assert.deepEqual(errors, []);
  await page.close();
}

try {
  await rehearse(false);
  await rehearse(true);
} finally {
  await browser.close();
}
console.log('Festival playback, gallery, parades, poster, guest isolation and reopen passed');
