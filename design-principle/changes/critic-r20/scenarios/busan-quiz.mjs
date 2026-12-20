// Desktop Busan: city quiz and local radio shown, then the personality survey is requested while the quiz is open
// (same forced state as scripts/ui-overlap-check.mjs step busan+god-q).
import { boot, possess } from './common.mjs';
export const views = { pc: [1280, 720, false] };

export async function run({ page, url, capture }) {
  await boot(page, url);
  await possess(page);
  const inBusan = await page.evaluate(async () => { const g = window.__game, O = g.manifest.origin, x = (129.0596 - O.lon) * O.kx, z = -(35.1577 - O.lat) * O.kz; await g.safeTeleport(x, z, '부산'); return Math.hypot(g.st.pos.x - x, g.st.pos.z - z) < 3000; });
  if (!inBusan) throw Error('Busan not reached');
  await page.waitForFunction(() => document.getElementById('city-quiz') && document.getElementById('journey-radio'), null, { timeout: 60000 });
  await page.evaluate(() => { const q = document.getElementById('city-quiz'), r = document.getElementById('journey-radio'); window.__r20 = setInterval(() => {
    if (!q.classList.contains('on')) { if (!q.textContent.trim()) q.innerHTML = '<div class="qz-k">Busan quiz</div><div class="qz-q">Which of these markets or food alleys is in this city?</div><div class="qz-o"><button><kbd>1</kbd>Daein Market</button><button><kbd>2</kbd>Gupo Market</button><button><kbd>3</kbd>Yuseong Market</button></div><div class="qz-f">Answer with 1, 2, 3</div>'; q.classList.add('on'); }
    if (!r.classList.contains('on')) { if (!r.textContent.trim()) r.innerHTML = '<b>Busan local radio</b>Roads around here are quiet.<br>The weather is clear and chilly.'; r.classList.add('on'); } }, 100); });
  await page.waitForTimeout(900);
  await page.evaluate(() => { window.__game?.st && (window.__game.st.modeAt = -1e9); window.__meModal = -1e9; return import(new URL('god/me.js', document.baseURI).href).then(m => m.askItem?.()).catch(() => {}); });
  await page.waitForTimeout(4200);
  await capture('busan', '#city-quiz.on, #journey-radio.on, #god-q, #god-wish');
}
