// node tests/music-focus.mjs. Real mobile phone and player, deterministic media events without a codec.
import { python } from '../scripts/lib/python.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
let driver;
try { driver = require.resolve('playwright'); } catch {
  driver = execFileSync(python, ['-c',
    "import pathlib, playwright; print(pathlib.Path(playwright.__file__).parent / 'driver' / 'package')"
  ], { encoding:'utf8' }).trim();
}
const root = path.resolve('public'), chrome = '/usr/bin/google-chrome';
const browser = await require(driver).chromium.launch({ executablePath: process.env.CHROMIUM_PATH || (existsSync(chrome) ? chrome : undefined) });
try {
  for (const lang of ['ko', 'en']) {
    const page = await browser.newPage({ viewport:{ width:390, height:844 }, isMobile:true, hasTouch:true, locale:lang });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', r => {
      const u = new URL(r.request().url()), file = path.resolve(root, '.' + u.pathname);
      if (u.origin !== 'http://localhost') return r.abort();
      if (u.pathname === '/') return r.fulfill({ contentType:'text/html', body:
        '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body class="mb-touch mb-port">' });
      return file.startsWith(root + path.sep) ? r.fulfill({ path:file }) : r.abort();
    });
    await page.goto('http://localhost/');
    await page.addStyleTag({ path:'src/ui/ui.css' }); // the place and size of the phone, which phone.css builds on
    if (lang === 'en') {
      await page.addScriptTag({ path:'public/i18n/i18n.js' });
      await page.evaluate(() => window.__i18n.enable());
    }
    await page.evaluate(async origin => {
      window.AudioContext = window.webkitAudioContext = undefined;
      window.Audio = class extends EventTarget {
        constructor() { super(); window.audio = this; }
        play() { this.paused = this.ended = false; this.dispatchEvent(new Event('playing')); }
        pause() { this.paused = true; this.dispatchEvent(new Event('pause')); }
        finish() { this.ended = true; this.dispatchEvent(new Event('ended')); }
      };
      window.__god = { s:{ gift:true } };
      const spot = { name:'Park',x:60,z:0,start:16,end:19,wait:() => spot,near:() => false,here:() => true,release() {} };
      const G = window.__game = { st:{ pos:{x:0,y:0,z:0}, mode:'drive' }, manifest:{ origin }, map:{ dest:null, clearDest() { this.dest = null; } }, // phone.setNav clears the map destination it set (d4edffc0)
       
        renderer:{ domElement:document.createElement('canvas') }, clockH:() => 17,
        ensureQuests:async () => ({ state:{won:0}, stats:() => ({won:0}), addWon:() => true }),
        npc:{ who:() => ({displayName:'Jin'}), meetingSpot:() => spot } };
      const { createPhone } = await import('./phone/phone.js');
      window.phone = await createPhone({ G, toast() {} });
      window.focusLog = [];
      addEventListener('koop:music-focus', e => focusLog.push(e.detail.active));
      phone.call('friend');
      window.sound = (await import('./music/player.js')).soundtrack();
      sound.start(0,'radio');
      if (sound.state().status !== 'held') throw Error('player loaded during call');
      document.querySelector('.call .no').click();
      phone.go('set');
      window.volumeEvents = 0;
      sound.listen((s, time) => { if (time) volumeEvents++; });
    }, JSON.parse(readFileSync('public/chunks/manifest.json','utf8')).origin);
    await page.locator('#ph-vol').fill('0');
    assert.deepEqual(await page.evaluate(() => [audio.volume, volumeEvents]), [0,1]);
    await page.evaluate(() => phone.go(null));
    await page.waitForSelector('.ph-now');
    assert.match(await page.locator('.ph-now').textContent(), /Spring In Sight/);
    await page.locator('.ph-now').tap();
    await page.waitForSelector('.mu-state');
    assert.equal(await page.locator('.mu-state').textContent(), lang === 'ko' ? '차량 라디오' : 'Car radio');
    assert.equal(await page.locator('#ph-vol').inputValue(), '0');
    await page.locator('#ph-vol').fill('0.6');
    assert.deepEqual(await page.evaluate(() => {
      const status = () => sound.state().status, tap = s => document.querySelector('.call ' + s).click();
      phone.close(); phone.call('friend'); tap('.yes');
      const accepted = status();
      sound.hold('busk',true); tap('.btn.k');
      const busking = status();
      sound.hold('busk',false);
      phone.call('friend'); tap('.yes'); phone.close();
      const closed = status();
      phone.call('friend'); tap('.yes'); dispatchEvent(new Event('koop:body'));
      const switched = status();
      phone.call('friend'); tap('.yes'); tap('.btn.g');
      if (phone.nav?.name !== 'Park' || status() !== 'playing') throw Error('meeting accepted');
      phone.setNav(null);
      sound.pause(); phone.call('friend'); phone.toggle(false);
      return [volumeEvents,accepted,busking,closed,switched,status(),phone.open];
    }), [2,'held','held','playing','playing','paused',false]);
    await page.evaluate(() => {
      sound.start(); phone.call('friend');
      const now = Date.now;
      Date.now = () => now() + 21000;
    });
    await page.waitForFunction(() => !document.body.classList.contains('phone-call'));
    assert.deepEqual(await page.evaluate(() => focusLog), Array(7).fill([true,false]).flat());
    assert.equal(await page.evaluate(() => sound.state().status), 'playing');
    const gains = await page.evaluate(async () => {
      const { createCityDiscovery } = await import('./journey/city-discovery.js');
      const G = __game, O = G.manifest.origin, toXZ = (lat,lon) => [(lon-O.lon)*O.kx,(O.lat-lat)*O.kz];
      const cd = createCityDiscovery({ G, toXZ, toast() {}, reward() {}, teleport() {} });
      const next = () => { audio.finish(); return Math.round(audio.volume*100); };
      const seoul = next();
      [G.st.pos.x,G.st.pos.z] = toXZ(35.1577,129.0596);
      cd.setToastLevel('quiet'); const quiet = next();
      cd.setToastLevel('all');
      return [seoul,quiet,next()];
    });
    assert.deepEqual(gains,[60,60,18]);
    await page.evaluate(() => { phone.go('music'); audio.duration = 120; sound.seek(43); });
    const row = page.locator('.mu-song[aria-current=true]');
    for (const status of ['paused','playing']) {
      await row.tap();
      assert.deepEqual(await page.evaluate(() => [sound.state().status, audio.currentTime]), [status,43]);
    }
    assert.deepEqual(await page.evaluate(() => {
      const snapshot = () => [sound.state().status, sound.state().intent, audio.paused];
      audio.pause();
      const paused = snapshot();
      audio.play(); // external resume
      const resumed = snapshot();
      sound.hold('call', true);
      audio.play(); // the call still has focus
      const blocked = snapshot();
      sound.hold('call', false);
      return [paused, resumed, blocked, snapshot()];
    }), [['paused', false, true], ['playing', true, false], ['held', true, true], ['playing', true, false]]);
    await page.locator('[data-mu=repeat]').tap();
    assert.equal(await page.locator('[data-mu=repeat]').getAttribute('aria-pressed'), 'true');
    await page.setViewportSize({ width:480, height:320 });
    await page.evaluate(() => { document.body.classList.replace('mb-port','mb-land'); phone.go(null); });
    await page.locator('.ph-now').tap();
    await page.locator('[data-song="5"]').tap();
    assert.equal(await page.evaluate(() => sound.state().index), 5);
    assert.equal(await page.evaluate(() => {
      const c = document.querySelector('#ph .ph-c');
      c.scrollTop = c.scrollHeight;
      const reach = sel => {
        const el = c.querySelector(sel), b = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(b.x + b.width/2, b.y + b.height/2));
      };
      const end = ['[data-seek]','[data-mu=play]','#ph-vol'].every(reach);
      // The phone is 220 px high on this screen: the switch is one short scroll above the last line, still beside the play button.
      c.querySelector('[role=switch] i').scrollIntoView({ block:'nearest' });
      return c.clientWidth === c.scrollWidth && end && ['[data-mu=play]','[role=switch] i'].every(reach);
    }), true, 'player and trivia remain reachable at the end of a narrow landscape playlist');
    await page.locator('[role=switch]').press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('role')), 'switch');
    await page.locator('#ph-vol').press('Backspace');
    await page.waitForSelector('.ph-now');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.getElementById('ph').inert), true);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => !!document.activeElement.closest('#ph')), false);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('[PASS] radio, music, calls and displayed trivia',lang);
  }
} finally { await browser.close(); }
