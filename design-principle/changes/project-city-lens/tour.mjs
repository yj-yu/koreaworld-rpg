// Use the live coach and tour controls without a running clock, weather or actor motion.
import assert from 'node:assert/strict';
export const views = { pc:[1280,720,false], mobile:[390,844,true], landscape:[844,390,true], compact:[568,320,true], narrow:[320,568,true], keyboard:[568,320,false] };

export async function run({page, url, side, device, capture, touch = views[device][2]}) {
  const fixture = new URL('/__tour__',url).href;
  await page.route(fixture,r => r.fulfill({contentType:'text/html',body:
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body></body>'}));
  await page.goto(fixture);
  await page.evaluate(async touch => {
    const html = new DOMParser().parseFromString(await (await fetch('/')).text(),'text/html');
    for (const css of html.head.querySelectorAll('style,link[rel="stylesheet"]')) {
      document.head.append(document.importNode(css,true));
    }
    for (const href of ['/ui/controls.css','/src/ui/ui.css','/src/ui/exploration.css','/src/mobile-touch.css']) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      document.head.append(link);
    }
    const coach = document.importNode(html.querySelector('#ui-coach'),true);
    document.body.append(coach);
    document.body.className = 'explore';
    if (touch) {
      document.body.classList.add('mb-touch', innerWidth>innerHeight?'mb-land':'mb-port');
      // The location panel measured on the Gwanghwamun entry link.
      document.body.style.setProperty('--follow-y','calc(var(--hud-top) + 44px)');
    }
    coach.classList.add('open');
    coach.querySelector('#uc-n').textContent = '1/3';
    const {createPalaceGuide} = await import('/src/palace-guide.js');
    const THREE = await import('/src/three-ns.js');
    window.__i18n = {on:false};
    const game = {THREE, scene:new THREE.Scene(), P:new THREE.Vector3(-104.86,35.89,-989.48),
      keys:new Set(), st:{mode:'walk',camYaw:2*Math.PI/180},blocked:()=>false,heightAt:()=>0,surfaceAt:()=>0};
    const tour = await createPalaceGuide(game);
    tour.update(.5);
  }, touch);
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"][href^="/"]')].every(l => l.sheet));
  await page.evaluate(() => document.fonts.ready);
  const panel = page.locator('#palace-guide');
  await panel.locator('.invite').waitFor({state:'visible'});
  const record = async (name, open) => {
    await capture(name, '#ui-coach,#palace-guide');
    const state = await page.evaluate(open => {
      const $ = s => document.querySelector(s);
      const rect = s => $(s).getBoundingClientRect();
      const a = rect('#ui-coach'), b = rect('#palace-guide ' + (open?'.card':'.invite'));
      const overlap = a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top;
      const blocked = ['#uc-next','#uc-skip',open?'#palace-guide .quit':'#palace-guide .invite'].filter(s => {
        const r = rect(s);
        return !$(s).contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      });
      return {coach:[a.x,a.y,a.width,a.height],guide:[b.x,b.y,b.width,b.height],overlap,blocked,
        fits:b.x>=0 && b.right<=innerWidth && b.y>=0 && b.bottom<=innerHeight};
    },open);
    console.log(device, name, JSON.stringify(state));
    if (side === 'after') {
      assert(!state.overlap && state.fits);
      assert.deepEqual(state.blocked, []);
    }
  };
  await record('tour-invite',false);
  await panel.locator('.invite').click();
  await record('tour-card',true);
  if (side === 'after') {
    const walk = panel.locator('.auto');
    if (Object.hasOwn(views,device)) {
      const target = await walk.boundingBox(), card = await panel.locator('.card').boundingBox();
      assert(target.y + target.height <= card.y + card.height, 'Scroll required to start walking');
    }
    await walk.click({timeout:4000});
    assert.equal(await walk.getAttribute('aria-pressed'), 'true');
    await walk.click({timeout:4000});
    assert.equal(await walk.getAttribute('aria-pressed'), 'false');
    await page.locator('#ui-coach').evaluate(el => el.classList.remove('open'));
    await panel.locator('.quit').click({timeout:4000});
    assert(await panel.isHidden());
  }
}
