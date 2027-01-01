// Two isolated browsers use the actual Together encoder and peer state
// handler. Relay the third look slot locally. Never contact a live room.
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined });
const base = 'https://block.test';
const root = new URL('../public/', import.meta.url);
const lib = new URL('../node_modules/three/build/', import.meta.url);

async function enter(id) {
  const p = await browser.newPage();
  await p.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== base) return route.abort();
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<main></main>' });
    const file = url.pathname.startsWith('/three/') ? new URL(url.pathname.slice(7), lib) : new URL(url.pathname.slice(1), root);
    if (file.href.startsWith(root.href) && /\/npc\/(seoul-citizens|routines)\.json$/.test(file.pathname)) {
      return route.fulfill({ contentType: 'application/json', body: await readFile(file) });
    }
    if (!file.pathname.endsWith('.js') || !(file.href.startsWith(lib.href) || file.href.startsWith(root.href))) return route.abort();
    await route.fulfill({ contentType: 'text/javascript', body: await readFile(file) });
  });
  await p.goto(base);
  await p.evaluate(async id => {
    const THREE = await import('/three/three.module.js');
    const { createOnline } = await import('/online/univ-online.js');
    const { blockLink } = await import('/online/block-room.js');
    const { match, tables } = await import('/god/introductions/block-match.js');
    const { crowd } = await import('/god/introductions/block-game.js');
    const sockets = [];
    window.WebSocket = class {
      constructor() { sockets.push(this); this.readyState = 1; }
      send() {}
      close() { this.readyState = 3; }
    };
    const st = { mode: 'walk', pos: new THREE.Vector3(), yaw: 0 };
    const online = createOnline({
      THREE, st, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(),
      PP: () => ({ get: () => ({ id, name: id }) }), WORLD_ID: 'model',
      SERVER: 'wss://block.test/', COLORS: ['#abcdef'], OKEY: 'practice', cleanRoom: String,
      makePerson: () => new THREE.Group(), makeSuit: () => new THREE.Group(),
    });
    online.join('test', id);
    const deliver = event => sockets[0].onmessage({ data: JSON.stringify(event) });
    deliver({ t: 'welcome', id, token: 'test', players: [] });
    const link = blockLink();
    let game = id === 'host' ? match({ link, seed: 682 }) : null;
    window.round = {
      async darkroom() {
        game.close();
        const { showNotebook } = await import('/god/introductions/open.js');
        showNotebook();
      },
      packet() { return { id, look: online._encode().look }; },
      receive(packet) {
        deliver({ t: 'state', players: [{ ...packet, x: 1, y: 0, z: 2, name: packet.id, speed: 0, yaw: 0 }] });
        if (!game) game = match({ link, table: tables(link)[0], slot: 1 });
      },
      update(second) {
        game.tick((second + 30) * 1000);
        if (id === 'guest' && second >= 0 && second % 30 === 0) game.choose(2);
        const { look } = online._encode();
        return { packet: { id, look }, positions: crowd(game.frame).map(p => [p.x, p.y, p.state]), frame: game.frame };
      },
      leave() {
        game.close();
        const out = online._encode().look;
        online.leave();
        return { out, detached: blockLink() === null };
      },
    };
  }, id);
  return p;
}

