// Starts the built game with the realistic people and fails on any error, and proves that the way back works (public/people/switch.js).
//   node scripts/people-check.mjs [off missing on late]     after npm run build; PEOPLE_PACKS=<folder> for on and late
// off      with the switch off: nobody is drawn, the citizens live on and can be talked to, and neither packs nor drawing code are requested
// missing  every pack answers 404: the city runs without them and nothing throws. With packs, they come once the files are there. CI runs it without
// on       player, citizens, police officer, cyclist and portrait in the new form, walking, sitting, jumping: no error, no way back taken
// late     the same, then clothes and hair cannot be loaded for a while: nobody else loses theirs. Then all are put away: everybody
//          who stood there, an officer, a rider and a portrait included, is made again and stands there whole
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';

const DIST = path.resolve('dist'), OWN = path.join(DIST, 'people-packs'), PACKS = process.env.PEOPLE_PACKS ? path.resolve(process.env.PEOPLE_PACKS) : fs.existsSync(OWN) ? OWN : '';
if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('[FAIL] people check: no dist/index.html, run npm run build first'); process.exit(1); }
const ALL = ['off', 'missing', 'on', 'late'], picked = process.argv.slice(2).filter(a => ALL.includes(a)), names = picked.length ? picked : ALL.filter(n => PACKS || n === 'off' || n === 'missing');
if (!PACKS && names.some(n => n === 'on' || n === 'late')) { console.error('[FAIL] people check: set PEOPLE_PACKS to the folder with the packs'); process.exit(1); }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.wasm': 'application/wasm' };
const inside = (dir, f) => { const p = path.join(dir, f); return p.startsWith(dir + path.sep) ? p : null; };

async function serve(deny) {
  const asked = [], server = http.createServer((q, a) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; asked.push(u);
    const pack = /^\/people-packs\/(.+)$/.exec(u)?.[1], f = pack ? !deny(pack) && PACKS && inside(PACKS, pack) : inside(DIST, u.slice(1));
    fs.readFile(f || '/nowhere', (e, d) => { a.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(u)] || 'application/octet-stream', 'cache-control': 'no-store' }); a.end(e ? '' : d); });
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); return { asked, server, url: `http://127.0.0.1:${server.address().port}/` };
}

