// The people of Namdaemun Market: a merchant at every stall of sites/namdaemun-market.js (beside the table, behind a cart, or on a plastic stool in
//   front, as on Kakao road view of June 2026 and the city's pictures of November 2026), sellers who call out at the heaps of clothes, and customers who look
//   at the goods. The stalls, the hours and the trade stay in the site; here is only who stands where.
import { merchants, join } from './merchants.js';
const { hypot } = Math;
const TRADE = { gim: 'dried', ginseng: 'dried', snack: 'food', kitchen: 'goods', glasses: 'goods', dolls: 'goods', camera: 'goods', toys: 'goods', shoes: 'goods' };
const WORK = { cloth: ['shelve', 'shelve', null, 'till', 'call'], goods: ['shelve', null, 'till', null], dried: ['shelve', null, 'till'], food: ['prep', 'prep', 'serve', 'prep', 'call'] };
const CALLS = ['골라 골라! 무조건 오천 원!', '한 장에 오천 원, 골라 보세요!', '싸다 싸! 구경하고 가세요!'], ZONE = [-265, 115, 555, 1015], SEEN = 46;

export function create(K) {
  const men = merchants(K, { most: 10, seen: SEEN, prefix: 'ndm' }), loud = merchants(K, { most: 3, seen: SEEN, calls: CALLS, prefix: 'ndm-call' });
  let site = null, crowd = [], wait = 0, served = null, left = 0;
  const coll = () => K.G()?.streamer?.collider, site0 = () => K.scene.userData.namdaemun;
  const who = q => men.by(q.no) || loud.by(q.no);
  function serve(q, words) { const m = who(q); if (!m) return; if (served && served !== m) men.busy(served, null); men.busy(served = m, m.seat ? null : 'serve'); left = 9; men.say(m, words || '어서 오세요, 편하게 보세요.'); }
  function open(s) {
    const rows = { false: [], true: [] };
    for (const a of s.sellers) { const trade = TRADE[a.kind] || 'cloth'; rows[a.kind === 'heap' && !a.stool].push({ id: a.id, x: a.x, y: a.y, z: a.z, yaw: a.yaw, trade, seat: a.stool ? .4 : 0, work: a.stool ? ['till', null, null] : a.kind === 'heap' ? ['call', 'shelve', 'call', null] : WORK[trade] }); }
    men.set(rows.false); loud.set(rows.true); s.serve = serve;
    // nobody wears an apron at a clothes stall: coats and vests of the season
    for (const m of [...men.list, ...loud.list]) { m.stall = s.sellers.find(a => a.id === m.key).q; if (m.trade !== 'food') m.duty = undefined; }
  }
  function people(s) {
    const c = coll(), P = K.G()?.st?.pos; if (!c || !P) return; const n = s && s.state !== 'shut' ? s.wet() ? 3 : 7 : 0;
    const next = n ? s.buyers.filter(b => s.open(b.q)).map(b => [hypot(b.g.x - P.x, b.g.z - P.z), b.g]).filter(b => b[0] < SEEN + 10).sort((a, b) => a[0] - b[0]).slice(0, n).map(b => b[1]) : [];
    if (next.length !== crowd.length || next.some(g => !crowd.includes(g))) { join(c, crowd, false); crowd = next; } join(c, crowd, crowd.length > 0);
  }
  return {
    step(dt) {
      const P = K.G()?.st?.pos, s = site0(), here = !!P && P.x > ZONE[0] && P.x < ZONE[1] && P.z > ZONE[2] && P.z < ZONE[3];
      if (s !== site) { if (site) site.serve = null; site = s; men.set([]); loud.set([]); if (s) open(s); }
      if (served && (left -= dt) < 0) { men.busy(served, null); served = null; }
      if ((wait -= dt) <= 0) { wait = .5; if (site) for (const l of [men, loud]) for (const m of l.list) m.away = !site.open(m.stall); people(here ? site : null); }
      const on = here && !!site && site.state !== 'shut'; men.step(dt, on); loud.step(dt, on);
    },
    get info() { return { men: men.list, loud: loud.list, crowd }; },
    dispose() { const c = coll(); if (c) join(c, crowd, false); men.clear(); loud.clear(); if (site) site.serve = null; site = null; },
  };
}
