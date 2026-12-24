// Serve both static project directories with the same path and a trailing slash.
import assert from 'node:assert/strict';

export const views = { pc: [1440,900,false], mobile: [390,844,true], landscape: [844,390,true] };

export async function run({page, url, capture, side, device}) {
  const $ = s => page.locator(s);
  const changed = side === 'after';
  // Stand in for the clipboard without writing to the reviewer's desktop.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { async writeText(text) { window.copied = text; } }, configurable: true
    });
  });
  async function save(name) {
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    // The project is a static document. Retain its normal paper colour on both sides.
    const paper = await page.addStyleTag({content:'html:root,html:root body{background:var(--paper,white)!important}'});
    try {
      await capture(name, 'body');
    } finally {
      await paper.evaluate(el => el.remove());
    }
  }
  const ready = async () => {
    await $('#panorama').evaluate(img => img.decode());
    await $('#views img').evaluateAll(list => Promise.all(list.map(img => img.decode())));
    await page.evaluate(() => scrollTo(0,0));
  };
  const at = async selector => $(selector).evaluate(el => {
    const top = el.getBoundingClientRect().top + scrollY;
    scrollTo(0,Math.round(top - document.querySelector('.mast').offsetHeight - 14));
  });
  async function openImage() {
    await $('#cover-zoom').press('Enter');
    await $('#viewer[open]').waitFor();
    await $('#full').evaluate(img => img.decode());
  }
  for (const lang of ['ko','en']) {
    await page.goto(url + '?lang=' + lang, {waitUntil:'load'});
    await ready();
    if (changed) {
      assert.equal(await $('#views button').count(),5);
      const file = device === 'mobile' ? 'seoul-namsan-portrait.webp' : 'seoul-namsan.webp';
      assert.equal(await $('#panorama').evaluate(img => img.currentSrc.split('/').pop()), file);
      const covers = await page.evaluate(() => performance.getEntriesByType('resource')
        .filter(r => /\/img\/seoul-namsan[^/]*\.webp$/.test(r.name)).map(r => r.name.split('/').pop()));
      assert.deepEqual(covers, [file]);
      assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').filter(r => /\/img\/(light|around)\//.test(r.name)).length),0);
    }
    await save('start-' + lang);
    if (lang === 'en') continue;
    if (changed) {
      await $('#compare').click();
      await $('#day').waitFor({state:'visible'});
      await $('#split-view').press('ArrowRight');
      assert.equal(await $('#split-view').inputValue(),'39');
      await $('#split-view').press('ArrowLeft');
    } else await openImage();
    await save('lighting');
    if (changed) {
      await $('#split-view').fill('71');
      await $('#share-view').click();
      const link = new URL(await page.evaluate(() => window.copied));
      assert.equal(link.search, '?lang=ko&view=namsan&mode=light&split=71');
      await page.goto(link.href);
      await $('#day').waitFor({state:'visible'});
      assert.equal(await $('#split-view').inputValue(), '71');
    }
    await page.keyboard.press('Escape');
    await $('#viewer').waitFor({state:'hidden'});
    if (changed) {
      await $('#around').click();
      await $('#sphere').waitFor({state:'visible'});
      assert.equal(await $('#faces img').count(),6);
      assert.equal(await $('#bearing').textContent(),'103°');
      await page.keyboard.press('ArrowRight');
      assert.notEqual(await $('#bearing').textContent(),'103°');
      await $('#fit').click();
      assert.equal(await $('#bearing').textContent(),'103°');
    } else await openImage();
    await save('around');
    if (changed) {
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('+');
      const bearing = await $('#bearing').textContent();
      await $('#share-view').click();
      const link = new URL(await page.evaluate(() => window.copied));
      assert.equal(link.searchParams.get('mode'),'360');
      await page.goto(link.href);
      await $('#sphere').waitFor({state:'visible'});
      assert.equal(await $('#bearing').textContent(),bearing);
      assert.equal(await $('#fit').textContent(),'150%');
      const visit = () => $('#view-visit').evaluate(a => a.href);
      assert.equal(await visit(), await $('#visit').evaluate(a => a.href));
      assert.equal(new URL(await visit()).searchParams.get('lat'), '37.5517865');
      await $('[data-mode=compare]').click();
      await $('#day').waitFor({state:'visible'});
      assert.equal(await $('#faces img').count(),0);
      await $('#split-view').fill('62');
      await $('[data-mode=photo]').click();
      assert.equal(await $('#night').getAttribute('src'),null);
      assert.equal(await $('#share-view').isVisible(),false);
      await $('[data-mode=around]').click();
      await $('#sphere').waitFor({state:'visible'});
      assert.equal(await $('#bearing').textContent(),bearing);
      assert.equal(await $('#fit').textContent(),'150%');
      await $('[data-mode=compare]').click();
      await $('#day').waitFor({state:'visible'});
      assert.equal(await $('#split-view').inputValue(),'62');
    }
    await page.keyboard.press('Escape');
    await $('#viewer').waitFor({state:'hidden'});
    await $('[data-step="-1"]').first().click();
    await ready();
    await save('jamsil');
    await openImage();
    if (changed) {
      const visit = new URL(await $('#view-visit').evaluate(a => a.href));
      assert.equal(visit.searchParams.get('lon'),'127.0999102');
      assert.equal(visit.searchParams.get('bearing'),'163');
    }
    await save('viewer');
    await $('#close').click();
  }
  for (const lang of ['ko','en']) {
    await page.goto(url + '?lang=' + lang + '#landmarks', {waitUntil:'load'});
    await $('#find').waitFor({state:'visible'});
    await $('landmark-atlas #sheet img').scrollIntoViewIfNeeded();
    await $('landmark-atlas #sheet img[src]').evaluate(img => img.decode());
    await $('#curve polyline').first().waitFor();
    await $('#find').fill(lang === 'ko' ? '평양' : 'Ryugyong');
    if (changed) await $('#north-hit img').evaluate(img => img.decode());
    await at('.finder');
    await save(lang === 'ko' ? 'pyongyang' : 'ryugyong');
    if (lang === 'en') continue;
    await $('#find').fill('Gwanghwamun');
    await at('.finder');
    await save('atlas');
    await $('#district').selectOption('11110');
    await $('button[data-day="we"]').click();
    await $('#hour').fill('18');
    await at('.study');
    await save('figure');
    if (changed) {
      await $('#share-chart').click();
      const link = new URL(await page.evaluate(() => window.copied));
      assert.equal(link.search,'?lang=ko&district=11110&day=we&hour=18');
      assert.equal(link.hash,'#seoulsim');
    }
    await $('.study figcaption').evaluate(el => el.scrollIntoView({block:'end'}));
    await save('share');
    await $('.switch:visible').click();
    await $('#curve polyline').first().waitFor();
    if (changed) {
      assert.equal(await $('#district').inputValue(),'11110');
      assert.equal(await $('#hour').inputValue(),'18');
    }
    await at('.study');
    await save('translated');
  }
}