// Everything below runs in the page.
const inPage = {
  async watchMissing() {
    const S = await import(new URL('people/switch.js', location.href).href);
    // A slow first frame can outlast the whole retry delay. Sample after
    // all the other onGiveUp listeners (including the crowd) have run.
    S.onGiveUp(() => queueMicrotask(() => {
      window.PUT_AWAY ??= { wanted: S.wanted(), reason: S.reason(), near: !!__game.npc?.nearAv, group: !!__game.scene.getObjectByName('people') };
    }));
  },
  async state() {
    const G = __game, S = await import(new URL('people/switch.js', location.href).href), near = G.npc?.nearAv, levels = near?.levels, body = G.scene.getObjectByName('seoul-quaternius-avatar');
    let cloth = 0; G.scene.getObjectByName('player')?.traverse(o => { if (/^cloth-/.test(o.name)) cloth++; });
    return { wanted: S.wanted(), reason: S.reason(), near: !!near, fresh: !!near?.ownShade, drawn: near?.count ?? 0, crowd: levels?.stats().people ?? 0, pending: levels?.pending ?? 0, group: !!G.scene.getObjectByName('people'), player: cloth > 0, frames: G.worldFrames, living: G.npc?.active.length ?? 0, talk: !!G.npc?.nearest, body: !!body, ok: [G.st.pos.x, G.st.pos.y, G.st.pos.z, G.camera.position.x].every(Number.isFinite) };
  },
  // an officer, a cyclist and somebody for a portrait, as the game makes them
  async cast() {
    const G = __game, T = G.THREE, P = G.st.pos, C = await import(new URL('npc/citizen-double.js', location.href).href), B = await import(new URL('traffic-ext/bicycle.js', location.href).href), R = await import(new URL('traffic-ext/cycle-rider.js', location.href).href);
    const put = async (id, uniform, dx) => { const n = { o: new T.Group() }; n.o.position.set(P.x + dx, G.surfaceAt(P.x + dx, P.z - 1.5), P.z - 1.5); G.scene.add(n.o); await C.loadCitizen(n, id, uniform, G); return n; };
    const officer = await put('check-officer', C.POLICE_TOP, 1), rider = await put('check-rider', undefined, -1); rider.d?.step(0); rider.pose = rider.d && R.fitCyclist(T, rider.d.obj, B.FIT.share);
    const alone = await G.avatar.makeDouble(G.avatar.profile, { alone: true }); alone?.step(.05);
    window.CAST = { officer, rider, alone };
    const tick = () => { officer.d?.step(.05, 1.2); rider.pose?.((window.TURN = (window.TURN || 0) + .1)); requestAnimationFrame(tick); }; tick();
    return { officer: !!officer.d, rider: !!rider.pose, portrait: !!alone };
  },
  // which body each of them shows, and where its hands and feet are
  bodies() {
    const out = {}, v = new __game.THREE.Vector3();
    for (const [k, n] of Object.entries(CAST)) {
      const d = n.d || n, o = d?.obj; if (!o) continue; o.updateWorldMatrix(true, true); let shown = 0, low = 1e9, high = -1e9;
      o.traverseVisible(m => { if (m.isMesh && m.geometry) shown++; }); if (d.body?.visible && d.body.ready) shown++; // drawn with the crowd
      o.traverse(b => { if ((b.isBone || b.parent?.name === 'Root' || /^(Foot|Wrist|Head)/.test(b.name)) && b.name) { const y = b.getWorldPosition(v).y; if (Number.isFinite(y)) { low = Math.min(low, y); high = Math.max(high, y); } else low = NaN; } });
      out[k] = { earlier: !!d.earlier || !('look' in d), shown, tall: +(high - low).toFixed(2) };
    }
    return out;
  },
};

// "off" is the plain address while the switch is off; while it is on, it has to be asked for
const OFF = /export const ON = true/.test(fs.readFileSync(new URL('../public/people/switch.js', import.meta.url), 'utf8')) ? '&people=0' : '';

