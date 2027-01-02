// The loading screens lift once the place stands still, never earlier, and never keep the player out for good.
import assert from 'node:assert/strict';
import { settle, meter, remaining, travel, countFiles } from '../public/ui/arrive.js';

const city = left => {
  const G = { left, worldFrames: 0, skips: 0, zeroHitch: { info: { get skips() { return G.skips; } } },
    streamer: { pendingUploads: 0, committedCount: 0, stats: () => ({ inFlight: G.left, queued: 0, commitQueueLen: 0 }) } };
  const t = setInterval(() => {
    G.worldFrames++;
    if (G.left && G.drain !== false) { G.left--; G.streamer.committedCount++; }
  }, 5);
  G.end = () => clearInterval(t);
  return G;
};

{ // Streets first, then the late body. Both are waited for, and the share only reaches 1 when nothing is left.
  const G = city(5), seen = [];
  let body = false;
  setTimeout(() => { body = true; }, 250);
  assert.equal(remaining(G, [{ busy: true }, null, undefined], [() => false]), 10);
  assert.equal(await settle(G, { need: [() => body], on: f => seen.push(f) }), true);
  assert.ok(body, 'lifted before the body was there');
  assert.equal(G.left, 0);
  assert.ok(seen[0] < 1 && seen.at(-1) === 1);
  G.end();
}
{ // One file asks for the next: a short gap between two is not the end.
  const G = city(1);
  setTimeout(() => { G.left = 3; }, 120);
  const t0 = performance.now();
  assert.equal(await settle(G, { rest: 250 }), true);
  assert.ok(performance.now() - t0 >= 370, 'lifted in the gap between two files');
  G.end();
}
{ // Hidden frames may go by without a picture. The last objects have to be in one before the screen goes.
  const G = city(1), info = { render: { frame: 7 } };
  G.renderer = { info };
  setTimeout(() => { info.render.frame++; }, 300);
  const t0 = performance.now();
  assert.equal(await settle(G), true);
  assert.ok(performance.now() - t0 >= 290, 'lifted before anything was drawn');
  G.end();
}
{ // Request the last picture after quiet updates. Keep waiting until it is actually drawn.
  const G = city(3), info = { render: { frame: 5 } };
  G.renderer = { info };
  let scheduled = false;
  assert.equal(await settle(G, { ms: 1500, repaint() {
    assert.equal(G.left, 0);
    if (!scheduled) setTimeout(() => { info.render.frame++; }, 60);
    scheduled = true;
  } }), true);
  assert.ok(scheduled && info.render.frame === 6);
  G.end();
}
{ // From the press on, files of the game that are still coming hold the screen. Sounds and other servers do not.
  const open = [], plain = globalThis.fetch;
  globalThis.document = { baseURI: 'https://koop.test/?a=1', querySelector: () => null };
  globalThis.fetch = () => new Promise((ok, no) => open.push([ok, no]));
  let play; globalThis.__koopPlay = new Promise(ok => { play = ok; });
  const own = globalThis.fetch, G = city(0);
  countFiles();
  void fetch('sfx/horn.mp3'); void fetch('https://weather.test/now');
  assert.equal(remaining(G), 0);
  void fetch('data/a.json'); fetch(new URL('data/b.json', document.baseURI)).catch(() => {});
  assert.equal(remaining(G), 2);
  open[2][0](); open[3][1](Error('gone')); await 0; await 0;
  assert.equal(remaining(G), 0, 'a failed file holds nobody');
  G.end();
  let polls = 0;
  assert.equal(await settle(G, { ms: 2000, on() {
    if (++polls === 2) {
      fetch('https://koop.test/models/door.glb');
      open.at(-1)[0](); // it finished before the next poll
    }
    ++G.worldFrames;
  } }), true);
  assert.ok(polls >= 6, 'three frames after the last local file');
  play(); await 0; await 0;
  assert.equal(globalThis.fetch, own, 'nothing stays in the way while playing');
  globalThis.fetch = plain; delete globalThis.__koopPlay;
}
{ // A file that never answers: the city opens after the stall, long before the limit.
  const G = city(3); G.drain = false;
  const t0 = performance.now();
  assert.equal(await settle(G, { ms: 5000, stall: 200 }), false);
  assert.ok(performance.now() - t0 < 1500);
  G.end();
}
{ // Slow but moving work is not a stall. The limit still holds when frames never come.
  const G = city(0); G.end();
  const t0 = performance.now();
  assert.equal(await settle(G, { ms: 300, stall: 100 }), false, 'no frame was drawn');
  assert.ok(performance.now() - t0 >= 290);
}
{ // Objects skipped while their shaders are built are still missing from the picture.
  const G = city(0); G.skips = 2;
  setTimeout(() => { G.skips = 0; }, 200);
  const t0 = performance.now();
  assert.equal(await settle(G), true);
  assert.ok(performance.now() - t0 >= 190);
  G.end();
}
{ // The new renderer counts what it leaves out. New work that arrives late is no stall either.
  const G = city(0); let shaders = 6;
  G.renderer = { get unfinished() { return shaders; } };
  const t = setInterval(() => { shaders += shaders > 5 ? -1 : shaders ? 1 : 0; }, 60);
  setTimeout(() => { clearInterval(t); shaders = 0; }, 500);
  const t0 = performance.now();
  assert.equal(await settle(G, { ms: 5000, stall: 200 }), true);
  assert.ok(performance.now() - t0 >= 490);
  G.end();
}
{ // Slow shaders hold the screen past its usual limit, up to one of their own. A phone lifted it with 95 of them left.
  const G = city(0); let shaders = 6;
  G.renderer = { get unfinished() { return shaders; } };
  const t = setInterval(() => { shaders = Math.max(0, shaders - 1); }, 80);
  assert.equal(await settle(G, { ms: 100, stall: 50 }), true);
  assert.equal(shaders, 0);
  clearInterval(t); shaders = 1;
  const t0 = performance.now();
  assert.equal(await settle(G, { ms: 50, stall: 50, shaders: 300 }), false, 'a shader that never comes');
  assert.ok(performance.now() - t0 < 1000);
  G.end();
}
{ // A slow frame delayed the poll that would have noticed the last
  // shader. It must still wait for the drawing instead of reporting a stall.
  const G = city(0); G.end();
  let shaders = 1;
  G.renderer = { get unfinished() { return shaders; } };
  const result = await settle(G, {
    ms: 3000, stall: 15, on() { shaders = 0; ++G.worldFrames; },
  });
  assert.equal(result, true);
  assert.ok(G.worldFrames >= 4);
}
{ // A complete tile arrived between two idle polls. Counting earlier
  // pictures to release the cover would leave that tile invisible.
  const G = city(0); G.end();
  let polls = 0;
  G.streamer.committedCount = 0;
  const result = await settle(G, { ms: 2000, on() {
    if (++polls === 2) ++G.streamer.committedCount;
    ++G.worldFrames;
  } });
  assert.equal(result, true);
  assert.ok(polls >= 6, 'three new frames after noticing the tile');
}
{ // The bar never goes back, creeps while nothing is reported, and stays under its ceiling.
  const seen = [], bar = meter(v => seen.push(v), 4);
  bar.to(0, .5);
  await new Promise(r => setTimeout(r, 120));
  const crept = bar.at;
  assert.ok(crept > 0 && crept < .5, 'creeps below the ceiling');
  bar.to(.4); bar.to(.1);
  await new Promise(r => setTimeout(r, 200));
  assert.ok(bar.at >= .39 && bar.at < .5);
  bar.full();
  assert.equal(seen.at(-1), 1);
  assert.ok(seen.every((v, i) => !i || v >= seen[i - 1]), 'the bar went back');
}
{ // Behind another screen a jump only moves the player.
  globalThis.document = { querySelector: () => ({}) };
  assert.equal(await travel({}, '서면', async on => { assert.equal(on, undefined); return 7; }), 7);
}
{ // Changing citizen must lift an open travel cover even when the map request hangs.
  const noop = () => {}, keys = new EventTarget(), root = globalThis;
  let open = false, calls = 0, releases = 0, finish;
  root.window = keys;
  root.HTMLDialogElement = class {};
  root.document = {
    hidden: true, querySelector: () => null, body: { append: noop },
    createElement: () => ({
      setAttribute: noop, addEventListener: noop,
      querySelector: () => ({ style: { setProperty: noop }, dataset: {}, focus: noop }),
      showModal() { open = true; }, close() { open = false; }, remove: noop
    })
  };
  const move = new AbortController(), ride = () => travel({}, '부산역', () => {
    calls++;
    return new Promise(r => { finish = r; });
  }, { signal: move.signal, off() { releases++; } });
  const waiting = ride();
  assert.ok(open);
  move.abort();
  await new Promise(r => setImmediate(r));
  const blocked = open;
  finish(false);
  assert.equal(await waiting, false);
  assert.equal(blocked, false, 'left a loading screen behind');
  assert.deepEqual([calls, releases], [1, 1]);
  assert.equal(await ride(), false);
  assert.deepEqual([calls, releases], [1, 1], 'an already cancelled ride never starts');
  assert.equal(await travel({}, '전주역', async () => false), false);
  assert.equal(open, false);
}
{ // Staged tiles go to the graphics card with every look. Behind the screen a picture comes once a second at most: five
  // tiles took five seconds, with nothing else left to do.
  const G = city(0), info = { render: { frame: 3 } };
  let sent = 0, pictures = 0;
  G.renderer = { info }; G.camera = {};
  G.streamer.pendingUploads = 5;
  G.streamer.advanceUploads = (renderer, camera) => { assert.equal(renderer, G.renderer); assert.equal(camera, G.camera); sent++; G.streamer.pendingUploads--; return true; };
  const t0 = performance.now();
  assert.equal(await settle(G, { ms: 3000, repaint() { assert.equal(G.streamer.pendingUploads, 0, 'a picture was asked for while uploads still moved'); pictures++; info.render.frame++; } }), true);
  assert.equal(sent, 5);
  assert.ok(pictures >= 1 && performance.now() - t0 < 900, 'the uploads waited for pictures');
  G.end();
}
{ // Pages that were never drawn have no buffer yet, so nothing can be sent. Only then a picture is asked for, and the upload goes on after it.
  const G = city(0), info = { render: { frame: 0 } };
  let pages = false, asked = 0, sent = 0;
  G.renderer = { info }; G.camera = {};
  G.streamer.pendingUploads = 2;
  G.streamer.advanceUploads = () => { if (!pages) return false; sent++; G.streamer.pendingUploads--; return true; };
  assert.equal(await settle(G, { ms: 3000, repaint() { asked++; setTimeout(() => { pages = true; info.render.frame++; }, 50); } }), true);
  assert.ok(asked >= 1 && sent === 2);
  assert.equal(G.streamer.pendingUploads, 0);
  G.end();
}
{ // A renderer without this way of sending keeps the old one: the upload is left to the pictures.
  const G = city(0), info = { render: { frame: 0 } };
  G.renderer = { info };
  G.streamer.pendingUploads = 1;
  setTimeout(() => { G.streamer.pendingUploads = 0; info.render.frame++; }, 120);
  assert.equal(await settle(G, { ms: 3000, repaint() { info.render.frame++; } }), true);
  G.end();
}
{ // The last picture left two objects out while their shaders were built, and nothing else is pending. Before, the screen
  // waited for the next hidden picture, a second away, each time. Now it asks, a few looks apart, until a picture is whole.
  const G = city(0), info = { render: { frame: 1 } };
  let asked = 0, looks = 0; const gaps = [];
  G.renderer = { info }; G.skips = 2;
  const t0 = performance.now();
  assert.equal(await settle(G, { ms: 4000, on() { looks++; }, repaint() {
    gaps.push(looks); asked++;
    setTimeout(() => { info.render.frame++; if (asked >= 3) G.skips = 0; }, 10);
  } }), true);
  assert.ok(asked >= 3, 'two pictures with something missing, then the whole one: ' + asked);
  assert.ok(gaps[1] - gaps[0] >= 3 && gaps[2] - gaps[1] >= 3, 'a shader gets a few looks of time before the next picture: ' + gaps);
  assert.ok(performance.now() - t0 < 1500);
  G.end();
}
{ // While tiles are still coming no picture is asked for on account of a missing shader: the time belongs to the building.
  const G = city(3), info = { render: { frame: 1 } };
  G.renderer = { info }; G.skips = 1; G.drain = false;
  let early = 0, open = false;
  setTimeout(() => { open = true; G.drain = true; }, 400);
  assert.equal(await settle(G, { ms: 4000, repaint() { if (!open) early++; info.render.frame++; G.skips = 0; } }), true);
  assert.equal(early, 0);
  G.end();
}
{ // Only the body is missing, and nothing is on its way for it. A new body stays hidden until every part of it was in a picture
  // once, and the next hidden picture was a second away each time. Pictures are asked for, but not while tiles still come.
  const G = city(2), info = { render: { frame: 1 } };
  let asked = 0, early = 0, body = false;
  G.renderer = { info }; G.drain = false;
  setTimeout(() => { G.drain = true; }, 250);
  const t0 = performance.now();
  assert.equal(await settle(G, { ms: 4000, need: [() => body], repaint() {
    if (G.left) early++;
    asked++;
    setTimeout(() => { info.render.frame++; if (asked >= 2) body = true; }, 10);
  } }), true);
  assert.equal(early, 0, 'a picture was asked for while tiles were coming');
  assert.ok(body && asked >= 2, 'the body needed two pictures: ' + asked);
  assert.ok(performance.now() - t0 < 1800);
  G.end();
}
{ // Where the hidden loop draws often enough by itself, nothing is asked for on top of it.
  const G = city(0), info = { render: { frame: 1 } };
  let asked = 0;
  G.renderer = { info }; G.skips = 1;
  const own = setInterval(() => { info.render.frame++; }, 15);
  setTimeout(() => { G.skips = 0; }, 500);
  assert.equal(await settle(G, { ms: 4000, repaint() { if (G.skips) asked++; } }), true);
  clearInterval(own);
  assert.equal(asked, 0);
  G.end();
}
console.log('[PASS] loading screens wait for the place, move forward and always let go');
