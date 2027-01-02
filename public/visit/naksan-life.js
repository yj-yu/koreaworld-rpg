// People and things to do on Naksan and in Ihwa mural village: sellers and guests of the cafes, visitors before the murals, a coffee at a table,
//   a picture before each mural (eleven in all), two places to look out over the city.
//   Who works where is seen from the shops of the road view; how many people, prices, opening hours and who they are are estimates. Nobody is a real person.
import { PICTURES, SQUARE } from './naksan-line.js';
import { TABLES, beside, row } from './naksan-build.js';
import { merchants, hash } from '../markets/merchants.js';
import { takeSeat, cue, won } from './market-table.js';
import { visitor } from '../lib/visitor.js';
import { defer, pause } from './pause.js';

const { sin, cos, PI, hypot, atan2 } = Math, R1 = PI / 180;
export const CUP = 4500, HOURS = [10, 21];
const DRINK = ['parkcafe', 'corner', 'yellow', 'holly', 'horse', 'kiosk'], STAND = 2.1;
const NAME = { goldfish: '금붕어 벽화', wings: '날개 벽화', clock: '시계와 두 그림자', sunflower: '돌담 해바라기', linefish: '선으로 그린 물고기', roses: '장미와 입술', carp: '먹빛 잉어', sewing: '봉제하는 사람들', hill: '느티나무와 이웃들', camel: '남산과 낙타', hush: '쉿 하는 여인' };
/** places at the tables of the park cafe: x, z, where the guest looks */
export function parkSeats() { const x = 2577, z = -1519.5, yaw = atan2(-.85, -.25), c = cos(yaw), n = sin(yaw), out = []; for (const [a, b] of TABLES) for (const e of [0, 2.1, 4.2]) { const u = a + sin(e) * .75, v = b + cos(e) * .75; out.push({ x: x + u * c + v * n, z: z - u * n + v * c, y: SQUARE.y, yaw: yaw + e + PI, h: .45, table: .75 }); } return out; }
/** the counters outside the village: window of the park cafe, kiosk of the park and the yellow van by the wall */
export function parkDesks() {
  const yaw = atan2(-.85, -.25), p = (u, v) => [2577 + u * cos(yaw) + v * sin(yaw), -1519.5 - u * sin(yaw) + v * cos(yaw)], [x, z] = p(2.85, 2.55), f = p(2.85, 3.7);
  return { parkcafe: { x, z, y: SQUARE.y, yaw, trade: 'food', front: f } };
}

