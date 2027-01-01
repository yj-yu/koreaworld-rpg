// The merchants of a market: one stands or sits behind every stand and in every shop front, in an apron, and works. All markets use this one.
//   They are guests of the street crowd (collider.outdoorVisitors, npc/npc.js): the same bodies as everybody else, no draw call of their own, and they flinch,
//   fall and call the police like everybody (npc/room-reacts.js). The crowd takes one list only, so everything that stands people into a market joins that list here.
//   Who stands where, what they wear and do comes from the id and the clock of the game, so every player of a channel sees the same merchant at the same work.
//   Sexes, ages and what they do are estimates (추정). Nobody is a real person.
//
//   const men = merchants(K, { calls: ['싱싱해요!'] })
//   men.set([{ id: 'stand-3', x, y, z, yaw, trade: 'fish' }])   yaw: towards the customers. duty: null for a customer in everyday clothes. Also: age, sex, seat (height, for one who always sits), col, work: ['prep', ...]
//   men.step(dt, open)                                          every frame; open: whether the market is
//   men.by('stand-3')                                           the person, to turn or to speak: men.say(who, '어서 오세요')
//   men.clear()                                                 in dispose()
import { speaker } from './voices.js';
const { hypot, max, min } = Math, G = () => globalThis.__game;
export const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };

// ---- one list for the whole place
const shared = new WeakMap();
function fill(c, S) { S.all.length = 0; for (const l of S.lists) S.all.push(...l); if (!S.lists.size) { if (c.outdoorVisitors === S.all) delete c.outdoorVisitors; } else if (!c.outdoorVisitors) c.outdoorVisitors = S.all; }
/** Puts a list of people into the crowd, or takes it out. True while the crowd has it (another place may hold the crowd). */
export function join(c, list, on) {
  let S = shared.get(c); if (!S) shared.set(c, S = { lists: new Set(), all: [] });
  if (on !== S.lists.has(list)) { on ? S.lists.add(list) : S.lists.delete(list); fill(c, S); } else if (on && !c.outdoorVisitors) c.outdoorVisitors = S.all;
  return on && c.outdoorVisitors === S.all;
}

// ---- work: what the hands do (people/street.js), by trade. null: stands and looks at the passers-by, 'sit': on a low stool, 'call': calls out
export const WORK = {
  food: ['prep', 'prep', 'prep', 'serve', null, 'call'], fish: ['prep', 'prep', 'wipe', null, 'call'], meat: ['prep', 'prep', 'wipe', null],
  greens: ['prep', 'shelve', 'sit', null, 'call'], fruit: ['shelve', 'shelve', null, 'call', 'sit'], dried: ['shelve', 'sit', null, 'till'],
  cloth: ['shelve', 'shelve', 'sit', null, 'call'], goods: ['shelve', 'sit', null, 'till'],
};
const CALLS = {
  food: ['뜨끈할 때 드시고 가세요!', '맛보고 가세요!'], fish: ['오늘 들어온 거예요, 싱싱해요!', '회도 떠 드려요!'], meat: ['오늘 고기 좋아요!'], greens: ['나물 한 봉지 가져가세요!', '오늘 채소 좋아요!'],
  fruit: ['달아요, 맛보고 가세요!', '떨이예요, 싸게 드려요!'], dried: ['멸치 보고 가세요!'], cloth: ['골라 보세요, 싸게 드려요!'], goods: ['찾는 거 있으세요?'],
};
const APRON = { food: [0xb3202a, 0x23407a, 0x6a2a5a, 0x2f2f33], fish: [0x1f4f7a, 0x22613f, 0x2c3036], meat: [0x8c1c22, 0xd9d6cf, 0x2f2f33], greens: [0x3f6b3a, 0x7a3b52, 0x8a5a2a], fruit: [0x2f6b45, 0xa8432a, 0x31507a], dried: [0x6b4b2e, 0x31507a, 0x5a5f55], cloth: [0x3a3f4a, 0x7a3b52, 0x4f5f7a], goods: [0x44505c, 0x5a4a3a, 0x31507a] };
export const SPELL = 24; // seconds of the clock everybody shares that one keeps at the same work
/** What somebody does in spell n: the same answer on every device */
export const workOf = (id, trade, n, own) => { const w = own || WORK[trade] || WORK.goods; return w[hash(id + '/' + n) % w.length]; };