async function run(name) {
  const problems = [], notes = [], t0 = Date.now(), say = m => { if (process.env.VERBOSE) console.log(`  ${name} ${((Date.now() - t0) / 1e3).toFixed(0)}s ${m}`); };
  let blocked = false, gone = name === 'missing'; const S = await serve(p => gone || (blocked && blocked.test(p)));
  const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH && { executablePath: process.env.CHROMIUM_PATH }), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 640, height: 360 }, reducedMotion: 'reduce' });
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    page.on('pageerror', e => problems.push('exception: ' + (e.stack || e.message).slice(0, 500)));
    // refused addresses are this script's own doing, everything else counts, warnings of the renderer included
    page.on('console', m => { const t = m.text(); if (/^\[people\]/.test(t)) { notes.push(t.slice(0, 200)); if (name === 'on') problems.push(t.slice(0, 400)); } else if ((m.type() === 'error' && !/Failed to load resource/.test(t)) || /THREE\.WebGL(Program|Renderer).*(error|INVALID)|GL_INVALID/i.test(t)) problems.push('console: ' + t.slice(0, 500)); });
    const until = async (what, f, ms, whenOver) => { const end = Date.now() + ms; let s; do { s = await page.evaluate(inPage.state); if (f(s)) { say(what); return s; } if (s.reason && !whenOver) throw new Error(`gave up while waiting: ${what}. ${s.reason}`); await page.waitForTimeout(700); } while (Date.now() < end); problems.push(`${what}: not reached in ${ms / 1e3} s ${JSON.stringify(s)}`); return s; };
    // On a slow machine the rests of 2 and 5 minutes (people/switch.js) can begin before this script gives the files back: it does not sit those out.
    if (name === 'missing') await page.addInitScript(() => { const later = window.setTimeout; window.setTimeout = (f, ms, ...a) => later(f, ms === 12e4 || ms === 3e5 ? 3e4 : ms, ...a); });
    await page.goto(`${S.url}?lat=37.4999&lon=127.0265&lang=en&touch=0&lowspec=1${name === 'off' ? OFF : '&people=1'}`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__game && document.getElementById('start').style.display === 'block', null, { timeout: 90000 });
    if (name === 'missing') await page.evaluate(inPage.watchMissing);
    await page.evaluate(() => __game.renderer.setPixelRatio(.5)); await page.click('#start');
    await page.waitForFunction(() => __game.worldFrames >= 2 && __game.npc && __game.avatar?.ready, null, { timeout: 90000 }); say('game runs');

    if (name === 'off') {
      // Citizens come after some frames, and a busy machine draws one in 8 s. What is proved here needs no picture, so the world goes on undrawn.
      await page.evaluate(() => { const r = __game.renderer; window.DRAW = r.render; r.render = () => {}; });
      const first = await until('citizens live on the street', s => s.living > 0, 150000), away = ['wanted', 'near', 'group', 'drawn', 'crowd', 'player'];
      await page.evaluate(() => { const G = __game, a = G.npc.active.find(a => !a.ab && !a.ride); if (a) G.st.pos.set(a.x + 1, G.surfaceAt(a.x + 1, a.z), a.z); });
      const s = await until('somebody can be talked to', s => s.talk && s.frames > first.frames, 150000);
      if (away.some(k => s[k])) problems.push('the new people are on ' + JSON.stringify(s));
      const extra = S.asked.filter(u => /^\/(people-packs\/|people\/(stage|street|levels|walkers|player)\.js)/.test(u)); if (extra.length) problems.push('files for drawing people were requested: ' + extra.slice(0, 5));
      await page.evaluate(() => { __game.renderer.render = window.DRAW; });
    } else if (name === 'missing') {
      const first = await page.waitForFunction(() => window.PUT_AWAY, null, { timeout: 60000, polling: 200 });
      const t = await first.jsonValue(), now = await page.evaluate(inPage.state);
      if (!t.reason || !t.wanted || t.group || t.near || !now.wanted || now.reason && (now.group || now.near))
        problems.push('not all are away, or for good ' + JSON.stringify({ t, now }));
      if (PACKS) { gone = false; await until('they come once the files are there', s => s.player && s.near && s.fresh && s.group && !s.reason, 200000, true); }
    } else {
      await until('the player has the new body', s => s.player && s.fresh, 90000);
      const c = await page.evaluate(inPage.cast); if (!c.officer || !c.rider || !c.portrait) problems.push('somebody could not be made ' + JSON.stringify(c)); say('cast');
      await until('citizens are drawn', s => s.crowd >= 3 && s.drawn > 0, 60000); const b = await page.evaluate(inPage.bodies); for (const k in b) if (b[k].earlier) problems.push(k + ' has an earlier body');
      if (name === 'on') {
        const go = async (what, f, down) => { if (down) await page.keyboard.down(down); await page.evaluate(f); const n = await page.evaluate(() => __game.worldFrames); await page.waitForFunction(n => __game.worldFrames > n + 3, n, { timeout: 60000 }); if (down) await page.keyboard.up(down); say(what); };
        await go('walking', () => {}, 'KeyW'); await go('sitting', () => { __game.avatar.sit(.45); }); await go('jumping', () => { __game.avatar.motion = 'jump:0'; }); await go('phone', () => { __game.avatar.motion = 'fidget:phone'; }); await go('night', () => { __game.env.applyTod(2); });
        const s = await until('everybody has their shape', s => !s.pending, 60000); if (s.reason || !s.wanted || !s.ok) problems.push('did not stay with the new people ' + JSON.stringify(s));
      } else {
        // from now on no clothes and hair arrive; somebody new needs some
        blocked = /^(?!body|faces|skin|eye|marks|close|strand|hairline|weave)/;
        await page.evaluate(async () => { const P = await import(new URL('people/stage.js', location.href).href), s = await P.getStage(); let n = 0; for (const sex of 'fm') for (const top of ['puffer-long', 'vest', 'sweater-v', 'coat-long', 'blazer']) s.levels.prepare(s.levels.add({ sex, wear: [{ name: top }, { name: 'cargo' }], shoes: { name: 'derby' }, hair: { style: sex === 'f' ? 'braids' : 'slick', colour: 0 }, height: 1.7 }, 'check-' + n++)); });
        await page.waitForTimeout(6000); const s = await page.evaluate(inPage.state); if (s.reason || !s.player || !s.fresh) problems.push('missing clothes took the others with them ' + JSON.stringify(s)); if (!notes.some(n => /PackError/.test(n))) problems.push('nobody asked for the missing clothes'); blocked = false;
        const first = await page.evaluate(async () => { const S = await import(new URL('people/switch.js', location.href).href); for (const n of Object.values(CAST)) (n.d || n).was = 1; S.giveUp('check', new Error('put away on purpose')); return !!__game.scene.getObjectByName('people'); }); if (first) problems.push('the crowd was not put away');
        await until('everybody is back', s => !s.reason && s.near && s.fresh && s.group && s.player && s.crowd >= 3, 90000, true);
        await page.waitForFunction(() => Object.values(CAST).every(n => (n.d || n).earlier === false), null, { timeout: 60000 }).catch(() => problems.push('somebody was not made again'));
        await page.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)))); const b = await page.evaluate(inPage.bodies); for (const k in b) if (!b[k].shown || !(b[k].tall > .9 && b[k].tall < 2.3)) problems.push(k + ' does not stand there whole ' + JSON.stringify(b[k])); say(JSON.stringify(b));
      }
    }
    // the world still turns. Three frames took over a minute on a CI machine that ran two other browsers beside this one, so it waits as long as the steps above.
    const n = await page.evaluate(() => __game.worldFrames); await page.waitForFunction(n => __game.worldFrames > n + 2, n, { timeout: 150000 }).catch(() => problems.push('the game stands still'));
    if (process.env.SHOT && (name === 'on' || name === 'late')) {
      const u = await page.evaluate(async () => {
        __game.env.applyTod(0); const G = __game, cam = G.camera, own = cam.updateMatrixWorld, P = G.st.pos.clone(), y = G.surfaceAt(P.x, P.z); G.renderer.setPixelRatio(1.5); G.scene.add(CAST.alone.obj); CAST.alone.obj.position.set(P.x + 2.2, y, P.z - 1.5);
        cam.updateMatrixWorld = function (...a) { cam.position.set(P.x + .5, y + 1.5, P.z + 3.4); cam.lookAt(P.x + .5, y + .9, P.z - 1); return own.apply(this, a); };
        const gl = G.renderer, draw = gl.render; let shot = ''; await new Promise(ok => { let n = 0; gl.render = function (s, c) { const r = draw.apply(this, arguments); if (s === G.scene && c === cam && ++n > 6 && !shot) { shot = gl.domElement.toDataURL('image/jpeg', .9); ok(); } return r; }; setTimeout(ok, 30000); }); gl.render = draw; cam.updateMatrixWorld = own; return shot;
      }); if (u) fs.writeFileSync(path.join(process.env.SHOT, `people-${name}.jpg`), Buffer.from(u.split(',')[1], 'base64'));
    }
  } catch (e) { problems.push(String(e.stack || e).slice(0, 700)); } finally { await browser.close(); S.server.closeAllConnections?.(); S.server.close(); }
  const time = ((Date.now() - t0) / 1e3).toFixed(0); console.log(problems.length ? `[FAIL] people ${name} (${time} s)\n  ` + [...new Set(problems)].slice(0, 12).join('\n  ') + (notes.length ? '\n  said: ' + notes.slice(0, 4).join('\n        ') : '') : `[PASS] people ${name} (${time} s)${notes.length ? ', ' + notes.at(-1) : ''}`);
  return !problems.length;
}

// two at a time: each draws on the processor
const left = [...names]; let good = true;
await Promise.all([0, 1].map(async () => { while (left.length) good = await run(left.shift()) && good; }));
process.exit(good ? 0 : 1);
