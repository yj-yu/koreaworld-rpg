#!/usr/bin/env node
// Starts the test build of the Android app on a connected device or emulator, against the finished game in dist/:
// first start, download of the base pack, the game from the files of the phone, and a start without the site.
// Usage: node scripts/app/android-check.mjs [app-debug.apk] [folder for pictures]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const APK = process.argv[2] || 'apps/android/app/build/outputs/apk/debug/app-debug.apk', OUT = process.argv[3] || 'out/android', ID = 'io.github.yjyu.koop', PORT = 4180;
fs.mkdirSync(OUT, { recursive: true });
const adb = (...a) => execFileSync('adb', a, { encoding: a[0] === 'exec-out' ? null : 'utf8', maxBuffer: 64e6, timeout: 120e3, stdio: ['ignore', 'pipe', 'pipe'] });
const wait = ms => new Promise(done => setTimeout(done, ms));
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', json: 'application/json', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml' };
let asked = [];
const site = http.createServer((q, r) => {
  const f = decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1) || 'index.html'; asked.push(f);
  fs.readFile(path.join('dist', path.normalize('/' + f)), (e, bytes) => {
    if (e) { r.writeHead(404); return r.end(); }
    r.setHeader('content-type', TYPES[f.split('.').pop()] || 'application/octet-stream');
    if (/gzip/.test(q.headers['accept-encoding']) && bytes.length > 1000) { bytes = zlib.gzipSync(bytes, { level: 1 }); r.setHeader('content-encoding', 'gzip'); }
    r.end(bytes);
  });
}).listen(PORT);

// Runs a line in the page the app shows, over the developer port of its WebView.
async function page(line) {
  const pid = adb('shell', 'pidof', ID).trim();
  adb('forward', 'tcp:9333', 'localabstract:webview_devtools_remote_' + pid);
  const [view] = await (await fetch('http://127.0.0.1:9333/json')).json(), ws = new WebSocket(view.webSocketDebuggerUrl);
  try {
    await new Promise((done, no) => { ws.onopen = done; ws.onerror = no; });
    const answer = new Promise(done => { ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id === 1) done(m.result || { exceptionDetails: { text: m.error?.message || 'no result' } }); }; });
    ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: line, returnByValue: true, awaitPromise: true } }));
    const r = await Promise.race([answer, wait(60e3).then(() => { throw new Error('no answer'); })]);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  } finally { ws.close(); }
}
async function until(what, line, seconds) {
  let last;
  for (const end = Date.now() + seconds * 1e3; Date.now() < end; await wait(2000)) try { last = await page(line); if (last) return last; } catch (e) { last = String(e.message || e); if (/device '.*' not found/.test(last)) throw new Error(what + ': the emulator itself stopped, ' + last); }
  picture('failed'); throw new Error(what + ': not after ' + seconds + ' s, last ' + last);
}
const picture = name => { try { fs.writeFileSync(path.join(OUT, name + '.png'), adb('exec-out', 'screencap', '-p')); } catch (e) { console.log('no picture', String(e).slice(0, 200)); } };
// Presses start and waits for the street: the loading screen gone, map tiles in place and frames going by.
async function street(name) {
  await until('start button', `document.getElementById('start').style.display === 'block'`, 300);
  await page(`document.getElementById('start').click()`); const t = Date.now();
  const seen = await until('street', `document.getElementById('loading').style.display === 'none' && window.__game.streamer.committedCount > 0 && JSON.stringify({ frame: window.__game.renderer.info.render.frame, tiles: window.__game.streamer.committedCount })`, 420);
  await wait(20e3); const after = await page(`window.__game.renderer.info.render.frame`); picture(name);
  console.log(`${name}: street after ${((Date.now() - t) / 1000 - 20).toFixed(0)} s, ${seen}, frame ${after} 20 s later`);
  assert.ok(after > JSON.parse(seen).frame, 'frames go on');
}
const start = () => adb('shell', 'am', 'start', '-n', ID + '/.MainActivity', '-e', 'url', `http://10.0.2.2:${PORT}/?source=app`);

try {
  adb('shell', 'settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed'); // the tip about full screen covers the pictures
  adb('install', '-r', APK); start();
  await until('files screen', `document.querySelectorAll('li').length === 10 && document.getElementById('line').textContent`, 90);
  picture('1-files');
  await page(`document.querySelectorAll('li input')[1].click(); document.getElementById('get').click()`);
  let t = Date.now(); await wait(8000); picture('2-loading'); console.log(await page(`document.getElementById('line').textContent`));
  await until('base pack', `document.getElementById('play').hidden`, 900);
  console.log(`base pack in ${((Date.now() - t) / 1000).toFixed(0)} s, ${asked.length} requests`); picture('3-ready');
  asked = []; await page(`void setTimeout(() => document.getElementById('get').click(), 300)`); // it leaves this page
  await until('game', `!!window.__game && window.__koopApp`, 180); await wait(15e3); picture('4-game'); await street('5-street');
  assert.equal(await page('window.__koopApp'), 'android');
  const files = await page(`performance.getEntriesByType('resource').length`), net = asked.filter(f => !/\.id$/.test(f));
  console.log(`game: ${files} files, from the site: ${net.length} ${net.slice(0, 5)}`);
  // Landmarks of packs left out may come from the site. How many depends on the citizen drawn.
  const base = new Set(fs.readFileSync('dist/app-files.txt', 'utf8').split('\n').map(l => l.split('\t')).filter(l => l[0] === 'file' && l[4] === '0').map(l => l[1]));
  assert.ok(files > 100 && base.size > 1000, 'the game has started'); assert.deepEqual(net.filter(f => base.has(f)), [], 'the base pack comes from the phone');
  assert.equal(await page(`koopFiles.call('remove', 'base')`), 'null', 'the page of the game cannot touch the files');
  adb('shell', 'am', 'force-stop', ID); site.close(); site.closeAllConnections(); await wait(1000); start();
  await until('game without the site', `!!window.__game`, 180); await wait(8e3); picture('6-offline'); await street('7-offline-street');
  console.log('[PASS] Android app: files screen, download, the game from the phone, the street with and without the site');
} finally {
  try { fs.writeFileSync(path.join(OUT, 'log.txt'), adb('logcat', '-d', '-t', '4000')); } catch {}
  site.close(); site.closeAllConnections();
}