const SEEN = 34; // metres: further off nobody stands there. The nearest `most` of them are drawn, each a full body
export function merchants(K, { most = 10, seen = SEEN, calls = null, prefix = K.place?.id || 'market' } = {}) {
  let list = [], wait = 0, voice = speaker(K.L), said = 0;
  const coll = () => G()?.streamer?.collider;
  function step(dt, open = true) {
    voice.step(dt);
    if ((wait -= dt) > 0) return;
    wait = .4;
    const c = coll(), P = G()?.st?.pos; if (!c || !P) return;
    // in a crowded lane those in front of the eyes come before those behind
    const E = G()?.camera?.matrixWorld?.elements, fx = -(E?.[8] || 0), fz = -(E?.[10] || 0);
    const far = list.map(q => { if (!open || q.away) return 1e9; const x = q.x - P.x, z = q.z - P.z, d = hypot(x, z); return (d > 3 && x * fx + z * fz < 0 ? min(d * 2.2, max(d, seen - .1)) : d) - (q.y > -1e3 ? 1.5 : 0); }), last = min(seen, [...far].sort((a, b) => a - b)[most - 1] ?? seen);
    const now = Date.now() / 1e3, any = far.some(d => d < seen);
    if (!join(c, list, any)) { for (const q of list) q.y = -1e4; return; }
    list.forEach((q, i) => {
      const here = far[i] <= last && far[i] < seen; q.y = here ? q.floor : -1e4;
      if (!here || q.held) return;
      const n = Math.floor(now / SPELL + (q.h % 97) / 97), w = q.busy || workOf(q.id, q.trade, n, q.own), sit = !!q.seat || w === 'sit';
      q.mode = sit ? 'sit' : 'stand'; q.seatHeight = sit ? q.seat || .36 : 0; q.tableYaw = undefined;
      q.task = w === 'sit' || w === 'call' ? undefined : w || undefined;
      if (q.lk && q.task === 'prep') q.lk.taskY = .8;
      if (w === 'call' && q.n !== n && far[i] < 14 && now - said > 9) { q.n = n; said = now; const t = calls || CALLS[q.trade] || CALLS.goods; voice.say(q, t[hash(q.id + n) % t.length]); }
    });
  }
  return {
    set(rows) {
      const c = coll(); if (c) join(c, list, false);
      list = rows.map(r => {
        const id = prefix + '-' + r.id, h = hash(id), trade = r.trade || 'goods', A = APRON[trade] || APRON.goods;
        return { id, uid: id, h, trade, own: r.work, seat: r.seat, x: r.x, z: r.z, floor: r.y, y: -1e4, yaw: r.yaw, mode: r.seat ? 'sit' : 'stand', age: r.age ?? 38 + h % 36, sex: r.sex ?? ((h >>> 8) % 100 < (trade === 'fish' || trade === 'meat' ? 45 : 66) ? '여자' : '남자'), duty: r.duty === null ? undefined : r.duty || 'stall', col: r.col ?? A[(h >>> 16) % A.length], p: (h % 100) / 100, key: r.id };
      });
      wait = 0;
    },
    step, get list() { return list; }, by: id => list.find(q => q.key === id),
    /** they stop what they do, for a customer: busy(who, 'serve') and busy(who, null) */
    busy(who, task) { if (who) who.busy = task || null; },
    say: (who, text, s) => voice.say(who, text, s),
    clear() { const c = coll(); if (c) join(c, list, false); list = []; voice.clear(); },
  };
}
