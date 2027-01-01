// Who is in the fish market: a merchant in a long rubber apron at the stalls, staff upstairs, the auctioneer and the brokers with numbered caps,
// and customers who stand at the tanks, walk the aisles and eat. All of them belong to the crowd of the street (../merchants.js), so they cost
// no draw of their own and can be spoken to, bumped and hit like everybody. Where they are comes from the clock, the same for all players.
import * as M from './plan.js';
import { merchants, join } from '../merchants.js';
const { hypot, PI, floor, min, max } = Math, { chance, hash } = M;
const CALLS = ['광어 싱싱해요, 보고 가세요!', '방어 철이에요, 한 마리 떠 드릴게요!', '오늘 들어온 거예요!', '회 떠 드려요, 2층에서 드세요!'];
const NEAR = 38, MOST = 12;
const AISLES = [-20, -12.2, -4.2, 3.8, 11.8, 19.8, 29.4];

export function createPeople(K, F, V) {
  const men = merchants(K, { most: 16, seen: 34, calls: CALLS }), rows = [], guests = [], coll = () => K.G().streamer?.collider;
  const stand = (id, x, y, z, yaw, o) => { const p = F.world(x, y, z); return { id, x: p[0], y: p[1], z: p[2], yaw: yaw + F.RY, ...o }; };
  for (const s of M.STALLS) if (chance('open', s.i) < .9) rows.push(stand('stall-' + s.i, ...((q => [q[0], s.y, q[1]])(M.at(s, -.3 + .3 * chance('x', s.i), -1.3))), s.yaw, { trade: 'fish', duty: 'fishmonger', from: s.trade, row: s.z }));
  for (const r of M.ROOMS) { const b = r.front > 0 ? r.z0 : r.z1; rows.push(stand('cook-' + r.i, (r.x0 + r.x1) / 2 - 1.5, r.y, b + r.front * 1.1, r.front > 0 ? 0 : PI, { trade: 'food', from: 'eat' })); }
  for (const s of M.SHOPS) if (chance('shop', s.i) < .8) { const p = [s.x + .3, s.z + (s.yaw ? 1.35 : -1.35)]; rows.push(stand('shop-' + s.i, p[0], s.y, p[1], s.yaw, { trade: 'dried', from: 'shop' })); }
  for (const [id, x] of Object.entries(M.SITES)) {
    rows.push(stand('caller-' + id, x - .2, M.F1 + .8, 12.5, PI, { trade: 'goods', duty: 'fishbroker', age: 52, sex: '남자', work: [null], from: 'sale-' + id }));
    for (let i = 0; i < 10; i++) rows.push(stand('broker-' + id + i, x - 3.2 + i % 5 * 1.6 + .5 * chance(id, i), M.F1, 9.6 - floor(i / 5) * 1.3 - .5 * chance(i, id), .2 * (chance(i, 'q') - .5), { trade: 'goods', duty: 'fishbroker', sex: chance(id, i, 's') < .85 ? '남자' : '여자', work: [null], from: 'sale-' + id }));
  }
  men.set(rows); rows.forEach((r, i) => { men.list[i].from = r.from; men.list[i].floorY = r.y - F.base; men.list[i].row = r.row; if (r.sex) men.list[i].sex = r.sex; });
  const guest = (id, x, y, z, yaw, o) => { const p = F.world(x, y, z), h = hash(id); guests.push({ id: 'nor-' + id, uid: 'nor-' + id, h, age: 22 + h % 48, sex: h >>> 9 & 1 ? '여자' : '남자', x: p[0], z: p[2], floor: p[1], floorY: y, y: -1e4, yaw: yaw + F.RY, mode: 'stand', p: (h % 100) / 100, rank: (h >>> 12) % 100 / 100, ...o }); };
  for (let i = 0; i < 120; i++) { const s = M.STALLS[hash('buyer' + i) % M.STALLS.length], [x, z] = M.at(s, -.7 + 1.4 * chance('b', i), .62 + .3 * chance('c', i)); guest('buyer' + i, x, s.y, z, s.yaw + PI + .5 * (chance('y', i) - .5), { from: 'hall' }); }
  for (let i = 0; i < 42; i++) guest('walker' + i, 40, M.F1, AISLES[i % AISLES.length], 0, { from: 'hall', lane: i % AISLES.length, side: (chance('w', i) - .5) * 1.6, at: chance('s', i) * 200, pace: .85 + .4 * chance('v', i), mode: 'walk' });
  for (let i = 0; i < M.PARTIES.length * 2; i++) { const t = M.PARTIES[i >> 1], [a, b] = M.SEATS[(i & 1) * 2]; guest('diner' + i, t.x + a, t.y, t.z + b, a < 0 ? PI / 2 : -PI / 2, { from: 'eat', table: t.i, seat: a + '/' + b, mode: 'sit', seatHeight: .46, spoon: { weight: 0 } }); }
  for (const q of guests) if (q.mode === 'sit') q.tableYaw = q.yaw;
  V.cast(men.list.filter(q => q.row != null), true); V.cast(guests.filter(q => q.id.startsWith('nor-buyer')), false);
  let wait = 0, look = 0, was = '', open = {}, crowd = 1, sale = null, shown = [], t0 = 0, spoke = 0; const free = new Map();
  /** walkers go along an aisle and back */
  function stride(q, now) {
    const len = 98, s = ((q.at + now * q.pace) % (2 * len) + 2 * len) % (2 * len), out = s < len, a = 38 + (out ? s : 2 * len - s); let z = AISLES[q.lane] + q.side * (q.lane === 5 ? .5 : 1);
    const k = q.lane === 5 ? max(0, min(1, min(a - 90, 112 - a) / 3)) : 0; z += k * (2 + .4 * q.side); const p = F.world(a, M.F1, z), dx = p[0] - q.x, dz = p[2] - q.z; q.x = p[0]; q.z = p[2]; q.yaw = (out ? PI / 2 : -PI / 2) + F.RY; if (hypot(dx, dz) > 3) q.went = 0; else q.went = hypot(dx, dz);
  }
  return {
    men, guests, rows, seller: s => men.by('stall-' + s.i), busy(who, task, s = 7) { if (who) { men.busy(who, task); free.set(who, s); } }, say(who, text) { if (who) men.say(who, text); },
    /** the auctioneer says it, already in the language of the player */
    call(s, text) { men.say(men.by('caller-' + (s.id === 'live' ? 'live' : 'fresh')), text, 5); },
    hours(h, now) { sale = now; open = { sale, h }; crowd = h >= 10 && h < 20 ? 1 : h >= 7 && h < 22 ? .7 : .28; for (const q of men.list) { const f = q.from; q.shut = f === 'eat' || f === 'shop' ? !M.isOpen(f, h) : f.startsWith('sale') ? !now || (now.id === 'live' ? 'sale-live' : 'sale-fresh') !== f : !M.isOpen(f, h); } for (const q of guests) if (q.mode !== 'walk') q.shut = q.rank >= crowd || !M.isOpen('live', h) && q.from === 'hall'; this.sight(); },
    /** the merchants of the aisle where the player is: those behind the walls of boxes and on the other floor would only take their places */
    sight() { const P = K.G().st.pos, low = P.y - F.base < 4, z = M.toPlan(P.x, P.z)[1]; for (const q of men.list) q.away = q.shut || Math.abs(q.floor - P.y) > (low || q.row == null ? 3 : 9) || low && q.row != null && Math.abs(q.row - z) > 5.4; },
    step(dt, p, place, now, lot) {
      if ((look -= dt) <= 0) { look = .6; let now = ''; for (const l of [men.list, guests]) for (const q of l) if (q.y > -1e3 && q.lk && q.mode !== 'walk') now += q.id; if (now !== was) { was = now; V.moved(); } }
      men.step(dt, true); for (const [q, s] of free) if (s - dt <= 0) { men.busy(q, null); free.delete(q); } else free.set(q, s - dt);
      const P = K.G().st.pos; t0 = Date.now() / 1000 % 1e6;
      if (now && lot && !lot.sold && (place === 'sale' || place === 'dock') && t0 - spoke > 3.2) { spoke = t0; const w = max(lot.lo, Math.round(lot.won * (.72 + .28 * lot.k / M.CALL) / 100) * 100); this.call(now, K.L(['{n}원, {n}원! 더 없습니까?', '자, {n}원 나왔어요, {n}원!'][lot.n % 2], { n: w.toLocaleString('ko-KR') })); }
      if ((wait -= dt) <= 0) {
        wait = .5; this.sight(); const c = coll(); if (!c) return; const inside = place && place !== 'dock', list = inside ? guests.filter(q => q.rank < crowd && (q.from !== 'eat' || M.isOpen('eat', open.h ?? 12)) && Math.abs(q.floor - P.y) < 3) : [];
        for (const q of list) if (q.lane != null) stride(q, t0); const far = list.map(q => [hypot(q.x - P.x, q.z - P.z), q]).filter(e => e[0] < NEAR && (e[0] > .7 || e[1].on)).sort((a, b) => a[0] - b[0]).slice(0, MOST); const set = new Set(far.map(e => e[1]));
        for (const q of guests) { q.on = set.has(q); q.y = q.on ? q.floor : -1e4; } shown = [...set]; join(c, guests, shown.length > 0);
      }
      for (const q of shown) if (q.lane != null) stride(q, t0);
    },
    /** soft shadows under the people near by and the player */
    feet(V, p) { V.feet(0, p.x, p.y, p.z); let i = 1; const put = q => { if (i < V.FEET && q.y > -1e3) { const [x, z] = M.toPlan(q.x, q.z); V.feet(i++, x, q.floor - F.base, z); } }; for (const q of shown) if (q.mode !== 'sit') put(q); for (const q of men.list) { if (i >= V.FEET) break; put(q); } for (; i < V.FEET; i++) V.feet(i, 0, -99, 0); },
    dispose() { const c = coll(); if (c) join(c, guests, false); men.clear(); free.clear(); },
  };
}
