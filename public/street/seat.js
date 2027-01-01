// 버스 자리 앞에 선 어르신 (번들 밖 모듈). 만원 버스에서 앉아 있을 때 타신 어르신이 내 자리 옆에 서면 말풍선이 뜨고 잠시 뒤 답을 고른다.
//   버스 안의 자리와 걸음은 traffic-ext/bus-cabin.js createCompany가 맡고, 여기는 말과 답만 맡는다. F로 그냥 일어나도 양보로 읽는다.
import { speak, bubble } from './encounters.js';
import { sideCard } from '../god/visit.js';
import { record } from '../god/moments.js';
import { T } from './encounter-text.js';

const L = s => window.__i18n?.tr?.(s) ?? s, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const busy = () => document.querySelector('#god-vg, #ui-coach.open, #ui-menu.open, #ph.on, body.map-open, body.ui-modal, body.photo-mode');
/** q: 앞에 선 사람 {x, y, z}. rise(): 플레이어를 일으킨다 (그러면 bus-cabin이 yielded()를 부른다) */
export function seatMoment(q, rise) {
  let t = 0, card = null, asked = false, over = false, shownAt = 0;
  q.height = 1.55; speak(q, L(T.sSigh[Math.random() * T.sSigh.length | 0]), 6);
  const shut = () => { if (card?.isConnected) card.remove(); card = null; };
  const ms = () => shownAt ? Math.round(performance.now() - shownAt) : null;
  const answer = i => { if (over) return; over = true; record('seat', i, ms()); if (i === 2) speak(q, L(T.sR3), 5); };
  async function ask() {
    asked = true;
    const el = await sideCard(`<div class="k" translate="no">${esc(L(T.sK))}</div><p class="t" translate="no">${esc(L(T.sT))}</p>`, [{ t: L(T.s1) }, { t: L(T.s3) }], i => i ? answer(2) : rise(), T.s2);
    if (over) return void el.remove(); card = el; shownAt = performance.now();
    el.querySelector('[data-i="-1"]')?.addEventListener('click', () => answer(1), { once: true });
  }
  return {
    step(dt) { t += dt; bubble(q, dt); if (!asked && !over && t > 2.4 && !busy()) ask().catch(() => {}); },
    /** 플레이어가 일어나 어르신이 앉는다. off: 내리려고 일어난 것이면 답으로 세지 않는다 */
    yielded(off) { if (!over && !off) record('seat', 0, ms()); over = true; shut(); speak(q, L(T.sR1), 6); if (!off) window.__game?.toast?.(L(T.sD)); },
    end() { over = true; shut(); q.el?.remove(); q.el = null; },
  };
}
