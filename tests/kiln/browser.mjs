import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { enter, makePiece, marble, digTrial, blendTrial, sponsorTrial, puzzleTrial, rehearsalTrial, sharedTrial, auctionTrial, dailyTrial, depotTrial, ticketTrial, championship, draftGame, villageYear, lightWindows, designBeads, beadGarden, planShow, walkPrint, foldPrint } from '../../design-principle/moonware.mjs';
const read = path => readFileSync(new URL('../../public' + path, import.meta.url));
export async function tour(en, mobile) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ?
    { executablePath: process.env.CHROMIUM_PATH } :
    process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel: 'chrome' } : {});
  try {
    const page = await browser.newPage({ viewport: { width: mobile ? 320 : 1200, height: 640 }, isMobile: mobile, hasTouch: mobile });
    const errors = [], files = [];
    page.setDefaultTimeout(4000);
    page.on('pageerror', error => errors.push(error.stack || error.message));
    await page.route('**/*', route => {
      const { pathname } = new URL(route.request().url());
      if (pathname === '/') return route.fulfill({ contentType: 'text/html', body:
        '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">' +
        '<script src="/i18n/i18n.js"></script><button id="open">Open</button>' });
      if (!/^\/[\w/-]+\.(?:css|js|json)$/.test(pathname)) return route.abort();
      files.push(pathname);
      return route.fulfill({ contentType: pathname.endsWith('.js') ? 'text/javascript' :
        pathname.endsWith('.css') ? 'text/css' : 'application/json', body: read(pathname) });
    });
    await page.goto('http://localhost:19443/');
    await enter(page, en);
    assert.ok(!files.some(path => path.includes('/kiln/')));
    const studio = page.locator('#kiln-court');
    const result = studio.locator('.kc-result');
    await makePiece(page, true, async (id, anchor) => {
      if (!anchor) return;
      if (id === 'restored') await testGold(page);
      await studio.locator(anchor).first().waitFor();
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id);
      assert.equal(await studio.locator('strong').first().textContent(), en ? 'Moonware studio' : '달그릇 공방');
    });
    assert.match(await result.innerText(), /★★★/);
    const cloth = studio.locator('.kc-cloth');
    await cloth.locator('summary').click();
    const hint = cloth.getByText(en ? 'Folding hint' : '접는 순서 힌트', { exact: true });
    const feedback = cloth.locator('[role=status]');
    const flaps = cloth.locator('.kc-flaps button');
    for (let n = 0; n < 4; n++) {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
      await hint.click();
      await flaps.filter({ hasText: await feedback.innerText() }).click();
    }
    assert.match(await feedback.innerText(), /Parcel tied|매듭 완성/);
    await cloth.getByText(en ? 'Load wrapped piece' : '포장한 그릇 싣기').click();
    const shipments = studio.locator('.kc-shipments');
    await shipments.waitFor();
    const manifest = shipments.locator('select');
    const loaded = await manifest.inputValue();
    assert.match(loaded, /^[0-3]{4}$/);
    const brake = studio.locator('.kc-drives button').first();
    for (let leg = 0; leg < 14 && await brake.isEnabled(); leg++) await brake.click();
    assert.match(await shipments.locator('strong').innerText(), /1\/3/);
    const letters = shipments.locator('.kc-letters');
    await letters.locator('summary').first().click();
    const listen = letters.locator('.kc-letter-actions button').first();
    await listen.waitFor();
    const contrast = await letters.locator('button, small').evaluateAll(keys => {
      function luminance(color) {
        const rgb = color.match(/\d+/g).slice(0, 3).map(n => Number(n) / 255)
          .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
        return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
      }
      return keys.map(key => {
        const css = getComputedStyle(key);
        const bg = key.tagName === 'SMALL' ? getComputedStyle(key.parentElement).backgroundColor : css.backgroundColor;
        const a = luminance(bg), b = luminance(css.color);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      });
    });
    assert.ok(contrast.length && Math.min(...contrast) >= 4.5, 'Readable letter controls');
    for (let i = 0; i < 4; i++) await listen.click();
    const collected = letters.locator('.kc-letter-box button').filter({ hasText: '✓' });
    assert.equal(await collected.count(), 1);
    await collected.click();
    assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await manifest.selectOption('');
    assert.match(await studio.locator('.kc-arrival').innerText(), /최단 기록|Fastest possible/);
    await manifest.selectOption(loaded);
    await letters.locator('summary').first().click();
    await collected.waitFor();
    await letters.locator('summary').first().click();
    assert.ok(await studio.locator('.kc-arrival').isVisible());
    assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await studio.locator('.kc-nav button').first().click();
    await cloth.getByText(en ? 'Another sample' : '다른 견본').click();
    assert.equal(await cloth.locator(':scope > div > .kc-patches > span').count(), 64);
    await cloth.locator('summary').click();
    await studio.locator('.kc-spin button').last().click();
    assert.equal(await studio.locator('output').first().textContent(), '45°');
    const tools = studio.locator('.kc-draft button');
    const confirmation = studio.locator(".kc-draft + div");
    assert.ok(await confirmation.isHidden());
    await tools.last().click();
    assert.ok(await confirmation.isVisible());
    await tools.last().click();
    assert.ok(await confirmation.isHidden());
    await tools.first().click();
    assert.ok(await result.isHidden());
    await tools.nth(1).click();
    assert.ok(await result.isVisible());
    const venue = studio.locator('select').first();
    await studio.locator('.kc-survey > summary').click();
    const measure = studio.locator('.kc-measure button');
    assert.ok(await measure.last().isEnabled());
    await measure.last().click();
    assert.ok(await measure.last().isDisabled());
    await measure.nth(1).click();
    await measure.first().click();
    await studio.locator('.kc-survey > summary').click();
    await venue.selectOption('1');
    assert.ok(await result.isHidden());
    await venue.selectOption('0');
    assert.ok(await result.isVisible());
    const nav = studio.locator('.kc-nav button');
    await nav.nth(8).click();
    const register = studio.locator('.kc-register');
    await studio.locator('.kc-market > summary').click();
    const service = studio.locator('.kc-kitchen button');
    await service.nth(3).click();
    await studio.locator('.kc-stall .kc-guide').click();
    const steamer = studio.locator('.kc-stall canvas');
    assert.match(await steamer.getAttribute('aria-label'), /시루|Steamers/);
    await service.nth(1).click();
    assert.ok(await service.nth(2).isEnabled());
    assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    const viewer = studio.locator('.kc-playback');
    await studio.locator('.kc-festival > summary').click();
    const harbour = studio.locator('.kc-harbour');
    await harbour.locator('canvas').waitFor();
    assert.equal(await harbour.locator('.kc-canals button').last().getAttribute('aria-pressed'), 'true');
    const tide = harbour.locator('.kc-tide button');
    await tide.first().click();
    assert.ok(await tide.nth(1).isEnabled());
    await tide.nth(1).click();
    await harbour.locator('.kc-fair > summary').click();
    assert.equal(await harbour.locator('.kc-fair .kc-entry').count(), 7);
    assert.equal(await harbour.locator('.kc-cargo select').count(), 2);
    await harbour.locator('.kc-fair .kc-entry button').last().click();
    assert.ok(await studio.locator('.kc-cases').evaluate(el => el.open));
    await studio.locator('.kc-cases > summary').click();
    await studio.locator('.kc-cases > summary').click();
    const inquiries = studio.locator('.kc-files button');
    await inquiries.first().click();
    const entries = studio.locator('.kc-attribution select');
    assert.equal(await entries.first().inputValue(), '0');
    await entries.nth(2).selectOption('0');
    assert.equal(await entries.first().inputValue(), '-1');
    await studio.locator('.kc-inquiry button').first().click();
    assert.match(await studio.locator('.kc-proof').innerText(), /빈칸|missing/);
    await inquiries.last().click();
    assert.equal(await studio.locator('.kc-evidence strong').count(), 1);
    await studio.locator('.kc-inquiry button').last().click();
    assert.match(await studio.locator('.kc-proof').innerText(), /후보|possibilities/);
    await studio.locator('.kc-cases > summary').click();
    assert.equal(await register.locator('.kc-watch').count(), 2);
    assert.match(await studio.locator('.kc-journal > strong').innerText(), /3\/18/);
    assert.ok(await viewer.isHidden());
    const lightPage = register.locator('details').nth(1);
    if (!await lightPage.evaluate(el => el.open)) await lightPage.locator('summary').click();
    await lightPage.locator('.kc-watch').click();
    await viewer.locator('.kc-tools button').last().click();
    await viewer.locator('.kc-tools button').first().click();
    assert.ok(await viewer.locator('.kc-tools button').first().isDisabled());
    await viewer.locator('input').press('End');
    assert.ok(await viewer.locator('.kc-tools button').last().isDisabled());
    await viewer.locator(':scope > button').click();
    assert.ok(await viewer.isHidden());
    await nav.nth(7).click();
    const panels = studio.locator('.kc-panels button');
    const wall = studio.locator('.kc-wall canvas');
    assert.match(await wall.getAttribute('aria-label'), /1\/12/);
    await panels.first().click();
    const lines = studio.locator('.kc-inlay-tools button');
    await lines.first().click();
    assert.ok(await lines.last().isEnabled());
    await lines.nth(1).click();
    assert.ok(await lines.last().isDisabled());
    await studio.locator('.kc-mural select').selectOption('11');
    assert.equal(await studio.locator('.kc-squares button').count(), 81);
    const zoom = studio.locator('.kc-brush button').last();
    await zoom.click();
    assert.ok(await studio.locator('.kc-squares button').first().evaluate(key => key.offsetWidth >= 40));
    assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await zoom.click();
    await panels.nth(1).click();
    const sketch = studio.locator('.kc-tile-draw button');
    await sketch.first().click();
    await sketch.first().press('ArrowRight');
    await page.keyboard.press('Enter');
    const note = studio.locator('.kc-tile-maker input');
    const drawing = await note.first().inputValue();
    assert.match(drawing, /^KT-7/);
    await note.last().fill('KT-INVALID');
    await studio.locator('.kc-tile-maker > button').last().click();
    assert.equal(await note.first().inputValue(), drawing);
    await note.last().fill(drawing);
    await studio.locator('.kc-tile-maker > button').last().click();
    assert.equal(await studio.locator('.kc-squares button').count(), 49);
    await nav.nth(6).click();
    const switches = studio.locator('.kc-floor button');
    const lights = studio.locator('.kc-lights button');
    assert.equal(await switches.count(), 9);
    assert.equal(await studio.locator('.kc-floor button:enabled').count(), 0);
    await studio.locator('.kc-tour button').last().click();
    assert.match(await studio.locator('.kc-tour p').innerText(), /내 작품|Mine/);
    await lights.first().click();
    assert.ok(await studio.locator('.kc-tour').isHidden());
    await lights.nth(1).click();
    assert.ok(await studio.locator('.kc-tour').isVisible());
    await lights.last().click();
    await lights.nth(2).click();
    assert.equal(await studio.locator('.kc-floor .kc-linked').count(), 3);
    await studio.locator('.kc-halls button').first().click();
    assert.equal(await switches.count(), 6);
    await switches.first().press('Enter');
    assert.ok(await lights.first().isEnabled());
    assert.ok(await switches.evaluateAll(keys => keys.every(key => {
      const box = key.getBoundingClientRect();
      return box.width >= 26 && box.height >= 26;
    })));
    await nav.nth(5).click();
    assert.match(await studio.locator('.kc-tea .kc-card').innerText(), /내 작품|mine/);
    const tea = studio.locator('.kc-tea-tools button');
    const served = studio.locator('.kc-served');
    assert.match(await served.innerText(), /★★★/);
    await tea.first().click();
    assert.equal(await served.innerText(), '');
    await tea.nth(1).click();
    assert.match(await served.innerText(), /★★★/);
    await studio.locator('.kc-teas button').first().click();
    await studio.locator('.kc-pours button').first().click();
    await studio.locator('.kc-tea summary').click();
    await studio.locator('.kc-tea li').first().waitFor();
    assert.equal(await studio.locator('.kc-tea li').count(), 1);
    await tea.last().click();
    assert.equal(await studio.locator('.kc-tea li').count(), 0);
    await nav.nth(9).click();
    const report = studio.locator('.kc-report');
    assert.match(await report.innerText(), /최단 배송|Perfect shift/);
    await report.locator('button').nth(1).click();
    const shift = studio.locator('.kc-relay strong.kc-status');
    assert.match(await shift.innerText(), /1\/3/);
    const shifts = studio.locator('.kc-shifts button');
    await shifts.last().click();
    assert.match(await shift.innerText(), /0\/3/);
    await shifts.first().click();
    assert.match(await shift.innerText(), /1\/3/);
    await nav.nth(4).click();
    const arrival = studio.locator('.kc-arrival');
    assert.match(await arrival.innerText(), /최단 기록|Fastest possible/);
    const alley = studio.locator('.kc-alley > summary');
    await alley.click();
    const yard = studio.locator('.kc-yard');
    const guidance = yard.locator('.kc-yard-tools button');
    await guidance.nth(2).click();
    await yard.locator('.kc-guide').click();
    await guidance.first().click();
    assert.ok(await guidance.nth(1).isEnabled());
    await guidance.nth(1).click();
    assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await alley.click();
    const coach = studio.locator('.kc-coach');
    await coach.locator('input').press('End');
    await coach.locator('.kc-split-nav button').first().click();
    await coach.locator('.kc-split-nav button').first().click();
    assert.equal(await coach.locator('.kc-decisions .kc-card').count(), 4);
    await coach.locator(':scope > button').click();
    assert.ok(await arrival.isHidden());
    const redoCart = studio.locator('.kc-road-tools button').nth(2);
    await redoCart.click();
    await redoCart.click();
    assert.ok(await arrival.isVisible());
    await coach.locator('summary').click();
    await studio.locator('.kc-road-tools button').first().click();
    assert.ok(await arrival.isHidden());
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await studio.locator('.kc-drives button:enabled').first().click();
    await studio.locator('.kc-courses button').first().click();
    assert.ok(await arrival.isHidden());
    await nav.nth(3).click();
    const stops = studio.locator('.kc-delivery .kc-card');
    assert.equal(await stops.count(), 3);
    await stops.first().locator('button').click();
    assert.equal(await nav.first().getAttribute('aria-pressed'), 'true');
    await nav.nth(3).click();
    assert.equal(await stops.count(), 3);
    await studio.locator('.kc-plan button').first().click();
    assert.equal(await stops.count(), 2);
    await nav.first().click();
    await venue.selectOption('0');
    const close = studio.locator('.md-header button');
    await close.click();
    await studio.waitFor({ state: 'detached' });
    assert.ok(await page.locator('.kc-door').evaluate(el => el === document.activeElement));
    await page.locator('.kc-door').click();
    await result.waitFor();
    assert.match(await result.innerText(), /★★★/);
    await nav.nth(8).click();
    await register.waitFor();
    await nav.nth(9).click();
    await shift.waitFor();
    assert.match(await shift.innerText(), /1\/3/);
    await studio.locator('.kc-revise button').first().click();
    assert.match(await shift.innerText(), /0\/3/);
    await nav.nth(4).click();
    await studio.locator('.kc-cart-save').waitFor();
    await studio.locator('.kc-courses button').last().click();
    assert.ok(await arrival.isVisible());
    await nav.nth(8).click();
    assert.equal(await register.locator('.kc-watch').count(), 2);
    assert.match(await studio.locator('.kc-journal > strong').innerText(), /3\/18/);
    const teaPage = register.locator('details').first();
    if (!await teaPage.evaluate(el => el.open)) await teaPage.locator('summary').click();
    await teaPage.locator('.kc-watch').click();
    await viewer.locator('input').press('End');
    assert.ok(await viewer.locator('.kc-tools button').last().isDisabled());
    await studio.locator('.kc-resume').click();
    await studio.locator('.kc-halls').waitFor();
    assert.equal(await nav.nth(6).getAttribute('aria-pressed'), 'true');
    await nav.nth(1).click();
    const code = studio.locator('.kc-code');
    const shelf = studio.locator('.kc-shelf .kc-card');
    assert.equal(await shelf.count(), 1);
    const shared = await shelf.locator('small').textContent();
    assert.notEqual(await code.inputValue(), shared);
    const inbox = studio.locator('.kc-inbox');
    await inbox.fill('MW1-ZZZZ');
    await studio.locator('.kc-load').click();
    assert.notEqual(await code.inputValue(), shared);
    await inbox.fill(shared);
    await studio.locator('.kc-load').click();
    assert.equal(await code.inputValue(), shared);
    await studio.locator('.kc-balance > summary').click();
    const row = studio.locator('.kc-hooks button:visible');
    await row.first().waitFor();
    assert.equal(await row.count(), 4);
    await row.first().click();
    await row.last().click();
    await studio.locator('.kc-balance-tools button').first().click();
    assert.ok(await studio.locator('.kc-balance-tools button').nth(1).isEnabled());
    assert.equal(await code.inputValue(), shared);
    await studio.locator('.kc-balance > summary').click();
    await studio.locator('.kc-save button').last().click();
    await studio.locator('.kc-wheel').waitFor();
    assert.equal(await nav.last().getAttribute('aria-pressed'), 'true');
    await studio.locator('.kc-wheel .kc-course').nth(1).locator('button').last().click();
    await studio.locator('.kc-pattern').waitFor();
    await nav.first().click();
    assert.match(await result.innerText(), /★★★/);
    await nav.nth(1).click();
    await shelf.locator('button').last().click();
    await shelf.locator('button').last().click();
    assert.equal(await shelf.count(), 1);
    await shelf.locator('button').last().click();
    await shelf.locator('button').nth(2).click();
    assert.equal(await shelf.count(), 0);
    assert.ok(await nav.last().isHidden());
    await planShow(page, true, async () => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    });
    await nav.nth(10).click();
    const hall = studio.locator('.kc-hall');
    await hall.locator('summary').click();
    const dimensions = await hall.locator('a').evaluate(async a => {
      const image = new Image();
      image.src = a.href;
      await image.decode();
      return [image.width, image.height];
    });
    assert.deepEqual(dimensions, [960, 720]);
    await hall.locator('.kc-edits button').first().click();
    assert.ok(await hall.locator('a').isHidden());
    await hall.locator('.kc-edits button').nth(1).click();
    assert.ok(await hall.locator('a').isVisible());
    const review = hall.locator('.kc-timeline');
    await review.locator('button').first().click();
    assert.ok(await hall.locator('a').isVisible());
    await review.locator('button').last().click();
    assert.ok(await hall.locator('a').isHidden());
    const beforeReopen = await hall.locator('.kc-ray-grid').innerText();
    await close.click();
    await studio.waitFor({ state: 'detached' });
    await page.locator('.kc-door').click();
    await nav.nth(10).click();
    const recent = studio.locator('.kc-shows-recent');
    await recent.locator('summary').click();
    await recent.locator('button').click();
    await hall.locator('.kc-edits button').first().waitFor();
    assert.equal(await hall.locator('.kc-ray-grid').innerText(), beforeReopen);
    await hall.locator('.kc-edits button').nth(1).click();
    await hall.locator('a').waitFor();
    assert.match(await hall.locator('canvas').nth(1).getAttribute('aria-label'), /90°/);
    await hall.locator('summary').click();
    const stands = studio.locator('.kc-stands');
    const pending = stands.locator('button').first();
    const piece = await pending.locator('..').locator('p').innerText();
    await pending.click();
    await studio.locator('.kc-wheel').waitFor();
    const showVenue = await studio.locator('.kiln-studio > select').first().evaluate(el => el.selectedOptions[0].textContent);
    assert.ok(piece.includes(showVenue));
    await nav.nth(10).click();
    assert.equal(await pending.locator('..').locator('p').innerText(), piece);
    await draftGame(page, true, async id => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id);
    });
    if (mobile && !en) {
      await nav.nth(12).click();
      const room = studio.locator('.kc-draft-room');
      await room.locator('.kc-leave-match summary').click();
      await room.locator('.kc-leave-match button').click();
      const round = await room.evaluate(root => {
        const find = q => root.querySelector(q);
        function pick(el, value) {
          el.value = value;
          el.dispatchEvent(new Event('change'));
        }
        pick(find('.kc-draft-lobby > select'), '4');
        for (const role of root.querySelectorAll('.kc-draft-lobby > label select')) pick(role, 'local');
        const seed = find('.kc-draft-lobby input');
        seed.value = '10000';
        find('.kc-draft-start').click();
        if (!find('.kc-draft-lobby > output').textContent) throw Error('Bad seed accepted');
        seed.value = '0';
        find('.kc-draft-start').click();
        let handoffs = 0;
        for (let i = 0; i < 72; i++) {
          const gate = find('.kc-draft-arena > button');
          if (gate) {
            if (find('.kc-bids') || find('.kc-draft-grid')) throw Error('Handoff exposed tickets');
            handoffs++;
            gate.click();
          }
          const confirm = find('.kc-draft-confirm');
          if (!confirm.disabled) throw Error('Leaked selection');
          confirm.previousElementSibling.click();
          if (confirm.disabled) throw Error('No suggestion');
          confirm.click();
        }
        return { handoffs, code: find('.kc-draft-replay textarea').value, overflow: root.scrollWidth - root.clientWidth };
      });
      assert.ok(round.handoffs >= 27);
      assert.match(round.code, /^MW1-0-0-0000-\d{108}$/);
      assert.ok(round.overflow <= 1, 'Replay overflows the shelf');
      await nav.first().click();
    }
    if (mobile && !en) await championship(page, true, async id => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id);
    });
    if (mobile && !en) await digTrial(page, true, async id => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id);
    });
    if (!mobile && en) await blendTrial(page, true, async id => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id);
    });
    if (mobile && en) await sponsorTrial(page, true, async id => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id);
    });
    if (mobile && !en) await puzzleTrial(page, true, async id => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id);
    });
    if (!mobile && !en) await rehearsalTrial(page, true, async id => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id);
    });
    if (!mobile && en) await sharedTrial(page, true, async id => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id);
    });
    if (mobile && !en) await auctionTrial(page, true, async id => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id);
    });
    if (!mobile && !en) await dailyTrial(page, true, async id => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id);
    });
    if (mobile && en) await depotTrial(page, true, async id => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id);
    });
    if (!mobile && en) await ticketTrial(page, true, async id => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id);
    });
    await villageYear(page, true, async (id, anchor) => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id);
      if (id === 'market-ledger') {
        assert.ok(await studio.locator('.kc-merchant-stamps .kc-awarded').count());
        assert.equal(await studio.locator('.kc-merchant-stamps span').count(), 8);
      }
      if (id === 'month-plan') assert.equal(await studio.locator(anchor + ' li').count(), 3);
      if (id === 'season-contracts') {
        assert.equal(await studio.locator(anchor).count(), 4);
        assert.match(await studio.locator(anchor).first().innerText(), /✓/);
      }
    });
    // Try an alternate full year in one environment. The other three
    // use the same planner and exercise the on-screen controls above.
    if (en && !mobile) {
      await nav.nth(11).click();
      const annual = studio.locator('.kc-village');
      // The preview above paid to dry clay immediately. Rewind and
      // branch into a fuel-efficient year using the suggested shifts.
      await annual.locator('.kc-year-rewind button').last().click();
      await annual.evaluate(root => {
        const panel = root.querySelector('.kc-year-plan');
        const [advise, queue, , commit] = panel.querySelectorAll('button');
        for (let i = 0; i < 36; i++) {
          advise.click();
          if (queue.disabled) throw Error('Unavailable suggestion at ' + i);
          queue.click();
          if (i % 3 === 2) commit.click();
        }
      });
      assert.equal(await annual.locator('.kc-year-ending .kc-awarded').count(), 4);
      await annual.locator('.kc-year-rewind button').first().click();
      assert.ok(await annual.locator('.kc-year-ending').isHidden());
      await annual.locator('.kc-year-rewind button').nth(1).click();
      assert.ok(await annual.locator('.kc-year-ending').isVisible());
      await nav.first().click();
    }
    await lightWindows(page, true, async (id, anchor) => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id);
      if (id === 'glass-deduction') {
        assert.ok(await studio.locator('.kc-light-cases strong').count());
        const zoom = studio.locator('.kc-light-zoom');
        await zoom.click();
        assert.equal(await zoom.getAttribute('aria-pressed'), 'true');
        assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
        await zoom.click();
      } else if (id === 'glass-card') {
        const size = await studio.locator('.kc-light-gift a').evaluate(async link => {
          const img = new Image();
          img.src = link.href;
          await img.decode();
          return [img.width, img.height];
        });
        assert.deepEqual(size, [1200, 960]);
      }
    });
    await designBeads(page, true, async (id, anchor) => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
      if (id === 'bead-editor') {
        const preview = studio.locator(anchor);
        await preview.click({ position: { x: 30, y: 30 } });
        assert.equal(await studio.locator('.kc-plan-desk > select').inputValue(), '0');
      } else if (id === 'twin-beads') {
        assert.equal(await studio.locator(anchor + ' canvas').count(), 2);
        assert.ok(await studio.locator(anchor).evaluate(el => el.scrollWidth <= el.clientWidth + 1));
      } else if (id === 'twin-print') {
        assert.match(await studio.locator('.kc-duet-stage > output').first().innerText(), /✓/);
      } else {
        assert.match(await studio.locator('.kc-bead-game > strong').innerText(), /교환 코스|Shared course/);
      }
    });
    await marble(page, true, async (id, anchor) => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id);
      if (id === 'clay-slice') {
        const size = await studio.locator(anchor).evaluate(async a => {
          const image = new Image();
          image.src = a.href;
          await image.decode();
          return [image.width, image.height];
        });
        assert.deepEqual(size, [1200, 600]);
      }
    });
    await nav.nth(1).click();
    const applied = await studio.locator('.kc-code').inputValue();
    assert.match(applied, /^MW1-/);
    await studio.locator('.kc-edit button').first().click();
    assert.notEqual(await studio.locator('.kc-code').inputValue(), applied);
    await studio.locator('.kc-edit button').nth(1).click();
    assert.equal(await studio.locator('.kc-code').inputValue(), applied);
    await studio.locator('.kc-save button').last().click();
    // A cylindrical design skips straight to the inlay stage.
    await studio.locator('.kc-wheel:visible, .kc-pattern:visible').first().waitFor();
    assert.equal(await nav.last().getAttribute('aria-pressed'), 'true');
    await nav.first().click();
    await beadGarden(page, true, async () => {
      assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    });
    await nav.nth(1).click();
    const trailCode = await studio.locator('.kc-code').inputValue();
    assert.notEqual(trailCode, applied);
    assert.match(trailCode, /^MW1-/);
    await studio.locator('.kc-save button').last().click();
    assert.equal(await nav.last().getAttribute('aria-pressed'), 'true');
    await close.click();
    if (mobile && !en) await followTrail(page, studio);
    if (mobile && en) {
      await page.locator('.kc-door').click();
      await verifyPrint(page, studio);
    }
    assert.deepEqual(errors, []);
    console.log('Moonware', en ? 'en' : 'ko', mobile ? 'mobile' : 'desktop');
  } finally {
    await browser.close();
  }
}

