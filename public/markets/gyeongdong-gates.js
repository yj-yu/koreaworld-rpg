// The market itself, 경동시장: entrances 4 and 5 on Gosanja-ro with their timber gables, the white canopy along Gosanja-ro, the blue canopies along
//   Gyeongdongsijang-ro and the shops of the covered lanes under their real signs.
import { nightOf } from '../visit/market-table.js';
import { merchants } from './merchants.js';
import { model, draw } from './gyeongdong-draw.js';
import { lay, GOODS } from './gyeongdong-gates-plan.js';
import { hangUp } from './gyeongdong-boards.js';
import { holdFloor } from './floor.js';
import { walls, trade, ours } from './gyeongdong-trade.js';
const URL_ = new URL('../models/markets/gyeongdong-gates.glb', import.meta.url).href;

export function gates(K) {
  const { THREE } = K, plan = lay(), stop = new AbortController(), men = merchants(K, { prefix: 'gyeongdong', calls: ['사과 한 바구니 오천 원!', '오늘 들어온 거예요!', '떨이요 떨이, 싸게 드려요!', '도라지, 더덕 있어요!', '마늘 좋아요, 보고 가세요!'] });
  let mesh = null, M = null, dead = false, off = null, signs = null;
  // eight in the morning to six in the evening, every other Sunday closed
  const open = () => { const h = K.hour(), t = K.kst(); return h >= 8 && h < 18 && (t.getUTCDay() !== 0 || Math.floor(t.getTime() / 6048e5) % 2 === 0); };
  const solid = walls(K, plan.solids, K.ground), sale = trade(K, men, plan.shops.map(q => ({ ...q, goods: q.goods.slice(0, 4).map(i => GOODS[i]) })), { open, unit: '한 바구니 값이에요.' });
  (async () => {
    M = await model(THREE, URL_, stop.signal); if (dead) return M.free();
    mesh = K.show(draw(THREE, M, plan.shapes.map(q => { if (!q.mid) return { ...q, y: K.ground(q.x, q.z) + (q.y || 0) }; const [a, b, c, d] = q.mid, lo = K.ground(a, b) - .03, hi = K.ground(c, d) - .03, X = q.x + c - a, Z = q.z + d - b, y = Math.max(lo, K.ground(q.x, q.z)), g = (x, z, low) => (Math.max(low, K.ground(x, z)) - y) / 2; return { ...q, y: y + q.y, rise: g(X, Z, hi), lean: g(q.x + Math.sin(q.yaw) * 2, q.z + Math.cos(q.yaw) * 2, lo) }; }), { name: 'gyeongdong-gates', night: () => nightOf(K.G()), lit: () => open() ? 1 : 0, open, day: .24, sky: () => K.G()?.weather }));
    signs = hangUp(K, plan.signs.map(q => ({ ...q, y: K.ground(q.x, q.z) + q.y })), 'gyeongdong-names');
    off = holdFloor(K.scene, ours(plan.fronts)); men.set(plan.people.map(p => ({ ...p, y: K.ground(p.x, p.z) })));
  })().catch(e => { if (!dead) console.warn('gyeongdong', e); });
  return { step(dt) { if (mesh) { signs?.step(); men.step(dt, open()); solid.step(open()); } }, near: sale.near, dispose() { dead = true; stop.abort(); signs?.dispose(); men.clear(); off?.(); sale.end(); solid.clear(); if (mesh) { K.drop(mesh); mesh.free(); } M?.free(); }, get plan() { return plan; } };
}