export function life(K, { seats, desks }) {
  const G = K.G, P = () => G().st.pos, L = K.L, men = merchants(K, { most: 12, calls: ['구경하고 가세요!', '시원한 것도 있어요!', '벽화 지도 보고 가세요!'], prefix: 'naksan' });
  Object.assign(desks, parkDesks()); seats.parkcafe = parkSeats(); let dead = false, busy = false, cup = 0, sat = null, sips = 0, clock = 0, slow = 0;
  const open = () => { const h = K.hour(); return h >= HOURS[0] && h < HOURS[1]; }, wait = s => pause(K.signal, s * 1000);
  // ---- who is there. Everything comes from the id, so all players of a channel see the same people
  const rows = [], taken = new Set(), day = Math.floor(K.kst().getTime() / 864e5);
  for (const [id, q] of Object.entries(desks)) rows.push({ id: 'desk-' + id, x: q.x, y: q.y, z: q.z, yaw: q.yaw, trade: q.trade, age: 26 + hash(id) % 34, work: id === 'hair' ? ['wipe', null] : q.trade === 'cloth' ? ['shelve', null, 'call', 'shelve'] : ['prep', 'serve', null, 'wipe'] });
  for (const [id, list] of Object.entries(seats)) list.forEach((q, i) => { const h = hash(id + i + '/' + day); q.key = id + i; if (h % 100 > 44) return; taken.add(q.key); rows.push({ id: 'guest-' + q.key, x: q.x, y: q.y, z: q.z, yaw: q.yaw, trade: 'goods', duty: null, seat: q.h, age: 21 + h % 40, sex: h >> 4 & 1 ? 'f' : 'm', work: q.table ? ['cup', 'sip', 'talk_hand', 'cup', 'laugh'] : ['phone', null, 'hands_lap'] }); });
  const front = (p, d, u = 0) => { const n = sin(p.yaw), c = cos(p.yaw), x = p.x + n * d + c * u, z = p.z + c * d - n * u; return { x, z, y: K.ground(x, z) }; };
  for (const p of PICTURES) {          // a pair before the well known ones: one stands at the wall, the other takes the picture
    if (!['wings', 'goldfish', 'clock', 'sunflower'].includes(p.id) || hash(p.id + day) % 10 > 7) continue; const a = front(p, .55, p.id === 'wings' ? 0 : -p.w * .3), b = front(p, 3.1, .3), h = hash(p.id + '/pair' + day);
    rows.push({ id: 'pose-' + p.id, ...a, yaw: p.yaw, duty: null, age: 20 + h % 25, sex: 'f', work: ['v_sign', 'big_heart', 'v_sign', 'smile_hair'] }, { id: 'shoot-' + p.id, ...b, yaw: p.yaw + PI, duty: null, age: 20 + (h >> 5) % 30, sex: h & 64 ? 'm' : 'f', work: ['photo'] });
  }
  for (const [i, k] of [175, 244, 345, 455, 520].entries()) { const h = hash('bench' + i + '/' + day); if (h % 10 > 5) continue; const [x, z, r] = beside(k, -3.95); rows.push({ id: 'bench-' + i, x, z, y: r.top, yaw: atan2(r.uz, -r.ux), duty: null, seat: .44, age: 58 + h % 24, sex: h & 16 ? 'f' : 'm', work: ['hands_lap', null, 'phone', 'hands_lap'] }); }
  men.set(rows);

  // ---- a picture before a mural
  const CSS = '.nk-fl{position:fixed;inset:0;z-index:40;background:#fff;pointer-events:none;animation:nk-fl .32s ease-out forwards}@keyframes nk-fl{from{opacity:.75}to{opacity:0}}@media (prefers-reduced-motion:reduce){.nk-fl{display:none}}';
  const seen = () => (K.kept.murals ||= []);
  async function photo(p) {
    if (busy || !K.onFoot() || !G().hands?.do) return; busy = true; const here = visitor(K), st = G().st, cam = [st.camYaw, st.camPitch], at = front(p, p.id === 'wings' ? .55 : .8, p.id === 'wings' ? 0 : p.w * .22); let on = false, done = false; const cj = G().cj; if (cj?.fp && cj.setFp) cj.setFp(false, true);
    const go = G().hands.do('v_sign', { x: at.x + sin(p.yaw) * .5, y: at.y + 1.3, z: at.z + cos(p.yaw) * .5 }, { stand: at, facing: p.yaw, side: 'R', reach: .45, hold: .2, until: () => done || dead, touch: () => { on = true; } }).catch(() => false).then(ok => { done = true; return ok; });
    try {
      while (!on && !done && !dead) if (!await wait(.05)) return; if (!on || dead || !here()) return;
      st.camYaw = p.yaw; st.camPitch = .08; st.lastMouse = performance.now(); if (!await wait(1.4) || done || !here()) return;
      cue('shutter', .6); if (!document.getElementById('nk-css')) { const c = document.createElement('style'); c.id = 'nk-css'; c.textContent = CSS; document.head.append(c); } const f = document.createElement('div'); f.className = 'nk-fl'; document.body.append(f); defer(K.signal, 340, () => f.remove());
      const s = seen(), first = !s.includes(p.id); if (first) { s.push(p.id); K.save(); } dispatchEvent(new CustomEvent('koop:log', { detail: { k: 'photo' } }));
      K.say(first ? '{name} 앞에서 찰칵. 이화동 벽화 {k}/{n}' : '{name} 앞에서 한 장 더', { name: L(NAME[p.id]), k: s.length, n: PICTURES.length }); if (first) { K.reward(15); K.fun(); } if (!await wait(1.3)) return;
      if (first && s.length === PICTURES.length && here()) { K.reward(120); K.say('이화동 벽화 {n}점을 모두 찾았어요', { n: PICTURES.length }); }
      st.camYaw = cam[0]; st.camPitch = cam[1];
    } finally { done = true; await go; busy = false; }
  }
  // ---- a coffee, and a seat to drink it on
  async function order(id) {
    if (busy || cup) return; const q = desks[id], who = men.by('desk-' + id); if (!open()) { K.say('카페는 {a}시부터 {b}시까지 열어요', { a: HOURS[0], b: HOURS[1] }); return; }
    busy = true; const here = visitor(K); try {
      men.say(who, '어서 오세요, 커피 한 잔이요?', 3); if (!await K.pay(CUP, here, short => K.say(short ? '{n}원이 모자라요' : '지금은 계산할 수 없어요', { n: won(short || 0) }))) return; men.busy(who, 'serve'); if (!await wait(1.8)) return;
      await G().hands?.do?.('take', { x: q.x + (q.front[0] - q.x) * .45, y: q.y + 1.1, z: q.z + (q.front[1] - q.z) * .45 }, { away: .7, hold: .4 }); if (dead || !here()) return; cup = 1; sips = 0; G().hands?.carry('cup'); cue('switch', .12); men.say(who, '경치 보면서 천천히 드세요!', 4); K.say('컵이 따뜻해요. 빈자리에 앉아 보세요');
    } finally { men.busy(who, null); busy = false; }
  }
  function sit(q) {
    if (busy || sat) return; G().hands?.carry(null); clock = 0;
    sat = takeSeat({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, h: q.h, table: q.table || undefined }, { back: q.table ? -.5 : -.45, up: () => { sat = null; if (cup && !dead) G().hands?.carry('cup'); } }); if (!sat && cup) G().hands?.carry('cup');
  }
  function drink(dt) {
    const j = sat.job; if (!sat.on) return; if (!cup) { j.do = 'hands_lap'; return; } clock += dt; const t = clock % 5; j.do = t > 3 ? 'sip' : 'cup'; if (Math.floor(clock / 5) <= sips) return; sips++;
    if (sips === 4) { cup = 0; j.do = 'hands_lap'; K.reward(15); K.fun(); K.say('낙산 바람을 맞으며 커피를 다 마셨어요'); }
  }
  // ---- places to look out from
  const VIEWS = [{ id: 'namsan', x: 2551.5, z: -1524, head: 207, via: '남산이 보이는 곳으로', label: '성곽 언덕에서 남산 바라보기', say: '대학로 지붕들 너머로 남산과 서울타워가 보여요' }, (() => { const [x, z] = beside(250, row(250).way + 4.4); return { id: 'changsin', x, z, head: 100, via: '창신동이 보이는 곳으로', label: '성곽 아래 창신동 바라보기', say: '창신동 비탈에 집들이 층층이 이어져요' }; })()];
  async function look(v) { if (busy) return; busy = true; const here = visitor(K), st = G().st; st.camYaw = -v.head * R1; st.camPitch = .02; st.yaw = PI - v.head * R1; st.lastMouse = performance.now(); G().hands?.react?.('look', { seconds: 3 }); try { if (!await wait(1.6) || !here()) return; K.say(v.say); const k = (K.kept.views ||= []); if (!k.includes(v.id)) { k.push(v.id); K.save(); K.reward(10); K.fun(); } } finally { busy = false; } }

  const keys = new Map(), key = id => { let k = keys.get(id); if (!k) keys.set(id, k = {}); return k; };
  return {
    men, desks, seats, VIEWS, get cup() { return cup; }, photo, order, sit, look,
    near(x, z, out) {
      if (dead || busy || sat || !K.onFoot()) return; const offer = (id, q, r, icon, label, run) => { const d = hypot(q.x - x, q.z - z); if (d < r) out.push({ kind: 'visit', s: key(id), x: q.x, z: q.z, d, r, low: -1, icon, label, run }); };
      for (const p of PICTURES) { const q = front(p, STAND); if (Math.abs(P().y - q.y) < 2.5) offer(p.id, q, 2.2, '📷', L(seen().includes(p.id) ? '벽화 앞에서 한 장 더 찍기' : '벽화 앞에서 사진 찍기'), () => photo(p)); }
      if (!cup) for (const id of DRINK) { const q = desks[id]; if (q) offer('desk-' + id, { x: q.front[0], z: q.front[1] }, 1.5, '☕', L('커피 한 잔 사기 ({n}원)', { n: won(CUP) }), () => order(id)); }
      for (const id in seats) for (const q of seats[id]) if (!(taken.has(q.key) && open())) offer('seat-' + q.key, q, 1.15, '🪑', L(cup ? '앉아서 커피 마시기' : '자리에 앉기'), () => sit(q));
      for (const v of VIEWS) offer('view-' + v.id, v, 1.8, '🌆', L(v.label), () => look(v));
    },
    destination() {
      if (dead || busy || sat) return null;
      const p = P(), trip = G().st.activityTrip;
      // The park and Ihwa share a scene, but the phone sends visitors
      // to different walks. Keep a nearby action and pin the next view.
      if (trip?.id === 'naksan' && trip.name === '낙산공원') {
        const viewed = K.kept.views;
        const view = VIEWS.find(v => !viewed?.includes(v.id)) || VIEWS.reduce((a, b) =>
          hypot(a.x - p.x, a.z - p.z) < hypot(b.x - p.x, b.z - p.z) ? a : b);
        return { x: view.x, z: view.z, r: 1.8, suggestion: true, via: view.via, label: L(view.label) };
      }
      const s = seen(), left = PICTURES.filter(q => !s.includes(q.id)).sort((a, b) => hypot(a.x - p.x, a.z - p.z) - hypot(b.x - p.x, b.z - p.z))[0];
      if (!left) return { ...VIEWS[0], r: 1.8, label: L(VIEWS[0].label) };
      const q = front(left, STAND);
      return { x: q.x, z: q.z, r: 2.2, label: L('벽화 앞에서 사진 찍기') };
    },
    step(dt) { if (dead) return; men.step(dt, open()); if (sat) drink(dt); if ((slow -= dt) < 0) { slow = 1; if (cup && !sat && !busy && !K.onFoot()) { cup = 0; G().hands?.carry(null); } } },
    dispose() { dead = true; sat?.end(); men.clear(); if (cup) G()?.hands?.carry(null); document.getElementById('nk-css')?.remove(); },
  };
}