// The position passed by the world changes on travel. Reopening sorts the
// directory around the new point. The active route must survive that sort.
async function followTrail(page, studio) {
  await page.locator('#museum-directory .md-header button').click();
  await page.locator('#museum-directory').waitFor({ state: 'detached' });
  await page.evaluate(async () => {
    const { origin: o } = await (await fetch('/chunks/manifest.json')).json();
    const { openMuseumDirectory } = await import('/journey/museum-directory.js');
    const position = { x: 0, z: 0 };
    window.trailEvents = [];
    window.reopenTrail = () => openMuseumDirectory({
      position, cities: [],
      toXZ: (lat, lon) => [(lon - o.lon) * o.kx, (o.lat - lat) * o.kz],
      mark: (x, z, name) => window.trailEvents.push(['mark', name, x, z]),
      travel(x, z, name) {
        Object.assign(position, { x, z });
        window.trailEvents.push(['travel', name, x, z]);
      },
    }, { core: { cityAt: () => ({ id: '대전' }) } });
  });
  async function reopen() {
    await studio.waitFor({ state: 'detached' });
    await page.locator('#museum-directory').waitFor({ state: 'detached' });
    await page.evaluate(() => window.reopenTrail());
    await page.locator('.kc-door').click();
    await studio.locator('.kc-survey > summary').click();
    await studio.locator('.kc-passport > strong').waitFor();
  }
  await reopen();
  const actions = studio.locator('.kc-measure button');
  const target = studio.locator('.kc-destination');
  for (let index = 0; index < 3; index++) {
    for (let i = 0; i < 8 && await target.isHidden(); i++) {
      await actions.nth(1).click();
      await actions.first().click();
    }
    await target.waitFor();
    const go = target.locator('.md-actions button');
    if (index === 0) {
      await go.first().click();
      await reopen();
      await target.waitFor();
    }
    if (await go.count()) {
      await go.last().click();
      await reopen();
      await target.waitFor();
    }
    await target.locator(':scope > button').click();
    assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  }
  await studio.locator('.kc-finale').waitFor();
  await studio.locator('.kc-rewards > summary').click();
  const seals = studio.locator('.kc-souvenirs button');
  await seals.last().waitFor();
  assert.equal(await seals.count(), 3);
  const tools = studio.locator('.kc-thread-tools button');
  const design = studio.locator('.kc-souvenir-result');
  for (let i = 0; i < 12 && await design.isHidden(); i++) {
    await tools.nth(2).click();
    await studio.locator('.kc-spools .kc-guide').click();
  }
  await design.waitFor();
  const code = await design.locator('textarea').inputValue();
  assert.match(code, /^MW1-/);
  const card = design.locator('.kc-postcard');
  await card.locator('summary').click();
  const paper = card.locator('canvas');
  await paper.waitFor();
  await page.waitForFunction(() => document.querySelector('.kc-postcard canvas')?.width === 1440);
  assert.ok((await paper.getAttribute('aria-label')).endsWith(code));
  assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  const [file] = await Promise.all([page.waitForEvent('download'), card.locator('button').click()]);
  assert.equal(file.suggestedFilename(), 'moonware-3.png');
  const bytes = readFileSync(await file.path());
  assert.equal(bytes.toString('ascii', 1, 4), 'PNG');
  assert.equal(bytes.readUInt32BE(16), 1440);
  assert.equal(bytes.readUInt32BE(20), 1240);
  await file.delete();
  await card.locator('summary').click();

  await tools.first().click();
  assert.ok(await design.isHidden());
  await tools.nth(1).click();
  await design.locator('.kc-keepsake button').last().click();
  assert.equal(await studio.locator('.kc-nav button').last().getAttribute('aria-pressed'), 'true');
  await studio.locator('.kc-nav button').nth(1).click();
  assert.ok((await studio.locator('.kc-shelf').innerText()).includes(code));
  const events = await page.evaluate(() => window.trailEvents);
  assert.equal(events[0][0], 'mark');
  assert.equal(events[1][0], 'travel');
  assert.deepEqual(events[0].slice(1), events[1].slice(1));
}

