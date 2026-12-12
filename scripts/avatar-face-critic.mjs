// 내 캐릭터 얼굴 크리틱: 눈 모양 x 눈썹 모양 조합마다 눈썹 아래끝과 눈 위끝 사이 간격을 재고, 겹치거나 너무 붙으면 실패한다.
// 정면에서 조금 아래로 본 얼굴 사진도 남긴다(휴대폰 화면처럼).
//   npm run build && npx vite preview --port 4173 &
//   node scripts/avatar-face-critic.mjs [--url http://127.0.0.1:4173/] [--shot face.png]
import path from 'node:path';
import { createRequire } from 'node:module';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const url = arg('url', 'http://127.0.0.1:4173/'), shot = arg('shot', ''), MIN = .015;
async function loadPw() {
  try { return await import('playwright'); } catch {}
  const req = createRequire(import.meta.url);
  for (const r of [process.env.NODE_PATH, path.join(path.dirname(process.execPath), '..', 'lib', 'node_modules'), '/usr/lib/node_modules', '/usr/local/lib/node_modules'].filter(Boolean)) { try { return req(path.join(r, 'playwright')); } catch {} }
  console.error('[FAIL] face critic: Node Playwright를 찾지 못함'); process.exit(1);
}
const { chromium } = await loadPw();
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 480, height: 480 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || /avatar|shader/i.test(m.text())) console.log('[console]', m.text().slice(0, 300)); });
await p.goto(url + '?touch=1&lowspec=1&lang=ko'); await p.click('#start', { timeout: 60000 });
await p.waitForFunction(() => window.__game?.teleport, null, { timeout: 60000 });
await p.evaluate(async () => { const g = __game; g.teleport(0, 0); await g.streamer.ensureInitial(0, 0); g.setSkinMode('avatar'); window.__AV = await g.ensureAvatar(); });
await p.waitForFunction(() => window.__AV?.status === 'ready', null, { timeout: 120000 });
const rows = await p.evaluate(async () => {
  const M = __AV, base = M.profile, out = [];
  for (const face of [1, 2, 8, 9, 10, 14, 15]) for (const brow of [0, 1, 2, 3, 4, 5]) {
    await M.apply({ ...base, face, brow }, false); await new Promise(r => setTimeout(r, 50)); out.push([face, brow, M.critiqueFace()]);
  }
  await M.apply({ ...base, face: 1, brow: 0 }, false); return out;
});
const bad = rows.filter(r => !(r[2] >= MIN));
for (const [f, br, g] of rows) console.log(`face ${f} brow ${br}: gap ${g == null ? 'none' : g.toFixed(3)}${g == null || g >= MIN ? '' : '  <- 눈썹이 눈을 덮거나 너무 붙음'}`);
if (shot) {
  await p.evaluate(() => {
    const g = __game, T = g.THREE, R = g.renderer; let fm = null; g.scene.traverse(o => { if (o.userData?.face && o.parent) fm = o; });
    const c = new T.Box3().setFromObject(fm).getCenter(new T.Vector3()), up = fm.userData.blink.up.clone().transformDirection(fm.matrixWorld);
    let root = fm; while (root.parent && root.parent !== g.scene) root = root.parent;
    const fw = new T.Vector3(0, 0, 1).applyQuaternion(root.getWorldQuaternion(new T.Quaternion()));
    const cam = new T.PerspectiveCamera(30, 1, .01, 50); cam.position.copy(c).addScaledVector(fw, .9).addScaledVector(up, -.08); cam.up.copy(up); cam.lookAt(c); cam.userData.c = c; window.__fcCam = cam;
    const o = R.render.bind(R); R.render = (s, c) => o(s, c?.isOrthographicCamera ? c : cam);
  });
  await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important } canvas { visibility: visible !important }' });
  await p.waitForTimeout(2500); await p.screenshot({ path: shot });
  // 옆 45도에서 한 장 더: 조각이 떠 있으면 옆에서 티가 난다
  await p.evaluate(() => { const c = window.__fcCam; c.position.sub(c.userData.c).applyAxisAngle(c.up, .75).add(c.userData.c); c.lookAt(c.userData.c); });
  await p.waitForTimeout(1500); await p.screenshot({ path: shot.replace(/\.png$/, '-side.png') });
}
await b.close();
// 눈썹이 없는 얼굴 조합(null)은 eyeCfg가 아닌 예전 눈이라 건너뛴다. 페이지 오류가 있으면 실패
const real = bad.filter(r => r[2] != null);
if (errs.length || real.length) { console.error(`[FAIL] face critic: ${real.length} overlapping combos, ${errs.length} page errors ${errs.slice(0, 2).join(' | ')}`); process.exit(1); }
console.log(`[PASS] face critic: ${rows.length} eye x brow combos, brows at least ${MIN} face units above the eyes`);
