// The herb street, 서울약령시: gate, shops with dark timber boards, herbs in clear sacks, ginseng, antlers, pots, lanterns over the street, paving, and who sells there.
import { nightOf } from '../visit/market-table.js';
import { merchants } from './merchants.js';
import { model, draw, lawn } from './gyeongdong-draw.js';
import { lay, along, LENGTH, HERBS } from './gyeongdong-plan.js';
import { hangUp } from './gyeongdong-boards.js';
import { holdFloor } from './floor.js';
import { walls, trade, ours } from './gyeongdong-trade.js';
const { hypot, max, min } = Math;
const URL_ = new URL('../models/markets/gyeongdong-herb.glb', import.meta.url).href;

/** the paving: purple blocks between the kerbs, sand coloured ones up to the shops with brown squares, as strips of 24 m */
function paving(K, meta, from = 24) {
  const out = [], H = (x, z) => K.ground(x, z), R = meta.road, V = meta.pave, W = meta.white, flat = [...W, ...W, ...W, ...W], plain = [1, 1, 1], brown = [.62, .49, .44], kerb = [.36, .36, .35], line = [.62, .42, .03], one = 2;
  const cut = (r, a, b, c, d) => { const u = t => r[0] + (r[2] - r[0]) * t, v = t => r[1] + (r[3] - r[1]) * t; return [u(a), v(b), u(c), v(b), u(c), v(d), u(a), v(d)]; };
  for (let d0 = from; d0 < LENGTH - 2; d0 += 24) {
    const quads = [], M = along(d0 + 12), o = [M.x, H(M.x, M.z), M.z];
    for (let d = d0; d < min(d0 + 24, LENGTH - 2); d += one) {
      const A = along(d), B = along(min(d + one, LENGTH)), p = (Q, s) => [Q.x - Q.uz * s, Q.z + Q.ux * s];
      const put = (a, b, uv, t, up) => { const q = [p(A, a), p(A, b), p(B, b), p(B, a)]; quads.push([q.flatMap(([x, z]) => [x, H(x, z) + up, z]), uv, t]); };
      put(-2.35, -.35, cut(R, 0, 0, 1, 1), plain, .03); put(-.35, 1.65, cut(R, 0, 0, 1, 1), plain, .03); put(1.65, 2.35, cut(R, 0, 0, .35, 1), plain, .03);
      const n = Math.round(d / one);
      for (const s of [-1, 1]) {
        const w = (a, b, ...r) => s > 0 ? put(a, b, ...r) : put(-b, -a, ...r); w(2.35, 2.47, flat, line, .034); w(2.47, 2.75, flat, kerb, .034);
        w(2.75, 4.75, cut(V, 0, 0, 1, 1), plain, .03); 
          if ((n + (s > 0 ? 3 : 0)) % 6) w(4.75, 6.4, cut(V, 0, 0, .82, 1), plain, .03);
          else for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { const ring = max(Math.abs(a - 2), Math.abs(b - 2)), q = [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]].map(([i, j]) => { const e = p(A, s * (4.75 + i * .33)), f = p(B, s * (4.75 + i * .33)); return [e[0] + (f[0] - e[0]) * j / 5, e[1] + (f[1] - e[1]) * j / 5]; }); quads.push([(s > 0 ? q : [q[1], q[0], q[3], q[2]]).flatMap(([x, z]) => [x, H(x, z) + .03, z]), cut(V, a * .164, b * .2, a * .164 + .164, b * .2 + .2), ring === 2 || !ring ? brown : plain]); }
      }
    }
    out.push({ name: 'floor' + out.length, o, quads });
  }
  return out;
}

export function herbs(K) {
  const { THREE } = K, plan = lay(), men = merchants(K, { prefix: 'herb', calls: ['약재 좋은 거 많아요!', '쌍화탕 거리 보고 가세요!', '수삼 오늘 들어왔어요!', '대추 달아요, 맛보고 가세요!'] }), stop = new AbortController();
  let mesh = null, M = null, dead = false, off = null, signs = null;
  const open = () => { const h = K.hour(), day = K.kst().getUTCDay(); return day !== 0 && h >= 9 && h < 19; };
  const solid = walls(K, plan.solids, K.ground), sale = trade(K, men, plan.shops.map(q => ({ ...q, brew: q.kind === 'brew', goods: q.herbs.slice(0, 5).map(i => HERBS[i]) })), { open, unit: '한 봉지 600그램 값이에요.', herbs: true });
  (async () => {
    M = await model(THREE, URL_, stop.signal); if (dead) return M.free();
    const floor = paving(K, M.meta), list = [];
    for (const q of plan.shapes) { const y = q.over ? K.ground(q.over.x, q.over.z) : K.ground(q.x, q.z); list.push({ ...q, y: y + (q.y || 0), ...(q.to && { to: [q.to[0], y + q.to[1], q.to[2]] }) }); }
    lawn(THREE, M, floor); for (const f of floor) list.push({ s: f.name, x: f.o[0], y: f.o[1], z: f.o[2], k: 2, seen: 260, flat: true });
    mesh = K.show(draw(THREE, M, list, { name: 'gyeongdong-herb', night: () => nightOf(K.G()), lit: () => open() ? 1 : 0, open, sky: () => K.G()?.weather }));
    signs = hangUp(K, plan.signs.map(q => ({ ...q, y: K.ground(q.x, q.z) + q.y })), 'gyeongdong-names');
    off = holdFloor(K.scene, ours(plan.fronts)); men.set(plan.people.map(p => ({ ...p, y: K.ground(p.x, p.z) })));
  })().catch(e => { if (!dead) console.warn('gyeongdong', e); });
  return {
    near: sale.near,
    step(dt) { if (mesh) { signs?.step(); men.step(dt, open()); solid.step(open()); } },
    dispose() { dead = true; stop.abort(); signs?.dispose(); men.clear(); off?.(); sale.end(); solid.clear(); if (mesh) { K.drop(mesh); mesh.free(); } M?.free(); },
    get plan() { return plan; },
  };
}