async function testGold(page) {
  const gild = page.locator('.kc-gild');
  await gild.locator('summary').click();
  const brushes = gild.locator('.kc-gold-tools button');
  const clue = brushes.nth(2);
  for (let i = 0; i < 74 && await clue.isEnabled(); i++) {
    await clue.click();
    await gild.locator('.kc-guide').click();
    if (i === 1) {
      const state = await gild.locator('.kc-status').innerText();
      await brushes.first().click();
      await brushes.nth(1).click();
      assert.equal(await gild.locator('.kc-status').innerText(), state);
    }
  }
  assert.ok(await clue.isDisabled());
  assert.equal(await gild.locator('.kc-points button').count(), 0);
  assert.ok(await gild.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await brushes.last().click();
  assert.ok(await clue.isEnabled());
  await gild.locator('summary').click();
}

async function verifyPrint(page, studio) {
  await walkPrint(page, true, async () => {
    assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  });
  const events = await page.evaluate(() => window.printVisits);
  assert.equal(events[0][0], 'mark');
  assert.equal(events[1][0], 'travel');
  assert.deepEqual(events[0].slice(1), events[1].slice(1));
  assert.equal(await studio.locator('.kc-print-counter > select').inputValue(), '1');
  const link = studio.locator('.kc-woodcut a');
  const [image] = await Promise.all([page.waitForEvent('download'), link.click()]);
  assert.equal(image.suggestedFilename(), 'moonware-print.png');
  const bytes = readFileSync(await image.path());
  assert.equal(bytes.toString('ascii', 1, 4), 'PNG');
  assert.equal(bytes.readUInt32BE(16), 440);
  assert.equal(bytes.readUInt32BE(20), 440);
  await image.delete();
  await foldPrint(page, true, async () => {
    assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  });
  const screen = studio.locator('.kc-screen');
  const hall = screen.locator('.kc-screen-prize');
  const code = hall.locator('textarea');
  const first = await code.inputValue();
  assert.match(first, /^MW1-/);
  await screen.getByText(/^(무르기|Undo)$/).click();
  assert.ok(await hall.isHidden());
  await screen.getByText(/^(다시 진행|Redo)$/).click();
  assert.equal(await code.inputValue(), first);
  await hall.locator('input').press('End');
  const [file] = await Promise.all([page.waitForEvent('download'), hall.locator('a').click()]);
  const art = readFileSync(await file.path());
  assert.equal(art.readUInt32BE(16), 960);
  assert.equal(art.readUInt32BE(20), 760);
  await file.delete();
  await hall.locator('select').first().selectOption('2');
  await hall.locator('select').last().selectOption('-2');
  const converted = await code.inputValue();
  assert.notEqual(converted, first);
  await hall.locator('button').click();
  await studio.locator('.kc-wheel').waitFor();
  await studio.locator('.kc-nav button').nth(1).click();
  assert.ok((await studio.locator('.kc-shelf').innerText()).includes(converted));
}
