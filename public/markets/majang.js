// Majang meat market (마장축산물시장) under its three roofs: butchers' fronts with lit cases, cutting tables, signboards, wet asphalt, and the people who work there.
//   Roof and posts: ../props-ext/market-lanes.js. Where each front stands: majang-plan.js, what stands in it: majang-lay.js, how it is drawn: majang-kit.js.
//   Loaded on approach (visit/index.js), given back on leaving. Shops keep 8 to 21 h (추정: no official hours found); then lamps go out and the trays are empty.
import { visitor } from '../lib/visitor.js';
import { pile, meshes } from './majang-kit.js';
import { laying, LINES } from './majang-lay.js';
import { laneDistance } from '../props-ext/market-lanes.js';
import { merchants } from './merchants.js';
import { holdFloor } from './floor.js';
import { nightOf } from '../visit/market-table.js';
const { hypot, floor } = Math, won = n => n.toLocaleString('ko-KR'), cue = (n, g) => globalThis.__koopSfx?.cue?.(n, g);
export const OPEN = [8, 21];
// won. Beef after the average retail price of 20 December 2026 (축산물품질평가원, by etoday.co.kr): tenderloin 16,230 and sirloin 11,910 for 100 g; the rest is estimated from it (추정)
export const SALE = [['한우 등심 300g', 35700], ['한우 안심 200g', 32500], ['한우 국거리 600g', 27000], ['돼지 삼겹살 600g', 16800], ['LA갈비 1kg', 36000], ['한우 사골 2kg', 18000], ['소 곱창 500g', 21000]];
async function slices(g, signal) { for (;;) { const t = performance.now(); let r; do { r = g.next(); if (r.done) return r.value; } while (performance.now() - t < 4); await new Promise(f => setTimeout(f, 8)); if (signal?.aborted) return null; } }
const picture = (THREE, name, srgb, v = '') => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const t = new THREE.Texture(im); t.name = 'majang-' + name; if (srgb) { t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; } else t.minFilter = THREE.LinearFilter; if (!srgb) { t.generateMipmaps = false; t.format = 1028; } t.flipY = false; t.needsUpdate = true; ok(t); }; im.onerror = no; im.src = new URL(`./majang/${name}.webp`, import.meta.url).href + (v && '?v=' + v); });

export async function create(K) {
  const { L } = K, G = K.G, P = () => G().st.pos, S = G().streamer; let dead = false;
  const tiles = [...new Set(LINES.flatMap(l => l.line).map(([x, z]) => floor(x / 500) + ',' + floor(z / 500)))].map(k => k.split(',').map(Number)); while (!dead && !tiles.every(t => S.isChunkLoaded(...t))) { await new Promise(f => setTimeout(f, 300)); if (K.signal?.aborted) return null; }
  const json = u => fetch(u).then(r => r.json()), [sheet, signs, pics] = await Promise.all([json(new URL('./majang/sheet.json', import.meta.url)), json(new URL('./majang/signs.json', import.meta.url)), picture(K.THREE, 'pictures', true)]), words = await picture(K.THREE, 'letters', false, signs.v);      // letters belong to the list that names their places: never one from an older visit
  const bin = () => { pics.dispose(); words.dispose(); }; if (K.signal?.aborted) { bin(); return null; }
  const H = pile(), lay = await slices(laying(H, K.ground, signs), K.signal); if (!lay) { bin(); return null; }
  const origin = [5470, floor(K.ground(5470, -352)), -352], art = meshes(K, H, sheet, signs, pics, words, origin); K.show(art.solid); K.show(art.clear);
  const men = merchants(K, { most: 11, seen: 36, calls: null }); men.set(lay.people);
  const coll = () => G().streamer?.collider; coll()?.addExtra?.(lay.solids);
  // ---- the game's own shop doors, goods and awnings leave these fronts alone
  const mine = (x, z, h = 0) => h < 4.9 && x > 5250 && x < 5680 && z > -480 && z < -200 && LINES.some(l => laneDistance(x, z, l.line) < 7.4);
const free = holdFloor(K.scene, mine);
  // ---- lamps light the asphalt and the walls through the map of street lights
  const lamps = lay.lamps.map(([x, z, y]) => [x, z, y, '', 0, 0, 0, 1, 2.6, 7, 1, 0]); let lit = null;
  const light = on => { const l = G().streetlights; if (!l || on === lit) return; lit = on; if (on) (l.areaFronts ||= new Map()).set('market-majang', lamps); else l.areaFronts?.delete('market-majang'); };
  // ---- buying
  const shops = lay.shops.map((q, i) => ({ ...q, turn: i })), hours = h => h >= OPEN[0] && h < OPEN[1]; let busy = false;
  async function buy(q, turn = q.turn) {
    const current = visitor(K);
    const valid = () => !dead && current() && q.turn === turn && K.onFoot() && hours(K.hour()) && hypot(P().x - q.x, P().z - q.z) < 1.5;
    if (!valid()) return;
    if (busy) return; const [name, price] = SALE[q.turn % SALE.length], who = men.by(q.id); busy = true;
    try {
      if (!await K.pay(price, valid)) { if (valid()) K.say('돈이 모자라요. {n}원이 필요해요', { n: won(price) }); return; }
      cue('card_pay', .4); men.busy(who, 'serve'); setTimeout(() => men.busy(who, null), 4000); men.say(who, L(['오늘 들어온 거예요, 맛있게 드세요!', '먹기 좋게 썰어 드렸어요!', '포장 다 됐습니다, 또 오세요!'][q.turn % 3]));
      const k = K.kept, first = !k.bag; k.bag ||= {}; k.bag[name] = (k.bag[name] || 0) + 1; K.save(); K.say('{s} 샀어요', { s: L(name) }); if (first) void K.reward(20); q.turn++;
    } finally { busy = false; }
  }
  let slow = 0, lx = P().x, lz = P().z; art.choose(lx, lz);
  return {
    art, lay, men, shops, buy, get lit() { return lit; },
    near(x, z, out) {
      if (dead || !K.onFoot()) return; let best = null, bd = 1.5;
      for (const q of shops) { const d = hypot(q.x - x, q.z - z); if (d < bd) { bd = d; best = q; } }
      if (!best) return;
      const turn = best.turn, [name, price] = SALE[turn % SALE.length];
      const prompt = { kind: 'visit', s: 'majang-' + best.id, x: best.x, z: best.z, d: bd + .3, r: 2, low: -1, icon: '🥩' };
      if (!hours(K.hour())) return out.push({ ...prompt, low: 0, label: L('영업시간 보기'),
        run: () => K.say('이 가게는 {a}시부터 {b}시까지 열어요.', { a: OPEN[0], b: OPEN[1] }) });
      out.push({ ...prompt, label: L('{s} 사기 ({n}원)', { s: L(name), n: won(price) }), run: () => buy(best, turn) });
    },
    step(dt) {
      if (dead) return; const p = P(), open = hours(K.hour()); men.step(dt, open);
      if ((slow -= dt) <= 0) { slow = .3; const n = nightOf(); art.U.uNight.value += (n - art.U.uNight.value) * .5; art.U.uOpen.value = open ? 1 : 0; light(open && n > .3); if (hypot(p.x - lx, p.z - lz) > 5) { lx = p.x; lz = p.z; art.choose(lx, lz); } }
    },
    dispose() { dead = true; coll()?.removeExtra?.(lay.solids); light(false); free(); men.clear(); bin(); K.clear(); },
  };
}