try {
  const [host, guest] = await Promise.all([enter('host'), enter('guest')]);
  let state;
  for (const second of [-28, 0, 8, 29, 30, 61, 96, 171, 257, 299, 300]) {
    state = await host.evaluate(s => window.round.update(s), second);
    assert.match(state.packet.look[2], /^h[0-9a-z]{15}$/);
    const reply = await guest.evaluate(([s, packet]) => {
      window.round.receive(packet);
      return window.round.update(s);
    }, [second, state.packet]);
    assert.match(reply.packet.look[2], /^j[0-9a-z]{15}$/);
    assert.deepEqual(reply.positions, state.positions);
    assert.deepEqual(reply.frame, state.frame);
    await host.evaluate(packet => window.round.receive(packet), reply.packet);
  }
  assert.equal(state.frame.orders[1], 2);
  const key = (p, k) => p.locator('[data-key="' + k + '"]');
  const press = (p, k) => key(p, k).click({ timeout: 8000 });
  async function pass(from, to, prefix) {
    const packet = await from.evaluate(() => window.round.packet());
    assert.match(packet.look[2], prefix);
    await to.evaluate(packet => window.round.receive(packet), packet);
  }
  await Promise.all([host, guest].map(async p => {
    await p.evaluate(() => window.round.darkroom());
    await press(p, 'city');
    await press(p, 'cityPhoto');
    await press(p, 'lensLive');
    assert.equal((await p.evaluate(() => window.round.packet())).look.length, 2);
  }));
  await press(host, 'liveHost');
  await pass(host, guest, /^u[0-9a-z]{15}$/);
  await press(guest, 'liveRefresh');
  await press(guest, 'liveJoin0');
  await pass(guest, host, /^y[0-9a-z]{15}$/);
  await key(host, 'liveStatus').waitFor({ timeout: 5000 });
  await pass(host, guest, /^u/);
  await press(guest, 'liveSend1');
  await press(host, 'liveSend9');
  await pass(host, guest, /^u/);
  await pass(guest, host, /^y/);
  await key(host, 'liveClocks').waitFor({ timeout: 5000 });
  await key(guest, 'liveClocks').waitFor({ timeout: 5000 });
  const saved = await key(host, 'liveCode').inputValue();
  assert.equal(saved, await key(guest, 'liveCode').inputValue());
  await press(host, 'liveLeave');
  await press(guest, 'liveLeave');
  await key(host, 'liveRecovery').locator('summary').click();
  await press(host, 'liveSaved0');
  assert.equal(await key(host, 'liveChecked').inputValue(), saved);
  await press(host, 'liveResume');
  await pass(host, guest, /^u/);
  await press(guest, 'liveRefresh');
  await press(guest, 'liveAccept0');
  await pass(guest, host, /^y/);
  await key(host, 'liveClocks').waitFor({ timeout: 5000 });
  await pass(host, guest, /^u/);
  await key(guest, 'liveClocks').waitFor({ timeout: 5000 });
  assert.equal(saved, await key(guest, 'liveCode').inputValue());
  await pass(guest, host, /^y/);
  for (const p of [host, guest]) {
    const times = (await key(p, 'liveClocks').getAttribute('aria-label', { timeout: 5000 })).match(/\d\d:\d\d/g);
    const minute = t => Number(t.slice(0,2)) * 60 + Number(t.slice(-2));
    await press(p, 'liveOffset' + (4 + (minute(times[0]) - minute(times[1])) / 15));
    assert.equal(await key(p, 'liveSolved').count(), 0);
  }
  await pass(host, guest, /^u/);
  await pass(guest, host, /^y/);
  for (const p of [host, guest]) {
    await key(p, 'liveSolved').waitFor({ timeout: 5000 });
    await press(p, p === host ? 'liveLeave' : 'lensSolo');
    assert.equal((await p.evaluate(() => window.round.packet())).look.length, 2);
  }
  console.log('Two darkroom players independently confirmed the same clock and released their slot');
  for (const p of [host,guest]) {
    await press(p,'cityField');
    await press(p,'fieldPair');
    await key(p,'radioLobby').locator(':scope > summary').click();
  }
  await press(host,'radioHost');
  await pass(host,guest,/^f/);
  await press(guest,'radioRefresh');
  await press(guest,'radioJoin0');
  await pass(guest,host,/^g/);
  await key(host,'radioLinked').waitFor();
  await pass(host,guest,/^f/);
  await key(guest,'radioLinked').waitFor();
  async function reconnect(value) {
    for (const p of [host,guest]) {
      await press(p,'radioLeave');
      assert.equal((await p.evaluate(() => window.round.packet())).look.length,2);
      await key(p,'radioLobby').locator(':scope > summary').click();
    }
    await key(host,'radioRecovery').locator('summary').click();
    await press(host,'radioSaved0');
    assert.equal(await key(host,'radioReviewedCode').inputValue(),value);
    await press(host,'radioResume');
    await pass(host,guest,/^f/);
    await press(guest,'radioRefresh');
    await press(guest,'radioInspect0');
    assert.equal(await key(guest,'radioReviewedCode').inputValue(),value);
    assert.equal((await guest.evaluate(() => window.round.packet())).look.length,2);
    await press(guest,'radioAccept');
    await pass(guest,host,/^g/);
    await key(host,'radioLinked').waitFor();
    await pass(host,guest,/^f/);
    await key(guest,'radioLinked').waitFor();
    for (const p of [host,guest]) {
      assert.equal(await key(p,'radioBackup').inputValue(),value);
      assert.equal(await key(p,'frameDone').count(),0);
    }
  }
  for (const [caller,listener,id,pattern] of [
    [host,guest,2,/^f/],[guest,host,3,/^g/],[guest,host,4,/^g/],
  ]) {
    await key(caller,'frameReveal').waitFor();
    assert.equal(await key(listener,'frameReveal').count(),0);
    await press(caller,'frameReveal');
    await press(caller,'frameSend'+id);
    await pass(caller,listener,pattern);
    const value = await key(caller,'radioBackup').inputValue();
    await listener.waitForFunction(code => document.querySelector('[data-key="radioBackup"]')?.value === code,value);
    if (id === 2) await reconnect(value);
  }
  await press(host,'framePick2');
  await press(host,'framePick5');
  await press(host,'frameVerify');
  await key(host,'frameDone').waitFor();
  await reconnect(await key(host,'radioBackup').inputValue());
  console.log('Both readers resumed an interrupted call and discarded an unpaired confirmation');
  for (const p of [host,guest]) {
    await key(p,'frameSolve').waitFor();
    await press(p,'framePick2');
    await press(p,'framePick5');
    await press(p,'frameVerify');
    assert.equal(await key(p,'radioBoth').count(),0);
  }
  await pass(host,guest,/^f/);
  await pass(guest,host,/^g/);
  for (const p of [host,guest]) {
    await key(p,'radioBoth').waitFor({ timeout:8000 });
    await press(p,p === host ? 'radioLeave' : 'fieldSolo');
    assert.equal((await p.evaluate(() => window.round.packet())).look.length,2);
  }
  console.log('Two radio readers agreed on calls and independently restored both routes');
  for (const p of [host, guest]) {
    const { out, detached } = await p.evaluate(() => window.round.leave());
    assert.ok(detached);
    assert.deepEqual(out, ['c100x100y0', 'mw']);
  }
  console.log('Two Together clients agreed on all 16 walkers, guest order and teardown');
} finally {
  await browser.close();
}
